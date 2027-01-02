import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/ui';
import { TodayPage } from '@/features/today';

vi.mock('@/api/hooks', async (original) => ({
  ...(await original()),
  useMe: () => ({ data: { firstName: 'Asha', rating: 1184, score: 10, coins: 5, freezes: 0, longestStreak: 3 } }),
  useDaily: () => ({ data: { title: 'Two Sum', problemId: 'two-sum', topic: 'Array', difficulty: 'easy', history: [], istDate: '2027-01-02' }, isPending: false }),
  useTopics: () => ({ data: [{ slug: 'arrays', name: 'Arrays', level: 'easy', health: 'good', rating: 1100 }] }),
  useRevision: () => ({ data: { queue: [] } }),
}));
vi.mock('@/features/today/DailyPractice', () => ({ DailyPractice: () => null, useDailyCs: () => {} }));

it('has one place for your levels, and it opens the level picker', () => {
  render(<QueryClientProvider client={new QueryClient()}><ToastProvider><MemoryRouter><TodayPage /></MemoryRouter></ToastProvider></QueryClientProvider>);
  expect(screen.getAllByText('Your levels')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  expect(screen.getByText(/Pick a level for each topic/)).toBeInTheDocument();
});
