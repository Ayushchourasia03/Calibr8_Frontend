import { FACTS } from './companyFacts';
import { MORE } from './moreCompanies';

/** Companies are ranked by mostly reported fresher pay, partly headcount, then drawn in clear size steps. */
const PAY_SHARE = 0.65;

/** Middle of the reported yearly pay across a company's hiring tracks, in LPA. Monthly stipends are skipped. */
function typicalPay(facts) {
  const values = (facts?.pay ?? [])
    .filter(([, ctc]) => ctc.includes('LPA'))
    .map(([, ctc]) => {
      const [low, high = low] = ctc.match(/\d+(\.\d+)?/g).map(Number);
      return (low + high) / 2;
    });
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

const headcount = (facts) => Number(facts?.people?.match(/[\d,]+/)?.[0].replaceAll(',', '')) || null;

/** Position between the smallest and largest value on a log scale, so one giant doesn't flatten the rest. */
function scaleOf(values) {
  const logs = values.filter(Boolean).map(Math.log);
  const min = Math.min(...logs);
  const span = Math.max(...logs) - min || 1;
  return (v) => (v ? (Math.log(v) - min) / span : 0.5);
}

const all = Object.values(FACTS);
const payScale = scaleOf(all.map(typicalPay));
const sizeScale = scaleOf(all.map(headcount));

const weight = (slug) => PAY_SHARE * payScale(typicalPay(FACTS[slug])) + (1 - PAY_SHARE) * sizeScale(headcount(FACTS[slug]));

/** [how many companies, diameter in px], biggest first. Ranked across all companies, so filtering keeps sizes. */
const STEPS = [[4, 190], [7, 146], [10, 116], [11, 94], [Infinity, 80]];

const diameters = new Map();
const ranked = Object.keys(FACTS).sort((a, b) => weight(b) - weight(a));
let from = 0;
for (const [count, diameter] of STEPS) {
  for (const slug of ranked.slice(from, from + count)) diameters.set(slug, diameter);
  from += count;
}

// companies without reported figures carry a hand-picked step
for (const [slug, , , , step] of MORE) diameters.set(slug, STEPS[step - 1][1]);

export const bubbleDiameter = (slug) => diameters.get(slug) ?? 94;
