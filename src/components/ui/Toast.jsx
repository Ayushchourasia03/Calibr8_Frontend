import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const ToastCtx = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, { tone = 'success', ms = 3500 } = {}) => {
    const id = Math.random().toString(36).slice(2);
    setItems((x) => [...x, { id, message, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), ms);
  }, []);
  const I = { success: CheckCircle2, info: Info, danger: XCircle };
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed right-5 bottom-5 z-70 flex flex-col gap-2 max-md:bottom-24" role="status" aria-live="polite">
        {items.map((t) => {
          const C = I[t.tone] ?? Info;
          return (
            <div key={t.id} className="pointer-events-auto flex max-w-sm animate-pop items-center gap-3 rounded-md border border-line-strong bg-card-solid px-4 py-3 text-sm shadow-pop">
              <C size={18} aria-hidden="true" className={cn(t.tone === 'danger' ? 'text-danger' : t.tone === 'info' ? 'text-accent-text' : 'text-success')} />
              {t.message}
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
