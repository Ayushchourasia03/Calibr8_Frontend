/**
 * Sample data for the mock API. All people, colleges, problems and numbers are invented.
 * Shapes follow the API contract the backend will expose (see docs/api-contract.md).
 */

import { dryRunCode } from '@/preview/data';

export const me = {
  id: 'u_1',
  name: 'Demo Learner',
  firstName: 'Demo',
  initials: 'DL',
  handle: 'demo',
  email: 'demo@example.com',
  college: { name: 'Sample Institute of Technology', verified: true, email: 'demo@sit.edu.in' },
  branch: 'CSE',
  batch: '2027',
  onboarded: true,
  calibrating: false,
  calibrationDay: 14,
  score: 1248,
  scoreWeek: 86,
  rating: 1184,
  ratingMonth: 124,
  coins: 340,
  streak: 12,
  longestStreak: 21,
  freezes: 2,
  ideasLearned: 37,
  verifiedSolves: 18,
  solved: 148,
  strictShare: 0.41,
  successRate: 0.71,
  freeDryRuns: 0,
  demotionShieldDays: 5,
  publicProfile: true,
  showOnBoards: true,
  accommodation: false,
  strictConsentAt: '2027-01-02',
  preferredLanguage: 'Python3',
};

export const topics = [
  { slug: 'arrays', name: 'Arrays', icon: 'Grid3x3', area: 'coding', level: 'medium', health: 'good', rating: 1310, solved: 34, sample: 6 },
  { slug: 'strings', name: 'Strings', icon: 'Type', area: 'coding', level: 'easy', health: 'good', rating: 1240, solved: 21, sample: 6 },
  { slug: 'hashing', name: 'Hashing', icon: 'Hash', area: 'coding', level: 'medium', health: 'better', rating: 1165, solved: 12, sample: 4 },
  { slug: 'sliding-window', name: 'Sliding window', icon: 'Layers', area: 'coding', level: 'medium', health: 'better', rating: 1190, solved: 9, sample: 6 },
  { slug: 'recursion', name: 'Recursion', icon: 'RefreshCw', area: 'coding', level: 'easy', health: 'weak', rating: 930, solved: 6, sample: 2 },
  { slug: 'dynamic-programming', name: 'Dynamic programming', icon: 'Table2', area: 'coding', level: 'easy', health: 'weak', rating: 880, solved: 4, sample: 2 },
  { slug: 'trees', name: 'Trees', icon: 'Network', area: 'coding', level: 'easy', health: 'better', rating: 1050, solved: 7, sample: 4 },
  { slug: 'graphs', name: 'Graphs', icon: 'Share2', area: 'coding', level: 'easy', health: 'none', rating: 800, solved: 0, sample: 0 },
  { slug: 'sql', name: 'SQL', icon: 'Database', area: 'databases', level: 'medium', health: 'good', rating: 1260, solved: 15, sample: 6 },
  { slug: 'aptitude', name: 'Aptitude', icon: 'Puzzle', area: 'aptitude', level: 'medium', health: 'better', rating: 1120, solved: 40, sample: 4 },
  { slug: 'oops', name: 'OOPs', icon: 'Box', area: 'cs', level: 'easy', health: 'none', rating: 800, solved: 0, sample: 0 },
  { slug: 'verbal', name: 'Verbal', icon: 'BookOpen', area: 'aptitude', level: 'easy', health: 'none', rating: 800, solved: 0, sample: 0 },
];

const P = (id, title, topic, difficulty, acceptance, status, extra = {}) => ({
  id, title, topic, difficulty, acceptance, status, points: { easy: 10, medium: 25, hard: 50 }[difficulty], ...extra,
});

