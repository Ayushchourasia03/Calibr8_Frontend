import { DAILY } from '@/config';

const DAY = 86_400_000;
const humanise = (slug) => slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const ago = (days) => (days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`);

/**
 * Revision built from what this device knows: the submissions made here and the notes written here.
 * A problem comes back after 3, 7 and then 21 days until it clears all three tiers.
 * attempts: { [problemId]: newest-first entries }, notes: { [problemId]: text }
 */
export function buildRevision({ attempts = {}, notes = {} }, now = Date.now()) {
  const queue = [];
  const mistakes = [];
  const failures = new Map();
  for (const [problemId, list] of Object.entries(attempts)) {
    if (!list.length) continue;
    const title = humanise(problemId);
    for (const a of list.filter((x) => x.tier < 3)) {
      failures.set(a.verdict, (failures.get(a.verdict) ?? 0) + 1);
      mistakes.push({ problemId, problem: title, text: a.verdict, kind: a.tier ? `Reached Tier ${a.tier}` : 'No tier cleared', at: a.at, when: ago(Math.floor((now - Date.parse(a.at)) / DAY)) });
    }
    if (list.some((a) => a.tier === 3)) continue;
    const interval = DAILY.revisionDays[Math.min(list.length, DAILY.revisionDays.length) - 1];
    const left = Math.ceil((Date.parse(list[0].at) + interval * DAY - now) / DAY);
    queue.push({ problemId, title, topic: '', last: list[0].verdict, interval, left, due: left <= 0 ? 'today' : `in ${left} day${left === 1 ? '' : 's'}` });
  }
  return {
    queue: queue.sort((a, b) => a.left - b.left),
    mistakes: mistakes.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 30),
    notes: Object.entries(notes).filter(([, text]) => text?.trim()).map(([problemId, text]) => ({ problemId, title: humanise(problemId), topic: '', text })),
    failures: [...failures].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count),
  };
}
