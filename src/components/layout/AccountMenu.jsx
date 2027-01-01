import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Coins, Gem, LogOut, Palette, Settings, ShoppingBag, Star, User } from 'lucide-react';
import { useLogout } from '@/api/hooks';
import { rankFor } from '@/lib/scoring';
import { fmt } from '@/lib/utils';
import { Avatar } from '@/components/ui';

const LINKS = [
  ['/profile', 'Profile', User],
  ['/settings', 'Settings', Settings],
  ['/settings#appearance', 'Appearance', Palette],
  ['/store', 'Store', ShoppingBag],
];

/** The avatar: your numbers, your pages and the way out, in one place. */
export function AccountMenu({ me, onStat }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);
  const logout = useLogout();
  const navigate = useNavigate();
  const { key } = useLocation();

  useEffect(() => setOpen(false), [key]); // any navigation closes it
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !box.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const stats = [
    ['score', 'Score', fmt(me.score), Star],
    ['tier', 'Tier', me.calibrating ? 'Calibrating' : rankFor(me.rating).name, Gem],
    ['coins', 'Coins', fmt(me.coins), Coins],
  ];
  const row = 'flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-left text-[14px] font-medium text-fg no-underline hover:bg-fill';
  return (
    <div ref={box} className="relative">
      <button ref={button} type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="account-menu" aria-label="Your account" className="grid cursor-pointer place-items-center rounded-full">
        <Avatar initials={me.initials ?? '··'} />
      </button>
      {open && (
        <div id="account-menu" className="absolute top-[calc(100%+12px)] right-0 w-[272px] origin-top-right animate-fade rounded-lg border border-line-strong bg-card-solid p-2 shadow-pop">
          <div className="px-3 pt-2 pb-3">
            <b className="block truncate text-[15px]">{me.name}</b>
            <span className="block truncate text-[12.5px] text-muted">{me.email || `@${me.handle}`}</span>
          </div>
          <div className="grid grid-cols-3 gap-1 border-y border-line py-2" role="group" aria-label="Your stats">
            {stats.map(([kind, label, value, I]) => (
              <button key={kind} type="button" onClick={() => { setOpen(false); onStat(kind); }} className="min-w-0 cursor-pointer rounded-md px-1 py-2 text-center hover:bg-fill" aria-label={`${label} ${value}, open details`}>
                <span className="flex items-center justify-center gap-1 text-[11.5px] text-muted"><I size={12} aria-hidden="true" />{label}</span>
                <b className="block truncate text-[13.5px] tabular-nums">{value}</b>
              </button>
            ))}
          </div>
          <nav aria-label="Account" className="py-1">
            {LINKS.map(([to, label, I]) => <Link key={to} to={to} className={row}><I size={16} className="text-muted" aria-hidden="true" />{label}</Link>)}
          </nav>
          <div className="border-t border-line pt-1">
            <button type="button" disabled={logout.isPending} onClick={async () => { await logout.mutateAsync().catch(() => {}); navigate('/', { replace: true }); }} className={row}>
              <LogOut size={16} className="text-muted" aria-hidden="true" />{logout.isPending ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
