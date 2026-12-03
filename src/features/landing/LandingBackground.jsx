import { useEffect, useRef } from 'react';

// Grid lines the light beams travel along (multiples of the 64px cell)
const V_BEAMS = [[3, 0], [8, 2.6], [13, 5.1], [18, 1.4], [22, 3.8]];
const H_BEAMS = [[3, 1.2], [7, 4.4]];

/**
 * Landing page backdrop: a fine grid that fades out from the top, slow aurora light,
 * thin beams running along the grid lines, and a soft spotlight that follows the pointer.
 * Decorative only; all motion stops under prefers-reduced-motion.
 */
export function LandingBackground() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      raf = 0;
      el.style.setProperty('--mx', `${x}px`);
      el.style.setProperty('--my', `${y}px`);
      el.style.setProperty('--spot', '1');
    };
    const onMove = (e) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => el.style.setProperty('--spot', '0');
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="landing-bg">
      <div className="landing-bg__aurora">
        <span />
        <span />
        <span />
      </div>
      <div className="landing-bg__grid">
        <div className="landing-bg__spot" />
        {V_BEAMS.map(([col, delay]) => (
          <i key={`v${col}`} className="landing-bg__beam landing-bg__beam--v" style={{ left: `calc(var(--cell) * ${col})`, animationDelay: `${delay}s` }} />
        ))}
        {H_BEAMS.map(([row, delay]) => (
          <i key={`h${row}`} className="landing-bg__beam landing-bg__beam--h" style={{ top: `calc(var(--cell) * ${row})`, animationDelay: `${delay}s` }} />
        ))}
      </div>
    </div>
  );
}
