import { useState } from 'react';
import { Link } from 'react-router';
import { useProblemCompanies } from '@/api/hooks';
import { Button } from '@/components/ui';
import { CompanyTile, askedCompany } from '@/features/tracks';
import { cn } from '@/lib/utils';
import { companyHref } from './companyHref';

function CompanyChip({ c, lead }) {
  const co = askedCompany(c);
  return (
    <Link to={companyHref(c.slug)} title={`More questions asked at ${co.name}`} className={cn('inline-flex items-center gap-1.5 rounded-pill border border-line-strong bg-card-2 pr-3 font-semibold whitespace-nowrap text-fg no-underline transition-colors hover:border-accent', co.logo ? 'pl-1.5' : 'pl-3', lead ? 'h-9 text-[13px]' : 'h-7 text-[12px]')}>
      {co.logo && <CompanyTile c={{ slug: co.logo }} size={lead ? 24 : 18} />}{co.name}
    </Link>
  );
}

/** The companies that ask this question, where it is asked most first. Each opens that company's questions. */
export function AskedAt({ problemId, className = '' }) {
  const { data } = useProblemCompanies(problemId);
  const [all, setAll] = useState(false);
  const companies = data?.companies ?? [];
  const related = data?.related;
  if (!companies.length) {
    if (!related) return null;
    return (
      <section aria-label="Company reports" className={className}>
        <h3 className="mb-1 text-[15px]">No company reports yet</h3>
        <p className="m-0 mb-2 text-[13.5px] text-muted">Nobody has reported this exact question from an interview. These companies ask the most {related.difficulty.toLowerCase()} {related.topic.toLowerCase()} questions:</p>
        <div className="flex flex-wrap items-center gap-1.5">{related.companies.map((c) => <CompanyChip key={c.slug} c={c} />)}</div>
      </section>
    );
  }
  const top = data.top?.length ? data.top : companies.slice(0, 5);
  const rest = companies.filter((c) => !top.some((t) => t.slug === c.slug));
  const similar = data.match === 'variant';
  return (
    <section aria-label="Companies that asked this question" className={className}>
      <h3 className="mb-2 text-[15px]">{similar ? 'Similar to a question asked at' : 'Mostly asked at'}</h3>
      <div className="flex flex-wrap items-center gap-2">{top.map((c) => <CompanyChip key={c.slug} c={c} lead />)}</div>
      {rest.length > 0 && (
        <>
          <Button variant="link" className="mt-2" onClick={() => setAll(!all)} aria-expanded={all}>{all ? 'Show less' : `and at ${rest.length} more ${rest.length === 1 ? 'company' : 'companies'}`}</Button>
          {all && <div className="mt-2 flex flex-wrap items-center gap-1.5">{rest.map((c) => <CompanyChip key={c.slug} c={c} />)}</div>}
        </>
      )}
      <p className="m-0 mt-2 text-[12px] text-subtle">Reported by candidates, not by the companies.</p>
    </section>
  );
}
