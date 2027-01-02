import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { endpoints } from '@/api/endpoints';
import { StudySubjectPage, StudyTopicPage } from '@/features/study';
import { lastLesson, lessons } from '@/lib/localData';
import { headingId, outline, withoutTitle } from '@/lib/outline';

const CHAPTERS = [
  { id: 'c1', name: 'Introduction To System Design', topics: [{ id: 't1', slug: 'foundations', name: 'System Design Foundations' }] },
  { id: 'c2', name: 'Databases At Scale', topics: [{ id: 't2', slug: 'cap', name: 'The CAP Theorem' }, { id: 't3', slug: 'sharding', name: 'Replication & Sharding' }] },
  { id: 'c3', name: 'Caching', topics: [{ id: 't4', slug: 'caching', name: 'Caching Strategies' }] },
  { id: 'c4', name: 'Not written yet', topics: [] },
];
const named = Object.fromEntries(CHAPTERS.flatMap((c) => c.topics).map((t) => [t.slug, t]));
const subject = (chapters = CHAPTERS) => ({ slug: 'system-design', name: 'System Design', chapters });

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(endpoints, 'me').mockResolvedValue({ id: 'u1' });
  vi.spyOn(endpoints, 'studySubjects').mockResolvedValue([{ slug: 'system-design', name: 'System Design' }, { slug: 'os', name: 'Operating Systems' }]);
  vi.spyOn(endpoints, 'studySubject').mockResolvedValue(subject());
  vi.spyOn(endpoints, 'studyTopic').mockImplementation(async (slug) => ({ ...named[slug], content: `# ${named[slug].name}\n\n## 1. First part\n\nText of ${slug}.\n\n## 2. Second part\n\nMore.`, mcqs: [{ id: 'm1', question: 'Which one?', options: ['This', 'That'] }] }));
});

const open = (url) => {
  const router = createMemoryRouter([{ path: '/study/:subject', element: <StudySubjectPage /> }, { path: '/study/:subject/:topic', element: <StudyTopicPage /> }], { initialEntries: [url] });
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><RouterProvider router={router} /></QueryClientProvider>);
  return router;
};
const contents = async () => within(await screen.findByRole('navigation', { name: 'System Design lessons' }));
const title = (name) => screen.findByRole('heading', { level: 1, name });

describe('lesson outline', () => {
  it('lists the main sections, not code or smaller headings', () => {
    const text = '# Title\n\n## 1. **Big** idea\n\n```sh\n## not a heading\n```\n\n### Detail\n\n## `SELECT` order\n';
    expect(outline(text)).toEqual([{ id: '1-big-idea', label: 'Big idea' }, { id: 'select-order', label: 'SELECT order' }]);
    expect(headingId('1. **Big** idea')).toBe('1-big-idea');
    expect(withoutTitle(text)).toMatch(/^## 1\./);
    expect(withoutTitle('## Starts here')).toBe('## Starts here');
  });
});

describe('reading a subject', () => {
  it('opens the first lesson straight away, with every lesson beside it', async () => {
    const router = open('/study/system-design');
    await title('System Design Foundations');
    expect(router.state.location.pathname).toBe('/study/system-design/foundations');
    const links = (await contents()).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['1Introduction to System Design', 'The CAP Theorem', 'Replication & Sharding', '3Caching']);
    expect(links[0]).toHaveAttribute('aria-current', 'page');
    expect((await contents()).getByText('Databases at Scale')).toBeInTheDocument();
  });

  it('moves between lessons from the list without closing it, and comes back to the last one', async () => {
    const router = open('/study/system-design/foundations');
    const list = await screen.findByRole('navigation', { name: 'System Design lessons' });
    fireEvent.click(await within(list).findByRole('link', { name: 'Replication & Sharding' }));
    await title('Replication & Sharding');
    expect(list).toBeInTheDocument(); // the same list, not a new one
    await waitFor(() => expect(lastLesson.get('system-design')).toBe('sharding'));
    expect(within(screen.getByRole('navigation', { name: 'Next and previous' })).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/study/system-design/cap', '/study/system-design/caching']);
    await router.navigate('/study/system-design');
    await waitFor(() => expect(router.state.location.pathname).toBe('/study/system-design/sharding'));
  });

  it('still lists the lessons when the server leaves them out of the subject', async () => {
    endpoints.studySubject.mockResolvedValue(subject(CHAPTERS.map(({ topics: _topics, ...c }) => c)));
    const ask = vi.spyOn(endpoints, 'studyChapterTopics').mockImplementation(async (id) => CHAPTERS.find((c) => c.id === id).topics);
    open('/study/system-design/cap');
    await title('The CAP Theorem');
    await waitFor(async () => expect((await contents()).getAllByRole('link')).toHaveLength(4));
    expect(ask).toHaveBeenCalledTimes(4);
  });

  it('shows the lesson even when the list does not load', async () => {
    endpoints.studySubject.mockRejectedValue(new Error('offline'));
    open('/study/system-design/cap');
    await title('The CAP Theorem');
    expect(await screen.findByText(/list of lessons did not load/)).toBeInTheDocument();
  });

  it('ticks a lesson in the list as soon as its check is passed', async () => {
    vi.spyOn(endpoints, 'studySubmit').mockResolvedValue({ score: 1, answered: 1, result: [{ mcqId: 'm1', correctIndex: 0, isCorrect: true }] });
    open('/study/system-design/caching');
    fireEvent.click(await screen.findByRole('radio', { name: /This/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Check my answers' }));
    expect(await (await contents()).findByRole('img', { name: 'Check passed' })).toBeInTheDocument();
    expect(lessons.passed('caching')).toBe(true);
    expect(screen.getByText('1 check passed')).toBeInTheDocument();
  });

  it('hides the list and remembers it', async () => {
    open('/study/system-design/cap');
    await title('The CAP Theorem');
    fireEvent.click(screen.getByRole('button', { name: 'Hide contents' }));
    expect(screen.queryByRole('navigation', { name: 'System Design lessons' })).toBeNull();
    expect(document.activeElement).toHaveTextContent('Contents');
    fireEvent.click(document.activeElement);
    expect(await contents()).toBeTruthy();
  });
});
