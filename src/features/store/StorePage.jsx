import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Check, Code2, Coins, Eye, History, Play, Shield, Sparkles, Star, User } from 'lucide-react';
import { usePurchase, useStore } from '@/api/hooks';
import { useTheme } from '@/theme/ThemeProvider';
import { cn, fmt } from '@/lib/utils';
import { Avatar, Banner, Button, Card, Coin, IconBox, Modal, PageHeader, Query, Stat, Table, Tabs, Tag, useToast } from '@/components/ui';

/** Small static preview of each original skin. */
export function ThemePreview({ id, className }) {
  const look = {
    default: ['#02040a', 'linear-gradient(90deg,#2f8bff,#8b7bff)', 'rgba(255,255,255,.07)', 8],
    pixel: ['#1e2a1b', '#4caf50', '#2b3a27', 0],
    neon: ['#0a0c16', 'linear-gradient(90deg,#ff2e63,#08f7fe)', '#141830', 8],
    race: ['repeating-linear-gradient(-45deg,#15171a 0 14px,#1a1d21 14px 28px)', 'linear-gradient(90deg,#e10600,#ffd400)', '#202327', 6],
    city: ['linear-gradient(180deg,#0b1230,#1a2450)', 'rgba(255,255,255,.08)', 'repeating-linear-gradient(90deg,#263266 0 18px,transparent 18px 24px)', 6],
  }[id];
  return (
    <div aria-hidden="true" className={cn('flex aspect-[16/10] flex-col gap-2 overflow-hidden rounded-md border border-line p-3', className)} style={{ background: look[0] }}>
      <span className="h-3 w-[70%]" style={{ background: look[1], borderRadius: look[3] }} />
      <span className="flex-1" style={{ background: look[2], borderRadius: look[3] }} />
      <span className="flex gap-1.5">{[0, 1, 2].map((k) => <i key={k} className="h-6 flex-1" style={{ background: k ? look[2] : look[1], borderRadius: look[3] }} />)}</span>
    </div>
  );
}

function Price({ coins, inr }) {
  return <span className="inline-flex items-center gap-1.5 font-bold tabular-nums"><Coin />{fmt(coins)}{inr && <span className="text-[13px] font-medium text-muted">or ₹{inr}</span>}</span>;
}

