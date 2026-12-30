import box from "../assets/pj.webp";

// PJ's box, with eyes that follow the pointer (src/lib/page.js).
export function Face() {
  return (
    <span className="pjm" aria-hidden="true">
      <img src={box} alt="" width={640} height={396} />
      <svg viewBox="0 0 263 141">
        <Eyes />
      </svg>
    </span>
  );
}

// An open eye, and the curved line it becomes when it shuts (src/lib/blink.js).
export function Eye({ cx, rx = 15, ry = 23 }) {
  const w = rx + 3;
  return (
    <g className="eye">
      <g className="ball">
        <ellipse cx={cx} cy="58" rx={rx} ry={ry} />
        <circle className="shine" cx={cx + rx / 3} cy={58 - ry * 0.39} r={rx / 3} fill="#fff" />
      </g>
      <path
        className="lid"
        d={`M${cx - w} 59q${w} 13 ${w * 2} 0`}
        fill="none"
        stroke="#0d1747"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </g>
  );
}

export function Eyes() {
  return (
    <>
      <g className="eyes">
        <Eye cx={84} />
        <Eye cx={179} />
      </g>
      <path d="M104 98q27 22 54 0" fill="none" stroke="#0d1747" strokeWidth="9" strokeLinecap="round" />
    </>
  );
}
