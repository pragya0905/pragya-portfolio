// PJ (lambda/chatbot/knowledge.js) keeps its own copy of the facts on this site,
// so a change to the words in src/components usually needs the same change there.
export const SOCIAL_LINKS = {
  email: "kmpragya052000@gmail.com",
  resumeUrl: "/resume/Pragya_Kumari_Software_Engineer_Resume.pdf",
};

// Local previews go through Vite's proxy (vite.config.js), because PJ's server
// only accepts browsers on the real sites.
export const CHATBOT_API_URL =
  import.meta.env.VITE_CHAT_API ?? "https://sqhjzyzhw2.execute-api.ap-southeast-2.amazonaws.com/chat";

export const CERTIFICATIONS = [
  {
    name: "AWS Generative AI and AI Agents with Amazon Bedrock",
    issuer: "Amazon Web Services",
    url: "https://www.coursera.org/account/accomplishments/professional-cert/9KILEM7ZH3AS",
  },
  {
    name: "IBM RAG and Agentic AI",
    issuer: "IBM",
    url: "https://www.coursera.org/account/accomplishments/professional-cert/MQKMLPW968QK",
  },
  {
    name: "Building AI Agents and Agentic Workflows",
    issuer: "IBM",
    url: "https://www.coursera.org/account/accomplishments/specialization/KJ61RY0QQHIV",
  },
  {
    name: "RAG for Generative AI Applications",
    issuer: "IBM",
    url: "https://www.coursera.org/account/accomplishments/specialization/NO81RT3CU93Z",
  },
  {
    name: "Generative AI for Software Developers",
    issuer: "IBM",
    url: "https://www.coursera.org/account/accomplishments/specialization/4TT5DVFFXDAF",
  },
  {
    name: "AWS Cloud Technical Essentials",
    issuer: "Amazon Web Services",
    url: "https://www.coursera.org/account/accomplishments/verify/K5FUQCCYSKHE",
  },
  {
    name: "AWS Cloud Practitioner Essentials",
    issuer: "Amazon Web Services",
    url: "https://www.coursera.org/account/accomplishments/verify/MGTK9ZXYAJQB",
  },
  {
    name: "Google Agile Essentials",
    issuer: "Google",
    url: "https://www.coursera.org/account/accomplishments/specialization/MQJGHHA81H9Y",
  },
  {
    name: "Google Data Analytics",
    issuer: "Google",
    url: "https://www.coursera.org/account/accomplishments/professional-cert/LRZBKWUHNXF6",
  },
  {
    name: "Python for Everybody",
    issuer: "University of Michigan",
    url: "https://www.coursera.org/account/accomplishments/specialization/DDT3WJP0OU8H",
  },
  {
    name: "High Performance Collaboration: Leadership, Teamwork, and Negotiation",
    issuer: "Northwestern University",
    url: "https://www.coursera.org/account/accomplishments/verify/U64RDJT3ZB8P",
  },
  {
    name: "Leading Teams: Developing as a Leader",
    issuer: "University of Illinois Urbana-Champaign",
    url: "https://www.coursera.org/account/accomplishments/verify/MT4PVREAWXAJ",
  },
];
