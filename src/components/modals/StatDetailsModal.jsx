import { Fragment } from 'react';
import { Flame, Gift, Shield, Snowflake } from 'lucide-react';
import { TIERS } from '@/config';
import { USE_MOCKS } from '@/api/client';
import { useDaily, useStore } from '@/api/hooks';
import { tierProgress } from '@/lib/scoring';
import { fmt } from '@/lib/utils';
import { Banner, Button, Card, Coin, List, Modal, Stat, Table, Tag, TierBadge, TierTrack } from '@/components/ui';
import { WeekStrip } from '@/components/layout/WeekStrip';

/** Details for the four top-bar stat chips. kind: score | tier | coins | streak */
export function StatDetailsModal({ kind, me, onClose }) {
  const { data: daily } = useDaily();
  if (!kind || !me) return null;
  const tp = tierProgress(me.rating);
  const content = {
    score: {
      title: 'Score',
      body: (
        <>
          <p className="text-muted">Lifetime points from solved questions. Score decides your rank and is <strong className="text-fg">never spent</strong>.</p>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <Stat label="Lifetime" value={fmt(me.score)} />
            {me.scoreWeek != null ? <Stat label="This week" value={`+${me.scoreWeek}`} /> : <Stat label="Rating" value={fmt(me.rating)} />}
            <Stat label="Strict share" value={`${Math.round(me.strictShare * 100)}%`} />
          </div>
          <h3 className="mt-6 text-[17px]">How a solve is scored</h3>
          {USE_MOCKS ? (
            <>
              <div className="rounded-md border border-line bg-code px-4 py-3 font-mono text-[13px] leading-loose text-code-fg">
                score = problem_score × tier_share × mode − hints
                <br />
                <span className="text-muted">tier_share 0.30 · 0.65 · 1.00 &nbsp; mode 1.0× relaxed · 1.5× strict</span>
              </div>
              <p className="mt-3 text-[13px] text-muted">Improving an old result credits only the difference.</p>
            </>
          ) : (
            <>
              <div className="rounded-md border border-line bg-code px-4 py-3 font-mono text-[13px] leading-loose text-code-fg">
                Easy 10 · Medium 15 · Hard 25 points
                <br />
                <span className="text-muted">when all three tiers pass, on your first solve of a problem</span>
              </div>
              <p className="mt-3 text-[13px] text-muted">Solving a problem again later does not add points. Rating rises with each first solve, more for harder problems.</p>
            </>
          )}
        </>
      ),
      footer: <><Button variant="ghost" to="/rankings" onClick={onClose}>See rankings</Button><Button to="/profile" onClick={onClose}>{USE_MOCKS ? 'Rating chart' : 'Your profile'}</Button></>,
    },
    tier: {
      title: 'Tier',
      body: (
        <>
          <div className="flex flex-wrap items-center gap-3"><TierBadge tier={tp.rank.name} /><span className="text-muted">Overall rating <b className="text-fg tabular-nums">{fmt(me.rating)}</b></span></div>
          <div className="mt-4"><TierTrack current={tp.rank.name} progress={tp.progress} /></div>
          {tp.next && <p className="mt-3 text-[13px] text-muted">{tp.toNext} rating to {tp.next.name}. Each tier has three steps, 1 to 3. Your tier comes from your overall rating, which grows when you solve questions at the right level.</p>}
          <List className="mt-3">
            {TIERS.map((t) => (
              <Fragment key={t.name}>
                <TierBadge tier={t.name} />
                <span className="grow text-right text-[13px] text-muted">{t.label}</span>
                {t.name === tp.tier.name && <Tag tone="accent">You · {tp.rank.step}</Tag>}
              </Fragment>
            ))}
          </List>
          {me.demotionShieldDays > 0 && (
            <Banner icon={Shield} className="mt-4"><strong>Demotion shield active for {me.demotionShieldDays} more days.</strong> One bad week will not drop you back. Every rank-up also gives <b>3 free visualizer runs</b>{USE_MOCKS ? '' : ' once they go live'}.</Banner>
          )}
        </>
      ),
      footer: <Button to="/today" onClick={onClose}>Practise today</Button>,
    },
    coins: {
      title: 'Coins',
      body: (
        <>
          <p className="text-muted">{USE_MOCKS ? 'Coins are earned with every solve and spent in the Store.' : 'You earn +1 coin for your first visit each day and +2 for solving the daily problem. Spend them on themes in the Store.'} They can never buy score or rating.</p>
          <div className="my-4 flex items-center gap-3"><Coin size={34} /><span className="font-display text-[34px] font-bold tabular-nums">{fmt(me.coins)}</span></div>
          <RecentCoins />
        </>
      ),
      footer: <><Button variant="ghost" to="/store?tab=history" onClick={onClose}>Full history</Button><Button to="/store" onClick={onClose}>Open Store</Button></>,
    },
    streak: {
      title: 'Streak',
      body: (
        <>
          <div className="flex flex-wrap items-center gap-3"><Flame size={28} className="text-streak" aria-hidden="true" /><span className="font-display text-[34px] font-bold">{me.streak} days</span><Tag>Longest: {me.longestStreak}</Tag></div>
          <p className="mt-1 text-muted">A streak counts consecutive days with the daily question completed.</p>
          <div className="mt-4"><WeekStrip /></div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {me.freezes > 0 && <Card pad="sm"><div className="flex items-center gap-2 font-semibold"><Snowflake size={16} aria-hidden="true" />{me.freezes} freezes left</div><p className="mt-1 text-[13px] text-muted">A freeze protects one missed day automatically.</p></Card>}
            <Card pad="sm"><div className="flex items-center gap-2 font-semibold"><Gift size={16} aria-hidden="true" />+2 coins a day</div><p className="mt-1 text-[13px] text-muted">Each daily problem you solve adds 2 coins and one day to your streak. A new one arrives at midnight, India time.</p></Card>
          </div>
        </>
      ),
      footer: daily?.done ? <Button to="/problems" onClick={onClose}>Take a stretch question</Button> : <Button to="/today" onClick={onClose}>Do today’s question</Button>,
    },
  }[kind];
  return <Modal open title={content.title} onClose={onClose} footer={content.footer}>{content.body}</Modal>;
}

/** Latest coin ledger entries (real API: /api/coins/history through the store query). */
function RecentCoins() {
  const { data } = useStore();
  const rows = (data?.ledger ?? []).slice(0, 4);
  if (!rows.length) return <p className="text-[13px] text-muted">No coin activity yet.</p>;
  return (
    <Table compact head={['Recent', ['Coins', 'right']]}>
      {rows.map(([d, w, c], i) => (
        <tr key={i}><td>{w} <span className="text-xs text-muted">· {d}</span></td><td className={c > 0 ? 'text-right text-success' : 'text-right text-danger'}>{c > 0 ? `+${c}` : `−${-c}`}</td></tr>
      ))}
    </Table>
  );
}
