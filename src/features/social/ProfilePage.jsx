import { useEffect, useRef, useState } from 'react';
import { LevelPickerModal } from '@/components/modals/LevelPickerModal';
import { useLocation, useParams } from 'react-router';
import { ArrowLeft, Building2, Copy, Download, Lightbulb, Settings, Share2, ShieldCheck, Video } from 'lucide-react';
import { useMe, useProfile } from '@/api/hooks';
import { LEVEL_LABEL } from '@/config';
import { rankFor, tierProgress } from '@/lib/scoring';
import { cn, fmt } from '@/lib/utils';
import { Avatar, Button, Card, CardHead, EmptyState, ErrorState, Icon, IconBox, List, Modal, Segmented, Skeleton, Stat, Status, Table, Tag, TierBadge, TierTrack, Verified, useToast } from '@/components/ui';
import { LogoMark } from '@/components/layout/Logo';
import { GithubProfilePanel } from './GithubProfilePanel';
import { GithubProjectsPanel } from './GithubProjectsPanel';
import { drawShareCard } from './shareCard';

function RatingChart({ data }) {
  // drawn at the card's own width, so a wide card gets a longer chart and not bigger text
  const ref = useRef(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const size = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) setW(Math.round(e.contentRect.width)); });
    size.observe(ref.current);
    return () => size.disconnect();
  }, []);
  const H = 270, pad = 38;
  const X = (i) => pad + (i * (W - pad - 10)) / (data.length - 1);
  const Y = (v) => H - 24 - ((v - 1000) * (H - 50)) / 300;
  const line = data.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const area = `M${X(0)},${Y(data[0])} ${data.map((v, i) => `L${X(i)},${Y(v)}`).join(' ')} L${X(data.length - 1)},${H - 24} L${X(0)},${H - 24} Z`;
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="block h-[270px] w-full overflow-visible" role="img" aria-label={`Overall rating over 30 days, from ${data[0]} to ${data[data.length - 1]}`}>
      <defs><linearGradient id="ratingArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".35" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
      <rect x={pad} y={Y(1300)} width={W - pad - 10} height={Y(1100) - Y(1300)} fill="var(--fill)" />
      <text x={W - 14} y={Y(1290)} textAnchor="end" fill="var(--subtle)" fontSize="10" fontWeight="600">SPARK</text>
      <text x={W - 14} y={Y(1090)} textAnchor="end" fill="var(--subtle)" fontSize="10" fontWeight="600">SPROUT</text>
      {[1000, 1100, 1200, 1300].map((v) => (
        <g key={v}><line x1={pad} x2={W - 10} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={pad - 6} y={Y(v) + 4} textAnchor="end" fill="var(--muted)" fontSize="11">{fmt(v)}</text></g>
      ))}
      <path d={area} fill="url(#ratingArea)" />
      <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((v, i) => <circle key={i} cx={X(i)} cy={Y(v)} r={i === data.length - 1 ? 5 : 3} fill="var(--card-solid)" stroke="var(--accent)" strokeWidth="2"><title>{v}</title></circle>)}
      {[[0, 'Nov 1'], [7, 'Nov 15'], [14, 'Nov 29']].map(([i, l]) => <text key={l} x={X(i)} y={H - 6} textAnchor={i === 14 ? 'end' : 'middle'} fill="var(--muted)" fontSize="11">{l}</text>)}
    </svg>
  );
}

function Heatmap({ cells }) {
  const tone = ['bg-heat-0', 'bg-heat-1', 'bg-heat-2', 'bg-heat-3', 'bg-heat-4'];
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[640px] grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={`Activity over the last year: ${cells.filter(Boolean).length} active days`}>
        {cells.map((v, i) => <i key={i} className={cn('aspect-square rounded-[3px]', tone[v])} title={`${v * 2} solves`} />)}
      </div>
    </div>
  );
}

