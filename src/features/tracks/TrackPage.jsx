import { Link, useParams } from 'react-router';
import { Clock, Puzzle } from 'lucide-react';
import { useTrack } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { readiness } from '@/lib/scoring';
import { Button, Card, CardHead, Icon, IconBox, LabeledProgress, List, PageHeader, PreviewNote, Query, Ring, Stat, Status } from '@/components/ui';

const practiceFor = (section) => (/sql/i.test(section) ? '/problems?topic=SQL' : /cod/i.test(section) ? '/problems' : '/practice');

export function TrackPage() {
  const { trackId } = useParams();
  const q = useTrack(trackId);
  return (
    <Query q={q}>
      {(t) => {
        const r = readiness(t.components);
        return (
          <>
            <PageHeader crumbs={[['Tracks', '/tracks'], [t.name]]} title={t.name} lead={t.blurb}
              actions={<><Button variant="ghost" to="/practice"><Puzzle size={16} aria-hidden="true" /> Practise sections</Button><Button to={`/tracks/${t.id}/assessment`}><Clock size={16} aria-hidden="true" /> Start simulated assessment</Button></>} />
            {!USE_MOCKS && <PreviewNote>The test format is real. The readiness score, targets and attempts below show how your own will look once tracks start recording them.</PreviewNote>}
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="flex flex-col gap-4">
                <Card variant="feature">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4"><Ring value={r} size={132} stroke={12}>{Math.round(r * 100)}%<small className="block text-[10px] text-muted">ready</small></Ring><div><h2 className="m-0 text-xl">{!USE_MOCKS ? 'Example readiness' : r >= 0.7 ? 'You are ready' : 'Getting there'}</h2><p className="m-0 text-[13px] text-muted">Aim for 70% before the real test, then keep raising it.</p></div></div>
                    <div className="grid grid-cols-2 gap-3"><Stat size="sm" label="Time limit" value={t.time} /><Stat size="sm" label="Best attempt" value={`${Math.round(t.attempts[0][1] * 100)}%`} /></div>
                  </div>
                </Card>
                <Card><CardHead title="Test format" />
                  <List>{t.sections.map(([n, qn, tm, ic]) => <div key={n} className="flex w-full items-center gap-3"><IconBox><Icon name={ic} size={16} /></IconBox><div><b>{n}</b><div className="text-[13px] text-muted">{qn} · {tm}</div></div><Link to={practiceFor(n)} className="ml-auto text-[13px] font-semibold no-underline">Practise</Link></div>)}</List>
                </Card>
                <Card><CardHead title="Readiness breakdown" sub="How close you are to the target in each part. Heavier parts move your readiness more." />
                  {t.components.map((c) => <LabeledProgress key={c.name} label={<>{c.name} <span className="text-subtle">· {Math.round(c.weight * 100)}% of the total</span></>} valueText={`${Math.round(Math.min(1, c.value / c.target) * 100)}%`} value={Math.min(1, c.value / c.target)} />)}
                </Card>
              </div>
              <aside className="flex flex-col gap-4 lg:sticky lg:top-[94px]">
                <Card><CardHead as="h3" title="Topics and targets" />
                  <List>{t.topics.map(([n, h, r2, tg]) => <div key={n} className="flex w-full items-center gap-3"><span className="grow">{n}</span><Status health={h} /><span className="text-[13px] text-muted tabular-nums">{r2} / {tg}</span></div>)}</List>
                </Card>
                <Card><CardHead as="h3" title="Past attempts" />
                  <List>{t.attempts.map(([n, s]) => <div key={n} className="flex w-full"><span className="grow">{n}</span><b>{Math.round(s * 100)}%</b></div>)}</List>
                </Card>
              </aside>
            </div>
          </>
        );
      }}
    </Query>
  );
}
