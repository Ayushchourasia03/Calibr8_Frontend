/*
 * Study planner: turns "what I want to cover" and "how many hours I have each weekday" into a dated,
 * day-by-day plan. Pure functions only; the page is PlannerPage.jsx.
 *
 * Time per item is an estimate. Questions: easy 25, medium 40, hard 60 minutes. Reading and tasks: 30.
 */
import { BookOpenText, Braces, Brain, Cpu, Database, MessagesSquare, PenLine } from 'lucide-react';
import { kebab, planBySlug } from './catalog';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MINUTES = { easy: 25, medium: 40, hard: 60 };
const LIMIT = 1095; // three years: beyond this the hours are too few to call it a plan

/** "Percentages|3" = a topic that takes about three hours; long topics are cut into sessions of an hour or so. */
const syllabus = (id, to, text) =>
  text.split(';').flatMap((row) => {
    const [title, hours] = row.trim().split('|');
    const parts = Math.max(1, Math.round(Number(hours)));
    return Array.from({ length: parts }, (_, i) => ({
      key: `syl:${id}:${kebab(title)}:${i + 1}`,
      title: parts > 1 ? `${title} (${i + 1} of ${parts})` : title,
      minutes: Math.round((Number(hours) * 60) / parts),
      to,
    }));
  });

const fromPlan = (slug) =>
  planBySlug(slug).sections.flatMap((s) =>
    s.items.map((i) => ({ key: i.key, title: i.title, minutes: MINUTES[i.difficulty] ?? 30, to: i.to, slug: i.kind === 'question' && !i.lang ? i.slug : undefined, section: s.title })),
  );

export const SUBJECTS = [
  {
    id: 'dsa', name: 'DSA', icon: Braces, color: '#4f8cff', note: 'Coding questions by pattern',
    sizes: [{ id: 'top-100', label: 'Top 100 questions' }, { id: 'top-200', label: 'Top 200 questions' }, { id: 'interview-plan', label: '8-week interview plan' }],
    items: (size) => fromPlan(size),
  },
  {
    id: 'aptitude', name: 'Aptitude', icon: Brain, color: '#f59e42', note: 'Quantitative and logical reasoning',
    items: () => syllabus('apt', '/practice', 'Number systems|2; HCF and LCM|1; Percentages|2; Profit and loss|2; Ratio and proportion|2; Averages and mixtures|2; Time and work|3; Pipes and cisterns|1; Time, speed and distance|3; Simple and compound interest|2; Permutations and combinations|3; Probability|3; Data interpretation|4; Number and letter series|2; Coding and decoding|1; Blood relations|1; Directions|1; Seating arrangements|3; Syllogisms|2; Puzzles|3; Timed mixed tests|4'),
  },
  {
    id: 'english', name: 'English', icon: PenLine, color: '#2fb58a', note: 'Grammar, vocabulary, reading',
    items: () => syllabus('eng', '/practice', 'Parts of speech and tenses|2; Subject and verb agreement|1; Articles and prepositions|1; Sentence correction|3; Error spotting|3; Synonyms and antonyms|2; Fill in the blanks|2; Para jumbles|2; Reading comprehension|4; Email and essay writing|2; Timed verbal tests|2'),
  },
  {
    id: 'cs', name: 'CS fundamentals', icon: Cpu, color: '#a078ff', note: 'OS, DBMS, networks and OOP',
    items: () => syllabus('cs', '/study', 'OOP: classes, inheritance, polymorphism|3; OOP: SOLID and design basics|2; DBMS: ER model and normal forms|3; DBMS: transactions and ACID|2; DBMS: indexing|2; OS: processes and threads|2; OS: CPU scheduling|2; OS: synchronisation and deadlocks|3; OS: memory and paging|3; Networks: OSI and TCP/IP|2; Networks: TCP, UDP and HTTP|2; Networks: DNS, routing and security|2; Mixed revision|3'),
  },
  { id: 'sql', name: 'SQL', icon: Database, color: '#38b6e0', note: 'SQL Top 50', items: () => fromPlan('sql-50') },
  {
    id: 'interview', name: 'Interview round', icon: MessagesSquare, color: '#ef6a8d', note: 'Resume, projects, HR and mocks',
    items: () => syllabus('int', undefined, 'Write a one-page resume|2; Prepare to explain your best project|2; Prepare a second project|1; Five stories from your experience|2; Common HR questions|2; Mock technical interview|3; Mock HR interview|1; Group discussion practice|2; Research your target companies|2'),
  },
];

/** The learner's own subject: a name and a number of hours, cut into one-hour sessions. */
export const customSubject = ({ id, name, hours }) => ({
  id, name, icon: BookOpenText, color: '#8b93a7', note: 'Your own subject', custom: true,
  items: () => Array.from({ length: Math.ceil(hours) }, (_, i) => ({ key: `own:${id}:${i + 1}`, title: `${name}, hour ${i + 1}`, minutes: Math.min(60, Math.round((hours - i) * 60)) })),
});