export function StorePage() {
  const q = useStore();
  const purchase = usePurchase();
  const toast = useToast();
  const { skin, setSkin, previewSkin, setPreviewSkin } = useTheme();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'themes';
  const [buying, setBuying] = useState(null);

  const confirmBuy = async () => {
    await purchase.mutateAsync(buying.id);
    toast(`Purchased ${buying.name}`);
    if (buying.kind === 'theme') setSkin(buying.id);
    setBuying(null);
  };

  return (
    <>
      <PageHeader title="Store" lead="Cosmetics and help tools, paid with coins. Score is never spent, and money never buys score or rating." />
      <Query q={q}>
        {(s) => (
          <>
            <div className="mb-6 grid gap-4 md:grid-cols-3">
              <Card variant="feature" pad="sm"><div className="flex items-center gap-3"><Coin size={40} /><Stat label="Coin balance" value={fmt(s.coins)} /></div></Card>
              <Card pad="sm"><div className="flex items-center gap-3"><IconBox><Play size={18} aria-hidden="true" /></IconBox><Stat label="Free dry runs" value={s.freeDryRuns} note="Next with your rank-up" /></div></Card>
              <Card pad="sm"><div className="flex items-center gap-3"><IconBox><Star size={18} aria-hidden="true" /></IconBox><Stat label="Score (not spendable)" value={fmt(s.score)} /></div></Card>
            </div>
            {previewSkin && (
              <Banner icon={Eye} className="mb-4">
                Previewing <b>{s.themes.find((t) => t.id === previewSkin)?.name}</b> on this page. <button type="button" className="cursor-pointer font-semibold text-accent-text underline" onClick={() => setPreviewSkin(null)}>Stop preview</button>
              </Banner>
            )}
            <Tabs
              label="Store sections"
              value={tab}
              onChange={(t) => setParams({ tab: t }, { replace: true })}
              tabs={[
                {
                  id: 'themes', label: 'Themes', icon: Sparkles, content: (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {s.themes.map((t) => {
                        const equipped = skin === t.id;
                        return (
                          <Card key={t.id} pad="sm" className="flex flex-col">
                            <ThemePreview id={t.id} />
                            <div className="mt-3 flex items-start justify-between gap-2"><div><b>{t.name}</b><div className="text-[13px] text-muted">{t.note}</div></div>{t.owned && <Tag tone="ok"><Check size={12} aria-hidden="true" /> Owned</Tag>}</div>
                            <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                              {!t.owned && <span className="mr-auto"><Price coins={t.coins} inr={t.inr} /></span>}
                              {equipped ? <Tag tone="accent">Equipped</Tag> : t.owned ? <Button size="sm" onClick={() => setSkin(t.id)}>Equip</Button> : (
                                <>
                                  <Button size="sm" variant="ghost" aria-pressed={previewSkin === t.id} onClick={() => setPreviewSkin(previewSkin === t.id ? null : t.id)}><Eye size={14} aria-hidden="true" /> {previewSkin === t.id ? 'Previewing' : 'Preview'}</Button>
                                  <Button size="sm" onClick={() => setBuying({ ...t, kind: 'theme' })}>Buy</Button>
                                </>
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
                          <Button size="sm" variant="soft" className="mt-3" onClick={() => setBuying(e)}>Buy</Button>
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
                          <Avatar initials={a.glyph} size={64} className="mx-auto" style={{ background: a.grad }} />
                          <div className="mt-3"><b>{a.name}</b></div><Price coins={a.coins} />
                          <div><Button size="sm" variant="soft" className="mt-3" onClick={() => setBuying(a)}>Buy</Button></div>
                        </Card>
                      ))}
                    </div>
                  ),
                },
                {
                  id: 'dry', label: 'Dry runs', icon: Play, content: (
                    <>
                      <Banner className="mb-4"><span className="text-[13px]">Dry runs work in relaxed mode only. Every rank-up gives 3 free ones.</span></Banner>
                      <div className="grid gap-4 md:grid-cols-3">
                        {s.dryRuns.map((d) => (
                          <Card key={d.id} pad="sm"><div className="flex items-center justify-between gap-2"><b>{d.name}</b><Price coins={d.coins} /></div><p className="mt-1 mb-3 text-[13px] text-muted">{d.note}</p><Button size="sm" variant="soft" onClick={() => setBuying(d)}>Buy</Button></Card>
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
                    <>
                      <Table head={['Date', 'What', ['Coins', 'right'], ['Balance', 'right']]} caption="Coin ledger">
                        {s.ledger.map(([d, w, c, b], i) => <tr key={i}><td>{d}</td><td>{w}</td><td className={cn('text-right tabular-nums', c > 0 ? 'text-success' : c < 0 ? 'text-danger' : 'text-muted')}>{c > 0 ? `+${c}` : c < 0 ? `−${-c}` : '0'}</td><td className="text-right tabular-nums">{b}</td></tr>)}
                      </Table>
                      <p className="mt-2 text-xs text-muted">Every change is a ledger entry; nothing is overwritten.</p>
                    </>
                  ),
                },
              ]}
            />
            <Modal open={!!buying} onClose={() => setBuying(null)} title={buying && `Buy ${buying.name}?`}
              footer={buying && <><Button variant="ghost" onClick={() => setBuying(null)}>Cancel</Button>{buying.inr && <Button variant="ghost" to={`/store/checkout?item=${buying.id}`}>Pay ₹{buying.inr}</Button>}<Button disabled={s.coins < buying.coins} loading={purchase.isPending} onClick={confirmBuy}>Buy with coins</Button></>}>
              {buying && (
                <>
                  {buying.kind === 'theme' && <ThemePreview id={buying.id} className="mb-4 max-w-xs" />}
                  <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-sm">
                    <dt className="text-muted">Price</dt><dd className="m-0 font-semibold"><Coin /> {fmt(buying.coins)}</dd>
                    <dt className="text-muted">Balance after</dt><dd className={cn('m-0 font-semibold', s.coins < buying.coins && 'text-danger')}>{s.coins >= buying.coins ? fmt(s.coins - buying.coins) : `Not enough coins (you have ${fmt(s.coins)})`}</dd>
                  </dl>
                  {purchase.isError && <Banner tone="danger" className="mt-3">{purchase.error.message}</Banner>}
                  {s.coins < buying.coins && <p className="mt-3 text-[13px] text-muted">Earn more by solving{buying.inr ? `, or buy it for ₹${buying.inr} instead` : ''}.</p>}
                </>
              )}
            </Modal>
          </>
        )}
      </Query>
    </>
  );
}
