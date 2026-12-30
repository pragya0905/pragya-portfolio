import { useEffect, useRef, useState } from "react";
import { Face } from "./Face";
import { roomy } from "../lib/layout";
import { useAsk } from "../lib/ask";

const HELLO_LASTS = 6000;

// PJ on phones and tablets: a small box in the corner that opens the chat. It stays put,
// says hello once, and is away while the opening or the big box at the end is on screen.
// Laptops get the one that moves (Pj.jsx).
export function PocketPj() {
  const ask = useAsk();
  const [inOpening, setInOpening] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [hello, setHello] = useState(false);
  const greeted = useRef(false);
  const shown = !inOpening && !atEnd;

  useEffect(() => {
    // The opening counts until its lower edge is past the middle of the screen.
    const opening = new IntersectionObserver(([entry]) => setInOpening(entry.isIntersecting), {
      rootMargin: "-50% 0px 0px 0px",
    });
    const end = new IntersectionObserver(([entry]) => setAtEnd(entry.isIntersecting));
    opening.observe(document.querySelector(".hero"));
    end.observe(document.querySelector(".end"));
    return () => {
      opening.disconnect();
      end.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!shown || roomy.matches || greeted.current) return;
    const start = setTimeout(() => {
      greeted.current = true;
      setHello(true);
    }, 700);
    return () => clearTimeout(start);
  }, [shown]);
  useEffect(() => {
    if (!hello) return;
    const stop = setTimeout(() => setHello(false), HELLO_LASTS);
    return () => clearTimeout(stop);
  }, [hello]);

  const open = (event) => {
    greeted.current = true;
    setHello(false);
    ask(event);
  };

  return (
    <button
      className={`ppj${shown ? " up" : ""}${hello ? " hi" : ""}`}
      type="button"
      data-ask
      onClick={open}
      aria-label="Ask PJ, Pragya’s AI assistant"
    >
      <span className="ppb" aria-hidden="true">Hi, I’m PJ. Ask me anything!</span>
      <Face />
    </button>
  );
}
