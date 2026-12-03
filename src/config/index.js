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
export const TIERS = [
  { name: 'Seed', min: -Infinity, label: 'below 900' },
  { name: 'Sprout', min: 900, label: '900 – 1,099' },
  { name: 'Spark', min: 1100, label: '1,100 – 1,299' },
  { name: 'Flame', min: 1300, label: '1,300 – 1,499' },
  { name: 'Nova', min: 1500, label: '1,500 – 1,699' },
  { name: 'Zenith', min: 1700, label: '1,700 and above' },
];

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
  graceFirstReturn: true, // Spec open decision 4: one grace event per session if back quickly
};

export const VIDEO = {
  speeds: [1, 1.25, 1.5],
  watchedCoverage: 0.9,
  progressReportMs: 5000,
};

export const TRACKS = { openAt: 0.7 };

export const PROBLEMS_PAGE_SIZE = 25;

export const LANGUAGES = [
  'C++', 'Java', 'Python3', 'Python', 'JavaScript', 'TypeScript', 'C#', 'C', 'Go', 'Kotlin',
  'Swift', 'Rust', 'Ruby', 'PHP', 'Dart', 'Scala', 'Elixir', 'Erlang', 'Racket',
];
/** Monaco language id for each judge language */
export const MONACO_LANG = {
  'C++': 'cpp', Java: 'java', Python3: 'python', Python: 'python', JavaScript: 'javascript',
  TypeScript: 'typescript', 'C#': 'csharp', C: 'c', Go: 'go', Kotlin: 'kotlin', Swift: 'swift',
  Rust: 'rust', Ruby: 'ruby', PHP: 'php', Dart: 'dart', Scala: 'scala', Elixir: 'elixir',
  Erlang: 'erlang', Racket: 'scheme',
};

export const RANKING_SCOPES = ['global', 'india', 'state', 'college', 'branch', 'batch', 'friends'];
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
