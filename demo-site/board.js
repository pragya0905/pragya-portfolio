// chatbotFaq.js is the portfolio's own file, copied in by scripts/deploy-demo.sh,
// so this page always runs the same word rules as the real chatbot. So is visit.js.
import { matchFaq } from "./chatbotFaq.js";
import { VISIT } from "./visit.js";

const API_URL = "https://sqhjzyzhw2.execute-api.ap-southeast-2.amazonaws.com/chat";
const PORTFOLIO_URL = "https://www.pragyakumari.com/";
const RESUME_URL = "https://www.pragyakumari.com/resume/Pragya_Kumari_Resume.pdf";
const MAX_TRIPS = 4;
const COLOURS = { red: "#B8322A", mustard: "#D9A21B", blue: "#2F5E9E" };
const SVG_NS = "http://www.w3.org/2000/svg";

const board = document.getElementById("board");
const cords = document.getElementById("cords");
const ticket = document.getElementById("ticket");
const questionList = document.getElementById("questions");
const form = document.getElementById("live");
const input = document.getElementById("ask");
const askButton = form.querySelector("button");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const oneColumn = window.matchMedia("(max-width: 52rem)");

let printing = false; // set while the page is laid out for paper
let plugged = []; // cords on the board: { from, to, colour }
let callId = 0; // a newer call makes older animations and replies stop
let liveHistory = []; // same message format the portfolio widget sends

/* Cords */

function jackPosition(name) {
  const jack = board.querySelector(`[data-jack="${name}"]`).getBoundingClientRect();
  const box = cords.getBoundingClientRect();
  return { x: jack.left + jack.width / 2 - box.left, y: jack.top + jack.height / 2 - box.top };
}

function cordPath(a, b) {
  if (oneColumn.matches && !printing) {
    // Hang in the channel at the right-hand edge, clear of the text.
    const edge = cords.getBoundingClientRect().width - 6;
    const reach = edge + (edge - Math.max(a.x, b.x)) / 3;
    return `M${a.x} ${a.y} C${reach} ${a.y} ${reach} ${b.y} ${b.x} ${b.y}`;
  }
  if (Math.abs(a.x - b.x) < 60) {
    // Between two lines in the same column: loop out to the left.
    const loop = Math.min(a.x, b.x) - 70;
    return `M${a.x} ${a.y} C${loop} ${a.y + 25} ${loop} ${b.y + 45} ${b.x} ${b.y}`;
  }
  const sag = 40 + Math.abs(b.x - a.x) * 0.22;
  const third = (b.x - a.x) / 3;
  return `M${a.x} ${a.y} C${a.x + third} ${a.y + sag} ${b.x - third} ${b.y + sag} ${b.x} ${b.y}`;
}

function svg(tag, attributes) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function drawCord({ from, to, colour }) {
  const group = svg("g", {});
  const shadow = svg("path", { stroke: "#0c1a16", "stroke-opacity": 0.45, "stroke-width": 9, transform: "translate(3 6)" });
  const cord = svg("path", { stroke: COLOURS[colour], "stroke-width": 9 });
  const braid = svg("path", { stroke: "#fff", "stroke-opacity": 0.28, "stroke-width": 9, "stroke-dasharray": "2 7", style: "stroke-linecap: butt" });
  const plugs = [0, 1].map(() => svg("circle", { r: 9, fill: COLOURS[colour], stroke: "#E2C98F", "stroke-width": 3 }));
  group.append(shadow, cord, braid, ...plugs);
  cords.append(group);

  return (end = jackPosition(to)) => {
    const start = jackPosition(from);
    const d = cordPath(start, end);
    for (const path of [shadow, cord, braid]) path.setAttribute("d", d);
    [start, end].forEach((point, i) => {
      plugs[i].setAttribute("cx", point.x);
      plugs[i].setAttribute("cy", point.y);
    });
  };
}

