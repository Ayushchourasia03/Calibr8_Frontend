import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Building2, Search } from 'lucide-react';
import { useAskedCompanies } from '@/api/hooks';
import { Modal, Skeleton } from '@/components/ui';
import { CompanyTile, askedCompany } from '@/features/tracks';
import { cn } from '@/lib/utils';
import { companyHref } from './companyHref';

/** Companies with reported questions, most questions first. */
function useCompanies(text) {
  const q = useAskedCompanies();
  const all = useMemo(() => (q.data ?? []).map((c) => ({ ...askedCompany(c), dataName: c.name, count: c.count })), [q.data]);
  const list = useMemo(() => {
    const t = text.trim().toLowerCase();
    return t ? all.filter((c) => c.name.toLowerCase().includes(t) || c.dataName.toLowerCase().includes(t)) : all;
  }, [all, text]);
  return { ...q, all, list };
}

function SearchBox({ value, onChange, ...rest }) {
  return (
    <label className="relative block">
      <span className="sr-only">Search companies</span>
      <Search size={14} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search a company" className="h-9 w-full rounded-pill border border-line bg-fill pr-3 pl-8 text-[13px] text-fg placeholder:text-subtle focus:border-accent focus:outline-none" {...rest} />
    </label>
  );
}

/** One company and how many questions it has. `pill` is only as wide as its name; without it, it fills its column. */
function CompanyLink({ c, active, onClick, pill }) {
  return (
    <Link to={companyHref(c.slug)} onClick={onClick} aria-current={active ? 'true' : undefined} className={cn('flex items-center gap-2 text-[13px] text-fg no-underline transition-colors', pill ? 'h-8 rounded-pill bg-fill pr-3 pl-1.5 hover:bg-fill-2' : 'h-10 rounded-md px-2 hover:bg-fill', !c.logo && pill && 'pl-3', active && 'bg-fill-2 font-semibold')}>
      {c.logo ? <CompanyTile c={{ slug: c.logo }} size={pill ? 20 : 24} /> : !pill && <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-[6px] bg-fill-2 text-subtle"><Building2 size={14} /></span>}
      <span className={cn('min-w-0 truncate font-medium', !pill && 'grow')}>{c.name}</span>
      <span className="shrink-0 text-[12px] text-subtle tabular-nums"><span className="sr-only">, </span>{c.count}<span className="sr-only"> questions</span></span>
    </Link>
  );
}

const PREVIEW = 12;

/** Beside the list: pick a company to see only its questions. */
export function CompanySidebar({ onBrowse, className }) {
  const [text, setText] = useState('');
  const { list, all, isPending, isError, refetch } = useCompanies(text);
  const visible = list.slice(0, PREVIEW);
  return (
    <section aria-labelledby="co-t" className={cn('rounded-xl border border-line bg-card p-4 shadow-card card-glass', className)}>
      <h2 id="co-t" className="m-0 mb-3 text-[15px]">Prepare by company</h2>
      <div className="mb-3"><SearchBox value={text} onChange={setText} /></div>
      {isError && !all.length ? (
        <p className="m-0 py-3 text-center text-[13px] text-muted">The companies did not load. <button type="button" onClick={() => refetch()} className="cursor-pointer font-semibold text-accent-text">Try again</button></p>
      ) : isPending ? (
        <div className="flex flex-wrap gap-2">{Array.from({ length: PREVIEW }, (_, i) => <Skeleton key={i} className={cn('h-8 rounded-pill', ['w-24', 'w-28', 'w-20'][i % 3])} />)}</div>
      ) : (
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {visible.map((c) => <li key={c.slug} className="max-w-full min-w-0"><CompanyLink c={c} pill /></li>)}
        </ul>
      )}
      {!isPending && all.length > 0 && !list.length && <p className="m-0 py-3 text-center text-[13px] text-muted">No questions reported from “{text}” yet.</p>}
      {all.length > PREVIEW && (
        <button type="button" onClick={onBrowse} className="mt-3 cursor-pointer text-[13px] font-semibold text-muted hover:text-fg hover:underline">
          All {all.length} companies
        </button>
      )}
    </section>
  );
}

/** Every company with questions, in a dialog. */
export function CompanyDialog({ open, onClose, current }) {
  const [text, setText] = useState('');
  const { list } = useCompanies(text);
  const close = () => { setText(''); onClose(); };
  return (
    <Modal open={open} onClose={close} title="Pick a company" size="lg">
      <p className="m-0 mb-4 text-[13.5px] text-muted">The number is how many of our questions candidates report from its interviews.</p>
      <div className="mb-3"><SearchBox value={text} onChange={setText} data-autofocus="" /></div>
      <ul className="-mr-2 m-0 grid h-[min(58vh,560px)] list-none grid-cols-[repeat(auto-fill,minmax(min(168px,100%),1fr))] content-start gap-1.5 overflow-y-auto overscroll-contain py-0.5 pr-2 pl-0 [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin]">
        {list.map((c) => <li key={c.slug} className="min-w-0"><CompanyLink c={c} active={c.slug === current} onClick={close} /></li>)}
        {!list.length && <li className="col-span-full py-8 text-center text-[13.5px] text-muted">No questions reported from “{text}” yet.</li>}
      </ul>
    </Modal>
  );
}
