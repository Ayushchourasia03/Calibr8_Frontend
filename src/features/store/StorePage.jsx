import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { Check, Code2, Coins, Eye, History, MousePointerClick, Play, Shield, Sparkles, Star, User } from 'lucide-react';
import { useApplyTheme, useMe, useOlderCoinHistory, usePurchase, useStore } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { useTheme } from '@/theme/ThemeProvider';
import { cn, fmt } from '@/lib/utils';
import { Avatar, Banner, Button, Card, Coin, IconBox, Modal, PageHeader, Query, Stat, Table, Tabs, Tag, useToast } from '@/components/ui';
import { useSignInGate } from '@/hooks';
import { signInPath } from '@/lib/auth';
import { THEME_IDS, loadThemeFonts, themeById } from '@/theme/skins';

/** Recorded from the real app with sample data: public/themes/<id>.webm, with a still of the same name. */
const clip = (id, ext) => `/themes/${id}.${ext}`;

const ORDER = Object.fromEntries(THEME_IDS.map((id, i) => [id, i]));

/** A miniature of the theme: its background, accent bar, panel shape and display font. */
export function ThemePreview({ id, color, className }) {
  const t = themeById(id);
  const c = color ?? '#777777';
  const box = useRef(null);
  // fetch this theme's typeface for the "Aa" only when its card comes into view
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      loadThemeFonts(id);
      io.disconnect();
    });
    io.observe(box.current);
    return () => io.disconnect();
  }, [id]);
  const [bg, bar, panel, radius, font, shadow] = t?.preview ??
    (id === 'city'
      ? ['linear-gradient(180deg,#0b1230,#1a2450)', 'rgba(255,255,255,.08)', 'repeating-linear-gradient(90deg,#263266 0 18px,transparent 18px 24px)', 6]
      : [`linear-gradient(160deg, color-mix(in srgb, ${c} 22%, #05070d), #05070d 75%)`, `linear-gradient(90deg, ${c}, color-mix(in srgb, ${c} 55%, #ffffff))`, `color-mix(in srgb, ${c} 14%, rgba(255,255,255,.05))`, 8]);
  return (
    <div ref={box} aria-hidden="true" className={cn('relative flex aspect-[16/10] flex-col gap-2 overflow-hidden rounded-md border border-line p-3', className)} style={{ background: bg }}>
      <span className="flex items-center gap-2">
        <span className="h-3 w-[46%]" style={{ background: bar, borderRadius: radius, boxShadow: shadow }} />
        {font && <span className="ml-auto text-[19px] leading-none font-bold opacity-90 mix-blend-difference" style={{ fontFamily: `'${font}'`, color: '#fff' }}>Aa</span>}
      </span>
      <span className="flex-1" style={{ background: panel, borderRadius: radius, boxShadow: shadow }} />
      <span className="flex gap-1.5">{[0, 1, 2].map((k) => <i key={k} className="h-6 flex-1" style={{ background: k ? panel : bar, borderRadius: radius, boxShadow: shadow }} />)}</span>
    </div>
  );
}

/** The still on a store card. Pointing at it plays the recording. */
function ThemeCardPreview({ id, name, onOpen }) {
  const { motion } = useTheme();
  const [on, setOn] = useState(false);
  return (
    <button type="button" onClick={onOpen} onPointerEnter={(e) => e.pointerType === 'mouse' && motion && setOn(true)} onPointerLeave={() => setOn(false)} aria-label={`Watch the ${name} preview`} className="group relative block aspect-[8/5] w-full cursor-pointer overflow-hidden rounded-md border border-line">
      <img src={clip(id, 'webp')} alt="" width="960" height="600" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      {on && <video src={clip(id, 'webm')} autoPlay muted loop playsInline aria-hidden="true" className="absolute inset-0 size-full object-cover" />}
      {!on && <span aria-hidden="true" className="absolute right-2.5 bottom-2.5 grid size-9 place-items-center rounded-full bg-black/65 text-white transition-transform group-hover:scale-105"><Play size={15} fill="currentColor" /></span>}
    </button>
  );
}

function Price({ coins, inr }) {
  return <span className="inline-flex items-center gap-1.5 font-bold tabular-nums"><Coin />{fmt(coins)}{inr && <span className="text-[13px] font-medium text-muted">or ₹{inr}</span>}</span>;
}