export const problems = [
  P('longest-calm-window', 'Longest Calm Window', 'Sliding window', 'medium', 0.48, 'solved', { verified: true }),
  P('twin-ledger-sum', 'Twin Ledger Sum', 'Hashing', 'easy', 0.71, 'tried'),
  P('bracket-relay', 'Bracket Relay', 'Stacks', 'easy', 0.64, 'solved', { verified: true }),
  P('staircase-ways', 'Staircase Ways', 'Dynamic programming', 'easy', 0.69, 'solved'),
  P('rotating-lantern-array', 'Rotating Lantern Array', 'Arrays', 'medium', 0.42, 'todo'),
  P('mirror-words', 'Mirror Words', 'Strings', 'easy', 0.77, 'tried'),
  P('island-counter', 'Island Counter', 'Graphs', 'medium', 0.51, 'todo'),
  P('quiet-hours-merge', 'Quiet Hours Merge', 'Arrays', 'medium', 0.46, 'todo'),
  P('coin-path-grid', 'Coin Path Grid', 'Dynamic programming', 'medium', 0.38, 'todo'),
  P('anagram-buckets', 'Anagram Buckets', 'Hashing', 'medium', 0.55, 'solved', { verified: true }),
  P('tree-height-echo', 'Tree Height Echo', 'Trees', 'easy', 0.73, 'solved'),
  P('fewest-bridges', 'Fewest Bridges', 'Graphs', 'hard', 0.22, 'todo'),
  P('peak-finder', 'Peak Finder', 'Binary search', 'medium', 0.49, 'todo'),
  P('train-platform-count', 'Train Platform Count', 'Greedy', 'medium', 0.44, 'todo'),
  P('bit-twin-count', 'Bit Twin Count', 'Bit manipulation', 'easy', 0.66, 'todo'),
  P('median-stream', 'Median Stream', 'Heaps', 'hard', 0.27, 'todo'),
  P('word-ladder-lite', 'Word Ladder Lite', 'Graphs', 'hard', 0.24, 'todo'),
  P('subset-sum-garden', 'Subset Sum Garden', 'Backtracking', 'medium', 0.39, 'tried'),
  P('kth-quiet-reading', 'Kth Quiet Reading', 'Heaps', 'medium', 0.52, 'todo'),
  P('valid-path-string', 'Valid Path String', 'Strings', 'medium', 0.41, 'todo'),
  P('second-highest-salary', 'Second Highest Salary', 'SQL', 'easy', 0.62, 'solved', { kind: 'sql', verified: true }),
  P('duplicate-emails', 'Duplicate Emails', 'SQL', 'easy', 0.74, 'solved', { kind: 'sql' }),
  P('running-totals', 'Running Totals', 'SQL', 'medium', 0.45, 'todo', { kind: 'sql' }),
  P('max-profit-window', 'Max Profit Window', 'Sliding window', 'medium', 0.5, 'todo'),
  P('edit-distance-lite', 'Edit Distance Lite', 'Dynamic programming', 'hard', 0.29, 'todo'),
  P('calm-window-ii', 'Calm Window II', 'Sliding window', 'hard', 0.31, 'todo'),
];

/** Companies shown on the sample questions. Which one "asks" what is made up. */
export const askingCompanies = [['google', 'Google'], ['amazon', 'Amazon'], ['tcs', 'TCS'], ['bloomberg', 'Bloomberg'], ['infosys', 'Infosys'], ['microsoft', 'Microsoft'], ['zoho', 'Zoho'], ['walmart-labs', 'Walmart Labs'], ['accenture', 'Accenture'], ['tiktok', 'TikTok'], ['goldman-sachs', 'Goldman Sachs']];

export const PROBLEM_TOTAL = 5000;

