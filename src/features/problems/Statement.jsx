import { useState } from 'react';
import { ZoomIn } from 'lucide-react';
import { Modal, RichText } from '@/components/ui';

/** A picture in the statement: never wider than the panel, and it opens large on a click. */
function Picture({ src, alt }) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  if (broken) return <p className="mb-3 rounded-md border border-dashed border-line-strong px-3.5 py-3 text-[13px] text-muted">A picture did not load{alt ? `: ${alt}` : ''}.</p>;
  return (
    <figure className="my-4">
      <button type="button" onClick={() => setOpen(true)} aria-label={`Enlarge picture${alt ? `: ${alt}` : ''}`} className="group relative block w-fit max-w-full cursor-zoom-in overflow-hidden rounded-md border border-line bg-white p-2">
        <img src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} className="block h-auto max-h-[480px] max-w-full object-contain" />
        <span aria-hidden="true" className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-[9px] border border-line bg-card-solid text-muted group-hover:text-fg"><ZoomIn size={16} /></span>
      </button>
      {alt && <figcaption className="mt-1.5 text-[13px] text-muted">{alt}</figcaption>}
      <Modal open={open} onClose={() => setOpen(false)} title={alt || 'Picture'} size="full"><img src={src} alt={alt} className="mx-auto block max-h-[calc(100vh-150px)] max-w-full rounded-md bg-white object-contain" /></Modal>
    </figure>
  );
}

/** Renders the structured statement blocks returned by the API. */
export function Statement({ blocks }) {
  return (
    <div className="leading-relaxed [overflow-wrap:anywhere] [&_h3]:mt-5 [&_h3]:text-lg">
      {blocks.map((b, i) => {
        if (b.type === 'h') return <h3 key={i}>{b.text}</h3>;
        if (b.type === 'img') return <Picture key={i} src={b.src} alt={b.alt ?? ''} />;
        if (b.type === 'pre') return <pre key={i} className="mt-2 rounded-md border border-line bg-code px-3.5 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-code-fg">{b.text}</pre>;
        if (b.type === 'ul') return <ul key={i} className="mt-2 list-disc space-y-1 pl-5">{b.items.map((x, j) => <li key={j}><RichText text={x} /></li>)}</ul>;
        return <p key={i} className="mb-3"><RichText text={b.text} /></p>;
      })}
    </div>
  );
}
