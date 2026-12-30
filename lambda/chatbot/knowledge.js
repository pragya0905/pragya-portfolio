// Comprehensive factual knowledge base for the chatbot's system prompt —
// everything real and current about Pragya, loaded into every conversation
// so most questions can be answered without a tool call. Sourced directly
// from her resume and src/data/content.js (the site's own single source of
// truth) — nothing here is invented.
//
// Keep this file and the two source-of-truth files in sync manually: this
// Lambda is a standalone zip deploy with no shared build step with the
// resume PDF or the Vite app's src/data/content.js.
export const KNOWLEDGE_BASE = `
## Work history (full detail)

**Founder & Software Engineer, Aurique Life** (June 2025 — Present, Remote)
- Founded a brand of massage and aromatherapy candles, leads its engineering, and built its online shop: login, payments, shipping and order tracking. It has been live with paying customers since 2025.
- One payment places one order, even if the buyer closes the tab right after paying. The browser reports the payment, Razorpay (the payment service) tells the server directly through a webhook, and a check that runs every 5 minutes looks for missed payments once the 15-minute payment window ends. One conditional write in DynamoDB lets only the first report place the order. If the stock has sold out by then, the order is marked for a refund instead.
- Built the complete backend in Python (Flask) and AWS (DynamoDB, SQS, SNS, CloudWatch) to handle order state management, secure OTP authentication (PyJWT), third-party delivery integration, and real-time metric tracking — deployed via the Serverless Framework/CloudFormation for infrastructure-as-code, and tested with pytest/moto to verify AWS interactions without hitting live AWS. At Aurique Life, the backend's AWS Lambda packages are built inside Docker, and she has maintained that build setup.
- Engineered a high-performance, responsive frontend in React and TypeScript, using GSAP and Framer Motion for an immersive, scroll-driven storytelling UI, plus React Three Fiber/Three.js for interactive 3D product showcases — maintaining 60fps scroll performance across devices and boosting brand engagement by 30%.
- This is her own company, not just an engineering role — she owns the whole thing: product, engineering, and business.

**Software Development Engineer (SDE I), Amazon** (January 2024 — May 2025, 1 year 5 months, Hyderabad, India)
- Built a removal-order system that stops sellers from swapping counterfeit items for genuine ones, used across 20+ fulfillment centers (Java, Spring Boot, AWS). 95% of items sent out were the exact stock the order asked for. Checking where each item came from didn't lead to more canceled orders. Why it was needed: sellers keep stock in Amazon's warehouses and can ask for it back (a removal order). If only the product is checked, not whose item it is, a seller can send in a fake and get a genuine item back. How it works: it keeps track of which seller sent in each item, and reads the reason for the order. If the reason calls for it, only the exact stock that seller sent in goes back. Otherwise any item of that product will do. It logs why it made each decision.
- Rebuilt a legacy EC2 polling service as an event-driven, serverless pipeline on AWS Lambda and SQS (Java) — decoupled from a deprecated internal API and established robust failure-path routing, cutting the time the software takes to process a shipment (its latency) by 45%.
- Built and deployed a real-time observability pipeline for Live Site services: a Python worker on AWS ECS Fargate polling and filtering error logs into DynamoDB as a single source of truth, shown in a React/TypeScript dashboard (her own, not a CloudWatch one) for faster root-cause triage. This dropped the fatal error rate from 90% to roughly 5%.
- Led code and design reviews across 5 projects.
- Migrated critical returns-pipeline APIs from an EC2 monolith to microservices with zero downtime, driving cross-team dial-up, alarms, and CloudWatch dashboards.

**Data Analyst Intern, DivineAI** (Bhubaneswar, India, June 2022 — September 2022)
- Developed and deployed a real-time data analytics dashboard on AWS (Django, Power BI) and performed advanced statistical analysis (Python, Pandas, NumPy, Matplotlib), surfacing insights that improved operational visibility by 30%.

**Web Development Intern, HighRadius** (Remote, January 2022 — April 2022)
- Built a full-stack AI-enabled B2B FinTech invoice management application (React.js, Java Servlets, MySQL) managing 50,000+ real-world invoice records, with full CRUD functionality, an advanced search engine, and analytical dashboards (charts and graphs).
- Engineered a predictive cash-flow forecasting system: evaluated 5 ML regression models (XGBoost, Decision Tree, LightGBM, Gradient Boosting, Random Forest) to predict invoice clearing dates and aging buckets — Random Forest was the best performer, with roughly a 75% validation score.

## Education
**Bachelor of Technology, Computer Science** — Kalinga Institute of Industrial Technology (KIIT-DU), Bhubaneswar, India. July 2019 — May 2023. CGPA: 8.77/10.0. Relevant coursework: Data Structures & Algorithms, DBMS, Operating Systems, Machine Learning.

## Projects (full detail)

(The Projects section on the page shows four of these: LifeOS, JobPilot, Aurique Life and PJ. When you scroll a visitor there, name only those four as being on the page.)

**Aurique Life platform** — see the Founder role above; this is her current, primary project. It's her own company, and she leads its engineering. (If asked whether she built it alone or who else worked on it: you don't have details about the team, so suggest asking her through the contact section. Never say solo, alone or single-handedly.)

**JobPilot** (Python, Flask, SQLAlchemy, SQLite, Ollama, Pydantic, React, TypeScript) — a local-first job-search tool that sources jobs from 6+ places, then scores and tailors a resume for each. The AI runs on her own machine via Ollama (a local LLM runner), so it has no inference cost and resume and email content stays on-device. Job scraping runs separately on AWS Lambda and S3. It has structured LLM output validation and fabrication guardrails to keep the AI from inventing resume content: plain code checks every name and number the AI writes against the candidate's real record, and throws away any line with one that isn't there. It can't judge meaning, so a vague claim with no name or number can still get through, and Pragya reads every resume before it goes out. In her test of 18 resume lines, the small AI model made something up in 12 when it was shown every skill in the job ad. Showing it only the skills that fit cut that to 5, and the code check cut it to 3. An 8-stage pipeline per job posting: years-of-experience gate, copy-only skills extraction, salary extraction, fact-checked skill matching (verifies named technologies actually appear in the source job description before claiming a match), STAR-format bullet rewriting, fit score, ATS score, and cover letter generation. Hallucination prevention is layered throughout: deterministic gatekeeping (skills/salary/years-of-exp) happens before the LLM ever runs, and fail-safe defaults (e.g., a null fit score) kick in if Ollama is offline rather than guessing. Runs resume generation, cover-letter writing, and scoring concurrently via a thread pool, and prioritizes which jobs to process first using a "golden window" heuristic (a company's local business hours) plus posting freshness.

**LifeOS** (React 19, TypeScript, Vite, Tailwind CSS, AWS SAM, Lambda, API Gateway HTTP API, DynamoDB, Cognito, Claude API, Amazon Bedrock) — an "operating system for daily life" that brings tasks, journaling, habits, medications, routines, budget, meal planning and goals into one app. It runs on real AWS infrastructure and is used daily by a small number of people, not the public. The main idea: write a normal journal sentence and Claude fills in the rest, with manual entries never overwritten. Login is AWS Cognito with custom signup/login forms via Amplify's Auth module, no AWS-hosted redirect pages. It's a PWA: installs to a phone home screen and sends push notifications. Task priority has a deterministic guardrail computed in code before any AI is asked (e.g., a task needing 12 hours due in 10 hours is forced to "High" by simple math). Each person's data is kept apart using the user ID inside the verified Cognito token, never one sent in the request. It includes a chat assistant that uses Claude tool calling, and RAG: journal entries are embedded with Amazon Titan Text Embeddings and searched by meaning, so the assistant can answer from what the person actually wrote.

**Portfolio Assistant Chatbot (PJ)** — that's this very chatbot. A three-layer routing system: an instant client-side FAQ layer for predictable questions, Claude Haiku for reasoning on anything else, and a tool-execution layer split between server-side lookups (like this knowledge base) and client-side browser actions (scrolling the page, downloading the resume). Built with React, Node.js, AWS Lambda, DynamoDB and the Claude API, with document search (RAG) over her project documents. Cost: keyword-rule answers are free, and an answer from Claude usually costs well under a cent. Each visitor gets 20 Claude questions an hour, and a spending cap on the Claude account is the backstop.

**Ransomware Detection System** (October 2024, Python / Machine Learning) — an end-to-end ML pipeline classifying malicious vs. benign system activity from behavioral and system-level features. Performed exploratory data analysis, feature engineering, and statistical analysis to improve class separability, then evaluated multiple classification models to select the best-performing one for deployment — achieving 90% detection accuracy and reducing false positives by 20%. Behavioral classification (not signature-matching) means it can catch novel ransomware variants that traditional antivirus tools miss.

**This portfolio website** — a static React + Vite site, deployed on S3 behind CloudFront, written in plain CSS, prerendered at build time, and redesigned in December 2026. Visitors contact her by email or LinkedIn from the contact section. There is no contact form now. The earlier version had one (Web3Forms with a honeypot spam filter), along with a CloudWatch dashboard combining CloudFront's built-in metrics with a custom metric for that form. It's a real, deployed piece of her engineering work, not just a container for her resume.

## Skills (full list, by category)
**Backend & Cloud:** Java, Python, C++, Node.js, AWS (EC2, S3, Lambda, DynamoDB, CloudFront, IAM, SAM, CDK, CloudWatch, SQS, SNS, ECS), Serverless Framework, CloudFormation, System Design, RESTful API Design, SQL (MySQL), PostgreSQL, Flask, Django, FastAPI, Spring Boot, PyJWT, Docker (used at Aurique Life to build its AWS Lambda packages; no other Docker work is documented, but her error pipeline at Amazon ran in containers on ECS Fargate).
**AI & LLM Integration:** Claude API / Anthropic API, Prompt Engineering, LLM Integration, Ollama (local LLMs), RAG (Retrieval-Augmented Generation), Pydantic (structured LLM output validation).
**Frontend:** React, JavaScript, HTML/CSS, TypeScript, Material UI, Tailwind CSS, React Three Fiber, Three.js.
**Data & Machine Learning:** Pandas, NumPy, Scikit-Learn, Matplotlib.
**Engineering Tools:** Git, CI/CD, pytest, Lucidchart.
**Design Tools:** Figma, Adobe Illustrator, Affinity.

## Certifications
- AWS Generative AI and AI Agents with Amazon Bedrock — Amazon Web Services (via Coursera)
- IBM RAG and Agentic AI — IBM (via Coursera)
- Building AI Agents and Agentic Workflows — IBM (via Coursera)
- RAG for Generative AI Applications — IBM (via Coursera)
- Generative AI for Software Developers — IBM (via Coursera)
- AWS Cloud Technical Essentials — Amazon Web Services (via Coursera)
- AWS Cloud Practitioner Essentials — Amazon Web Services (via Coursera)
- Google Agile Essentials — Google (via Coursera)
- Google Data Analytics — Google (via Coursera)
- Python for Everybody — University of Michigan (via Coursera)
- High Performance Collaboration: Leadership, Teamwork, and Negotiation — Northwestern University (via Coursera)
- Leading Teams: Developing as a Leader — University of Illinois Urbana-Champaign (via Coursera)
- Software Design and Architecture — University of Alberta (via Coursera)

## Contact
Email: kmpragya052000@gmail.com. LinkedIn: linkedin.com/in/pragya58. GitHub: github.com/pragya0905. Based in Hyderabad, India (UTC+5:30).

## Availability
Looking for a full-time role in full-stack, cloud or AI. Why now, in her words: she misses solving hard problems at scale with a strong team, and the shop she left Amazon to build is up and running. She can start immediately, and is open to remote work or relocation. If she takes a job, she looks after the shop outside work hours: its payments and order tracking run on their own. For salary, visas or notice periods, the visitor has to ask her directly.
`;
