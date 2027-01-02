import { Link } from 'react-router';
import { CompanyTile, askedCompany } from '@/features/tracks';
import { cn } from '@/lib/utils';
import { companyHref } from './companyHref';

/** How often a company asks it, next to that company's other questions. */
const LEVELS = [[75, 'Very often', 4], [50, 'Often', 3], [25, 'Sometimes', 2], [0, 'Less often', 1]];

export function HowOften({ value }) {
  const [, label, bars] = value == null ? [0, 'Asked, but not known how often', 0] : LEVELS.find(([min]) => value >= min);
  return (
    <span title={value == null ? label : `Asked ${label.toLowerCase()}`} className="flex shrink-0 items-end gap-[3px]">
      <span className="sr-only">{label}</span>
      {[1, 2, 3, 4].map((n) => <span key={n} aria-hidden="true" className={cn('w-1 rounded-[1.5px]', n <= bars ? 'bg-accent' : 'bg-line-strong')} style={{ height: 5 + n * 2.5 }} />)}
    </span>
  );
}

/**
 * The company mark of a question: the logos of the three companies that ask it most (one on a phone), each
 * opening that company's questions. Every other company is on the question's own page.
 */
export function CompanyMarks({ p, size = 22, className }) {
  const listed = (p.companies ?? []).map(askedCompany);
  const shown = listed.filter((c) => c.logo).slice(0, 3);
  const said = (shown.length ? shown : listed.slice(0, 1)).map((c) => c.name);
  const more = p.companyCount - said.length;
  const similar = p.companyMatch === 'variant';
  return (
    <span className={cn('flex shrink-0 items-center gap-1.5', className)}>
      <span className="sr-only">{!said.length ? 'No company reports yet' : `${similar ? 'Similar to a question asked at' : 'Asked most at'} ${said.join(', ')}${more > 0 ? ` and ${more} more` : ''}`}</span>
      {shown.map((c, i) => (
        <Link key={c.slug} to={companyHref(c.slug)} tabIndex={-1} aria-hidden="true" title={`${similar ? `Similar to a question asked at ${c.name}` : `Asked at ${c.name}`}. Open its questions`} className={cn('relative z-1 rounded-[6px] transition-transform hover:-translate-y-px', i > 0 && '@max-[639px]:hidden')}>
          <CompanyTile c={{ slug: c.logo }} size={size} />
        </Link>
      ))}
      {!shown.length && said.length > 0 && <span aria-hidden="true" title={said[0]} className="max-w-full truncate text-[12px] text-subtle @max-[639px]:hidden">{said[0]}</span>}
    </span>
  );
}
