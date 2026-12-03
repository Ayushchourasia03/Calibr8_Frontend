import { useState } from 'react';
import { Clock, Info, Lock, Unlock } from 'lucide-react';
import { useTrack, useTracks } from '@/api/hooks';
import { TRACKS } from '@/config';
import { isTrackOpen, readiness } from '@/lib/scoring';
import { cn } from '@/lib/utils';
import { Banner, Button, Card, IconButton, LabeledProgress, Modal, PageHeader, Query, Tag } from '@/components/ui';

export function TrackDetailsModal({ track, onClose }) {
  const detail = useTrack(track?.id);
  if (!track) return null;
  const open = isTrackOpen(track.readiness);
  return (
    <Modal open onClose={onClose} size="lg" title={track.name}
      footer={<><Button variant="ghost" onClick={onClose}>Close</Button><Button to={open ? `/tracks/${track.id}` : '/today'} onClick={onClose}>{open ? 'Open track' : 'Improve readiness'}</Button></>}>
      <p className="text-muted">{track.blurb}</p>
      <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-sm">
        <dt className="text-muted">Test format</dt><dd className="m-0 font-semibold">{track.format}</dd>
        <dt className="text-muted">Time limit</dt><dd className="m-0 font-semibold">{track.time}</dd>
        <dt className="text-muted">Ends with</dt><dd className="m-0 font-semibold">A simulated assessment with mixed sections</dd>
        <dt className="text-muted">Your readiness</dt><dd className="m-0 font-semibold">{Math.round(track.readiness * 100)}% {open ? '(open)' : `(opens at ${TRACKS.openAt * 100}%)`}</dd>
      </dl>
      {detail.data && (
        <>
          <h3 className="mt-6 text-base">Readiness breakdown</h3>
          {detail.data.components.map((c) => <LabeledProgress key={c.name} label={c.name} valueText={`${Math.round(Math.min(1, c.value / c.target) * 100)}%`} value={Math.min(1, c.value / c.target)} />)}
          <p className="text-xs text-muted">readiness = Σ weight × min(1, value ÷ target) = {Math.round(readiness(detail.data.components) * 100)}%</p>
        </>
      )}
    </Modal>
  );
}

export function TracksPage() {
  const q = useTracks();
  const [details, setDetails] = useState(null);
  return (
    <>
      <PageHeader title="Company tracks" lead={`A ladder from service-company style tests to top-tier style interviews. The next track opens when your readiness passes ${TRACKS.openAt * 100}%.`} />
      <Banner className="mb-6"><span className="text-[13px]">Tracks are labelled “style of” and are built from public patterns and formats. Calibr8 does not hold real company questions and is not affiliated with any company.</span></Banner>
      <Query q={q}>
        {(tracks) => (
          <ol className="m-0 grid list-none gap-4 p-0">
            {tracks.map((t) => {
              const open = isTrackOpen(t.readiness);
              return (
                <Card as="li" key={t.id} className={cn('grid items-center gap-5 md:grid-cols-[64px_minmax(0,1fr)_220px_170px]', !open && 'opacity-90')}>
                  <span className={cn('grid size-16 place-items-center rounded-[20px] font-display text-[22px] font-extrabold', open ? 'bg-grad text-white shadow-btn' : 'bg-fill-2 text-muted')}>{t.n}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><h3 className="m-0 text-[17px]">{t.name}</h3>{open ? <Tag tone="ok"><Unlock size={12} aria-hidden="true" /> Open</Tag> : <Tag><Lock size={12} aria-hidden="true" /> Opens at {TRACKS.openAt * 100}%</Tag>}</div>
                    <p className="mt-1 mb-0 text-[13px] text-muted">{t.blurb}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted"><Clock size={13} aria-hidden="true" />{t.time}<span>·</span>{t.format}</div>
                  </div>
                  <LabeledProgress label="Readiness" valueText={`${Math.round(t.readiness * 100)}%`} value={t.readiness} mark={TRACKS.openAt} tone={open ? 'good' : 'accent'} />
                  <div className="flex items-center gap-2 md:justify-end">
                    {open ? <Button to={`/tracks/${t.id}`}>Open track</Button> : <Button variant="ghost" onClick={() => setDetails(t)}>Details</Button>}
                    {open && <IconButton label={`${t.name} details`} onClick={() => setDetails(t)}><Info size={16} aria-hidden="true" /></IconButton>}
                  </div>
                </Card>
              );
            })}
          </ol>
        )}
      </Query>
      <TrackDetailsModal track={details} onClose={() => setDetails(null)} />
    </>
  );
}
