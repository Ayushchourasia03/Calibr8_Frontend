import { Fragment } from 'react';
import { headingId } from '@/lib/outline';
import { RichText } from './Misc';

/**
 * Small Markdown renderer for lesson content from the API (no HTML is ever injected):
 * headings, paragraphs, bullet and numbered lists, tables, quotes, rules and fenced code.
 * Inline: `code` and **bold** (see RichText).
 * `anchors` makes the main sections (##) second-level headings that can be linked to.
 */
export function Markdown({ text = '', anchors }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  const key = () => out.length;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = line.match(/^```(\w*)/);
    if (fence) {
      const body = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) body.push(lines[i++]);
      i++;
      out.push(<pre key={key()} className="my-3 overflow-x-auto rounded-md border border-line bg-code px-3.5 py-3 font-mono text-[13px] leading-relaxed text-code-fg">{body.join('\n')}</pre>);
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) {
      const level = h[1].length;
      const cls = ['mt-2 text-[28px] tracking-[-0.03em]', 'mt-7 text-[22px]', 'mt-5 text-lg', 'mt-4 text-base'][level - 1];
      const Tag = `h${Math.min(6, anchors ? level : level + 1)}`;
      out.push(<Tag key={key()} id={anchors && level === 2 ? headingId(h[2]) : undefined} className={anchors ? `${cls} scroll-mt-10` : cls}><RichText text={h[2]} /></Tag>);
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) { out.push(<hr key={key()} className="my-6 border-line" />); i++; continue; }
    if (/^\s*\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|')); // \| is a bar inside a cell
      const [head, , ...body] = rows;
      out.push(
        <div key={key()} className="my-4 overflow-x-auto">
          <table className="w-full border-collapse text-[13px] sm:text-[14px]">
            <thead><tr>{cells(head).map((c, j) => <th key={j} className="border-b border-line-strong px-1.5 py-2 text-left font-semibold sm:px-3"><RichText text={c} /></th>)}</tr></thead>
            <tbody>{body.map((r, k) => <tr key={k}>{cells(r).map((c, j) => <td key={j} className="border-b border-line px-1.5 py-2 align-top sm:px-3"><RichText text={c} /></td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (/^\s*>/.test(line)) {
      const body = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push(<blockquote key={key()} className="my-4 border-l-3 border-accent bg-fill px-4 py-2 text-muted"><RichText text={body.join(' ')} /></blockquote>);
      continue;
    }
    const list = line.match(/^\s*([-*]|\d+\.)\s+/);
    if (list) {
      const ordered = /\d/.test(list[1]);
      const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        const indent = lines[i].match(/^\s*/)[0].length;
        items.push({ text: lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ''), indent });
        i++;
      }
      const L = ordered ? 'ol' : 'ul';
      out.push(
        <L key={key()} className={`my-3 space-y-1.5 pl-5 ${ordered ? 'list-decimal' : 'list-disc'}`}>
          {items.map((it, k) => <li key={k} style={it.indent ? { marginLeft: it.indent * 6 } : undefined}><RichText text={it.text} /></li>)}
        </L>,
      );
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|\s*\||\s*>|\s*([-*]|\d+\.)\s+|-{3,}\s*$)/.test(lines[i])) para.push(lines[i++].trim());
    if (!para.length) para.push(lines[i++].trim()); // never stall on an unexpected line
    out.push(<p key={key()} className="my-3 leading-relaxed"><RichText text={para.join(' ')} /></p>);
  }
  return <Fragment>{out}</Fragment>;
}
