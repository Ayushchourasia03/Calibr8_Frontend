import { readFileSync } from 'node:fs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { contentSecurityPolicy } from '../../build/csp';
import { CodeView, Markdown } from '@/components/ui';
import { CODING_TOPICS } from '@/config';
import { TOPIC_VIDEOS, hasTopicLesson } from '@/content/topics';
import { TopicPage } from '@/features/learning/TopicPage';
import { VideoSpace } from '@/features/learning/lesson/VideoSpace';
import { CODE_LANGS, parseLesson, readingMinutes, youtubeId } from '@/lib/lesson';
import { topicLessons } from '@/lib/localData';

const bank = vi.hoisted(() => [
  { id: 'merge-k', slug: 'merge-k', number: 1, title: 'Merge k lists', topic: 'Heap', topicSlug: 'heap', tags: ['Heap'], difficulty: 'hard', points: 25, status: 'todo', companies: [], companyCount: 0 },
  { id: 'kth-largest-element-in-an-array', number: 2, title: 'Kth largest element', topic: 'Heap', topicSlug: 'heap', tags: ['Heap'], difficulty: 'medium', points: 15, status: 'todo', companies: [], companyCount: 0 },
  { id: 'add-digits', number: 3, title: 'Add digits', topic: 'Math', topicSlug: 'math', tags: [], difficulty: 'easy', points: 10, status: 'todo', companies: [], companyCount: 0 },
]);
vi.mock('@/api/hooks', async (original) => ({
  ...(await original()),
  useMe: () => ({ data: { preferredLanguage: 'Java' } }),
  useCategories: () => ({ data: [{ slug: 'heap', name: 'Heap' }, { slug: 'math', name: 'Math' }], isPending: false }),
  useAllProblems: () => ({ data: { items: bank }, isPending: false }),
  useDaily: () => ({ data: null, isPending: false }),
}));

const source = (slug) => readFileSync(`src/content/topics/${slug}.md`, 'utf8');
const open = (path) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[path]}><Routes><Route path="/library/:topic" element={<TopicPage />} /></Routes></MemoryRouter>
  </QueryClientProvider>,
);

beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });

