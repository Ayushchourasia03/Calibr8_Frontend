import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, Building2, Check, ChevronRight, CircleAlert, Clock, ExternalLink, FileText, GraduationCap, IndianRupee, Lightbulb, MapPin, Play, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSignInGate } from '@/hooks';
import { Banner, Button, Card, Field, Icon, Modal, Tag, TextArea } from '@/components/ui';
import { COMPANIES, DEFAULT_JD, KINDS, ROLE_TYPES, roleProcess } from './companies';
import { atsCheck } from './ats';
import { readResume } from './resumeFile';
import { CompanyCloud, CompanyTile } from './CompanyCloud';
import { factsFor } from './companyFacts';
import { featured } from './featured';
import { useIsGuest } from '@/components/layout/AppShell';
import { SignInGateModal } from '@/components/modals/SignInGateModal';

/**
 * Company tracks, three levels deep, all in the URL:
 *   /tracks                         search and pick a company
 *   /tracks?company=x               company panel (modal over the cloud): facts, pay, process, roles
 *   /tracks?company=x&role=y        everything that role needs, step by step
 */
export function TracksPage() {
  const [params] = useSearchParams();
  const company = COMPANIES.find((c) => c.slug === params.get('company'));
  const role = company?.roles.find((r) => r.slug === params.get('role'));
  const guest = useIsGuest();
  // guests get the company list with a log-in prompt, never a company's details
  if (company && role && !guest) return <RolePage company={company} role={role} />;
  return <Directory />;
}

function Directory() {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState('');
  const kind = params.get('kind') ?? '';
  const open = COMPANIES.find((c) => c.slug === params.get('company'));
  const guest = useIsGuest();
  const list = useMemo(() => {
    const t = text.trim().toLowerCase();
    // "All" shows a hand-sized selection; a type tab or a search looks through everything
    const pool = !kind && !t ? featured(COMPANIES) : COMPANIES;
    return pool.filter((c) => (!kind || c.kind === kind) && (!t || c.name.toLowerCase().includes(t)));
  }, [text, kind]);
  const setKind = (k) => setParams(k ? { kind: k } : {}, { replace: true });
  const close = useCallback(() => setParams(kind ? { kind } : {}, { replace: true }), [kind, setParams]);
  return (
    <>
      {/* title and filters keep the same side gaps as the other Learn pages; the bubbles below use the whole width */}
      <div className="mx-auto max-w-[1172px]">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="m-0 text-[clamp(28px,3.4vw,38px)] tracking-[-0.035em]">Company tracks</h1>
          <p className="m-0 mt-1 max-w-[560px] text-[14.5px] text-muted">Pick a company to see its hiring rounds and fresher pay. Bigger circles mean bigger or better-paying recruiters.</p>
        </div>
        <label className="relative w-full sm:w-[320px]">
          <span className="sr-only">Search companies</span>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search a company" className="h-10 w-full rounded-pill border border-line-strong bg-card pr-4 pl-10 text-[14px] text-fg placeholder:text-subtle focus:border-accent focus:outline-none" />
        </label>
      </header>
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Company type">
        {[['', 'All'], ...Object.entries(KINDS)].map(([k, l]) => (
          <button key={k || 'all'} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn('h-8 shrink-0 cursor-pointer rounded-pill border px-3 text-[13px] font-medium whitespace-nowrap', kind === k ? 'border-transparent bg-grad text-on-accent shadow-btn' : 'border-line bg-card-2 text-muted hover:border-accent hover:text-fg')}>
            {l}{k && <span className="ml-1.5 opacity-60 tabular-nums">{COMPANIES.filter((c) => c.kind === k).length}</span>}
          </button>
        ))}
      </div>
      </div>

      {list.length === 0 ? (
        <p className="py-10 text-center text-muted">No company matches “{text}”. Try its short name, or pick another type.</p>
      ) : (
        <CompanyCloud companies={list} />
      )}
      {!kind && !text.trim() && <p className="mt-5 mb-0 text-center text-[13.5px] text-muted">Showing {list.length} top recruiters. Pick a type or search to find all {COMPANIES.length}.</p>}
      <p className="mt-6 text-center text-[12.5px] text-subtle">Processes and pay are typical, as reported publicly by candidates, and change between years, roles and campuses. Calibr8 is not affiliated with any company listed.</p>
      {open && guest ? <SignInGateModal what={open.name} onClose={close} /> : <CompanyModal key={open?.slug} company={open} onClose={close} />}
    </>
  );
}

