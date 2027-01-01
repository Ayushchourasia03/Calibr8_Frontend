import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowRight, BookOpen, Check, ChevronRight, Clock, Eye, EyeOff, Lightbulb, ListChecks, Play, RotateCcw, Signal } from 'lucide-react';
import { useAllProblems } from '@/api/hooks';
import { Button, Card, DiffTag, Modal, PageHeader, ProgressBar, Ring, SectionHead, Tag } from '@/components/ui';
import { NotFoundPage } from '@/features/legal';
import { COMPANIES, CompanyTile } from '@/features/tracks';
import { cn } from '@/lib/utils';
import { FEATURED_TOPICS, GROUPS, PATHS, PLANS, planBySlug } from './catalog';
import { usePrepProgress } from './progress';
import { PlannerCard } from './PlannerPage';

/** Problem bank by slug, so plan questions that exist open in the editor. */
function useBank() {
  const items = useAllProblems().data?.items;
  return useMemo(() => new Map((items ?? []).map((p) => [p.id, p])), [items]);
}

const isDone = (item, done, bank) => done.has(item.key) || (item.kind === 'question' && !item.lang && bank.get(item.slug)?.status === 'solved');

/** Can be solved in the editor today. */
const isReady = (item, bank) => item.kind === 'question' && !item.lang && bank.has(item.slug);

function planStats(plan, done, bank) {
  const items = plan.sections.flatMap((s) => s.items);
  const finished = items.filter((i) => isDone(i, done, bank)).length;
  const ready = items.filter((i) => isReady(i, bank)).length;
  return { finished, ready, total: items.length, pct: items.length ? finished / items.length : 0 };
}

function PlanIcon({ plan, size = 44 }) {
  if (plan.company) return <CompanyTile c={plan.company} size={size} />;
  const I = plan.icon;
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-[12px]" style={{ width: size, height: size, color: plan.color, background: `color-mix(in srgb, ${plan.color} 16%, transparent)` }}>
      <I size={size * 0.48} />
    </span>
  );
}

function PlanCard({ plan, done, bank }) {
  const st = planStats(plan, done, bank);
  return (
    <Card to={`/prep/${plan.slug}`} pad="sm" className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <PlanIcon plan={plan} />
        <div className="min-w-0">
          <h3 className="m-0 text-[16px] leading-snug">{plan.title}</h3>
          <p className="mt-1 mb-0 line-clamp-2 text-[13px] text-muted">{plan.blurb}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
        <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" />{plan.duration}</span>
        <span className="inline-flex items-center gap-1"><ListChecks size={13} aria-hidden="true" />{bank.size ? `${st.ready} of ${plan.questions} ready to solve` : `${plan.questions} questions`}</span>
        <span className="inline-flex items-center gap-1"><Signal size={13} aria-hidden="true" />{plan.level}</span>
      </div>
      {st.finished > 0 && (
        <div className="flex items-center gap-2.5">
          <ProgressBar value={st.pct} size="sm" className="grow" label={`${plan.title} progress`} />
          <span className="text-[12px] font-semibold text-fg tabular-nums">{Math.round(st.pct * 100)}%</span>
        </div>
      )}
    </Card>
  );
}

export function PrepTopicsPage() {
  const { done } = usePrepProgress();
  const bank = useBank();
  return (
    <>
      <PageHeader crumbs={[['Prepare', '/prep'], ['In-depth topics']]} title="In-depth topics" lead="One topic at a time, from the first idea to interview level. For a quick map of every coding topic, use Learn." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {PLANS.filter((p) => p.group === 'deep').map((p) => <PlanCard key={p.slug} plan={p} done={done} bank={bank} />)}
      </div>
    </>
  );
}

const TOP_COMPANIES = [...COMPANIES].sort((a, b) => b.size - a.size || a.name.localeCompare(b.name)).slice(0, 8);
const STARTERS = new Set(PATHS.map((p) => p.plan));

