import { BAR, clamp, isSimple, jumpDirectly, layoutChanged, stacked, still, usingKeys } from "./layout";

const OUTSIDE = 100; // how much of the outside is showing, in percent
const INSIDE = 0;
const CROSSING_MS = 650;

const scrollTo = (top) => window.scrollTo({ top, behavior: still.matches ? "instant" : "smooth" });

// Each project shows its outside while it arrives. A little scrolling starts the
// scanner, and the crossing then plays by itself. Pressing Outside or Inside
// holds that view until the project leaves the screen.
export function startProjects(scope) {
  const projects = [...document.querySelectorAll(".pj")].map((el) => ({
    el,
    view: el.querySelector(".view"),
    line: el.querySelector(".e"),
    track: el.querySelector(".track"),
    buttons: [...el.querySelectorAll(".sw button")],
    held: false,
    goal: OUTSIDE,
    x: null,
    outside: null,
    run: 0,
  }));

  function markButtons(p, outside) {
    p.outside = outside;
    p.buttons.forEach((button, i) => {
      const on = i === 0 ? outside : !outside;
      button.classList.toggle("on", on);
      button.setAttribute("aria-pressed", on);
    });
  }

  function paint(p, x) {
    if (x === p.x) return;
    p.x = x;
    p.el.style.setProperty("--x", x);
    p.el.style.setProperty("--eo", x > 0.5 && x < 99.5 ? 1 : 0);
    p.line.style.transform = `translateX(${(p.view.clientWidth * (100 - x)) / 100 - 3}px)`;
    p.el.classList.toggle("in", x <= 0);
    if (x > 50 !== p.outside) markButtons(p, x > 50);
  }

  function slide(p, to) {
    const run = ++p.run;
    p.goal = to;
    if (still.matches) {
      paint(p, to);
      return layoutChanged();
    }
    const from = p.x ?? OUTSIDE;
    const start = performance.now();
    const step = (now) => {
      if (p.run !== run) return;
      const k = clamp((now - start) / CROSSING_MS, 0, 1);
      paint(p, k < 1 ? from + (to - from) * (1 - (1 - k) ** 3) : to);
      if (k < 1) scope.frame(step);
      else layoutChanged();
    };
    scope.frame(step);
  }

  function show(p, to) {
    p.held = true;
    markButtons(p, to > 50);
    slide(p, to);
  }

  // How far the pinned part has travelled along its track, from 0 to 1.
  function travel(p) {
    const rect = p.track.getBoundingClientRect();
    const stage = p.track.firstElementChild;
    const room = rect.height - stage.offsetHeight;
    const top = parseFloat(getComputedStyle(stage).top) || BAR;
    return { rect, room, t: (top - rect.top) / room };
  }
  const startsAt = (room) => Math.min(130, room * 0.42) / room;

  let queued = false;
  function update() {
    queued = false;
    if (isSimple()) return;
    for (const p of projects) {
      const { rect, room, t } = travel(p);
      const gone = rect.bottom < BAR || rect.top > window.innerHeight;
      if (gone) {
        p.held = false;
        p.run++;
      }
      if (p.held) continue;
      let to = p.goal;
      if (gone) to = rect.top > 0 ? OUTSIDE : INSIDE;
      else if (t > startsAt(room)) to = INSIDE;
      else if (t < 0.05) to = OUTSIDE;
      if (p.x === null || gone) {
        p.goal = to;
        paint(p, to);
      } else if (to !== p.goal) slide(p, to);
    }
  }
  const queueUpdate = () => {
    if (queued) return;
    queued = true;
    scope.frame(update);
  };

  // When projects are stacked, the pinned part is as tall as its content needs.
  function fit() {
    for (const p of projects) {
      p.x = null;
      p.el.style.removeProperty("--nh");
      p.el.classList.remove("tight");
      if (isSimple() || !stacked.matches) continue;
      const stage = p.track.firstElementChild;
      p.el.classList.add("fit");
      let height = stage.offsetHeight;
      if (height > window.innerHeight - BAR) {
        p.el.classList.add("tight");
        height = stage.offsetHeight;
      }
      p.el.classList.remove("fit");
      p.el.style.setProperty("--nh", `${height}px`);
    }
  }

  let lastWidth = 0;
  const refit = () => {
    // A phone's address bar changes only the height, which doesn't need a new fit.
    if (window.innerWidth !== lastWidth) {
      lastWidth = window.innerWidth;
      fit();
    } else projects.forEach((p) => (p.x = null));
    queueUpdate();
  };

  scope.on(window, "scroll", queueUpdate, { passive: true });
  scope.on(window, "resize", refit);
  refit();

  // The page can grow when the fonts arrive, so go to the address's #section
  // again, unless the visitor has already started moving or came back to their old place.
  let moved = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  scope.on(window, "wheel touchmove keydown", () => (moved = true), { once: true, passive: true });
  scope.then(document.fonts.ready, () => {
    fit();
    queueUpdate();
    const id = window.location.hash.slice(1);
    if (id && !moved) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  });

  for (const p of projects) {
    p.buttons.forEach((button, i) => scope.on(button, "click", () => show(p, i === 0 ? OUTSIDE : INSIDE)));

    // Tabbing into a project brings you to its start, on the view that has the focus.
    const goToStart = (event) => {
      if (!usingKeys() || isSimple() || stacked.matches || p.el.contains(event.relatedTarget)) return;
      scope.frame(() =>
        window.scrollTo({ top: p.track.getBoundingClientRect().top + window.scrollY - BAR, behavior: "instant" }),
      );
    };
    scope.on(p.el.querySelector(".say"), "focusin", goToStart);
    scope.on(p.el.querySelector(".i"), "focusin", (event) => {
      goToStart(event);
      if (!isSimple() && p.x > 0 && !(p.held && !p.outside)) show(p, INSIDE);
    });

    // Fetch the pictures as soon as someone looks like they're heading there.
    scope.on(
      document.querySelector(`.ix a[href="#${p.el.id}"]`),
      "pointerenter focus touchstart",
      () => p.el.querySelectorAll("img").forEach((image) => (image.loading = "eager")),
      { passive: true },
    );
  }

  // Links that open a project on its inside view.
  for (const link of document.querySelectorAll("[data-inside]")) {
    scope.on(link, "click", () => {
      const p = projects.find(({ el }) => el.id === link.dataset.inside);
      jumpDirectly();
      scope.after(140, () => (isSimple() ? p.el.querySelector(".i").scrollIntoView() : show(p, INSIDE)));
    });
  }

  // Space and Page Down stop at a project's inside view before moving on.
  scope.on(window, "keydown", (event) => {
    const down = event.key === "PageDown" || (event.key === " " && !event.shiftKey);
    const up = event.key === "PageUp" || (event.key === " " && event.shiftKey);
    if ((!down && !up) || isSimple() || event.target.closest("a, button, input, summary, dialog")) return;
    const go = (top) => {
      event.preventDefault();
      scrollTo(window.scrollY + top);
    };
    const page = window.innerHeight * 0.87;
    const tops = projects.map((p) => p.track.getBoundingClientRect().top - BAR);
    const near = down ? tops.find((y) => y > 4 && y < page) : tops.findLast((y) => y < -4 && y > -page);
    const current = projects.find((p) => {
      const { t } = travel(p);
      return t >= -0.02 && t <= 1.02;
    });
    if (!current) return near === undefined ? undefined : go(near);
    if (current.held && down && current.goal === INSIDE) {
      const next = projects[projects.indexOf(current) + 1]?.track ?? document.querySelector(".end");
      return go(next.getBoundingClientRect().top - BAR);
    }
    const { room, t } = travel(current);
    const start = startsAt(room);
    if (down ? t < start : t > start) {
      current.held = false;
      go(((down ? 0.7 : 0) - t) * room);
    }
  });

  return {
    refresh() {
      for (const p of projects) {
        p.held = false;
        p.x = null;
        p.run++;
        if (isSimple()) p.el.classList.remove("in");
      }
      fit();
      queueUpdate();
    },
  };
}
