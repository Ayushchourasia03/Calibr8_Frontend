/** Explaining the approach in words, as many companies now ask for during the online test itself. */
export const APPROACH_MIN = 80; // the server asks for the same (backend codeReviewService.js)
export const APPROACH_MAX = 4000;
/** The explanation is kept like a draft of the problem, under this name instead of a language. */
export const APPROACH_DRAFT = '__approach';

/** Spots what has been mentioned so far, to remind you of the rest. How good it is, the AI review says. */
export const APPROACH_PARTS = [
  { id: 'idea', label: 'Key idea', ask: 'What is the main idea, and why does it work?', found: (t) => t.split(/\s+/).filter(Boolean).length >= 10 },
  { id: 'steps', label: 'Steps', ask: 'What does the code do, in order?', found: (t) => /\b(first|then|next|after|finally|once|each|every|loop\w*|iterat\w*|step|repeat\w*|until|while)\b/i.test(t) },
  { id: 'edgeCases', label: 'Edge cases', ask: 'Which inputs could break it?', found: (t) => /\b(edge|corner|empty|zero|negative|duplicate\w*|single|only one|overflow|null|none|no answer|not found|out of (range|bounds))\b/i.test(t) },
  { id: 'complexity', label: 'Complexity', ask: 'How much time and memory does it take?', found: (t) => /\bO\s*\(|\b(linear|quadratic|logarithmic|log n|constant (time|space|memory)|time complexity|space complexity)\b/i.test(t) },
];

export const approachLength = (text) => text.replace(/\s+/g, ' ').trim().length;
export const approachReady = (text) => approachLength(text) >= APPROACH_MIN;
