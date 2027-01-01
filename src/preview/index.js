import * as D from './data';
import { ApiError } from '@/api/client';

/** [method, path pattern, answer]. The mock API answers with the same routes, so both modes show one version. */
export const routes = [
  ['GET', /^\/sql\/([\w-]+)$/, ([id]) => {
    if (id !== D.sqlProblem.id) throw new ApiError({ status: 404, code: 'not_found', message: 'We do not have this SQL problem yet.' });
    return D.sqlProblem;
  }],
  ['POST', /^\/dry-runs$/, () => ({ ...D.dryRunTrace, code: D.dryRunCode })],
  ['GET', /^\/practice$/, () => D.practiceSet],
  ['GET', /^\/algorithms$/, () => D.algorithms],
  ['GET', /^\/algorithms\/([\w-]+)$/, ([slug]) => {
    for (const [category, items] of Object.entries(D.algorithms)) {
      const hit = items.find(([s]) => s === slug);
      if (!hit) continue;
      const topic = D.algorithmTopic[slug] ?? D.algorithmTopic[category];
      // only the written lessons have content; the rest say so instead of showing another algorithm's
      return slug === D.algorithmDetail.slug ? { ...D.algorithmDetail, topic } : { slug, name: hit[1], category, time: hit[2], topic, soon: true };
    }
    throw new ApiError({ status: 404, code: 'not_found', message: 'We do not have this algorithm yet.' });
  }],
  ['GET', /^\/videos\/([\w-]+)$/, ([topic]) => (topic === D.video.topic ? D.video : { topic, title: topic.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), soon: true })],
  ['POST', /^\/videos\/([\w-]+)\/check$/, (_, { answers }) => {
    const passed = D.video.check.every((q) => answers[q.id] === q.answer);
    return { passed, retryInSeconds: passed ? 0 : 60 };
  }],
  ['GET', /^\/tracks$/, () => D.tracks],
  ['GET', /^\/tracks\/([\w-]+)$/, ([id]) => {
    const track = D.tracks.find((t) => t.id === id);
    if (!track) throw new ApiError({ status: 404, code: 'not_found', message: 'We do not have this track.' });
    return { ...track, ...D.trackDetail };
  }],
  ['GET', /^\/tracks\/([\w-]+)\/assessment$/, () => D.assessment],
  ['POST', /^\/tracks\/([\w-]+)\/assessment$/, () => ({
    score: 0.74, readinessDelta: 0.04, coins: 60,
    sections: [['Quantitative', '16 / 20', '23 min'], ['Logical', '11 / 15', '19 min'], ['Verbal', '9 / 15', '14 min'], ['Coding', 'Tier 3 · Tier 2', '27 min']],
  })],
];

/** Preview content for a feature without a backend: no session check, no delay. */
export async function preview(method, path, body = {}) {
  for (const [m, re, fn] of routes) {
    const match = m === method && path.match(re);
    if (match) return structuredClone(fn(match.slice(1), body ?? {}) ?? null);
  }
  throw new ApiError({ status: 404, code: 'not_found', message: 'This is not available yet.' });
}
