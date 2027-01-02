import { useId } from 'react';

/* The logo's gauge, filling from cool to hot up to the 70% mark. `on` starts the sweep; until then it rests at zero. */
export function Dial({ on = true, className = 'block w-full' }) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 128" className={className} role="img" aria-label="A dial between too easy and too hard, resting at a 70% chance of solving">
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="20" y1="0" x2="180" y2="0"><stop offset="0" stopColor="#12c4bd" /><stop offset=".3" stopColor="#2b8cff" /><stop offset=".6" stopColor="#7b4dff" /><stop offset=".9" stopColor="#ff3b7f" /></linearGradient></defs>
      <path d="M20 108 A80 80 0 0 1 180 108" fill="none" stroke="var(--fill-2)" strokeWidth="14" strokeLinecap="round" />
      {on && <path d="M20 108 A80 80 0 0 1 180 108" fill="none" stroke={`url(#${id})`} strokeWidth="14" strokeLinecap="round" pathLength="1" className="pt-arc" />}
      <g className={on ? 'pt-needle' : undefined}><line x1="100" y1="108" x2="42" y2="108" stroke="var(--fg)" strokeWidth="5" strokeLinecap="round" /></g>
      <circle cx="100" cy="108" r="9" fill="var(--fg)" />
    </svg>
  );
}