const DIFF_LABEL = { 1: 'Moderate', 2: 'Moderately hard', 3: 'Hard' };

function Fact({ label, children }) {
  return (
    <div className="min-w-0 bg-card-solid px-4 py-3">
      <span className="block text-[11px] font-bold tracking-[0.08em] text-subtle uppercase">{label}</span>
      <span className="mt-0.5 block truncate text-[14.5px] font-semibold">{children}</span>
    </div>
  );
}

/** Company panel over the cloud: who they are, how they hire, what they pay, then pick a role. */
function CompanyModal({ company: c, onClose }) {
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  if (!c) return null;
  const f = factsFor(c);
  const roles = c.roles.filter((r) => !text.trim() || `${r.name} ${r.typeLabel}`.toLowerCase().includes(text.trim().toLowerCase()));
  const shown = all || text.trim() ? roles : roles.slice(0, 6);
  return (
    <Modal open onClose={onClose} size="xl" className="p-0 sm:p-0">
      <div className="relative overflow-hidden border-b border-line px-6 pt-6 pb-5 sm:px-8" style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${c.color} 26%, transparent), transparent 70%)` }}>
        <div className="flex flex-wrap items-center gap-5 pr-12">
          <CompanyTile c={c} size={64} wide />
          <div className="min-w-0">
            <h2 className="m-0 text-[clamp(24px,3vw,32px)] leading-tight">{c.name}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
              <Tag tone="accent">{c.kindLabel}</Tag>
              {f.hq && <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden="true" />{f.hq}</span>}
              {f.careers && <a href={f.careers} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-semibold text-accent-text no-underline hover:underline">Official careers <ExternalLink size={12} aria-hidden="true" /></a>}
            </div>
          </div>
        </div>
        {f.about && <p className="m-0 mt-4 max-w-[760px] text-[14.5px] leading-relaxed text-muted">{f.about}</p>}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 px-6 py-5 sm:px-8">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          {f.founded && <Fact label="Founded">{f.founded}</Fact>}
          {f.people && <Fact label="People">{f.people}</Fact>}
          <Fact label="Rounds">{c.steps.length} stages</Fact>
          <Fact label="Difficulty"><span className="inline-flex items-center gap-2"><span className="flex gap-0.5" aria-hidden="true">{[1, 2, 3].map((i) => <span key={i} className={cn('h-2 w-2.5 rounded-full sm:w-3.5', i <= f.difficulty ? 'bg-accent' : 'bg-fill-2')} />)}</span>{DIFF_LABEL[f.difficulty]}</span></Fact>
        </div>

        <section aria-labelledby="roles-t">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 id="roles-t" className="m-0 text-[16px]">Pick your role <span className="font-normal text-subtle">· {c.roles.length}</span></h3>
            {c.roles.length > 6 && (
              <label className="relative w-full sm:w-[240px]">
                <span className="sr-only">Search roles at {c.name}</span>
                <Search size={14} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
                <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search roles" className="h-9 w-full rounded-pill border border-line bg-fill pr-3 pl-9 text-[13px] placeholder:text-subtle focus:border-accent focus:outline-none" />
              </label>
            )}
          </div>
          {roles.length === 0 ? (
            <p className="m-0 text-[13.5px] text-muted">No role matches “{text}”. Try engineer, analyst or test.</p>
          ) : (
            <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
              {shown.map((r) => (
                <li key={r.slug}>
                  <Link to={`/tracks?company=${c.slug}&role=${r.slug}`} className="group flex items-center gap-3 rounded-md border border-line bg-card px-3.5 py-2.5 text-fg no-underline transition-colors hover:border-accent">
                    <span className="min-w-0 grow"><b className="block truncate text-[14px]">{r.name}</b><span className="text-[12.5px] text-muted">{r.typeLabel}</span></span>
                    <ChevronRight size={17} aria-hidden="true" className="text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-accent-text" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {roles.length > shown.length && <Button size="sm" variant="link" className="mt-2" onClick={() => setAll(true)}>Show all {roles.length} roles</Button>}
        </section>

        <section aria-labelledby="hire-t">
          <h3 id="hire-t" className="m-0 mb-1.5 text-[16px]">How they hire freshers</h3>
          {f.hiring && <p className="m-0 mb-3 text-[14px] text-muted">{f.hiring}</p>}
          <ol className="m-0 flex list-none flex-wrap items-center gap-2 p-0">
            {c.steps.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-pill border border-line bg-card-2 py-1 pr-3 pl-1 text-[13px] font-semibold">
                  <span className="grid size-6 place-items-center rounded-full bg-grad text-[11px] text-on-accent">{i + 1}</span>{s.name}
                  <span className="font-normal text-subtle">{s.duration}</span>
                </span>
                {i < c.steps.length - 1 && <ArrowRight size={14} aria-hidden="true" className="text-subtle max-sm:hidden" />}
              </li>
            ))}
          </ol>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <section aria-labelledby="pay-t" className="rounded-lg border border-line bg-card p-4">
            <h3 id="pay-t" className="m-0 inline-flex items-center gap-2 text-[15px]"><IndianRupee size={15} className="text-accent-text" aria-hidden="true" />Fresher pay</h3>
            <p className="m-0 mt-0.5 mb-3 text-[12px] text-subtle">Reported by candidates, per year in India. Varies by year and campus.</p>
            {f.pay?.length ? (
              <ul className="m-0 grid list-none gap-0 p-0">
                {f.pay.map(([l, v]) => (
                  <li key={l} className="flex items-baseline justify-between gap-3 border-t border-line py-2 first:border-t-0 first:pt-0 text-[13.5px]">
                    <span className="text-muted">{l}</span><b className="shrink-0 tabular-nums">{v}</b>
                  </li>
                ))}
              </ul>
            ) : <p className="m-0 text-[13.5px] text-muted">Not widely reported yet.</p>}
          </section>
          <section aria-labelledby="elig-t" className="rounded-lg border border-line bg-card p-4">
            <h3 id="elig-t" className="m-0 inline-flex items-center gap-2 text-[15px]"><GraduationCap size={16} className="text-accent-text" aria-hidden="true" />Usual eligibility</h3>
            <p className="m-0 mt-0.5 mb-3 text-[12px] text-subtle">Commonly set for campus drives. Check each drive’s notice.</p>
            <ul className="m-0 grid list-none gap-2 p-0">
              {f.cutoffs.map((t) => <li key={t} className="flex items-start gap-2 text-[13.5px]"><Check size={15} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{t}</li>)}
            </ul>
          </section>
        </div>

        <p className="m-0 text-[12px] text-subtle">Facts are public company information, rounded. Pay and eligibility are what candidates commonly report and can change. Calibr8 is not affiliated with {c.name}.</p>
      </div>
    </Modal>
  );
}

function RolePage({ company: c, role }) {
  const gate = useSignInGate();
  const navigate = useNavigate();
  const steps = roleProcess(c, role);
  const type = ROLE_TYPES[role.type];
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-[13.5px] font-semibold text-muted">
        <Link to="/tracks" className="text-muted no-underline hover:text-fg">All companies</Link><ChevronRight size={14} aria-hidden="true" />
        <Link to={`?company=${c.slug}`} className="text-muted no-underline hover:text-fg">{c.name}</Link><ChevronRight size={14} aria-hidden="true" />
        <span className="text-fg">{role.name}</span>
      </nav>

      <Card className="mb-6">
        <div className="flex flex-wrap items-center gap-5">
          <CompanyTile c={c} size={64} wide />
          <div className="min-w-0 grow">
            <p className="m-0 text-[13px] font-semibold text-muted">{c.name} · {role.typeLabel}</p>
            <h1 className="m-0 text-[clamp(26px,3vw,36px)]">{role.name}</h1>
          </div>
          <Button variant="ghost" size="sm" to={`?company=${c.slug}`}>Change role</Button>
        </div>
        <h2 className="mt-6 mb-2.5 text-[16px]">What this role needs</h2>
        <div className="flex flex-wrap gap-2">{type.skills.map((k) => <span key={k} className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-card-2 px-3 py-1.5 text-[13px] font-medium"><Check size={13} className="text-success" aria-hidden="true" />{k}</span>)}</div>
      </Card>
      <nav aria-label="Process overview" className="sticky top-[78px] z-10 mb-5 rounded-lg border border-line bg-card-solid px-3 py-2.5 max-md:top-[72px]">
        <ol className="m-0 flex list-none items-center gap-2 overflow-x-auto p-0 [scrollbar-width:none]">
          {steps.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <a href={`#step-${s.id}`} className="inline-flex items-center whitespace-nowrap gap-2 rounded-pill border border-line bg-card-2 py-1 pr-3 pl-1 text-[13px] font-semibold text-fg no-underline hover:border-accent">
                <span className="grid size-6 place-items-center rounded-full bg-grad text-[11px] text-on-accent">{i + 1}</span>{s.name}
              </a>
              {i < steps.length - 1 && <ArrowRight size={14} aria-hidden="true" className="text-subtle" />}
            </li>
          ))}
        </ol>
      </nav>

      <ol className="relative m-0 grid list-none gap-5 p-0 before:absolute before:top-6 before:bottom-6 before:left-[23px] before:w-px before:bg-line-strong max-sm:before:hidden">
        {steps.map((s, i) => (
          <li key={s.id} id={`step-${s.id}`} className="relative grid scroll-mt-40 gap-4 sm:grid-cols-[48px_minmax(0,1fr)]">
            <span className="relative z-1 grid size-12 place-items-center rounded-full border border-line-strong bg-card-solid font-display text-[17px] font-extrabold text-accent-text max-sm:hidden">{i + 1}</span>
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-[12px] bg-fill-2 text-accent-text"><Icon name={s.icon} size={18} /></span>
                  <div>
                    <p className="m-0 text-xs font-bold tracking-[0.09em] text-accent-text uppercase sm:hidden">Step {i + 1}</p>
                    <h2 className="m-0 text-[20px]">{s.name}</h2>
                  </div>
                </div>
                <Tag><Clock size={12} aria-hidden="true" /> {s.duration}</Tag>
              </div>
              <p className="mt-3 text-muted">{s.what}</p>

              {s.sections && (
                <div className="mt-4 overflow-hidden rounded-md border border-line">
                  {s.sections.map(([n, d]) => (
                    <div key={n} className="grid gap-1 border-b border-line px-4 py-2.5 last:border-b-0 sm:grid-cols-[200px_1fr]">
                      <b className="text-[14px]">{n}</b><span className="text-[13.5px] text-muted">{d}</span>
                    </div>
                  ))}
                </div>
              )}
              {s.topics && (
                <>
                  <h3 className="mt-5 mb-2 text-[14px]">{s.ats ? 'What gets you shortlisted' : 'What they ask'}</h3>
                  <ul className="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2">
                    {s.topics.map((t) => <li key={t} className="flex items-start gap-2 text-[13.5px]"><Check size={15} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{t}</li>)}
                  </ul>
                </>
              )}
              {s.tips && (
                <div className="mt-4 rounded-md border border-line bg-fill px-4 py-3">
                  <p className="m-0 mb-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold"><Lightbulb size={14} className="text-accent-text" aria-hidden="true" />Tips</p>
                  <ul className="m-0 grid gap-1 pl-5 text-[13px] text-muted">{s.tips.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              )}
              {s.ats && <AtsChecker company={c} role={role} />}
              {(s.practice || s.mock) && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                  {s.practice?.map(([to, l]) => <Button key={to} size="sm" variant="soft" to={to}>{l} <ArrowRight size={14} aria-hidden="true" /></Button>)}
                  {s.mock && <Button size="sm" onClick={gate(() => navigate(`/tracks/${s.mock}/assessment`))}><Play size={14} aria-hidden="true" /> Take a timed mock in this format</Button>}
                </div>
              )}
            </Card>
          </li>
        ))}
      </ol>
      <Button size="sm" variant="ghost" className="mt-5" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top</Button>
      <p className="mt-6 text-[12.5px] text-subtle">This is the typical process reported publicly by candidates; it can change between years, roles and campuses. Calibr8 is not affiliated with {c.name}.</p>
    </>
  );
}

