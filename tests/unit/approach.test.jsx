import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ApiError } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { useReview } from '@/api/hooks';
import { ToastProvider } from '@/components/ui';
import { ApproachPanel, useApproachDraft } from '@/features/attempts';
import { StrictSolvePage } from '@/features/strict-mode/StrictSolvePage';
import { APPROACH_DRAFT, APPROACH_PARTS, approachReady } from '@/lib/approach';
import { drafts } from '@/lib/localData';
import { ThemeProvider } from '@/theme/ThemeProvider';

vi.mock('@/features/attempts/CodeEditor', () => ({ CodeEditor: () => <div>editor</div> }));

const TEXT = 'I keep a window of the last k readings. Each reading enters once and leaves once, so it takes O(n) time. An empty list returns zero.';
const review = (over = {}) => ({
  status: 'done', explanation: TEXT, held: false, verified: true, triesLeft: 0,
  approach: { score: 78, parts: { idea: 22, steps: 20, edgeCases: 14, complexity: 22 }, matchesCode: true, feedback: 'Clear idea.', missing: [] },
  ai: { score: 18, level: 'own', reasons: ['Plain names'] }, ...over,
});

function show(element, path = '/') {
  const router = createMemoryRouter([{ path, element }, { path: '*', element: null }], { initialEntries: [path.replace(':problemId', 'two-sum')] });
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ThemeProvider><ToastProvider><RouterProvider router={router} /></ToastProvider></ThemeProvider></QueryClientProvider>);
}
function Panel({ strict }) {
  const [text, setText] = useApproachDraft('d');
  return <ApproachPanel submissionId="s1" review={useReview('s1', 'd')} text={text} onText={setText} strict={strict} />;
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('approach checklist', () => {
  it('ticks what the text mentions', () => {
    const covered = (t) => APPROACH_PARTS.filter((p) => p.found(t)).map((p) => p.id);
    expect(covered('')).toEqual([]);
    expect(covered('Sort it')).toEqual([]);
    expect(covered(TEXT)).toEqual(['idea', 'steps', 'edgeCases', 'complexity']);
  });
  it('does not count spaces as writing', () => {
    expect(approachReady(`short${' '.repeat(200)}text`)).toBe(false);
    expect(approachReady(TEXT)).toBe(true);
  });
});

describe('approach panel', () => {
  it('sends the explanation and shows both scores', async () => {
    vi.spyOn(endpoints, 'review').mockResolvedValue(null);
    const ask = vi.spyOn(endpoints, 'requestReview').mockResolvedValue(review());
    show(<Panel strict />);
    fireEvent.change(await screen.findByLabelText('Explain your approach'), { target: { value: TEXT } });
    expect(drafts.get('d', APPROACH_DRAFT)).toBe(TEXT);
    fireEvent.click(screen.getByRole('button', { name: 'Get feedback' }));
    expect(await screen.findByText('18%')).toBeInTheDocument();
    expect(screen.getByText('Looks like your own work')).toBeInTheDocument();
    expect(screen.getByText('22/25', { selector: 'section[aria-label="Your approach"] div:nth-child(1) span' })).toBeInTheDocument();
    expect(ask).toHaveBeenCalledWith('s1', TEXT);
    expect(drafts.get('d', APPROACH_DRAFT)).toBeNull();
    expect(screen.queryByLabelText('Explain your approach')).toBeNull(); // a strict answer counts once
  });
  it('asks again while the verified mark is held', async () => {
    vi.spyOn(endpoints, 'review').mockResolvedValue(review({ held: true, verified: false, triesLeft: 1, ai: { score: 90, level: 'likely', reasons: [] } }));
    show(<Panel strict />);
    expect(await screen.findByText(/This is your last try/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check it again' })).toBeDisabled();
  });
  it('keeps the text when the AI is not switched on', async () => {
    vi.spyOn(endpoints, 'review').mockResolvedValue(null);
    vi.spyOn(endpoints, 'requestReview').mockRejectedValue(new ApiError({ status: 503, code: 'AI_NOT_CONFIGURED', message: 'The AI review is not switched on yet.' }));
    show(<Panel />);
    fireEvent.change(await screen.findByLabelText('Explain your approach'), { target: { value: TEXT } });
    fireEvent.click(screen.getByRole('button', { name: 'Get feedback' }));
    expect(await screen.findByText(/not switched on yet/)).toBeInTheDocument();
    expect(screen.getByLabelText('Explain your approach')).toHaveValue(TEXT);
  });
});

describe('strict mode', () => {
  const open = (me) => {
    vi.spyOn(endpoints, 'me').mockResolvedValue({ name: 'A', coins: 0, preferredLanguage: 'Python3', ...me });
    vi.spyOn(endpoints, 'problem').mockResolvedValue({ id: 'two-sum', title: 'Two Sum', difficulty: 'easy', topic: { slug: 'array', name: 'Array' }, languages: ['Python3'], starterCode: { Python3: 'x = 1' }, statement: [], samples: [], attempts: [], tags: [] });
    vi.spyOn(endpoints, 'review').mockResolvedValue(null);
    show(<StrictSolvePage />, '/solve/:problemId/strict');
  };
  it('asks for consent again when it was given before the AI check existed', async () => {
    open({ strictConsentAt: '2026-11-03T10:00:00.000Z' });
    expect(await screen.findByText('Before your first strict attempt')).toBeInTheDocument();
  });
  it('needs the approach before it submits, then reviews it', async () => {
    const submit = vi.spyOn(endpoints, 'submit').mockResolvedValue({ id: 's9', verdict: 'accepted', verdictLabel: 'Accepted', tier: 3, integrity: null });
    const ask = vi.spyOn(endpoints, 'requestReview').mockImplementation(async () => { endpoints.review.mockResolvedValue(review()); return review(); });
    open({ strictConsentAt: '2027-02-01T10:00:00.000Z' });
    const button = await screen.findByText('Submit');
    fireEvent.click(button);
    const field = await screen.findByLabelText('Explain your approach');
    expect(screen.getByText(/at least two sentences/)).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: TEXT } });
    fireEvent.click(button);
    await waitFor(() => expect(ask).toHaveBeenCalledWith('s9', TEXT));
    expect(await screen.findByText('18%')).toBeInTheDocument();
  });
});
