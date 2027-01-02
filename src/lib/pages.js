/**
 * What a pager shows: page numbers, with null where numbers are skipped.
 * Long lists always fill seven places, so Previous and Next never move under the pointer.
 */
export function pageSlots(page, pages) {
  const run = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (pages <= 7) return run(1, pages);
  if (page <= 4) return [...run(1, 5), null, pages];
  if (page >= pages - 3) return [1, null, ...run(pages - 4, pages)];
  return [1, null, ...run(page - 1, page + 1), null, pages];
}

/** The page number in a link: a whole number from 1 up, whatever was typed. */
export const pageFrom = (text) => (/^[1-9]\d{0,4}$/.test(text ?? '') ? Number(text) : 1);
