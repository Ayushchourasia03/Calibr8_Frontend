import { RichText } from '@/components/ui';

/** Renders the structured statement blocks returned by the API. */
export function Statement({ blocks }) {
  return (
    <div className="[&_h3]:mt-5 [&_h3]:text-lg">
      {blocks.map((b, i) => {
        if (b.type === 'h') return <h3 key={i}>{b.text}</h3>;
        if (b.type === 'pre') return <pre key={i} className="mt-2 rounded-md border border-line bg-code px-3.5 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-code-fg">{b.text}</pre>;
        if (b.type === 'ul') return <ul key={i} className="mt-2 list-disc space-y-1 pl-5">{b.items.map((x, j) => <li key={j}><RichText text={x} /></li>)}</ul>;
        return <p key={i} className="mb-3"><RichText text={b.text} /></p>;
      })}
    </div>
  );
}
