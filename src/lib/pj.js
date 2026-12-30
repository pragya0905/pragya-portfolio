import { blink } from "./blink";
import { BAR, clamp, isSimple, mouse, roomy, still, usingKeys } from "./layout";

// PJ on the page, after the old Office assistant: a box you can drag, throw and
// talk to. It lives in the bottom right corner and never rests anywhere else. Once in
// each section, when the page is still, it hops over to what you're reading and says one
// thing. It goes home after that, or as soon as you scroll on, or when you let go of it.
// Laptops only. This file moves it and opens its balloon; what the balloon says is React's job
// (src/components/Pj.jsx and Chat.jsx).

const TOP = 66; // PJ stays below the bar
const EDGE = 6;
const BOTTOM_EDGE = 8;
const HOME = 18; // from the right edge, in its own corner
const SLEEPS_AFTER = 45_000;

// Where PJ goes in each section, and what it says there. Each line is something
// the chat can answer, because pressing the bubble opens it.
const STOPS = {
  amazon: ["#h-amz", "Pragya built this at Amazon. Want to know how it works?"],
  jobs: [".me", "Short on time? Ask me about her work instead."],
  "p-lifeos": ["#p-lifeos .sw", "Want to know how LifeOS keeps people’s data apart?"],
  "p-jobpilot": ["#p-jobpilot .sw", "Its AI makes things up. Want to know how she catches it?"],
  "p-aurique": ["#p-aurique .sw", "What if a buyer closes the tab right after paying? Ask me."],
  "p-pj": ["#p-pj h3", "This one’s me! Ask me anything about Pragya."],
  skills: ["#h-skills", "Looking for a skill? Ask me if she’s used it."],
};
const STAYS = 6000; // how long a bubble is up

// Things that aren't text, but that PJ and its bubble shouldn't cover either.
const SOLID =
  ".me img, .ph img, .sc img, .tabs button, .ix svg, .rec button, .sw button, .btn, .st, .fk li, .blk, .nx li, .lab.me, .c1 .line, .say h3 .pjm";