function Ledger({ first, hasMore }) {
  const older = useOlderCoinHistory(first.length, String(first[0]));
  const rows = [...first, ...(older.data?.pages.flatMap((p) => p.rows) ?? [])];
  const more = older.data ? older.hasNextPage : hasMore;
  return (
    <>
      <Table head={['Date', 'What', ['Coins', 'right'], ['Balance', 'right']]} caption="Coin ledger">
        {rows.map(([d, w, c, b], i) => <tr key={i}><td>{d}</td><td>{w}</td><td className={cn('text-right tabular-nums', c > 0 ? 'text-success' : c < 0 ? 'text-danger' : 'text-muted')}>{c > 0 ? `+${c}` : c < 0 ? `−${-c}` : '0'}</td><td className="text-right tabular-nums">{b}</td></tr>)}
      </Table>
      {older.isError && <p role="alert" className="mt-2 text-[13px] text-danger">Could not load older entries. Try again.</p>}
      {more && (
        <div className="mt-3 text-center">
          <Button size="sm" variant="ghost" loading={older.isFetching} onClick={() => (older.data ? older.fetchNextPage() : older.refetch())}>Load older entries</Button>
        </div>
      )}
      <p className="mt-2 text-xs text-muted">Every coin you earn or spend is listed here.</p>
    </>
  );
}

