import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { bubbleDiameter } from './bubbleSize';
import { COLOR_ICONS } from './colorIcons';
import { pack } from './pack';

/** No sharp site icon: tint the vector logo from /public/logos with the brand colour instead. */
const TINTED_LOGO = { accenture: '#a100ff', cisco: '#049fd9', amd: '#111111', infosys: '#007cc3', sap: '#0070f2', intel: '#0068b5', qualcomm: '#3253dc', tcs: '#1f1f5e' };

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

const WIDE_LOGOS = new Set(['cadence', 'zensar', 'dream11', 'juniper', 'kpit', 'ltimindtree', 'ntt-data', 'ola', 'persistent']);

export const hasLogo = (slug) => Boolean(COLOR_ICONS[slug] || TINTED_LOGO[slug]);

/** The company's own colour icon, sitting directly on the bubble. */
function ColorIcon({ c, size }) {
  const [failed, setFailed] = useState(!COLOR_ICONS[c.slug]);
  const box = WIDE_LOGOS.has(c.slug) ? { width: size * 1.75, height: size * 0.75 } : { width: size, height: size };
  if (TINTED_LOGO[c.slug]) return <span className="shrink-0" style={{ ...box, background: TINTED_LOGO[c.slug], mask: `url(/logos/${c.slug}.svg) center / contain no-repeat` }} />;
  if (failed) return <span className="font-display leading-none font-extrabold" style={{ fontSize: size * 0.7, color: `color-mix(in srgb, ${c.color} 80%, #000)` }}>{initials(c.name)}</span>;
  return <img src={`/logos/color/${c.slug}.${COLOR_ICONS[c.slug]}`} alt="" draggable="false" loading="lazy" className="shrink-0 rounded-[22%] object-contain" style={box} onError={() => setFailed(true)} />;
}

/** Scales with the bubble, and shrinks further if the longest word would not fit across it. */
function nameSize(name, d) {
  const longest = Math.max(...name.split(/[\s-]+/).map((w) => w.length));
  return Math.min(17, Math.max(9.5, d * 0.092), (d * 0.84) / (longest * 0.58));
}

/** One company: a light circle ringed in its colour, with its icon and name. Fills its parent. */
export function Bubble({ c, d }) {
  return (
    <Link
      to={`?company=${c.slug}`}
      aria-label={c.name}
      title={c.name}
      className="relative flex size-full flex-col items-center justify-center rounded-full no-underline transition-[scale,box-shadow] duration-300 hover:z-10 hover:scale-[1.08] focus-visible:z-10 focus-visible:scale-[1.08]"
      style={{
        gap: d * 0.05,
        color: '#14161a',
        // always a light face, so every logo keeps its own colours in light and dark themes
        background: `radial-gradient(circle at 50% 28%, #fff 42%, color-mix(in srgb, ${c.color} 20%, #fff))`,
        border: `${d >= 140 ? 3 : 2}px solid color-mix(in srgb, ${c.color} 55%, #fff)`,
        boxShadow: `0 ${Math.round(d * 0.11)}px ${Math.round(d * 0.2)}px -${Math.round(d * 0.11)}px color-mix(in srgb, ${c.color} 75%, transparent)`,
      }}
    >
      <ColorIcon c={c} size={d * 0.4} />
      <span className="line-clamp-2 max-w-[84%] text-center leading-[1.12] font-semibold tracking-[-0.01em]" style={{ fontSize: nameSize(c.name, d) }}>{c.name}</span>
    </Link>
  );
}

/** How much of its box the packing fills, and the smallest bubbles may shrink to. */
const PACK_FILL = 0.7;
const MIN_SCALE = 0.62;

/** Shrink a crowded cluster so the whole of it fits in about one screen; a small one stays full size. */
function fitScale(companies, width) {
  const area = companies.reduce((sum, c) => sum + Math.PI * (bubbleDiameter(c.slug) / 2) ** 2, 0);
  const room = width * Math.max(640, window.innerHeight - 80) * PACK_FILL;
  return Math.min(1, Math.max(MIN_SCALE, Math.sqrt(room / area)));
}

/** Packed field of company circles: the better it pays and the bigger it is, the bigger the circle. */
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

  const scale = width ? fitScale(companies, width) : 1;
  const layout = useMemo(() => {
    if (!width) return null;
    const { circles, height } = pack(companies.map((c) => ({ id: c.slug, r: (bubbleDiameter(c.slug) * scale) / 2 })), width);
    return { circles: new Map(circles.map((p) => [p.id, p])), height };
  }, [companies, width, scale]);

  return (
    <div ref={box} className="relative w-full transition-[height] duration-500" style={{ height: layout?.height ?? 400 }}>
      <ul className="m-0 list-none p-0" aria-label="Companies">
        {companies.map((c, i) => {
          const p = layout?.circles.get(c.slug);
          if (!p) return null;
          const d = p.r * 2;
          return (
            <li key={c.slug} className="company-orb absolute transition-[left,top] duration-500" style={{ left: p.x - p.r, top: p.y - p.r, width: d, height: d, '--i': i }}>
              <Bubble c={c} d={d} />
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
