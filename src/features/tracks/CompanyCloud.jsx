import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { fillDots, pack } from './pack';

/** Diameter per size tier at full width; scaled down on narrow screens. */
const DIAMETER = { 4: 148, 3: 112, 2: 86, 1: 68 };
const DOT_TONES = ['var(--accent)', 'var(--accent-3)', 'var(--warn)', 'var(--fg)'];

const initials = (name) => name.replace(/[^A-Za-z ]/g, ' ').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/**
 * Company logo: /logos/<slug>.svg (or .png) from /public when the file exists, shown white on the
 * company colour. Falls back to initials until a logo file is added.
 */
export function Logo({ c, d }) {
  const [src, setSrc] = useState(`/logos/${c.slug}.svg`);
  if (!src) return <span className="font-display font-extrabold" style={{ fontSize: d * 0.28 }}>{initials(c.name)}</span>;
  return (
    <img
      src={src}
      alt=""
      draggable="false"
      className="object-contain"
      style={{ width: d * 0.46, height: d * 0.34, filter: 'brightness(0) invert(1)' }}
      onError={() => setSrc(src.endsWith('.svg') ? `/logos/${c.slug}.png` : null)}
    />
  );
}

/** Packed field of company circles. Big employers get big circles; tiny dots fill the gaps. */
export function CompanyCloud({ companies }) {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = width ? Math.min(1, Math.max(0.55, width / 1100)) : 1;
  const layout = useMemo(() => {
    if (!width) return null;
    const { circles, height } = pack(companies.map((c) => ({ id: c.slug, r: (DIAMETER[c.size] * scale) / 2 })), width);
    return { circles: new Map(circles.map((p) => [p.id, p])), height, dots: fillDots(circles, width, height, Math.round(width / 12)) };
  }, [companies, width, scale]);

  return (
    <div ref={box} className="relative w-full transition-[height] duration-500" style={{ height: layout?.height ?? 400 }}>
      {layout?.dots.map((d, i) => (
        <span key={`dot-${i}`} aria-hidden="true" className="absolute rounded-full opacity-25" style={{ left: d.x - d.r, top: d.y - d.r, width: d.r * 2, height: d.r * 2, background: DOT_TONES[d.tone] }} />
      ))}
      <ul className="m-0 list-none p-0" aria-label="Companies">
        {companies.map((c, i) => {
          const p = layout?.circles.get(c.slug);
          if (!p) return null;
          const d = p.r * 2;
          const showName = d >= 100;
          return (
            <li key={c.slug} className="company-orb absolute transition-[left,top] duration-500" style={{ left: p.x - p.r, top: p.y - p.r, width: d, height: d, '--i': i }}>
              <Link
                to={`?company=${c.slug}`}
                aria-label={c.name}
                title={c.name}
                className="group relative flex size-full flex-col items-center justify-center gap-1 rounded-full text-white no-underline transition-transform duration-300 hover:z-10 hover:scale-110 focus-visible:z-10 focus-visible:scale-110"
                style={{
                  background: `radial-gradient(circle at 30% 25%, color-mix(in srgb, ${c.color} 60%, #fff), ${c.color} 58%, color-mix(in srgb, ${c.color} 72%, #000))`,
                  boxShadow: `0 16px 34px -16px ${c.color}, inset 0 1px 0 rgba(255,255,255,.35)`,
                }}
              >
                <Logo c={c} d={d} />
                {showName && <span className="max-w-[80%] truncate text-center text-[12px] leading-tight font-semibold opacity-90">{c.name}</span>}
                {!showName && (
                  <span className={cn('pointer-events-none absolute top-full mt-1.5 rounded-pill bg-card-solid px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap text-fg opacity-0 shadow-pop transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100')}>{c.name}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Rounded square company tile (logo or initials on the company colour), for lists. */
export function CompanyTile({ c, size = 36 }) {
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center overflow-hidden rounded-[10px] text-white" style={{ width: size, height: size, background: c.color }}>
      <Logo c={c} d={size * 1.25} />
    </span>
  );
}
