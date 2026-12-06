/**
 * The store themes. Slugs match the backend theme catalogue (GET /api/themes).
 * 'default' is Monochrome and free. Each theme's look lives in src/styles/skins.css;
 * its fonts are loaded from Google Fonts only when the theme is used or previewed.
 */
export const THEMES = [
  {
    id: 'default',
    name: 'Monochrome',
    note: 'Graphite and white. No colour, no noise. Free, light and dark.',
    preview: ['#0b0b0b', 'linear-gradient(180deg,#fafafa,#cfcfcf)', '#1b1b1b', 8, 'Inter'],
  },
  {
    id: 'frost',
    name: 'Frost',
    note: 'Icy mint on deep slate, frosted glass and a slow snowfall.',
    fonts: 'Manrope:wght@400..800&family=Sora:wght@400..700',
    preview: ['linear-gradient(160deg,#0c2226,#061015 70%)', 'linear-gradient(90deg,#14b8a6,#38bdf8)', 'rgba(153,246,228,.09)', 14, 'Sora'],
  },
  {
    id: 'arcade',
    name: 'Arcade',
    note: 'Pixel headlines, square corners, hard shadows and CRT scanlines.',
    fonts: 'Chakra+Petch:wght@400;500;600;700&family=Silkscreen:wght@400;700',
    preview: ['repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0 1px,transparent 1px 3px),#0b0d07', 'linear-gradient(90deg,#84cc16,#a3e635)', '#191d10', 0, 'Silkscreen'],
  },
  {
    id: 'racer',
    name: 'Racer',
    note: 'Carbon fibre, racing red and silver, with speed lines on the move.',
    fonts: 'Titillium+Web:wght@400;600;700&family=Russo+One',
    preview: ['linear-gradient(45deg,rgba(255,255,255,.03) 25%,transparent 25% 75%,rgba(255,255,255,.03) 75%) 0 0/8px 8px,#0c0d0f', 'linear-gradient(90deg,#b91c28,#ff6a5c)', 'rgba(229,231,235,.08)', 4, 'Russo One'],
  },
  {
    id: 'pearl',
    name: 'Pearl',
    note: 'Soft iridescence, a refined serif and pillowy rounded cards.',
    fonts: 'DM+Sans:opsz,wght@9..40,400..700&family=Fraunces:opsz,wght@9..144,400..700',
    preview: ['radial-gradient(60% 60% at 20% 20%,rgba(244,172,210,.6),transparent),radial-gradient(60% 60% at 90% 80%,rgba(166,220,236,.6),transparent),#f7f4f6', 'linear-gradient(90deg,#c77dff,#e58fbf,#7cc8dc)', 'rgba(255,255,255,.75)', 18, 'Fraunces'],
  },
  {
    id: 'editorial',
    name: 'Editorial',
    note: 'A printed broadsheet: serif type, hairline rules and paper grain.',
    fonts: 'Newsreader:opsz,wght@6..72,400..700&family=Playfair+Display:wght@500..800',
    preview: ['#f4efe4', '#1a1610', '#fbf8f0', 0, 'Playfair Display'],
  },
  {
    id: 'orbit',
    name: 'Orbit',
    note: 'Deep space: cyan and violet over a slowly drifting star field.',
    fonts: 'Space+Grotesk:wght@400..700&family=Space+Mono:wght@400;700',
    preview: ['radial-gradient(1px 1px at 20% 30%,#fff 98%,transparent),radial-gradient(1px 1px at 70% 60%,#fff 98%,transparent),radial-gradient(1.5px 1.5px at 45% 80%,#7cf0ff 98%,transparent),#03030c', 'linear-gradient(90deg,#35e6ff,#a78bfa)', 'rgba(170,200,255,.08)', 12, 'Space Grotesk'],
  },
  {
    id: 'anime',
    name: 'Sakura Manga',
    note: 'Blossom pink and plum ink, screen tone and drifting petals.',
    fonts: 'M+PLUS+Rounded+1c:wght@400;500;700;800&family=Zen+Maru+Gothic:wght@500;700;900',
    preview: ['radial-gradient(circle at 6px 6px,rgba(224,69,123,.12) 1.4px,transparent 1.6px) 0 0/12px 12px,#fff5f7', 'linear-gradient(90deg,#ff6f9e,#b04bc5)', 'rgba(255,255,255,.9)', 18, 'Zen Maru Gothic'],
  },
  {
    id: 'comic',
    name: 'Hero Comic',
    note: 'Bold ink outlines, offset print shadows and halftone dots.',
    fonts: 'Bangers&family=Comic+Neue:wght@400;700',
    preview: ['radial-gradient(circle at 7px 7px,rgba(0,113,206,.18) 2.2px,transparent 2.6px) 0 0/14px 14px,#fff8e1', 'linear-gradient(180deg,#ff3b3b,#e5232b)', '#ffffff', 8, 'Bangers', '3px 3px 0 #111, 0 0 0 2px #111'],
  },
  {
    id: 'storybook',
    name: 'Storybook Kingdom',
    note: 'Parchment, engraved capitals, gilt edges and rising golden motes.',
    fonts: 'Cinzel:wght@500..800&family=Lora:wght@400..700',
    preview: ['radial-gradient(80% 80% at 50% 40%,#fbf3dd,#e8d7ae)', 'linear-gradient(90deg,#2f6b4f,#1f4d3a)', '#fbf5e6', 10, 'Cinzel', '0 0 0 1px #c9922e'],
  },
];

export const THEME_IDS = THEMES.map((t) => t.id);
export const themeById = (id) => THEMES.find((t) => t.id === id);

/**
 * Old and retired slugs. 'mono' became the free default, so anyone who had it keeps the same look.
 * pixel / neon / race were early prototypes.
 */
const RETIRED = { mono: 'default', pixel: 'default', neon: 'default', race: 'default' };
export const normaliseSkin = (id) => (THEME_IDS.includes(id) ? id : RETIRED[id] ?? 'default');

/** Adds the Google Fonts stylesheet for a theme, once. */
export function loadThemeFonts(id) {
  const t = themeById(id);
  if (!t?.fonts || typeof document === 'undefined') return;
  const key = `theme-fonts-${id}`;
  if (document.getElementById(key)) return;
  const link = document.createElement('link');
  link.id = key;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${t.fonts}&display=swap`;
  document.head.appendChild(link);
}
