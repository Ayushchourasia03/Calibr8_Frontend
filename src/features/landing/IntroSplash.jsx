import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { LogoMark } from '@/components/layout/Logo';

const HOLD_MS = 2850;
const EXIT_MS = 650;

/**
 * Full-screen brand intro shown on every load of the landing page: the calibration
 * dial sweeps in, the wordmark follows, then both shrink and fade into the page
 * underneath. Skipped entirely under prefers-reduced-motion, same convention as
 * LandingBackground. Portals to document.body so it always sits above the sticky
 * header, regardless of any `isolate` stacking context in the page below it.
 */
export function IntroSplash() {
  const [visible, setVisible] = useState(() => typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const exitTimer = setTimeout(() => setExiting(true), HOLD_MS);
    const doneTimer = setTimeout(() => setVisible(false), HOLD_MS + EXIT_MS);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [visible]);

  if (!visible || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="status"
      aria-label="Loading Calibr8"
      className={`fixed inset-0 z-[100] grid place-items-center transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] ${exiting ? 'scale-95 opacity-0' : 'scale-100 opacity-100'}`}
      style={{ background: 'var(--bg)' }}
    >
      <span className="flex flex-col items-center gap-5">
        <LogoMark size={96} animate />
        <span className="font-display animate-rise text-[34px] font-bold tracking-[-0.03em] [animation-delay:1.05s]">
          Calibr<span className="text-grad">8</span>
        </span>
      </span>
    </div>,
    document.body,
  );
}