export function startPj(scope, { onTalk, onTopic, hasChat }) {
  const $ = (selector) => document.querySelector(selector);
  const pop = $("#pop");
  const box = $("#pf");
  const act = $("#act");
  const sprite = $("#sp");
  const balloon = $("#hey");
  const hint = $("#wh");
  const hintText = $("#wt");
  const menu = $("#mn");
  const [animateButton, hideButton] = menu.querySelectorAll("button");
  const hero = $(".hero");
  const end = $(".end");
  const bigBox = $(".eb");
  const askInBar = $(".nav .ask");
  const projects = [...document.querySelectorAll(".pj")];

  const is = (state) => pop.classList.contains(state);
  const add = (...states) => pop.classList.add(...states);
  const remove = (...states) => pop.classList.remove(...states);

  let x = 0;
  let y = 0;
  let openedFrom = null; // the button that opened the chat, which gets the focus back
  let dismissed = false; // hidden by the visitor, until they ask for PJ again
  let summoned = false; // asked for, so it shows even where it normally wouldn't
  let hintsOff = false;
  let alongside = false; // the bubble is next to PJ, where there's no room above it
  let homing = false; // on its way back to its corner
  let hold = null; // where PJ was picked up
  let dragged = false;
  let leaving = false;
  let travelling = false; // PJ itself is scrolling the page
  let section = "";
  let fidgets = 0;
  let scrolledFrom = 0;
  let lastActive = performance.now();

  // ---- Where PJ and its balloons go

  const width = () => box.offsetWidth;
  const height = () => box.offsetHeight;
  const maxX = () => window.innerWidth - width() - EDGE;
  const maxY = () => window.innerHeight - height() - BOTTOM_EDGE;

  const home = () => [maxX() - HOME + EDGE, maxY()];
  const isAway = () => Math.hypot(home()[0] - x, home()[1] - y) > 8;

  // Balloons go above PJ if they fit, then below, then beside.
  function seatAt(el, px, py) {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const middle = px + width() / 2;
    const screen = window.innerWidth;
    let side = "";
    let left = is("atbig") ? middle - 46 : middle > screen / 2 ? px + width() - w - 4 : px + 4;
    left = clamp(left, 8, screen - w - 8);
    let top = py - h - 20;
    if (el === hint && alongside) {
      const before = middle > screen / 2;
      return {
        left: before ? px - w - 14 : px + width() + 14,
        top: Math.min(py + height() * 0.62 - h / 2, window.innerHeight - h - 8),
        w,
        h,
        side: before ? "before" : "after",
        tail: 0,
      };
    }
    if (is("atbig")) top = Math.max(TOP, top);
    else if (top < 64) {
      if (py + height() + 16 + h < window.innerHeight - 6) {
        top = py + height() + 16;
        side = "below";
      } else {
        top = clamp(py - h / 2, 64, window.innerHeight - h - 8);
        left = px - w - 12 > 8 ? px - w - 12 : Math.min(px + width() + 12, screen - w - 8);
        side = "beside";
      }
    }
    return { left, top, w, h, side, tail: clamp(middle - left, 22, w - 26) };
  }
  function seat(el) {
    const { left, top, side, tail } = seatAt(el, x, y);
    el.dataset.side = side;
    el.style.setProperty("--hx", `${left - x}px`);
    el.style.setProperty("--hy", `${top - y}px`);
    el.style.setProperty("--tx", `${tail}px`);
  }
  function seatOpen() {
    if (is("talk")) seat(balloon);
    if (is("hint")) seat(hint);
    if (is("menu")) seat(menu);
  }
  scope.observe(new ResizeObserver(seatOpen), balloon);

  function put(newX, newY) {
    x = newX;
    y = newY;
    pop.style.transform = `translate(${x}px, ${y}px)`;
    seatOpen();
  }

  // ---- Poses and tricks. The sprite sheet has eleven poses in a row.

  const pose = (n) => (sprite.style.backgroundPositionX = `${n * 10}%`);
  let flapping;
  function flap(poses, ms = 110) {
    clearTimeout(flapping);
    if (still.matches) return;
    const next = (i) => {
      pose(poses[i]);
      if (i < poses.length - 1) flapping = scope.after(ms, () => next(i + 1));
    };
    next(0);
  }
  const move = (keyframes, duration) => {
    if (!still.matches) act.animate(keyframes, { duration, easing: "ease-in-out" });
  };
  const REST = { transform: "none" };
  const SQUASH = "scale(1.14, .8)";
  const STRETCH = "scale(.94, 1.08)";

  const wave = () => flap([1, 2, 1, 2, 1, 2, 1, 0]);
  const jump = () => {
    flap([5, 5, 3, 4, 4, 3, 5, 0], 95);
    move(
      [REST, { transform: SQUASH, offset: 0.16 }, { transform: `translateY(-74px) ${STRETCH}`, offset: 0.5 }, { ...REST, offset: 0.76 }, { transform: SQUASH, offset: 0.86 }, REST],
      760,
    );
  };
  const dance = () => {
    flap([7, 1, 7, 1, 7, 1, 0], 190);
    move([0, -10, 9, -10, 9, -10, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })), 1330);
  };
  const spin = () => {
    flap([5, 4, 4, 4, 4, 3, 5, 0], 110);
    move(
      [REST, { transform: SQUASH, offset: 0.14 }, { transform: "translateY(-90px) rotate(180deg)", offset: 0.48 }, { transform: "rotate(360deg)", offset: 0.78 }, { transform: `rotate(360deg) ${SQUASH}`, offset: 0.88 }, { transform: "rotate(360deg)" }],
      900,
    );
  };
  const lookAround = () => {
    const face = act.firstElementChild;
    // People blink as they look the other way, and so does PJ.
    scope.after(600, () => blink(face));
    [-13, -13, 13, 13, 0].forEach((dx, i) => scope.after(i * 330, () => face.style.setProperty("--ex", `${dx}px`)));
  };
  const hideInBox = () => flap([5, 9, 10, 10, 10, 10, 9, 3, 4, 3, 0], 150);
  const wink = () => {
    add("wink");
    scope.after(650, () => remove("wink"));
    flap([3, 4, 3, 4, 3, 0], 85);
    move([REST, { transform: "translateY(-16px)" }, REST], 300);
  };
  const pick = (options) => options[Math.floor(Math.random() * options.length)];

  const wake = () => {
    lastActive = performance.now();
    if (!is("doze")) return;
    remove("doze");
    scope.after(240, () => blink(act.firstElementChild, 2));
    flap([5, 3, 0]);
  };

  // ---- Longer movements. Only one runs at a time, and starting another stops it.

  let busy = false;
  let run = 0;
  function halt() {
    run++;
    busy = false;
    homing = false;
    act.style.transform = "";
    act.style.transformOrigin = "";
    act.style.opacity = "";
  }
  function animate(ms, draw, done) {
    const id = ++run;
    const start = performance.now();
    busy = true;
    const step = (now) => {
      if (id !== run) return;
      const k = clamp((now - start) / ms, 0, 1);
      draw(k, k * k * (3 - 2 * k));
      if (k < 1) return scope.frame(step);
      halt();
      done?.();
    };
    scope.frame(step);
  }

  // Walk somewhere in small bounces, looking where it's going. Fewer bounces are quicker.
  function walk([toX, toY], done, most = 7) {
    const fromX = x;
    const fromY = y;
    const distance = Math.hypot(toX - x, toY - y);
    if (distance < 8) return done?.();
    if (still.matches) {
      put(toX, toY);
      return done?.();
    }
    const face = act.firstElementChild;
    const bounces = clamp(Math.round(distance / 150), 1, most);
    const ms = 260 + bounces * 210;
    const lean = clamp((toX - fromX) / 40, -7, 7);
    face.style.setProperty("--ex", `${clamp((toX - fromX) / 10, -13, 13)}px`);
    face.style.setProperty("--ey", `${clamp((toY - fromY) / 10, -9, 9)}px`);
    flap([5, ...Array(bounces).fill([4, 3]).flat(), 0], ms / (bounces * 2 + 1));
    animate(
      ms,
      (k, e) => {
        const step = (k * bounces) % 1;
        const up = k < 1 ? 4 * step * (1 - step) : 0;
        put(fromX + (toX - fromX) * e, fromY + (toY - fromY) * e);
        act.style.transform = `translateY(${-22 * up}px) rotate(${lean * up}deg) scale(${1.05 - 0.07 * up}, ${0.94 + 0.09 * up})`;
      },
      () => {
        face.style.setProperty("--ex", "0px");
        face.style.setProperty("--ey", "0px");
        blink(face);
        done?.();
      },
    );
  }

  // Rise into place, and sink away again.
  function fade(ms, from, to, done) {
    if (still.matches) {
      halt();
      return done?.();
    }
    const draw = (k, e) => {
      const shown = from + (to - from) * e;
      act.style.opacity = shown;
      act.style.transform = `translateY(${(1 - shown) * 36}px)`;
    };
    draw(0, 0);
    animate(ms, draw, done);
  }
  function appear() {
    put(...home());
    add("up");
    fade(380, 0, 1);
  }
  function leave(done) {
    if (pop.contains(document.activeElement)) askInBar.focus({ preventScroll: true });
    remove("talk", "hint", "menu", "doze");
    fade(220, 1, 0, () => {
      remove("up");
      pose(0);
      done?.();
    });
  }

  // Let go while moving, and PJ glides, spins and bounces off the edges.
  function fly(speedX, speedY) {
    const id = ++run;
    let last = performance.now();
    let turn = 0;
    busy = true;
    flap([4]);
    const step = (now) => {
      if (id !== run) return;
      const dt = clamp(now - last, 0, 34);
      last = now;
      let toX = x + speedX * dt;
      let toY = y + speedY * dt;
      const hitSide = toX < EDGE || toX > maxX();
      const hitEnd = toY < TOP || toY > maxY();
      if (hitSide) speedX *= -0.68;
      if (hitEnd) speedY *= -0.68;
      if (hitSide || hitEnd) {
        toX = clamp(toX, EDGE, maxX());
        toY = clamp(toY, TOP, maxY());
        move([{ scale: "1.12 .84" }, { scale: "1 1" }], 200);
        flap([5, 3, 4]);
      }
      const drag = 0.9965 ** dt;
      speedX *= drag;
      speedY *= drag;
      turn += speedX * dt * 0.35;
      put(toX, toY);
      act.style.transformOrigin = "50% 55%";
      act.style.transform = `rotate(${turn}deg)`;
      if (Math.hypot(speedX, speedY) > 0.06) return scope.frame(step);
      halt();
      letGo();
      const upright = Math.round(turn / 360) * 360;
      act.animate(
        [turn, upright].map((deg) => ({ transform: `rotate(${deg}deg)`, transformOrigin: "50% 55%" })),
        { duration: 320, easing: "ease-out" },
      );
      flap([5, 3, 0]);
    };
    scope.frame(step);
  }

  // ---- Keeping off what you're reading

  let readable = null; // text and pictures on the page, found once and kept
  function findReadable() {
    const main = $("#main");
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    readable = [];
    while (walker.nextNode()) if (walker.currentNode.data.trim()) readable.push(walker.currentNode);
    readable.push(...document.querySelectorAll(SOLID));
  }

  // The rectangles on screen that have something to read in them.
  function wordsOnScreen() {
    if (!readable) findReadable();
    const range = document.createRange();
    const rects = [];
    for (const node of readable) {
      if (!node.isConnected) continue;
      const isText = node.nodeType === Node.TEXT_NODE;
      const el = isText ? node.parentElement : node;
      const r = el.getBoundingClientRect();
      if (r.bottom < BAR || r.top > window.innerHeight) continue;
      if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true })) continue;
      if (el.closest(".vh, .hero .x")) continue;
      // Of a project's two views, only the one that's showing counts.
      const view = !isSimple() && el.closest(".view > *");
      if (view) {
        const outsideShowing = Number(el.closest(".pj").style.getPropertyValue("--x")) > 50;
        if (view.classList.contains("i") === outsideShowing) continue;
      }
      if (isText) {
        range.selectNodeContents(node);
        rects.push(...range.getClientRects());
      } else rects.push(r);
    }
    return rects;
  }
  const covers = (left, top, w = width(), h = height(), rects = wordsOnScreen()) =>
    rects.some((r) => r.right > left + 2 && r.left < left + w - 2 && r.bottom > top + 2 && r.top < top + h - 2);


  // The free place nearest to something, with room for PJ and its bubble.
  function placeNear(target) {
    const t = target.getBoundingClientRect();
    const rects = wordsOnScreen();
    const w = width();
    const h = height();
    const free = (left, top, wide, high) =>
      left >= 4 && left + wide <= window.innerWidth - 4 && !covers(left - 9, top - 9, wide + 18, high + 18, rects);
    // First with the bubble above PJ or below it, then with the bubble next to it.
    for (alongside of [false, true]) {
      let best = null;
      let nearest = Infinity;
      for (let px = EDGE + 8; px <= maxX() - 8; px += 26) {
        for (let py = TOP + 8; py <= maxY(); py += 26) {
          // From PJ's edge to the nearest edge of the target.
          const distance = Math.hypot(
            Math.max(t.left - px - w, px - t.right, 0),
            Math.max(t.top - py - h, py - t.bottom, 0),
          );
          if (distance >= nearest || Math.hypot(px - x, py - y) < 140 || !free(px, py, w, h)) continue;
          const b = seatAt(hint, px, py);
          if (b.side === "beside" || !free(b.left, b.top, b.w, b.h)) continue;
          nearest = distance;
          best = [px, py];
        }
      }
      if (best) return best;
    }
    // No room to go anywhere, but perhaps to talk from where it is.
    for (alongside of [false, true]) {
      const b = seatAt(hint, x, y);
      if (b.side !== "beside" && free(b.left, b.top, b.w, b.h)) return [x, y];
    }
    alongside = false;
    return null;
  }

  // Once the page has been still for a moment, PJ goes home if it's out, or visits
  // a new section. It never sets off on a visit while the page is moving.
  const visited = new Set();
  let setting;
  function setOffSoon(ms = 900) {
    clearTimeout(setting);
    setting = scope.after(ms, setOff);
  }
  function setOff() {
    if (!is("up") || is("talk") || is("menu") || is("hint") || hold || leaving) return;
    if (document.querySelector("dialog[open]") || document.hidden) return;
    if (usingKeys() && pop.contains(document.activeElement)) return;
    if (busy) return setOffSoon(500);
    if (isAway()) return goHome();
    if (pop.matches(":hover")) return setOffSoon(500);
    const stop = stopHere();
    if (!STOPS[stop] || visited.has(stop) || hintsOff || is("doze")) return;
    const [target, words] = STOPS[stop];
    hintText.textContent = words;
    const place = placeNear($(target));
    if (!place) return;
    // One try in each section, so PJ doesn't keep coming and going.
    visited.add(stop);
    scrolledFrom = window.scrollY;
    walk(place, () => {
      if (!showHint(STAYS, words)) setOffSoon(300);
    });
  }
  function goHome(most) {
    if (homing || !isAway()) return;
    halt();
    remove("hint");
    homing = true;
    walk(home(), () => (homing = false), most);
  }
  // Dropped or thrown somewhere, PJ gets its bearings and goes home.
  function letGo() {
    scrolledFrom = window.scrollY;
    setOffSoon(600);
  }

  // ---- What's on screen, so PJ can talk about it

  const reached = (id, part) => document.getElementById(id).getBoundingClientRect().top < window.innerHeight * part;
  function whereAmI() {
    if (reached("contact", 0.55)) return "end";
    const project = projects.findLast((el) => reached(el.id, 0.5));
    if (project) return project.id;
    if (reached("projects", 0.6)) return "projects";
    if (reached("jobs", 0.6)) return "jobs";
    return window.scrollY < hero.offsetHeight * 0.45 ? "hero" : "amazon";
  }

  // ---- Balloons

  const stopHere = () => {
    const where = whereAmI();
    return where === "jobs" && reached("skills", 0.55) ? "skills" : where;
  };

  // A bubble with one line in it. The chat itself only opens when asked.
  let hushing;
  function showHint(ms, text) {
    if (hintsOff || is("talk") || is("menu") || is("drag") || busy) return false;
    hintText.textContent = text;
    seat(hint);
    const r = hint.getBoundingClientRect();
    if (covers(r.left - 4, r.top - 4, r.width + 8, r.height + 8)) return false;
    add("hint");
    scrolledFrom = window.scrollY;
    clearTimeout(hushing);
    const hush = () => {
      if (pop.matches(":hover, :focus-within")) return void (hushing = scope.after(1500, hush));
      remove("hint");
      setOffSoon(300);
    };
    hushing = scope.after(ms, hush);
    return true;
  }

  function quiet() {
    clearTimeout(hushing);
    summoned = false;
    if (is("atbig")) {
      remove("atbig", "up");
      x = 0;
      y = 0;
    }
    remove("talk", "hint", "menu");
    box.setAttribute("aria-expanded", false);
    onTalk(null);
  }

  function speak() {
    clearTimeout(hushing);
    visited.add(stopHere());
    wake();
    scrolledFrom = window.scrollY;
    remove("hint", "menu");
    add("talk");
    box.setAttribute("aria-expanded", true);
    onTalk({ topic: whereAmI(), atEnd: is("atbig") });
    seat(balloon);
  }

  // Keyboards start on the first suggestion, a mouse starts in the text box.
  function enter() {
    const input = balloon.querySelector("input");
    if (usingKeys()) (balloon.querySelector("#tries button") ?? input).focus({ preventScroll: true });
    else if (mouse.matches) input.focus({ preventScroll: true });
  }

  // In the closing section, the big box does the talking.
  const sitOnBigBox = () => {
    const r = bigBox.getBoundingClientRect();
    put(r.left + r.width / 2 - width() / 2, r.top + r.height * 0.12);
  };

  function summon(button) {
    openedFrom = button;
    dismissed = false;
    if (leaving) {
      leaving = false;
      halt();
    }
    if (button.closest(".end") || bigBox.getBoundingClientRect().top < window.innerHeight - 140) {
      halt();
      if (is("up")) quiet();
      add("up", "atbig");
      sitOnBigBox();
      speak();
      sitOnBigBox();
      return enter();
    }
    summoned = true;
    const wasUp = is("up");
    halt();
    speak();
    if (!wasUp) {
      appear();
      seat(balloon);
    } else jump();
    follow();
    enter();
  }

  function shut() {
    const back = openedFrom?.isConnected && openedFrom.offsetParent ? openedFrom : box;
    quiet();
    (back.tabIndex < 0 ? end.querySelector("nav button") : back).focus({ preventScroll: true });
    openedFrom = null;
    follow();
  }
  function dismiss() {
    dismissed = true;
    quiet();
    askInBar.focus({ preventScroll: true });
    follow();
  }

  // ---- Following the page as it scrolls

  function follow() {
    const scrolled = window.scrollY;
    if (travelling) scrolledFrom = scrolled;
    else if (is("atbig")) {
      if (bigBox.getBoundingClientRect().top > window.innerHeight - 70 || !roomy.matches) return quiet();
      return sitOnBigBox();
    }

    const wanted =
      roomy.matches &&
      !dismissed &&
      (summoned ||
        (!still.matches &&
          scrolled > hero.offsetHeight * 0.6 &&
          end.getBoundingClientRect().top > window.innerHeight * 0.75));

    const distance = Math.abs(scrolled - scrolledFrom);
    if (distance > 60) remove("hint");
    if (distance > window.innerHeight * 0.5) {
      remove("menu");
      // Scrolling on closes the chat, unless something is half typed or a keyboard is in it.
      const inside = balloon.contains(document.activeElement);
      if (is("talk") && !balloon.querySelector("input")?.value && !(usingKeys() && inside)) {
        if (inside) document.activeElement.blur();
        quiet();
        if (hasChat()) {
          scrolledFrom = scrolled;
          scope.after(900, () => {
            alongside = false;
            showHint(5000, "Back to our chat");
          });
        }
      }
    }

    // Scrolled on while PJ is out? It hurries home, so it isn't left on top of the words.
    if (distance > 60 && is("up") && !is("talk") && !is("menu") && !is("atbig") && !hold && !leaving) goHome(2);

    if (wanted && !is("up")) {
      halt();
      appear();
    } else if (!wanted && is("up") && !leaving) {
      if (!roomy.matches) {
        halt();
        quiet();
        remove("up");
      } else {
        leaving = true;
        quiet();
        leave(() => {
          leaving = false;
          follow();
        });
      }
    }

    const where = whereAmI();
    if (wanted && where !== section) {
      section = where;
      fidgets = 0;
      onTopic(where);
    }

    setOffSoon();
  }

  scope.on(window, "scroll", () => {
    wake();
    follow();
  }, { passive: true });
  const refit = () => {
    if (is("up")) {
      halt();
      if (!is("atbig")) put(...home());
    }
    follow();
  };
  scope.on(window, "resize", refit);
  scope.on(roomy, "change", refit);
  scope.on(window, "layoutchanged", () => {
    readable = null;
  });

  // ---- Buttons and keys

  // PJ can be reached with Tab only while it's there to see.
  scope.observe(
    new MutationObserver(() => (box.tabIndex = is("up") && !is("atbig") ? 0 : -1)),
    pop,
    { attributes: true, attributeFilter: ["class"] },
  );

  scope.on($("#hx"), "click", shut);
  scope.on($("#hh"), "click", () => (is("atbig") ? shut() : dismiss()));
  scope.on(hideButton, "click", dismiss);
  scope.on(animateButton, "click", () => {
    remove("menu");
    box.focus({ preventScroll: true });
    pick([wave, jump, dance, spin, hideInBox])();
  });
  scope.on(hintText, "click", () => {
    openedFrom = null;
    speak();
    enter();
  });
  scope.on($("#wx"), "click", () => {
    hintsOff = true;
    remove("hint");
    pop.contains(document.activeElement) && document.activeElement.blur();
    setOffSoon(300);
  });

  scope.on(document, "keydown", (event) => {
    wake();
    const { activeElement } = document;
    if (event.key === "Tab" && is("talk") && activeElement === (event.shiftKey ? box : $("#hh"))) {
      event.preventDefault();
      return shut();
    }
    if (is("menu") && /^Arrow(Up|Down)$/.test(event.key)) {
      event.preventDefault();
      return (activeElement === animateButton ? hideButton : animateButton).focus({ preventScroll: true });
    }
    if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
    if (is("menu")) {
      remove("menu");
      box.focus({ preventScroll: true });
    } else if (is("talk")) shut();
    else remove("hint");
  });
  scope.on(document, "focusin", (event) => {
    if (!pop.contains(event.target)) remove("hint");
  });
  scope.on(document, "pointermove", wake, { passive: true });
  scope.on(document, "pointerdown", (event) => {
    if (!menu.contains(event.target)) remove("menu");
    if (event.target.closest(".pj")) remove("hint");
  }, { capture: true });
  scope.on(menu, "mousedown", (event) => event.preventDefault());
  scope.on(menu, "focusout", (event) => {
    if (!menu.contains(event.relatedTarget)) remove("menu");
  });

  scope.on(box, "contextmenu", (event) => {
    event.preventDefault();
    quiet();
    add("menu");
    seat(menu);
    animateButton.focus({ preventScroll: true });
  });
  scope.on(box, "mouseenter", () => {
    if (busy || is("drag")) return;
    flap([3, 4, 3, 0], 130);
  });
  scope.on(box, "click", () => {
    if (dragged) return void (dragged = false);
    if (is("talk")) return shut();
    openedFrom = null;
    halt();
    put(clamp(x, EDGE, maxX()), clamp(y, TOP, maxY()));
    speak();
    jump();
    enter();
  });
  const STEPS = { ArrowLeft: [-48, 0], ArrowRight: [48, 0], ArrowUp: [0, -48], ArrowDown: [0, 48] };
  scope.on(box, "keydown", (event) => {
    const step = event.shiftKey && STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    halt();
    put(clamp(x + step[0], EDGE, maxX()), clamp(y + step[1], TOP, maxY()));
    letGo();
  });
  // Moved with the keyboard, PJ stays until the keyboard moves on.
  scope.on(pop, "focusout", () => setOffSoon(600));

  // Pick PJ up with a mouse or a finger.
  scope.on(box, "dragstart", (event) => event.preventDefault());
  scope.on(box, "pointerdown", (event) => {
    dragged = false;
    if (event.button) return;
    wake();
    halt();
    clearTimeout(setting);
    box.setPointerCapture(event.pointerId);
    const { clientX, clientY } = event;
    hold = { clientX, clientY, x, y, trail: [[clientX, clientY, performance.now()]] };
  });
  scope.on(box, "pointermove", (event) => {
    if (!hold) return;
    const dx = event.clientX - hold.clientX;
    const dy = event.clientY - hold.clientY;
    if (!dragged) {
      if (Math.hypot(dx, dy) < 6) return;
      dragged = true;
      busy = true;
      remove("hint", "menu");
      add("drag");
      let i = 0;
      if (!still.matches) hold.kicking = setInterval(() => pose([3, 5][i++ % 2]), 130);
    }
    hold.trail = [...hold.trail, [event.clientX, event.clientY, performance.now()]].slice(-6);
    put(
      clamp(hold.x + dx, 2, window.innerWidth - width() - 2),
      clamp(hold.y + dy, 4, window.innerHeight - height() - 2),
    );
    if (!still.matches) {
      act.style.transform = `rotate(${clamp((event.clientX - hold.trail[0][0]) * 0.35, -24, 24)}deg)`;
    }
  });
  scope.on(box, "pointerup pointercancel", () => {
    if (!hold) return;
    const { trail, kicking } = hold;
    hold = null;
    if (!dragged) return;
    clearInterval(kicking);
    remove("drag");
    halt();
    pose(0);
    const now = performance.now();
    const recent = trail.filter(([, , time]) => now - time < 110);
    if (recent.length > 1 && !still.matches) {
      const [x0, y0, t0] = recent[0];
      const [x1, y1, t1] = recent.at(-1);
      const dt = Math.max(16, t1 - t0);
      const speedX = clamp((x1 - x0) / dt, -3.2, 3.2);
      const speedY = clamp((y1 - y0) / dt, -3.2, 3.2);
      if (Math.hypot(speedX, speedY) > 0.25) return fly(speedX, speedY);
    }
    put(x, clamp(y, TOP, maxY()));
    letGo();
  });

  // ---- Left alone, PJ glances around once in each section, and falls asleep after a while

  const resting = () => is("up") && !busy && !is("talk") && !is("menu") && !is("doze");
  const fidget = () =>
    scope.after(12_000 + Math.random() * 8000, () => {
      if (!still.matches && resting() && !fidgets && !document.hidden) {
        fidgets++;
        lookAround();
      }
      fidget();
    });
  fidget();
  scope.every(1000, () => {
    if (performance.now() - lastActive < SLEEPS_AFTER || !resting()) return;
    remove("hint");
    add("doze");
    flap([5, 6], 300);
  });

  follow();

  return {
    summon,
    wink,
    thinking(on) {
      pop.classList.toggle("think", on);
      if (!on) flap([3, 4, 3, 0]);
    },
    // The big box hops when it's asked something.
    listen() {
      if (!is("atbig") || still.matches) return;
      bigBox
        .querySelector(".pjm")
        .animate([{ translate: "0 0" }, { translate: "0 -14px" }, { translate: "0 0" }], { duration: 420, easing: "ease-in-out" });
    },
    // PJ is about to scroll the page itself, so the chat has to stay open.
    travel() {
      if (!is("talk")) return;
      travelling = true;
      summoned = true;
      if (is("atbig")) {
        remove("atbig");
        put(...home());
        onTalk({ topic: whereAmI(), atEnd: false });
      }
      scope.after(1000, () => {
        scrolledFrom = window.scrollY;
        travelling = false;
        follow();
      });
    },
    end: () => (pop.className = "pop"),
  };
}
