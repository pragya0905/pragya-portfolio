import { Face } from "../Face";
import { OutLink } from "../OutLink";
import { useAsk } from "../../lib/ask";
import { Project } from "./Project";

export function PJ() {
  const ask = useAsk();
  return (
    <Project
      id="p-pj"
      name="PJ"
      color="#b9c6ff"
      heading={
        <>
          PJ<Face />
        </>
      }
      summary="The AI assistant I built for this site. Ask it about my work."
      short="The AI assistant on this site"
      whyTitle="Keeping a public chatbot cheap"
      why={
        <>
          Simple questions, like my tech stack, get a free answer in the browser. The rest go to Claude, with a limit on each visitor and on my total spend.
        </>
      }
      links={
        <>
          <button className="btn" data-ask onClick={ask}>Ask PJ</button>
          <span className="dn-js">PJ needs JavaScript. You can email me instead.</span>
          <OutLink href="https://pj.pragyakumari.com/">More about PJ</OutLink>
          <OutLink href="https://github.com/pragya0905/pragya-portfolio">
            Code<span className="vh"> of PJ on GitHub</span>
          </OutLink>
        </>
      }
      tech="React, Node.js, Lambda, DynamoDB, Claude API, RAG"
      outside={
        <div className="o ct" role="group" aria-label="PJ, outside: what you see">
          <p className="hd">PJ, Pragya’s AI assistant</p>
          <p className="q"><span className="vh">Visitor asks: </span>What’s her tech stack?</p>
          <p>
            <span className="vh">PJ answers: </span>At Amazon she used Java, Spring Boot, Python, React and
            TypeScript, with Lambda, SQS, SNS, ECS and DynamoDB on&nbsp;AWS&nbsp;…
          </p>
          <p className="q">
            <span className="vh">Visitor asks: </span>How does LifeOS keep each user’s data separate?
          </p>
          <p>
            <span className="vh">PJ answers: </span>LifeOS keeps each user’s data separate by using the user ID from
            the verified login token, never one the client&nbsp;sends&nbsp;…
          </p>
        </div>
      }
      inside={
        <div className="i ct" role="group" aria-label="PJ, inside: how it works">
          <div className="xr">
            <h4 className="cap">How PJ answers, and what it costs me</h4>
            <p className="q"><span className="vh">Visitor asks: </span>What’s her tech stack?</p>
            <p className="blk">
              <span><b>A keyword rule answered</b>In the browser, no AI</span>
              <span className="pr"><b>Free</b>under 1 ms</span>
            </p>
            <p className="q">
              <span className="vh">Visitor asks: </span>How does LifeOS keep each user’s data separate?
            </p>
            <p className="blk ai">
              <span>
                <b>Claude searched my notes, then answered</b>Claude Haiku 5.5
              </span>
              <span className="pr"><b>$0.0015</b>6.3 seconds</span>
            </p>
            <p className="blk lim">
              <span>
                <b>A visitor asks too many</b>Past the limit, my server replies without calling Claude. A spending cap is the backup.
              </span>
              <span className="pr"><b>20 an hour</b>per visitor</span>
            </p>
          </div>
        </div>
      }
    />
  );
}
