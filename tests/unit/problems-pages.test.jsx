import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { endpoints } from '@/api/endpoints';
import { randomProblem } from '@/api/hooks';
import { SlideRow } from '@/components/ui';
import { ProblemsPage, hasAcceptance } from '@/features/problems';
import { pageFrom, pageSlots } from '@/lib/pages';

const BANK = Array.from({ length: 65 }, (_, i) => ({
  id: `p${i + 1}`, number: i + 1, title: `Problem ${i + 1}`, topic: i % 2 ? 'Array' : 'String', difficulty: 'easy', points: 10, acceptance: null, status: i < 3 ? 'solved' : 'todo',
}));
const ask = vi.fn(async ({ topic, status, page = 1, limit }) => {
  const all = BANK.filter((p) => (!topic || p.topic === topic) && (!status || p.status === status));
  return { items: all.slice((page - 1) * limit, page * limit), total: all.length, page, limit, totalPages: Math.ceil(all.length / limit) };
});

beforeEach(() => {
  ask.mockClear();
  vi.spyOn(endpoints, 'problems').mockImplementation(ask);
  vi.spyOn(endpoints, 'me').mockResolvedValue(null);
  vi.spyOn(endpoints, 'daily').mockResolvedValue(null);
  vi.spyOn(endpoints, 'categories').mockResolvedValue([{ name: 'Array', totalProblems: 32 }, { name: 'String', totalProblems: 33 }]);
  Element.prototype.scrollIntoView = vi.fn();
});

const open = (url = '/problems') => {
  const router = createMemoryRouter([{ path: '/problems', element: <ProblemsPage /> }, { path: '/problems/:id', element: <p>solve</p> }], { initialEntries: [url] });
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } })}><RouterProvider router={router} /></QueryClientProvider>);
  return router;
};
const rows = async () => within(await screen.findByRole('list', { name: 'Problems' })).getAllByRole('listitem').map((li) => within(li).getAllByRole('link')[0].textContent);
const pager = () => within(screen.getByRole('navigation', { name: 'Pages of problems' }));

describe('page numbers', () => {
  it('always fills seven places in a long list', () => {
    expect(pageSlots(1, 3)).toEqual([1, 2, 3]);
    expect(pageSlots(1, 14)).toEqual([1, 2, 3, 4, 5, null, 14]);
    expect(pageSlots(7, 14)).toEqual([1, null, 6, 7, 8, null, 14]);
    expect(pageSlots(13, 14)).toEqual([1, null, 10, 11, 12, 13, 14]);
    for (let p = 1; p <= 14; p += 1) expect(pageSlots(p, 14)).toHaveLength(7);
  });
  it('reads only sensible page numbers from a link', () => {
    expect(['2', '14', '0', '-1', '1.5', 'x', null].map(pageFrom)).toEqual([2, 14, 1, 1, 1, 1, 1]);
  });
});

describe('Problems page', () => {
  it('loads 30 at a time and moves between pages', async () => {
    const router = open();
    const shown = await rows();
    expect([shown.length, shown[0], shown[29]]).toEqual([30, 'Problem 1', 'Problem 30']);
    expect(Math.max(...ask.mock.calls.map(([q]) => q.limit))).toBe(30);
    fireEvent.click(pager().getByRole('link', { name: 'Page 3' }));
    await waitFor(async () => expect(await rows()).toEqual(['Problem 61', 'Problem 62', 'Problem 63', 'Problem 64', 'Problem 65']));
    expect(router.state.location.search).toBe('?page=3');
    expect(pager().getByRole('link', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page');
    expect(pager().queryByRole('link', { name: 'Next page' })).toBeNull();
    fireEvent.click(pager().getByRole('link', { name: 'Previous page' }));
    await waitFor(async () => expect((await rows())[0]).toBe('Problem 31'));
  });

  it('goes back to the first page when the topic changes', async () => {
    const router = open('/problems?page=2');
    expect((await rows())[0]).toBe('Problem 31');
    fireEvent.click(await screen.findByRole('button', { name: /^Array/ }));
    await waitFor(async () => expect((await rows())[0]).toBe('Problem 2'));
    expect(router.state.location.search).toBe('?topic=Array');
  });

  it('keeps difficulty and status behind one Filter button, each with its own way out', async () => {
    const router = open();
    await rows();
    expect(screen.queryByRole('group', { name: 'Status' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Status' })).getByRole('button', { name: 'Solved' }));
    await waitFor(async () => expect(await rows()).toEqual(['Problem 1', 'Problem 2', 'Problem 3']));
    fireEvent.click(within(screen.getByRole('group', { name: 'Difficulty' })).getByRole('button', { name: 'Easy' }));
    expect(router.state.location.search).toBe('?status=solved&difficulty=easy');
    expect(screen.getByRole('button', { name: 'Filter, 2 in use' })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('group', { name: 'Status' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter: Solved' }));
    expect(router.state.location.search).toBe('?difficulty=easy');
  });

  it('shows acceptance only once most problems on the page have one', () => {
    const list = (known) => Array.from({ length: 10 }, (_, i) => ({ acceptance: i < known ? 0.5 : null }));
    expect([0, 1, 4, 5, 10].map((n) => hasAcceptance(list(n)))).toEqual([false, false, false, true, true]);
    expect(hasAcceptance([])).toBe(false);
  });

  it('opens the last page when a link points past it', async () => {
    const router = open('/problems?page=9');
    await waitFor(() => expect(router.state.location.search).toBe('?page=3'));
    expect(await rows()).toHaveLength(5);
  });

  it('draws the random problem from every page, unsolved ones first', async () => {
    const roll = vi.spyOn(Math, 'random').mockReturnValue(0.999);
    expect((await randomProblem({})).id).toBe('p65');
    roll.mockReturnValue(0);
    expect((await randomProblem({})).id).toBe('p4');
    expect((await randomProblem({ status: 'solved' })).id).toBe('p1');
    expect(await randomProblem({ topic: 'None' })).toBeUndefined();
    roll.mockRestore();
  });
});

describe('slidable topic row', () => {
  const setup = () => {
    const pick = vi.fn();
    render(<SlideRow label="Topic" active="a"><button type="button" onClick={pick}>Array</button></SlideRow>);
    const row = screen.getByRole('group', { name: 'Topic' });
    Object.defineProperties(row, { scrollWidth: { value: 900 }, clientWidth: { value: 300 } });
    const chip = screen.getByRole('button');
    const send = (type, x, extra) => fireEvent(chip, Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, buttons: 1, detail: 1, ...extra }), { pointerType: 'mouse', pointerId: 1 }));
    return { pick, row, send };
  };
  it('follows the mouse, and the slide does not choose a topic', () => {
    const { pick, row, send } = setup();
    send('pointerdown', 200);
    send('pointermove', 190);
    send('pointermove', 90);
    expect(row.scrollLeft).toBe(100);
    send('pointerup', 90, { buttons: 0 });
    send('click', 90);
    expect(pick).not.toHaveBeenCalled();
  });
  it('still chooses a topic on a plain click with a shaky hand', () => {
    const { pick, row, send } = setup();
    send('pointerdown', 200);
    send('pointermove', 197);
    send('pointerup', 197, { buttons: 0 });
    send('click', 197);
    expect(pick).toHaveBeenCalledTimes(1);
    expect(row.scrollLeft).toBe(0);
  });
});
