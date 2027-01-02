import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { endpoints } from '@/api/endpoints';
import { AskedAt, ProblemsPage } from '@/features/problems';
import { askedCompany } from '@/features/tracks';

const G = { slug: 'google', name: 'Google' };
const A = { slug: 'amazon', name: 'Amazon' };
const X = { slug: 'no-logo-inc', name: 'No Logo Inc' };
const row = (id, over) => ({ id, number: 1, title: id, topic: 'Array', difficulty: 'easy', points: 10, acceptance: null, status: 'todo', companies: [], companyCount: 0, companyMatch: null, ...over });
const BANK = [
  row('Both', { companies: [A, G, X], companyCount: 9, companyMatch: 'same', f: { google: 40, amazon: 90 } }),
  row('Google only', { companies: [G], companyCount: 1, companyMatch: 'same', f: { google: 96 } }),
  row('Like one', { companies: [A], companyCount: 1, companyMatch: 'variant', topic: 'Graph', f: { amazon: 20 } }),
  row('Nobody'),
];
const ask = vi.fn(async ({ company, topic, difficulty, status, limit }) => {
  let all = BANK.filter((p) => (!topic || p.topic === topic) && (!difficulty || p.difficulty === difficulty) && (!status || p.status === status));
  let about;
  if (company) {
    const mine = BANK.filter((p) => p.f?.[company] != null);
    about = mine.length ? { ...[G, A].find((c) => c.slug === company), problemCount: mine.length, topics: Object.groupBy ? Object.fromEntries(Object.entries(Object.groupBy(mine, (p) => p.topic)).map(([k, v]) => [k, v.length])) : {} } : null;
    all = all.filter((p) => mine.includes(p)).sort((a, b) => b.f[company] - a.f[company]).map((p) => ({ ...p, askedOften: p.f[company] }));
  }
  return { items: all.slice(0, limit), total: all.length, page: 1, limit, totalPages: 1, company: about };
});

beforeEach(() => {
  ask.mockClear();
  vi.spyOn(endpoints, 'problems').mockImplementation(ask);
  vi.spyOn(endpoints, 'me').mockResolvedValue(null);
  vi.spyOn(endpoints, 'daily').mockResolvedValue(null);
  vi.spyOn(endpoints, 'companies').mockResolvedValue([{ ...G, count: 2 }, { ...A, count: 2 }]);
  vi.spyOn(endpoints, 'categories').mockResolvedValue([{ name: 'Array', totalProblems: 3 }, { name: 'Graph', totalProblems: 1 }]);
  Element.prototype.scrollIntoView = vi.fn();
});
const wrap = (router) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><RouterProvider router={router} /></QueryClientProvider>);
const open = (url = '/problems') => {
  const router = createMemoryRouter([{ path: '/problems', element: <ProblemsPage /> }, { path: '*', element: <p>elsewhere</p> }], { initialEntries: [url] });
  wrap(router);
  return router;
};
const items = async () => within(await screen.findByRole('list', { name: 'Problems' })).getAllByRole('listitem');
const titles = async () => (await items()).map((li) => within(li).getByRole('link', { name: BANK.map((p) => p.title).find((t) => li.textContent.includes(t)) }).textContent);

describe('questions of one company', () => {
  it('opens on the Problems page, sorted by how often that company asks', async () => {
    const router = open();
    expect(await titles()).toHaveLength(4);
    fireEvent.click(await within(screen.getByRole('region', { name: 'Prepare by company' })).findByRole('link', { name: /^Google/ }));
    await waitFor(async () => expect(await titles()).toEqual(['Google only', 'Both']));
    expect(router.state.location.pathname + router.state.location.search).toBe('/problems?company=google');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Google');
    expect((await items())[0].textContent).toContain('Very often');
    expect((await items())[1].textContent).toContain('Sometimes');
    fireEvent.click(screen.getByRole('link', { name: 'All problems' }));
    await waitFor(async () => expect(await titles()).toHaveLength(4));
  });

  it('starts with the most asked question that is not solved, and shows one thing at a time', async () => {
    open('/problems?company=amazon');
    expect(await screen.findByRole('link', { name: 'Start practising' })).toHaveAttribute('href', '/problems/Both');
    // the lists for everybody else stay on the Problems page
    expect(screen.queryByRole('region', { name: 'Prepare by company' })).toBeNull();
    const [both, like] = await items();
    expect(both.textContent).not.toContain('Similar question');
    expect(like.textContent).toContain('Similar question');
    expect(within(both).getAllByRole('link')).toHaveLength(1);
  });

  it('keeps the company when another filter is set and cleared', async () => {
    const router = open('/problems?company=amazon');
    await waitFor(async () => expect(await titles()).toEqual(['Both', 'Like one']));
    fireEvent.click(await screen.findByRole('button', { name: /^Graph/ }));
    await waitFor(async () => expect(await titles()).toEqual(['Like one']));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await waitFor(() => expect(router.state.location.search).toBe('?company=amazon'));
  });

  it('says so when nobody reported anything from a company', async () => {
    open('/problems?company=acme-labs');
    expect(await screen.findByText('Nobody has reported a question from Acme Labs yet.')).toBeTruthy();
  });
});

describe('company marks', () => {
  it('says where a question is asked most, and never claims more than was reported', async () => {
    open();
    const text = (await items()).map((li) => li.textContent);
    expect(text[0]).toContain('Asked most at Amazon, Google and 7 more');
    expect(text[2]).toContain('Similar to a question asked at Amazon');
    expect(text[3]).toContain('No company reports yet');
  });

  it('on a question, a similar topic is not shown as having asked it', async () => {
    const answer = vi.spyOn(endpoints, 'problemCompanies').mockResolvedValue({ companies: [], match: null, top: [], related: { topic: 'Array', difficulty: 'Easy', companies: [G] } });
    wrap(createMemoryRouter([{ path: '*', element: <AskedAt problemId="Nobody" /> }]));
    expect(await screen.findByText('No company reports yet')).toBeTruthy();
    expect(screen.queryByText('Mostly asked at')).toBeNull();
    answer.mockResolvedValue({ companies: [{ ...G, frequency: 40 }, { ...A, frequency: 90 }], match: 'same', top: [A], related: null });
    wrap(createMemoryRouter([{ path: '*', element: <AskedAt problemId="Both" /> }]));
    expect(await screen.findByText('Mostly asked at')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'and at 1 more company' })).toBeTruthy();
  });

  it('finds the logo and the company page behind another spelling', () => {
    expect(askedCompany({ slug: 'walmart-labs', name: 'Walmart Labs' })).toMatchObject({ logo: 'walmart', track: 'walmart' });
    expect(askedCompany({ slug: 'bloomberg', name: 'Bloomberg' })).toEqual({ slug: 'bloomberg', name: 'Bloomberg', logo: 'bloomberg', track: null });
    expect(askedCompany(X).logo).toBeNull();
  });
});
