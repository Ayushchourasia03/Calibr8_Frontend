import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { friendlyMessage } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { ToastProvider } from '@/components/ui';
import { ResultPage } from '@/features/attempts/ResultPage';
import { drafts, setLocalUser } from '@/lib/localData';
import { startSession } from '@/lib/session';
import { contentSecurityPolicy } from '../../build/csp';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('Content Security Policy', () => {
  it('allows the inline script as the browser reads it, whatever line endings the build machine uses', () => {
    const code = '\n  var a = 1;\n  var b = 2;\n';
    const html = `<html><script>${code}</script></html>`;
    const policy = contentSecurityPolicy(html);
    expect(policy).toContain(createHash('sha256').update(code).digest('base64'));
    expect(contentSecurityPolicy(html.replace(/\n/g, '\r\n'))).toBe(policy);
  });
});

describe('server messages', () => {
  it('explain a busy judge and a busy sign-in', () => {
    expect(friendlyMessage(503, 'JUDGE_BUSY', 'x')).toMatch(/judge is busy/);
    expect(friendlyMessage(503, 'AUTH_BUSY', 'x')).toMatch(/Sign-in is busy/);
  });
  it('keep internal wording out of the page', () => {
    expect(friendlyMessage(503, 'GITHUB_PROJECTS_NOT_READY', 'Regenerate Prisma Client')).toBe('The server had a problem. Please try again.');
  });
});

describe('problem detail', () => {
  it('finds its own list row when the title is also a tag', async () => {
    const row = (slug, title) => ({ slug, title, tags: ['Binary Search'], topic: 'Array', topicSlug: 'array', difficulty: 'EASY', acceptanceRate: 40, isSolved: slug === 'binary-search' });
    const rows = [...Array.from({ length: 120 }, (_, i) => row(`other-${i}`, `Other ${i}`)), row('binary-search', 'Binary Search')];
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      const u = new URL(url, 'http://localhost');
      if (u.pathname === '/api/problems/binary-search') return json({ data: { slug: 'binary-search', title: 'Binary Search', difficulty: 'EASY', tags: ['Binary Search'] } });
      const q = u.searchParams.get('search').toLowerCase();
      return json({ data: rows.filter((r) => [r.title, r.slug, ...r.tags].some((v) => v.toLowerCase().includes(q))).slice(0, Number(u.searchParams.get('limit'))) });
    }));
    const p = await endpoints.problem('binary-search');
    expect(p).toMatchObject({ solved: true, acceptance: 0.4, topic: { slug: 'array', name: 'Array' } });
  });
});

describe('leaving an account', () => {
  it.each([['sign out everywhere', () => endpoints.logoutAll()], ['delete account', () => endpoints.deleteAccount('pw')]])('%s ends the draft scope too', async (_, leave) => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ success: true })));
    setLocalUser('u1');
    startSession({ token: 't' });
    drafts.set('two-sum', 'Java', 'private code');
    await leave();
    expect(drafts.get('two-sum', 'Java')).toBeNull();
  });
});

describe('result page', () => {
  it('says there is no result yet when nothing was submitted', () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ data: [] })));
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/problems/two-sum/result']}>
            <Routes><Route path="/problems/:problemId/result" element={<ResultPage />} /></Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('heading', { name: 'No result yet' })).toBeInTheDocument();
  });
});
