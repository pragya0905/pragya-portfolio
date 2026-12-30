import { still } from "./layout";

// PJ's blink. The lid drops fast, rests as a curved line, and lifts more slowly.
// The eye is only ever squashed part way: the line takes over before it turns
// into a sliver. Winking and sleeping use the same parts, in src/index.css.
const DURATION = 270;
const SHUT = { transform: "scale(1.1, .2)" };
const BALL = [
  { transform: "none", easing: "ease-in" },
  { ...SHUT, offset: 0.28 },
  { ...SHUT, offset: 0.5, easing: "ease-out" },
  { transform: "scale(.97, 1.05)", offset: 0.86, easing: "ease-in-out" },
  { transform: "none" },
];
const SHINE = [{ opacity: 1 }, { opacity: 0, offset: 0.14 }, { opacity: 0, offset: 0.6 }, { opacity: 1, offset: 0.8 }, { opacity: 1 }];
const BROW = [{ transform: "none" }, { transform: "translateY(5px)", offset: 0.32 }, { transform: "translateY(5px)", offset: 0.5 }, { transform: "none" }];
const swap = (before, shut) => [
  { opacity: before, easing: "step-end" },
  { opacity: shut, offset: 0.28, easing: "step-end" },
  { opacity: before, offset: 0.5 },
  { opacity: before },
];

export function blink(face, times = 1) {
  if (still.matches || document.hidden || face.closest(".doze, .wink")) return;
  const play = (selector, keyframes) => {
    for (const part of face.querySelectorAll(selector)) part.animate(keyframes, { duration: DURATION, iterations: times });
  };
  play(".ball", BALL);
  play(".ball", swap(1, 0));
  play(".lid", swap(0, 1));
  play(".shine", SHINE);
  play(".br", BROW);
}

// Every face keeps its own uneven time, and now and then blinks twice.
export function startBlinking(scope) {
  for (const face of document.querySelectorAll(".pjm")) {
    const next = () =>
      scope.after(2400 + Math.random() * 4200, () => {
        blink(face, Math.random() < 0.16 ? 2 : 1);
        next();
      });
    next();
  }
}
