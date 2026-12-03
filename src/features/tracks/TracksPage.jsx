import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, ArrowRight, Building2, Check, ChevronRight, CircleAlert, Clock, FileText, Lightbulb, Play, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSignInGate } from '@/hooks';
import { Banner, Button, Card, Field, Icon, PageHeader, Tag, TextArea } from '@/components/ui';
import { COMPANIES, DEFAULT_JD, KINDS, ROLE_TYPES, roleProcess } from './companies';
import { atsCheck } from './ats';
import { CompanyCloud } from './CompanyCloud';

/**
 * Company tracks, three levels deep, all in the URL:
 *   /tracks                         search and pick a company
 *   /tracks?company=x               search and pick a role at that company
 *   /tracks?company=x&role=y        everything that role needs, step by step
 */
export function TracksPage() {
  const [params] = useSearchParams();
  const company = COMPANIES.find((c) => c.slug === params.get('company'));
  const role = company?.roles.find((r) => r.slug === params.get('role'));
  if (company && role) return <RolePage company={company} role={role} />;
  if (company) return <RolePicker company={company} />;
  return <Directory />;
}

const initials = (name) => name.replace(/[^A-Za-z ]/g, ' ').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Circular company mark: initials on the company colour. Real logos can replace this once licensed. */
function CompanyLogo({ c, size = 84, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('relative grid shrink-0 place-items-center rounded-full font-display font-extrabold text-white', className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.3,
        background: `radial-gradient(circle at 30% 25%, color-mix(in srgb, ${c.color} 55%, #fff), ${c.color} 55%, color-mix(in srgb, ${c.color} 70%, #000))`,
        boxShadow: `0 14px 34px -14px ${c.color}, inset 0 1px 0 rgba(255,255,255,.35)`,
      }}
    >
      {initials(c.name)}
    </span>
  );
}

function BigSearch({ id, value, onChange, placeholder, label }) {
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-subtle" />
      <input
        id={id}
        type="search"
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-16 w-full rounded-pill border border-line-strong bg-card pr-5 pl-14 text-[17px] text-fg shadow-card placeholder:text-subtle focus:border-accent focus:outline-none"
      />
    </div>
  );
}

function Directory() {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState('');
  const kind = params.get('kind') ?? '';
  const list = useMemo(() => {
    const t = text.trim().toLowerCase();
    return COMPANIES.filter((c) => (!kind || c.kind === kind) && (!t || c.name.toLowerCase().includes(t)));
  }, [text, kind]);
  return (
    <>
      <section className="relative mb-8 overflow-hidden rounded-xl border border-line-strong bg-card bg-grad-soft px-6 py-12 text-center shadow-glow sm:px-12">
        <div className="glow-orb top-0 left-1/2 w-[520px] -translate-x-1/2 -translate-y-1/2 opacity-40" aria-hidden="true" />
        <div className="relative mx-auto max-w-[680px]">
          <p className="m-0 mb-2 text-xs font-bold tracking-[0.12em] text-accent-text uppercase">Company tracks</p>
          <h1 className="mb-3 text-[clamp(30px,4vw,48px)] leading-[1.05] font-light tracking-[-0.04em]">Where do you want <b className="font-semibold text-grad">to work?</b></h1>
          <p className="mb-7 text-muted">Pick a company, then your role, and see everything it takes: from getting your resume shortlisted to the final round.</p>
          <BigSearch id="company-q" value={text} onChange={setText} placeholder="Search a company: Accenture, Amazon, TCS…" label="Search companies" />
          <div className="mt-4 flex flex-wrap justify-center gap-1.5" role="group" aria-label="Company type">
            {[['', 'All'], ...Object.entries(KINDS)].map(([k, l]) => (
              <button key={k || 'all'} type="button" aria-pressed={kind === k} onClick={() => setParams(k ? { kind: k } : {}, { replace: true })} className={cn('h-8 cursor-pointer rounded-pill border px-3 text-[13px] font-medium', kind === k ? 'border-transparent bg-grad text-white shadow-btn' : 'border-line bg-card-2 hover:border-accent')}>{l}</button>
            ))}
          </div>
        </div>
      </section>

      {list.length === 0 ? (
        <p className="py-10 text-center text-muted">No company matches “{text}”. Try its short name, or pick another type.</p>
      ) : (
        <CompanyCloud companies={list} />
      )}
      <p className="mt-6 text-center text-[12.5px] text-subtle">Processes are typical, as reported publicly by candidates, and change between years, roles and campuses. Calibr8 is not affiliated with any company listed.</p>
    </>
  );
}

