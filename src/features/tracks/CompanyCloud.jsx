import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { bubbleDiameter } from './bubbleSize';
import { COLOR_ICONS } from './colorIcons';
import { pack } from './pack';

export const hasLogo = (slug) => Boolean(COLOR_ICONS[slug]);

/**
 * The company's own logo in its own colours, fitted inside width × height. `small` uses the brand's
 * symbol where a wide logo would be too small to read. Needs a light background.
 */
export function CompanyLogo({ c, width, height, small }) {
  const [type, , mark] = COLOR_ICONS[c.slug] ?? [];
  if (!type) return null;
  return <img src={`/logos/color/${c.slug}${small && mark ? `-mark.${mark}` : `.${type}`}`} alt="" draggable="false" loading="lazy" className="shrink-0 object-contain" style={{ width, height }} />;
}

/** On a bubble, wide logos get a wider, shorter box so they carry the same weight as square ones. */
function BubbleLogo({ c, size }) {
  const ratio = COLOR_ICONS[c.slug]?.[1] ?? 1;
  const width = size * Math.min(1.75, Math.max(1, Math.sqrt(ratio) * 1.15));
  return <CompanyLogo c={c} width={ratio > 1.3 ? width : size} height={ratio > 1.3 ? Math.min(size, width / ratio) : size} />;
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
      <BubbleLogo c={c} size={d * 0.4} />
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

/** The company's logo on a white tile, for lists. `wide` gives long logos room to be read. */
export function CompanyTile({ c, size = 36, wide }) {
  const width = wide ? Math.round(size * 1.8) : size;
  const ratio = COLOR_ICONS[c.slug]?.[1] ?? 1;
  const long = ratio > 1.3;
  const pad = Math.max(2, Math.round(size * (long ? 0.09 : 0.12)));
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center overflow-hidden border border-black/10 bg-white" style={{ width, height: size, borderRadius: Math.min(10, size * 0.26) }}>
      <CompanyLogo c={c} width={width - pad * 2} height={size - pad * 2} small={!wide || (ratio > 4 && size < 40)} />
    </span>
  );
}
