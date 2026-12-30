import { phone, still } from "./layout";

const easeInOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

// Where the two boxes are in the picture, as parts of its width and height.
const LEFT_BOX = [0.1609, 0.4469];
const RIGHT_BOX = [0.5531, 0.8391];
const BOX_TOP = 0.42;
const BOX_BOTTOM = 0.84;

// The X-ray panel over the opening. It rests on the right-hand box, glides to
// the left one under the mouse, and opens over both with the button.
export function startScanner(scope, { onBoth }) {
  const hero = document.querySelector(".hero");
  const button = hero.querySelector("#all");
  const name = hero.querySelector(".o .name");
  const frame = hero.querySelector(".o .pw");
  const picture = frame.querySelector("img");
  const xray = hero.querySelector(".x");
  const beam = hero.querySelector(".beam");
  const summary = hero.querySelector(".o .who");
  const caption = hero.querySelector(".o .cp");

  let band = [0, 0];
  let restLeft = 0;
  let atRest = true;
  let animation;
  const both = () => hero.classList.contains("all");
  const ready = () => hero.classList.contains("rdy");

  // The gaps between the letters of the name, so an edge never cuts one.
  function letterGaps() {
    const range = document.createRange();
    const walker = document.createTreeWalker(name, NodeFilter.SHOW_TEXT);
    const gaps = [];
    while (walker.nextNode()) {
      const text = walker.currentNode;
      for (let i = 0; i < text.length; i++) {
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        // The K leans over the space after it.
        gaps.push(range.getBoundingClientRect().right + (text.data[i] === "K" ? name.offsetHeight * 0.026 : 0));
      }
    }
    return gaps;
  }

  // The left and right edges of the panel when it covers one box whole.
  function around(box) {
    const { left, width } = picture.getBoundingClientRect();
    if (phone.matches) {
      return [left + width * RIGHT_BOX[0] - 9, Math.min(hero.clientWidth - 1, left + width * RIGHT_BOX[1] + 9)];
    }
    const from = left + width * box[0] - 14;
    const to = left + width * box[1] + 16;
    const gaps = letterGaps();
    const nameEnd = gaps.pop() + 12;
    if (from > nameEnd) {
      return [from, window.innerHeight < 520 ? Math.max(to, caption.getBoundingClientRect().right + 12) : to];
    }
    if (box === RIGHT_BOX && to < nameEnd && nameEnd - to < name.offsetHeight * 0.25) {
      return [gaps.filter((x) => x <= from + 4).pop() ?? from, nameEnd];
    }
    const nearest = (x, allowed) => gaps.filter(allowed).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
    return [
      nearest(from, (x) => x <= from + 4) ?? Math.min(from, name.getBoundingClientRect().left - 12),
      to < nameEnd - 4 ? Math.min(nearest(to, (x) => x >= to - 4) ?? nameEnd, nameEnd) : to,
    ];
  }

  function draw([from, to]) {
    band = [from, to];
    const height = hero.offsetHeight;
    // On phones the X-ray stays inside the picture. On laptops it runs from the menu to the bottom.
    const [top, bottom] = phone.matches ? [frame.offsetTop, frame.offsetTop + frame.offsetHeight] : [0, height];
    hero.classList.toggle("low", !phone.matches && to < restLeft + 20);
    xray.style.clipPath = `inset(${top}px ${hero.clientWidth - to}px ${height - bottom}px ${from}px)`;
    beam.style.width = `${to - from}px`;
    beam.style.top = `${top}px`;
    beam.style.height = `${bottom - top}px`;
    beam.style.transform = `translateX(${from}px)`;
  }

  const target = () => (both() ? [-12, hero.clientWidth + 12] : around(RIGHT_BOX));
  const setButtonPlace = () => {
    if (!phone.matches) hero.style.setProperty("--bl", `${Math.round(around(RIGHT_BOX)[0] + 24)}px`);
  };

  function place() {
    cancelAnimationFrame(animation);
    setButtonPlace();
    restLeft = around(RIGHT_BOX)[0];
    // The orange line stops above the words, so it never crosses a letter.
    const cut = summary.getBoundingClientRect().top - hero.getBoundingClientRect().top - 12;
    beam.style.setProperty("--cut", `${Math.round(cut)}px`);
    draw(target());
  }

  function glide(to, ms) {
    cancelAnimationFrame(animation);
    if (still.matches) return draw(to);
    const from = band;
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / ms));
      const e = easeInOut(k);
      draw([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]);
      if (k < 1) animation = scope.frame(step);
    };
    animation = scope.frame(step);
  }

  const goBack = () => {
    if (atRest) return;
    atRest = true;
    glide(target(), 500);
  };

  scope.on(button, "click", () => {
    onBoth(hero.classList.toggle("all"));
    atRest = true;
    glide(target(), 500);
  });

  const inPicture = ({ clientX, clientY }) => {
    const r = picture.getBoundingClientRect();
    return { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height };
  };
  // Pressing the boxes does the same as the button.
  const onBoxes = (event) => {
    const { x, y } = inPicture(event);
    return ready() && !event.target.closest("a, button, .who, .cp") && x > 0.16 && x < 0.84 && y > BOX_TOP && y < BOX_BOTTOM;
  };
  scope.on(hero, "click", (event) => onBoxes(event) && button.click());

  scope.on(hero, "pointermove", (event) => {
    hero.style.cursor = onBoxes(event) ? "pointer" : "";
    if (event.pointerType !== "mouse" || phone.matches || still.matches || both() || !ready()) return;
    const { x, y } = inPicture(event);
    if (y < BOX_TOP || y > BOX_BOTTOM || x > 0.5 || event.target.closest(".who, .btn, .cp, .how")) return goBack();
    if (x > LEFT_BOX[0] && x < LEFT_BOX[1] && atRest) {
      atRest = false;
      const [from, to] = around(LEFT_BOX);
      glide([from, Math.min(to, restLeft)], 450);
    }
  });
  scope.on(hero, "pointerleave", (event) => {
    if (event.pointerType === "mouse" && !phone.matches) goBack();
  });
  scope.on(window, "resize", place);

  // Both boxes start sealed. The scanner sweeps in once the fonts and the X-ray
  // picture are ready and the boxes are on screen. If the picture fails, they stay sealed.
  const wake = () => document.body.classList.add("on");
  const fonts = Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 4000))]);
  scope.then(fonts, setButtonPlace);
  scope.then(
    Promise.all([fonts, picture.decode(), xray.querySelector(".pw img").decode()]),
    () => {
      hero.classList.add("rdy");
      wake();
      place();
      if (still.matches || window.scrollY > 200 || both()) return;
      const [from, to] = around(RIGHT_BOX);
      draw([from - to - 20, -20]);
      const seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          seen.disconnect();
          scope.after(450, () => both() || glide(around(RIGHT_BOX), 1700));
        },
        { threshold: 0.3 },
      );
      scope.observe(seen, frame);
    },
    () => {
      hero.classList.add("nopic");
      wake();
    },
  );

  return { place };
}
