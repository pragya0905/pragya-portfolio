import { SOCIAL_LINKS } from "../data/content";
import { Face } from "./Face";
import { OutLink } from "./OutLink";
import { useAsk } from "../lib/ask";

export function Nav() {
  const ask = useAsk();
  return (
    <header className="nav">
      <a className="me" href="#top">Pragya Kumari</a>
      <nav className="hs" aria-label="Main">
        <a href="#jobs">Experience</a>
        <a href="#projects">Projects</a>
        <a href="#contact">Contact</a>
        <OutLink className="x1" href="https://www.linkedin.com/in/pragya58/">LinkedIn</OutLink>
        <OutLink className="x1" href="https://github.com/pragya0905">GitHub</OutLink>
      </nav>
      <details className="mb" id="mb">
        <summary><span className="mw">Menu</span><span className="mo">More</span></summary>
        <nav aria-label="Menu">
          <a className="x2" href="#amazon">Amazon project</a>
          <a className="x2" href="#jobs">Experience</a>
          <a className="x2" href="#skills">Skills</a>
          <a className="x2" href="#projects">Projects</a>
          <a className="x2" href="#contact">Contact</a>
          <OutLink href="https://www.linkedin.com/in/pragya58/">LinkedIn</OutLink>
          <OutLink href="https://github.com/pragya0905">GitHub</OutLink>
        </nav>
      </details>
      <button className="ask" data-ask onClick={ask}>
        <span className="sl" aria-hidden="true">
          <Face />
        </span>
        <span>Ask PJ<i>, my AI</i></span>
      </button>
      <OutLink className="r" href={SOCIAL_LINKS.resumeUrl}>Resume</OutLink>
    </header>
  );
}