// Numbered halfway along each cord. The same number marks the matching step on the ticket.
function drawBadges() {
  for (const old of cords.querySelectorAll(".badge")) old.remove();
  plugged.forEach(({ from, to, colour }, i) => {
    const path = svg("path", { d: cordPath(jackPosition(from), jackPosition(to)) });
    const middle = path.getPointAtLength(path.getTotalLength() / 2);
    const badge = svg("g", { class: "badge", transform: `translate(${middle.x} ${middle.y})` });
    const number = svg("text", { "text-anchor": "middle", dy: "0.35em" });
    number.textContent = i + 1;
    badge.append(svg("circle", { r: 13, stroke: COLOURS[colour] }), number);
    cords.append(badge);
  });
}

function redraw() {
  cords.replaceChildren();
  for (const cord of plugged) drawCord(cord)();
  drawBadges();
}

function light(line) {
  board.querySelector(`[data-line="${line}"]`).classList.add("on");
}

function unplugAll() {
  plugged = [];
  cords.replaceChildren();
  for (const line of board.querySelectorAll(".line.on")) line.classList.remove("on");
}

function plug(from, to, colour, id, animate) {
  if (plugged.some((cord) => cord.to === to)) return Promise.resolve();
  const cord = { from, to, colour };
  const place = drawCord(cord);
  const finish = () => {
    plugged.push(cord);
    place();
    drawBadges();
    light(to.replace("-in", ""));
  };
  if (!animate || reducedMotion.matches) {
    finish();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const begin = performance.now();
    const step = (now) => {
      if (id !== callId) return resolve();
      const t = Math.min(1, Math.max(0, (now - begin) / 480));
      const eased = 1 - (1 - t) ** 3;
      const a = jackPosition(from);
      const b = jackPosition(to);
      place({ x: a.x + (b.x - a.x) * eased, y: a.y + (b.y - a.y) * eased });
      if (t < 1) return requestAnimationFrame(step);
      finish();
      resolve();
    };
    requestAnimationFrame(step);
  });
}

/* Ticket */

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// PJ's replies only use bold, code and line breaks. Built from text nodes, never innerHTML.
function replyParagraphs(text) {
  return text
    .split(/\n+/)
    .filter((line) => line.trim())
    .map((line) => {
      const p = el("p");
      for (const part of line.split(/(\*\*.+?\*\*|`.+?`)/)) {
        if (part.startsWith("**") && part.length > 4) p.append(el("strong", part.slice(2, -2)));
        else if (part.startsWith("`") && part.length > 2) p.append(el("code", part.slice(1, -1)));
        else p.append(part.replace(/^[-*] /, "• "));
      }
      return p;
    });
}

function actionNote(action) {
  const p = el("p", "", "did");
  const words = el("span");
  const link = el("a");
  if (action.name === "download_resume") {
    link.href = RESUME_URL;
    link.textContent = "Open the resume";
    words.append(`On my portfolio, ${action.asLink ? "this link appears under the reply" : "the file downloads by itself"}. `, link, " (PDF).");
  } else {
    link.href = PORTFOLIO_URL;
    link.textContent = "Try it there";
    const section = action.input?.section || "right";
    words.append(`On my portfolio, the page scrolls to the ${section} section. `, link, ".");
  }
  p.append(words);
  return p;
}

const seconds = (ms) => `${(ms / 1000).toFixed(2)} seconds`;
const textOf = (content) => content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
const totalMs = (trips) => trips.reduce((sum, trip) => sum + trip.ms, 0);
const answerFrom = (trips) => trips.map((trip) => textOf(trip.reply.content)).filter(Boolean).join("\n\n");

function describe(action) {
  return action.name === "download_resume" ? "download my resume" : `scroll to the ${action.input?.section} section`;
}

function ruleSteps(showsResume) {
  const steps = [["Your browser checked the question against the word rules. One matched.", { cord: 1, colour: "red" }], ["It showed the fixed reply. Claude was never asked."]];
  if (showsResume) steps.push(["On my portfolio, the same rule also shows a link to my resume.", { cord: 2, colour: "blue" }]);
  return steps;
}

