import { TOOLS, CLIENT_TOOL_NAMES, runServerTool } from "./tools.js";
import { SYSTEM_PROMPT } from "./context.js";

const MODEL = "claude-haiku-4-5-20251001";
const MAX_TOOL_ITERATIONS = 4;

export function textResponse(text) {
  return { status: "done", assistantMessage: { role: "assistant", content: [{ type: "text", text }] } };
}

// Runs one visitor turn. `result` goes back to the browser; `stats` is only
// for the logs.
export async function converse(messages, systemPrompt = SYSTEM_PROMPT) {
  const stats = { tools: [], calls: 0, tokens: { in: 0, cacheWrite: 0, cacheRead: 0, out: 0 } };
  let history = messages;

  for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
    const response = await callAnthropic(history, systemPrompt);
    stats.calls += 1;
    stats.stopReason = response.stop_reason;
    stats.tokens.in += response.usage?.input_tokens || 0;
    stats.tokens.cacheWrite += response.usage?.cache_creation_input_tokens || 0;
    stats.tokens.cacheRead += response.usage?.cache_read_input_tokens || 0;
    stats.tokens.out += response.usage?.output_tokens || 0;

    if (response.stop_reason !== "tool_use") {
      return { stats, result: { status: "done", assistantMessage: { role: "assistant", content: response.content } } };
    }

    const toolUseBlocks = response.content.filter((block) => block.type === "tool_use");
    stats.tools.push(...toolUseBlocks.map((block) => block.name));
    const clientToolBlock = toolUseBlocks.find((block) => CLIENT_TOOL_NAMES.has(block.name));

    if (clientToolBlock) {
      return {
        stats,
        result: {
          status: "needs_client_action",
          assistantMessage: { role: "assistant", content: response.content },
          action: { name: clientToolBlock.name, input: clientToolBlock.input, toolUseId: clientToolBlock.id },
        },
      };
    }

    // Every tool_use block in this turn is a server tool — resolve them
    // locally and loop back to let Claude continue with the results.
    const toolResults = toolUseBlocks.map((block) => ({
      type: "tool_result",
      tool_use_id: block.id,
      content: String(runServerTool(block.name, block.input)),
    }));

    history = [...history, { role: "assistant", content: response.content }, { role: "user", content: toolResults }];
  }

  return {
    stats,
    result: textResponse("I couldn't pull that up right now — try asking differently, or use the contact form below."),
  };
}

async function callAnthropic(messages, systemPrompt) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      system: [{ type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } }],
      tools: TOOLS,
      messages,
    }),
  });

  if (!res.ok) {
    throw new Error(`Anthropic API error ${res.status}: ${await res.text()}`);
  }

  const body = await res.json();
  // Cheap cost visibility: cache_read_input_tokens > 0 confirms prompt
  // caching is actually paying off, not silently no-op'ing.
  console.log("usage", JSON.stringify(body.usage));
  return body;
}
