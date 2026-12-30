# Pragya Kumari | Portfolio Website

A single-page portfolio with my experience, projects, skills and certifications, and PJ, an AI chatbot that answers questions about my work.

- **Live site:** https://www.pragyakumari.com
- **How PJ works:** https://pj.pragyakumari.com
- **The full story, with the reasons and the mistakes:** [PROJECT.md](PROJECT.md)

## Tech stack

**Site**
- [React 19](https://react.dev/) and [Vite 8](https://vite.dev/), in plain JavaScript (JSX). React is the only runtime dependency.
- Plain CSS in `src/index.css`. No CSS framework or animation library.
- The page is prerendered to HTML at build time, then React takes over in the browser.
- Self-hosted fonts: Hanken Grotesk and Sofia Sans Extra Condensed.
- [oxlint](https://oxc.rs/docs/guide/usage/linter.html) for linting.

**Services**
- [Anthropic API](https://www.anthropic.com/) (Claude Haiku 5.5) for PJ's answers
- [Google Analytics 4](https://analytics.google.com/) for visitor numbers

**AWS**
- **S3** stores the site, and **CloudFront** serves it on the custom domain with an ACM certificate.
- **API Gateway and Lambda** run the chatbot (`portfolio-chatbot`). CORS allows a fixed list of addresses, not everyone.
- **DynamoDB** holds the chatbot's hourly limit per visitor. Items expire by themselves.
- **Amazon Titan Text Embeddings V2 and S3 Vectors** power PJ's document search.
- **CloudWatch** holds the logs and a dashboard for CloudFront, the Lambda and API Gateway.

## How it fits together

### Serving the page

```
Browser ──▶ CloudFront ──▶ S3 (HTML, JS, CSS, images, resume)
```

Every visitor sees the same page, so there's no server to run, patch or pay for while it's idle.

### Asking PJ

```
Question
  │
  ▼
Word rules in the browser (src/data/chatbotFaq.js)
  │  match ──▶ fixed reply, no network call, no cost
  │  no match
  ▼
POST /chat ──▶ Lambda
                 ├─ DynamoDB: over this hour's limit? ──▶ 429
                 └─ Claude, with PJ's notes (lambda/chatbot/knowledge.js) and four tools
                      ├─ get_project_case_study, search_project_docs
                      │    run in the Lambda, then Claude continues
                      └─ scroll_to_section, download_resume
                           sent back to the browser, which does it and reports back
```

- **Two kinds of tool.** Looking something up can happen on the server. Scrolling the page or downloading a file can only happen in the browser, so the Lambda hands control back and picks the conversation up again afterwards.
- **Document search (RAG).** `search.js` turns the question into an embedding and fetches the five closest passages from an S3 Vectors index. If the search fails, PJ answers without it.
- **No stored sessions.** The browser keeps the conversation and sends it with each question. Questions and answers are logged so PJ can be improved, and the chat says so.
- **Limits on cost.** Predictable questions never reach the API, each visitor has an hourly limit, and the API key has its own spend cap.

### Counting visits

`src/lib/tracking.js` sends Google Analytics events for the sections people read and for how long, project views and examples, certificates, resume downloads and contact links. Opening the site with `?pj=me` leaves that browser out of the counts, and `?pj=visitor` puts it back.

## Code layout

```
index.html                Page head: metadata, analytics, refresh starts at the top
src/
├── App.jsx               Puts the sections together and connects the page to PJ
├── prerender.jsx         Renders the page to HTML during the build
├── index.css             All styles
├── assets/               Fonts and pictures
├── components/           Sections, navigation, chat and PJ
│   └── projects/         One file per project
├── data/
│   ├── content.js        Links and shared content
│   └── chatbotFaq.js     PJ's word rules and suggested questions
├── hooks/useChat.js      The conversation: word rules, API calls, browser tools
└── lib/                  Page behavior: scanner, project views, PJ's movement, tracking

lambda/
├── chatbot/              PJ's backend: handler, agent loop, notes, tools, search
└── contact-metric/       From the earlier site's contact form. The current page doesn't call it.

demo-site/                pj.pragyakumari.com
evals/                    60-question test set for PJ and its scorer
scripts/                  Build, deploy, document index and chat statistics
```

PJ's notes in `lambda/chatbot/knowledge.js` are separate from the page's text. When one changes, check the other.

## Accessibility and small screens

- Checked from 320 to 1920 pixels wide, including phones held sideways.
- Everything that can be dragged also has a button or a keyboard control.
- Movement stops for people who ask their device for reduced motion.
- PJ can be hidden.

## Local development

```bash
npm install
npm run dev       # development server
npm run try       # full local build at http://localhost:5180
npm run lint
```

No environment variables are needed. Local pages send chat questions to the live chatbot, so AI answers cost a little. The Anthropic API key lives only in the Lambda's settings, never in this repo or in the browser.

## Deployment

```bash
npm run deploy              # site: build, prerender, compress, upload, clear the CDN cache
npm run deploy:chatbot      # PJ's Lambda
npm run deploy:demo         # pj.pragyakumari.com
npm run docs:index          # rebuild PJ's document index after changing a document in sources.json
npm run chat:stats          # what visitors asked PJ
```

These need the AWS CLI with access to S3, CloudFront, Lambda, Bedrock and S3 Vectors.

`demo-site/` has no framework. `scripts/deploy-demo.sh` copies it to `dist-demo/` with the portfolio's real `src/data/chatbotFaq.js`, so run `npm run deploy:demo` after changing the word rules too. Add `--build-only` to the script to assemble it without uploading. The sample questions there replay calls saved in `demo-site/recordings.json`. The text box calls the live chatbot, so the site's address has to stay on the API's CORS list.

## Testing PJ

[evals/README.md](evals/README.md) explains the test set, how answers are scored and how to run it.