export const problemDetail = {
  id: 'longest-calm-window',
  title: 'Longest Calm Window',
  topic: { slug: 'sliding-window', name: 'Sliding window' },
  difficulty: 'medium',
  basePoints: 25,
  acceptance: 0.48,
  version: 3,
  concept: { position: 4, of: 5, name: 'Window with a monotonic deque' },
  statement: [
    { type: 'p', text: 'You are given an array of sensor `readings` and a limit `k`. A stretch of consecutive readings is **calm** if the difference between its largest and smallest reading is at most `k`.' },
    { type: 'p', text: 'Return the length of the longest calm stretch.' },
    { type: 'h', text: 'Example' },
    { type: 'pre', text: 'Input:  readings = [4, 8, 5, 1, 7], k = 4\nOutput: 3\nWhy:    [4, 8, 5] has max 8 and min 4, a difference of 4.\n        No longer stretch qualifies.' },
    { type: 'h', text: 'Constraints' },
    { type: 'ul', items: ['`1 ≤ readings.length ≤ 10^6`', '`0 ≤ readings[i], k ≤ 10^9`'] },
  ],
  sample: { input: '[4, 8, 5, 1, 7]\n4', output: '3' },
  hints: [
    { level: 1, name: 'Nudge', text: 'As the window grows, what two facts about it do you need at every step?' },
    { level: 2, name: 'Idea', text: 'You need the largest and smallest values inside a moving window, fast.' },
    { level: 3, name: 'Approach', text: 'Keep two lists of candidate positions, one whose values only decrease and one whose values only increase, and drop positions that fall outside the window.' },
  ],
  explanation: [
    { tier: 1, title: 'Brute force', complexity: 'O(n²)', text: 'For every start, extend the stretch while the difference stays within k. Simple, but every step recomputes from scratch.' },
    { tier: 2, title: 'Better', complexity: 'O(n log n)', text: 'Moving the right end only needs an update, not a recompute. A sorted multiset reads the extremes at logarithmic cost while two pointers move.' },
    { tier: 3, title: 'Optimal', complexity: 'O(n)', text: 'Old candidates that can never be a maximum or minimum again can be discarded. Two monotonic deques give a single linear pass.' },
  ],
  mistakes: ['Forgetting to remove positions that left the window.', 'Using < instead of <= when popping, which keeps duplicates.'],
  attempts: [
    { id: 'a3', tier: 3, verdict: 'Accepted', mode: 'strict', language: 'Python3', when: 'Today', points: 37.5 },
    { id: 'a2', tier: 2, verdict: 'Partial', mode: 'relaxed', language: 'Python3', when: '3 days ago', points: 16 },
    { id: 'a1', tier: 1, verdict: 'Partial', mode: 'relaxed', language: 'Python3', when: '5 days ago', points: 7.5, code: 'def longest_calm(a, k):\n    best = 0\n    for i in range(len(a)):\n        for j in range(i, len(a)):\n            if max(a[i:j + 1]) - min(a[i:j + 1]) <= k:\n                best = max(best, j - i + 1)\n    return best\n' },
  ],
  bestScore: 16,
  similar: ['max-profit-window', 'calm-window-ii', 'quiet-hours-merge'],
  videoTopic: 'monotonic-deque',
  starterCode: {
    Python3: dryRunCode,
  },
};

export const daily = {
  points: 25,
  problemId: 'longest-calm-window',
  title: 'Longest Calm Window',
  topic: 'Sliding window',
  difficulty: 'medium',
  done: true,
  result: { tier: 3, mode: 'strict', points: 37.5, coins: 15, verified: true },
  chain: [
    { name: 'Fixed window', state: 'done' },
    { name: 'Variable window', state: 'done' },
    { name: 'Window + hash map', state: 'done' },
    { name: 'Monotonic deque', state: 'current' },
    { name: 'Window on strings', state: 'next' },
  ],
  stretch: [
    { n: 1, problemId: 'calm-window-ii', title: 'Calm Window II', topic: 'Sliding window', difficulty: 'hard', unlocked: true },
    { n: 2, unlocked: false },
    { n: 3, unlocked: false },
  ],
  week: [
    { day: 'Mon', state: 'done' }, { day: 'Tue', state: 'done' }, { day: 'Wed', state: 'freeze' },
    { day: 'Thu', state: 'done' }, { day: 'Fri', state: 'done' }, { day: 'Sat', state: 'done' }, { day: 'Sun', state: 'done', today: true },
  ],
  nextVideo: { topic: 'monotonic-deque', title: 'Monotonic deque', minutes: 7 },
};

