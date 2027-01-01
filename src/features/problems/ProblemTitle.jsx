import { Link } from 'react-router';
import { Tag } from '@/components/ui';
import { LEVEL_LABEL } from '@/config';

/** Number, name and topic of a question, shown right above its statement. */
export function ProblemTitle({ p, tags }) {
  return (
    <div className="mb-4">
      <h1 className="m-0 text-[22px] leading-snug [overflow-wrap:anywhere]">{p.number ? `${p.number}. ` : ''}{p.title}</h1>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Tag tone={p.difficulty}>{LEVEL_LABEL[p.difficulty]}</Tag>
        {p.topic?.slug && <Link to={`/library/${p.topic.slug}`} className="no-underline"><Tag tone="accent">{p.topic.name}</Tag></Link>}
        {tags}
        <Tag title="Clear all 3 test tiers (brute force, better, optimal) for full points on your first solve">{p.basePoints} pts</Tag>
      </div>
    </div>
  );
}
