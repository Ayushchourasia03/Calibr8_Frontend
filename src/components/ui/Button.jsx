import { forwardRef } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

const base =
  'relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill font-semibold transition duration-150 ease-out-soft select-none active:scale-[0.97] ' +
  'disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45';
const variants = {
  primary: 'bg-grad text-on-accent shadow-btn hover:brightness-110 active:brightness-95',
  ghost: 'border border-line-strong text-fg hover:border-accent/70 hover:bg-fill',
  soft: 'bg-fill-2 text-accent-text hover:bg-accent/25',
  danger: 'bg-[linear-gradient(135deg,#e5384f,#ff6b81)] text-white shadow-[0_10px_24px_-10px_rgba(229,56,79,.8)] hover:-translate-y-0.5',
  success: 'bg-[linear-gradient(135deg,#10b981,#34d399)] text-[#03140c] hover:-translate-y-0.5',
  link: 'h-auto! px-0! text-accent-text hover:underline',
};
const sizes = { sm: 'h-[34px] px-3.5 text-[13px]', md: 'h-[42px] px-5 text-sm', lg: 'h-[52px] px-7 text-base' };

/** <Button> renders a <button>; pass `to` for an internal link or `href` for an external one. */
export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', block, to, href, className, loading, children, ...rest },
  ref,
) {
  const cls = cn(base, variants[variant], sizes[size], block && 'w-full', className);
  const content = (
    <>
      {loading && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {children}
    </>
  );
  if (to) return <Link ref={ref} to={to} className={cls} {...rest}>{content}</Link>;
  if (href) return <a ref={ref} href={href} className={cls} {...rest}>{content}</a>;
  return (
    <button ref={ref} type="button" className={cls} disabled={loading || rest.disabled} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
});

export function IconButton({ label, className, children, to, ...rest }) {
  const cls = cn(
    'inline-grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-card-2 text-fg transition hover:border-accent',
    className,
  );
  if (to) return <Link to={to} aria-label={label} title={label} className={cls} {...rest}>{children}</Link>;
  return <button type="button" aria-label={label} title={label} className={cls} {...rest}>{children}</button>;
}
