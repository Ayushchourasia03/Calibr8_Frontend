import { parseDiagram } from './diagram.js';

/*
 * Lessons are Markdown files (src/content/topics and src/content/system-design) with a few extra blocks between ``` fences:
 *
 *   python, cpp, java   the same program in each language, one after another: shown as tabs
 *   output              what that program prints, right after it
 *   steps               one picture per line, stepped through with buttons: cells | pointers | caption
 *                       cells:    2 *5 ~7 +9 _ 1 -> 2   (* looked at, ~ ruled out, + found, _ empty, -> arrow)
 *                       a second row after " / ", and a name in front of a row: a: 2 5 / stack: 5
 *                       pointers: lo=0 hi=3             (under the cell with that index of the first row)
 *   practice            slugs of questions from the problem set
 *   quiz                Q: question, then - [ ] and one - [x] option per line, then Why: explanation
 *   diagram             boxes and arrows (format: diagram.js)
 *   case, story         an example, or something that really happened: title on the first line, then text,
 *                       and for a story where it is told: Source: name | address
 *   think               Q: a question to answer alone first, then A: and the answer, which starts hidden
 *   calc                the traffic calculator with this lesson's numbers: people, write, read, bytes, years
 */
export const CODE_LANGS = { python: 'Python', cpp: 'C++', java: 'Java' };

const cell = (raw) => {
  if (raw === '->' || raw === '<-' || raw === '<->') return { arrow: { '->': '→', '<-': '←', '<->': '⇄' }[raw] };
  const mark = { '*': 'on', '~': 'off', '+': 'hit' }[raw.length > 1 ? raw[0] : ''];
  const text = mark ? raw.slice(1) : raw;
  return { text: text === '_' ? '' : text.replaceAll('_', ' '), mark };
};

function parseSteps(lines) {
  return lines.filter((l) => l.trim()).map((line) => {
    const [cells, pointers, ...caption] = line.split('|').map((s) => s.trim());
    const rows = cells.split(' / ').map((r) => {
      const named = r.match(/^([A-Za-z][\w ]*):\s*(.*)$/);
      return { name: named?.[1], cells: (named ? named[2] : r).split(/\s+/).filter(Boolean).map(cell) };
    });
    const at = {};
    for (const p of (pointers ?? '').split(/\s+/).filter(Boolean)) {
      const [name, index] = p.split('=');
      (at[index] ??= []).push(name);
    }
    return { rows, at, caption: caption.join('|') };
  });
}

function parseQuiz(lines) {
  const out = [];
  for (const line of lines) {
    const q = line.match(/^Q:\s*(.+)/);
    const o = line.match(/^- \[([ x])\]\s*(.+)/);
    const why = line.match(/^Why:\s*(.+)/);
    if (q) out.push({ question: q[1], options: [], right: -1, why: '' });
    else if (o) { if (o[1] === 'x') out.at(-1).right = out.at(-1).options.length; out.at(-1).options.push(o[2]); }
    else if (why) out.at(-1).why = why[1];
  }
  return out;
}

/** In an example every line is a paragraph of its own. Lists stay together. */
const isItem = (l = '') => /^(-|\d+\.) /.test(l);
const paragraphs = (lines) => lines.map((l, i) => (isItem(l) && isItem(lines[i - 1]) ? '\n' : '\n\n') + l).join('').trim();

function parseCase(lines, real) {
  const source = lines.map((l) => l.match(/^Source:\s*(.+?)\s*\|\s*(https:\/\/\S+)\s*$/)).find(Boolean);
  const [title, ...body] = lines.filter((l) => !l.startsWith('Source:'));
  return { type: 'case', real, title, text: paragraphs(body), source: source && { name: source[1], url: source[2] } };
}

function parseThink(lines) {
  const text = lines.join('\n');
  const at = text.search(/^A:/m);
  return { type: 'think', question: text.slice(0, at).replace(/^Q:\s*/, '').trim(), answer: text.slice(at + 2).trim() };
}

/** people=5000000, or with a name for what is counted: write=0.2 photos posted */
const parseCalc = (lines) => ({ type: 'calc', ...Object.fromEntries(lines.map((l) => l.match(/^(\w+)=([\d.]+)\s*(.*)$/)).filter(Boolean).map(([, k, n, label]) => [k, { value: Number(n), label }])) });

const SPECIAL = {
  steps: (b) => ({ type: 'steps', steps: parseSteps(b) }),
  practice: (b) => ({ type: 'practice', slugs: b.join(' ').split(/\s+/).filter(Boolean) }),
  quiz: (b) => ({ type: 'quiz', questions: parseQuiz(b) }),
  diagram: (b) => ({ type: 'diagram', diagram: parseDiagram(b) }),
  case: (b) => parseCase(b, false),
  story: (b) => parseCase(b, true),
  think: parseThink,
  calc: parseCalc,
};

/** A lesson file as blocks: { type: 'text' | 'code' | 'steps' | 'practice' | 'quiz' | 'diagram' | 'case' | 'think' | 'calc', … } */
export function parseLesson(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let text = [];
  const flush = () => { if (text.some((l) => l.trim())) blocks.push({ type: 'text', text: text.join('\n').trim() }); text = []; };
  for (let i = 0; i < lines.length; i += 1) {
    const kind = lines[i].match(/^```(\w+)\s*$/)?.[1];
    if (!kind || !(kind in CODE_LANGS || kind === 'output' || kind in SPECIAL)) {
      text.push(lines[i]);
      if (kind || lines[i].startsWith('```')) while (++i < lines.length) { text.push(lines[i]); if (lines[i].startsWith('```')) break; }
      continue;
    }
    const body = [];
    while (++i < lines.length && !lines[i].startsWith('```')) body.push(lines[i]);
    flush();
    const last = blocks.at(-1);
    if (kind in CODE_LANGS) {
      if (last?.type === 'code' && !last.code[kind] && last.output == null) last.code[kind] = body.join('\n');
      else blocks.push({ type: 'code', code: { [kind]: body.join('\n') } });
    } else if (kind === 'output') last.output = body.join('\n');
    else blocks.push(SPECIAL[kind](body));
  }
  flush();
  return blocks;
}

/** The id of a YouTube video from any of its usual addresses, or undefined for other addresses. */
export const youtubeId = (src) => src?.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1];

const WORDS = {
  text: (b) => b.text,
  code: (b) => Object.values(b.code)[0],
  steps: (b) => b.steps.map((s) => s.caption).join(' '),
  diagram: (b) => b.diagram.frames.map((f) => f.text).join(' ') || b.diagram.note,
  case: (b) => b.text,
  think: (b) => `${b.question} ${b.answer}`,
};
/** Minutes to read the text and the code in one language, rounded up. */
export const readingMinutes = (blocks) => Math.ceil(blocks.reduce((n, b) => n + (WORDS[b.type]?.(b) ?? '').split(/\s+/).length, 0) / 180);
