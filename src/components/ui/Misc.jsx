import { Children } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { usePageTitle } from '@/hooks/usePageTitle';

export function Accordion({ summary, children, defaultOpen, className }) {
  return (
    <details open={defaultOpen} className={cn('rounded-md border border-line bg-card transition open:border-line-strong [&+&]:mt-2', className)}>
      <summary className="details-chevron flex cursor-pointer list-none items-center gap-3 px-4.5 py-3.5 font-semibold">{summary}</summary>
      <div className="px-4.5 pb-4.5 text-muted [&_strong]:text-fg">{children}</div>
    </details>
  );
}

/** Read-only code with line numbers. `tokens` lines may contain pre-highlighted spans. */
export function CodeView({ code, lang, current, className, label = 'Code' }) {
  const lines = code.replace(/\n$/, '').split('\n');
  return (
    <pre tabIndex={0} aria-label={label} className={cn('code-view m-0 overflow-auto rounded-md border border-line bg-code py-3.5', className)}>
      {lines.map((l, i) => (
        <span key={i} className={cn('ln', current === i + 1 && 'cur')}>{highlight(l, lang) || ' '}</span>
      ))}
    </pre>
  );
}

/** Tiny highlighter for read-only snippets (Monaco does the editor). Returns React nodes. In Python, // divides. */
function highlight(line, lang) {
  const out = [];
  const re = /(#(?!include|define).*$|\/\/.*$|(?:^|\s)--\s.*$)|("[^"]*"|'[^']*')|\b(\d+)\b|\b(def|return|for|in|while|if|else|elif|and|or|not|from|import|class|const|let|function|new|public|private|static|void|int|long|char|bool|boolean|double|string|String|auto|using|namespace|struct|break|continue|lambda|True|False|None|true|false|null|nullptr|this|SELECT|FROM|WHERE|JOIN|ON|GROUP|BY|ORDER|AS|AND)\b|\b([a-z_]\w*)(?=\()/g;
  let last = 0;
  let m;
  while ((m = re.exec(line))) {
    if (lang === 'python' && m[0].startsWith('//')) { re.lastIndex = m.index + 2; continue; }
    if (m.index > last) out.push(line.slice(last, m.index));
    const cls = m[1] ? 'tok-com' : m[2] ? 'tok-str' : m[3] ? 'tok-num' : m[4] ? 'tok-kw' : 'tok-fn';
    out.push(<span key={m.index} className={cls}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/** Renders inline `code` and **bold** inside short strings from the API. */
export function RichText({ text }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[A-Za-z][^*`\n]*[^*`\s]\*(?!\w))/g);
  return parts.map((p, i) => {
    if (i % 2 === 0) return p;
    if (p.startsWith('`')) return <code key={i} className={p.length < 24 ? 'whitespace-nowrap' : undefined}>{p.slice(1, -1)}</code>;
    if (p.startsWith('**')) return <strong key={i}><RichText text={p.slice(2, -2)} /></strong>;
    return /\w$/.test(parts[i - 1]) ? p : <em key={i}>{p.slice(1, -1)}</em>; // 2*width*height is a product, not emphasis
  });
}

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="mb-3 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
        {items.map(([label, to], i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-subtle" aria-hidden="true">/</span>}
            {to ? <Link to={to} className="text-muted no-underline hover:text-fg hover:underline">{label}</Link> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, lead, actions, crumbs, eyebrow, className }) {
  usePageTitle(title);
  return (
    <>
      {crumbs && <Breadcrumbs items={crumbs} />}
      <div className={cn('page-head mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
        <div className="min-w-0">
          {eyebrow && <div className="mb-1.5 text-xs font-bold tracking-[0.09em] text-accent-text uppercase">{eyebrow}</div>}
          <h1 className="m-0 text-[clamp(28px,3vw,36px)] tracking-[-0.035em] text-title">{title}</h1>
          {lead && <p className="mt-1 max-w-[640px] text-[16px] text-pretty text-muted">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </>
  );
}

export function SectionHead({ title, children, id }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 id={id} className="m-0 text-xl">{title}</h2>
      {children && <div className="text-[13px] font-semibold text-muted [&_a]:no-underline">{children}</div>}
    </div>
  );
}

export function List({ children, className }) {
  return (
    <ul className={cn('m-0 list-none p-0', className)}>
      {Children.map(children, (c) => c && <li className="m-0 flex items-center gap-3 border-b border-line py-3 last:border-b-0">{c}</li>)}
    </ul>
  );
}

export function Table({ head, children, caption, className, compact }) {
  return (
    <div className={cn('overflow-x-auto rounded-lg border border-line bg-card', className)}>
      <table className={cn('w-full border-collapse text-left [&_td]:border-b [&_td]:border-line [&_tbody_tr]:transition [&_tbody_tr:hover]:bg-fill [&_tbody_tr:last-child_td]:border-b-0', compact ? '[&_td]:px-3 [&_td]:py-2' : '[&_td]:px-3.5 [&_td]:py-3')}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {head.map((h, i) => {
              const [label, align] = Array.isArray(h) ? h : [h];
              return (
                <th key={i} scope="col" className={cn('border-b border-line bg-fill text-xs font-bold tracking-[0.04em] whitespace-nowrap text-muted uppercase', compact ? 'px-3 py-2' : 'px-3.5 py-3', align === 'right' && 'text-right')}>
                  {label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
