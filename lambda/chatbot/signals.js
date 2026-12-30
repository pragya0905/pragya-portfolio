// Best-effort sign that PJ admitted a gap instead of answering. Checked
// against the real replies in CloudWatch, not guessed: since the skills rule
// was added, PJ mostly says "I don't have a documented example of...". A
// reply is free text, so treat this as a rough measure, not a classifier.
// Shared with src/hooks/useChat.js so the logs and GA4 count the same thing.
const DIDNT_KNOW_PATTERN =
  /\b(i (don['’]t|do not) have (a |an |any |it |that |this |those |these )?(specific |more )?(documented|example|information|details?)|i (don['’]t|do not) have (that|this|it|anything|any)\b[^.]{0,60}\bin my notes|isn['’]t (listed|documented)|not (something i have|documented|listed)|i['’]m not (sure|certain)|i don['’]t know)\b/i;

export const saysItDoesntKnow = (text) => DIDNT_KNOW_PATTERN.test(text);
