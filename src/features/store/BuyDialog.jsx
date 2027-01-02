import { useState } from 'react';
import { Link } from 'react-router';
import { Code2, Moon, Sparkles, Sun, SunMoon, Type } from 'lucide-react';
import { Banner, Button, Coin, Modal } from '@/components/ui';
import { cn, fmt } from '@/lib/utils';
import { themeById } from '@/theme/skins';
import { useTheme } from '@/theme/ThemeProvider';
import { ThemeDemo } from './ThemeDemo';

const MODES = [['light', 'Light', Sun], ['dark', 'Dark', Moon]];

/** What you have, what it costs and what is left, as a short receipt with a bar. */
function Receipt({ coins, price }) {
  const short = price - coins;
  const share = short > 0 ? coins / price : (coins - price) / (coins || 1);
  const row = 'flex items-center justify-between gap-4 text-[14px]';
  return (
    <div className="rounded-lg border border-line bg-card-2 p-4">
      <dl className="m-0 grid gap-2.5">
        <div className={row}><dt className="text-muted">You have</dt><dd className="m-0 inline-flex items-center gap-1.5 font-semibold tabular-nums"><Coin />{fmt(coins)}</dd></div>
        <div className={row}><dt className="text-muted">Price</dt><dd className="m-0 inline-flex items-center gap-1.5 font-semibold tabular-nums"><Coin />−{fmt(price)}</dd></div>
        <div className={cn(row, 'border-t border-dashed border-line-strong pt-3')}>
          <dt className="font-semibold">{short > 0 ? 'Still needed' : 'Balance after'}</dt>
          <dd className={cn('m-0 inline-flex items-center gap-2 font-display text-[26px] leading-none font-bold tabular-nums', short > 0 && 'text-danger')}><Coin size={22} />{fmt(Math.abs(short))}</dd>
        </div>
      </dl>
      <div className="mt-3.5 h-2 overflow-hidden rounded-pill bg-fill-2" aria-hidden="true"><div className="h-full origin-left animate-grow rounded-pill bg-grad" style={{ width: `${Math.round(share * 100)}%` }} /></div>
      <p className="m-0 mt-2 text-[12.5px] text-muted">{short > 0 ? `You have ${fmt(coins)} of the ${fmt(price)} coins.` : `You keep ${Math.round(share * 100)}% of your coins.`}</p>
    </div>
  );
}

/** Confirms a purchase. A theme is shown live, in light or dark, before you pay for it. */
export function BuyDialog({ item, coins, purchase, onClose, onBuy }) {
  const { theme } = useTheme();
  const [picked, setPicked] = useState(null);
  const t = item?.kind === 'theme' ? themeById(item.id) : null;
  const mode = picked ?? theme;
  const close = () => { setPicked(null); purchase.reset(); onClose(); };
  const short = item ? item.coins - coins : 0;
  const perks = t ? [
    [SunMoon, 'Light and dark versions'],
    [Type, `${t.preview[4]} headings`],
    [Sparkles, t.id === 'editorial' ? 'Printed paper background' : 'Moving background'],
    [Code2, 'Matching code editor colours'],
  ] : [];
  return (
    <Modal open={!!item} onClose={close} size={t ? 'xl' : 'sm'} title={item && `Buy ${item.name}?`} className={t && 'sm:p-6'}>
      {item && (
        <div className={cn('grid gap-5', t && 'lg:grid-cols-[minmax(0,1fr)_280px]')}>
          {t && (
            <div className="min-w-0">
              <ThemeDemo id={t.id} name={t.name} mode={mode} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="m-0 min-w-0 flex-1 text-[13.5px] text-muted">{t.note}</p>
                <div role="group" aria-label="Show the theme in" className="inline-flex shrink-0 gap-0.5 rounded-pill border border-line bg-fill p-0.5">
                  {MODES.map(([id, label, I]) => (
                    <button key={id} type="button" aria-pressed={mode === id} onClick={() => setPicked(id)} className={cn('inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3 text-[13px] font-semibold transition-colors', mode === id ? 'bg-card-solid text-fg shadow-seg ring-1 ring-line-strong' : 'text-muted hover:text-fg')}><I size={14} aria-hidden="true" />{label}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-4">
            {t && <ul className="m-0 grid list-none gap-2.5 p-0 text-[13.5px]">{perks.map(([I, label]) => <li key={label} className="m-0 flex items-center gap-2.5"><I size={16} className="shrink-0 text-accent-text" aria-hidden="true" />{label}</li>)}</ul>}
            <Receipt coins={coins} price={item.coins} />
            {purchase.isError && <Banner tone="danger">{purchase.error.message}</Banner>}
            {short > 0 && <p className="m-0 text-[13px] text-muted"><Link to="/today">Earn coins with today’s question</Link>{item.inr ? `, or buy it for ₹${item.inr} instead` : ''}.</p>}
            <div className="mt-auto grid gap-2">
              <Button block disabled={short > 0} loading={purchase.isPending} onClick={onBuy}>{short > 0 ? 'Not enough coins' : `Buy for ${fmt(item.coins)} coins`}</Button>
              {item.inr && <Button block variant="ghost" to={`/store/checkout?item=${item.id}`}>Pay ₹{item.inr}</Button>}
              <Button block variant="ghost" onClick={close}>Cancel</Button>
              {t && short <= 0 && <p className="m-0 text-center text-[12.5px] text-muted">It is applied as soon as you buy it.</p>}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
