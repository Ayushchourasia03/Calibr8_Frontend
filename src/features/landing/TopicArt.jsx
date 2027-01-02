/*
 * A small drawing for each topic, white on the card's colour. Every one shows the idea itself
 * (a window over a row, a path through a graph), so a card is recognisable before it is read.
 */
const W = '#fff';
const Tiles = ({ items, y = 36, size = 38, gap = 8 }) => {
  const x0 = (300 - items.length * (size + gap) + gap) / 2;
  return items.map((t, i) => {
    const x = x0 + i * (size + gap);
    return (
      <g key={i}>
        <rect x={x} y={y} width={size} height={size} rx="9" fill={t ? W : 'none'} fillOpacity={t ? 0.94 : 0} stroke={W} strokeWidth="2.5" strokeDasharray={t ? undefined : '5 5'} />
        {t && <text x={x + size / 2} y={y + size / 2 + 7} textAnchor="middle" fontSize="20" fontWeight="700" fill="#15161b">{t}</text>}
      </g>
    );
  });
};
const Dot = ({ x, y, r = 9, on = true }) => <circle cx={x} cy={y} r={r} fill={W} fillOpacity={on ? 1 : 0.42} />;
const Line = ({ d, on = true, w = 3 }) => <path d={d} fill="none" stroke={W} strokeOpacity={on ? 1 : 0.42} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;

const TREE = [[150, 20], [95, 54], [205, 54], [68, 90], [122, 90], [178, 90], [232, 90]];
const CITY = 'M28 94 V58 H68 V34 H112 V66 H140 V20 H186 V50 H222 V72 H272 V94';
const HEIGHTS = [26, 40, 34, 52, 60, 56, 48, 66, 30, 44, 24];
const SORTED = [16, 24, 32, 40, 48, 56, 64, 72, 80];

const ART = {
  Strings: () => <><Tiles items={['s', 'd', 'r', 'o', 'w']} y={22} /><Line d="M58 84 H242 M58 84 l10 -8 M58 84 l10 8" /></>,
  Arrays: () => <Tiles items={['1', '2', '3', '', '5']} />,
  Stacks: () => <g fill={W} fontSize="58" fontWeight="700" textAnchor="middle">{['{', '[', '(', ')', ']', '}'].map((c, i) => <text key={i} x={52 + i * 39} y="74" fillOpacity={[0.5, 0.75, 1, 1, 0.75, 0.5][i]}>{c}</text>)}</g>,
  Hashing: () => <>{[22, 44, 66, 88].map((y, i) => <g key={y}><Line on={i === 1} d={`M72 ${y} C130 ${y} 140 ${[66, 26, 90, 48][i]} 196 ${[66, 26, 90, 48][i]}`} /><Dot x={66} y={y} r={7} on={i === 1} /></g>)}{[26, 48, 70, 90].map((y, i) => <rect key={y} x="198" y={y - 8} width="54" height="16" rx="5" fill={W} fillOpacity={i === 0 ? 1 : 0.42} />)}</>,
  'Sliding window': () => <>{HEIGHTS.map((h, i) => <rect key={i} x={27 + i * 23} y={92 - h} width="16" height={h} rx="4" fill={W} fillOpacity={i > 2 && i < 8 ? 1 : 0.4} />)}<rect x="89" y="14" width="122" height="86" rx="12" fill="none" stroke={W} strokeWidth="3" /></>,
  'Binary search': () => <>{SORTED.map((h, i) => <rect key={h} x={42 + i * 25} y={98 - h} width="17" height={h} rx="4" fill={W} fillOpacity={i < 4 ? 0.35 : i === 6 ? 1 : 0.62} />)}<Line d="M200.5 4 v16 m-6 -6 l6 6 l6 -6" /></>,
  Trees: () => <>{[[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].map(([a, b]) => <Line key={`${a}${b}`} on={a === 0 || b === 5} d={`M${TREE[a].join(' ')} L${TREE[b].join(' ')}`} />)}{TREE.map(([x, y], i) => <Dot key={i} x={x} y={y} on={[0, 1, 2, 5].includes(i)} r={10} />)}</>,
  Graphs: () => <><Line on={false} d="M48 78 L104 90 L168 78 L252 84 M104 90 L112 28 L196 22 L252 84 M168 78 L196 22" /><Line w={4.5} d="M48 78 L112 28 L168 78 L252 30" />{[[104, 90], [196, 22], [252, 84]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="8" fill={W} fillOpacity="0.6" /></g>)}{[[48, 78], [112, 28], [168, 78], [252, 30]].map(([x, y]) => <Dot key={x} x={x} y={y} r={11} />)}</>,
  'Dynamic programming': () => <>{Array.from({ length: 36 }, (_, k) => { const c = k % 9; const r = Math.floor(k / 9); return <rect key={k} x={43 + c * 24} y={10 + r * 24} width="19" height="19" rx="5" fill={W} fillOpacity={[[0, 1], [1, 2, 3], [3, 4, 5, 6], [6, 7, 8]][r].includes(c) ? 1 : 0.32} />; })}</>,
  Heaps: () => <><Line w={6} on={false} d="M30 20 H92 C140 20 130 55 168 55 M30 55 H168 M30 90 H92 C140 90 130 55 168 55" /><Line w={6} d="M168 55 H262" />{[[44, 20], [70, 55], [56, 90], [100, 55]].map(([x, y]) => <Dot key={x} x={x} y={y} r={8} />)}{[190, 218, 246].map((x) => <circle key={x} cx={x} cy="55" r="10" fill={W} stroke="rgba(0,0,0,.18)" strokeWidth="2" />)}</>,
  'Sweep line': () => <><path d={`${CITY} Z`} fill={W} fillOpacity="0.32" /><Line w={4} d={CITY} /><Line d="M163 6 V104" /><Dot x={163} y={20} r={7} /></>,
};

export function TopicArt({ topic, className }) {
  const Art = ART[topic];
  return Art ? <svg viewBox="0 0 300 110" aria-hidden="true" className={className}><Art /></svg> : null;
}
