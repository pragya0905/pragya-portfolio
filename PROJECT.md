# Project Deep-Dive: Pragya Kumari's Portfolio

This is the full story of this project — every major piece, why it exists, and how it works. `README.md` is the technical reference for someone cloning the repo; this document is the narrative version, written to cover **what** was built, **why** each decision was made over the alternatives, and **how** it actually works under the hood, including the problems that came up along the way and how they were solved.

The site was redesigned and relaunched on 31 December 2026. Parts of the earlier version are described here because of what they taught, and they are marked as such.

**Live site:** https://www.pragyakumari.com
**Repo:** https://github.com/pragya0905/pragya-portfolio

---

## 1. What this project is

A single-page portfolio site for Pragya Kumari — a Software Development Engineer with backend/cloud experience at Amazon, now the Founder of her own startup (Aurique Life), where she owns product, engineering, and business end to end. The site presents her experience, projects, skills, and certifications. It also includes PJ, an agentic chatbot that can answer questions about her background and interact with the page itself.

The project is deliberately over-built relative to what a static resume page strictly needs — that's the point. It exists as a demonstration of full-stack and cloud engineering practice, not just a container for a PDF.

---

## 2. Why this architecture: static site + serverless AWS

**The decision:** No traditional backend server. The frontend is a static React build served from S3 behind CloudFront. The one dynamic feature, the chatbot, is handled by a small Lambda function behind API Gateway, with no persistent server process anywhere.

**Why:** A portfolio site has no dynamic, per-request content to render — every visitor sees the same page. Paying for (and patching, and scaling) a server that sits mostly idle doesn't make sense here. Static hosting behind a CDN is both the cheapest option and, per web performance conventions, the fastest — CloudFront serves cached assets from edge locations rather than round-tripping to an origin server on every request.

Where the site does need *some* backend logic — running an LLM conversation — the answer is Lambda: pay only for actual invocations, zero idle cost, and no server to maintain. This is "serverless where it's needed, static everywhere else," not serverless dogma for its own sake.

---

## 3. The stack, and why each piece was chosen

