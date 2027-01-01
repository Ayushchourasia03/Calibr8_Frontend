import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowUp, Building2, Crown, Flame, Info, Search, ShieldCheck, Trophy, Users } from 'lucide-react';
import { useMe, useRankings } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { RANKING_PERIODS, RANKING_SCOPES, RANKING_SCOPE_LABEL, TIERS } from '@/config';
import { rankFor } from '@/lib/scoring';
import { signInPath } from '@/lib/auth';
import { cn, fmt } from '@/lib/utils';
import { Avatar, Button, Card, EmptyState, ErrorState, Segmented, TierBadge, Toggle, Verified } from '@/components/ui';

/*
 * Rankings: where you stand, who leads, and the full board.
 * Order is by score (points from first solves). Rating is skill and sets the tier.
 */

const PAGE = 25;
const MEDAL = {
  1: { ring: 'linear-gradient(135deg,#fde68a,#f59e0b 55%,#b45309)', text: '#3b2500', label: 'Gold' },
  2: { ring: 'linear-gradient(135deg,#f1f5f9,#cbd5e1 55%,#64748b)', text: '#1e293b', label: 'Silver' },
  3: { ring: 'linear-gradient(135deg,#fed7aa,#d97706 55%,#7c2d12)', text: '#3a1606', label: 'Bronze' },
};

/** Leaderboards are public: never show an e-mail address, only the part before "@". */
const publicName = (name = '') => (name.includes('@') ? name.split('@')[0] : name);

function Gem({ tier, className }) {
  return <span aria-hidden="true" className={cn(`tier-gem-${tier.toLowerCase()} inline-block size-2.5 shrink-0 rotate-45 rounded-[3px] bg-[image:var(--tier-c)]`, className)} />;
}

/* ---------------- your standing ---------------- */

function Standing({ me, board, scope, loc }) {
  if (!me) {
    return (
      <Card variant="feature" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[12px] font-bold tracking-[0.08em] text-subtle uppercase">Your standing</span>
          <p className="m-0 mt-1 text-[22px] leading-tight font-semibold tracking-[-0.02em]">Where would you rank?</p>
          <p className="m-0 mt-1 text-[13.5px] text-muted">Sign in, solve today's question, and your name joins the board.</p>
        </div>
        <Button to={signInPath(loc)}>Find your rank</Button>
      </Card>
    );
  }
  const rows = board?.rows ?? [];
  const mine = rows.find((r) => r.me);
  const ahead = mine ? rows.find((r) => r.rank === mine.rank - 1) : rows.at(-1);
  const gap = ahead ? Math.max(1, ahead.score - (mine?.score ?? me.score) + 1) : 0;
  const total = board?.total ?? rows.length;
  const partial = rows.length < total; // more of the board can still be loaded
  const rank = rankFor(me.rating);
  return (
    <Card className="relative overflow-hidden p-0">
      <span aria-hidden="true" className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full bg-accent opacity-[0.07] blur-3xl" />
      <div className="relative grid grid-cols-2 gap-px bg-line sm:grid-cols-[1.15fr_1fr_1fr]">
        <div className="col-span-2 bg-card-solid p-5 sm:col-span-1">
          <span className="text-[12px] font-bold tracking-[0.08em] text-subtle uppercase">Your {RANKING_SCOPE_LABEL[scope].toLowerCase()} rank</span>
          <div className="mt-1 flex items-baseline gap-2">
            <b className={cn('font-display leading-none font-bold tabular-nums', mine ? 'text-[44px] tracking-[-0.04em]' : 'text-[24px] tracking-[-0.03em]')}>{mine ? `#${fmt(mine.rank)}` : board ? 'Not ranked yet' : '…'}</b>
            {mine && total > 0 && <span className="text-[13px] font-semibold text-muted">Top {Math.max(1, Math.round((mine.rank / total) * 100))}%</span>}
          </div>
          <p className="m-0 mt-2 text-[13px] text-muted">
            {!board ? 'Loading…' : mine ? (ahead ? <><ArrowUp size={13} className="mr-0.5 inline align-[-2px] text-success" aria-hidden="true" /><b className="text-fg tabular-nums">{fmt(gap)}</b> {gap === 1 ? 'point' : 'points'} to pass {publicName(ahead.name)}</> : 'You lead this board.') : partial ? <>Not in the top {rows.length}. <b className="text-fg tabular-nums">{fmt(gap)}</b> {gap === 1 ? 'point' : 'points'} to enter the top {rows.length}.</> : 'Solve a problem to join this board.'}
          </p>
        </div>
        <div className="bg-card-solid p-5">
          <span className="text-[12px] font-bold tracking-[0.08em] text-subtle uppercase">Score</span>
          <b className="mt-1 block font-display text-[30px] leading-none font-bold tabular-nums">{fmt(mine?.score ?? me.score)}</b>
          <p className="m-0 mt-2 text-[13px] text-muted">Points from first solves. Decides the order.</p>
        </div>
        <div className="bg-card-solid p-5">
          <span className="text-[12px] font-bold tracking-[0.08em] text-subtle uppercase">Tier</span>
          <div className="mt-1.5"><TierBadge tier={rank.name} /></div>
          <p className="m-0 mt-2 text-[13px] text-muted">Rating <b className="text-fg tabular-nums">{fmt(me.rating)}</b>. Shows skill, not volume.</p>
        </div>
      </div>
    </Card>
  );
}

