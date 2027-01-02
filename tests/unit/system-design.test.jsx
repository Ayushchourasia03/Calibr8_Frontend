import { readFileSync, readdirSync } from 'node:fs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CASE_STUDIES, DESIGN_LESSONS, DESIGN_MOVED, DESIGN_PARTS } from '@/content/system-design';
import { DesignLessonPage, DesignStartPage, LibraryPage } from '@/features/learning';
import { PARTS, describeDiagram, frameAt, layoutDiagram, parseDiagram, wrapLabel } from '@/lib/diagram';
import { estimate, shortBytes, shortNumber } from '@/lib/estimate';
import { CODE_LANGS, parseLesson, readingMinutes } from '@/lib/lesson';
import { designLessons, lastLesson } from '@/lib/localData';
import { headingId } from '@/lib/outline';
import { RichText } from '@/components/ui';
import { scrolledPercent } from '@/lib/progress';

vi.mock('@/api/hooks', async (original) => ({
  ...(await original()),
  useMe: () => ({ data: { preferredLanguage: 'Java' } }),
  useAllProblems: () => ({ data: { items: [] }, isPending: false }),
  useStudySubjects: () => ({ data: [{ slug: 'os', name: 'Operating Systems', description: 'Processes' }, { slug: 'system-design', name: 'System Design', description: 'Old text' }], isPending: false }),
}));

const source = (slug) => readFileSync(`src/content/system-design/${slug}.md`, 'utf8');

/** Everything that would make a drawing wrong or ugly, on computers and on phones. */
function faults(d) {
  const out = [];
  const cells = d.cols.flat().filter(Boolean);
  const ids = cells.map((c) => c.id);
  if (new Set(ids).size !== ids.length) out.push('a box appears twice');
  if (d.cols.length > 5 || d.cols.some((c) => c.length > 3)) out.push('too many boxes for a phone');
  if (d.cols.some((c) => c.every((x) => !x))) out.push('a column that cannot be read');
  for (const c of cells) {
    if (!PARTS.includes(c.kind)) out.push(`${c.id} has the unknown kind ${c.kind}`);
    if (wrapLabel(c.label).some((l) => l.length > 13)) out.push(`the label "${c.label}" is too long`);
  }
  for (const e of d.edges) for (const end of [e.from, e.to]) if (!ids.includes(end)) out.push(`an arrow to nowhere: ${end}`);
  if (!d.frames.length && !d.note) out.push('no explanation');
  for (const [i, f] of d.frames.entries()) {
    if (!f.text.trim()) out.push(`step ${i + 1} says nothing`);
    for (const id of f.ids) if (!ids.includes(id)) out.push(`step ${i + 1} names ${id}, which is not drawn`);
    for (const g of [...f.gone, ...f.back]) if (g.includes('>') ? !d.edges.some((e) => `${e.from}>${e.to}` === g) : !ids.includes(g)) out.push(`step ${i + 1} removes ${g}, which is not drawn`);
    if (!d.grows && f.ids.length > 1 && frameAt(d, i).path.length !== f.ids.length - 1) out.push(`step ${i + 1} walks where no arrow is: ${f.ids.join(' ')}`);
  }
  for (const down of [false, true]) {
    const { boxes, wires } = layoutDiagram(d, down);
    for (const at of d.grows ? d.frames.keys() : [0]) {
      const { shown, cut } = frameAt(d, at);
      for (const w of wires.filter((x) => shown.has(x.from) && shown.has(x.to) && !cut.includes(`${x.from}>${x.to}`))) {
        const [p, c1, c2, q] = w.points;
        for (const b of boxes.filter((x) => shown.has(x.id) && x.id !== w.from && x.id !== w.to)) {
          const inside = Array.from({ length: 41 }, (_, i) => i / 40).some((t) => {
            const [x, y] = [0, 1].map((k) => (1 - t) ** 3 * p[k] + 3 * (1 - t) ** 2 * t * c1[k] + 3 * (1 - t) * t ** 2 * c2[k] + t ** 3 * q[k]);
            return x > b.x - 2 && x < b.x + b.w + 2 && y > b.y - 2 && y < b.y + b.h + 2;
          });
          if (inside) out.push(`${down ? 'phone' : 'computer'}: the arrow ${w.from} > ${w.to} runs through ${b.id}`);
        }
      }
    }
  }
  return out;
}