export const revision = {
  queue: [
    { problemId: 'bracket-relay', title: 'Bracket Relay', topic: 'Stacks', last: 'Tier 1', due: 'today', interval: 3 },
    { problemId: 'twin-ledger-sum', title: 'Twin Ledger Sum', topic: 'Hashing', last: 'Time limit', due: 'today', interval: 7 },
    { problemId: 'staircase-ways', title: 'Staircase Ways', topic: 'DP', last: 'Tier 2', due: 'in 2 days', interval: 21 },
    { problemId: 'mirror-words', title: 'Mirror Words', topic: 'Strings', last: 'Wrong answer', due: 'in 4 days', interval: 3 },
    { problemId: 'island-counter', title: 'Island Counter', topic: 'Graphs', last: 'Runtime error', due: 'in 6 days', interval: 7 },
  ],
  mistakes: [
    { text: 'Off-by-one when shrinking the window', problemId: 'longest-calm-window', problem: 'Longest Calm Window', kind: 'Wrong answer', when: '2 days ago' },
    { text: 'Forgot to clear stale indices from the deque', problemId: 'calm-window-ii', problem: 'Calm Window II', kind: 'Wrong answer', when: '4 days ago' },
    { text: 'Recomputed sums inside the loop (O(n²))', problemId: 'twin-ledger-sum', problem: 'Twin Ledger Sum', kind: 'Time limit', when: '1 week ago' },
    { text: 'Missing base case for n = 0', problemId: 'staircase-ways', problem: 'Staircase Ways', kind: 'Runtime error', when: '1 week ago' },
  ],
  notes: [
    { problemId: 'longest-calm-window', title: 'Longest Calm Window', topic: 'Sliding window', text: 'Two deques: one decreasing for max, one increasing for min. Pop from the front when the index leaves the window.' },
    { problemId: 'twin-ledger-sum', title: 'Twin Ledger Sum', topic: 'Hashing', text: 'Store complement → index in a map. One pass.' },
    { problemId: 'staircase-ways', title: 'Staircase Ways', topic: 'DP', text: 'ways(n) = ways(n−1) + ways(n−2). Only keep two variables.' },
  ],
  failures: [
    { kind: 'Time limit exceeded', count: 6 }, { kind: 'Wrong answer', count: 5 }, { kind: 'Runtime error', count: 2 }, { kind: 'Compile error', count: 1 },
  ],
};

export const people = [
  ['Ishaan Verma', 'IV', 1764, 4980, 64, 0.78], ['Meera Nair', 'MN', 1712, 4410, 41, 0.82], ['Kabir Singh', 'KS', 1655, 5230, 88, 0.55],
  ['Riya Menon', 'RM', 1590, 3960, 30, 0.71], ['Arjun Das', 'AD', 1544, 3720, 26, 0.64], ['Sana Qureshi', 'SQ', 1488, 3980, 52, 0.49],
  ['Dev Patel', 'DP', 1430, 2870, 19, 0.6], ['Nikhil Rao', 'NR', 1362, 2440, 14, 0.38], ['Tara Iyer', 'TI', 1311, 2210, 22, 0.57],
];
export const neighbours = [['Omar Shaikh', 'OS', 1150, 1320, 9, 0.3], ['Priya Gupta', 'PG', 1122, 1090, 7, 0.45]];
export const myRanks = { global: 21480, india: 9312, state: 1408, college: 216, branch: 58, batch: 31, friends: 4 };

export const ratingHistory = [1200, 1150, 1090, 1060, 1085, 1102, 1096, 1120, 1131, 1128, 1150, 1163, 1158, 1176, 1184];

