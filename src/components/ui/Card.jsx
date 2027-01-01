import { Link } from 'react-router';
import { cn } from '@/lib/utils';

const pads = { none: 'p-0 overflow-hidden', sm: 'p-4', md: 'p-6' };

/**
 * variant: default | feature (glowing gradient) | danger | success
 * Pass `to` to make the whole card a link with a hover lift.
 */
export function Card({ as: As = 'section', variant = 'default', pad = 'md', to, className, children, ...rest }) {
  const cls = cn(
    'relative min-w-0 rounded-lg border border-line bg-card shadow-card card-glass',
    pads[pad],
    variant === 'feature' && 'border-line-strong bg-grad-soft shadow-glow',
    variant === 'danger' && 'border-danger/55',
    variant === 'success' && 'border-success/55',
    to && 'block text-inherit no-underline transition duration-150 hover:-translate-y-[3px] hover:border-accent/60 hover:shadow-glow',
    className,
  );
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  return <As className={cls} {...rest}>{children}</As>;
}

export function CardHead({ title, children, as: H = 'h2', className, sub }) {
  return (
    <div className={cn('mb-3 flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <H className={cn('m-0', H === 'h2' ? 'text-xl' : 'text-[17px]')}>{title}</H>
        {sub && <p className="mt-1 text-[13px] text-muted">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Eyebrow({ children, className, icon: I }) {
  return (
    <div className={cn('mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.09em] text-accent-text uppercase', className)}>
      {I && <I size={14} aria-hidden="true" />}
      {children}
    </div>
  );
}

export function IconBox({ children, grad, size = 'md', className }) {
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center',
        size === 'lg' ? 'size-13 rounded-[16px]' : size === 'sm' ? 'size-[34px] rounded-[10px]' : 'size-[42px] rounded-[13px]',
        grad ? 'bg-grad text-on-accent shadow-btn' : 'bg-fill-2 text-accent-text',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Stat({ label, value, delta, note, down, className, size = 'md' }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-0.5', className)}>
      <span className="text-[13px] text-muted">{label}</span>
      <span className={cn('font-display font-bold tracking-tight tabular-nums', size === 'sm' ? 'text-xl' : 'text-[26px] leading-tight')}>{value}</span>
      {delta && <span className={cn('text-xs font-semibold', down ? 'text-danger' : 'text-success')}>{delta}</span>}
      {note && <span className="text-[13px] text-muted">{note}</span>}
    </div>
  );
}
