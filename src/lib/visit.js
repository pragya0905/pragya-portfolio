// Lets the chatbot's logs count visits without knowing who anyone is. The ID
// is random, lasts as long as the browser tab, and is only sent along with a
// question. Shared with the explainer site (scripts/deploy-demo.sh copies it).
//
// Open either site with ?pj=me once to leave your own questions out of the
// counts on that browser, or ?pj=visitor to be counted again.
const VISIT_KEY = "pj-visit";
const OWNER_KEY = "pj-owner";

let visitId = crypto.randomUUID?.();
let owner = false;

// Storage throws when a visitor has blocked site data. The chat still works,
// and the ID above just lasts until the page is reloaded.
try {
  const choice = new URLSearchParams(window.location.search).get("pj");
  if (choice === "me") localStorage.setItem(OWNER_KEY, "yes");
  if (choice === "visitor") localStorage.removeItem(OWNER_KEY);
  owner = localStorage.getItem(OWNER_KEY) === "yes";

  visitId = sessionStorage.getItem(VISIT_KEY) || visitId;
  if (visitId) sessionStorage.setItem(VISIT_KEY, visitId);
} catch {
  // keep the values above
}

export const VISIT = owner ? { visitId, owner } : { visitId };
