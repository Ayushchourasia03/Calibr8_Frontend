import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/*
 * The hero's one animation: a hand of questions fans out from behind the product panel, a ripple
 * runs through it, and one card is picked for you. Plays once (about 2.5 s), then stays still.
 * Movement is in styles/index.css (.fan). Decorative: the panel below says the same in words.
 */
const CARDS = [
  ['Aptitude', 'Trains That Meet', 'Easy'],
  ['Trees', 'Widest Branch', 'Hard'],
  ['SQL', 'Second Highest Pay', 'Medium'],
  ['Sliding window', 'Longest Calm Window', 'Medium'], // the one the panel opens with
  ['Strings', 'Reverse the Words', 'Easy'],
  ['Operating systems', 'Who Holds the Lock', 'Medium'],
  ['Graphs', 'Cheapest Route Home', 'Hard'],
];
const MIDDLE = 3;
const TONE = { Easy: 'bg-easy', Medium: 'bg-medium', Hard: 'bg-hard' };

export function QuestionFan({ play }) {
  return (
    <div aria-hidden="true" data-play={play || undefined} className="fan">
      {CARDS.map(([topic, title, level], i) => {
        const o = i - MIDDLE;
        return (
          <div key={title} className="fan-slot" data-far={Math.abs(o)} style={{ '--o': o, '--d': Math.abs(o), '--i': i, zIndex: 10 - Math.abs(o) }}>
            <div className={cn('fan-card', !o && 'fan-pick')}>
              <span className="fan-topic flex items-center gap-1.5 text-[12px] text-muted"><i className={cn('size-2 shrink-0 rounded-full', TONE[level])} /><span className="truncate">{topic}</span></span>
              <b className="mt-1.5 block truncate text-[14px] font-semibold tracking-[-0.01em]">{title}</b>
              {!o && <span className="fan-tick"><Check size={13} strokeWidth={3} /></span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