describe.each(CODING_TOPICS.map((t) => t.slug))('the %s lesson', (slug) => {
  const blocks = parseLesson(source(slug));
  const of = (type) => blocks.filter((b) => b.type === type);

  it('has theory, pictures, programs, questions to try and room for videos', () => {
    expect(hasTopicLesson(slug)).toBe(true);
    expect(readingMinutes(blocks)).toBeGreaterThanOrEqual(5);
    expect(source(slug).match(/^## /gm).length).toBeGreaterThanOrEqual(6);
    for (const type of ['steps', 'practice']) expect(of(type).length).toBeGreaterThan(0);
    expect(TOPIC_VIDEOS[slug].length).toBeGreaterThan(0);
    for (const v of TOPIC_VIDEOS[slug]) expect(v).toMatchObject({ title: expect.stringMatching(/\S/), about: expect.stringMatching(/\S/) });
  });
  it('shows every program in every language, with what it prints', () => {
    expect(of('code').length).toBeGreaterThanOrEqual(3);
    for (const b of of('code')) {
      expect(Object.keys(b.code).sort()).toEqual(Object.keys(CODE_LANGS).sort());
      expect(b.output).toMatch(/\S/);
    }
  });
  it('points its step markers at cells that exist', () => {
    for (const s of of('steps').flatMap((b) => b.steps)) {
      expect(s.caption).toMatch(/\S/);
      const cells = s.rows[0].cells.filter((c) => !c.arrow).length;
      for (const index of Object.keys(s.at)) expect(Number(index)).toBeLessThan(cells);
    }
  });
  it('ends with questions that have exactly one right answer and a reason', () => {
    const [{ questions }] = of('quiz');
    expect(questions).toHaveLength(4);
    for (const q of questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.right).toBeGreaterThanOrEqual(0);
      expect(q.why).toMatch(/\S/);
    }
    expect(source(slug).match(/^- \[x\]/gm)).toHaveLength(4);
  });
});

describe('topic page', () => {
  it('opens on the lesson, in the language the student codes in, with videos first', async () => {
    open('/library/heaps');
    expect(await screen.findByRole('heading', { name: 'Always know the smallest' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Watch first' })).toBeInTheDocument();
    expect(screen.getAllByText('Video coming soon')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Java' })[0]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getAllByRole('button', { name: 'Python' })[0]);
    for (const b of screen.getAllByRole('button', { name: 'Python' })) expect(b).toHaveAttribute('aria-pressed', 'true');
    // the questions that follow are real ones, easiest first
    const practise = document.getElementById('practise');
    expect(within(practise).getAllByRole('link').map((a) => a.textContent).filter((t) => !t.startsWith('All'))).toEqual(['Kth largest element', 'Merge k lists']);
  });
  it('ticks the lesson off once every answer is right, and not before', async () => {
    open('/library/heaps');
    await screen.findByText('Check yourself', { selector: 'h2' });
    const { questions } = parseLesson(source('heaps')).find((b) => b.type === 'quiz');
    const sets = within(document.getElementById('check')).getAllByRole('group');
    const press = (i, option) => fireEvent.click(within(sets[i]).getAllByRole('button')[option]);
    press(0, (questions[0].right + 1) % 3);
    expect(within(sets[0]).getByText('Not this one. Try another.')).toBeInTheDocument();
    questions.forEach((q, i) => { expect(topicLessons.done('heaps')).toBe(false); press(i, q.right); });
    expect(topicLessons.done('heaps')).toBe(true);
    expect(screen.getByText('Lesson done')).toBeInTheDocument();
    expect(screen.getAllByText('1 done').length).toBeGreaterThan(0);
  });
  it('keeps the full list of problems under Practise', async () => {
    open('/library/heaps?view=practice');
    expect(await screen.findByRole('list', { name: 'Heaps problems' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Watch first' })).toBeNull();
  });
  it('sends a topic of the problem set to the lesson that covers it', async () => {
    open('/library/heap');
    expect(await screen.findByRole('heading', { name: 'Always know the smallest' })).toBeInTheDocument();
  });
  it('shows a topic without a lesson as a list of problems', async () => {
    open('/library/math');
    expect(await screen.findByRole('list', { name: 'Math problems' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Ways to study' })).toBeNull();
  });
});

describe('lesson videos', () => {
  const yt = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
  it('reads every usual YouTube address', () => {
    for (const a of [yt, 'https://youtu.be/dQw4w9WgXcQ?t=3', 'https://www.youtube.com/watch?list=x&v=dQw4w9WgXcQ', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'https://youtube.com/shorts/dQw4w9WgXcQ']) expect(youtubeId(a)).toBe('dQw4w9WgXcQ');
    expect(youtubeId('https://cdn.example.com/a.mp4')).toBeUndefined();
    expect(youtubeId('')).toBeUndefined();
  });
  it('plays a YouTube link or a file as soon as its address is there', () => {
    render(<VideoSpace videos={[{ title: 'One', about: 'a', src: yt }, { title: 'Two', about: 'b', src: '/videos/two.mp4' }, { title: 'Three', about: 'c', src: '' }]} />);
    expect(screen.getByTitle('One').src).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
    fireEvent.click(screen.getByRole('button', { name: 'Two' }));
    expect(screen.getByLabelText('Two')).toHaveAttribute('src', '/videos/two.mp4');
    fireEvent.click(screen.getByRole('button', { name: /Three/ }));
    expect(screen.getByText('Video coming soon')).toBeInTheDocument();
  });
  it('lets the built page load exactly the sites the videos come from', () => {
    const rules = (videos) => Object.fromEntries(contentSecurityPolicy('<html></html>', '/api', videos).split('; ').map((r) => [r.split(' ')[0], r]));
    const none = rules({ a: [{ src: '' }, { src: '/videos/a.mp4' }] });
    expect(none['frame-src']).toBe("frame-src 'self'");
    expect(none['media-src']).toBe("media-src 'self' blob:");
    const some = rules({ a: [{ src: yt }], b: [{ src: 'https://cdn.example.com/x/a.mp4' }, { src: 'https://cdn.example.com/b.mp4' }] });
    expect(some['frame-src']).toBe("frame-src 'self' https://www.youtube-nocookie.com");
    expect(some['media-src']).toBe("media-src 'self' blob: https://cdn.example.com");
  });
});

describe('lesson text', () => {
  it('shows code inside bold text and a bar inside a table cell', () => {
    const { container } = render(<Markdown text={'**`%` gives the remainder.** Yes.\n\n| Do | Write |\n|---|---|\n| Switch on | `x \\| 1` |'} />);
    expect(container.querySelector('strong code')).toHaveTextContent('%');
    expect([...container.querySelectorAll('td')].map((c) => c.textContent)).toEqual(['Switch on', 'x | 1']);
  });
  it('does not take whole-number division in Python for a comment', () => {
    const line = 'mid = (lo + hi) // 2  # middle';
    const { container, rerender } = render(<CodeView code={line} lang="python" />);
    expect(container.querySelector('.tok-com')).toHaveTextContent(/^# middle$/);
    expect(container.querySelector('.ln')).toHaveTextContent('mid = (lo + hi) // 2 # middle');
    rerender(<CodeView code="int a = 2; // two" lang="cpp" />);
    expect(container.querySelector('.tok-com')).toHaveTextContent('// two');
  });
});
