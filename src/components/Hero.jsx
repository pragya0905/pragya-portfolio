import { SOCIAL_LINKS } from "../data/content";
import wideOut from "../assets/wide-out.webp";
import wideOutSmall from "../assets/wide-out-16.webp";
import wideIn from "../assets/wide-in.webp";
import wideInSmall from "../assets/wide-in-16.webp";

function Summary({ hidden = false }) {
  return (
    <>
      <p className="job">
        Software engineer, <span className="nw">ex-Amazon</span>, looking for
        a <span className="nw">full-time</span> role in <span className="nw">full-stack</span>, cloud or AI
      </p>
      <p>
        At Amazon I built a system to stop sellers from swapping fakes for genuine items. Now I run my own candle
        shop and build AI apps.
      </p>
      <p className="bo">
        <span>Hyderabad, India. Can start now.</span>{" "}
        <a className="em" tabIndex={hidden ? -1 : undefined} href={`mailto:${SOCIAL_LINKS.email}`}>Email&nbsp;me</a>
      </p>
    </>
  );
}

// The opening is drawn twice: sealed boxes, and the same scene X-rayed on top.
// src/lib/scanner.js moves the window that shows the X-ray.
export function Hero({ both }) {
  return (
    <section className="hero" id="top" aria-label="Introduction">
      <div className="l o">
        <h1 className="name" aria-label="Pragya Kumari">Pragya K<span />umari</h1>
        <div className="who">
          <Summary />
        </div>
        <div className="pw">
          <img
            src={wideOut}
            srcSet={`${wideOutSmall} 1600w, ${wideOut} 2560w`}
            sizes="(max-width:860px) 136vw, 100vw"
            alt="Two identical sealed boxes, both labeled headphones"
            width={2560}
            height={1360}
            fetchPriority="high"
          />
        </div>
        <p className="cp">Both labels say headphones.<br />One box has a brick.</p>
      </div>
      <div className="l x">
        <p className="name" aria-hidden="true">Pragya K<span />umari</p>
        <div className="who" aria-hidden="true">
          <Summary hidden />
        </div>
        <div className="pw">
          <img
            src={wideIn}
            srcSet={`${wideInSmall} 1600w, ${wideIn} 2560w`}
            sizes="(max-width:860px) 136vw, 100vw"
            alt="An X-ray view: one box holds headphones, the other holds a brick"
            width={2560}
            height={1360}
          />
        </div>
        <p className="cp" aria-hidden="true">Both labels say headphones.<br />One box has a brick.</p>
      </div>
      <div className="beam" />
      <a className="how" href="#amazon">See what I built to stop this</a>
      <button className="btn" id="all" type="button">
        {both ? "X-ray one" : "X-ray both"}
        <span className="bx">{both ? " box" : " boxes"}</span>
      </button>
    </section>
  );
}
