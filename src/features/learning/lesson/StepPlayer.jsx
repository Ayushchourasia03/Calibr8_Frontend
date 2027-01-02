import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { RichText } from '@/components/ui';
import { cn } from '@/lib/utils';

const CELL = {
  on: 'border-transparent bg-grad text-on-accent shadow-btn',
  hit: 'border-transparent bg-success text-on-success',
  off: 'border-dashed border-line-strong text-subtle opacity-45',
};

function Row({ row, at }) {
  let index = -1;
  return (
    <div className="flex items-start gap-2.5">
      {row.name && <span className="w-14 shrink-0 pt-2 text-right text-[12px] font-semibold text-muted">{row.name}</span>}
      <div className="flex min-w-0 flex-wrap items-start gap-x-1.5 gap-y-2">
        {row.cells.length === 0 && <span className="pt-2 text-[12.5px] text-subtle">empty</span>}
        {row.cells.map((c, i) => {
          if (c.arrow) return <span key={i} className="pt-1.5 text-[17px] leading-none text-subtle">{c.arrow}</span>;
          index += 1;
          const here = at?.[index];
          return (
            <span key={i} className="flex flex-col items-center gap-1">
              <span className={cn('grid h-9 min-w-9 place-items-center rounded-[9px] border px-2 font-mono text-[13.5px] font-semibold whitespace-nowrap transition-colors duration-200', c.mark ? CELL[c.mark] : 'border-line-strong bg-card-solid')}>{c.text || ' '}</span>
              {at && <span className="h-4 font-mono text-[11.5px] leading-4 font-semibold text-accent-text">{here?.join(',')}</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

const round = 'inline-flex h-9 shrink-0 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-pill border border-line-strong bg-card-solid px-3.5 text-[13px] font-semibold transition-colors hover:border-accent disabled:cursor-default disabled:opacity-40';

/** Back, next and where you are: under everything that is shown one step at a time. */
export function StepBar({ at, count, onAt, text }) {
  const end = at === count - 1;
  return (
    <figcaption className="flex items-center gap-2 border-t border-line px-4 py-2.5">
      <button type="button" disabled={at === 0} onClick={() => onAt(at - 1)} className={round}><ChevronLeft size={15} aria-hidden="true" />Back</button>
      <button type="button" onClick={() => onAt(end ? 0 : at + 1)} className={round}>{end ? <><RotateCcw size={14} aria-hidden="true" />Again</> : <>Next step<ChevronRight size={15} aria-hidden="true" /></>}</button>
      <span aria-live="polite" className="ml-auto text-[12.5px] whitespace-nowrap text-muted tabular-nums"><span className="max-sm:sr-only">Step </span>{at + 1} of {count}<span className="sr-only">: {text}</span></span>
    </figcaption>
  );
}

/** A worked example, one picture at a time. Every step keeps the height of the tallest, so the buttons never move. */
export function StepPlayer({ steps }) {
  const [at, setAt] = useState(0);
  return (
    <figure className="my-5 overflow-hidden rounded-lg border border-line-strong bg-fill">
      <div className="grid p-4 sm:p-5">
        {steps.map((s, i) => (
          <div key={i} className={cn('flex min-w-0 flex-col justify-between gap-3 [grid-area:1/1]', i !== at && 'invisible')}>
            <div aria-hidden="true" className="flex flex-col gap-2">{s.rows.map((r, j) => <Row key={j} row={r} at={j === 0 && steps.some((x) => Object.keys(x.at).length) ? s.at : null} />)}</div>
            <p className="m-0 min-h-[3em] text-[14px] leading-normal"><RichText text={s.caption} /></p>
          </div>
        ))}
      </div>
      <StepBar at={at} count={steps.length} onAt={setAt} text={steps[at].caption} />
    </figure>
  );
}
