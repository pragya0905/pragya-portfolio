#!/usr/bin/env node
// Asks the deployed chatbot the test questions and saves every answer.
//   node evals/run.mjs <run-name> --versions live,no-grounding-rule [--repeats 3] [--only F1,S2] [--held-back]
// Safe to run again: answers already saved are kept, and failed ones are retried.
import { execFile } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs, promisify } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    versions: { type: "string", default: "live" },
    repeats: { type: "string", default: "3" },
    only: { type: "string" },
    "held-back": { type: "boolean", default: false },
  },
});
const [name] = positionals;
if (!name) throw new Error("Name the run, for example: node evals/run.mjs baseline");

const PRICE = { in: 0.1, cacheWrite: 0.125, cacheRead: 0.01, out: 0.5 }; // Claude Haiku 5.5, dollars per million tokens
const MAX_DOLLARS = 0.25; // for one run
const PARALLEL = 4; // the live chatbot shares this function and API key
const MAX_TRIPS = 4;

const run = promisify(execFile);
const folder = new URL(`results/${name}/`, import.meta.url).pathname;
mkdirSync(folder, { recursive: true });
const answersFile = join(folder, "answers.jsonl");
const scratch = mkdtempSync(join(tmpdir(), "pj-eval-"));

const cost = (tokens) => Object.entries(tokens).reduce((sum, [kind, n]) => sum + (n * PRICE[kind]) / 1e6, 0);
const saved = existsSync(answersFile) ? readFileSync(answersFile, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
const done = new Set(saved.map((a) => a.key));

const only = values.only?.split(",");
const cases = JSON.parse(readFileSync(new URL("cases.json", import.meta.url))).filter(
  (c) => (only ? only.includes(c.id) : true) && c.heldBack === values["held-back"],
);
const jobs = [];
for (let repeat = 1; repeat <= Number(values.repeats); repeat++)
  for (const c of cases)
    for (const version of values.versions.split(",")) {
      const key = `${c.id}/${version}/${repeat}`;
      if (!done.has(key)) jobs.push({ key, id: c.id, version, repeat, question: c.question });
    }

async function invoke(job, trip, messages) {
  const out = join(scratch, `${job.key.replaceAll("/", "-")}-${trip}.json`);
  const { stdout } = await run("aws", [
    "lambda", "invoke", "--region", "ap-southeast-2", "--function-name", "portfolio-chatbot",
    "--cli-binary-format", "raw-in-base64-out",
    "--payload", JSON.stringify({ evalVersion: job.version, messages }),
    "--query", "FunctionError", "--output", "text", out,
  ]);
  const reply = JSON.parse(readFileSync(out));
  if (stdout.trim() !== "None") throw new Error(reply.errorMessage || stdout.trim());
  return reply;
}

// Plays the browser's part: carry out the action, say so, let Claude finish.
async function ask(job) {
  const messages = [{ role: "user", content: [{ type: "text", text: job.question }] }];
  const record = { ...job, answer: "", actions: [], tools: [], found: [], ms: 0, dollars: 0, stopReasons: [] };
  for (let trip = 0; trip < MAX_TRIPS; trip++) {
    const begin = Date.now();
    const { result, stats } = await invoke(job, trip, messages);
    record.ms += Date.now() - begin;
    record.dollars += cost(stats.tokens);
    record.tools.push(...stats.tools);
    record.found.push(...stats.found);
    record.stopReasons.push(stats.stopReason);
    const text = result.assistantMessage.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
    record.answer = [record.answer, text].filter(Boolean).join("\n\n");
    if (result.status !== "needs_client_action") return record;
    record.actions.push(result.action.name === "download_resume" ? "downloaded the resume" : `scrolled to ${result.action.input.section}`);
    messages.push(result.assistantMessage, {
      role: "user",
      content: result.assistantMessage.content
        .filter((b) => b.type === "tool_use")
        .map((b) => ({ type: "tool_result", tool_use_id: b.id, content: "done" })),
    });
  }
  return record;
}

let dollars = 0;
let failed = 0;
let asked = 0;
let stopped = "";
async function worker() {
  while (jobs.length && !stopped) {
    const job = jobs.shift();
    try {
      const record = await ask(job);
      asked += 1;
      dollars += record.dollars;
      // Cut-off answers are kept, flagged, and left out of the scores.
      record.cutOff = record.stopReasons.includes("max_tokens");
      appendFileSync(answersFile, JSON.stringify(record) + "\n");
      if (dollars > MAX_DOLLARS) stopped = `Reached the $${MAX_DOLLARS} limit for one run.`;
    } catch (error) {
      failed += 1;
      // Every later call would fail too, and so would the live chatbot.
      if (/credit balance/i.test(error.message)) stopped = "The Anthropic account is out of credit, so the live chatbot is down too.";
      appendFileSync(join(folder, "errors.jsonl"), JSON.stringify({ ...job, at: new Date().toISOString(), error: error.message.slice(0, 500) }) + "\n");
    }
  }
}
const begin = Date.now();
await Promise.all(Array.from({ length: PARALLEL }, worker));
rmSync(scratch, { recursive: true });
console.log(`${asked} answered, ${failed} failed, ${jobs.length} not asked, $${dollars.toFixed(4)}, ${Math.round((Date.now() - begin) / 1000)} seconds`);
if (stopped) {
  console.log(`Stopped. ${stopped}`);
  process.exitCode = 1;
}
