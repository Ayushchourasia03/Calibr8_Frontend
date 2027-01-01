import { beforeEach, describe, expect, it } from 'vitest';
import * as A from '@/api/adapters';
import { schemas } from '@/api/schemas';
import { handle } from '@/mocks/handlers';

/** ARCH-003: the mock API and the real adapters answer in the same shapes. */
const fits = (name, data) => expect(schemas[name].safeParse(data).error?.issues ?? []).toEqual([]);

beforeEach(() => localStorage.clear());

describe('mock API', () => {
  it.each([
    ['me', 'GET', '/me'],
    ['topics', 'GET', '/topics'],
    ['problems', 'GET', '/problems?page=1&limit=10'],
    ['problem', 'GET', '/problems/longest-calm-window'],
    ['problem', 'GET', '/problems/twin-ledger-sum'],
    ['runSample', 'POST', '/attempts/att_1/run'],
    ['submit', 'POST', '/submissions', { attemptId: 'att_1' }],
    ['daily', 'GET', '/daily'],
    ['rankings', 'GET', '/leaderboards?scope=college'],
    ['store', 'GET', '/store'],
  ])('%s fits the contract (%s %s)', async (name, method, url, body) => fits(name, await handle(method, url, body)));
});

const PROBLEM = {
  id: 'uuid-1', slug: 'two-sum', problemNumber: 1, title: 'Two Sum', difficulty: 'MEDIUM', points: 15, tags: ['Arrays'], topic: 'Arrays', topicSlug: 'arrays', acceptanceRate: 48.2, isSolved: true, solvedCount: 3,
  description: 'Find two numbers.\n\nInput Format:\nn and the array', examples: [{ input: '2', output: '1' }], testcases: [{ input: '2', output: '1', isVisible: true }], userTemplates: { cpp: 'int main() {}' },
};
const USER = { id: 'cm1xyz987abc', email: 'asha.private@example.com', name: 'Asha R', college: null, onboarded: true, score: 120, rating: 900, coins: 5, strictPercent: 40, preferredLanguage: 'python' };

describe('real API adapters', () => {
  it('me', () => fits('me', A.toMe({ user: USER })));
  it('topics', () => fits('topics', [A.toTopic({ id: 't1', slug: 'dsa-arrays', name: 'DSA - Arrays', category: 'dsa' }, 'MEDIUM')]));
  it('problems', () => fits('problems', { items: [A.toProblemRow(PROBLEM)], total: 1, page: 1, limit: 10, totalPages: 1 }));
  it('problem', () => fits('problem', A.toProblemDetail(PROBLEM)));
  it('run', () => fits('runSample', A.toRunResult({ verdict: 'Accepted', passedCount: 1, totalCount: 1, results: [{ testIndex: 0, passed: true }] })));
  it('submit', () => fits('submit', A.toSubmission({ submissionId: 's1', verdict: 'WRONG_ANSWER', tierReached: 'Tier 1', passedCount: 2, totalCount: 9, firstFailure: { testIndex: 2 } })));
  it('daily', () => fits('daily', A.toDaily({ problem: PROBLEM, completed: false, istDate: '2026-12-03' })));
  it('rankings', () => fits('rankings', { scope: 'global', rows: [A.toRankingRow({ rank: 1, name: 'Asha R', rating: 900, score: 120, strictPercent: 40 })], around: [] }));

  it('shows the same points in the list and on the problem page', () => {
    expect(A.toProblemDetail(PROBLEM).basePoints).toBe(A.toProblemRow(PROBLEM).points);
  });
  it('never builds the public handle from the email (SEC-004)', () => {
    const { handle: publicName } = A.toMe({ user: USER });
    expect(publicName).not.toMatch(/asha\.?-?private|private/);
    expect(A.toMe({ user: USER }).handle).toBe(publicName);
  });
});