export function StorePage() {
  const q = useStore();
  const purchase = usePurchase();
  const apply = useApplyTheme();
  const toast = useToast();
  const { skin, setSkin, previewSkin, setPreviewSkin, motion } = useTheme();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'themes';
  const [buying, setBuying] = useState(null);
  const [watching, setWatching] = useState(null);
  // trying a theme on is for this page only: leaving the Store puts yours back
  useEffect(() => () => setPreviewSkin(null), [setPreviewSkin]);
  const gate = useSignInGate();
  const { data: me } = useMe();
  const loc = useLocation();
  let tabs = [];

  const confirmBuy = async () => {
    try {
      await purchase.mutateAsync(buying.id);
    } catch {
      return; // the dialog shows the reason
    }
    const item = buying;
    setBuying(null);
    toast(`Bought ${item.name}`);
    if (item.kind === 'theme' && THEME_IDS.includes(item.id)) await equip(item);
  };
  const equip = async (t) => {
    try {
      if (!USE_MOCKS) await apply.mutateAsync(t.id);
      setSkin(t.id);
      toast(`${t.name} applied`);
    } catch (e) {
      toast(`Could not apply ${t.name}. ${e.message}`, { tone: 'danger' });
    }
  };

  return (
    <>
      <PageHeader title="Store" lead="Themes paid with coins. You earn coins by logging in each day and solving the daily problem. Score is never spent, and money never buys score or rating." />
      <Query q={q}>
        {(s) => (
          <>
            {!me ? (
              <Card variant="feature" pad="sm" className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3"><Coin size={40} /><div><b>Browse everything freely.</b><p className="m-0 text-[13px] text-muted">Sign in to see your coin balance and buy items. Coins are earned by solving.</p></div></div>
                <Button size="sm" to={signInPath(loc)}>Sign in</Button>
              </Card>
            ) : (
            <div className="mb-6 grid gap-4 md:grid-cols-3">
              <Card variant="feature" pad="sm"><div className="flex items-center gap-3"><Coin size={40} /><Stat label="Coin balance" value={fmt(s.coins)} delta={me.coinsEarnedToday ? `+${me.coinsEarnedToday} today` : undefined} /></div></Card>
              <Card pad="sm"><div className="flex items-center gap-3"><IconBox><Sparkles size={18} aria-hidden="true" /></IconBox><Stat label="Themes owned" value={s.themes.filter((t) => t.owned && THEME_IDS.includes(t.id)).length} note={`of ${THEME_IDS.length}`} /></div></Card>
              <Card pad="sm"><div className="flex items-center gap-3"><IconBox><Star size={18} aria-hidden="true" /></IconBox><div className="min-w-0 text-[13px]"><b className="text-[14px]">How to earn coins</b><p className="m-0 text-muted">+1 for visiting each day, +2 for <Link to="/today">today’s question</Link>.</p></div></div></Card>
            </div>
            )}
            {s.offline && (
              <Banner tone="warn" className="mb-4">Could not load your coins and owned themes right now. You can still browse; try again in a moment.</Banner>
            )}
            {previewSkin && (
              <Banner icon={Eye} className="sticky top-[80px] z-10 mb-4 border-line-strong bg-card-solid shadow-pop">
                Trying on <b>{themeById(previewSkin)?.name ?? previewSkin}</b>. Your own theme comes back when you leave the Store. <button type="button" className="cursor-pointer font-semibold text-accent-text underline" onClick={() => setPreviewSkin(null)}>Stop preview</button>
              </Banner>
            )}
            <Tabs
              label="Store sections"
              onChange={(t) => setParams({ tab: t }, { replace: true })}
              tabs={(tabs = [
                {
                  id: 'themes', label: 'Themes', icon: Sparkles, content: (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                      {s.themes.filter((t) => THEME_IDS.includes(t.id)).sort((x, y) => ORDER[x.id] - ORDER[y.id]).map((t) => ({ ...t, name: themeById(t.id).name, note: themeById(t.id).note })).map((t) => {
                        const equipped = USE_MOCKS ? skin === t.id : t.applied;
                        return (
                          <Card key={t.id} pad="sm" className="flex flex-col">
                            <ThemeCardPreview id={t.id} name={t.name} onOpen={() => setWatching(t)} />
                            <div className="mt-3 flex items-start justify-between gap-2"><div><b>{t.name}</b><div className="text-[13px] text-muted">{t.note}</div></div>{t.owned && <Tag tone="ok"><Check size={12} aria-hidden="true" /> Owned</Tag>}</div>
                            <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                              {!t.owned && <span className="mr-auto"><Price coins={t.coins} inr={t.inr} /></span>}
                              {!equipped && <Button size="sm" variant="ghost" onClick={() => setWatching(t)}><Eye size={14} aria-hidden="true" /> Preview</Button>}
                              {equipped ? <Tag tone="accent">Equipped</Tag> : t.owned ? <Button size="sm" loading={apply.isPending && apply.variables === t.id} onClick={gate(() => equip(t))}>Equip</Button> : (
                                <Button size="sm" onClick={gate(() => setBuying({ ...t, kind: 'theme' }))}>Buy</Button>
                              )}
                            </div>
                          </Card>
                        );
                      })}
                      <Card pad="sm" className="flex items-center gap-5 border-dashed opacity-80 lg:col-span-2 max-sm:flex-col max-sm:items-stretch"><div className="w-full shrink-0 sm:w-[240px]"><ThemePreview id="city" /></div><div className="grow"><Tag>Coming later</Tag><b className="mt-2 block text-[17px]">Calibr8 City</b><p className="m-0 mt-1 text-[13px] text-muted">A living city theme: districts grow as you solve, one building per verified streak.</p></div></Card>
                    </div>
                  ),
                },
                {
                  id: 'editor', label: 'Editor looks', icon: Code2, content: (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {s.editorLooks.map((e) => (
                        <Card key={e.id} pad="sm">
                          <div className="rounded-[12px] p-3 font-mono text-xs leading-relaxed" style={{ background: e.colors[0], color: e.colors[1] }}><span style={{ color: e.colors[2] }}>def</span> solve(a):<br />&nbsp;&nbsp;<span style={{ color: e.colors[2] }}>return</span> <span style={{ color: e.colors[3] }}>42</span></div>
                          <div className="mt-3 flex items-center justify-between"><b>{e.name}</b><Price coins={e.coins} /></div>
                          <Button size="sm" variant="soft" className="mt-3" onClick={gate(() => setBuying(e))}>Buy</Button>
                        </Card>
                      ))}
                    </div>
                  ),
                },
                {
                  id: 'avatars', label: 'Avatars', icon: User, content: (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {s.avatars.map((a) => (
                        <Card key={a.id} pad="sm" className="text-center">
                          <Avatar initials={me?.initials ?? a.glyph} size={64} className="mx-auto" style={{ background: a.grad }} />
                          <div className="mt-3"><b>{a.name}</b></div><Price coins={a.coins} />
                          <div><Button size="sm" variant="soft" className="mt-3" onClick={gate(() => setBuying(a))}>Buy</Button></div>
                        </Card>
                      ))}
                    </div>
                  ),
                },
                {
                  id: 'dry', label: 'Visualizer runs', icon: Play, content: (
                    <>
                      <Banner className="mb-4"><span className="text-[13px]">Visualizer runs work in relaxed mode only. Every rank-up gives 3 free ones.</span></Banner>
                      <div className="grid gap-4 md:grid-cols-3">
                        {s.dryRuns.map((d) => (
                          <Card key={d.id} pad="sm"><div className="flex items-center justify-between gap-2"><b>{d.name}</b><Price coins={d.coins} /></div><p className="mt-1 mb-3 text-[13px] text-muted">{d.note}</p><Button size="sm" variant="soft" onClick={gate(() => setBuying(d))}>Buy</Button></Card>
                        ))}
                      </div>
                    </>
                  ),
                },
                {
                  id: 'coins', label: 'Coin packs', icon: Coins, content: (
                    <>
                      <Banner icon={Shield} className="mb-4"><span className="text-[13px]">Money can buy coins and cosmetics only. It never buys score or rating. UPI and cards accepted.</span></Banner>
                      <div className="grid gap-4 md:grid-cols-3">
                        {s.coinPacks.map((p) => (
                          <Card key={p.id} variant={p.best ? 'feature' : 'default'} className="text-center">
                            <Tag tone={p.best ? 'solid' : 'default'}>{p.best ? 'Best value' : 'Coins'}</Tag>
                            <div className="mt-3 mb-1 flex items-center justify-center gap-2 font-display text-[34px] font-extrabold tracking-tight"><Coin size={28} />{fmt(p.coins)}</div>
                            <div className="text-[13px] text-muted">{p.label}</div>
                            <Button block variant={p.best ? 'primary' : 'ghost'} className="mt-4" to={`/store/checkout?pack=${p.id}`}>₹{p.inr}</Button>
                          </Card>
                        ))}
                      </div>
                      <p className="mt-3 text-[13px]"><Link to="/store/checkout#history">Purchase history and receipts</Link></p>
                    </>
                  ),
                },
                {
                  id: 'history', label: 'History', icon: History, content: (
                    <Ledger first={s.ledger} hasMore={s.ledgerHasMore} />
                  ),
                },
              ].filter((t) => ({ themes: 1, editor: s.editorLooks?.length, avatars: s.avatars?.length, dry: s.dryRuns?.length, coins: s.coinPacks?.length, history: me ? 1 : 0 })[t.id] > 0))}
              value={tabs.some((t) => t.id === tab) ? tab : 'themes'}
            />
            <Modal open={!!watching} onClose={() => setWatching(null)} size="xl" title={watching && `${watching.name} theme`}
              footer={watching && (
                <>
                  <Button variant="ghost" onClick={() => { setPreviewSkin(watching.id); setWatching(null); }}><MousePointerClick size={16} aria-hidden="true" /> Try it on this page</Button>
                  {watching.owned
                    ? <Button onClick={gate(() => { const t = watching; setWatching(null); equip(t); })}>Equip</Button>
                    : <Button onClick={gate(() => { const t = watching; setWatching(null); setBuying({ ...t, kind: 'theme' }); })}>Buy for {fmt(watching.coins)} coins</Button>}
                </>
              )}>
              {watching && (
                <>
                  <p className="mt-0 mb-4 pr-10 text-[14px] text-muted">{watching.note}</p>
                  <video key={watching.id} src={clip(watching.id, 'webm')} poster={clip(watching.id, 'webp')} autoPlay={motion} controls={!motion} muted loop playsInline width="960" height="600" aria-label={`Recording of Calibr8 in the ${watching.name} theme: Today, Problems, Rankings and Profile`} className="block mx-auto h-auto w-full max-w-[calc(62vh*1.6)] rounded-md border border-line" />
                </>
              )}
            </Modal>
            <Modal open={!!buying} onClose={() => setBuying(null)} title={buying && `Buy ${buying.name}?`}
              footer={buying && <><Button variant="ghost" onClick={() => setBuying(null)}>Cancel</Button>{buying.inr && <Button variant="ghost" to={`/store/checkout?item=${buying.id}`}>Pay ₹{buying.inr}</Button>}<Button disabled={s.coins < buying.coins} loading={purchase.isPending} onClick={confirmBuy}>Buy with coins</Button></>}>
              {buying && (
                <>
                  {buying.kind === 'theme' && <ThemePreview id={buying.id} color={buying.previewColor} className="mb-4 max-w-xs" />}
                  <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-sm">
                    <dt className="text-muted">Price</dt><dd className="m-0 font-semibold"><Coin /> {fmt(buying.coins)}</dd>
                    <dt className="text-muted">Balance after</dt><dd className={cn('m-0 font-semibold', s.coins < buying.coins && 'text-danger')}>{s.coins >= buying.coins ? fmt(s.coins - buying.coins) : `Not enough coins (you have ${fmt(s.coins)})`}</dd>
                  </dl>
                  {purchase.isError && <Banner tone="danger" className="mt-3">{purchase.error.message}</Banner>}
                  {s.coins < buying.coins && <p className="mt-3 text-[13px] text-muted">You need {fmt(buying.coins - s.coins)} more coins. <Link to="/today">Earn them with today’s question</Link>{buying.inr ? `, or buy it for ₹${buying.inr} instead` : ''}.</p>}
                </>
              )}
            </Modal>
          </>
        )}
      </Query>
    </>
  );
}
