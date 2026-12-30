import { Aurique } from "./Aurique";
import { JobPilot } from "./JobPilot";
import { LifeOS } from "./LifeOS";
import { PJ } from "./PJ";

function Row({ id, name, what, tech, short }) {
  return (
    <li>
      <a href={`#${id}`} aria-labelledby={`n-${id}`} aria-describedby={`e-${id}`}>
        <b id={`n-${id}`}>{name}</b>
        <span id={`e-${id}`}>{what}</span>
        <span className="t">{tech}</span>
        <span className="tp">{short}</span>
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <path fill="#f58a1f" d="M0 0h44v44H0z" />
          <path d="M22 10v22M12 23l10 10 10-10" fill="none" stroke="#0d1747" strokeWidth="5" />
        </svg>
      </a>
    </li>
  );
}

export function Projects() {
  return (
    <section id="projects" aria-labelledby="h-pro">
      <div className="intro">
        <h2 className="big" id="h-pro">Now look inside my projects</h2>
        <p className="lead">Outside is what you see. Inside is how it works.</p>
        <ul role="list" className="ix">
          <Row
            id="p-lifeos"
            name="LifeOS"
            what="Logs your day from one entry"
            tech="React, TypeScript, Lambda, DynamoDB, Cognito, Claude API"
            short="React, Lambda, Claude API"
          />
          <Row
            id="p-jobpilot"
            name="JobPilot"
            what="Finds jobs, writes my resumes"
            tech="Python, Flask, React, TypeScript, SQLite, Ollama, Lambda"
            short="Python, React, TypeScript, Ollama"
          />
          <Row
            id="p-aurique"
            name="Aurique Life"
            what="The shop for my candle brand"
            tech="React, TypeScript, GSAP, Python, Flask, DynamoDB, SQS, SNS"
            short="React, Flask, DynamoDB"
          />
          <Row
            id="p-pj"
            name="PJ"
            what="The AI assistant on this site"
            tech="React, Node.js, Lambda, DynamoDB, Claude API, RAG"
            short="Node.js, Lambda, Claude API"
          />
        </ul>
      </div>
      <LifeOS />
      <JobPilot />
      <Aurique />
      <PJ />
    </section>
  );
}
