import { useEffect, useRef, useState } from "react";
import { SOCIAL_LINKS } from "../data/content";
import { Face } from "./Face";
import { OutLink } from "./OutLink";
import { useAsk } from "../lib/ask";

export function Contact() {
  const ask = useAsk();
  const emailRef = useRef(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SOCIAL_LINKS.email);
      setCopied("Copied");
    } catch {
      // No clipboard access: select the address so it can be copied by hand.
      getSelection().selectAllChildren(emailRef.current);
      setCopied("Selected");
    }
  };

  return (
    <footer className="end" id="contact" aria-labelledby="h-end">
      <h2 className="big" id="h-end">
        <span className="nw">Like what’s inside?</span>{" "}
        <span className="nw">Write to me</span>
      </h2>
      <p className="jb">
        I’m looking for a full-time role in <span className="nw">full-stack</span>, cloud or AI. I can start now, and I’m open to remote work or relocation.
      </p>
      <p className="ml">
        <a className="m" ref={emailRef} href={`mailto:${SOCIAL_LINKS.email}`}>{SOCIAL_LINKS.email}</a>
        <button id="cp" type="button" aria-label="Copy email address" onClick={copy}>
          {copied || "Copy email"}
        </button>
        <span className="vh" role="status">{copied && `Email address ${copied.toLowerCase()}`}</span>
      </p>
      <nav aria-label="Contact">
        <OutLink className="btn" href={SOCIAL_LINKS.resumeUrl}>Get my resume</OutLink>
        <OutLink href="https://www.linkedin.com/in/pragya58/">LinkedIn</OutLink>
        <OutLink href="https://github.com/pragya0905">GitHub</OutLink>
        <button data-ask onClick={ask}>Not sure yet? Ask PJ</button>
      </nav>
      <button className="eb" data-ask onClick={ask} aria-hidden="true" tabIndex={-1}><Face /></button>
    </footer>
  );
}
