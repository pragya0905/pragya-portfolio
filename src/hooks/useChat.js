import { useCallback, useRef, useState } from "react";
import { CHATBOT_API_URL, SOCIAL_LINKS } from "../data/content";
import { matchFaq, ESCALATION_PATTERN } from "../data/chatbotFaq";
import { trackEvent } from "../lib/analytics";
import { showSection } from "../lib/page";
import { VISIT } from "../lib/visit";
import { saysItDoesntKnow } from "../../lambda/chatbot/signals.js";

const MAX_CLIENT_ACTION_ROUNDTRIPS = 4;

// Client-side tools the backend can hand control back for — see
// lambda/chatbot/tools.js's CLIENT_TOOL_NAMES for the server-side half of
// this contract. Names/shapes must stay in sync across both.
const CLIENT_ACTIONS = {
  scroll_to_section: ({ section } = {}) => showSection(section),
  download_resume: () => {
    if (!SOCIAL_LINKS.resumeUrl) return;
    trackEvent("resume_download", { from: "chat" });
    const link = document.createElement("a");
    link.href = SOCIAL_LINKS.resumeUrl;
    link.download = "";
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
};

function textOf(content) {
  return content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}

// FAQ matches answer instantly client-side and never reach the Lambda, so
// without this, "what are people asking" logs only ever captured
// Claude-backed exchanges. Reuses the same /chat endpoint just to write the
// log line — the Lambda skips Claude and the rate limiter entirely for
// logOnly requests. Fire-and-forget, matching the contact-form metric's
// pattern: a logging hiccup should never affect the UX the visitor already saw.
function logFaqConversation(question, answer) {
  fetch(CHATBOT_API_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ logOnly: true, question, answer, ...VISIT }),
  }).catch(() => {});
}

// `onScroll` is called just before PJ scrolls the page itself.
export function useChat({ onScroll }) {
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  // Full Anthropic-format history sent to the backend each call. Kept in a
  // ref (not state) since it updates multiple times within one async flow
  // and doesn't need to trigger renders itself — `messages` does that.
  // NOTE: can't seed this with the static greeting bubble as an assistant
  // turn — the Anthropic API requires the first message in the array to
  // have role "user", so an assistant-first seed would 400 on every single
  // request. The greeting is display-only; see context.js's system prompt
  // for how the backend handles a visitor replying with a bare name.
  const historyRef = useRef([]);

  // `details` says how a message came about: `source` (typed, suggested, rule,
  // claude or error), `seconds`, and `resume` when the resume link should show.
  const appendDisplay = useCallback((role, text, details) => {
    if (!text) return;
    setMessages((prev) => [...prev, { id: prev.length, role, text, ...details }]);
  }, []);

  const runClientAction = useCallback(
    (action) => {
      if (action.name === "scroll_to_section") onScroll();
      CLIENT_ACTIONS[action.name]?.(action.input);
    },
    [onScroll],
  );

  const continueConversation = useCallback(async () => {
    setPending(true);
    const askedAt = Date.now();
    try {
      for (let i = 0; i < MAX_CLIENT_ACTION_ROUNDTRIPS; i++) {
        const res = await fetch(CHATBOT_API_URL, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: historyRef.current, ...VISIT }),
        });
        const data = await res.json();

        historyRef.current = [...historyRef.current, data.assistantMessage];
        const replyText = textOf(data.assistantMessage.content);
        appendDisplay("assistant", replyText, { source: "claude", seconds: (Date.now() - askedAt) / 1000 });
        if (saysItDoesntKnow(replyText)) trackEvent("chatbot_fallback");

        if (data.status !== "needs_client_action") break;

        runClientAction(data.action);
        historyRef.current = [
          ...historyRef.current,
          {
            role: "user",
            content: [{ type: "tool_result", tool_use_id: data.action.toolUseId, content: "done" }],
          },
        ];
        // loop again so Claude can finish responding after the action runs
      }
    } catch (err) {
      trackEvent("chatbot_error", { message: err?.message || "unknown" });
      appendDisplay("assistant", "That didn’t work. Please try again, or email Pragya.", { source: "error", resume: true });
    } finally {
      setPending(false);
    }
  }, [appendDisplay, runClientAction]);

  const sendMessage = useCallback(
    (text, source = "typed") => {
      const trimmed = text.trim();
      if (!trimmed || pending) return;

      if (source === "suggested") {
        trackEvent("chatbot_quick_reply", { button_text: trimmed });
      } else {
        trackEvent("pj_message_sent", { message_length: trimmed.length });
      }
      if (ESCALATION_PATTERN.test(trimmed)) {
        trackEvent("chatbot_escalation", { total_messages_before_escalation: messages.length });
      }

      appendDisplay("user", trimmed, { source });
      historyRef.current = [...historyRef.current, { role: "user", content: [{ type: "text", text: trimmed }] }];

      const faq = matchFaq(trimmed);
      if (faq) {
        appendDisplay("assistant", faq.text, { source: "rule", resume: faq.resume });
        historyRef.current = [
          ...historyRef.current,
          { role: "assistant", content: [{ type: "text", text: faq.text }] },
        ];
        logFaqConversation(trimmed, faq.text);
        return;
      }

      continueConversation();
    },
    [appendDisplay, continueConversation, messages.length, pending],
  );

  return { messages, pending, sendMessage };
}