export function PrepHubPage() {
  const { done } = usePrepProgress();
  const bank = useBank();
  const started = PLANS.map((p) => ({ p, st: planStats(p, done, bank) })).filter(({ st }) => st.finished > 0 && st.finished < st.total);

  return (
    <>
      <PageHeader title="Prepare" lead="Plans, question lists and companies: what to do, in what order, for a date or a target. To learn a topic from zero, use Learn." />

      <PlannerCard />

      <section aria-labelledby="start-t">
        <SectionHead id="start-t" title="Where should I start?" />
        <ol className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
          {PATHS.map((path) => {
            const p = planBySlug(path.plan);
            return (
              <li key={path.plan}>
                <Link to={`/prep/${p.slug}`} className="group flex h-full items-center gap-3.5 rounded-lg border border-line bg-grad-soft p-4 text-fg no-underline shadow-card transition hover:-translate-y-[2px] hover:border-accent/60 hover:shadow-glow">
                  <PlanIcon plan={p} size={44} />
                  <span className="min-w-0 grow">
                    <b className="block text-[16px]">{p.title}</b>
                    <span className="block text-[13px] text-muted">{path.why}</span>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-accent-text transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {started.length > 0 && (
        <section aria-labelledby="cont-t" className="mt-8">
          <SectionHead id="cont-t" title="Continue where you left off" />
          <div className="flex flex-wrap gap-2">
            {started.map(({ p, st }) => (
              <Link key={p.slug} to={`/prep/${p.slug}`} className="inline-flex items-center gap-2.5 rounded-pill border border-line bg-card py-1.5 pr-3.5 pl-1.5 text-[13.5px] font-semibold text-fg no-underline shadow-card hover:border-accent/60">
                <PlanIcon plan={p} size={28} />
                {p.title}
                <span className="text-muted tabular-nums">{st.finished}/{st.total}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="co-t" className="mt-10">
        <SectionHead id="co-t" title="Prepare by company"><Link to="/tracks" className="inline-flex items-center gap-1">All {COMPANIES.length} companies <ArrowRight size={14} aria-hidden="true" /></Link></SectionHead>
        <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-4 xl:grid-cols-8">
          {TOP_COMPANIES.map((c) => (
            <li key={c.slug}>
              <Link to={`/tracks?company=${c.slug}`} className="flex h-full flex-col items-center gap-2 rounded-lg border border-line bg-card px-2 py-3.5 text-center text-[13px] font-semibold text-fg no-underline transition-colors hover:border-accent/60">
                <CompanyTile c={c} size={36} wide /><span className="w-full truncate">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {GROUPS.map((g) => {
        // plans already offered under "Where should I start?" aren't listed twice
        const plans = PLANS.filter((p) => p.group === g.id && !STARTERS.has(p.slug) && (g.id !== 'deep' || FEATURED_TOPICS.includes(p.slug)));
        if (!plans.length) return null;
        return (
          <section key={g.id} aria-labelledby={`g-${g.id}`} className="mt-10">
            <SectionHead id={`g-${g.id}`} title={g.title}>
              {g.id === 'deep' && <Link to="/prep/topics" className="inline-flex items-center gap-1">Explore more <ArrowRight size={14} aria-hidden="true" /></Link>}
            </SectionHead>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{plans.map((p) => <PlanCard key={p.slug} plan={p} done={done} bank={bank} />)}</div>
          </section>
        );
      })}
    </>
  );
}

function ItemRow({ item, n, checked, onToggle, bank }) {
  const problem = item.kind === 'question' && !item.lang ? bank.get(item.slug) : null;
  return (
    <li id={`item-${item.key}`} className={cn('flex items-center gap-3 rounded-md px-2.5 py-2 transition-colors hover:bg-fill', checked && 'opacity-70')}>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={checked}
        aria-label={`${checked ? 'Mark not done' : 'Mark done'}: ${item.title}`}
        className={cn('grid size-[22px] shrink-0 place-items-center rounded-[7px] border-2 transition', checked ? 'border-transparent bg-grad text-on-accent' : 'border-line-strong hover:border-accent')}
      >
        {checked && <Check size={14} strokeWidth={3} aria-hidden="true" />}
      </button>
      <span className="w-6 shrink-0 text-right text-[12px] text-subtle tabular-nums">{n}</span>
      <span className={cn('min-w-0 grow text-[14px]', checked && 'line-through decoration-subtle')}>
        {item.kind === 'read' && <BookOpen size={14} aria-hidden="true" className="mr-1.5 inline -translate-y-px text-accent-text" />}
        {item.kind === 'task' && <Lightbulb size={14} aria-hidden="true" className="mr-1.5 inline -translate-y-px text-warn" />}
        {item.title}
      </span>
      {item.kind === 'question' && <span className="max-sm:hidden"><DiffTag difficulty={item.difficulty} /></span>}
      {item.kind !== 'task' && <span className="shrink-0 text-right sm:w-[104px]">
        {item.kind === 'read' && <Link to={item.to} className="inline-flex items-center gap-1 text-[13px] font-semibold no-underline">Read <ChevronRight size={14} aria-hidden="true" /></Link>}
        {problem && <Link to={`/problems/${problem.id}`} className="inline-flex items-center gap-1 text-[13px] font-semibold no-underline"><Play size={13} aria-hidden="true" /> Solve</Link>}
        {item.kind === 'question' && !problem && <span className="text-[12px] text-subtle">Not added yet</span>}
      </span>}
    </li>
  );
}

export function PrepPlanPage() {
  const { slug } = useParams();
  const plan = planBySlug(slug);
  const { done, toggle, reset } = usePrepProgress();
  const bank = useBank();
  const [asking, setAsking] = useState(false);
  const [hideDone, setHideDone] = useState(false);
  const [readyOnly, setReadyOnly] = useState(false);

  if (!plan) return <NotFoundPage />;

  const st = planStats(plan, done, bank);
  const items = plan.sections.flatMap((s) => s.items);
  // the next step is one you can take today: a ready question, a lesson or a task
  const left = items.filter((i) => !isDone(i, done, bank));
  const next = left.find((i) => i.kind !== 'question' || isReady(i, bank)) ?? left[0];
  const related = PLANS.filter((p) => p.group === plan.group && p.slug !== plan.slug).slice(0, 4);
  const goNext = () => { setReadyOnly(false); setHideDone(false); requestAnimationFrame(() => document.getElementById(`item-${next.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })); };

  let n = 0;
  return (
    <>
      <PageHeader crumbs={[['Prepare', '/prep'], [plan.title]]} title={plan.title} lead={plan.blurb} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Tag><Clock size={13} aria-hidden="true" />{plan.duration}</Tag>
            <Tag><ListChecks size={13} aria-hidden="true" />{st.ready} of {plan.questions} questions ready to solve</Tag>
            <Tag><Signal size={13} aria-hidden="true" />{plan.level}</Tag>
            <button type="button" aria-pressed={readyOnly} onClick={() => setReadyOnly((v) => !v)} className={cn('ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill border px-3 text-[13px] font-semibold', readyOnly ? 'border-transparent bg-grad text-on-accent' : 'border-line text-muted hover:text-fg')}><Play size={13} aria-hidden="true" /> Ready to solve</button>
            <button type="button" onClick={() => setHideDone((v) => !v)} className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-muted hover:text-fg">
              {hideDone ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
              {hideDone ? 'Show completed' : 'Hide completed'}
            </button>
          </div>

          {plan.sections.map((s, si) => {
            const sDone = s.items.filter((i) => isDone(i, done, bank)).length;
            const rows = s.items.map((item) => ({ item, num: ++n, checked: isDone(item, done, bank) })).filter((r) => (!hideDone || !r.checked) && (!readyOnly || isReady(r.item, bank)));
            return (
              <section key={s.title} aria-labelledby={`s-${si}`} className="rounded-lg border border-line bg-card p-3 shadow-card card-glass">
                <div className="flex items-start gap-3 px-2 pt-1.5 pb-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full font-display text-[14px] font-extrabold" style={{ color: plan.color, border: `2px solid ${plan.color}` }}>{si + 1}</span>
                  <div className="min-w-0 grow">
                    <h2 id={`s-${si}`} className="m-0 text-[17px]">{s.title}</h2>
                    {s.note && <p className="mt-0.5 mb-0 text-[13px] text-muted">{s.note}</p>}
                  </div>
                  <span className={cn('shrink-0 text-[13px] font-semibold tabular-nums', sDone === s.items.length ? 'text-success' : 'text-muted')}>{sDone}/{s.items.length}</span>
                </div>
                {rows.length > 0 ? (
                  <ul className="m-0 list-none p-0">
                    {rows.map(({ item, num, checked }) => <ItemRow key={item.key} item={item} n={num} checked={checked} onToggle={() => toggle(item.key)} bank={bank} />)}
                  </ul>
                ) : (
                  <p className={cn('m-0 px-2 pb-2 text-[13px]', sDone === s.items.length ? 'text-success' : 'text-muted')}>{sDone === s.items.length ? 'Section complete.' : 'Nothing to show with these filters.'}</p>
                )}
              </section>
            );
          })}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]" aria-label="Plan progress">
          <section className="rounded-lg border border-line bg-card p-4 shadow-card card-glass">
            <div className="flex items-center gap-4">
              <Ring value={st.pct} size={84} stroke={8}>{Math.round(st.pct * 100)}%</Ring>
              <div>
                <b className="block text-[17px] tabular-nums">{st.finished} of {st.total}</b>
                <span className="text-[13px] text-muted">items done</span>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {next ? <Button size="sm" onClick={goNext}><Play size={14} aria-hidden="true" /> Continue</Button> : <Tag tone="ok"><Check size={13} aria-hidden="true" /> Plan complete</Tag>}
              {st.finished > 0 && (
                <Button size="sm" variant="ghost" onClick={() => setAsking(true)}>
                  <RotateCcw size={14} aria-hidden="true" /> Reset
                </Button>
              )}
            </div>
            <Modal open={asking} onClose={() => setAsking(false)} title="Reset this plan?" size="sm" footer={<><Button variant="ghost" onClick={() => setAsking(false)}>Keep my progress</Button><Button variant="danger" onClick={() => { reset(items.map((i) => i.key)); setAsking(false); }}>Reset</Button></>}>
              <p className="m-0 text-muted">Every tick in this plan is cleared. Questions shared with other plans are unticked there too.</p>
            </Modal>
            <p className="mt-3 mb-0 text-[12px] text-subtle">Questions marked “Not added yet” open as they are added. Your ticks are saved as you go.</p>
          </section>

          {plan.process && (
            <section className="rounded-lg border border-line bg-card p-4 shadow-card card-glass">
              <h2 className="m-0 mb-2 text-[16px]">How {plan.company.name} interviews</h2>
              <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-[13px] text-muted">
                {plan.process.map((p) => <li key={p}>{p}</li>)}
              </ol>
            </section>
          )}

          <section className="rounded-lg border border-line bg-card p-4 shadow-card card-glass">
            <h2 className="m-0 mb-2 text-[16px]">How to use this plan</h2>
            <ul className="m-0 flex flex-col gap-1.5 pl-5 text-[13px] text-muted">
              {plan.howTo.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </section>

          {related.length > 0 && (
            <section className="rounded-lg border border-line bg-card p-3 shadow-card card-glass">
              <h2 className="m-0 px-1.5 pt-1 pb-2 text-[16px]">Related</h2>
              <ul className="m-0 list-none p-0">
                {related.map((p) => (
                  <li key={p.slug}>
                    <Link to={`/prep/${p.slug}`} className="flex items-center gap-2.5 rounded-md px-1.5 py-1.5 text-[13.5px] font-semibold text-fg no-underline hover:bg-fill">
                      <PlanIcon plan={p} size={28} />
                      <span className="min-w-0 grow truncate">{p.title}</span>
                      <ChevronRight size={15} aria-hidden="true" className="text-subtle" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
