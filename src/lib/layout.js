// What kind of screen this is. The sizes match the media queries in index.css.
const query = (text) =>
  typeof window === "undefined" ? { matches: false, addEventListener() {} } : window.matchMedia(text);

export const BAR = 58; // height of the top bar

export const phone = query("(max-width: 860px)");
// Projects stacked above their text: phones, and tablets held upright.
export const stacked = query("(max-width: 860px), (max-width: 1180px) and (orientation: portrait)");
// Room for PJ to live on the page. Smaller screens open the chat as a window.
export const roomy = query("(min-width: 1024px) and (min-height: 520px)");
export const mouse = query("(hover: hover)");
export const still = query("(prefers-reduced-motion: reduce)");

// The simple layout shows both views of a project, one after the other: for
// reduced motion, and for windows too small for a project to fit.
const SIMPLE = [
  still,
  query("(max-width: 344px)"),
  query("(max-height: 519px)"),
  query("(min-width: 861px) and (max-height: 559px)"),
  query("(min-width: 861px) and (max-width: 1099px) and (max-height: 740px)"),
];

let simple = false;
export const isSimple = () => simple;

const chatWindowOpen = () => Boolean(document.querySelector("dialog[open]"));

// Follows the window, so turning a phone works. It waits while the chat window
// is open, because a phone's keyboard changes the height too.
export function followLayout(scope, onChange) {
  const read = () => SIMPLE.some((q) => q.matches);
  const apply = () => document.body.classList.toggle("still", simple);
  simple = read();
  apply();
  const update = () => {
    if (read() === simple || chatWindowOpen()) return;
    simple = !simple;
    apply();
    onChange();
  };
  SIMPLE.forEach((q) => scope.on(q, "change", update));
  scope.on(window, "chatwindowclosed", update);
}

// Tells PJ that something on the page changed size or moved.
export const layoutChanged = () => void window.dispatchEvent(new Event("layoutchanged"));

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Was the last thing pressed a key or a pointer?
let keys = false;
export const usingKeys = () => keys;
export function followInput(scope) {
  scope.on(window, "keydown", () => {
    keys = true;
    document.body.classList.add("kb");
  }, { capture: true });
  scope.on(window, "pointerdown", () => {
    keys = false;
    document.body.classList.remove("kb");
  }, { capture: true });
  scope.on(window, "wheel", () => (keys = false), { passive: true });
}

// Long jumps go straight there, so the page in between doesn't flash past.
export function jumpDirectly() {
  const { style } = document.documentElement;
  style.scrollBehavior = "auto";
  setTimeout(() => (style.scrollBehavior = ""), 60);
}
