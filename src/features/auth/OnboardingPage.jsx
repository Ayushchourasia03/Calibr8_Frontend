import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Info, Settings } from 'lucide-react';
import { endpoints } from '@/api/endpoints';
import { qk, useOnboarding, useTopics } from '@/api/hooks';
import { cn } from '@/lib/utils';
import { LEVELS, LEVEL_LABEL, START_RATING } from '@/config';
import { Accordion, Banner, Button, Card, Chip, Icon, OptionCard, PickDot, Segmented, Skeleton, Tag } from '@/components/ui';
import { StartFromScratchCard } from '@/components/modals/LevelPickerModal';
import { Logo } from '@/components/layout/Logo';
import { FocusLayout } from '@/components/layout/SiteLayout';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

const BARS = [
  ['easy', "I'm just starting", 'Gentle questions that build the basics, one idea at a time.'],
  ['medium', 'I know the basics', 'Comfortable with loops and arrays. Ready for patterns.'],
  ['hard', 'I want a challenge', 'Already solving medium problems. Aiming for product companies.'],
];

export function OnboardingPage() {
  const topics = useTopics();
  const onboarding = useOnboarding();
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  // start with the topics you already chose, or all of them
  useEffect(() => {
    if (selected || !topics.data) return;
    const chosen = topics.data.filter((t) => t.chosen);
    setSelected(new Set((chosen.length ? chosen : topics.data).map((t) => t.slug)));
  }, [topics.data, selected]);
  const picked = selected ?? new Set();
  const basics = (topics.data ?? []).filter((t) => /(^|-)(arrays?|strings?)$/.test(t.slug)).map((t) => t.slug);
  const [bar, setBar] = useState('medium');
  const [step, setStep] = useState(1);
  const qc = useQueryClient();
  const [perTopic, setPerTopic] = useState({});

  const toggle = (slug, on) => setSelected((s) => { const n = new Set(s ?? []); on ? n.add(slug) : n.delete(slug); return n; });
  const finish = async (levels, chosen = [...picked]) => {
    try {
      await onboarding.mutateAsync({ topics: chosen, bar, levels });
    } catch {
      return; // the banner shows the reason
    }
    // straight into the first question: that is the promise made at sign-up
    const daily = await qc.fetchQuery({ queryKey: qk.daily, queryFn: endpoints.daily }).catch(() => null);
    navigate(daily?.problemId && !daily.done ? `/solve/${daily.problemId}` : '/today', { replace: true });
  };
  const go = (n) => { setStep(n); window.scrollTo(0, 0); };
  const levelsFor = () => Object.fromEntries([...picked].map((s) => [s, perTopic[s] ?? bar]));

  const everything = (topics.data ?? []).map((t) => t.slug);
  return (
    <FocusLayout bar={<><Logo /><span className="grow" /><ThemeToggle /><Button size="sm" variant="ghost" disabled={!topics.data || onboarding.isPending} onClick={() => finish(Object.fromEntries(everything.map((s) => [s, bar])), everything)}>Skip for now</Button></>}>
    <div className="mx-auto w-[min(1000px,100%)] py-4">
      <div className="mb-5 flex items-center gap-3 text-[13px] font-semibold text-muted">
        Step {step} of 2
        <span className="flex gap-1.5" aria-hidden="true">{[1, 2].map((n) => <i key={n} className={cn('h-1.5 w-7 rounded-full', n <= step ? 'bg-grad' : 'bg-fill-2')} />)}</span>
      </div>
      {step === 1 ? (
        <>
      <h1 className="text-[clamp(28px,3.4vw,40px)] tracking-[-0.035em] text-grad">Where are you starting from?</h1>
      <p className="mb-5 text-[16px] text-muted">Pick the one that sounds like you. We adjust from your very first answer.</p>
      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="sr-only">Difficulty bar</legend>
        {BARS.map(([l, t, d]) => (
          <OptionCard key={l} name="bar" value={l} checked={bar === l} onChange={setBar}>
            <span className="flex items-center justify-between"><Tag tone={l}>{LEVEL_LABEL[l]}</Tag><PickDot on={bar === l} /></span>
            <h3 className="mt-1 text-[17px]">{t}</h3>
            <span className="text-[13px] text-muted">{d}</span>
            <span className="mt-1 text-xs text-subtle">Starting rating {START_RATING[l].toLocaleString('en-IN')}</span>
          </OptionCard>
        ))}
      </fieldset>

      <div className="mt-6"><StartFromScratchCard busy={onboarding.isPending} onUse={() => finish({ ...levelsFor(), ...Object.fromEntries(basics.map((b) => [b, 'easy'])) })} /></div>

        </>
      ) : (
        <>
      <h1 className="text-[clamp(28px,3.4vw,40px)] tracking-[-0.035em] text-grad">What do you want to practise?</h1>
      <p className="text-[16px] text-muted">Everything is on. Turn off what you don’t need now; you can change it any time.</p>
      <Card as="fieldset" className="mt-5">
        <legend className="sr-only">Topics</legend>
        <div className="flex flex-wrap gap-2">
          {topics.isPending && Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-10 w-32 rounded-pill" />)}
          {topics.data?.map((t) => (
            <Chip key={t.slug} checked={picked.has(t.slug)} onChange={(on) => toggle(t.slug, on)}>
              <Icon name={t.icon} size={15} /> {t.name}
            </Chip>
          ))}
          {topics.data && !topics.data.some((t) => /aptitude/.test(t.slug)) && <Chip disabled><Icon name="Puzzle" size={15} /> Aptitude <Tag>Coming soon</Tag></Chip>}
        </div>
        <p className="mt-4 mb-0 text-[13px] text-muted">Each topic has a short sample set. Finishing all of them earns the <b>Explorer</b> badge, which is on its way.</p>
      </Card>

      <Accordion className="mt-6" summary={<><Settings size={15} aria-hidden="true" /> Set a level for each topic instead</>}>
        <div className="grid gap-2 md:grid-cols-2">
          {topics.data?.filter((t) => picked.has(t.slug)).map((t) => (
            <div key={t.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-card-2 px-3.5 py-2.5">
              <span className="font-semibold text-fg">{t.name}</span>
              <Segmented label={`${t.name} level`} tone="level" size="sm" value={perTopic[t.slug] ?? bar} onChange={(v) => setPerTopic((p) => ({ ...p, [t.slug]: v }))} options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))} />
            </div>
          ))}
        </div>
      </Accordion>

        </>
      )}

      {step === 2 && selected && picked.size === 0 && <Banner tone="warn" className="mt-4">Pick at least one topic.</Banner>}
      {onboarding.isError && <Banner tone="danger" className="mt-4">{onboarding.error.message}</Banner>}
      {topics.isError && <Banner tone="danger" className="mt-4">{topics.error.message}</Banner>}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
        {step === 1 ? <span className="flex items-center gap-2 text-[13px] text-muted"><Info size={15} aria-hidden="true" /> Your first question aims at about a 70% chance of success: real thinking, no wall.</span> : <Button variant="ghost" onClick={() => go(1)}><ArrowLeft size={16} aria-hidden="true" /> Back</Button>}
        {step === 1
          ? <Button size="lg" onClick={() => go(2)}>Next: topics <ArrowRight size={18} aria-hidden="true" /></Button>
          : <Button size="lg" disabled={picked.size === 0} loading={onboarding.isPending} onClick={() => finish(levelsFor())}>Get my first question <ArrowRight size={18} aria-hidden="true" /></Button>}
      </div>
    </div>
    </FocusLayout>
  );
}
