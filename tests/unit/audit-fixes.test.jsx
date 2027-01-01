import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { RequireOnboarded } from '@/app/guards';
import { Button, Modal } from '@/components/ui';
import { canReturn, guardReducer, initialGuardState } from '@/features/strict-mode/guard';
import { useMe } from '@/api/hooks';
import { signInPath } from '@/lib/auth';
import { pickLanguage } from '@/lib/language';
import { adoptGuestDrafts, assessments, drafts, setLocalUser } from '@/lib/localData';
import { buildRevision } from '@/lib/revision';
import { matchesTopic, problemsInTopic } from '@/lib/topics';
import { safeHttpUrl } from '@/lib/utils';
import { handle } from '@/mocks/handlers';

vi.mock('@/api/hooks', async (original) => ({ ...(await original()), useMe: vi.fn() }));

beforeEach(() => localStorage.clear());
afterEach(() => vi.clearAllMocks());

describe('Button (BUG-005)', () => {
  it('stays disabled while loading, even with disabled={false}', () => {
    const onClick = vi.fn();
    render(<Button loading disabled={false} onClick={onClick}>Pay</Button>);
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Modal (A11Y-001)', () => {
  it('leaves focus where the user put it when the parent re-renders', () => {
    const view = (n) => <Modal open onClose={() => {}} title={`Dialog ${n}`}><input aria-label="Name" /></Modal>;
    const { rerender } = render(view(1));
    const input = screen.getByLabelText('Name');
    act(() => input.focus());
    rerender(view(2));
    expect(input).toHaveFocus();
  });
});

describe('route guard when the server does not answer (BUG-002)', () => {
  const page = (me) => {
    useMe.mockReturnValue({ isPending: false, refetch: vi.fn(), ...me });
    render(
      <MemoryRouter initialEntries={['/today']}>
        <Routes>
          <Route element={<RequireOnboarded />}><Route path="/today" element={<p>Today page</p>} /></Route>
          <Route path="/auth" element={<p>Auth page</p>} />
        </Routes>
      </MemoryRouter>,
    );
  };
  it('keeps the user where they are and offers a retry', () => {
    page({ data: undefined, isError: true });
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByText('Auth page')).not.toBeInTheDocument();
  });
  it('still sends signed-out visitors to sign in', () => {
    page({ data: null });
    expect(screen.getByText('Auth page')).toBeInTheDocument();
  });
});

describe('sign-in links (UX-007)', () => {
  it('open on Log in and come back afterwards', () => {
    expect(signInPath({ pathname: '/solve/two-sum', search: '', hash: '' })).toBe(`/auth?mode=login&next=${encodeURIComponent('/solve/two-sum')}`);
  });
});

describe('strict mode without fullscreen (BUG-004)', () => {
  const start = (waived) => guardReducer(initialGuardState({ awaySeconds: 15, longAwaysToLock: 2, largeInsertionChars: 30 }), { type: 'ENTER_FULLSCREEN', waived });
  const back = { visible: true, focused: true, fullscreen: false };
  it('returns from a tab switch when fullscreen was waived', () => expect(canReturn(start(true), back)).toBe(true));
  it('still needs fullscreen when it was not', () => expect(canReturn(start(false), back)).toBe(false));
});

describe('editor language (BUG-019)', () => {
  const langs = ['C++', 'Java', 'Python3'];
  it('uses the preferred language when there is starter code for it', () => expect(pickLanguage(langs, 'Java', { Java: 'x', 'C++': 'y' })).toBe('Java'));
  it('falls back to a language with starter code', () => expect(pickLanguage(langs, 'Java', { Python3: 'x' })).toBe('Python3'));
});

describe('guest drafts (BUG-008)', () => {
  it('move to the account that signs in', () => {
    setLocalUser(null);
    drafts.set('two-sum', 'Java', 'my code');
    adoptGuestDrafts('u1');
    expect(drafts.get('two-sum', 'Java')).toBeNull();
    setLocalUser('u1');
    expect(drafts.get('two-sum', 'Java')).toBe('my code');
  });
});

describe('library topics (UX-027)', () => {
  it('match by main topic or by tag', () => {
    const topic = { topics: ['Array'], tags: ['Sorting'] };
    expect(matchesTopic(topic, { topic: 'Array' })).toBe(true);
    expect(matchesTopic(topic, { topic: 'String', tags: ['sorting'] })).toBe(true);
    expect(matchesTopic(topic, { topic: 'Graph', tags: ['BFS'] })).toBe(false);
  });
  it('fall back to the topic slug for topics outside the roadmap', () => {
    expect(problemsInTopic('odd-topic', [{ topicSlug: 'odd-topic' }, { topicSlug: 'x' }])).toHaveLength(1);
  });
});

describe('assessment in progress (BUG-020)', () => {
  it('survives a reload, per user', () => {
    setLocalUser('u1');
    assessments.set('service', { startedAt: 5, answers: { aq1: 2 } });
    expect(assessments.get('service').answers.aq1).toBe(2);
    setLocalUser('u2');
    expect(assessments.get('service')).toBeNull();
  });
});

describe('revision queue (UX-003)', () => {
  const now = Date.parse('2027-01-10T00:00:00Z');
  const at = (d) => new Date(now - d * 86_400_000).toISOString();
  it('is empty without history, never invented', () => {
    expect(buildRevision({}, now)).toEqual({ queue: [], mistakes: [], notes: [], failures: [] });
  });
  it('brings back unfinished problems after 3 days and drops finished ones', () => {
    const r = buildRevision({
      attempts: {
        'two-sum': [{ tier: 1, verdict: 'Time limit', at: at(4) }],
        'valid-parentheses': [{ tier: 0, verdict: 'Wrong answer', at: at(1) }],
        'climbing-stairs': [{ tier: 3, verdict: 'Accepted', at: at(9) }],
      },
      notes: { 'two-sum': 'use a map', 'climbing-stairs': '  ' },
    }, now);
    expect(r.queue.map((x) => [x.problemId, x.due])).toEqual([['two-sum', 'today'], ['valid-parentheses', 'in 2 days']]);
    expect(r.mistakes).toHaveLength(2);
    expect(r.notes).toHaveLength(1);
  });
});

describe('links from other people’s data (SEC-003)', () => {
  it.each(['javascript:alert(1)', 'data:text/html,x', '', null, 'not a url'])('rejects %s', (v) => expect(safeHttpUrl(v)).toBeNull());
  it('keeps web addresses', () => expect(safeHttpUrl('https://example.com/a')).toBe('https://example.com/a'));
});

describe('mock run (BUG-011)', () => {
  it('returns a case list like the real API', async () => {
    const res = await handle('POST', '/attempts/att-1/run', { code: 'x', language: 'Java' });
    expect(Array.isArray(res.cases)).toBe(true);
  });
});