/* ---------------- podium ---------------- */

function Podium({ rows }) {
  const top = rows.slice(0, 3);
  const order = [top[1], top[0], top[2]];
  const height = { 1: 'h-32', 2: 'h-24', 3: 'h-[76px]' };
  return (
    <ol className="m-0 grid list-none grid-cols-3 items-end gap-3 p-0 sm:gap-5" aria-label="Top three">
      {order.map((p) => {
        const m = MEDAL[p.rank];
        const first = p.rank === 1;
        const tier = rankFor(p.rating);
        return (
          <li key={p.rank} className="flex min-w-0 flex-col items-center text-center">
            <div className="relative mb-3">
              {first && <Crown size={22} className="absolute -top-6 left-1/2 -translate-x-1/2 text-[#f5b301] drop-shadow-[0_2px_6px_rgba(245,179,1,.45)]" aria-hidden="true" />}
              <span className="block rounded-full p-[3px]" style={{ background: m.ring }}>
                <Avatar initials={p.initials} size={first ? 76 : 60} className="ring-2 ring-[var(--card-solid)]" />
              </span>
              <span className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full text-[12px] font-extrabold ring-2 ring-[var(--bg)]" style={{ background: m.ring, color: m.text }} aria-label={`${m.label}, rank ${p.rank}`}>{p.rank}</span>
            </div>
            <b className={cn('max-w-full truncate', first ? 'text-[17px]' : 'text-[15px]')} title={publicName(p.name)}>{publicName(p.name)}{p.me && <span className="ml-1 text-accent-text">(you)</span>}</b>
            <span className="mt-0.5 inline-flex items-center gap-1.5 text-[12.5px] text-muted"><Gem tier={tier.tier.name} />{tier.name}</span>
            <div
              className={cn('relative mt-3 flex w-full flex-col items-center justify-start overflow-hidden rounded-t-[14px] border border-b-0 border-line-strong bg-card pt-3', height[p.rank])}
              style={{ backgroundImage: `linear-gradient(180deg, color-mix(in srgb, ${first ? '#f59e0b' : p.rank === 2 ? '#94a3b8' : '#d97706'} 16%, transparent), transparent 85%)` }}
            >
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px]" style={{ background: m.ring }} />
              <b className="font-display text-[22px] leading-none font-bold tabular-nums sm:text-[26px]">{fmt(p.score)}</b>
              <span className="mt-1 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">points</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------- the board ---------------- */

function BoardRow({ r, leader }) {
  const tier = rankFor(r.rating);
  const name = publicName(r.name);
  const pct = leader && r.score > 0 ? Math.max(4, Math.round((r.score / leader) * 100)) : 0;
  return (
    <li
      className={cn(
        'group grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3 transition-colors sm:grid-cols-[52px_minmax(0,1.6fr)_minmax(0,1fr)_88px_72px_72px] sm:px-5',
        r.me ? 'bg-fill-2 shadow-[inset_3px_0_0_var(--accent)]' : 'hover:bg-fill',
      )}
      aria-current={r.me ? 'true' : undefined}
    >
      <span className={cn('font-display text-[15px] font-bold tabular-nums', r.rank <= 3 ? '' : 'text-muted')}>
        {r.rank <= 3 ? <span className="inline-grid size-7 place-items-center rounded-full text-[12px]" style={{ background: MEDAL[r.rank].ring, color: MEDAL[r.rank].text }}>{r.rank}</span> : `#${fmt(r.rank)}`}
      </span>
      <span className="flex min-w-0 items-center gap-3">
        <Avatar initials={r.initials} size={34} />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            {r.me ? <Link to="/profile" className="truncate font-semibold text-fg no-underline hover:underline">{name}</Link> : <span className="truncate font-semibold">{name}</span>}
            {r.me && <span className="shrink-0 rounded-pill bg-accent px-1.5 py-px text-[10.5px] font-bold text-on-accent">YOU</span>}
            {r.strict >= 0.5 && <Verified label={`${Math.round(r.strict * 100)}% of solves in strict mode`} />}
          </span>
          <span className="flex items-center gap-1.5 truncate text-[12px] text-muted">
            <span className="sm:hidden inline-flex items-center gap-1"><Gem tier={tier.tier.name} />{tier.name}</span>
            {r.college && <><span className="sm:hidden">·</span><span className="truncate">{r.college}</span></>}
          </span>
        </span>
      </span>
      <span className="hidden min-w-0 items-center gap-2 sm:flex"><Gem tier={tier.tier.name} /><span className="truncate text-[13px] font-semibold">{tier.name}</span></span>
      <span className="hidden text-right sm:block">
        <b className="block tabular-nums">{fmt(r.score)}</b>
        <span className="mt-1 ml-auto block h-1 w-full overflow-hidden rounded-full bg-fill-2"><span className="block h-full rounded-full bg-grad" style={{ width: `${pct}%` }} /></span>
      </span>
      <span className="hidden text-right text-[13.5px] text-muted tabular-nums sm:block">{fmt(r.rating)}</span>
      <span className="text-right text-[13.5px] tabular-nums sm:text-muted">
        <b className="sm:hidden">{fmt(r.score)}</b>
        <span className="hidden items-center justify-end gap-1 sm:inline-flex">{r.streak > 0 ? <><Flame size={13} className={r.streak >= 7 ? 'text-[#ff8a3d]' : 'text-subtle'} aria-hidden="true" />{r.streak}</> : '—'}</span>
      </span>
    </li>
  );
}

function Board({ board, query, onQuery, hasMore, loadingMore, loadError, onLoadMore }) {
  const [shown, setShown] = useState(PAGE);
  const rows = board.rows;
  const leader = rows[0]?.score ?? 0;
  const q = query.trim().toLowerCase();
  const filtered = q ? rows.filter((r) => publicName(r.name).toLowerCase().includes(q) || r.college?.toLowerCase().includes(q)) : rows;
  const visible = q ? filtered : filtered.slice(0, shown);
  const mine = rows.find((r) => r.me);
  const mineHidden = mine && !visible.includes(mine);
  const total = board.total ?? rows.length;
  const more = filtered.length > shown || hasMore;
  const showMore = () => {
    if (shown + PAGE > rows.length && hasMore) onLoadMore();
    setShown((n) => n + PAGE);
  };
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
        <b className="text-[15px]">Leaderboard</b>
        <span className="text-[13px] text-muted">{fmt(total)} {total === 1 ? 'person' : 'people'}{q && rows.length < total ? ` · searching the top ${fmt(rows.length)}` : ''}</span>
        <label className="relative ml-auto w-full max-w-[240px] max-sm:max-w-none">
          <span className="sr-only">Search the board</span>
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Find a name or college" className="h-9 w-full rounded-pill border border-line bg-fill pr-3 pl-9 text-[13px] placeholder:text-subtle focus:border-accent focus:outline-none" />
        </label>
      </div>
      <div className="hidden grid-cols-[52px_minmax(0,1.6fr)_minmax(0,1fr)_88px_72px_72px] gap-x-3 border-b border-line bg-fill px-5 py-2 text-[11px] font-bold tracking-[0.08em] text-subtle uppercase sm:grid" aria-hidden="true">
        <span>Rank</span><span>Name</span><span>Tier</span><span className="text-right">Score</span><span className="text-right">Rating</span><span className="text-right">Streak</span>
      </div>
      {visible.length ? (
        <ol className="m-0 list-none divide-y divide-line p-0" aria-label="Leaderboard">
          {visible.map((r) => <BoardRow key={r.rank} r={r} leader={leader} />)}
        </ol>
      ) : (
        <p className="m-0 px-5 py-8 text-center text-[13.5px] text-muted">Nobody matches “{query}”.</p>
      )}
      {mineHidden && !q && (
        <div className="sticky bottom-0 border-t border-line-strong bg-card-solid/95 glass">
          <ol className="m-0 list-none p-0" aria-label="Your row"><BoardRow r={mine} leader={leader} /></ol>
        </div>
      )}
      {!q && more && (
        <div className="border-t border-line p-3 text-center">
          {loadError && <p role="alert" className="m-0 mb-2 text-[13px] text-danger">Could not load more. Try again.</p>}
          <Button size="sm" variant="ghost" loading={loadingMore} onClick={loadError ? onLoadMore : showMore}>Show more</Button>
        </div>
      )}
    </Card>
  );
}

/* ---------------- side: tiers on this board, how it works ---------------- */

function TierSpread({ rows }) {
  const counts = TIERS.map((t) => ({ t, n: rows.filter((r) => rankFor(r.rating).tier.name === t.name).length })).reverse();
  const max = Math.max(1, ...counts.map((c) => c.n));
  return (
    <Card>
      <b className="text-[15px]">Tiers on this board</b>
      <p className="m-0 mt-0.5 mb-4 text-[12.5px] text-muted">How skill is spread among the {fmt(rows.length)} people loaded.</p>
      <ul className="m-0 grid list-none gap-2 p-0">
        {counts.map(({ t, n }) => (
          <li key={t.name} className="grid grid-cols-[84px_1fr_28px] items-center gap-2.5 text-[13px]">
            <span className="inline-flex items-center gap-2 font-semibold"><Gem tier={t.name} />{t.name}</span>
            <span className="h-2 overflow-hidden rounded-full bg-fill-2"><span className={cn(`tier-gem-${t.name.toLowerCase()} block h-full rounded-full bg-[image:var(--tier-c)]`)} style={{ width: `${(n / max) * 100}%` }} /></span>
            <span className="text-right text-muted tabular-nums">{n}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function HowItWorks() {
  const items = [
    [<Trophy size={15} aria-hidden="true" />, 'Score sets the order', 'Points from your first solve of each problem. Harder problems and strict mode earn more.'],
    [<Info size={15} aria-hidden="true" />, 'Rating sets your tier', 'Rises when you solve at the right level. Seven tiers, three steps each.'],
    [<ShieldCheck size={15} aria-hidden="true" />, 'Strict badge', 'Shown when at least half of someone’s solves were in strict mode.'],
  ];
  return (
    <Card>
      <b className="text-[15px]">How ranking works</b>
      <ul className="m-0 mt-3 grid list-none gap-3.5 p-0">
        {items.map(([icon, t, d]) => (
          <li key={t} className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-fill-2 text-accent-text">{icon}</span>
            <span><b className="block text-[13.5px]">{t}</b><span className="text-[12.5px] leading-snug text-muted">{d}</span></span>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-4 border-t border-line pt-3 text-[12px] text-subtle">Coins, themes and money never move your rank.</p>
    </Card>
  );
}

/* ---------------- page ---------------- */

function BoardArea({ scope, period, strictOnly, me, loc }) {
  const q = useRankings({ scope, period, strictOnly });
  const [query, setQuery] = useState('');
  const d = q.data;
  const body = useMemo(() => {
    if (q.isPending) return <div className="h-[420px] animate-pulse rounded-xl bg-fill" />;
    if (q.isError && !d) return <ErrorState error={q.error} onRetry={q.refetch} />;
    const label = { college: 'college', state: 'state', batch: 'batch', country: 'country' }[d.missingField];
    if (d.needsSignIn) return <Card><EmptyState title="Sign in to see this board" action={<Button to={signInPath(loc)}>Log in</Button>}>Regional boards compare you with people from your own college, state or batch.</EmptyState></Card>;
    if (d.missingField) return <Card><EmptyState title={`Add your ${label} to see this board`} action={<Button to="/settings#college">Add it in Settings</Button>}>This board lists people with the same {label} as you.</EmptyState></Card>;
    if (!d.rows.length) return <Card><EmptyState title="Nobody here yet">Solve a problem to be the first on this board.</EmptyState></Card>;
    return null;
  }, [q.isPending, q.isError, q.error, q.refetch, d, loc]);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-5">
        {!(d?.needsSignIn || d?.missingField) && <Standing me={me} board={d} scope={scope} loc={loc} />}
        {body ?? (
          <>
            {scope === 'college' && d.college?.verified && <p className="m-0 inline-flex items-center gap-2 text-[13px] text-muted"><Building2 size={15} aria-hidden="true" /><b className="text-fg">{d.college.name}</b> · verified by institutional email</p>}
            {d.rows.length >= 3 && <Card className="px-4 pt-8 pb-0 sm:px-8"><Podium rows={d.rows} /></Card>}
            <Board key={scope} board={d} query={query} onQuery={setQuery} hasMore={q.hasNextPage} loadingMore={q.isFetchingNextPage} loadError={q.isFetchNextPageError} onLoadMore={() => q.fetchNextPage()} />
          </>
        )}
      </div>
      <aside className="flex flex-col gap-5 lg:sticky lg:top-[94px]">
        {!body && d?.rows?.length > 0 && <TierSpread rows={d.rows} />}
        <HowItWorks />
      </aside>
    </div>
  );
}

export function RankingsPage() {
  const loc = useLocation();
  const [scope, setScope] = useState('global');
  const [period, setPeriod] = useState('season');
  const [strictOnly, setStrictOnly] = useState(false);
  const { data: me } = useMe();
  return (
    <>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-[clamp(28px,3vw,36px)] tracking-[-0.035em] text-title">Rankings</h1>
          <p className="m-0 mt-1 max-w-[560px] text-[15px] text-muted">Every point here was earned inside Calibr8, one first solve at a time.</p>
        </div>
        {me && <Button variant="ghost" size="sm" to="/settings#college"><Building2 size={15} aria-hidden="true" /> {me.college?.name ? 'Edit college' : 'Add your college'}</Button>}
      </header>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Board" className="flex max-w-full gap-1 overflow-x-auto rounded-pill border border-line bg-fill p-1 [scrollbar-width:none]">
          {RANKING_SCOPES.map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={scope === s}
              onClick={() => setScope(s)}
              className={cn('h-9 shrink-0 cursor-pointer rounded-pill px-4 text-[13.5px] font-semibold whitespace-nowrap transition-colors', scope === s ? 'bg-grad text-on-accent shadow-btn' : 'text-muted hover:text-fg')}
            >
              {s === 'global' ? <Users size={14} className="mr-1.5 inline align-[-2px]" aria-hidden="true" /> : null}{RANKING_SCOPE_LABEL[s]}
            </button>
          ))}
        </div>
        {USE_MOCKS && (
          <>
            <Segmented label="Period" value={period} onChange={setPeriod} options={RANKING_PERIODS.map((p) => ({ value: p.id, label: p.label }))} />
            <Toggle label={<span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} aria-hidden="true" /> Strict only</span>} checked={strictOnly} onChange={setStrictOnly} className="text-[13px]" />
          </>
        )}
      </div>

      <BoardArea key={scope} scope={scope} period={period} strictOnly={strictOnly} me={me} loc={loc} />
    </>
  );
}
