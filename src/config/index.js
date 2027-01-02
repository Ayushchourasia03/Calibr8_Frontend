/**
 * Product rules and catalog constants.
 * Every number here is an INITIAL value from the Product Specification and is
 * meant to be tuned from real data. Keep tunable values in this file only.
 */

export const SITE = {
  name: 'Calibr8',
  tagline: 'Get better quietly.',
  description: 'The right question, in the right amount, every day.',
};

export const ROUTES = {
  landing: '/',
  auth: '/auth',
  onboarding: '/onboarding',
  today: '/today',
  reveal: '/reveal',
  revise: '/revise',
  problems: '/problems',
  problem: (id) => `/problems/${id}`,
  solve: (id) => `/solve/${id}`,
  solveStrict: (id) => `/solve/${id}/strict`,
  result: (id) => `/problems/${id}/result`,
  dryRun: (id) => `/solve/${id}/dry-run`,
  sql: (id) => `/sql/${id}`,
  practice: '/practice',
  library: '/library',
  topic: (slug) => `/library/${slug}`,
  algorithms: '/algorithms',
  algorithm: (slug) => `/algorithms/${slug}`,
  video: (topic) => `/videos/${topic}`,
  tracks: '/tracks',
  track: (id) => `/tracks/${id}`,
  assessment: (id) => `/tracks/${id}/assessment`,
  rankings: '/rankings',
  profile: '/profile',
  publicProfile: (handle) => `/u/${handle}`,
  store: '/store',
  checkout: '/store/checkout',
  settings: '/settings',
  privacy: '/privacy',
  terms: '/terms',
};

export const LEVELS = ['easy', 'medium', 'hard'];
export const LEVEL_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
/** Provisional rating from the chosen difficulty bar (Spec 9.1) */
export const START_RATING = { easy: 800, medium: 1200, hard: 1600 };

export const HEALTH = ['good', 'better', 'weak', 'none'];
export const HEALTH_LABEL = { good: 'Good', better: 'Getting better', weak: 'Weak', none: 'Not started' };

/** Tier bands on the overall rating (Spec 9.2). min is inclusive. */
/** Seven tiers, 200 rating wide, each split into three steps (Seed 1 → Seed 3 → Sprout 1 …). */
export const TIERS = [
  { name: 'Seed', min: -Infinity, label: 'below 900' },
  { name: 'Sprout', min: 900, label: '900 – 1,099' },
  { name: 'Spark', min: 1100, label: '1,100 – 1,299' },
  { name: 'Flame', min: 1300, label: '1,300 – 1,499' },
  { name: 'Nova', min: 1500, label: '1,500 – 1,699' },
  { name: 'Pulsar', min: 1700, label: '1,700 – 1,899' },
  { name: 'Zenith', min: 1900, label: '1,900 and above' },
];
export const TIER_BAND = 200;
export const TIER_STEPS = 3;

export const SCORING = {
  basePoints: { easy: 10, medium: 25, hard: 50 },
  tierShare: { 0: 0, 1: 0.3, 2: 0.65, 3: 1 },
  modeMultiplier: { relaxed: 1, strict: 1.5 },
  hintCost: [0.05, 0.1, 0.2], // nudge, idea, approach — share of problem score
  ratingResult: { 0: 0, 1: 0.4, 2: 0.7, 3: 1 }, // solve result mapped to 0..1 for the rating update
  rankUpFreeDryRuns: 3,
};

export const DAILY = {
  targetSuccess: 0.7,
  firstQuestionSuccess: [0.55, 0.65],
  revisionDays: [3, 7, 21],
  calibrationDays: [10, 15],
};

export const STRICT = {
  awaySeconds: 15,
  longAwaysToLock: 2,
  heartbeatMs: 5000,
  draftSaveMs: 10000,
  largeInsertionChars: 30,
  unlockCoins: 250,
  consentFrom: '2027-01-02', // agreed before this day: asked again, because code and explanations now go to an AI service
  graceFirstReturn: true, // Spec open decision 4: one grace event per session if back quickly
  // TESTING ONLY: VITE_STRICT_ALLOW_PASTE=true lets any text be pasted (and the
  // right-click menu open) in strict mode. Pastes are still counted. Never set it in production.
  allowOutsidePaste: import.meta.env.VITE_STRICT_ALLOW_PASTE === 'true',
};

export const VIDEO = {
  speeds: [1, 1.25, 1.5],
  watchedCoverage: 0.9,
  progressReportMs: 5000,
};

export const TRACKS = { openAt: 0.7 };


/** Languages the judge runs (backend GET /api/execution/languages). */
export const LANGUAGES = ['C++', 'Java', 'Python3', 'JavaScript', 'C'];
/** Monaco language id for each judge language */
export const MONACO_LANG = {
  'C++': 'cpp', Java: 'java', Python3: 'python', Python: 'python', JavaScript: 'javascript',
  TypeScript: 'typescript', 'C#': 'csharp', C: 'c', Go: 'go', Kotlin: 'kotlin', Swift: 'swift',
  Rust: 'rust', Ruby: 'ruby', PHP: 'php', Dart: 'dart', Scala: 'scala', Elixir: 'elixir',
  Erlang: 'erlang', Racket: 'scheme',
};

