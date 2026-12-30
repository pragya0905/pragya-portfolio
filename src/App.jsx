import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Amazon } from "./components/Amazon";
import { Chat } from "./components/Chat";
import { Contact } from "./components/Contact";
import { Face } from "./components/Face";
import { Hero } from "./components/Hero";
import { Nav } from "./components/Nav";
import { Pj } from "./components/Pj";
import { PocketPj } from "./components/PocketPj";
import { Projects } from "./components/projects/Projects";
import { Work } from "./components/Work";
import { TOPICS } from "./data/chatbotFaq";
import { useChat } from "./hooks/useChat";
import { trackEvent } from "./lib/analytics";
import { AskContext } from "./lib/ask";
import { followInput, followLayout, roomy } from "./lib/layout";
import { startPage } from "./lib/page";
import { startPj } from "./lib/pj";
import { startProjects } from "./lib/projects";
import { startScanner } from "./lib/scanner";
import { createScope } from "./lib/scope";
import { placeOf, startTracking } from "./lib/tracking";

const watchRoom = (onChange) => {
  roomy.addEventListener("change", onChange);
  return () => roomy.removeEventListener("change", onChange);
};

export default function App() {
  const [both, setBoth] = useState(false); // are both boxes X-rayed?
  const [topic, setTopic] = useState("hero");
  const [atEnd, setAtEnd] = useState(false);
  const [draft, setDraft] = useState("");
  // Laptops get PJ on the page. Smaller screens open the chat in a window.
  const inBalloon = useSyncExternalStore(watchRoom, () => roomy.matches, () => false);

  const pjRef = useRef(null);
  const windowRef = useRef(null);
  const openerRef = useRef(null);
  const openedAtRef = useRef(null);
  const askedFromRef = useRef(null); // the button that opened the chat, for the counts

  const travel = useCallback(() => pjRef.current?.travel(), []);
  const { messages, pending, sendMessage } = useChat({ onScroll: travel });
  const countRef = useRef(0);
  useEffect(() => {
    countRef.current = messages.length;
  }, [messages]);

  const countOpen = useCallback(() => {
    const from = askedFromRef.current ?? "mascot";
    askedFromRef.current = null;
    if (openedAtRef.current) return;
    openedAtRef.current = Date.now();
    trackEvent("pj_chat_opened", { from });
  }, []);
  const countClose = useCallback(() => {
    if (!openedAtRef.current) return;
    trackEvent("chatbot_closed", {
      total_messages: countRef.current,
      session_duration_ms: Date.now() - openedAtRef.current,
    });
    openedAtRef.current = null;
  }, []);

  useEffect(() => {
    const scope = createScope();
    let scanner;
    let projects;
    followInput(scope);
    followLayout(scope, () => {
      projects.refresh();
      scanner.place();
    });
    scanner = startScanner(scope, { onBoth: setBoth });
    projects = startProjects(scope);
    startPage(scope);
    startTracking(scope);
    const pj = startPj(scope, {
      hasChat: () => countRef.current > 0,
      onTopic: setTopic,
      onTalk: (talk) => {
        if (!talk) return countClose();
        countOpen();
        // PJ measures the balloon right after this, so its words have to be in place.
        flushSync(() => {
          setTopic(talk.topic);
          setAtEnd(talk.atEnd);
        });
      },
    });
    pjRef.current = pj;
    return () => {
      scope.end();
      pj.end();
    };
  }, [countOpen, countClose]);

  // PJ reacts to the conversation.
  const last = messages.at(-1);
  useEffect(() => {
    if (last?.role === "user") pjRef.current.listen();
    if (last?.source === "rule") pjRef.current.wink();
  }, [last]);
  useEffect(() => {
    if (!pending) return;
    const pj = pjRef.current;
    pj.thinking(true);
    return () => pj.thinking(false);
  }, [pending]);

  const ask = useCallback(
    (event) => {
      const button = event.currentTarget;
      askedFromRef.current = placeOf(button);
      if (roomy.matches) return pjRef.current.summon(button);
      openerRef.current = button.tabIndex < 0 ? document.querySelector(".end nav button") : button;
      countOpen();
      windowRef.current.showModal();
    },
    [countOpen],
  );
  const closed = () => {
    countClose();
    openerRef.current?.focus({ preventScroll: true });
    window.dispatchEvent(new Event("chatwindowclosed"));
  };
  useEffect(() => {
    if (inBalloon) windowRef.current.close();
  }, [inBalloon]);

  const chat = { messages, pending, onSend: sendMessage, topic, draft, setDraft };
  const chatting = messages.length > 0;

  return (
    <AskContext value={ask}>
      <a className="skip" href="#main">Skip to main content</a>
      <Nav />
      <Pj heading={chatting ? "PJ, Pragya’s AI assistant" : TOPICS[topic].title} chatting={chatting} atEnd={atEnd}>
        {inBalloon && <Chat {...chat} atEnd={atEnd} />}
      </Pj>
      <main id="main" tabIndex={-1}>
        <Hero both={both} />
        <Amazon />
        <Work />
        <Projects />
      </main>
      <Contact />
      <PocketPj />
      <dialog id="chat" aria-labelledby="ct" ref={windowRef} onClose={closed}>
        <div className="dt">
          <h2 id="ct"><Face />Ask PJ</h2>
          <button type="button" onClick={() => windowRef.current.close()}>Close</button>
        </div>
        <div id="slot">{!inBalloon && <Chat {...chat} />}</div>
      </dialog>
    </AskContext>
  );
}
