import { Gem, Share2, X } from 'lucide-react';
import { useMe } from '@/api/hooks';
import { rankFor, tierProgress } from '@/lib/scoring';
import { fmt } from '@/lib/utils';
import { Button, Card, IconButton, Stat } from '@/components/ui';
import { FocusLayout } from '@/components/layout/SiteLayout';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

const COLORS = ['accent', 'accent-3', 'success', 'warn', 'danger', 'accent-2'].map((c) => `var(--${c})`);

/** Shown once when calibration ends (rank-up event). */
export function RevealPage() {
  const { data: me } = useMe();
  if (!me) return null;
  const rank = rankFor(me.rating);
  const tier = rank.name;
  const progress = tierProgress(me.rating);
  const next = progress.next ? progress : null;
  return (
    <FocusLayout bar={<><Logo /><span className="grow" /><ThemeToggle /><IconButton label="Close" to="/today"><X size={18} aria-hidden="true" /></IconButton></>}>
      <div className="relative grid min-h-[calc(100vh-120px)] place-items-center overflow-hidden px-5 py-10 text-center">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <i key={i} className="absolute top-0 h-4 w-2.5 rounded-[3px]" style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % 6], animation: `confetti-fall ${4 + (i % 5)}s linear ${(i % 7) * 0.4}s 2 both` }} />
          ))}
        </div>
        <div className="relative max-w-[760px]">
          <div className="text-xs font-bold tracking-[0.09em] text-accent-text uppercase">{me.calibrating ? 'Preview of your reveal' : 'Calibration complete'}{me.calibrationDay ? ` · day ${me.calibrationDay}` : ''}</div>
          <div className={`tier-gem-${rank.tier.name.toLowerCase()} mx-auto mt-14 mb-12 grid size-40 rotate-45 animate-reveal place-items-center rounded-[46px]`} style={{ background: 'var(--tier-c)' }} aria-hidden="true">
            <Gem size={72} className="-rotate-45 text-white" />
          </div>
          <p className="mb-1 text-[17px] text-muted">Your tier is</p>
          <h1 className="text-[clamp(56px,10vw,120px)] leading-[0.95] font-light tracking-[-0.05em] text-grad">{tier}</h1>
          <p className="mt-3 text-[17px] text-muted">Overall rating {fmt(me.rating)}.{next ? ` ${next.toNext} more to reach ${next.next.name}.` : ''}</p>
          <div className="mt-8 grid gap-3 text-left sm:grid-cols-3">
            <Card pad="sm"><Stat size="sm" label="Score" value={fmt(me.score)} /></Card>
            <Card pad="sm"><Stat size="sm" label="Longest streak" value={`${me.longestStreak} days`} /></Card>
            <Card pad="sm"><Stat size="sm" label="Reward, coming soon" value="3 free visualizer runs" /></Card>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" to="/profile#share"><Share2 size={18} aria-hidden="true" /> Share your card</Button>
            <Button size="lg" variant="ghost" to="/today">Back to today</Button>
          </div>
        </div>
      </div>
    </FocusLayout>
  );
}
