import { COMPANIES } from './companies';
import { COLOR_ICONS } from './colorIcons';

/** Companies that the interview data spells another way than the Companies page. */
const DATA_SLUG = { walmart: 'walmart-labs', epam: 'epam-systems', 'samsung-rnd': 'samsung', hcltech: 'hcl', ltimindtree: 'lti', bny: 'bny-mellon', citi: 'citigroup', 'tower-research': 'tower-research-capital' };
const bySlug = new Map(COMPANIES.map((c) => [DATA_SLUG[c.slug] ?? c.slug, c]));
const byName = new Map(COMPANIES.map((c) => [c.name.toLowerCase(), c]));

/**
 * A company from the interview data, ready to show: `logo` is the slug for CompanyTile (null when we
 * have no logo of its own), `track` its slug on the Companies page when it has one.
 */
export function askedCompany({ slug, name }) {
  const site = bySlug.get(slug) ?? byName.get(name?.toLowerCase());
  const logo = site?.slug ?? slug;
  return { slug, name: site?.name ?? name, logo: COLOR_ICONS[logo] ? logo : null, track: site?.slug ?? null };
}
