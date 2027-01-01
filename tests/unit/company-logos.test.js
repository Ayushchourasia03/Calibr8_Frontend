import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPANIES } from '@/features/tracks/companies';
import { COLOR_ICONS } from '@/features/tracks/colorIcons';
import { PLANS } from '@/features/prep/catalog';

const file = (name) => fs.existsSync(`public/logos/color/${name}`);

describe('company logos', () => {
  it('every company, and every company study plan, has its own logo file', () => {
    const slugs = [...COMPANIES.map((c) => c.slug), ...PLANS.filter((p) => p.company).map((p) => p.company.slug)];
    expect(slugs.filter((s) => !COLOR_ICONS[s] || !file(`${s}.${COLOR_ICONS[s][0]}`))).toEqual([]);
  });

  it('every separate symbol exists', () => {
    expect(Object.entries(COLOR_ICONS).filter(([s, [, , mark]]) => mark && !file(`${s}-mark.${mark}`))).toEqual([]);
  });
});