export const badges = [
  ['Flame', '10-day streak', true, 'Daily question 10 days in a row'], ['Award', 'First Tier 3', true, 'Clear all three tiers once'], ['ShieldCheck', '10 verified', true, '10 solves in strict mode'],
  ['Layers', 'Sliding window 30', false, 'Solve 30 sliding window problems · 9/30'], ['Globe', 'Explorer', false, 'Finish every topic’s sample set · 4/9'], ['Trophy', 'College top 100', false, 'Reach the top 100 in your college'],
];

export const store = {
  themes: [
    // same slugs and prices as the backend theme catalogue
    { id: 'default', name: 'Monochrome', owned: true, coins: 0 },
    { id: 'pearl', name: 'Pearl', coins: 350 },
    { id: 'frost', name: 'Frost', coins: 400 },
    { id: 'editorial', name: 'Editorial', coins: 400 },
    { id: 'orbit', name: 'Orbit', coins: 450 },
    { id: 'anime', name: 'Sakura Manga', coins: 700 },
    { id: 'comic', name: 'Hero Comic', coins: 700 },
    { id: 'storybook', name: 'Storybook Kingdom', coins: 700 },
    { id: 'arcade', name: 'Arcade', coins: 800 },
    { id: 'racer', name: 'Racer', coins: 800 },
    { id: 'golden', name: 'Golden Hour', coins: 700 },
  ],
  editorLooks: [
    { id: 'midnight', name: 'Midnight', coins: 300, colors: ['#030712', '#dbe5f7', '#c792ea', '#f78c6c'] },
    { id: 'paper', name: 'Paper', coins: 300, colors: ['#fbfaf6', '#2b2b2b', '#7c3aed', '#c2410c'] },
    { id: 'terminal', name: 'Terminal', coins: 400, colors: ['#000000', '#33ff66', '#7cff9b', '#ffd400'] },
    { id: 'sunset', name: 'Sunset', coins: 400, colors: ['#1b0f24', '#ffe3d1', '#ff7ab6', '#ffd166'] },
  ],
  avatars: [
    { id: 'comet', name: 'Comet', coins: 150, grad: 'linear-gradient(135deg,#2f8bff,#8b7bff)', glyph: 'C' },
    { id: 'leaf', name: 'Leaf', coins: 150, grad: 'linear-gradient(135deg,#16a34a,#4ade80)', glyph: 'L' },
    { id: 'bolt', name: 'Bolt', coins: 200, grad: 'linear-gradient(135deg,#f59e0b,#ef4444)', glyph: 'B' },
    { id: 'orbit', name: 'Orbit', coins: 200, grad: 'linear-gradient(135deg,#ec4899,#8b5cf6)', glyph: 'O' },
  ],
  dryRuns: [
    { id: 'dry-sample', name: 'Visualizer · sample input', coins: 20, note: 'Trace your code on the sample input.' },
    { id: 'dry-failing', name: 'Visualizer · failing test', coins: 40, note: 'Reveals more, so it costs more.' },
    { id: 'dry-pack-5', name: 'Pack of 5 sample visualizer runs', coins: 90, note: 'Save 10 coins.' },
  ],
  coinPacks: [
    { id: 'pack-500', coins: 500, label: 'Starter', inr: 49 },
    { id: 'pack-1200', coins: 1200, label: '+10% bonus', inr: 99, best: true },
    { id: 'pack-3000', coins: 3000, label: '+20% bonus', inr: 229 },
  ],
  ledger: [
    ['Today', 'Daily question, strict', 15, 340], ['Today', 'Visualizer, sample', -20, 325], ['Yesterday', 'Stretch question', 8, 345],
    ['27 Nov', 'Streak milestone: 10 days', 50, 337], ['26 Nov', 'Avatar: Comet', -150, 287], ['25 Nov', 'Rank-up: 3 free visualizer runs', 0, 437],
  ],
  purchases: [
    { id: 'pay_1', item: '500 coins', when: '12 Nov', method: 'UPI', status: 'paid' },
    { id: 'pay_0', item: 'Pixel world theme', when: '2 Oct', method: 'Card', status: 'refunded' },
  ],
};
