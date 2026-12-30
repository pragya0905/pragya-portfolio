// Writes the question list into the explainer's page from recordings.json, so
// it is there before any script runs and nothing below it jumps when it loads.
// board.js builds the same list again, with its click handlers, once it starts.
import { readFileSync, writeFileSync } from "node:fs";

const dir = process.argv[2];
const { calls } = JSON.parse(readFileSync(`${dir}/recordings.json`, "utf8"));
const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// The page opens with the first question already connected, so it starts pressed.
const items = calls
  .map(
    ({ question }, i) =>
      `<li><button type="button" class="pick" aria-pressed="${i === 0}"><span>${escape(question)}</span><span class="jack" data-jack="q${i}" aria-hidden="true"></span></button></li>`,
  )
  .join("");

const empty = '<ul id="questions"></ul>';
const page = readFileSync(`${dir}/index.html`, "utf8");
if (!page.includes(empty)) throw new Error("index.html has no empty question list to fill");
writeFileSync(`${dir}/index.html`, page.replace(empty, `<ul id="questions">${items}</ul>`));