function claudeSteps(trips, lookup, live) {
  const steps = [["Your browser checked the question against the word rules. None matched."]];
  trips.forEach((trip, i) => {
    if (i === 0) steps.push(["It sent the question to my server, which passed it to Claude.", { cord: 1, colour: "mustard" }]);
    else steps.push(["The browser reported back, and my server passed that on."]);
    if (lookup && i === 0) {
      const found =
        lookup.kind === "search"
          ? `Claude searched my project documents. My server sent back the ${lookup.passages} closest passages.`
          : "Claude asked for a case study, and my server handed it over.";
      steps.push([found, { cord: 2, colour: "mustard" }]);
    }
    const tool = trip.reply.content.find((block) => block.type === "tool_use");
    if (tool) {
      steps.push([`Claude asked the browser to ${describe(tool)}.`, { cord: 2, colour: "blue", ms: trip.ms }]);
      if (live) steps.push(["This page gave you a link instead."]);
    } else {
      steps.push([i === 0 ? "Claude wrote the reply." : "Claude finished the reply.", { ms: trip.ms }]);
    }
  });
  return steps;
}

function stepList(steps) {
  const box = el("div", "", "steps");
  const list = el("ol");
  for (const [text, { cord, colour, ms } = {}] of steps) {
    const item = el("li");
    const mark = el("span", cord ? String(cord) : "", cord ? "mark numbered" : "mark");
    if (cord) {
      mark.style.borderColor = COLOURS[colour];
      mark.prepend(el("span", "Cable ", "unseen"));
    }
    const words = el("span", text);
    if (ms) words.append(" ", el("b", `${seconds(ms)}.`));
    item.append(mark, words);
    list.append(item);
  }
  box.append(el("h3", "What happened"), list);
  return box;
}

function jsonBlock(value) {
  const pre = el("pre");
  pre.tabIndex = 0;
  for (const part of JSON.stringify(value, null, 2).split(/("(?:[^"\\]|\\.)*"(?:\s*:)?)/)) {
    if (!part.startsWith('"')) pre.append(part);
    else pre.append(el("span", part, part.endsWith(":") ? "key" : "value"));
  }
  return pre;
}

// Each request really carries the whole conversation. Only the new message is shown.
function messageLog(trips) {
  const details = el("details", "", "messages");
  details.append(el("summary", "Read the messages that were sent"));
  details.append(el("p", "The browser sends the whole conversation each time. This shows only the new part."));
  trips.forEach(({ sent, reply, status, ms }, i) => {
    const tool = reply.content.find((block) => block.type === "tool_use");
    const start = i === 0 ? "question sent" : "the browser reports back";
    const end = tool ? `Claude asks for ${tool.name}` : i === 0 ? "Claude replies" : "Claude finishes its reply";
    const trip = el("section", "", "trip");
    const pairs = el("div", "", "pairs");
    for (const [who, body] of [["Browser to server", sent], ["Server to browser", { status, assistantMessage: reply }]]) {
      const figure = el("figure");
      figure.append(el("figcaption", who), jsonBlock(body));
      pairs.append(figure);
    }
    trip.append(el("h3", `Trip ${i + 1}: ${start}, then ${end} (${seconds(ms)})`), pairs);
    details.append(trip);
  });
  return details;
}

// How long the call took and what it cost go straight under the question,
// where they're seen first. A value too long for that stays in the list.
const HEADLINE = { Time: "Took", Charge: "Cost" };
const headlined = ([label, value]) => label in HEADLINE && value.length < 30;

function showTicket({ question, facts, answer, action, status, steps, trips }) {
  const details = el("dl");
  for (const [label, value] of facts.filter((fact) => !headlined(fact))) {
    const row = el("div");
    row.append(el("dt", label), el("dd", value));
    details.append(row);
  }
  const reply = el("div", "", "reply");
  reply.append(el("h2", question));
  const tally = el("p", "", "tally");
  for (const [label, value] of facts.filter(headlined)) {
    const part = el("span", `${HEADLINE[label]} `);
    part.append(el("b", value[0].toLowerCase() + value.slice(1)));
    tally.append(part);
  }
  if (tally.children.length) reply.append(tally);
  if (status) reply.append(el("p", status));
  if (answer) reply.append(...replyParagraphs(answer));
  if (action) reply.append(actionNote(action));
  ticket.replaceChildren(reply, ...(steps ? [stepList(steps)] : []), details, ...(trips ? [messageLog(trips)] : []));
}

function revealOnPhone() {
  if (!oneColumn.matches) return;
  board.querySelector(".lines").scrollIntoView({ block: "start", behavior: reducedMotion.matches ? "auto" : "smooth" });
}

