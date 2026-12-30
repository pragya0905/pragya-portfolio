import { useEffect, useState } from "react";
import jobs from "../../assets/jp-w.webp";
import jobsPhone from "../../assets/jp-p.webp";
import { OutLink } from "../OutLink";
import { layoutChanged } from "../../lib/layout";
import { Project } from "./Project";

const LINES = ["Added skills", "Wrong number", "Vague claim"];

export function JobPilot() {
  const [line, setLine] = useState(0);
  const [verdict, setVerdict] = useState("");
  useEffect(layoutChanged, [line]);

  const shown = (i) => (i === line ? "c1" : "c1 off");
  const choose = (i) => {
    setLine(i);
    setVerdict(LINES[i] + (i === 2 ? ": not caught." : ": line thrown away."));
  };

  return (
    <Project
      id="p-jobpilot"
      name="JobPilot"
      color="#ffb35c"
      summary="My job-search tool. It finds jobs, writes a resume for each one that fits, and checks every name and number."
      short="Finds jobs, writes and checks resumes"
      whyTitle="Catching what the AI makes up"
      why={
        <>
          My small AI model made something up in 12 of 18 resume lines. Showing it only the skills that fit cut that to 5. Checking every name and number with plain code cut it to 3. I read every resume for the rest. <OutLink href="https://jobpilot.pragyakumari.com/#every-line">See all 36
          lines<span className="vh"> of the JobPilot test</span></OutLink>
        </>
      }
      links={
        <OutLink className="btn" href="https://jobpilot.pragyakumari.com/">
          Try the demo<span className="vh"> of JobPilot</span>
        </OutLink>
      }
      fact="JobPilot has read 10,000+ job ads so I don’t have to."
      phoneFacts={
        <>
          <p className="gm">
            Real lines from Gemma 3 (4B), a small AI model. I invented the candidate.
          </p>
          <p><b>JobPilot has read 10,000+ job ads so I don’t have to.</b></p>
        </>
      }
      tech="On my laptop: Python, Flask, React, SQLite, Ollama. On AWS: Lambda and S3 to collect the ads."
      outside={
        <div className="o sc" role="group" aria-label="JobPilot, outside: what you see">
          <figure>
            <picture>
              <source media="(max-width:599px)" srcSet={jobsPhone} width={1198} height={1726} />
              <img
                src={jobs}
                alt="JobPilot’s list of the best jobs to apply to, with sample data"
                loading="lazy"
                width={2508}
                height={1262}
              />
            </picture>
            <figcaption>
              Sample jobs. Fit is the AI’s score. ATS counts the ad’s skills that the resume names.
            </figcaption>
          </figure>
        </div>
      }
      inside={
        <div className="i sc" role="group" aria-label="JobPilot, inside: how it works">
          <div className="xr">
            <p className="sm top">
              Real lines from Gemma 3 (4B), a small AI model. I invented the candidate.
            </p>
            <div className="tabs" role="group" aria-label="Choose a line the AI wrote">
              {LINES.map((name, i) => (
                <button key={name} type="button" aria-pressed={i === line} onClick={() => choose(i)}>
                  {name}
                </button>
              ))}
            </div>
            <p className={line === 2 ? "key sm k3" : "key sm"} aria-hidden="true">
              <span className="ok">In the record</span>
              <span className="bad">Not in the record</span>
              <span className="ms">Made up, missed</span>
            </p>
            <p className="vh" role="status">{verdict}</p>
            <div className="cs">
              <div className={shown(0)}>
                <div>
                  <h4 className="cap">The invented candidate’s record</h4>
                  <p className="line">
                    Added plain-language search over <span className="ok">6,000 planting
                    notes</span> with <span className="ok">embeddings and an LLM</span>&nbsp;…
                  </p>
                </div>
                <div>
                  <h4 className="cap">What the AI wrote</h4>
                  <p className="line">
                    Developed a search application using <span className="bad">Java, Spring Boot, and
                    PostgreSQL<span className="vh"> (not in the record)</span></span> …
                    over <span className="ok">6,000 planting notes</span>&nbsp;…
                  </p>
                </div>
                <p className="blk bad">
                  <b>Line thrown away</b>Java, Spring Boot and PostgreSQL aren’t in the record, so the resume uses the candidate’s own line instead.
                </p>
              </div>
              <div className={shown(1)}>
                <div>
                  <h4 className="cap">The invented candidate’s record</h4>
                  <p className="line">
                    Rebuilt the calendar page … Load time went from <span className="ok">3.5
                    seconds</span> to <span className="ok">1.2 seconds</span>.
                  </p>
                </div>
                <div>
                  <h4 className="cap">What the AI wrote</h4>
                  <p className="line">
                    Reduced calendar page load time by <span className="bad">68.6%<span className="vh"> (not in
                    the
                    record)</span></span> (from <span className="ok">3.5s</span> to <span className="ok">1.2s</span>)&nbsp;…
                  </p>
                </div>
                <p className="blk bad">
                  <b>Line thrown away</b>68.6% isn’t in the record. It’s also wrong: the right answer is 65.7%.
                </p>
              </div>
              <div className={shown(2)}>
                <div>
                  <h4 className="cap">The invented candidate’s record</h4>
                  <p className="line">
                    Made a scanning screen in <span className="ok">React and
                    JavaScript</span> for <span className="ok">140 warehouse staff</span> at 3 depots&nbsp;…
                  </p>
                </div>
                <div>
                  <h4 className="cap">What the AI wrote</h4>
                  <p className="line">
                    Developed a <span className="ok">React and JavaScript</span> scanning screen
                    for <span className="ok">140 warehouse staff</span> … resulting
                    in <span className="bad ms">improved inventory accuracy<span className="vh"> (not in the
                    record)</span></span>.
                  </p>
                </div>
                <p className="blk miss">
                  <b>Not caught</b>There’s no name or number to look up, so the line stays in until I read it.
                </p>
              </div>
            </div>
          </div>
        </div>
      }
    />
  );
}
