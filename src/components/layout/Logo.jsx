import { useId } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

/*
 * Calibr8 mark: a calibration dial.
 * A 270° gauge (reads as "measure / calibrate"); the bright arc is how far you have come,
 * the faint arc is the climb ahead, and the needle rests at 70% of the sweep — the success
 * rate every daily question is calibrated to. On load the needle sweeps up and settles.
 *
 * Geometry (32×32): centre (16, 17), radius 9, sweep from 135° to 405° (screen angles),
 * needle at 135° + 0.7 × 270° = 324°.
 */
const TRACK = 'M9.636 23.364 A9 9 0 1 1 22.364 23.364';
const PROGRESS = 'M9.636 23.364 A9 9 0 1 1 23.281 11.710';

export function LogoMark({ size = 32, animate = false, className, title }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={cn('shrink-0', animate && 'logo-anim', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--logo-1)' }} />
          <stop offset="1" style={{ stopColor: 'var(--logo-2)' }} />
        </linearGradient>
        <radialGradient id={`${id}-shine`} cx="0.25" cy="0.15" r="0.9">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id}-bg)`} />
      <rect width="32" height="32" rx="9" fill={`url(#${id}-shine)`} />
      <path d={TRACK} fill="none" style={{ stroke: 'var(--logo-fg)' }} strokeOpacity=".32" strokeWidth="2.6" strokeLinecap="round" />
      <path d={PROGRESS} pathLength="1" className="logo-arc" fill="none" style={{ stroke: 'var(--logo-fg)' }} strokeWidth="2.6" strokeLinecap="round" />
      <g className="logo-needle">
        <line x1="16" y1="17" x2="20.2" y2="13.95" style={{ stroke: 'var(--logo-fg)' }} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="16" cy="17" r="2.3" style={{ fill: 'var(--logo-fg)' }} />
        <circle cx="16" cy="17" r="0.9" fill={`url(#${id}-bg)`} />
      </g>
      <circle className="logo-spot" cx="23.281" cy="11.71" r="1.9" style={{ fill: 'var(--logo-fg)' }} />
    </svg>
  );
}

/** Wordmark: "Calibr8" with an accented 8. Its type and colours never follow the store theme. */
export function Wordmark({ className, size = 'md' }) {
  return (
    <span className={cn('brand-type font-bold tracking-[-0.03em] whitespace-nowrap', size === 'lg' ? 'text-[28px]' : 'text-xl', className)}>
      Calibr<span className="brand-8">8</span>
    </span>
  );
}

export function Logo({ className, compact }) {
  return (
    <Link to="/" aria-label="Calibr8 home" className={cn('group inline-flex items-center gap-2.5 text-fg no-underline', className)}>
      <LogoMark size={32} animate className="transition-transform duration-300 group-hover:-rotate-6" />
      <Wordmark className={cn(compact && 'max-sm:hidden')} />
    </Link>
  );
}
