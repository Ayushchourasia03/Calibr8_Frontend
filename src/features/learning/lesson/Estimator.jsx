import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DAY, PEAK, estimate, shortBytes, shortNumber } from '@/lib/estimate';

const clean = (s) => s.replace(/[^\d.]/g, '');
const show = (s) => (s === '' || s.includes('.') ? s : Number(s).toLocaleString('en'));

function Field({ label, value, onChange }) {
  return (
    <label className="grid gap-1.5 text-[13px] font-semibold">
      <span className="leading-snug first-letter:uppercase">{label}</span>
      <input type="text" inputMode="decimal" value={show(value)} onChange={(e) => onChange(clean(e.target.value).slice(0, 13))} className="h-10 w-full rounded-md border border-line-strong bg-card-solid px-3 text-[14.5px] font-medium tabular-nums focus:border-accent focus:outline-none" />
    </label>
  );
}

function Result({ name, value, how }) {
  return (
    <div className="grid gap-0.5 border-t border-line py-2.5 first:border-t-0 first:pt-0 last:pb-0">
      <dt className="flex items-baseline justify-between gap-3"><span className="text-[13.5px] text-muted">{name}</span><b className="text-right text-[16px] whitespace-nowrap tabular-nums">{value}</b></dt>
      <dd className="m-0 text-[12.5px] text-subtle tabular-nums">{how}</dd>
    </div>
  );
}

/** Traffic and storage from five numbers, with the sum behind every result, so it can be done on paper next time. */
export function Estimator({ start }) {
  const first = { people: String(start.people.value), write: String(start.write.value), read: String(start.read.value), bytes: String(start.bytes.value), years: String(start.years.value) };
  const [f, setF] = useState(first);
  const set = (k) => (v) => setF((was) => ({ ...was, [k]: v }));
  const n = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v) || 0]));
  const r = estimate(n);
  const changed = Object.keys(first).some((k) => first[k] !== f[k]);
  const written = start.write.label || 'records written';
  const seen = start.read.label || 'records read';
  return (
    <section aria-label="Traffic calculator" className="my-5 rounded-lg border border-line-strong bg-fill p-4 sm:p-5">
      <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
        <h3 className="m-0 text-[16px]">Do the sums</h3>
        {changed && <button type="button" onClick={() => setF(first)} className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill border border-line-strong bg-card-solid px-3 text-[12.5px] font-semibold hover:border-accent"><RotateCcw size={13} aria-hidden="true" />Back to the lesson’s numbers</button>}
      </div>
      <div className="grid gap-6 @min-[600px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="grid content-start gap-3.5">
          <Field label="People using it every day" value={f.people} onChange={set('people')} />
          <div className="grid grid-cols-2 items-end gap-3.5">
            <Field label={`${written}, per person a day`} value={f.write} onChange={set('write')} />
            <Field label={`${seen}, per person a day`} value={f.read} onChange={set('read')} />
            <Field label="Size of one, in bytes" value={f.bytes} onChange={set('bytes')} />
            <Field label="Years to keep them" value={f.years} onChange={set('years')} />
          </div>
        </div>
        <dl aria-live="polite" className="m-0 rounded-md bg-card-solid p-4">
          <Result name="Writes each second, busy hour" value={shortNumber(r.peakWrites)} how={`${shortNumber(n.people)} × ${n.write} ÷ ${DAY.toLocaleString('en')} = ${shortNumber(r.writes)}, then × ${PEAK}`} />
          <Result name="Reads each second, busy hour" value={shortNumber(r.peakReads)} how={`${shortNumber(n.people)} × ${n.read} ÷ ${DAY.toLocaleString('en')} = ${shortNumber(r.reads)}, then × ${PEAK}`} />
          <Result name="New data each day" value={shortBytes(r.daily)} how={`${shortNumber(n.people * n.write)} a day × ${shortBytes(n.bytes)}`} />
          <Result name={`Data after ${n.years} ${n.years === 1 ? 'year' : 'years'}`} value={shortBytes(r.total)} how={`${shortBytes(r.daily)} × 365 × ${n.years}, before copies`} />
          <Result name="Sent out each second, busy hour" value={shortBytes(r.out)} how={`${shortNumber(r.peakReads)} reads × ${shortBytes(n.bytes)}`} />
        </dl>
      </div>
    </section>
  );
}