/* Calls */

function startCall(pressed) {
  callId += 1;
  unplugAll();
  for (const button of questionList.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button === pressed));
  }
  return callId;
}

async function answerByRule(question, from, faq, ms, id, animate) {
  await plug(from, "rules-in", "red", id, animate);
  if (id !== callId) return;
  if (faq.resume) await plug("rules-out", "browser-in", "blue", id, animate);
  if (id !== callId) return;
  showTicket({
    question,
    answer: faq.text,
    action: faq.resume ? { name: "download_resume", asLink: true } : null,
    steps: ruleSteps(faq.resume),
    facts: [
      ["Answered by", "A word rule in your browser"],
      ["Time", ms < 1 ? "Under a millisecond" : `${Math.round(ms)} milliseconds`],
      ["Charge", "Nothing"],
      ["Kind of call", "Live. The rule just ran on this page"],
    ],
  });
}

function runRules(question) {
  const begin = performance.now();
  const faq = matchFaq(question);
  return { faq, ms: performance.now() - begin };
}

async function playRecording(call, index, recordedOn, button, animate = true) {
  const id = startCall(button);
  const from = `q${index}`;
  const { faq, ms } = runRules(call.question);
  if (animate) revealOnPhone();
  if (faq) return answerByRule(call.question, from, faq, ms, id, animate);

  await plug(from, "claude-in", "mustard", id, animate);
  if (id !== callId) return;
  if (call.lookup) await plug("claude-out", "study-in", "mustard", id, animate);
  if (call.action && id === callId) await plug("claude-out", "browser-in", "blue", id, animate);
  if (id !== callId) return;

  let route = "Claude. No word rule matched";
  if (call.lookup) route = call.lookup.kind === "search" ? "Claude, after searching my documents" : "Claude, after reading a case study";
  if (call.action) route = "Claude, with help from your browser";
  showTicket({
    question: call.question,
    answer: answerFrom(call.trips),
    action: call.action,
    steps: claudeSteps(call.trips, call.lookup, false),
    trips: call.trips,
    facts: [
      ["Answered by", route],
      ["Time", seconds(totalMs(call.trips)) + (call.trips.length > 1 ? `, over ${call.trips.length} trips` : "")],
      ["Charge", `$${call.usd.toFixed(4)}`],
      ["Kind of call", `Recorded on ${recordedOn}`],
    ],
  });
}

async function askServer(messages) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages, ...VISIT }),
  });
  const data = await response.json();
  if (!data.assistantMessage) throw new Error(`Chatbot returned ${response.status}`);
  return { data, limited: response.status === 429 };
}

// A word rule never reaches my server, so tell it what was asked. Nothing waits on this.
function logRuleAnswer(question, answer) {
  fetch(API_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ logOnly: true, question, answer, ...VISIT }),
  }).catch(() => {});
}

