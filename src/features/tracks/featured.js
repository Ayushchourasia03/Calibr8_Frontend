import { FACTS } from './companyFacts';
import { bubbleDiameter } from './bubbleSize';
import { COLOR_ICONS } from './colorIcons';
import { KINDS } from './companies';

/** How many of each type the "All" view shows: enough to feel rich, few enough to read at a glance. */
const PER_KIND = 14;

/** The well-known campus recruiters (those with reported pay) always show; each type is then topped up with its biggest others. */
export function featured(companies) {
  const known = (c) => Boolean(FACTS[c.slug]);
  const rank = (a, b) => Number(known(b)) - Number(known(a)) || Number(!COLOR_ICONS[a.slug]) - Number(!COLOR_ICONS[b.slug]) || bubbleDiameter(b.slug) - bubbleDiameter(a.slug) || a.name.localeCompare(b.name);
  return Object.keys(KINDS)
    .flatMap((kind) => {
      const ranked = companies.filter((c) => c.kind === kind).sort(rank);
      return ranked.slice(0, Math.max(PER_KIND, ranked.filter(known).length));
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
