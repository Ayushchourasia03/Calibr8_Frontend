import { forwardRef, useId } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export const inputCls =
  'w-full min-h-[42px] rounded-sm border border-line-strong bg-card-2 px-3 py-2.5 text-fg placeholder:text-subtle transition ' +
  'hover:border-accent focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20 aria-invalid:border-danger';

/** Label + control + hint + error. Wire RHF with {...register('name')}. */
export function Field({ label, hint, error, children, className, id: idProp }) {
  const auto = useId();
  const id = idProp ?? auto;
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('mb-4 flex flex-col gap-1.5', className)}>
      {label && <label htmlFor={id} className="text-[13px] font-semibold">{label}</label>}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && <span id={`${id}-hint`} className="text-xs text-muted">{hint}</span>}
      {error && (
        <span id={`${id}-err`} role="alert" className="flex items-center gap-1.5 text-xs text-danger">
          <AlertTriangle size={14} aria-hidden="true" /> {error}
        </span>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ className, icon: I, ...rest }, ref) {
  if (!I) return <input ref={ref} className={cn(inputCls, className)} {...rest} />;
  return (
    <div className="relative">
      <I size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
      <input ref={ref} className={cn(inputCls, 'pl-10', className)} {...rest} />
    </div>
  );
});

export const TextArea = forwardRef(function TextArea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(inputCls, 'min-h-24 resize-y leading-normal', className)} {...rest} />;
});

export const Select = forwardRef(function Select({ className, children, ...rest }, ref) {
  return (
    <select
      ref={ref}
      className={cn(inputCls, 'cursor-pointer appearance-none bg-[length:10px] bg-[right_14px_center] bg-no-repeat pr-9', className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%237b879d' stroke-width='1.6'/%3E%3C/svg%3E\")" }}
      {...rest}
    >
      {children}
    </select>
  );
});

/** Accessible switch built on a checkbox. */
export function Toggle({ label, checked, onChange, srOnlyLabel, className, ...rest }) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2.5 font-medium', className)}>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange?.(e.target.checked)} {...rest} />
      <span className="relative h-[26px] w-11 shrink-0 rounded-[13px] border border-line-strong bg-fill-2 transition peer-checked:border-accent peer-checked:bg-accent peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent-2 after:absolute after:top-[3px] after:left-[3px] after:size-[18px] after:rounded-full after:bg-fg after:transition after:duration-300 after:ease-pop peer-checked:after:translate-x-[18px] peer-checked:after:bg-white" />
      <span className={srOnlyLabel ? 'sr-only' : undefined}>{label}</span>
    </label>
  );
}

// the level colours are bright in dark themes and deep in light ones, so the text flips with them
const levelOn = { easy: 'bg-easy text-[#04140c] light:text-white', medium: 'bg-medium text-[#1d1300] light:text-white', hard: 'bg-hard text-[#210207] light:text-white' };
/** Radio group shown as a segmented pill. options: [{value, label}] */
export function Segmented({ label, value, onChange, options, name, tone, className, size = 'md' }) {
  const auto = useId();
  return (
    <fieldset className={cn('inline-flex gap-0.5 rounded-pill border border-line bg-fill p-1', className)}>
      <legend className="sr-only">{label}</legend>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <label
            key={o.value}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-pill font-semibold whitespace-nowrap transition has-focus-visible:outline-3 has-focus-visible:outline-accent-2',
              size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3.5 text-[13px]',
              on ? (tone === 'level' ? levelOn[o.value] : 'bg-card-solid text-fg shadow-[0_2px_10px_-4px_rgba(0,0,0,.5)] ring-1 ring-line-strong') : 'text-muted hover:text-fg',
            )}
          >
            <input type="radio" className="sr-only" name={name ?? auto} value={o.value} checked={on} onChange={() => onChange(o.value)} />
            {o.label}
          </label>
        );
      })}
    </fieldset>
  );
}

/** Selectable chip (checkbox). */
export function Chip({ checked, onChange, children, disabled }) {
  return (
    <label
      className={cn(
        'inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-pill border px-3.5 py-1.5 text-sm font-medium transition select-none has-focus-visible:outline-3 has-focus-visible:outline-accent-2',
        checked ? 'border-accent bg-fill-2 ring-1 ring-accent' : 'border-line-strong bg-card-2 hover:border-accent',
        disabled && 'cursor-default opacity-50',
      )}
    >
      <input type="checkbox" className="sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange?.(e.target.checked)} />
      {children}
      {checked && <Check size={14} className="text-accent-text" aria-hidden="true" />}
    </label>
  );
}

/** Large radio card. */
export function OptionCard({ name, value, checked, onChange, children, className }) {
  return (
    <label
      className={cn(
        'flex h-full cursor-pointer flex-col gap-1.5 rounded-lg border bg-card p-6 transition hover:-translate-y-0.5 hover:border-accent has-focus-visible:outline-3 has-focus-visible:outline-accent-2',
        checked ? 'border-accent bg-grad-soft shadow-glow ring-1 ring-accent' : 'border-line-strong',
        className,
      )}
    >
      <input type="radio" className="sr-only" name={name} value={value} checked={checked} onChange={() => onChange(value)} />
      {children}
    </label>
  );
}

export function PickDot({ on }) {
  return <span aria-hidden="true" className={cn('size-5 shrink-0 rounded-full border-2', on ? 'border-accent bg-accent shadow-[inset_0_0_0_4px_var(--card-solid)]' : 'border-line-strong')} />;
}
