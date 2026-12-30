#!/usr/bin/env node
// Totals for the chatbot, read from its CloudWatch logs.
// npm run chat:stats            last 90 days
// npm run chat:stats -- 30      last 30 days
import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const LOG_GROUP = "/aws/lambda/portfolio-chatbot";
const LIMIT = 10_000; // the most one Logs Insights query returns
const PRICE = { in: 0.1, cacheWrite: 0.125, cacheRead: 0.01, out: 0.5 }; // Claude Haiku 5.5, dollars per million tokens

const days = Number(process.argv[2] || 90);
if (!(days > 0)) throw new Error("Give a number of days, for example: npm run chat:stats -- 30");

const aws = (...args) =>
  JSON.parse(
    execFileSync("aws", ["logs", ...args, "--region", "ap-southeast-2", "--output", "json"], {
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
    }),
  );

const now = Math.floor(Date.now() / 1000);
const { queryId } = aws(
  "start-query",
  "--log-group-name", LOG_GROUP,
  "--start-time", String(Math.floor(now - days * 86_400)),
  "--end-time", String(now),
  "--query-string", `fields @timestamp, @message | filter @message like /conversation \\{/ | sort @timestamp asc | limit ${LIMIT}`,
);

let answer;
do {
  await sleep(1000);
  answer = aws("get-query-results", "--query-id", queryId);
} while (answer.status === "Running" || answer.status === "Scheduled");
if (answer.status !== "Complete") throw new Error(`The log query ended as ${answer.status}`);

const entries = answer.results.map((fields) => {
  const { "@timestamp": at, "@message": line } = Object.fromEntries(fields.map((f) => [f.field, f.value]));
  return { at, ...JSON.parse(line.slice(line.indexOf("conversation {") + 13)) };
});

// Lines from before visit counting have no visit field at all.
const tracked = entries.filter((e) => "visit" in e);
const counted = tracked.filter((e) => e.visit && !e.owner && (e.site === "portfolio" || e.site === "explainer"));
const questions = counted.filter((e) => !e.followUp);
const byRule = questions.filter((e) => e.source === "faq");
const byClaude = questions.filter((e) => e.source === "claude");

const visits = (list) => new Set(list.map((e) => e.visit)).size;
const share = (part, whole) => (whole ? `${part} of ${whole} (${Math.round((100 * part) / whole)}%)` : "none yet");
const middle = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const dollars = counted.reduce(
  (sum, e) => sum + Object.entries(e.tokens || {}).reduce((s, [kind, n]) => s + (n * PRICE[kind]) / 1e6, 0),
  0,
);

const rows = [
  ["Visits that asked something", visits(questions)],
  ["Questions answered", questions.length],
  ["  on the portfolio", questions.filter((e) => e.site === "portfolio").length],
  ["  on the explainer", questions.filter((e) => e.site === "explainer").length],
  ["Answered without AI", share(byRule.length, questions.length)],
  ["Claude said it didn't know", share(byClaude.filter((e) => e.didntKnow).length, byClaude.length)],
  ["Middle Claude response time", byClaude.length ? `${(middle(byClaude.map((e) => e.ms)) / 1000).toFixed(1)} seconds` : "none yet"],
  ["Claude cost", `$${dollars.toFixed(4)}`],
];

console.log(`\nPJ, last ${days} days${tracked.length ? `. Counting began ${tracked[0].at.slice(0, 10)} (UTC)` : ""}\n`);
for (const [label, value] of rows) console.log(`${label.padEnd(30)}${value}`);
console.log(`\nLeft out: ${tracked.length - counted.length} of your own or test entries, and ${entries.length - tracked.length} from before counting began.`);
console.log("A visit is one browser tab, not one person.\n");
if (entries.length === LIMIT) console.log(`Only the first ${LIMIT} entries were read. Ask for fewer days.\n`);
