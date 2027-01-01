import { useState } from 'react';
import { useParams } from 'react-router';
import { Database, Eye, Info, Lightbulb } from 'lucide-react';
import { useSqlProblem } from '@/api/hooks';
import { LEVEL_LABEL } from '@/config';
import { fmt } from '@/lib/utils';
import { Banner, Button, Card, PageHeader, PreviewNote, Query, Table, Tag } from '@/components/ui';
import { CodeEditor } from './CodeEditor';

export function SqlPage() {
  const { problemId } = useParams();
  const q = useSqlProblem(problemId);
  const [sql, setSql] = useState(null);
  const [ran, setRan] = useState(false);
  return (
    <Query q={q}>
      {(p) => (
        <>
          <PageHeader crumbs={[['Problems', '/problems'], [p.title]]} title={p.title} />
          <PreviewNote title="The SQL judge is coming soon">Write your query here and compare it with the expected result. Running and scoring your own SQL arrives with the judge.</PreviewNote>
          <div className="mb-6 flex flex-wrap gap-1.5">
            <Tag tone={p.difficulty}>{LEVEL_LABEL[p.difficulty]}</Tag><Tag tone="accent"><Database size={13} aria-hidden="true" /> SQL · {p.dialect}</Tag>
            <Tag>{p.basePoints} points</Tag><Tag tone="accent"><Lightbulb size={13} aria-hidden="true" /> Relaxed · 1.0×</Tag>
          </div>
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(340px,0.9fr)_minmax(0,1.1fr)]">
            <Card>
              <p>{p.statement}</p>
              <h3 className="mt-5 text-lg">Schema</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {p.schema.map((t) => (
                  <div key={t.table} className="overflow-hidden rounded-md border border-line bg-card-2">
                    <h4 className="m-0 bg-fill-2 px-3 py-2 font-mono text-[13px]">{t.table}</h4>
                    <ul className="m-0 list-none px-3 py-2 font-mono text-[12.5px] leading-[1.8] text-muted">
                      {t.columns.map(([c, ty]) => <li key={c} className="m-0 flex justify-between gap-2"><span>{c}</span><span className={ty === 'PK' ? 'text-warn' : undefined}>{ty}</span></li>)}
                    </ul>
                  </div>
                ))}
              </div>
              <h3 className="mt-5 text-lg">Expected columns</h3>
              <p>{p.expectedColumns.map((c, i) => <span key={c}>{i > 0 && ', '}<code>{c}</code></span>)}</p>
            </Card>
            <section className="flex flex-col overflow-hidden rounded-lg border border-line-strong bg-code shadow-glow" aria-label="SQL editor">
              <div className="flex flex-wrap items-center gap-2 border-b border-line bg-fill p-2.5"><Tag><Database size={13} aria-hidden="true" /> SQL</Tag><Tag>Practice editor</Tag></div>
              <CodeEditor value={sql ?? p.starter} onChange={setSql} language="sql" height={300} label="SQL editor" />
              {!ran && <p className="m-0 border-t border-line px-4 py-3 text-[13px] text-muted">The expected result opens here, so you can compare it with what your query should return.</p>}
              {ran && (
                <div className="border-t border-line p-4">
                  <Banner icon={Info} className="mb-3"><b>Expected result</b> on the sample database ({p.result.rows.length} rows). Your query was not run.</Banner>
                  <Table compact head={p.result.columns.map((c, i) => (i ? [c, 'right'] : c))}>
                    {p.result.rows.map((r) => <tr key={r[0]}>{r.map((v, i) => <td key={i} className={i ? 'text-right tabular-nums' : ''}>{typeof v === 'number' ? fmt(v) : v}</td>)}</tr>)}
                  </Table>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 border-t border-line bg-fill p-2.5">
                <span className="grow" />
                <Button onClick={() => setRan((v) => !v)} aria-expanded={ran}><Eye size={15} aria-hidden="true" /> {ran ? 'Hide the expected result' : 'Show the expected result'}</Button>
              </div>
            </section>
          </div>
        </>
      )}
    </Query>
  );
}