export const RANKING_SCOPES = ['global', 'india', 'state', 'college', 'batch'];
export const RANKING_SCOPE_LABEL = {
  global: 'Global', india: 'India', state: 'State', college: 'College', branch: 'Branch', batch: 'Batch', friends: 'Friends',
};
export const RANKING_PERIODS = [
  { id: 'all', label: 'All-time' },
  { id: 'season', label: 'Season' },
  { id: 'week', label: 'This week' },
];

export const SKINS = [
  { id: 'default', name: 'Default', note: 'Light and dark' },
  { id: 'pixel', name: 'Pixel world', note: 'Blocky and warm' },
  { id: 'neon', name: 'Tactical neon', note: 'Sharp glow' },
  { id: 'race', name: 'Racing dashboard', note: 'Fast lines' },
];

export const FLAGS = {
  friendsBoard: false, // later
  cityTheme: false, // later
  instagramClips: true,
  payments: import.meta.env?.VITE_PAYMENTS_LIVE === 'true', // test mode until legal check
};

/**
 * Coding topics shown in the library, in learning order. A problem belongs to a topic when its main
 * topic is in `topics` or one of its tags is in `tags` (the backend files many under tags only).
 */
export const TOPIC_STAGES = [
  { id: 'foundations', name: 'Foundations', note: 'Start here', color: '#34d399' },
  { id: 'techniques', name: 'Core techniques', note: 'Patterns that repeat', color: '#38bdf8' },
  { id: 'structures', name: 'Data structures', note: 'Pick the right tool', color: '#a78bfa' },
  { id: 'advanced', name: 'Advanced', note: 'Interview finals', color: '#f59e0b' },
];

export const CODING_TOPICS = [
  { slug: 'beginner', stage: 'foundations', name: 'Beginner', icon: 'Sparkles', blurb: 'Loops, conditions and your first real problems', tags: ['Math', 'Simulation', 'Counting'], easyOnly: true },
  { slug: 'sorting', stage: 'foundations', name: 'Sorting', icon: 'ArrowUpDown', blurb: 'Order data, then use the order', tags: ['Sorting', 'Bucket Sort'] },
  { slug: 'array', stage: 'foundations', name: 'Arrays', icon: 'Grid3x3', blurb: 'Indexing, prefix sums, in-place tricks', topics: ['Array'] },
  { slug: 'hashing', stage: 'foundations', name: 'Hashing', icon: 'Hash', blurb: 'Count, look up and de-duplicate in O(1)', topics: ['Hashing'], tags: ['Hash Table', 'Counting'] },
  { slug: 'binary-search', stage: 'techniques', name: 'Binary search', icon: 'Search', blurb: 'Halve the search space, including on answers', topics: ['Binary Search'], tags: ['Binary Search'] },
  { slug: 'string', stage: 'foundations', name: 'Strings', icon: 'Type', blurb: 'Parsing, matching and building text', topics: ['String'], tags: ['String'] },
  { slug: 'recursion', stage: 'techniques', name: 'Recursion and backtracking', icon: 'RefreshCw', blurb: 'Trust the smaller call, then explore choices', topics: ['Recursion'], tags: ['Recursion', 'Backtracking', 'Divide and Conquer'] },
  { slug: 'linked-list', stage: 'structures', name: 'Linked list', icon: 'Route', blurb: 'Pointers, fast and slow, reversal', topics: ['Linked List'], tags: ['Linked List'] },
  { slug: 'bit-manipulation', stage: 'techniques', name: 'Bit manipulation', icon: 'Cpu', blurb: 'Masks, XOR tricks and set bits', topics: ['Bit Manipulation'], tags: ['Bit Manipulation'] },
  { slug: 'greedy', stage: 'techniques', name: 'Greedy', icon: 'Zap', blurb: 'Take the best local step and prove it holds', topics: ['Greedy'], tags: ['Greedy'] },
  { slug: 'sliding-window', stage: 'techniques', name: 'Sliding window and two pointers', icon: 'Layers', blurb: 'Move two ends instead of two loops', topics: ['Sliding Window', 'Two Pointers'], tags: ['Sliding Window', 'Two Pointers'] },
  { slug: 'stack-and-queue', stage: 'structures', name: 'Stacks and queues', icon: 'Box', blurb: 'Monotonic stacks, BFS queues, deques', topics: ['Stack', 'Stack and Queue'], tags: ['Stack', 'Queue', 'Monotonic Stack', 'Monotonic Queue'] },
  { slug: 'tree', stage: 'structures', name: 'Trees and BSTs', icon: 'GitBranch', blurb: 'Traversals, depth, paths and ordered trees', topics: ['Tree'], tags: ['Trees', 'Binary Search Tree'] },
  { slug: 'heaps', stage: 'structures', name: 'Heaps', icon: 'BarChart3', blurb: 'Top-k, merging and running medians', topics: ['Heap'], tags: ['Heap'] },
  { slug: 'graph', stage: 'advanced', name: 'Graphs', icon: 'Share2', blurb: 'BFS, DFS, shortest paths, topological order', topics: ['Graph'], tags: ['Graphs', 'Union Find', 'Shortest Path', 'Topological Sort'] },
  { slug: 'dynamic-programming', stage: 'advanced', name: 'Dynamic programming', icon: 'Table2', blurb: 'Define the state, find the transition', topics: ['Dynamic Programming'], tags: ['Dynamic Programming'] },
];
