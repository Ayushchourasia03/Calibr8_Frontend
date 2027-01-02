/** The sums behind a capacity estimate (the ```calc block of a lesson). */
export const DAY = 86_400;
/** A busy moment is taken as three times the average. */
export const PEAK = 3;

const tidy = (n) => (n >= 100 ? Math.round(n) : n >= 10 ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100);
const scale = (n, step, units) => {
  let i = 0;
  while (n >= step && i < units.length - 1) { n /= step; i += 1; }
  return [tidy(n), units[i]];
};
/** 12,400,000 is "12.4 million". */
export function shortNumber(n) {
  const [v, unit] = scale(n, 1000, ['', 'thousand', 'million', 'billion', 'trillion']);
  return unit === 'thousand' ? Math.round(v * 1000).toLocaleString('en') : `${v.toLocaleString('en')}${unit && ` ${unit}`}`;
}
/** Bytes in the everyday units, with 1,000 as the step: close enough for an estimate. */
export function shortBytes(n) {
  const [v, unit] = scale(n, 1000, ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']);
  return `${v.toLocaleString('en')} ${unit}`;
}

export function estimate({ people, write, read, bytes, years }) {
  const writes = (people * write) / DAY;
  const reads = (people * read) / DAY;
  const daily = people * write * bytes;
  return { writes, reads, peakWrites: writes * PEAK, peakReads: reads * PEAK, daily, total: daily * 365 * years, out: reads * bytes * PEAK };
}