describe('the course', () => {
  it('has a file for every lesson and a lesson for every file', () => {
    const files = readdirSync('src/content/system-design').filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
    expect(files.sort()).toEqual(DESIGN_LESSONS.map((l) => l.slug).sort());
    expect(DESIGN_LESSONS).toHaveLength(35);
    expect(CASE_STUDIES).toBe(16);
  });
  it('sends every earlier address to a lesson that exists', () => {
    expect(Object.keys(DESIGN_MOVED)).toHaveLength(24);
    for (const [old, now] of Object.entries(DESIGN_MOVED)) {
      expect(DESIGN_LESSONS.some((l) => l.slug === now), old).toBe(true);
      expect(DESIGN_LESSONS.some((l) => l.slug === old), old).toBe(false);
    }
  });
});

describe.each(DESIGN_LESSONS.map((l) => l.slug))('the %s lesson', (slug) => {
  const blocks = parseLesson(source(slug));
  const of = (type) => blocks.filter((b) => b.type === type);

  it('teaches with text, drawings, examples and questions to think about', () => {
    expect(readingMinutes(blocks)).toBeGreaterThanOrEqual(5);
    const heads = [...source(slug).matchAll(/^## (.+)$/gm)].map(([, h]) => headingId(h));
    expect(heads.length).toBeGreaterThanOrEqual(6);
    expect(new Set(heads).size).toBe(heads.length);
    expect(of('case').length + of('think').length).toBeGreaterThanOrEqual(3);
    if (!['estimation', 'interview', 'mini-cases'].includes(slug)) expect(of('diagram').length).toBeGreaterThan(0);
    for (const b of of('case')) { expect(b.title).toMatch(/\S/); expect(b.text.length).toBeGreaterThan(80); if (b.real) expect(b.source?.url).toMatch(/^https:/); }
    for (const b of of('think')) { expect(b.question).toMatch(/[?.]$/); expect(b.answer.length).toBeGreaterThan(60); }
    for (const b of of('calc')) for (const k of ['people', 'write', 'read', 'bytes', 'years']) expect(b[k].value).toBeGreaterThan(0);
  });
  it('draws only what can be drawn, on computers and phones', () => {
    for (const { diagram } of of('diagram')) expect(faults(diagram)).toEqual([]);
  });
  it('closes with four questions that have one right answer and a reason', () => {
    const [{ questions }, ...more] = of('quiz');
    expect(more).toHaveLength(0);
    expect(blocks.at(-1).type).toBe('quiz');
    expect(questions).toHaveLength(4);
    expect(source(slug).match(/^- \[x\]/gm)).toHaveLength(4);
    expect(new Set(questions.map((q) => q.right)).size).toBeGreaterThan(1);
    for (const q of questions) {
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.why).toMatch(/\S/);
    }
  });
  it('shows its programs in every language, and step markers that fit', () => {
    for (const b of of('code')) { expect(Object.keys(b.code).sort()).toEqual(Object.keys(CODE_LANGS).sort()); expect(b.output).toMatch(/\S/); }
    for (const s of of('steps').flatMap((b) => b.steps)) {
      expect(s.caption).toMatch(/\S/);
      // a row name that is not recognised would be drawn as a cell: "1080p:"
      expect(JSON.stringify(s.rows.map((r) => r.cells))).not.toMatch(/\w:"/);
      for (const index of Object.keys(s.at)) expect(Number(index)).toBeLessThan(s.rows[0].cells.filter((c) => !c.arrow).length);
    }
  });
});

describe('drawings', () => {
  const walk = parseDiagram(['col a:client Phone', 'col b:server Server', 'col c:data Database', 'a > b > c', 'step a b : Ask.', 'step c b : Answer.']);
  const grow = parseDiagram(['col a:client Phone', 'col b:balance Load balancer', 'col c:server Server', 'a > c', 'a > b ~> c', 'new a c : First.', 'new b -a>c : Then.']);
  it('follows arrows in both directions', () => {
    expect(walk.edges).toEqual([{ from: 'a', to: 'b', kind: 'ask' }, { from: 'b', to: 'c', kind: 'ask' }]);
    expect(frameAt(walk, 0).path).toEqual([{ index: 0, back: false }]);
    expect(frameAt(walk, 1).path).toEqual([{ index: 1, back: true }]);
    expect(describeDiagram(walk)).toBe('Drawing. Phone to Server; Server to Database.');
  });
  it('builds up part by part, and takes away what is replaced', () => {
    expect([...frameAt(grow, 0).shown]).toEqual(['a', 'c']);
    expect(frameAt(grow, 1)).toMatchObject({ cut: ['a>c'], path: [] });
    expect([...frameAt(grow, 1).on]).toEqual(['b']);
  });
  it('can hide an arrow and bring it back', () => {
    const d = parseDiagram(['col a:client A', 'col b:server B', 'a > b', 'new a b -a>b : Cut off.', 'new a>b : Together again.']);
    expect([0, 1].map((at) => frameAt(d, at).cut)).toEqual([['a>b'], []]);
  });
  it('notices an arrow that runs through a box', () => {
    expect(faults(parseDiagram(['col a:client A', 'col b:server B', 'col c:data C', 'a > b > c', 'a > c', 'note x'])).join()).toContain('a > c runs through b');
  });
});

describe('the traffic calculator', () => {
  it('does the sums of the estimation lesson', () => {
    const r = estimate({ people: 10_000_000, write: 0.2, read: 60, bytes: 300_000, years: 5 });
    expect(shortNumber(r.peakWrites)).toBe('69.4');
    expect(shortNumber(r.peakReads)).toBe('20,800');
    expect([r.daily, r.total, r.out].map(shortBytes)).toEqual(['600 GB', '1.1 PB', '6.25 GB']);
    expect([shortNumber(0), shortNumber(12_400_000), shortBytes(200)]).toEqual(['0', '12.4 million', '200 bytes']);
  });
});

describe('text in lessons', () => {
  it('shows emphasis, and leaves products and pointers alone', () => {
    const { container } = render(<RichText text="*Cures:* set a **short** limit, 2*width*height, int *a, int *b, a * b * c" />);
    expect(container.querySelectorAll('em')).toHaveLength(1);
    expect(container).toHaveTextContent('Cures: set a short limit, 2*width*height, int *a, int *b, a * b * c');
  });
  it('has no stray asterisks in any lesson', () => {
    for (const { slug } of DESIGN_LESSONS) {
      const text = JSON.stringify(parseLesson(source(slug)).filter((b) => b.type !== 'code')).replace(/`[^`]*`/g, '').replace(/\*\*[^*]+\*\*/g, '').replace(/\*[A-Za-z][^*\n]*[^*\s]\*(?!\w)/g, '');
      expect(text, slug).not.toContain('*');
    }
  });
});

describe('the reading scale', () => {
  it('goes from 0 at the top to 100 at the end of the lesson, and stays there', () => {
    const at = (scrolled) => scrolledPercent({ scrolled, end: 5000, screen: 1000 });
    expect([0, 1000, 2000, 4000, 4600].map(at)).toEqual([0, 25, 50, 100, 100]);
  });
  it('is never below 0, and full for a lesson that fits on the screen', () => {
    expect(scrolledPercent({ scrolled: -80, end: 5000, screen: 1000 })).toBe(0);
    expect(scrolledPercent({ scrolled: 0, end: 900, screen: 1000 })).toBe(100);
  });
});

describe('reading the course', () => {
  beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
  const open = (url) => {
    const router = createMemoryRouter([{ path: '/study/system-design', element: <DesignStartPage /> }, { path: '/study/system-design/:lesson', element: <DesignLessonPage /> }, { path: '/library', element: <LibraryPage /> }], { initialEntries: [url] });
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><RouterProvider router={router} /></QueryClientProvider>);
    return router;
  };
  const title = (name) => screen.findByRole('heading', { level: 1, name });

  it('opens the first lesson, and later the one that was open last', async () => {
    const router = open('/study/system-design');
    await title('What system design is');
    expect(router.state.location.pathname).toBe('/study/system-design/what-is-system-design');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'System design lessons' })).getByRole('link', { name: 'Caching' }));
    await title('Caching');
    expect(lastLesson.get('system-design')).toBe('caching');
    await router.navigate('/study/system-design');
    await title('Caching');
  });
  it('leads earlier addresses to the lesson that covers them', async () => {
    const router = open('/study/system-design/replication-and-sharding');
    await title('Copies of the data');
    expect(router.state.location.pathname).toBe('/study/system-design/replication');
  });
  it('steps through a drawing and lets numbers be changed', async () => {
    open('/study/system-design/estimation');
    await title('Numbers on the back of an envelope');
    const sums = screen.getByRole('region', { name: 'Traffic calculator' });
    fireEvent.change(within(sums).getByRole('textbox', { name: 'People using it every day' }), { target: { value: '20,000,000' } });
    expect(within(sums).getByText('41,700')).toBeInTheDocument();
    fireEvent.click(within(sums).getByRole('button', { name: /lesson’s numbers/ }));
    expect(within(sums).getByText('20,800')).toBeInTheDocument();
  });
  it('ticks a lesson off when every answer is right', async () => {
    open('/study/system-design/caching');
    await title('Caching');
    const { questions } = parseLesson(source('caching')).at(-1);
    const sets = within(document.getElementById('check')).getAllByRole('group');
    questions.forEach((q, i) => { expect(designLessons.done('caching')).toBe(false); fireEvent.click(within(sets[i]).getAllByRole('button')[q.right]); });
    expect(designLessons.done('caching')).toBe(true);
    expect(screen.getAllByText('1 done').length).toBeGreaterThan(0);
  });
  it('moves the reading scale with the scroll, both ways, and starts again in the next lesson', async () => {
    const router = open('/study/system-design/caching');
    await title('Caching');
    const scales = () => screen.getAllByRole('progressbar', { name: 'Reading progress' }).map((el) => el.getAttribute('aria-valuenow')); // beside the text, and in the bar on phones
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => ({ top: 0, bottom: window.innerHeight + 4000 - window.scrollY, width: 0, height: 0 }));
    const scroll = (y) => { window.scrollY = y; fireEvent.scroll(window); };
    for (const [y, percent] of [[0, '0'], [1000, '25'], [4000, '100'], [2000, '50']]) {
      scroll(y);
      await waitFor(() => expect(scales()).toEqual([percent, percent]));
    }
    window.scrollY = 0;
    await router.navigate('/study/system-design/queues');
    await title('Queues and events');
    await waitFor(() => expect(scales()).toEqual(['0', '0']));
    vi.restoreAllMocks();
    // the list of lessons has names and ticks, no percentages
    expect(screen.getByRole('navigation', { name: 'System design lessons' })).not.toHaveTextContent('%');
  });
  it('shows one chapter colour at a time, and none in the contents', async () => {
    const router = open('/study/system-design/caching');
    const inks = () => [...new Set([...document.querySelectorAll('*')].flatMap((el) => [...el.classList]).filter((c) => DESIGN_PARTS.some((p) => c === `ink-${p.id}`)))];
    await title('Caching');
    expect(inks()).toEqual(['ink-blocks']);
    expect(screen.getByRole('navigation', { name: 'System design lessons' }).innerHTML).not.toContain('ink-zero');
    await router.navigate('/study/system-design/chat');
    await title('Chat app');
    expect(inks()).toEqual(['ink-cases-2']);
  });
  it('keeps right answers for the next visit', async () => {
    const router = open('/study/system-design/caching');
    await title('Caching');
    const { questions } = parseLesson(source('caching')).at(-1);
    const check = () => within(document.getElementById('check'));
    fireEvent.click(within(check().getAllByRole('group')[1]).getAllByRole('button')[questions[1].right]);
    expect(check().getByText('1 of 4 right')).toBeInTheDocument();
    await router.navigate('/study/system-design/queues');
    await title('Queues and events');
    expect(check().queryByText(/of 4 right/)).toBeNull();
    await router.navigate('/study/system-design/caching');
    await title('Caching');
    expect(check().getByText('1 of 4 right')).toBeInTheDocument();
  });
  it('has one place in the library, with its own search results', async () => {
    open('/library');
    expect(screen.getAllByRole('heading', { name: 'System design' })).toHaveLength(1);
    expect(screen.queryByText('Old text')).toBeNull();
    expect(screen.getByRole('link', { name: 'Start the course' })).toHaveAttribute('href', '/study/system-design/what-is-system-design');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'whatsapp' } });
    expect(screen.getByRole('link', { name: /Chat app/ })).toHaveAttribute('href', '/study/system-design/chat');
  });
});
