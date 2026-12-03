import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, Info, Settings } from 'lucide-react';
import { useOnboarding, useTopics } from '@/api/hooks';
import { LEVELS, LEVEL_LABEL, START_RATING } from '@/config';
import { Accordion, Banner, Button, Card, Chip, Icon, OptionCard, PickDot, Segmented, Tag } from '@/components/ui';
import { StartFromScratchCard } from '@/components/modals/LevelPickerModal';
import { LogoMark } from '@/components/layout/Logo';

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
  // start with the topics you already chose, or the first three
  useEffect(() => {
    if (selected || !topics.data) return;
    const chosen = topics.data.filter((t) => t.chosen);
    setSelected(new Set((chosen.length ? chosen : topics.data.slice(0, 3)).map((t) => t.slug)));
  }, [topics.data, selected]);
  const picked = selected ?? new Set();
  const basics = (topics.data ?? []).filter((t) => /(^|-)(arrays|strings)$/.test(t.slug)).map((t) => t.slug);
  const [bar, setBar] = useState('medium');
  const [perTopic, setPerTopic] = useState({});

  const toggle = (slug, on) => setSelected((s) => { const n = new Set(s ?? []); on ? n.add(slug) : n.delete(slug); return n; });
  const finish = async (levels) => {
    await onboarding.mutateAsync({ topics: [...picked], bar, levels });
    navigate('/today', { replace: true });
  };
  const levelsFor = () => Object.fromEntries([...picked].map((s) => [s, perTopic[s] ?? bar]));

  return (
    <div className="mx-auto w-[min(1040px,100%)] px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <LogoMark size={44} animate title="Calibr8" />
        <div className="flex gap-2" aria-label="Step 1 of 1"><i className="h-1.5 w-7 rounded-full bg-grad" /><i className="h-1.5 w-7 rounded-full bg-grad" /></div>
      </div>
      <h1 className="text-[clamp(30px,4vw,44px)] tracking-[-0.035em] text-grad">Pick a topic. Get better quietly.</h1>
      <p className="text-[17px] text-muted">Choose what you want to practise. Every topic is open, so you can add more later.</p>

      <Card as="fieldset" className="mt-6">
        <legend className="sr-only">Topics</legend>
        <div className="flex flex-wrap gap-2">
          {topics.data?.map((t) => (
            <Chip key={t.slug} checked={picked.has(t.slug)} onChange={(on) => toggle(t.slug, on)}>
              <Icon name={t.icon} size={15} /> {t.name}
            </Chip>
          ))}
          <Chip disabled><Icon name="Database" size={15} /> SQL and aptitude <Tag>Coming soon</Tag></Chip>
        </div>
        <p className="mt-4 mb-0 text-[13px] text-muted">Each topic has a short sample set. Finish it to unlock the full topic library and work towards the <b>Explorer</b> badge.</p>
      </Card>

      <h2 className="mt-8 text-xl">Choose your starting level</h2>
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

      <div className="mt-6"><StartFromScratchCard onUse={() => finish({ ...levelsFor(), ...Object.fromEntries(basics.map((b) => [b, 'easy'])) })} /></div>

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

      {selected && picked.size === 0 && <Banner tone="warn" className="mt-4">Pick at least one topic.</Banner>}
      {onboarding.isError && <Banner tone="danger" className="mt-4">{onboarding.error.message}</Banner>}
      {topics.isError && <Banner tone="danger" className="mt-4">{topics.error.message}</Banner>}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <span className="flex items-center gap-2 text-[13px] text-muted"><Info size={15} aria-hidden="true" /> Your first question aims at about a 60% chance of success: real thinking, no wall.</span>
        <Button size="lg" disabled={picked.size === 0} loading={onboarding.isPending} onClick={() => finish(levelsFor())}>Get my first question <ArrowRight size={18} aria-hidden="true" /></Button>
      </div>
    </div>
  );
}
