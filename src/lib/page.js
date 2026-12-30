import { startBlinking } from "./blink";
import { jumpDirectly, still } from "./layout";

// Small behaviours that belong to the whole page.
export function startPage(scope) {
  const { body } = document;

  // The bar shows the name once the big one has scrolled away.
  const name = document.querySelector(".hero .o .name");
  const followName = () => body.classList.toggle("top", name.getBoundingClientRect().bottom > 58);
  scope.on(window, "scroll", followName, { passive: true });
  followName();

  // The menu closes after a choice, a press elsewhere, Escape, or tabbing out of it.
  const menu = document.getElementById("mb");
  scope.on(menu, "click", (event) => {
    if (event.target === menu || event.target.closest("nav a")) menu.open = false;
  });
  scope.on(window, "pointerdown", (event) => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  scope.on(window, "keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
  scope.on(menu, "focusout", (event) => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });

  scope.on(document, "click", (event) => {
    const link = event.target.closest?.("a[href]");
    if (!link) return;
    const target = link.hash && link.origin + link.pathname === location.origin + location.pathname
      ? document.getElementById(link.hash.slice(1))
      : null;
    if (target && Math.abs(target.getBoundingClientRect().top) > window.innerHeight * 2) jumpDirectly();
  });

  // Project pictures load after everything on the first screen.
  const loadPictures = () => document.querySelectorAll("img").forEach((image) => (image.loading = "eager"));
  const loadSoon = () => scope.after(2500, loadPictures);
  if (document.readyState === "complete") loadSoon();
  else scope.on(window, "load", loadSoon);

  // On paper, show both views of every project and all the certificates.
  const certificates = document.querySelector(".sk details");
  let wasOpen = false;
  let wasSimple = false;
  scope.on(window, "beforeprint", () => {
    wasOpen = certificates.open;
    wasSimple = body.classList.contains("still");
    body.classList.add("still");
    certificates.open = true;
    loadPictures();
  });
  scope.on(window, "afterprint", () => {
    body.classList.toggle("still", wasSimple);
    certificates.open = wasOpen;
  });

  startBlinking(scope);

  // PJ looks towards the pointer.
  scope.on(
    window,
    "pointermove",
    ({ clientX, clientY }) => {
      if (still.matches) return;
      for (const face of document.querySelectorAll(".pjm")) {
        const r = face.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight || !r.width) continue;
        const dx = clientX - r.left - r.width / 2;
        const dy = clientY - r.top - r.height * 0.6;
        const distance = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, distance / 160);
        face.style.setProperty("--ex", `${(dx / distance) * 13 * reach}px`);
        face.style.setProperty("--ey", `${(dy / distance) * 9 * reach}px`);
      }
    },
    { passive: true },
  );
}

// PJ's own names for the sections (lambda/chatbot/tools.js), and where they are here.
const SECTIONS = { experience: "jobs", projects: "projects", skills: "skills", certifications: "skills", contact: "contact" };

export function showSection(section) {
  const target = document.getElementById(SECTIONS[section]);
  if (!target) return;
  if (section === "certifications") target.querySelector("details").open = true;
  if (Math.abs(target.getBoundingClientRect().top) > window.innerHeight * 2) jumpDirectly();
  target.scrollIntoView({ block: "start" });
}
