import { z } from 'zod';

/**
 * The shapes pages rely on, whichever layer answers: the adapters (real API) or the mock handlers.
 * Extra fields are fine; a missing or mistyped one is not. Tests run both layers through these, and in
 * development every real answer is checked too, with a console warning when one does not fit.
 */
const DIFFICULTY = z.enum(['easy', 'medium', 'hard']);
const fraction = z.number().min(0).max(1);

const problemRow = z.looseObject({
  id: z.string(), title: z.string(), topic: z.string(), difficulty: DIFFICULTY,
  acceptance: fraction.nullable(), status: z.enum(['solved', 'tried', 'todo']), points: z.number(),
});
const ledgerRow = z.tuple([z.string(), z.string(), z.number(), z.number()]);
const rankingRow = z.looseObject({ rank: z.number(), name: z.string(), initials: z.string(), rating: z.number(), score: z.number(), streak: z.number(), strict: fraction });
const topic = z.looseObject({ slug: z.string(), name: z.string(), icon: z.string(), level: DIFFICULTY, health: z.enum(['good', 'better', 'weak', 'none']), rating: z.number() });

/** One schema per endpoint, under the endpoint's own name. */
export const schemas = {
  me: z.looseObject({
    id: z.string(), name: z.string(), firstName: z.string(), initials: z.string(), handle: z.string(), email: z.string(),
    college: z.looseObject({ name: z.string(), verified: z.boolean() }), onboarded: z.boolean(), calibrating: z.boolean(),
    score: z.number(), rating: z.number(), coins: z.number(), streak: z.number(), longestStreak: z.number(), freezes: z.number(),
    strictShare: fraction, preferredLanguage: z.string(),
  }).nullable(),
  topics: z.array(topic),
  problems: z.looseObject({ items: z.array(problemRow), total: z.number(), page: z.number(), limit: z.number(), totalPages: z.number() }),
  problem: z.looseObject({
    id: z.string(), title: z.string(), topic: z.looseObject({ slug: z.string(), name: z.string() }), difficulty: DIFFICULTY, basePoints: z.number(),
    acceptance: fraction.nullable(), statement: z.array(z.looseObject({ type: z.enum(['p', 'h', 'pre', 'ul']) })),
    samples: z.array(z.looseObject({ input: z.string().optional(), output: z.string().optional() })),
    starterCode: z.record(z.string(), z.string()), attempts: z.array(z.looseObject({ tier: z.number(), verdict: z.string() })),
    hints: z.array(z.looseObject({ level: z.number() })), similar: z.array(z.string()), bestScore: z.number(),
  }),
  runSample: z.looseObject({
    verdict: z.string(), passed: z.boolean(), passedCount: z.number(), totalCount: z.number(),
    cases: z.array(z.looseObject({ index: z.number(), passed: z.boolean() })),
  }),
  submit: z.looseObject({
    id: z.string(), verdict: z.enum(['accepted', 'partial', 'failed', 'pending']), verdictLabel: z.string(), tier: z.number().min(0).max(3),
    mode: z.enum(['relaxed', 'strict']), passedCount: z.number(), totalCount: z.number(), points: z.number(),
    failure: z.looseObject({ kind: z.string(), tier: z.number() }).nullable(),
  }),
  daily: z.looseObject({
    problemId: z.string(), title: z.string(), topic: z.string(), difficulty: DIFFICULTY, points: z.number(), done: z.boolean(),
    week: z.array(z.looseObject({ day: z.string(), state: z.enum(['done', 'todo', 'freeze', 'missed']) })),
    chain: z.array(z.looseObject({ name: z.string(), state: z.string() })), stretch: z.array(z.looseObject({ n: z.number(), unlocked: z.boolean() })),
  }),
  rankings: z.looseObject({ scope: z.string(), rows: z.array(rankingRow), around: z.array(rankingRow) }),
  store: z.looseObject({
    themes: z.array(z.looseObject({ id: z.string(), name: z.string(), coins: z.number() })), ledger: z.array(ledgerRow),
    editorLooks: z.array(z.any()), avatars: z.array(z.any()), dryRuns: z.array(z.any()), coinPacks: z.array(z.any()), coins: z.number(),
  }),
};

/** In development: say so when an answer does not fit, but still show the page. */
export function checkShape(name, data) {
  const res = schemas[name]?.safeParse(data);
  if (res && !res.success) console.warn(`[api] ${name} does not match src/api/schemas.js`, z.prettifyError(res.error));
  return data;
}
