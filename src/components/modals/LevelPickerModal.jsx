import { Sparkles } from 'lucide-react';
import { useSetLevel, useTopics } from '@/api/hooks';
import { LEVELS, LEVEL_LABEL } from '@/config';
import { cn } from '@/lib/utils';
import { Button, Icon, IconBox, Modal, Segmented, Skeleton, Status, useToast } from '@/components/ui';

export function StartFromScratchCard({ onUse, busy, note = 'New to coding? We set Arrays and Strings to Easy and start gently.' }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-dashed border-accent bg-grad-soft p-5">
      <IconBox grad size="lg"><Sparkles size={22} aria-hidden="true" /></IconBox>
      <div className="min-w-[200px] grow">
        <h3 className="m-0 text-[17px]">Start from scratch</h3>
        <p className="m-0 text-[13px] text-muted">{note}</p>
      </div>
      <Button size="sm" loading={busy} onClick={onUse}>Use this</Button>
    </div>
  );
}

/** Per-topic Easy / Medium / Hard. Saved on every click (optimistic). */
export function LevelPickerModal({ open, onClose }) {
  const topics = useTopics();
  const setLevel = useSetLevel();
  const toast = useToast();
  const scratch = async () => {
    // one at a time: each save rewrites the full level list on the server
    try {
      for (const t of (topics.data ?? []).filter((x) => /(^|-)(arrays?|strings?)$/.test(x.slug))) await setLevel.mutateAsync({ slug: t.slug, level: 'easy' });
      toast('Arrays and Strings set to Easy');
    } catch {
      /* the footer says it was not saved */
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Your levels"
      footer={<><span role="status" className={cn('mr-auto self-center text-[13px]', setLevel.isError ? 'text-danger' : 'text-muted')}>{setLevel.isPending ? 'Saving…' : setLevel.isError ? 'Not saved. Please pick the level again.' : setLevel.isSuccess ? 'Saved' : 'Changes save as you click'}</span><Button onClick={onClose}>Done</Button></>}
    >
      <p className="text-muted">Pick a level for each topic. It shapes your next daily question.</p>
      <div className="my-4"><StartFromScratchCard onUse={scratch} busy={setLevel.isPending} note="Sets Arrays and Strings to Easy. Your other levels stay as they are." /></div>
      <div className="grid gap-2">
        {topics.isPending && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14 rounded-md" />)}
        {topics.data?.map((t) => (
          <div key={t.slug} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-line bg-card-2 px-3.5 py-3 max-sm:grid-cols-1">
            <span className="flex min-w-0 items-center gap-2.5 font-semibold">
              <IconBox size="sm"><Icon name={t.icon} size={15} /></IconBox>
              <span>{t.name}<br /><Status health={t.health} className="text-xs" /></span>
            </span>
            <Segmented
              label={`${t.name} level`}
              tone="level"
              value={t.level}
              onChange={(level) => setLevel.mutate({ slug: t.slug, level })}
              options={LEVELS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))}
            />
          </div>
        ))}
      </div>
    </Modal>
  );
}
