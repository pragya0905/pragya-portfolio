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
- Founded a digital wellness brand and leads its engineering — built and launched a scalable e-commerce platform, from architecture to production. It started earning revenue in 2025.
- Built the complete backend in Python (Flask) and AWS (DynamoDB, SQS, SNS, CloudWatch) to handle order state management, secure OTP authentication (PyJWT), third-party delivery integration, and real-time metric tracking — deployed via the Serverless Framework/CloudFormation for infrastructure-as-code, and tested with pytest/moto to verify AWS interactions without hitting live AWS. The backend builds its AWS Lambda packages inside Docker, and she has maintained that build setup.
- Engineered a high-performance, responsive frontend in React and TypeScript, using GSAP and Framer Motion for an immersive, scroll-driven storytelling UI, plus React Three Fiber/Three.js for interactive 3D product showcases — maintaining 60fps scroll performance across devices and boosting brand engagement by 30%.
- This is her own company, not just an engineering role — she owns the whole thing: product, engineering, and business.

**Software Development Engineer, Amazon** (January 2024 — May 2025, Hyderabad, India)
- Architected a provenance-aware inventory removal system eliminating counterfeit-swap fraud on FBA orders across 20+ fulfillment centers (Java, Spring Boot, AWS), achieving a 95% match rate.
- Redesigned a legacy EC2 polling service into an event-driven, serverless pipeline on AWS Lambda and SQS (Java) — decoupled from a deprecated internal API and established robust failure-path routing, cutting latency by 45%.
- Designed and deployed a real-time observability pipeline for Live Site services: a Python worker on AWS ECS Fargate polling and filtering error logs into DynamoDB as a single source of truth, visualized through a React/TypeScript dashboard for faster root-cause triage. This dropped the fatal error rate from 90% to roughly 5%.
- Led code and design reviews across 5 projects, improving code quality and collaborating with cross-functional teams — cut critical errors by 25%.
- Migrated critical returns-pipeline APIs from an EC2 monolith to microservices with zero downtime, driving cross-team dial-up, alarms, and CloudWatch dashboards.

**Data Analyst Intern, DivineAI** (Bhubaneswar, India, June 2022 — September 2022)
- Developed and deployed a real-time data analytics dashboard on AWS (Django, Power BI) and performed advanced statistical analysis (Python, Pandas, NumPy, Matplotlib), surfacing insights that improved operational visibility by 30%.

**Software Engineering Intern, HighRadius** (Remote, January 2022 — April 2022)
- Built a full-stack AI-enabled B2B FinTech invoice management application (React.js, Java Servlets, MySQL) managing 50,000+ real-world invoice records, with full CRUD functionality, an advanced search engine, and analytical dashboards (charts and graphs).
- Engineered a predictive cash-flow forecasting system: evaluated 5 ML regression models (XGBoost, Decision Tree, LightGBM, Gradient Boosting, Random Forest) to predict invoice clearing dates and aging buckets — Random Forest was the best performer, with roughly a 75% validation score.

## Education
**Bachelor of Technology, Computer Science** — Kalinga Institute of Industrial Technology (KIIT-DU), Bhubaneswar, India. July 2019 — May 2023. CGPA: 8.77/10.0. Relevant coursework: Data Structures & Algorithms, DBMS, Operating Systems, Machine Learning.

## Projects (full detail)

**Aurique Life platform** — see the Founder role above; this is her current, primary project. It's her own company, and she leads its engineering. (If asked whether she built it alone or who else worked on it: you don't have details about the team, so suggest the contact form. Never say solo, alone or single-handedly.)

**JobPilot** (Python, Flask, SQLAlchemy, SQLite, Ollama, Pydantic, React, TypeScript) — a local-first job-search tool that sources jobs from 6+ places, then scores and tailors a resume for each. The AI runs on her own machine via Ollama (a local LLM runner), so it has no inference cost and resume and email content stays on-device. Job scraping runs separately on AWS Lambda and S3. It has structured LLM output validation and fabrication guardrails to keep the AI from inventing resume content. An 8-stage pipeline per job posting: years-of-experience gate, copy-only skills extraction, salary extraction, fact-checked skill matching (verifies named technologies actually appear in the source job description before claiming a match), STAR-format bullet rewriting, fit score, ATS score, and cover letter generation. Hallucination prevention is layered throughout: deterministic gatekeeping (skills/salary/years-of-exp) happens before the LLM ever runs, and fail-safe defaults (e.g., a null fit score) kick in if Ollama is offline rather than guessing. Runs resume generation, cover-letter writing, and scoring concurrently via a thread pool, and prioritizes which jobs to process first using a "golden window" heuristic (a company's local business hours) plus posting freshness.

**LifeOS** (React 19, TypeScript, Vite, Tailwind CSS, AWS SAM, Lambda, API Gateway HTTP API, DynamoDB, Cognito, Claude API, Amazon Bedrock) — an "operating system for daily life" that brings tasks, journaling, habits, medications, routines, budget, meal planning and goals into one app. It runs on real AWS infrastructure and is used daily by a small number of people, not the public. The main idea: write a normal journal sentence and Claude fills in the rest, with manual entries never overwritten. Login is AWS Cognito with custom signup/login forms via Amplify's Auth module, no AWS-hosted redirect pages. It's a PWA: installs to a phone home screen and sends push notifications. Task priority has a deterministic guardrail computed in code before any AI is asked (e.g., a task needing 12 hours due in 10 hours is forced to "High" by simple math). Each person's data is kept apart using the user ID inside the verified Cognito token, never one sent in the request. It includes a chat assistant that uses Claude tool calling, and RAG: journal entries are embedded with Amazon Titan Text Embeddings and searched by meaning, so the assistant can answer from what the person actually wrote.

**Portfolio Assistant Chatbot (PJ)** — that's this very chatbot. A three-layer routing system: an instant client-side FAQ layer for predictable questions, Claude Haiku for reasoning on anything else, and a tool-execution layer split between server-side lookups (like this knowledge base) and client-side browser actions (scrolling the page, downloading the resume). Built to demonstrate real agent/LLM integration rather than a simple wrapped chat API.

**Ransomware Detection System** (October 2024, Python / Machine Learning) — an end-to-end ML pipeline classifying malicious vs. benign system activity from behavioral and system-level features. Performed exploratory data analysis, feature engineering, and statistical analysis to improve class separability, then evaluated multiple classification models to select the best-performing one for deployment — achieving 90% detection accuracy and reducing false positives by 20%. Behavioral classification (not signature-matching) means it can catch novel ransomware variants that traditional antivirus tools miss.

**This portfolio website** — a static React + Vite + Tailwind CSS site, deployed on S3 behind CloudFront, with a serverless contact form (Web3Forms, with a honeypot spam filter) and a CloudWatch dashboard combining CloudFront's built-in infra metrics with a custom Lambda-published metric for contact-form success/failure. It's a real, deployed piece of her engineering work, not just a container for her resume.

## Skills (full list, by category)
**Backend & Cloud:** Java, Python, C++, Node.js, AWS (EC2, S3, Lambda, DynamoDB, CloudFront, IAM, SAM, CDK, CloudWatch, SQS, SNS, ECS), Serverless Framework, CloudFormation, System Design, RESTful API Design, SQL (MySQL), PostgreSQL, Flask, Django, FastAPI, Spring Boot, PyJWT, Docker.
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
Email: kmpragya052000@gmail.com. LinkedIn: linkedin.com/in/pragya58. GitHub: github.com/pragya0905. Based in India. Open to full-stack and cloud engineering opportunities.
`;
