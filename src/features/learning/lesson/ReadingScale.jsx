import { useScrolled } from './useLesson';

/**
 * How far the lesson is read: it moves with the scroll, down and back up, and is full at the lesson's end.
 * With a title the title and the percent stand above it; without one it is a single line for the bar on phones.
 */
export function ReadingScale({ end, title }) {
  const percent = useScrolled(end);
  const value = <b className="text-[12.5px] whitespace-nowrap text-fg tabular-nums">{percent}%{!title && ' read'}</b>;
  const track = (
    <div role="progressbar" aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-1.5 w-full overflow-hidden rounded-pill bg-fill-2">
      <span className="scale-fill block h-full rounded-pill" style={{ transform: `translateX(${percent - 100}%)` }} />
    </div>
  );
  if (!title) return <div className="flex items-center gap-2">{track}<span className="w-[66px] shrink-0 text-right">{value}</span></div>;
  return (
    <div className="px-2.5 pt-0.5">
      <p className="m-0 mb-2 flex items-baseline justify-between gap-2 text-[12.5px] font-medium text-muted"><span>{title}</span>{value}</p>
      {track}
    </div>
  );
}
