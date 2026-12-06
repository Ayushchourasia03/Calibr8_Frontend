import { Check, Snowflake } from 'lucide-react';
import { useDaily } from '@/api/hooks';
import { cn } from '@/lib/utils';

export function WeekStrip() {
  const { data } = useDaily();
  const week = data?.week ?? [];
  return (
    <div className="grid grid-cols-7 gap-2">
      {week.map((d) => {
        const label = d.state === 'freeze' ? 'streak freeze used' : d.state === 'done' ? 'done' : 'not done yet';
        return (
          <div key={d.day} className={cn('flex flex-col items-center gap-1.5 text-xs text-muted', d.today && 'font-bold text-fg')}>
            <span
              aria-label={`${d.day}${d.today ? ' (today)' : ''}: ${label}`}
              role="img"
              className={cn(
                'grid size-[38px] place-items-center rounded-[12px]',
                d.state === 'done' && 'bg-grad text-on-accent shadow-btn',
                d.state === 'freeze' && 'border border-sky-400 bg-sky-400/20 text-sky-400',
                d.state === 'todo' && 'border border-dashed border-line-strong',
                d.today && 'ring-2 ring-accent ring-offset-2 ring-offset-card-solid',
              )}
            >
              {d.state === 'done' && <Check size={15} aria-hidden="true" />}
              {d.state === 'freeze' && <Snowflake size={15} aria-hidden="true" />}
            </span>
            {d.day}
          </div>
        );
      })}
    </div>
  );
}
