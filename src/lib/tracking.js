import { trackEvent } from "./analytics";

// What visitors look at and press, sent to Google Analytics without knowing who they are.
// Analytics itself adds where they came from, their country and their device.

// Names for the reports. Sections inside other sections come first.
const SECTIONS = {
  contact: "contact",
  "p-pj": "project_pj",
  "p-aurique": "project_aurique",
  "p-jobpilot": "project_jobpilot",
  "p-lifeos": "project_lifeos",
  skills: "skills",
  projects: "projects_list",
  jobs: "experience",
  amazon: "amazon",
  top: "opening",
};
const SEEN_AFTER = 2; // seconds, so scrolling past doesn't count as looking
const AWAY_AFTER = 60_000; // no longer reading, just an open tab

// Where on the page something is, such as "menu_bar" or "project_lifeos".
export function placeOf(element) {
  if (element.closest(".nav")) return "menu_bar";
  if (element.closest(".ppj, .pop")) return "mascot";
  if (element.closest("dialog")) return "chat";
  return Object.entries(SECTIONS).find(([id]) => element.closest(`#${id}`))?.[1] ?? "page";
}

function contactMethod(link) {
  if (link.protocol === "mailto:") return "email";
  if (link.hostname.endsWith("linkedin.com")) return "linkedin";
  return link.hostname === "github.com" ? "github" : null;
}

function trackPress({ target }) {
  const pressed = target.closest?.("a[href], button, summary");
  if (!pressed) return;
  const from = placeOf(pressed);
  const project = pressed.closest(".pj")?.id.slice(2);

  if (pressed.matches("a")) {
    if (pressed.pathname.endsWith("_Resume.pdf")) return trackEvent("resume_download", { from });
    if (project && pressed.target === "_blank") {
      return trackEvent("project_link_clicked", { project, url: pressed.href });
    }
    if (pressed.closest(".sk")) return trackEvent("certificate_opened", { certificate: pressed.firstChild.textContent.trim() });
    const method = contactMethod(pressed);
    if (method) trackEvent("contact_click", { method, from });
    return;
  }
  if (pressed.id === "cp") return trackEvent("contact_click", { method: "copy_email", from });
  if (pressed.id === "all") return trackEvent("xray_pressed");
  if (pressed.matches(".sk summary")) return trackEvent("certificates_list_pressed");
  if (pressed.matches(".sw button")) {
    return trackEvent("project_view_chosen", { project, view: pressed.textContent.trim().toLowerCase() });
  }
  if (pressed.matches(".tabs button, .rec button")) trackEvent("project_example_pressed", { project });
}

export function startTracking(scope) {
  const sections = Object.entries(SECTIONS).map(([id, name]) => ({
    name,
    el: document.getElementById(id),
    seconds: 0,
    sent: 0,
  }));
  let lastActive = performance.now();
  const active = () => (lastActive = performance.now());
  scope.on(window, "scroll pointermove pointerdown keydown", active, { passive: true });

  // Analytics adds up "value" by itself.
  const sendTime = (s) => {
    if (s.seconds < SEEN_AFTER || s.seconds === s.sent) return;
    trackEvent("section_time", { section: s.name, value: s.seconds - s.sent });
    s.sent = s.seconds;
  };

  // Count the seconds each section spends in the middle of the screen.
  let last = null;
  scope.every(1000, () => {
    if (document.hidden || performance.now() - lastActive > AWAY_AFTER) return;
    const middle = window.innerHeight / 2;
    const current = sections.find(({ el }) => {
      const r = el.getBoundingClientRect();
      return r.top <= middle && r.bottom > middle;
    });
    if (last && last !== current) sendTime(last);
    last = current;
    if (!current) return;
    current.seconds++;
    if (current.seconds === SEEN_AFTER) trackEvent("section_view", { section: current.name });
  });

  // Moving on to another section sends the time, and so does leaving or switching tabs.
  scope.on(window, "pagehide", () => sections.forEach(sendTime));
  scope.on(document, "visibilitychange", () => {
    if (document.hidden) sections.forEach(sendTime);
    else active();
  });

  scope.on(document, "click", trackPress, { capture: true });
}
