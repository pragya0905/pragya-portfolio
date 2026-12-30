import { useEffect, useState } from "react";
import journal from "../../assets/journal.webp";
import journalPhone from "../../assets/journal-p.webp";
import { OutLink } from "../OutLink";
import { layoutChanged } from "../../lib/layout";
import { Project } from "./Project";

// The words each record came from, and how sure LifeOS can be about it.
const RECORDS = {
  w: { from: "6:20", note: "You wrote the time." },
  s: {
    from: "walked 4 km",
    note: "Claude found “4 km”. Ordinary code turned it into steps.",
  },
  f: { from: "Eggs and toast", note: "Only what you ate, not the shopping." },
  m: { from: "vitamin D", note: "You said you took it, and it’s on your medicine list." },
  c: { from: "Spent 400 on vegetables and milk", note: "The amount, and what it was for." },
  g: { from: "Good start", note: "No number given, so this is a guess." },
};

function Record({ label, pressed, onPick, children }) {
  return (
    <li>
      <button type="button" aria-pressed={pressed} onClick={onPick}>
        <b>{label}</b>
        {children}
      </button>
    </li>
  );
}

export function LifeOS() {
  const [picked, setPicked] = useState("s");
  const [touched, setTouched] = useState(false);
  useEffect(layoutChanged, [picked]);

  const words = (id) => (id === picked ? "ok hit" : "ok");
  const record = (id) => ({
    pressed: id === picked,
    onPick: () => {
      setPicked(id);
      setTouched(true);
    },
  });

  return (
    <Project
      id="p-lifeos"
      name="LifeOS"
      color="#2a50e0"
      summary="Write about your day once, and LifeOS logs your meals, steps, medicine and spending."
      short="Logs your day from one journal entry"
      whyTitle="Your entry is saved before the AI sees it"
      why={
        <>
          AI can get things wrong, so it can’t replace a record you typed in yourself.
        </>
      }
      links={
        <>
          <OutLink className="btn" href="https://lifeos.pragyakumari.com/">
            Try the demo<span className="vh"> of LifeOS</span>
          </OutLink>
          <OutLink href="https://github.com/pragya0905/LifeOS">
            Code<span className="vh"> of LifeOS on GitHub</span>
          </OutLink>
        </>
      }
      fact="450 automated tests"
      phoneFacts={
        <p><b>450 automated tests</b></p>
      }
      tech="React, TypeScript, Lambda, DynamoDB, Cognito, Claude API"
      outside={
        <div className="o ph" role="group" aria-label="LifeOS, outside: what you see">
          <p className="pc">You write the white text. LifeOS adds the red lines.</p>
          <div className="fr">
            <picture>
              <source
                media="(max-width:860px),(max-width:1180px) and (orientation:portrait)"
                srcSet={journalPhone}
                width={1560}
                height={2780}
              />
              <img
                src={journal}
                alt="A LifeOS journal entry. The typed text is white. Below it, in red, LifeOS lists 5,670 steps, eggs and toast, woke up 6:20, mood 4 out of 5, vitamin D, and 400 spent on groceries."
                loading="lazy"
                width={1648}
                height={1352}
              />
            </picture>
          </div>
        </div>
      }
      inside={
        <div className="i ph" role="group" aria-label="LifeOS, inside: how it works">
          <div className="xr">
            <div className="gp">
              <h4 className="cap">Saved first, at 8:42</h4>
              <p className="line">
                Up at <span className={words("w")}>6:20</span> and <span className={words("s")}>walked 4
                km</span> before breakfast. <span className={words("f")}>Eggs and toast</span>, then took
                my <span className={words("m")}>vitamin D</span>. <span className={words("c")}>Spent 400 on
                vegetables and milk</span> on the way back. <span className={words("g")}>Good start</span>, the
                report still needs its summary.
              </p>
            </div>
            <div className="gp">
              <h4 className="cap">Then Claude picks out the details</h4>
              <p className="sm"><b className="pick">Press a box to see its words.</b></p>
              <ul role="list" className="rec">
                <Record {...record("w")} label="Woke up">6:20</Record>
                <Record {...record("s")} label="Steps">
                  <span aria-hidden="true">~</span><span className="vh">about </span>5,670
                </Record>
                <Record {...record("f")} label="Food">eggs, toast</Record>
                <Record {...record("m")} label="Medicine">vitamin D</Record>
                <Record {...record("c")} label="Spending">₹400</Record>
                <Record {...record("g")} label="Mood">4/5, a guess</Record>
              </ul>
              <p className="sm" role="status">
                {touched && <span className="vh">From “{RECORDS[picked].from}”. </span>}
                {RECORDS[picked].note}
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