function ScoreRing({ score }) {
  const r = 34;
  const len = 2 * Math.PI * r;
  const tone = score >= 75 ? 'var(--success)' : score >= 50 ? 'var(--warn)' : 'var(--danger)';
  return (
    <svg viewBox="0 0 84 84" className="size-[92px] shrink-0" role="img" aria-label={`ATS score ${score} out of 100`}>
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--fill-2)" strokeWidth="8" />
      <circle cx="42" cy="42" r={r} fill="none" stroke={tone} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(score / 100) * len} ${len}`} transform="rotate(-90 42 42)" />
      <text x="42" y="47" textAnchor="middle" className="fill-fg font-display text-[22px] font-extrabold">{score}</text>
    </svg>
  );
}

/** Resume vs job description match. Runs in the browser; nothing is uploaded. */
function AtsChecker({ company, role }) {
  const [resume, setResume] = useState('');
  const [jd, setJd] = useState('');
  const [result, setResult] = useState(null);
  const defaultJd = ROLE_TYPES[role.type].jd ?? DEFAULT_JD[company.kind];
  const effectiveJd = jd.trim() || defaultJd;
  const fileInput = useRef(null);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState(null);
  const loadFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = ''; // picking the same file again should work
    if (!f) return;
    setFileError(null);
    setReading(true);
    try {
      setResume(await readResume(f));
      setResult(null);
    } catch (err) {
      setFileError(err.message);
    } finally {
      setReading(false);
    }
  };
  return (
    <section aria-labelledby="ats-t" className="mt-5 rounded-lg border border-accent/40 bg-grad-soft p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 id="ats-t" className="m-0 inline-flex items-center gap-2 text-[17px]"><FileText size={18} className="text-accent-text" aria-hidden="true" />ATS check for {company.name} · {role.name}</h3>
        <Tag>Runs in your browser · nothing is uploaded</Tag>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="Your resume" error={fileError} hint={reading ? 'Reading your file…' : 'Paste the text, or load a PDF or text file below. Word files: save as PDF first.'}>
          {(a) => <TextArea {...a} rows={9} value={resume} onChange={(e) => { setResume(e.target.value); setResult(null); }} placeholder="Your resume text. Loading a PDF fills this in, so you can check it before running the match." />}
        </Field>
        <Field label="Job description" hint={`Optional. Leave empty to check against a typical ${role.name} description.`}>
          {(a) => <TextArea {...a} rows={9} value={jd} onChange={(e) => { setJd(e.target.value); setResult(null); }} placeholder={defaultJd} />}
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button disabled={resume.trim().length < 80} onClick={() => setResult(atsCheck(resume, effectiveJd))}>Check my resume</Button>
        <input ref={fileInput} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" aria-label="Resume file" className="hidden" onChange={loadFile} />
        <Button variant="ghost" loading={reading} onClick={() => fileInput.current?.click()}><FileText size={16} aria-hidden="true" /> Load a PDF</Button>
        {resume.trim().length > 0 && resume.trim().length < 80 && <span className="text-[13px] text-muted">Paste a little more of your resume first.</span>}
      </div>

      {result && (
        <div className="mt-5 grid gap-5 rounded-lg border border-line bg-card p-5 lg:grid-cols-[auto_minmax(0,1fr)]" aria-live="polite">
          <div className="flex items-center gap-4 lg:flex-col lg:items-start">
            <ScoreRing score={result.score} />
            <div>
              <b className="block text-[15px]">{result.score >= 75 ? 'Likely to pass the ATS' : result.score >= 50 ? 'Borderline' : 'Likely to be filtered out'}</b>
              <span className="text-[13px] text-muted">{result.matched.length} of {result.matched.length + result.missing.length} keywords matched</span>
            </div>
          </div>
          <div className="grid gap-4">
            <div>
              <p className="m-0 mb-1.5 text-[13px] font-bold">Keywords found</p>
              <div className="flex flex-wrap gap-1.5">{result.matched.length ? result.matched.map((k) => <Tag key={k} tone="ok"><Check size={11} aria-hidden="true" /> {k}</Tag>) : <span className="text-[13px] text-muted">None yet.</span>}</div>
            </div>
            {result.missing.length > 0 && (
              <div>
                <p className="m-0 mb-1.5 text-[13px] font-bold">Missing from your resume</p>
                <div className="flex flex-wrap gap-1.5">{result.missing.map((k) => <Tag key={k} tone="warn"><X size={11} aria-hidden="true" /> {k}</Tag>)}</div>
              </div>
            )}
            <div className="grid gap-1.5 text-[13px] sm:grid-cols-2">
              {result.sections.map(([n, ok]) => <span key={n} className="inline-flex items-center gap-1.5">{ok ? <Check size={14} className="text-success" aria-hidden="true" /> : <CircleAlert size={14} className="text-warn" aria-hidden="true" />}{n}</span>)}
              <span className="inline-flex items-center gap-1.5"><Building2 size={14} className="text-subtle" aria-hidden="true" />{result.words} words · {result.quantified} bullets with numbers</span>
            </div>
            {result.advice.length > 0 && (
              <Banner icon={Lightbulb}>
                <ul className="m-0 grid gap-1 pl-4 text-[13px]">{result.advice.map((a) => <li key={a}>{a}</li>)}</ul>
              </Banner>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
