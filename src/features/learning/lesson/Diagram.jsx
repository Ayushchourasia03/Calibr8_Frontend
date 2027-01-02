import { useId, useMemo, useState } from 'react';
import { Activity, Archive, Building2, Cog, Component, Database, Fingerprint, Globe, ListOrdered, Lock, Radio, Search, Server, Smartphone, Split, Zap } from 'lucide-react';
import { RichText } from '@/components/ui';
import { describeDiagram, frameAt, layoutDiagram, wirePath, wrapLabel } from '@/lib/diagram';
import { cn } from '@/lib/utils';
import { StepBar } from './StepPlayer';

const ICONS = { client: Smartphone, server: Server, service: Component, balance: Split, cache: Zap, data: Database, queue: ListOrdered, worker: Cog, files: Archive, cdn: Globe, outside: Building2, socket: Radio, search: Search, lock: Lock, watch: Activity, id: Fingerprint };

function Head({ id, lit }) {
  return <marker id={id} viewBox="0 0 8 8" refX="6.4" refY="4" markerWidth={lit ? 6 : 7.5} markerHeight={lit ? 6 : 7.5} markerUnits={lit ? 'strokeWidth' : 'userSpaceOnUse'} orient="auto-start-reverse"><path d="M1 1 7 4 1 7" className={cn('wire', lit && 'wire-lit')} /></marker>;
}

function Box({ b, on, quiet }) {
  const I = ICONS[b.kind];
  const lines = wrapLabel(b.label);
  const left = b.x + b.w / 2;
  return (
    <g className={cn(`part part-${b.kind}`, on && 'part-on', quiet && 'part-quiet')}>
      <rect x={b.x + 1} y={b.y + 1} width={b.w - 2} height={b.h - 2} rx="13" className="part-box" />
      <rect x={left - 13} y={b.y + 9} width="26" height="26" rx="8" className="part-tile" />
      <I x={left - 8} y={b.y + 14} width="16" height="16" className="part-icon" />
      {lines.map((l, i) => <text key={i} x={left} y={b.y + (lines.length > 1 ? 48 : 55) + i * 14} textAnchor="middle" className="part-name">{l}</text>)}
    </g>
  );
}

function Picture({ diagram, down, at }) {
  const id = useId();
  const { width, height, boxes, wires } = useMemo(() => layoutDiagram(diagram, down), [diagram, down]);
  const { shown, on, cut, path } = frameAt(diagram, at);
  const walking = path.length > 0 || (!diagram.grows && on.size > 0);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block h-auto w-full" style={{ maxWidth: width }} aria-hidden="true">
      <defs><Head id={`${id}a`} /><Head id={`${id}b`} lit /></defs>
      {wires.map((w, i) => shown.has(w.from) && shown.has(w.to) && !cut.includes(`${w.from}>${w.to}`) && (
        <path key={i} d={wirePath(w.points)} className={cn('wire', w.kind === 'send' && 'wire-send')} markerEnd={`url(#${id}a)`} markerStart={w.kind === 'both' ? `url(#${id}a)` : undefined} />
      ))}
      {path.map(({ index, back }, i) => (
        <path key={`${at}.${i}`} pathLength="1" d={wirePath(back ? [...wires[index].points].reverse() : wires[index].points)} className="wire wire-lit wire-walk" style={{ animationDelay: `${i * 180}ms` }} markerEnd={`url(#${id}b)`} />
      ))}
      {boxes.filter((b) => shown.has(b.id)).map((b) => <Box key={b.id} b={b} on={on.has(b.id)} quiet={walking && !on.has(b.id)} />)}
    </svg>
  );
}

/** A system as boxes and arrows. With steps, each press of the button follows a request or adds a part. */
export function Diagram({ diagram }) {
  const [at, setAt] = useState(0);
  const { frames, note } = diagram;
  const words = useMemo(() => describeDiagram(diagram), [diagram]);
  return (
    <figure className="my-5 overflow-hidden rounded-lg border border-line-strong bg-fill">
      <div role="img" aria-label={words} className="p-4 sm:p-6">
        <div className="@max-[599px]:hidden"><Picture diagram={diagram} at={at} /></div>
        <div className="@min-[600px]:hidden"><Picture diagram={diagram} at={at} down /></div>
      </div>
      {frames.length > 0 && (
        <div className="grid px-4 pb-4 sm:px-6">
          {frames.map((f, i) => <p key={i} aria-hidden={i !== at} className={cn('m-0 text-[14.5px] leading-normal [grid-area:1/1]', i !== at && 'invisible')}><RichText text={f.text} /></p>)}
        </div>
      )}
      {frames.length > 1 && <StepBar at={at} count={frames.length} onAt={setAt} text={frames[at].text} />}
      {note && <figcaption className="border-t border-line px-4 py-3 text-[13.5px] text-muted sm:px-6"><RichText text={note} /></figcaption>}
    </figure>
  );
}
