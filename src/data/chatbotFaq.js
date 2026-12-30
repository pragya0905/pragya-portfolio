// The free layer in front of PJ: a few keyword rules that answer the most
// predictable questions in the browser. Anything they don't match goes to
// Claude (src/hooks/useChat.js). The explainer site runs this same file.

export const GREETING_TEXT = "Hi, I’m PJ, Pragya’s AI assistant. What would you like to know?";

const Q = {
  stack: "What’s her tech stack?",
  dataSplit: "How does LifeOS keep each user’s data separate?",
  leftAmazon: "Why did she leave Amazon?",
  match: "What does the 95% mean?",
  amazon: "What did she build at Amazon?",
  whyNow: "Why does she want a job now?",
  madeUp: "How does JobPilot catch what the AI makes up?",
  cost: "What does a PJ answer cost?",
  whoRuns: "Who runs the shop once she joins a team?",
  start: "When can she start, and where?",
  closedTab: "What if a buyer closes the tab after paying?",
  experience: "How much experience does she have?",
  aws: "What has she used on AWS?",
  study: "What did she study?",
  lifeos: "What is LifeOS?",
  jobpilot: "What is JobPilot?",
  aurique: "What is Aurique Life?",
  pj: "What is PJ?",
  howPj: "How did she build PJ?",
};

const EXPLORING = "It looks like you’re exploring Pragya’s projects. Would you like help?";
const ON_PROJECTS = [Q.dataSplit, Q.madeUp, Q.closedTab];

// What PJ says first, and which questions it suggests, depending on the part of
// the page someone is reading (whereAmI in src/lib/pj.js).
export const TOPICS = {
  hero: { title: GREETING_TEXT, questions: [Q.amazon, Q.experience, Q.madeUp] },
  amazon: {
    title: "It looks like you’re reading about Pragya’s work at Amazon. Want to ask me about it?",
    questions: [Q.match, Q.amazon, Q.experience],
  },
  jobs: {
    title: "It looks like you’re reading about Pragya’s work. Want to ask me about it?",
    questions: [Q.experience, Q.leftAmazon, Q.start],
  },
  projects: { title: EXPLORING, questions: ON_PROJECTS },
  "p-lifeos": { title: EXPLORING, questions: ON_PROJECTS },
  "p-jobpilot": { title: EXPLORING, questions: [Q.madeUp, Q.dataSplit, Q.closedTab] },
  "p-aurique": { title: EXPLORING, questions: [Q.closedTab, Q.whoRuns, Q.dataSplit] },
  "p-pj": {
    title: "It looks like you’re reading about me. Would you like to try me?",
    questions: [Q.cost, Q.amazon, Q.start],
  },
  end: {
    title: "Ready to write to Pragya? Is there anything you’d like to know first?",
    questions: [Q.start, Q.whyNow, Q.whoRuns],
  },
};

const simplify = (text) =>
  text.toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9$%]+/g, " ").trim();

// The next questions to offer: this topic's first, then the rest, leaving out
// the ones already asked.
export function suggestQuestions(topic, alreadyAsked) {
  const asked = new Set(alreadyAsked.map(simplify));
  const first = TOPICS[topic].questions;
  const all = [...first, ...Object.values(Q).filter((question) => !first.includes(question))];
  const left = all.filter((question) => !asked.has(simplify(question)));
  return left.length ? left : all;
}

// A visitor who wants a person, not a bot. Only counted, not treated differently.
export const ESCALATION_PATTERN =
  /\b(talk to (a )?(human|person|someone)|real person|speak (to|with) (pragya|someone)|contact (her|you) directly|human support|actual person)\b/i;

// A question that names a project or a company is about that, so it goes to Claude.
const NAMES_ONE_THING = /\b(lifeos|jobpilot|pj|chatbot|aurique|amazon)\b/i;
const WANTS_RESUME = [
  /^(the )?(resume|résumé|cv)$/i,
  /\b(her|your|pragya[’']?s?|a|the|see|get|send|download)\s+(copy of )?(her |your |the )?(resume|résumé|cv)\b/i,
];

export function matchFaq(text) {
  const question = text.replace(/[?.!]+/g, "").trim();
  if (/^(hi|hello|hey)( pj| there)?$/.test(simplify(text))) {
    return { text: "Hi! Ask me anything about Pragya’s work, or pick a question below." };
  }
  if (NAMES_ONE_THING.test(question)) return null;
  if (/\b(tech ?stack|technologies)\b/i.test(question)) {
    return {
      text: "At Amazon she used Java, Spring Boot, Python, React and TypeScript, with Lambda, SQS, SNS, ECS and DynamoDB on AWS. In her own projects she also uses Node.js, Flask, Cognito, the Claude API, document search (RAG) and local AI models.",
    };
  }
  // `resume` asks the page to show the resume link with the answer.
  if (WANTS_RESUME.some((pattern) => pattern.test(question))) {
    return { text: "You can open her resume below.", resume: true };
  }
  return null;
}
