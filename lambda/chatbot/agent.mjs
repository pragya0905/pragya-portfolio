import { TOOLS, CLIENT_TOOL_NAMES, runServerTool } from "./tools.js";
import { SYSTEM_PROMPT } from "./context.js";

const MODEL = "claude-haiku-5-5";
const MAX_TOOL_ITERATIONS = 4;

export function textResponse(text) {
  return { status: "done", assistantMessage: { role: "assistant", content: [{ type: "text", text }] } };
}

// Runs one visitor turn. `result` goes back to the browser; `stats` is only
// for the logs.
export async function converse(messages, { system = SYSTEM_PROMPT, tools = TOOLS } = {}) {
  const stats = { tools: [], found: [], calls: 0, tokens: { in: 0, cacheWrite: 0, cacheRead: 0, out: 0 } };
  let history = messages;

  for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
    const response = await callAnthropic(history, system, tools);
    stats.calls += 1;
    stats.stopReason = response.stop_reason;
    stats.tokens.in += response.usage?.input_tokens || 0;
    stats.tokens.cacheWrite += response.usage?.cache_creation_input_tokens || 0;
    stats.tokens.cacheRead += response.usage?.cache_read_input_tokens || 0;
    stats.tokens.out += response.usage?.output_tokens || 0;

    // Declined by a safety filter, or ran out of room before saying anything.
    if (response.stop_reason !== "tool_use" && !response.content.some((block) => block.type === "text" && block.text.trim())) {
      return { stats, result: textResponse("I can't answer that one. Try asking about Pragya's work, or email her.") };
    }

    if (response.stop_reason !== "tool_use") {
      return { stats, result: { status: "done", assistantMessage: { role: "assistant", content: response.content } } };
    }

    const toolUseBlocks = response.content.filter((block) => block.type === "tool_use");
    stats.tools.push(...toolUseBlocks.map((block) => block.name));
    const clientToolBlock = toolUseBlocks.find((block) => CLIENT_TOOL_NAMES.has(block.name));

    if (clientToolBlock) {
      // The browser answers one tool call, and the API rejects a reply that
      // leaves any other call unanswered. Drop the others here; Claude asks
      // for them again on the next turn if it still needs them.
      const content = response.content.filter((block) => block.type !== "tool_use" || block === clientToolBlock);
      return {
        stats,
        result: {
          status: "needs_client_action",
          assistantMessage: { role: "assistant", content },
          action: { name: clientToolBlock.name, input: clientToolBlock.input, toolUseId: clientToolBlock.id },
        },
      };
    }

    // Every tool_use block in this turn is a server tool — resolve them
    // locally and loop back to let Claude continue with the results.
    const toolResults = await Promise.all(
      toolUseBlocks.map(async (block) => ({
        type: "tool_result",
        tool_use_id: block.id,
        content: String(await runServerTool(block.name, block.input, stats.found)),
      })),
    );

    history = [...history, { role: "assistant", content: response.content }, { role: "user", content: toolResults }];
  }

  return {
    stats,
    result: textResponse("I couldn't find that just now. Try asking it another way, or email Pragya."),
  };
}

async function callAnthropic(messages, system, tools) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "thinking-binding-controls-2026-08-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 3000, // includes the model's thinking, which visitors never see
      output_config: { effort: "medium" },
      // The browser keeps PJ's replies but not the lookups behind them, so the
      // history isn't exactly what the model saw. This drops old thinking
      // instead of failing the request.
      thinking: { type: "adaptive", block_binding: { prefix_mismatch_behavior: "drop_block" } },
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      tools,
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
