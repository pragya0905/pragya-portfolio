import { useEffect, useEffectEvent, useRef, useState } from "react";
import { GREETING_TEXT, suggestQuestions } from "../data/chatbotFaq";
import { SOCIAL_LINKS } from "../data/content";
import { mouse, usingKeys } from "../lib/layout";
import { ChatMessage } from "./ChatMessage";
import { OutLink } from "./OutLink";

function howItWasAnswered({ source, seconds }) {
  if (source === "rule") return "A keyword rule answered in your browser. Free.";
  if (source === "claude") return `Claude answered in ${seconds.toFixed(1)} seconds.`;
  return null;
}

// The conversation itself. It sits in PJ's balloon on laptops and in a window on
// smaller screens. `draft` lives above it, so half a question survives the move.
export function Chat({ messages, pending, onSend, topic, atEnd = false, draft, setDraft }) {
  const [more, setMore] = useState(false);
  const chatRef = useRef(null);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const triesRef = useRef(null);

  const questions = messages.filter((message) => message.role === "user");
  const started = questions.length > 0;
  const lastQuestion = questions.at(-1);

  // After the first question, fewer suggestions leave more room for the answer.
  let count = 3;
  if (started && !more) count = atEnd ? 0 : window.innerHeight < 760 ? 1 : 2;
  const suggestions = suggestQuestions(topic, questions.map(({ text }) => text)).slice(0, count);

  useEffect(() => setMore(false), [topic, atEnd, questions.length]);

  // Every new question scrolls to the top of the list, so its answer is in view.
  useEffect(() => {
    const question = [...logRef.current.querySelectorAll(".q")].at(-1);
    if (!question) return;
    const pane = getComputedStyle(logRef.current).overflowY === "visible" ? chatRef.current : logRef.current;
    pane.scrollTop += question.getBoundingClientRect().top - pane.getBoundingClientRect().top - 8;
    // Long answers can be scrolled with the keyboard.
    logRef.current.tabIndex = logRef.current.scrollHeight > logRef.current.clientHeight + 2 ? 0 : -1;
  }, [messages, pending]);

  // Someone who typed keeps typing. Someone who pressed a suggestion by keyboard
  // moves on to the next one. On a touch screen the question gets the focus, so
  // the answer is read next.
  const moveFocus = useEffectEvent(() => {
    if (!lastQuestion) return;
    let next = [...logRef.current.querySelectorAll(".q")].at(-1);
    if (lastQuestion.source === "typed" || (mouse.matches && !usingKeys())) next = inputRef.current;
    else if (usingKeys()) next = triesRef.current.querySelector("button") ?? inputRef.current;
    next.focus({ preventScroll: true });
  });
  useEffect(() => moveFocus(), [lastQuestion?.id]);

  const showMore = () => {
    setMore(true);
    if (usingKeys()) requestAnimationFrame(() => triesRef.current?.querySelector("button")?.focus({ preventScroll: true }));
  };

  const submit = (event) => {
    event.preventDefault();
    if (pending || !draft.trim()) return;
    onSend(draft, "typed");
    setDraft("");
  };

  return (
    <div id="tb" className={started ? "asked" : undefined} ref={chatRef}>
      <div id="log" role="log" aria-label="Conversation with PJ" tabIndex={-1} ref={logRef}>
        <p className="hi">{GREETING_TEXT}</p>
        {messages.map((message) =>
          message.role === "user" ? (
            <p key={message.id} className="q" tabIndex={-1}>
              <span className="vh">You asked: </span>
              {message.text}
            </p>
          ) : (
            <div key={message.id}>
              <ChatMessage text={message.text} />
              {howItWasAnswered(message) && <p className="src">{howItWasAnswered(message)}</p>}
            </div>
          ),
        )}
        {pending && <p>Looking it up…</p>}
      </div>
      <div id="tries" role="group" aria-label="Suggested questions" ref={triesRef}>
        {suggestions.map((question) => (
          <button key={question} type="button" disabled={pending} onClick={() => onSend(question, "suggested")}>
            {question}
          </button>
        ))}
        {started && !more && (
          <button type="button" onClick={showMore}>More questions</button>
        )}
      </div>
      {(questions.length > 1 || messages.some(({ resume }) => resume)) && (
        <p id="cta">
          <a href={`mailto:${SOCIAL_LINKS.email}`}>Email Pragya</a>
          <OutLink href={SOCIAL_LINKS.resumeUrl}>Get her resume</OutLink>
        </p>
      )}
      <form id="f" onSubmit={submit}>
        <input
          id="box"
          name="question"
          aria-label="Your question for PJ"
          placeholder="Ask a question…"
          autoComplete="off"
          maxLength={500}
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button className="btn" aria-disabled={pending}>Ask</button>
      </form>
      <p className="dr">
        Questions are saved, so leave out anything private.{" "}
        <OutLink href="https://pj.pragyakumari.com/">How PJ works</OutLink>
      </p>
    </div>
  );
}
