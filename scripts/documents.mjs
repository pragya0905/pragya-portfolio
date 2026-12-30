// Loads the documents PJ may search (lambda/chatbot/sources.json), cleans
// them, and cuts them into passages. Used by index-docs.mjs and evals/score.mjs,
// so the scorer checks answers against the same text PJ can read.
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const MAX_WORDS = 320;
const MIN_WORDS = 15;
// Setup and deploy steps are no use to a recruiter and name internal resources.
const SKIPPED_HEADINGS = /^(setup|local development|deployment( view)?|documentation|table of contents|demo site|structure)$/i;

const words = (text) => text.split(/\s+/).filter(Boolean).length;

function clean(markdown) {
  return markdown
    .replace(/```mermaid[\s\S]*?```/g, "")
    .split("\n")
    .filter((line) => !/^(account|region|stack) \S+$/.test(line) && !/sam deploy|aws s3 sync|npm (install|run)/.test(line))
    .join("\n")
    .replace(/\b\d{12}\b/g, "[removed]")
    .replace(/[\w.%+-]+@[\w-]+(\.[\w-]+)+/g, "[removed]");
}

export async function loadDocuments() {
  const sources = JSON.parse(await readFile(new URL("lambda/chatbot/sources.json", root), "utf8"));
  return Promise.all(
    sources.map(async (source) => {
      if (source.local) return { ...source, text: clean(await readFile(new URL(source.local, root), "utf8")) };
      const res = await fetch(`https://raw.githubusercontent.com/${source.repo}/HEAD/${source.path}`);
      if (!res.ok) throw new Error(`Couldn't download ${source.repo}/${source.path}: ${res.status}`);
      return { ...source, text: clean(await res.text()) };
    }),
  );
}

// Headings, ignoring "# comments" inside code blocks.
function sections(markdown) {
  const found = [];
  const trail = [];
  let current = null;
  let inCode = false;
  for (const line of markdown.split("\n")) {
    if (line.startsWith("```")) inCode = !inCode;
    const heading = !inCode && line.match(/^(#{1,4})\s+(.*)/);
    if (heading) {
      const depth = heading[1].length;
      trail.length = depth - 1;
      trail[depth - 1] = heading[2].replace(/^[\d.]+\s*/, "").replace(/[`*]/g, "");
      current = { trail: trail.filter(Boolean), lines: [] };
      found.push(current);
    } else current?.lines.push(line);
  }
  return found.map(({ trail, lines }) => ({ trail, body: lines.join("\n").trim() }));
}

// Keeps paragraphs whole. A paragraph, list or table that's too long by itself
// is cut between lines, and a table repeats its header row in each part.
function cut(body) {
  const blocks = body.split(/\n{2,}/).flatMap((block) => {
    if (words(block) <= MAX_WORDS) return [block];
    const lines = block.split("\n");
    const header = lines[0].startsWith("|") ? lines.splice(0, 2) : [];
    const parts = [[]];
    for (const line of lines) {
      const startsItem = header.length > 0 || /^\s*([-*]|\d+\.)\s/.test(line);
      if (startsItem && words(parts.at(-1).join(" ")) + words(line) > MAX_WORDS) parts.push([]);
      parts.at(-1).push(line);
    }
    return parts.map((part) => [...header, ...part].join("\n"));
  });
  const passages = [];
  for (const block of blocks) {
    if (passages.length && words(passages.at(-1)) + words(block) <= MAX_WORDS) passages[passages.length - 1] += `\n\n${block}`;
    else passages.push(block);
  }
  return passages;
}

export function toPassages({ id, title, text }) {
  return sections(text)
    .filter(({ trail }) => !trail.some((heading) => SKIPPED_HEADINGS.test(heading)))
    .flatMap(({ trail, body }) => cut(body).map((passage) => ({ section: trail.slice(1).join(" > ") || trail[0], passage })))
    .filter(({ passage }) => words(passage) >= MIN_WORDS)
    .map(({ section, passage }, i) => ({ key: `${id}-${String(i + 1).padStart(3, "0")}`, title, section, text: passage }));
}
