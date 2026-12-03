import { Link } from 'react-router';
import { Award, ChevronRight, GitBranch, Lock, Puzzle, Unlock } from 'lucide-react';
import { useLibrary } from '@/api/hooks';
import { LEVEL_LABEL } from '@/config';
import { cn } from '@/lib/utils';
import { Button, Card, HealthLegend, Icon, IconBox, PageHeader, ProgressBar, Query, SectionHead, Status, Tag } from '@/components/ui';

export function LibraryPage() {
  const q = useLibrary();
  return (
    <>
      <PageHeader
        title="Library"
        lead="Everything in one place, all in English. No topic locks: sample any topic, and finishing its sample set opens the full library."
        actions={<><Button variant="ghost" to="/algorithms"><GitBranch size={16} aria-hidden="true" /> Algorithms</Button><Button to="/practice"><Puzzle size={16} aria-hidden="true" /> Mixed practice</Button></>}
      />
      <Query q={q}>
        {({ areas, topics, explorer }) => (
          <>
            <Card variant="feature" className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3"><IconBox grad size="lg"><Award size={22} aria-hidden="true" /></IconBox><div><h3 className="m-0 text-[17px]">Explorer badge</h3><p className="m-0 text-[13px] text-muted">Finish the sample set in every topic. {explorer.done} of {explorer.of} done.</p></div></div>
                <ProgressBar className="min-w-[240px] grow" size="lg" value={explorer.done / explorer.of} label="Explorer progress" />
              </div>
            </Card>
            <section aria-labelledby="ar-t">
              <SectionHead id="ar-t" title="Five areas" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                {areas.map((a, i) => (
                  <Card key={a.id} to={a.to} className={cn('flex flex-col gap-2.5', i < 2 ? 'lg:col-span-3' : 'lg:col-span-2', i === areas.length - 1 && 'max-lg:sm:col-span-2')}>
                    <div className="flex items-center justify-between"><IconBox grad size="lg"><Icon name={a.icon} size={22} /></IconBox><Tag>{a.count.toLocaleString('en-IN')} items</Tag></div>
                    <h3 className="mt-2 mb-0 text-[17px]">{a.name}</h3>
                    <p className="m-0 text-[13px] text-muted">{a.blurb}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">{a.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
                  </Card>
                ))}
              </div>
            </section>
            <section aria-labelledby="tp-t" className="mt-8">
              <SectionHead id="tp-t" title="Your topics"><HealthLegend /></SectionHead>
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
                {topics.map((t) => (
                  <Card key={t.slug} to={t.slug === 'sql' ? '/sql/second-highest-salary' : `/library/${t.slug}`} className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-3"><IconBox size="sm"><Icon name={t.icon} size={15} /></IconBox><span className="min-w-0"><b className="block truncate">{t.name}</b><Status health={t.health} /></span></div>
                    <div className="flex justify-between text-[13px] text-muted"><span>Sample set</span><b className="text-fg">{t.sample} / 6</b></div>
                    <ProgressBar size="sm" value={t.sample / 6} tone={t.health === 'none' ? 'accent' : t.health} label={`${t.name} sample set`} />
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-muted">{t.solved} solved · {LEVEL_LABEL[t.level]}</span>
                      {t.sample >= 6 ? <Tag tone="ok"><Unlock size={12} aria-hidden="true" /> Full library</Tag> : <Tag><Lock size={12} aria-hidden="true" /> Finish sample</Tag>}
                    </div>
                  </Card>
                ))}
              </div>
            </section>
            <section aria-labelledby="pl-t" className="mt-8">
              <SectionHead id="pl-t" title="Pattern library"><Link to="/algorithms" className="inline-flex items-center gap-1">All patterns <ChevronRight size={14} aria-hidden="true" /></Link></SectionHead>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[['sliding-window', 'Sliding window', 'Contiguous ranges that move'], ['two-pointers', 'Two pointers', 'Sorted arrays, pairs'], ['prefix-sums', 'Prefix sums', 'Fast range totals'], ['monotonic-stack', 'Monotonic stack', 'Next greater element']].map(([s, n, d]) => (
                  <Card key={s} pad="sm" to={`/algorithms/${s}`}><b>{n}</b><p className="mt-1 mb-0 text-[13px] text-muted">{d}</p></Card>
                ))}
              </div>
            </section>
          </>
        )}
      </Query>
    </>
  );
}