| Choice | Why this one, not an alternative |
|---|---|
| **React 19 + Vite 8** | Vite's dev server and build times are materially faster than older bundlers (Webpack-era CRA); React needs no justification for a component-heavy content site with lots of repeated card/section patterns. |
| **Plain JavaScript, not TypeScript** | A single-developer, content-heavy site with no complex shared data contracts across a team — TypeScript's main value (catching type errors across a large, multi-contributor codebase) doesn't pay for itself here relative to the setup/maintenance overhead. |
| **Plain CSS** | The current design is one custom page with its own layout for each section, so a utility framework added little. The earlier version used Tailwind CSS v4. |
| **Prerendering at build time** | `scripts/prerender.mjs` writes the page's HTML into `index.html` during the build, and React takes over in the browser. Visitors see the content before any JavaScript runs, and so do crawlers and link previews. |
| **No animation library** | The scanner, the project views and PJ's movement are small modules in `src/lib/`. The earlier version loaded GSAP, Framer Motion and a particle library. React is now the only runtime dependency. |
| **S3 + CloudFront over a PaaS (Vercel/Netlify)** | The explicit goal was to demonstrate hands-on AWS skill, not just ship a working site — a managed platform would have hidden exactly the infrastructure work (CDN config, cache invalidation, IAM, Lambda wiring) that the project exists to showcase. |
| **API Gateway HTTP API, not REST API** | HTTP APIs are cheaper and simpler for this use case (no need for REST API's request/response transformation features), and its CORS handling is genuinely simpler to configure correctly for a small number of routes. |
| **Email and LinkedIn instead of a contact form** | The earlier version had a form (see section 6). The redesign links straight to email and LinkedIn, so there is no form to protect from spam. |
| **Anthropic API (Claude Haiku 5.5) for the chatbot** | A small, cheap model is enough for answering from a fixed set of notes and choosing between a few tools. A larger model would be wasted spend on a public endpoint with no sign-in. PJ ran on Claude Haiku 4.5 until 30 December 2026. |

---

## 4. Evolution of the project (roughly chronological)

The project didn't arrive at its current shape all at once. It went through distinct phases, each solving a real problem or filling a real gap:

1. **Scaffold** — Vite + React + Tailwind, basic sections (Hero, Experience, Projects, Skills, Certifications, Contact).
2. **Deployment** — S3 + CloudFront set up, `npm run deploy` scripted as build → sync → invalidate.
3. **Theming** — a full light/dark mode system added, including a hand-tuned light palette (not a naive color inversion) and a theme-aware particle background.
4. **SEO & social metadata** — title/description/keywords, Open Graph + Twitter Card tags, JSON-LD `Person` structured data, a generated 1200×630 social preview image, full favicon set.
5. **Content correctness pass** — title, skills list, project list, certifications, and links iterated to match Pragya's actual current role and achievements (several rounds of "remove this project," "rename this skill," "add this certification" as her real background was reflected accurately).
6. **Analytics & observability** — GA4 for visitor behavior, a custom CloudWatch metric + dashboard for infrastructure health (see §7).
7. **Contact-form hardening** — a honeypot spam filter added once the form was live and exposed to real traffic (see §6).
8. **Git history + security pass** — the repo was formalized in git (it had been developed locally without version control up to this point), scanned for secrets before pushing to a public GitHub repo, and commit authorship was corrected via a non-interactive rebase.
9. **README rewrite** — a full HLD/LLD technical write-up, verified line-by-line against the actual codebase rather than written from memory.
10. **The chatbot** — by far the largest single addition: a full agentic system with its own AWS infrastructure (see §8).
11. **Chatbot trigger redesign** — the generic message-icon button replaced with a themed avatar matching the site's visual language (see §8.6).
12. **A GSAP cinematic redesign, built, shipped, and then fully reverted.** An ambitious scroll-driven "chapters" rewrite of Hero and Experience (pinned sections, `SplitText` word-stagger, scroll-exit timelines) was designed, built, and deployed — then a real production bug surfaced (Hero content stuck invisible after scrolling down and back up, a stale `ScrollTrigger` pin not reversing cleanly). A first fix attempt (`ScrollTrigger.refresh()` on window load) was tried and verified *not* to fix it via the same repro script that found the bug. Rather than continue live-debugging a shipped regression, the decision was made to revert — first non-destructively (`git revert`, preserving an unrelated wanted commit in between), then later, on request, a full `git reset --hard` back to the last known-good pre-GSAP commit, explicitly discarding even the wanted commit once that tradeoff was confirmed. The lesson: an ambitious visual rewrite is only worth keeping if it's actually more robust than what it replaced, not just more impressive in a demo.
13. **A full content refresh from an updated resume** — role changed from an engineering title to Founder, three new projects added, skills and certifications updated, profile photo replaced (later replaced again with a transparent/background-removed version, with the photo frame's background color made theme-aware — dark navy in dark mode, blending into the page canvas in light mode, rather than a fixed dark box that looked wrong against a light background).
14. **Three measured performance fixes** — the particle background's ~8 sequentially-loaded dynamic-import chunks collapsed into one via a Vite `manualChunks` config (~700ms → ~330ms); the profile photo sped up via `<link rel="preload">` + re-encoding (~2410ms → ~222ms); a `<picture>` + WebP/PNG fallback added after a user-flagged browser-compatibility gap. Each fix was measured before and after via Playwright network-waterfall/CDP throttling, not assumed from the change alone.
15. **Custom domain migration** — `pragyakumari.com` purchased and pointed at the existing CloudFront distribution: an ACM certificate requested and DNS-validated, CloudFront updated with both domain aliases, and GoDaddy DNS/forwarding configured (apex 301-redirects to `www`, since GoDaddy's classic DNS has no ALIAS/ANAME support at the zone root). SEO metadata (canonical URL, OG/Twitter tags, JSON-LD) updated to the new domain, along with stale "Founding Engineer" wording left over from the role change in step 13.
16. **A full site audit surfaced two real bugs, both fixed same-day**: the chatbot/contact-form API's CORS `AllowOrigins` allowlist hadn't been updated for the new domain, silently breaking the chatbot's LLM-backed responses (FAQ-only replies kept working, masking the break) — fixed by adding both domain variants to the allowlist, verified with a real cross-origin `fetch()` from the live domain. Separately, the CloudWatch dashboard's contact-form widget was found querying the wrong AWS region (`us-east-1`, copy-pasted from the CloudFront widgets next to it) instead of the region the Lambda actually publishes to (`ap-southeast-2`) — the widget had been silently empty despite real submissions existing. Both bugs had been live for a while without being noticed; found only by deliberately testing the real, deployed system end to end rather than trusting that a working build meant a working product.
17. **Chatbot hardening**: the backend knowledge base (`knowledge.js`) was manually re-synced after step 13's content changes exposed how easily it drifts from `content.js` (see §10). An explicit guardrail was added to the system prompt after live-testing showed the model would already refuse to fabricate negative claims about Pragya when asked — the behavior worked, but only because Claude inferred it from adjacent rules, not because it was a written rule; made explicit and re-verified against a differently-phrased adversarial prompt afterward.
18. **Document search and a test set** — PJ gained search over five project documents on 27 December 2026, along with a 60-question test set to check whether it helped (see §8.2).
19. **A newer model** — PJ moved from Claude Haiku 4.5 to Claude Haiku 5.5 on 30 December 2026.
20. **The full redesign, launched 31 December 2026** — a new page built around one idea from Pragya's Amazon work: two boxes with the same label can hold different things. The opening has a scanner that shows a brick inside a box labeled headphones, and each project can be seen from the outside and the inside. The light/dark theme, particle background, contact form, Tailwind CSS and the animation libraries were all removed. PJ became a cardboard-box character who sits in the corner of the page, visits sections on a laptop, and opens the chat.

---

## 5. Theming system (earlier version, removed in the redesign)

The current site has one look and no theme switch. This is how the earlier one worked.

**What:** A light/dark toggle, defaulting to OS preference, persisted across visits, with zero flash-of-wrong-theme on load.

**Why it needed real design work, not just inverted colors:** The original design was dark-only — a near-black canvas, cyan glow shadows, a particle background, all specifically tuned for a black backdrop. A naive "invert the colors" approach would have produced a washed-out, flat light mode (bright cyan glows read as smudges on white; a translucent glass button background becomes invisible on white). So the light palette was hand-tuned: a warm off-white canvas (not stark white), a darkened accent color for contrast, and a separate `--color-glow` token (decoupled from `--color-accent`) specifically so glow-shadow intensity could be tuned independently of the accent color itself.

**How:**
- Theme state lives as a single DOM attribute, `document.documentElement.dataset.theme`.
- `src/index.css` defines every color as a CSS custom property once in `@theme` (the dark/default set), with a second `[data-theme="light"]` block overriding the same variable names. Every component uses Tailwind utilities like `bg-canvas`/`text-ink` — no component contains theme-conditional logic itself.
- `useTheme.js` reads/writes that DOM attribute via `useSyncExternalStore`, and dispatches a custom `themechange` event so multiple independent consumers (the Navbar toggle, the particle background) stay in sync without a shared React context.
- An inline `<script>` in `index.html`'s `<head>` runs before React mounts: reads `localStorage`, falls back to `prefers-color-scheme`, and sets the attribute immediately. This is what prevents a flash of the wrong theme — by the time React hydrates, the correct theme is already applied.

---

## 6. Contact form (earlier version, removed in the redesign)

Visitors now use email or LinkedIn. This is how the earlier form worked.

**What:** A form that emailed Pragya directly, with client-side validation, distinct success/error states, and spam filtering.

**Why Web3Forms + a honeypot, specifically:** Once the form was live and reachable by the public internet, it became a target for automated spam. A honeypot — an invisible form field that only bots (which fill in every field programmatically) ever complete — was chosen over a CAPTCHA because it adds zero friction for real visitors, costs nothing, and required no new dependency. It's explicitly a *first line of defense*, not a complete solution: a bot using real browser automation can't interact with a `display:none` field at all (this was verified directly — see §9's testing note), but a bot that POSTs straight to Web3Forms's API bypasses the page entirely and the honeypot does nothing for that case. reCAPTCHA v3 was identified as the next escalation if spam becomes a real problem, but wasn't built since it hasn't been needed yet — no point adding complexity for a problem that doesn't exist.

**How:** A checkbox field named `botcheck` is rendered off-screen (`display:none`, `tabIndex={-1}`, `aria-hidden`). If it's checked on submit, the UI shows the normal "sent" success state (so a bot gets no signal it was caught) but the request is silently dropped before Web3Forms is ever called. After the real request settles, a second, independent, fire-and-forget call reports success/error to a CloudWatch metric (see §7) — wrapped in `.catch(() => {})` so a metrics failure can never surface to the user or block the actual contact-form UX.

---

## 7. Analytics & observability

**What:** Two separate tools, deliberately not overlapping — Google Analytics 4 for visitor behavior, CloudWatch for infrastructure health.

**Why split this way, rather than one tool for everything:** GA4 is purpose-built to answer "who's here, what are they doing" — page views, which sections people read and for how long, which project buttons they press, resume downloads, and how they get in touch. CloudWatch is purpose-built to answer "is the infrastructure healthy" — CloudFront already emits request counts, error rates, cache hit rate, and origin latency for free; there was no reason to duplicate that in GA4 or build custom infra-monitoring from scratch. The earlier version had one exception, a single custom metric for contact-form submission success/failure. It was added to CloudWatch specifically because "is the one piece of application logic on this site actually working" is an infrastructure-health question, not a visitor-behavior one, so it belongs on the same dashboard as the CDN metrics, not buried in GA4's event stream.

**What visitor tracking records now:** `src/lib/tracking.js` sends a section view after two seconds in the middle of the screen, the seconds spent on each section, and presses on project views, examples, certificates, the resume and contact links. Time stops counting after a minute with no activity. The site owner's own visits can be left out with `?pj=me`.

**How the contact-form metric got there in the earlier version — and a real engineering detour:** The contact form couldn't call `PutMetricData` directly, since that requires AWS credentials that can't be safely embedded in client-side JS. The first design was a Lambda **Function URL** — simpler than API Gateway, since it needs no separate resource to configure. This hit an account-level AWS guardrail that blocks public, unauthenticated Function URLs. Rather than working around the guardrail (which would have meant weakening account security posture for one form), the design was changed: API Gateway (HTTP API) in front of the same Lambda, which is the "proper" pattern anyway. A second bug showed up here too: the API Gateway resource policy's `SourceArn` had a trailing slash (`sqhjzyzhw2/*/*/`) which caused a 500 "IAM role doesn't have permissions" error — removing the trailing slash (`sqhjzyzhw2/*/*`) fixed it. Both of these are the kind of thing that only surfaces by actually deploying and testing against real AWS, not by reading documentation.

**A third bug, found much later during a full-site audit:** the dashboard's "Contact Form Submissions" widget was querying the metric in `us-east-1` — the same region as the CloudFront widgets next to it — but the Lambda that publishes the metric runs (and publishes) in `ap-southeast-2`. CloudFront metrics genuinely always live in `us-east-1` regardless of the distribution's actual region, which is why that region setting was correct for the widgets around it; it just didn't generalize to a Lambda-region metric placed in the same dashboard. The widget had been silently empty for as long as it existed, despite real contact-form submissions succeeding the whole time — fixed by pointing that one widget at the correct region. The dashboard was also expanded with a second section covering the chatbot backend (Lambda invocations/errors/duration, API Gateway count/4xx/5xx/latency), which had no observability at all before this.

---

## 8. The chatbot — the largest piece of this project

This is worth its own detailed section, since it's architecturally the most interesting part of the site and the one built with the most deliberate design intent.

### 8.1 What it is, and what it deliberately isn't

**What:** A chat widget where a visitor (recruiter, hiring manager, curious engineer) can ask questions about Pragya's background and get grounded, accurate answers — and where some answers come with real side effects, like scrolling the page to a relevant section or triggering the resume download.

**What it deliberately isn't:** "An LLM wrapped in a chat box." That's the easy version, and it doesn't demonstrate anything beyond "I can call an API." The actual goal was to build something that reasons about *when it needs to think versus when it can just act*, and that knows the difference between what it can answer on its own and what needs a human loop back through the browser. That framing drove every architectural decision below.

### 8.2 The three-layer request flow

1. **FAQ layer (client-side, free, instant).** Before anything touches an API, a small pattern-matching layer (`src/data/chatbotFaq.js`) checks the visitor's message for resume requests and tech-stack questions. A match resolves instantly with zero network call and zero cost. It started out covering greetings too, but those now go to Claude, because the fixed reply just repeated the greeting the widget already shows.
2. **Claude Haiku 5.5, grounded by a full knowledge base.** Anything that doesn't match falls through to a Lambda that calls the Anthropic Messages API. The system prompt is backed by a comprehensive knowledge base (`lambda/chatbot/knowledge.js`) covering full work history with every real metric, education, every project in detail, the complete skills list, and certifications — sourced directly from the actual resume PDF and the site's own `content.js`, not invented. This means most factual questions ("where did she study," "does she know PostgreSQL," "what certifications does she have") get answered directly, without needing a tool call at all.
3. **Tools, split by where they can execute.** Some things genuinely can't be resolved by an LLM alone:
   - **Server tools** (`get_project_case_study`) run inside the Lambda itself, against a set of deeper narrative write-ups — the "why" behind something (why she left Amazon, how this chatbot is put together), as opposed to the "what" the knowledge base already covers. Resolved invisibly; the model loops back to itself automatically.
   - **Client tools** (`scroll_to_section`, `download_resume`) can only happen in the browser. When the model calls one of these, the Lambda returns control to the frontend instead of trying to resolve it itself. The widget executes the action (scrolls the page, or creates and clicks a download link), then POSTs a `tool_result` back to the Lambda so the conversation continues — "I've scrolled you to the Projects section, the Ransomware Detection System's built with..." This client/server split is the architectural core of the whole feature.

   - **Document search** (`search_project_docs`) also runs inside the Lambda. It finds passages in five project documents: LifeOS's architecture, design and README, JobPilot's README, and this write-up. This is retrieval-augmented generation (RAG), and it went live on 27 December 2026.

**How document search works.** `npm run docs:index` cleans the documents (account numbers, emails and setup steps are removed), splits them at headings into about 130 passages, turns each one into an embedding with Amazon Titan Text Embeddings V2, and stores them in an Amazon S3 Vectors index. At question time the Lambda embeds the query the same way and asks the index for the five closest passages by cosine distance. Anything too far away is dropped, so an unrelated question gets nothing back. If the search fails or takes longer than four seconds, PJ carries on with what it already knows. The index has to be rebuilt by hand after a document changes.

**Why S3 Vectors instead of a dedicated vector database.** The index is tiny and traffic is low, so a database with a monthly minimum would cost more than everything else in the project put together. S3 Vectors charges for what is stored and queried, which comes to a few cents a month at most.

**How it was tested.** A set of 60 questions was asked three times each, with and without search, and marked by a second model that didn't know which version wrote each answer. On the 20 questions held back until the end, in-depth answers that matched a good answer went from 5 to 9 out of 15. Answers with an unsupported claim stayed about the same (14 and 13 out of 60). So search makes PJ better at in-depth questions, but it doesn't stop it adding small details. That test ran on Claude Haiku 4.5, before the model change.

### 8.3 Why a stateless Lambda, no database for conversation history

The frontend holds the full conversation history in React state and resends it on every request — the Lambda itself is completely stateless between calls. This mirrors the rest of the site's infrastructure philosophy (no server to run, nothing to keep alive) and is genuinely sufficient at this scale: conversations are short, and the cost of resending history each turn is negligible compared to the cost of standing up and maintaining a session store for a low-traffic personal site.

### 8.4 Security and cost controls — and why each specific mechanism was chosen over alternatives

A public, unauthenticated endpoint that calls a metered LLM API needs real guardrails before going live. Three were built, each chosen deliberately over a more expensive or more complex alternative:

- **CORS locked to an explicit allowlist.** The API Gateway's CORS config allows only the site's real origins — the CloudFront URL, `https://www.pragyakumari.com`, `https://pragyakumari.com`, and `localhost` for dev — not a wildcard. A request from any other origin gets a response with no `Access-Control-Allow-Origin` header, which browsers refuse to expose to JS, even though the raw HTTP request still returns 200 (this was explicitly verified, not assumed). This allowlist has to be updated by hand whenever a new origin needs access — it was missed during the custom-domain migration and silently broke the chatbot for a period (see §4, step 16) until an audit caught it.
- **Per-IP rate limiting via DynamoDB, not AWS WAF.** A fixed-window counter (one item per `ip#hour-bucket`, TTL'd to auto-expire) caps requests per visitor per hour. WAF was considered and rejected specifically because it carries a flat ~$5–6/month base fee regardless of traffic — not worth it at this site's actual traffic volume. The DynamoDB approach costs fractions of a cent. Its known limitation (a visitor can send the limit right at the end of one window and again right at the start of the next, briefly doubling the effective rate) was accepted as a reasonable tradeoff for a portfolio site, not a bug to fix.
- **A spend cap on the Anthropic API key itself**, set directly in the Anthropic Console — the real backstop against a runaway bill, independent of the app-level rate limiter above. If the rate limiter has a bug, this is what actually prevents a surprise charge.

### 8.5 Problems hit and solved during the build

This section exists because the *how it was actually built* includes real debugging, not just the finished design:

- **Lambda Function URLs blocked account-wide** (see §7) — pivoted to API Gateway.
- **CORS preflight failing on the contact-metric route**: the Lambda's `$default` catch-all route meant `OPTIONS` preflight requests reached the handler and failed body-parsing (returning 400) before ever reaching the CORS-aware logic — and per the CORS spec, a non-2xx preflight response makes browsers abort the real request even if the right headers are technically present elsewhere. Fixed by short-circuiting `OPTIONS` to a bare `204` before any body parsing.
- **`deploy:chatbot` forgetting a file.** After adding `knowledge.js`, the deploy script (which explicitly lists which files to zip) wasn't updated to include it — the first deploy after that change crashed every single request with `Cannot find module '/var/task/knowledge.js'`. Caught immediately via CloudWatch logs, fixed by updating the zip command, redeployed.
- **A near-miss bug caught before it shipped**: an attempt to make the "ask for the visitor's name" behavior more robust involved seeding the conversation history with an assistant-authored greeting turn. This would have broken *every single request*, since the Anthropic Messages API requires the first message in a conversation to have the `user` role — an assistant-first array is rejected outright. Caught by reasoning through the API contract before deploying, not by a failed test after the fact; fixed by moving that logic into a system-prompt instruction instead of a fabricated history entry.
- **Prompt caching not engaging, until it did (on Claude Haiku 4.5).** `cache_control` was wired in from the start, but `cache_read_input_tokens` stayed at `0` while the prompt was about 3,195 tokens, because Haiku 4.5 only caches prompts above 4,096. Rather than padding the prompt with filler to clear the threshold, this was left alone. Later additions with a real purpose (more project detail and a strict rule about skills) took it to about 4,600 tokens, and caching switched on by itself. Repeat calls within five minutes now read the prompt back at a tenth of the normal input price.
- **A visible/backend greeting-text drift.** The chat widget originally had *two* separate greeting strings — one static, rendered immediately when the widget opens, and one returned by the FAQ layer when a visitor types "hi." When the FAQ text was updated to ask for the visitor's name, the static one was missed, so the site kept showing the old greeting until the mismatch was caught and fixed by extracting a single shared `GREETING_TEXT` constant so the two can't drift apart again.
- **The "getting to know the visitor" behavior initially failed silently.** The first version of the system-prompt instruction asking Claude to request the visitor's name got consistently skipped whenever a visitor asked a real question first — the model prioritized giving a complete answer over the secondary instruction, which was buried as one bullet among many. Verified as broken via direct testing (not assumed to work because the instruction existed), then fixed by promoting it to its own clearly-marked, non-optional section of the prompt, which then verified correctly in both the tool-call and plain-answer paths.

None of these were caught by "it should probably work" reasoning — each was found either by deploying and testing against the real, live AWS infrastructure, or by tracing through the actual API contract, then fixed and re-verified against production before being considered done.

### 8.6 PJ's character

**What:** PJ is a cardboard box with a face. On a laptop it rests in the bottom-right corner, walks over to a section now and then with a short comment in a speech bubble, and goes home when the visitor scrolls. The chat opens in a yellow speech balloon beside it. On phones and tablets a smaller PJ sits in the corner and opens the chat in a window.

**Why a character, and why it stays out of the way:** The plain round button in the earlier version was easy to miss. The first moving version had the opposite problem. It could stay in the middle of the screen and cover the text. Now the corner is its only resting place, wherever a visitor drags it. It can be hidden, everything it does also works from the keyboard, and it stays still for people who ask their device for reduced motion.

---

## 9. Testing methodology, and what it taught

Verification throughout this project consistently favored **testing against the real, deployed system** over trusting that code "should" work:

- UI changes were checked with headless browsers (Playwright) in the Chrome and Safari engines, at screen widths from 320 to 1920 pixels, not just eyeballed in one browser window.
- Every backend change was tested with real `curl` requests against the live API Gateway endpoint, with CloudWatch logs checked immediately after to confirm the actual error (or lack of one) — not inferred from the HTTP status code alone.
- In the earlier version, the honeypot spam filter's initial test attempts (raw DOM `.checked = true` + a dispatched `change` event) produced false negatives — React's synthetic event system doesn't reliably pick up programmatic DOM mutations for checkboxes. This wasn't a bug in the component; it was a bug in the *test methodology*, discovered by temporarily making the checkbox visible so Playwright's real `.check()` API could interact with it through the actual React event path — which then passed cleanly. The lesson generalizes: a failing test doesn't always mean failing code.
- Cache behavior, rate limiting, and CORS rejection were each verified with a real second call and a real cross-origin request, respectively — not assumed correct because the configuration "looked right."

---

## 10. Known limitations and deliberate non-decisions

Things that were consciously left as-is, and why:

- **The first question after a quiet spell costs more.** The prompt cache lasts five minutes, so the first call pays full price to fill it. At this traffic that costs well under a cent, so keeping the cache warm isn't worth it.
- **Fixed-window (not sliding-window) rate limiting.** Has a known edge at window boundaries; not worth the added complexity for a portfolio-scale audience where the real backstop is the Anthropic spend cap, not the rate limiter.
- **Two data sources for chatbot content that can drift**: `lambda/chatbot/knowledge.js` (backend) and `src/data/content.js` (frontend) are maintained independently, since the Lambda is a standalone zip deploy with no shared build step with the Vite app. If the site's content changes, the knowledge base has to be updated by hand — a real maintenance cost, accepted because building a shared-content pipeline for two small, infrequently-changed files would be solving a problem that doesn't exist yet. This isn't theoretical: after a round of resume-driven content updates to `content.js`, `knowledge.js` was found out of sync during a later audit (missing achievements, a removed skill still listed) and had to be manually re-synced.
- **A couple of small date discrepancies between the resume PDF and `content.js`** (the DivineAI and HighRadius internship date ranges differ slightly between the two sources) — surfaced explicitly when the chatbot's knowledge base was built from the resume, rather than silently picked one source and hidden the conflict. Not yet reconciled in either source file.
- **API Gateway's 4xx/5xx metrics can't detect a CORS misconfiguration.** A rejected cross-origin request still gets a `200` from API Gateway — the browser blocks the *response* from reaching JS, but the server-side metrics look completely healthy. The CORS-allowlist bug in §4 (step 16) would have been invisible to the CloudWatch dashboard even after the dashboard's other bugs were fixed; catching that class of failure would require an external synthetic check (a scheduled call with the production `Origin` header, alerting if the CORS header is missing), which hasn't been built since it hasn't been needed yet.

---

## 11. Where things stand

Everything described above is live, deployed, and has been verified against production — not just built and assumed working. The chatbot's AWS infrastructure (Lambda, API Gateway route, DynamoDB table, IAM role) all exist as real, running resources, alongside the S3 and CloudFront setup for the site itself. The Lambda behind the old contact-form metric is still in `lambda/contact-metric/`, but the current page doesn't call it. Both functions are version-controlled in `lambda/` as of this project's more recent work — previously they existed only as live AWS state with no source in the repo, which has since been corrected.

The site now runs on its own custom domain (`pragyakumari.com` / `www.pragyakumari.com`) rather than the raw CloudFront URL, with a proper ACM certificate and GoDaddy DNS pointed at the existing infrastructure — no new hosting stack, just a real domain in front of what was already built. A full site audit (content accuracy, live console/network checks, CORS, and CloudWatch dashboard correctness) was run after the domain migration specifically because a URL change is exactly the kind of thing likely to break a hardcoded allowlist somewhere — which it did (§4, step 16) — and the audit caught it same-day rather than leaving it to be discovered by a visitor.
