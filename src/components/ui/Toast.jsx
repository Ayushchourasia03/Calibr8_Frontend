import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const ToastCtx = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const close = useCallback((id) => setItems((x) => x.filter((t) => t.id !== id)), []);
  const toast = useCallback((message, { tone = 'success', ms, action } = {}) => {
    const id = Math.random().toString(36).slice(2);
    const life = ms ?? (tone === 'danger' || action ? 7000 : 3500); // errors and undo need time to read
    setItems((x) => [...x, { id, message, tone, action }]);
    setTimeout(() => close(id), life);
  }, [close]);
  const I = { success: CheckCircle2, info: Info, danger: XCircle };
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      {/* top centre: clear of Run/Submit, the result panel and the assistant button */}
      <div className="pointer-events-none fixed inset-x-0 top-[84px] z-70 flex flex-col items-center gap-2 px-4">
        {/* errors interrupt a screen reader, everything else waits its turn */}
        {[['alert', 'assertive', items.filter((t) => t.tone === 'danger')], ['status', 'polite', items.filter((t) => t.tone !== 'danger')]].map(([role, live, list]) => (
          <div key={role} role={role} aria-live={live} className="flex flex-col items-center gap-2">
            {list.map((t) => {
              const C = I[t.tone] ?? Info;
              return (
                <div key={t.id} className="pointer-events-auto flex max-w-md animate-pop items-center gap-3 rounded-md border border-line-strong bg-card-solid px-4 py-3 text-sm shadow-pop">
                  <C size={18} aria-hidden="true" className={cn('shrink-0', t.tone === 'danger' ? 'text-danger' : t.tone === 'info' ? 'text-accent-text' : 'text-success')} />
                  <span>{t.message}</span>
                  {t.action && (
                    <button type="button" onClick={() => { t.action.onClick(); close(t.id); }} className="ml-1 cursor-pointer font-semibold text-accent-text underline underline-offset-2">{t.action.label}</button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