async function askLive(question) {
  const id = startCall(null);
  const { faq, ms } = runRules(question);
  const history = [...liveHistory, { role: "user", content: [{ type: "text", text: question }] }];
  revealOnPhone();

  if (faq) {
    liveHistory = [...history, { role: "assistant", content: [{ type: "text", text: faq.text }] }];
    logRuleAnswer(question, faq.text);
    return answerByRule(question, "live", faq, ms, id, true);
  }

  showTicket({
    question,
    status: "No word rule matched, so this one is with Claude. It usually takes a few seconds.",
    facts: [["Answered by", "Waiting for Claude"], ["Kind of call", "Live"]],
  });

  const connected = plug("live", "claude-in", "mustard", id, true);
  const trips = [];
  let action = null;
  let limited = false;

  try {
    while (trips.length < MAX_TRIPS) {
      const sent = history.at(-1);
      const begin = performance.now();
      const result = await askServer(history);
      limited = result.limited;
      const { assistantMessage, status } = result.data;
      history.push(assistantMessage);
      trips.push({ ms: performance.now() - begin, sent, status, reply: assistantMessage });
      if (status !== "needs_client_action") break;

      action = result.data.action;
      await connected;
      if (id === callId) await plug("claude-out", "browser-in", "blue", id, true);
      history.push({
        role: "user",
        content: assistantMessage.content
          .filter((block) => block.type === "tool_use")
          .map((block) => ({
            type: "tool_result",
            tool_use_id: block.id,
            content: "The visitor is on the page that explains this chatbot, so they were given a link instead.",
          })),
      });
    }
  } catch (error) {
    console.error(error);
    await connected;
    if (id !== callId) return;
    showTicket({
      question,
      status: "The call didn't go through. Check your connection and ask again. The recorded questions still work.",
      facts: [["Answered by", "Nobody"], ["Kind of call", "Live"]],
    });
    return;
  }

  await connected;
  if (id !== callId) return;

  if (limited) {
    showTicket({
      question,
      status: "You've used this hour's 20 AI calls. Try again next hour. The recorded questions still work.",
      facts: [["Answered by", "The hourly limit"], ["Charge", "Nothing"], ["Kind of call", "Live"]],
    });
    return;
  }

  liveHistory = history;
  showTicket({
    question,
    answer: answerFrom(trips),
    action,
    steps: claudeSteps(trips, null, true),
    trips,
    facts: [
      ["Answered by", action ? "Claude, with help from your browser" : "Claude. No word rule matched"],
      ["Time", seconds(totalMs(trips)) + (trips.length > 1 ? `, over ${trips.length} trips` : "")],
      ["Charge", "Usually under one cent. My server doesn't tell this page"],
      ["My notes", "Can't tell if Claude used them. That happens on my server"],
      ["Kind of call", "Live"],
    ],
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question || askButton.disabled) return;
  askButton.disabled = true;
  input.value = "";
  try {
    await askLive(question);
  } finally {
    askButton.disabled = false;
  }
});

/* Set up */

const { recordedOn, calls } = await fetch("recordings.json").then((r) => r.json());

// scripts/prerender-demo.mjs has already written this list into the page. Build it again with its handlers.
questionList.replaceChildren();
calls.forEach((call, index) => {
  const item = el("li");
  const button = el("button", "", "pick");
  button.type = "button";
  button.setAttribute("aria-pressed", "false");
  const jack = el("span", "", "jack");
  jack.dataset.jack = `q${index}`;
  jack.setAttribute("aria-hidden", "true");
  button.append(el("span", call.question), jack);
  button.addEventListener("click", () => playRecording(call, index, recordedOn, button));
  item.append(button);
  questionList.append(item);
});

// Cost of each recorded call, drawn as a cord cut to length.
const costs = calls.filter((call) => call.usd).sort((a, b) => b.usd - a.usd);
const costList = document.getElementById("costs");
for (const { question, usd, trips, lookup, cold } of [...costs, { question: "Anything a word rule answers", usd: 0 }]) {
  let why = "runs in the browser";
  if (usd) why = cold ? "not cached" : "cached";
  if (lookup) why += lookup.kind === "search" ? ", plus a search" : ", plus a case study";
  if (trips?.length > 1) why += `, ${trips.length} trips`;
  const row = el("li");
  const line = el("div", "", usd ? "length" : "length none");
  line.style.setProperty("--share", usd / costs[0].usd);
  const amount = el("div", "", "measure");
  amount.append(line, el("b", usd ? `$${usd.toFixed(4)}` : "Nothing"), el("span", why));
  row.append(el("span", question), amount);
  costList.append(row);
}

// The two questions named in the introduction play the same recording as their button on the board.
for (const shortcut of document.querySelectorAll("[data-try]")) {
  const pick = [...questionList.querySelectorAll("button")].find((button) => button.textContent === shortcut.dataset.try);
  if (pick) shortcut.addEventListener("click", () => pick.click());
  else shortcut.closest(".try").hidden = true;
}

// Open with one call already connected, so the board explains itself. Nothing moves until someone asks.
await document.fonts.ready;
playRecording(calls[0], 0, recordedOn, questionList.querySelector("button"), false);
new ResizeObserver(redraw).observe(board);

// Paper is narrower than most screens. Lay the board out at print width first, so the cords still meet their sockets.
function layOutForPrint(on) {
  printing = on;
  document.documentElement.classList.toggle("printing", on);
  redraw();
}
window.addEventListener("beforeprint", () => layOutForPrint(true));
window.addEventListener("afterprint", () => layOutForPrint(false));