function RolePicker({ company: c }) {
  const [text, setText] = useState('');
  const list = c.roles.filter((r) => !text.trim() || `${r.name} ${r.typeLabel}`.toLowerCase().includes(text.trim().toLowerCase()));
  return (
    <>
      <Link to="/tracks" className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-muted no-underline hover:text-fg"><ArrowLeft size={16} aria-hidden="true" /> All companies</Link>
      <section className="mb-6 flex flex-col items-center text-center">
        <CompanyLogo c={c} size={112} />
        <h1 className="mt-4 mb-1 text-[clamp(28px,3.4vw,40px)]">{c.name}</h1>
        <Tag tone="accent">{c.kindLabel}</Tag>
        <p className="mt-5 mb-4 text-[17px] text-muted">Which role are you aiming for?</p>
        <div className="w-full max-w-[640px]"><BigSearch id="role-q" value={text} onChange={setText} placeholder={`Search roles at ${c.name}`} label={`Search roles at ${c.name}`} /></div>
      </section>
      {list.length === 0 ? (
        <p className="text-center text-muted">No role at {c.name} matches “{text}”. Try a shorter word such as engineer, analyst or test.</p>
      ) : (
        <ul className="mx-auto m-0 grid max-w-[900px] list-none gap-2.5 p-0 sm:grid-cols-2">
          {list.map((r) => (
            <li key={r.slug}>
              <Card to={`?company=${c.slug}&role=${r.slug}`} pad="sm" className="group flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full text-white" style={{ background: c.color }}><Building2 size={17} aria-hidden="true" /></span>
                <span className="min-w-0 grow"><b className="block truncate">{r.name}</b><span className="text-[12.5px] text-muted">{r.typeLabel}</span></span>
                <ChevronRight size={18} aria-hidden="true" className="text-subtle transition-transform group-hover:translate-x-1 group-hover:text-accent-text" />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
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
          <CompanyLogo c={c} size={72} />
          <div className="min-w-0 grow">
            <p className="m-0 text-[13px] font-semibold text-muted">{c.name} · {role.typeLabel}</p>
            <h1 className="m-0 text-[clamp(26px,3vw,36px)]">{role.name}</h1>
          </div>
          <Button variant="ghost" size="sm" to={`?company=${c.slug}`}>Change role</Button>
        </div>
        <h2 className="mt-6 mb-2.5 text-[16px]">What this role needs</h2>
        <div className="flex flex-wrap gap-2">{type.skills.map((k) => <span key={k} className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-card-2 px-3 py-1.5 text-[13px] font-medium"><Check size={13} className="text-success" aria-hidden="true" />{k}</span>)}</div>
        <ol className="mt-6 m-0 flex list-none flex-wrap items-center gap-2 p-0" aria-label="Process overview">
          {steps.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <a href={`#step-${s.id}`} className="inline-flex items-center gap-2 rounded-pill border border-line bg-card-2 py-1 pr-3 pl-1 text-[13px] font-semibold text-fg no-underline hover:border-accent">
                <span className="grid size-6 place-items-center rounded-full bg-grad text-[11px] text-white">{i + 1}</span>{s.name}
              </a>
              {i < steps.length - 1 && <ArrowRight size={14} aria-hidden="true" className="text-subtle" />}
            </li>
          ))}
        </ol>
      </Card>

      <ol className="relative m-0 grid list-none gap-5 p-0 before:absolute before:top-6 before:bottom-6 before:left-[23px] before:w-px before:bg-line-strong max-sm:before:hidden">
        {steps.map((s, i) => (
          <li key={s.id} id={`step-${s.id}`} className="relative grid scroll-mt-28 gap-4 sm:grid-cols-[48px_minmax(0,1fr)]">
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
  const loadFile = async (e) => {
    const f = e.target.files?.[0];
    if (f) setResume(await f.text());
  };
  return (
    <section aria-labelledby="ats-t" className="mt-5 rounded-lg border border-accent/40 bg-grad-soft p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 id="ats-t" className="m-0 inline-flex items-center gap-2 text-[17px]"><FileText size={18} className="text-accent-text" aria-hidden="true" />ATS check for {company.name} · {role.name}</h3>
        <Tag>Runs in your browser · nothing is uploaded</Tag>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="Your resume" hint={<>Paste the text of your resume, or <label className="cursor-pointer font-semibold text-accent-text underline">load a .txt file<input type="file" accept=".txt,.md,text/plain" className="sr-only" onChange={loadFile} /></label>.</>}>
          {(a) => <TextArea {...a} rows={9} value={resume} onChange={(e) => { setResume(e.target.value); setResult(null); }} placeholder="Copy everything from your resume PDF and paste it here." />}
        </Field>
        <Field label="Job description" hint={`Optional. Leave empty to check against a typical ${role.name} description.`}>
          {(a) => <TextArea {...a} rows={9} value={jd} onChange={(e) => { setJd(e.target.value); setResult(null); }} placeholder={defaultJd} />}
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button disabled={resume.trim().length < 80} onClick={() => setResult(atsCheck(resume, effectiveJd))}>Check my resume</Button>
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
