import { AlertTriangle, CheckCircle2, Info, Sparkles, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

const tones = {
  info: ['bg-fill border-line', 'text-accent-text', Info],
  success: ['bg-success-bg border-success/35', 'text-success', CheckCircle2],
  warn: ['bg-warn-bg border-warn/35', 'text-warn', AlertTriangle],
  danger: ['bg-danger-bg border-danger/35', 'text-danger', XCircle],
};

export function Banner({ tone = 'info', icon, children, className, role }) {
  const [box, ic, Def] = tones[tone];
  const I = icon ?? Def;
  return (
    <div role={role ?? (tone === 'danger' ? 'alert' : undefined)} className={cn('flex items-start gap-3 rounded-md border px-4 py-3 text-sm', box, className)}>
      <I size={17} aria-hidden="true" className={cn('mt-0.5 shrink-0', ic)} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn('min-h-3.5 animate-shimmer rounded-sm bg-[linear-gradient(90deg,var(--fill)_25%,var(--fill-2)_50%,var(--fill)_75%)] bg-[length:200%_100%]', className)} aria-hidden="true" />;
}

export function PageSkeleton() {
  return (
    <div className="grid gap-4" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-2/5" />
      <Skeleton className="h-4 w-3/5" />
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-36 rounded-lg" />
        <Skeleton className="h-36 rounded-lg" />
      </div>
      <Skeleton className="h-64 rounded-lg" />
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-line-strong px-4 py-12 text-center text-muted" role="alert">
      <XCircle size={28} className="mb-3 text-danger" aria-hidden="true" />
      <p className="font-semibold text-fg">{error?.message ?? 'Something went wrong.'}</p>
      {(error?.code || error?.requestId) && (
        <details className="mt-1 text-xs">
          <summary className="cursor-pointer">Details for support</summary>
          <p className="m-0 mt-1 font-mono">{[error.code, error.status ? `HTTP ${error.status}` : null, error.requestId && `request ${error.requestId}`].filter(Boolean).join(' · ')}</p>
        </details>
      )}
      {onRetry && <Button variant="ghost" size="sm" className="mt-3" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

/**
 * Marks a page whose content is an example because the live version is still being built.
 * Say what is coming, never pretend the numbers are the student's own.
 */
export function PreviewNote({ title = 'Coming soon: this is an example', children, className }) {
  return (
    <Banner icon={Sparkles} className={cn('mb-5', className)} role="note">
      <b>{title}.</b> <span className="text-muted">{children}</span>
    </Banner>
  );
}

export function EmptyState({ icon: I = Info, title, children, action }) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-line-strong px-4 py-12 text-center text-muted">
      <span className="mb-3 grid size-[42px] place-items-center rounded-[13px] bg-fill-2 text-accent-text"><I size={18} aria-hidden="true" /></span>
      <p className="font-semibold text-fg">{title}</p>
      {children}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** Renders loading / error / data for a TanStack query. */
export function Query({ q, children, skeleton = <PageSkeleton /> }) {
  if (q.isPending) return skeleton;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  return children(q.data);
}