function ShareCards({ p }) {
  const toast = useToast();
  const url = `${location.origin}/u/${p.handle}`;
  const detail = [p.college?.name, [p.branch, p.batch].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  const stats = [[rankFor(p.rating).name, 'Tier'], [fmt(p.rating), 'Rating'], [p.solved ?? p.verifiedSolves ?? 0, 'Solved'], [p.streak, 'Day streak']];
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const href = URL.createObjectURL(await drawShareCard({ name: p.name, detail, stats }));
      const a = Object.assign(document.createElement('a'), { href, download: `calibr8-${p.handle}.png` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      toast('Could not create the card. Please try again.', { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_172px]">
        <div className="flex aspect-[1.91/1] w-full flex-col justify-between rounded-[18px] border border-white/15 bg-[#0a0a0a] p-7 text-[#fafafa] shadow-pop max-sm:aspect-auto max-sm:gap-5" role="img" aria-label="LinkedIn card preview">
          <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 brand-type text-xl font-bold"><LogoMark size={28} />Calibr8</span><span className="inline-flex items-center gap-1.5 rounded-pill border border-white/15 bg-white/8 px-2.5 py-0.5 text-xs text-white/80"><ShieldCheck size={13} aria-hidden="true" /> Verified stats</span></div>
          <div><div className="font-display text-[26px] font-bold">{p.name}</div><div className="text-[13px] text-white/60">{detail}</div></div>
          <div className="grid grid-cols-4 gap-2.5 max-sm:grid-cols-2">
            {stats.map(([v, l]) => <div key={l}><b className="block font-display text-[22px]">{v}</b><span className="text-[11px] text-white/60">{l}</span></div>)}
          </div>
          <div className="text-[11px] text-white/60">calibr8.app/u/{p.handle}</div>
        </div>
        <div className="relative aspect-[9/16] w-full max-w-[200px] shrink-0 overflow-hidden max-sm:mx-auto rounded-[24px] border border-white/15 bg-[linear-gradient(165deg,#3a3a3a,#0a0a0a_60%)] text-white shadow-pop" role="img" aria-label="Instagram clip preview">
          <div className="absolute inset-x-0 top-3.5 z-1 flex items-center justify-center gap-1.5 brand-type text-[13px] font-extrabold opacity-95"><LogoMark size={18} />Calibr8</div>
          <div className="h-full animate-clip">
            {[['Rank up', rankFor(p.rating).name, 'after 14 days'], ['Streak', `${p.streak}`, 'days in a row'], ['Solved', p.solved ?? p.verifiedSolves ?? 0, 'problems']].map(([a, b, c]) => (
              <div key={a} className="flex h-full flex-col items-center justify-center gap-1.5 p-5 text-center">
                <span className="text-[13px] font-bold tracking-[0.08em] uppercase opacity-90">{a}</span><b className="font-display text-[46px] leading-none tracking-tight">{b}</b><span className="text-[13px] font-bold tracking-[0.08em] uppercase opacity-90">{c}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button loading={busy} onClick={download}><Download size={16} aria-hidden="true" /> Download card</Button>
        <Button variant="ghost" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer"><Share2 size={16} aria-hidden="true" /> Share to LinkedIn</Button>
        <Button variant="ghost" onClick={() => toast('Instagram clips are coming soon', { tone: 'info' })}><Video size={16} aria-hidden="true" /> Make Instagram clip</Button>
        <Button variant="ghost" onClick={async () => { try { await navigator.clipboard.writeText(url); toast('Profile link copied'); } catch { toast(url, { tone: 'info' }); } }}><Copy size={16} aria-hidden="true" /> Copy profile link</Button>
      </div>
      <p className="mt-3 mb-0 text-xs text-muted">Cards show only verified statistics and respect your privacy settings.</p>
    </>
  );
}

/** The page's own shape while it loads, so nothing moves when the numbers arrive. */
function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-6 h-[134px] rounded-lg" />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[104px] rounded-lg" />)}</div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4"><Skeleton className="h-[320px] rounded-lg" /><Skeleton className="h-[230px] rounded-lg" /></div>
        <div className="flex flex-col gap-4"><Skeleton className="h-[360px] rounded-lg" /><Skeleton className="h-[320px] rounded-lg" /></div>
      </div>
    </div>
  );
}

export function ProfileView({ handle = 'me', own = true, viewerId = null }) {
  const q = useProfile(handle);
  const { hash } = useLocation();
  const [range, setRange] = useState('30');
  const [levels, setLevels] = useState(false);
  const [picking, setPicking] = useState(false);
  useEffect(() => { if (hash && q.data) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }); }, [hash, q.data]);
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (q.isPending) return <ProfileSkeleton />;
  const p = q.data;
  const tier = rankFor(p.rating).name;
  const strongest = [...p.topics].sort((a, b) => b.rating - a.rating).slice(0, 5);
  return (
    <>
      <Card variant="feature" className="mb-6">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar initials={p.initials} size={84} />
          <div className="min-w-[240px] grow">
            <h1 className="mb-1 text-[28px] text-title">{p.name}</h1>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <span>@{p.handle}</span>
              {p.college?.name && <><span>·</span><span className="inline-flex items-center gap-1.5"><Building2 size={14} aria-hidden="true" />{p.college.name}{p.college.verified && <Verified label="College verified" />}</span></>}
              {(p.branch || p.batch) && <><span>·</span><span>{[p.branch, p.batch].filter(Boolean).join(' · ')}</span></>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {p.calibrating ? <Tag tone="accent">Calibrating</Tag> : <TierBadge tier={tier} />}
              {p.verifiedSolves != null ? <Tag tone="ok"><ShieldCheck size={13} aria-hidden="true" /> {p.verifiedSolves} verified solves</Tag> : <Tag tone="ok"><ShieldCheck size={13} aria-hidden="true" /> {p.solved} solved</Tag>}
              {p.ideasLearned != null && <Tag><Lightbulb size={13} aria-hidden="true" /> {p.ideasLearned} ideas learned</Tag>}
            </div>
          </div>
          {own && <div className="flex gap-2"><Button variant="ghost" to="/settings"><Settings size={16} aria-hidden="true" /> Edit profile</Button><Button href="#share"><Share2 size={16} aria-hidden="true" /> Share</Button></div>}
        </div>
      </Card>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card pad="sm"><Stat label="Rating" value={fmt(p.rating)} delta={p.ratingMonth ? `+${p.ratingMonth} this month` : undefined} /></Card>
        <Card pad="sm"><Stat label="Score" value={fmt(p.score)} /></Card>
        <Card pad="sm"><Stat label="Streak" value={`${p.streak} days`} note={`Longest ${p.longestStreak}`} /></Card>
        <Card pad="sm"><Stat label="Solved" value={p.solved} note={`${Math.round(p.strictShare * 100)}% in strict`} /></Card>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {p.ratingHistory?.length > 1 ? (
            <Card><CardHead title="Rating"><Segmented label="Range" value={range} onChange={setRange} options={[{ value: '30', label: '30 days' }, { value: 'season', label: 'Season' }, { value: 'all', label: 'All' }]} /></CardHead><RatingChart data={p.ratingHistory} /></Card>
          ) : (
            <Card>
              <CardHead title="Rating"><TierBadge tier={tier} /></CardHead>
              <TierTrack current={tier} progress={tierProgress(p.rating).progress} />
              <p className="mt-4 mb-0 text-[13px] text-muted">Rating <b className="text-fg">{fmt(p.rating)}</b>{tierProgress(p.rating).next && <> · {tierProgress(p.rating).next.name} at <b className="text-fg">{fmt(tierProgress(p.rating).next.min)}</b></>}. It rises with every first solve.</p>
            </Card>
          )}
          <Card>
            <CardHead title="Activity">
              <span className="flex items-center gap-1 text-xs text-muted">Less {['bg-heat-0', 'bg-heat-1', 'bg-heat-2', 'bg-heat-3', 'bg-heat-4'].map((c) => <i key={c} className={cn('size-3 rounded-[3px]', c)} />)} More</span>
            </CardHead>
            <Heatmap cells={p.heatmap} />
            <p className="mt-3 mb-0 text-[13px] text-muted">{p.activityTotal != null ? `${p.activityTotal} accepted submissions on ${p.activeDays} days in the last year.` : `${p.heatmap.reduce((s, v) => s + v * 2, 0)} solves in the last year.`}</p>
          </Card>
          {own && <Card id="share"><CardHead title="Share your progress" sub="A clean landscape card for LinkedIn and a short vertical clip for Instagram, generated from your own data." /><ShareCards p={p} /></Card>}
        </div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
          <Card>
            <CardHead as="h3" title={p.activityTotal != null ? 'Your topics' : 'Strongest topics'} />
            {strongest.length ? (
              <List>{strongest.map((t) => <div key={t.slug} className="flex w-full items-center gap-3"><IconBox><Icon name={t.icon} size={15} /></IconBox><span className="grow"><b>{t.name}</b>{p.activityTotal == null && <span className="block text-[13px] text-muted">{t.solved} solved</span>}</span><Tag tone={t.level}>{LEVEL_LABEL[t.level]}</Tag></div>)}</List>
            ) : <p className="m-0 text-[13px] text-muted">No topics chosen yet.</p>}
            <Button variant="link" className="mt-2" onClick={() => setLevels(true)}>Level details</Button>
          </Card>
          <Card>
            <CardHead as="h3" title="Badges" />
            <div className="grid grid-cols-2 gap-3">
              {p.badges.map(([ic, name, earned, how]) => (
                <div key={name} title={how} className={cn('flex flex-col items-center gap-2 rounded-lg border border-line px-2.5 py-4 text-center text-[12.5px] font-semibold', earned ? 'bg-card-2' : 'border-dashed')}>
                  <span className={cn('grid size-13 place-items-center rounded-full', earned ? 'bg-grad text-on-accent shadow-btn' : 'bg-fill-2 text-muted')}><Icon name={ic} size={22} /></span>
                  <span className={cn(!earned && 'text-muted')}>{name}<span className="sr-only"> {earned ? '(earned)' : '(locked)'}</span></span>
                  {!earned && how && <span className="text-[11.5px] leading-snug font-normal text-muted">{how}</span>}
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
      <div className="mt-6">
        {own && <GithubProfilePanel userId={p.id} />}
        {!own && <GithubProjectsPanel
          userId={p.id}
          editable={false}
          viewerCanUpvote={!!viewerId && viewerId !== p.id}
          viewerSignedIn={!!viewerId}
          viewerId={viewerId}
        />}
      </div>
      {own && <LevelPickerModal open={picking} onClose={() => setPicking(false)} />}
      <Modal open={levels} onClose={() => setLevels(false)} size="lg" title="Level details" footer={own && <Button onClick={() => { setLevels(false); setPicking(true); }}>Change levels</Button>}>
        <Table compact head={['Topic', 'Level', 'Health', ['Rating', 'right'], ['Solved', 'right']]}>
          {p.topics.map((t) => <tr key={t.slug}><td>{t.name}</td><td><Tag tone={t.level}>{LEVEL_LABEL[t.level]}</Tag></td><td><Status health={t.health} /></td><td className="text-right">{t.health === 'none' ? '—' : fmt(t.rating)}</td><td className="text-right">{t.health === 'none' ? '—' : t.solved}</td></tr>)}
        </Table>
      </Modal>
    </>
  );
}

export const ProfilePage = () => <ProfileView />;

/** Public profile (server-rendered with Open Graph tags in production). */
export function PublicProfilePage() {
  const { handle } = useParams();
  const viewer = useMe();
  const viewerId = viewer.data?.id;
  const soon = useProfile(handle).error?.code === 'PROFILE_NOT_PUBLIC';
  return (
    <div className="px-8 py-8 max-md:px-4">
      {viewer.data && <Button size="sm" variant="ghost" className="mb-4" to="/today"><ArrowLeft size={15} aria-hidden="true" /> Back to the app</Button>}
      {soon ? (
        <EmptyState icon={Share2} title={`@${handle}’s public profile is opening soon`} action={viewer.data ? <Button size="sm" to="/profile">Your profile</Button> : <Button size="sm" to="/auth?mode=signup">Create your own</Button>}>
          <p className="m-0 mt-1 max-w-[420px] text-[13px]">Rank, verified solves and badges will be shown here once public profiles go live.</p>
        </EmptyState>
      ) : <ProfileView handle={handle} own={false} viewerId={viewerId} />}
    </div>
  );
}
