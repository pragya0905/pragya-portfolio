import { Eye, Eyes } from "./Face";

// PJ on the page. src/lib/pj.js moves it, and shows and hides its balloons.
export function Pj({ heading, chatting, atEnd, children }) {
  return (
    <aside className="pop" id="pop" aria-label="PJ, the assistant">
      <button
        className="pf"
        id="pf"
        type="button"
        tabIndex={-1}
        aria-expanded="false"
        aria-controls="hey"
        aria-label="Ask PJ, Pragya’s AI assistant"
        aria-describedby="kt"
      >
        <span className="act" id="act" aria-hidden="true">
          <span className="pjm">
            <span className="sp" id="sp" />
            <svg viewBox="0 0 263 141">
              <Eyes />
              <path
                className="br"
                d="M62 20q20-16 42-4M160 16q22-12 42 4"
                fill="none"
                stroke="#0d1747"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <g className="lens">
                <path d="M208 88l44 48" stroke="#0d1747" strokeWidth="17" strokeLinecap="round" />
                <circle cx="179" cy="56" r="43" fill="#dfe7ff" stroke="#0d1747" strokeWidth="9" />
                <Eye cx={180} rx={20} ry={28} />
              </g>
            </svg>
          </span>
          <span className="zz"><i>z</i><i>Z</i><i>z</i></span>
        </span>
      </button>
      <span id="kt" hidden>Shift and the arrow keys move it.</span>

      <div className={chatting ? "hey more" : "hey"} id="hey" role="dialog" aria-label="Chat with PJ" aria-describedby="hp">
        <button className="hx" id="hx" type="button" aria-label="Close this balloon">×</button>
        <p id="hp">{heading}</p>
        {children}
        <div className="hh"><button id="hh" type="button">{atEnd ? "Close chat" : "Hide PJ"}</button></div>
      </div>
      <div className="wh" id="wh">
        <button id="wt" type="button" />
        <button className="hx" id="wx" type="button" aria-label="Dismiss this message">×</button>
      </div>
      <div className="mn" id="mn">
        <button type="button">Animate!</button>
        <button type="button">Hide PJ</button>
      </div>
    </aside>
  );
}
