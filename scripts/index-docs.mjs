#!/usr/bin/env node
// Rebuilds the document index PJ searches: load, clean, split, embed with
// Amazon Titan, store in S3 Vectors. Run it after changing any document in
// lambda/chatbot/sources.json. Passages that no longer exist are removed.
//   npm run docs:index
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { INDEX } from "../lambda/chatbot/search.js";
import { loadDocuments, toPassages } from "./documents.mjs";

const run = promisify(execFile);
const PARALLEL = 6;
const target = ["--vector-bucket-name", INDEX.bucket, "--index-name", INDEX.name];
const scratch = mkdtempSync(join(tmpdir(), "pj-index-"));

const aws = async (...args) => {
  const { stdout } = await run("aws", [...args, "--region", INDEX.region, "--output", "json"], { maxBuffer: 64 * 1024 * 1024 });
  return stdout ? JSON.parse(stdout) : {};
};

async function embed({ key, title, section, text }) {
  const body = join(scratch, `${key}.in.json`);
  const out = join(scratch, `${key}.out.json`);
  writeFileSync(body, JSON.stringify({ inputText: `${title}: ${section}\n\n${text}`, dimensions: INDEX.dimensions, normalize: true }));
  await aws("bedrock-runtime", "invoke-model", "--model-id", INDEX.model, "--body", `fileb://${body}`, out);
  return JSON.parse(readFileSync(out));
}

const passages = (await loadDocuments()).flatMap(toPassages);
const queue = [...passages];
const vectors = [];
let tokens = 0;
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (queue.length) {
      const passage = queue.shift();
      const { embedding, inputTextTokenCount } = await embed(passage);
      tokens += inputTextTokenCount;
      const { key, ...metadata } = passage;
      vectors.push({ key, data: { float32: embedding }, metadata });
    }
  }),
);

for (let i = 0; i < vectors.length; i += 50) {
  const file = join(scratch, `put-${i}.json`);
  writeFileSync(file, JSON.stringify(vectors.slice(i, i + 50)));
  await aws("s3vectors", "put-vectors", ...target, "--vectors", `file://${file}`);
}

const kept = new Set(vectors.map((v) => v.key));
const { vectors: stored } = await aws("s3vectors", "list-vectors", ...target);
const stale = stored.map((v) => v.key).filter((key) => !kept.has(key));
if (stale.length) await aws("s3vectors", "delete-vectors", ...target, "--keys", ...stale);

rmSync(scratch, { recursive: true });
console.log(`${vectors.length} passages stored, ${stale.length} old ones removed, ${tokens} tokens embedded ($${((tokens * 0.026) / 1e6).toFixed(5)})`);
