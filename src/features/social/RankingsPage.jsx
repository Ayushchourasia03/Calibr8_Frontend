import { useState } from 'react';
import { Link } from 'react-router';
import { Building2, Flame, ShieldCheck, Users } from 'lucide-react';
import { useRankings } from '@/api/hooks';
import { FLAGS, RANKING_PERIODS, RANKING_SCOPES, RANKING_SCOPE_LABEL } from '@/config';
import { tierFor } from '@/lib/scoring';
import { cn, fmt } from '@/lib/utils';
import { Avatar, Banner, Button, Card, PageSkeleton, PageHeader, Segmented, Stat, Table, Tabs, Tag, TierBadge, Toggle, Verified } from '@/components/ui';

function Row({ r }) {
  return (
    <tr className={cn(r.me && 'bg-fill-2 font-semibold [&>td:first-child]:shadow-[inset_3px_0_0_var(--accent)]')}>
      <td className="tabular-nums"><b>{fmt(r.rank)}</b></td>
      <td><span className="flex items-center gap-2"><Avatar initials={r.initials} size={30} /><Link to={r.me ? '/profile' : '/u/demo'} className="font-semibold text-fg no-underline hover:underline">{r.name}</Link>{r.me && <Tag tone="accent">You</Tag>}</span></td>
      <td><TierBadge tier={tierFor(r.rating).name} /></td>
      <td className="text-right tabular-nums">{fmt(r.rating)}</td>
      <td className="text-right tabular-nums">{fmt(r.score)}</td>
      <td className="text-right tabular-nums">{r.streak}{r.streak >= 30 && <Flame size={13} className="ml-1 inline text-[#ff8a3d]" aria-label="30+ days" />}</td>
      <td className="text-right"><span className="inline-flex items-center gap-1.5"><Verified />{Math.round(r.strict * 100)}%</span></td>
    </tr>
  );
}

function Board({ scope, period, strictOnly }) {
  const q = useRankings({ scope, period, strictOnly });
  if (q.isPending) return <PageSkeleton />;
  const d = q.data;
  return (
    <>
      {scope === 'college' && d.college?.verified && <Banner tone="success" icon={Building2} className="mb-3"><span className="text-[13px]"><b>{d.college.name}</b> · verified by institutional email</span></Banner>}
      {scope === 'friends' && !FLAGS.friendsBoard && <Banner icon={Users} className="mb-3"><span className="text-[13px]">Friends are coming later. This is a preview with sample data.</span></Banner>}
      <Table caption={`${RANKING_SCOPE_LABEL[scope]} leaderboard`} head={['Rank', 'Name', 'Tier', ['Rating', 'right'], ['Score', 'right'], ['Streak', 'right'], ['Strict', 'right']]}>
        {d.rows.map((r) => <Row key={r.rank} r={r} />)}
        <tr><td colSpan={7} className="text-center text-[13px] text-muted">· · ·</td></tr>
        {d.around.map((r) => <Row key={r.rank} r={r} />)}
      </Table>
    </>
  );
}

export function RankingsPage() {
  const [scope, setScope] = useState('college');
  const [period, setPeriod] = useState('season');
  const [strictOnly, setStrictOnly] = useState(false);
  const top = useRankings({ scope, period, strictOnly }).data;
  const podium = top?.rows.slice(0, 3) ?? [];
  return (
    <>
      <PageHeader title="Rankings" lead="Rating shows skill, score shows steady work. Both are shown, and every point was earned inside Calibr8." actions={<Button variant="ghost" to="/settings#college"><Building2 size={16} aria-hidden="true" /> Verify college</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card pad="sm"><Stat label="Your global rank" value="21,480" delta="↑ 1,120 this week" /></Card>
        <Card pad="sm"><Stat label="College rank" value={top ? fmt(top.me.rank) : '…'} delta="↑ 9" /></Card>
        <Card pad="sm"><Stat size="sm" label="Top college" value="Sample Tech Univ." /></Card>
        <Card pad="sm"><Stat label="Season ends" value={top ? `${top.seasonEndsInDays} days` : '…'} /></Card>
      </div>
      {podium.length === 3 && (
        <ol className="m-0 mb-6 grid list-none items-end gap-4 p-0 md:grid-cols-[1fr_1.15fr_1fr]">
          {[podium[1], podium[0], podium[2]].map((p) => (
            <Card as="li" key={p.rank} variant={p.rank === 1 ? 'feature' : 'default'} className={cn('flex flex-col items-center text-center', p.rank === 1 && 'py-8 max-md:order-first')}>
              <span className={cn('mb-2.5 inline-block rounded-pill px-2.5 py-1 font-mono text-[13px] font-extrabold tracking-[0.1em]', p.rank === 1 ? 'bg-[linear-gradient(135deg,#f59e0b,#fde68a)] text-[#3b2500]' : 'bg-fill-2 text-accent-text')}>#{p.rank}</span>
              <Avatar initials={p.initials} size={58} className="mb-2.5" />
              <b>{p.name}</b>
              <span className="text-[13px] text-muted">{tierFor(p.rating).name} · {fmt(p.rating)}</span>
              {p.rank === 1 && <Tag tone="ok" className="mt-2"><ShieldCheck size={12} aria-hidden="true" /> {Math.round(p.strict * 100)}% strict</Tag>}
            </Card>
          ))}
        </ol>
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Period" value={period} onChange={setPeriod} options={RANKING_PERIODS.map((p) => ({ value: p.id, label: p.label }))} />
        <Toggle label={<span className="inline-flex items-center gap-1.5"><ShieldCheck size={15} aria-hidden="true" /> Strict only</span>} checked={strictOnly} onChange={setStrictOnly} className="text-[13px]" />
      </div>
      <Tabs label="Leaderboard scope" value={scope} onChange={setScope} tabs={RANKING_SCOPES.map((s) => ({ id: s, label: RANKING_SCOPE_LABEL[s], content: <Board scope={s} period={period} strictOnly={strictOnly} /> }))} />
      <p className="mt-3 text-xs text-muted">Strict % is the share of solves done in strict mode. Weekly and seasonal boards give newcomers a fair chance.</p>
    </>
  );
}
