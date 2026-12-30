import { DynamoDBClient, UpdateItemCommand } from "@aws-sdk/client-dynamodb";
import { converse, textResponse } from "./agent.mjs";
import { saysItDoesntKnow } from "./signals.js";
import { PROMPT_GROUNDED, PROMPT_WITH_SEARCH } from "./context.js";
import { SEARCH_TOOL, TOOLS } from "./tools.js";

const ddb = new DynamoDBClient({});
const RATE_LIMIT_TABLE = process.env.RATE_LIMIT_TABLE || "portfolio-chatbot-ratelimit";
const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX || 20);
const MAX_LOGGED_QUESTION = 500;
const MAX_LOGGED_ANSWER = 2000;
const VISIT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const ALL_TOOLS = [...TOOLS, SEARCH_TOOL];

// What visitors get.
const LIVE = { system: PROMPT_GROUNDED, tools: ALL_TOOLS };

// Which PJ a test run talks to (evals/run.mjs). All of them use the current
// model, so runs from before 30 December 2026 (Claude Haiku 4.5) can't be repeated.
const EVAL_VERSIONS = {
  live: LIVE,
  "no-grounding-rule": { system: PROMPT_WITH_SEARCH, tools: ALL_TOOLS },
};

const JSON_HEADERS = { "content-type": "application/json" };

// CORS preflight: this route is explicit (not the $default catch-all the
// contact-metric Lambda sits on), so API Gateway's own CORS config should
// answer OPTIONS before it ever reaches this handler. Kept as a defensive
// short-circuit anyway — cheap, and matches the sibling Lambda's pattern in
// case an explicit OPTIONS route ever gets added.
export const handler = async (event) => {
  // Test runs invoke this function directly with AWS credentials. A visitor
  // can't get here: API Gateway builds the event itself, and nothing in a web
  // request can add a top-level field to it. Errors are left to surface.
  if (event.evalVersion && !event.requestContext) {
    const version = EVAL_VERSIONS[event.evalVersion];
    if (!version) throw new Error(`Unknown version: ${event.evalVersion}`);
    return converse(event.messages, version);
  }

  const method = event.requestContext?.http?.method;
  if (method === "OPTIONS") {
    return { statusCode: 204, body: "" };
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    body = {};
  }

  // The client-side FAQ layer answers instantly without ever reaching this
  // Lambda, which meant "what are people asking" logs only ever captured
  // Claude-backed exchanges — FAQ-only conversations were invisible. This
  // reuses the same endpoint just to write the log line, skipping Claude
  // entirely (the reply was already shown client-side) and skipping the
  // rate limiter (no Anthropic spend at stake). Anyone can call this, so the
  // text is cut to a sane length before it's stored.
  if (body.logOnly) {
    if (typeof body.question === "string" && typeof body.answer === "string") {
      logConversation({
        ...visitDetails(event, body),
        source: "faq",
        question: body.question.slice(0, MAX_LOGGED_QUESTION),
        answer: body.answer.slice(0, MAX_LOGGED_ANSWER),
      });
    }
    return { statusCode: 204, body: "" };
  }

  const sourceIp = event.requestContext?.http?.sourceIp;
  if (await isRateLimited(sourceIp)) {
    return {
      statusCode: 429,
      headers: JSON_HEADERS,
      body: JSON.stringify(
        textResponse(
          "That's a lot of questions for one hour. Please try again later, or email Pragya.",
        ),
      ),
    };
  }

  const messages = Array.isArray(body.messages) ? body.messages : null;

  if (!messages || messages.length === 0) {
    return { statusCode: 400, headers: JSON_HEADERS, body: JSON.stringify({ error: "messages required" }) };
  }

  try {
    const startedAt = Date.now();
    const { result, stats } = await converse(messages, LIVE);
    const answer = textOf(result.assistantMessage);
    logConversation({
      ...visitDetails(event, body),
      source: "claude",
      // The browser calls back after scrolling or downloading. That's the
      // second half of one question, so it mustn't be counted as another.
      followUp: !textOf(messages.at(-1)),
      ms: Date.now() - startedAt,
      didntKnow: saysItDoesntKnow(answer),
      ...stats,
      question: lastQuestion(messages),
      answer,
    });
    return { statusCode: 200, headers: JSON_HEADERS, body: JSON.stringify(result) };
  } catch (err) {
    console.error(err);
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify(
        textResponse("Something went wrong on my end. Please try again, or email Pragya."),
      ),
    };
  }
};

const textOf = (message) =>
  (Array.isArray(message?.content) ? message.content : [])
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n");

const lastQuestion = (messages) => textOf(messages.findLast((m) => m.role === "user" && textOf(m)));

// The site comes from the Origin header, which page scripts can't set. The
// visit ID is a random value the browser keeps for one tab (src/lib/visit.js).
// It says nothing about who the visitor is, and their IP is never logged.
function visitDetails(event, body) {
  const origin = event.headers?.origin || "";
  let site = "other";
  if (/^https:\/\/(www\.)?pragyakumari\.com$|^https:\/\/d1aa6im9pyy9sf\.cloudfront\.net$/.test(origin)) site = "portfolio";
  if (/^https:\/\/pj\.pragyakumari\.com$|^https:\/\/d26jobzf0f4w2e\.cloudfront\.net$/.test(origin)) site = "explainer";
  return {
    visit: VISIT_ID_PATTERN.test(body.visitId) ? body.visitId : null,
    site,
    owner: body.owner === true,
  };
}

// Kept in CloudWatch Logs rather than sent to GA4 — this is real visitor
// free-text (possibly including a name), so it stays inside our own AWS
// account instead of being shipped to a third party. Queryable via Logs
// Insights: filter @message like /^conversation/. Full answer text, no
// truncation — traffic volume here means the log cost is negligible, and a
// cut-off mid-sentence answer defeats the point of being able to read it.
// `npm run chat:stats` and the dashboard read these fields, so keep the
// question and answer last: their queries match on the raw text of the line.
function logConversation(entry) {
  console.log("conversation", JSON.stringify(entry));
}

// Fixed-window limiter: one DynamoDB item per (ip, hour-bucket), TTL'd to
// expire an hour after creation. Known limitation: a visitor can send up to
// RATE_LIMIT_MAX requests right at the end of one window and again right at
// the start of the next — acceptable at portfolio scale, where the
// Anthropic Console spend cap is the real backstop, not this counter.
async function isRateLimited(ip) {
  if (!ip) return false; // fail open rather than block legitimate traffic if sourceIp is ever missing

  const hourBucket = Math.floor(Date.now() / 3_600_000);
  const rateKey = `${ip}#${hourBucket}`;
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;

  const result = await ddb.send(
    new UpdateItemCommand({
      TableName: RATE_LIMIT_TABLE,
      Key: { ip: { S: rateKey } },
      UpdateExpression: "ADD #count :incr SET #ttl = if_not_exists(#ttl, :expiresAt)",
      ExpressionAttributeNames: { "#count": "count", "#ttl": "ttl" },
      ExpressionAttributeValues: { ":incr": { N: "1" }, ":expiresAt": { N: String(expiresAt) } },
      ReturnValues: "UPDATED_NEW",
    }),
  );

  const count = Number(result.Attributes?.count?.N || "0");
  return count > RATE_LIMIT_MAX;
}
