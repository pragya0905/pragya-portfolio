import { CASE_STUDIES } from "./context.js";
import { searchDocuments } from "./search.js";

// section enum mirrors src/data/content.js's NAV_LINKS anchors exactly —
// keep the two in sync if the site's nav ever changes.
export const TOOLS = [
  {
    name: "get_project_case_study",
    description:
      "Fetch a deeper, more detailed write-up on a specific topic about Pragya's background than the base summary contains. Use this whenever a visitor asks something that needs real depth — e.g. why she left a role, how a specific piece of infra works, or a fuller story behind a project — rather than guessing from the summary alone.",
    input_schema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          enum: Object.keys(CASE_STUDIES),
          description:
            "Which case study to fetch. amazon-to-aurique: her move from Amazon to Aurique Life and why. cloudwatch-dashboard: how the earlier version of this site's observability/CloudWatch setup works. contact-form-architecture: how the contact form on the earlier version of this site worked (it has since been removed). ransomware-detection-system: an earlier machine learning project. this-chatbot: how this chat widget itself is architected.",
        },
      },
      required: ["topic"],
    },
  },
  {
    name: "scroll_to_section",
    description:
      "Scroll the visitor's browser to a specific section of the portfolio site. Use this when a visitor asks to see something (projects, experience, skills, certifications) or when showing them is more useful than describing it in text.",
    input_schema: {
      type: "object",
      properties: {
        section: {
          type: "string",
          enum: ["experience", "projects", "skills", "certifications", "contact"],
          description: "The section id to scroll to, matching the site's nav anchors.",
        },
      },
      required: ["section"],
    },
  },
  {
    name: "download_resume",
    description:
      "Trigger a download of Pragya's resume PDF in the visitor's browser. Use this whenever a visitor asks for her resume, CV, or asks how to get one.",
    input_schema: { type: "object", properties: {} },
  },
];

export const SEARCH_TOOL = {
  name: "search_project_docs",
  description:
    "Search Pragya's own technical documents about four of her projects: LifeOS, JobPilot, this portfolio website, and this chatbot (PJ). They cover how each one works, why it was built that way, problems that came up and how they were fixed, and known limitations. Returns up to 5 short excerpts. Nothing about Amazon, Aurique Life, her internships or her skills is in there.",
  input_schema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description:
          "What to look for, as one specific phrase or question that names the project, e.g. \"LifeOS login and token verification\".",
      },
    },
    required: ["query"],
  },
};

// Tools in this set are executed by the browser, not this Lambda — the
// handler returns them to the frontend instead of resolving them itself.
export const CLIENT_TOOL_NAMES = new Set(["scroll_to_section", "download_resume"]);

// `found` collects which passages were used, for the logs.
export async function runServerTool(name, input, found = []) {
  if (name === SEARCH_TOOL.name) {
    try {
      const passages = await searchDocuments(input?.query);
      found.push(...passages.map(({ key, distance }) => ({ key, distance: Number(distance.toFixed(3)) })));
      if (!passages.length) return "Nothing in the documents is close to that. Say you don't have that detail.";
      return passages.map((p) => `<excerpt document="${p.title}" section="${p.section}">\n${p.text}\n</excerpt>`).join("\n\n");
    } catch (error) {
      // A visitor should still get an answer when the search is down.
      console.error("search failed", error);
      return "The search isn't working right now. Answer from what you already know, and say if that isn't enough.";
    }
  }
  if (name === "get_project_case_study") {
    const study = CASE_STUDIES[input?.topic];
    return study || `No case study found for "${input?.topic}".`;
  }
  throw new Error(`Unknown server tool: ${name}`);
}