export const DEFAULT_PLAN = { picked: ['dsa', 'aptitude', 'english', 'cs'], sizes: { dsa: 'top-100' }, custom: [], hours: null, goal: '' };

/* ---------------- dates: plain YYYY-MM-DD in local time ---------------- */

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 86_400_000);
/** 0 = Monday */
export const weekday = (s) => (toDate(s).getDay() + 6) % 7;

/* ---------------- the plan ---------------- */

/** The chosen subjects with their items, in display order. */
export function subjectsFor(plan) {
  const own = (plan.custom ?? []).map(customSubject);
  return [...SUBJECTS, ...own]
    .filter((s) => s.custom || plan.picked.includes(s.id))
    .map((s) => ({ ...s, items: s.items(plan.sizes?.[s.id] ?? s.sizes?.[0].id) }));
}

const minutesLeft = (s, done) => s.items.reduce((n, i) => n + (done.has(i.key) ? 0 : i.minutes), 0);

/**
 * Shares daily hours between subjects in half-hour blocks, in proportion to the work left in each,
 * so they all finish at about the same time. `perDay` is seven numbers, Monday first.
 */
export function shareHours(subjects, perDay, done = new Set()) {
  const left = subjects.map((s) => minutesLeft(s, done));
  const total = left.reduce((a, b) => a + b, 0) || 1;
  const given = subjects.map(() => 0);
  const hours = Object.fromEntries(subjects.map((s) => [s.id, Array(7).fill(0)]));
  let n = 0;
  perDay.forEach((h, day) => {
    for (let k = 0; k < Math.round(h * 2); k += 1) {
      n += 1;
      let best = -1;
      let gap = -Infinity;
      left.forEach((l, i) => {
        const g = (l / total) * n - given[i];
        if (l > 0 && g > gap) { gap = g; best = i; }
      });
      if (best < 0) return;
      given[best] += 1;
      hours[subjects[best].id][day] += 0.5;
    }
  });
  return hours;
}

/** Same hours every day needed to finish by `goal` (rounded up to half an hour), or null if it cannot fit in 12. */
export function hoursToFinishBy(subjects, start, goal, done = new Set()) {
  const days = daysBetween(start, goal) + 1;
  if (!(days > 0)) return null;
  const total = subjects.reduce((n, s) => n + minutesLeft(s, done), 0);
  // whole items rarely fill a block exactly, so confirm with the real schedule and add a block until it fits
  for (let h = Math.max(0.5, Math.ceil((total / 60 / days) * 2) / 2); h <= 12; h += 0.5) {
    const r = buildSchedule(subjects, shareHours(subjects, Array(7).fill(h), done), start, done);
    if (r.finish && r.finish <= goal) return h;
  }
  return null;
}

/**
 * Walks forward from `start`, giving each subject its hours for that weekday. An item that does not
 * fit in the time left carries on at the next session.
 * Returns { days: [{ date, minutes, tasks }], finish, bySubject, minutes, stuck }.
 */
export function buildSchedule(subjects, hours, start, done = new Set()) {
  const queues = subjects.map((s) => ({ s, items: s.items.filter((i) => !done.has(i.key)), at: 0, used: 0, first: null, last: null }));
  const minutes = subjects.reduce((n, s) => n + minutesLeft(s, done), 0);
  const open = (q) => q.at < q.items.length;
  const stuck = queues.filter((q) => open(q) && !(hours?.[q.s.id] ?? []).some((h) => h > 0)).map((q) => q.s.id);
  const days = [];
  for (let n = 0; n < LIMIT && queues.some((q) => open(q) && !stuck.includes(q.s.id)); n += 1) {
    const date = addDays(start, n);
    const tasks = [];
    for (const q of queues) {
      let room = Math.round((hours?.[q.s.id]?.[weekday(date)] ?? 0) * 60);
      while (room > 0 && open(q)) {
        const item = q.items[q.at];
        const spend = Math.min(room, item.minutes - q.used);
        tasks.push({ subject: q.s.id, item, minutes: spend, resumed: q.used > 0, ends: q.used + spend >= item.minutes });
        q.first ??= date;
        q.last = date;
        room -= spend;
        q.used += spend;
        if (q.used >= item.minutes) { q.at += 1; q.used = 0; }
      }
    }
    days.push({ date, tasks, minutes: tasks.reduce((a, t) => a + t.minutes, 0) });
  }
  const complete = queues.every((q) => !open(q));
  const bySubject = Object.fromEntries(queues.map((q) => [q.s.id, { first: q.first, last: open(q) ? null : q.last, left: q.items.length, minutes: minutesLeft(q.s, done) }]));
  return { days, minutes, stuck, bySubject, finish: complete && days.length ? days[days.length - 1].date : null };
}

export const hm = (min) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
};
