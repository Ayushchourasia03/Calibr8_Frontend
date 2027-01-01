import { useState } from 'react';
import { useProblemCompanies } from '@/api/hooks';
import { Button, Tag } from '@/components/ui';
import { COMPANIES, CompanyTile } from '@/features/tracks';

const PREVIEW = 8;
const KNOWN = new Map(COMPANIES.flatMap((c) => [[c.slug, c], [c.name.toLowerCase(), c]]));
const known = (c) => KNOWN.get(c.slug) ?? KNOWN.get(c.name?.toLowerCase());

/** Companies reported to have asked this problem. Renders nothing when there are none. */
export function AskedAt({ problemId, className = '' }) {
  const { data } = useProblemCompanies(problemId);
  const [all, setAll] = useState(false);
  const companies = data?.companies ?? [];
  if (!companies.length) return null;
  return (
    <section aria-label="Companies that asked this problem" className={className}>
      <h3 className="mb-2 text-[15px]">Asked at {companies.length} {companies.length === 1 ? 'company' : 'companies'}</h3>
      <div className="flex flex-wrap items-center gap-1.5">
        {(all ? companies : companies.slice(0, PREVIEW)).map((c) => <Tag key={c.slug}>{known(c) && <CompanyTile c={known(c)} size={18} />}{c.name}</Tag>)}
        {companies.length > PREVIEW && (
          <Button variant="link" onClick={() => setAll(!all)} aria-expanded={all}>{all ? 'Show less' : `+${companies.length - PREVIEW} more`}</Button>
        )}
      </div>
    </section>
  );
}
