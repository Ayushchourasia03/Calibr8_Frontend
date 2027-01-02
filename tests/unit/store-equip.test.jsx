import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { endpoints } from '@/api/endpoints';
import { ToastProvider } from '@/components/ui';
import { StorePage } from '@/features/store/StorePage';
import { ThemeProvider } from '@/theme/ThemeProvider';

vi.mock('@/hooks', async (original) => ({ ...(await original()), useSignInGate: () => (fn) => fn }));

let applied;
const theme = (id, name) => ({ id, name, coins: 200, owned: true, applied: applied === id, note: '', previewColor: '#777777' });
const store = () => ({ themes: [theme('default', 'Monochrome'), theme('frost', 'Frost'), theme('orbit', 'Orbit')], editorLooks: [], avatars: [], dryRuns: [], coinPacks: [], purchases: [], coins: 900, ledger: [] });
const look = () => document.documentElement.dataset.skin ?? 'default';
const later = () => { let done; const promise = new Promise((ok, no) => { done = { ok, no }; }); return { promise, ...done }; };

beforeEach(async () => {
  applied = 'default';
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(endpoints, 'store').mockImplementation(async () => store());
  vi.spyOn(endpoints, 'me').mockResolvedValue({ id: 'u1', name: 'A', coins: 900 });
  const router = createMemoryRouter([{ path: '*', element: <StorePage /> }]);
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ThemeProvider><ToastProvider><RouterProvider router={router} /></ToastProvider></ThemeProvider></QueryClientProvider>);
  await screen.findByText('Frost');
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const equipButtons = () => screen.getAllByRole('button', { name: 'Equip' });
const names = () => screen.getByText('Equipped').closest('[class*="card"], li, article');

describe('equipping a theme', () => {
  it('changes the look at once, before the server has answered', async () => {
    const save = later();
    vi.spyOn(endpoints, 'applyTheme').mockReturnValue(save.promise);
    fireEvent.click(equipButtons()[0]);
    await waitFor(() => expect(look()).toBe('frost'));
    await waitFor(() => expect(within(names()).getByText('Frost')).toBeTruthy());
    applied = 'frost';
    await act(async () => save.ok({ activeTheme: 'frost' }));
    expect(look()).toBe('frost');
  });

  it('puts the saved theme back, with the reason, when the save fails', async () => {
    const save = later();
    vi.spyOn(endpoints, 'applyTheme').mockReturnValue(save.promise);
    fireEvent.click(equipButtons()[0]);
    await waitFor(() => expect(look()).toBe('frost'));
    await act(async () => save.no(new Error('The server is busy.')));
    await waitFor(() => expect(look()).toBe('default'));
    expect(await screen.findByText(/could not be saved\. The server is busy\./)).toBeTruthy();
  });

  it('saves quick choices one after another and keeps the last', async () => {
    const saves = [];
    vi.spyOn(endpoints, 'applyTheme').mockImplementation((slug) => { const s = later(); saves.push({ slug, ...s }); return s.promise; });
    fireEvent.click(equipButtons()[0]);
    await waitFor(() => expect(look()).toBe('frost'));
    fireEvent.click(equipButtons()[1]); // Monochrome is offered again now, then Orbit
    await waitFor(() => expect(look()).toBe('orbit'));
    expect(saves.map((s) => s.slug)).toEqual(['frost']);
    await act(async () => saves[0].no(new Error('no')));
    await waitFor(() => expect(saves.map((s) => s.slug)).toEqual(['frost', 'orbit']));
    applied = 'orbit';
    await act(async () => saves[1].ok({}));
    expect(look()).toBe('orbit');
  });
});
