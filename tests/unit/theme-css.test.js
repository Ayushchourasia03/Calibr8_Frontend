import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { THEMES } from '@/theme/skins';

const css = readFileSync('src/styles/skins.css', 'utf8');

// The store's buy dialog shows a theme inside .skin-box, without putting it on the whole page.
it.each(THEMES.map((t) => t.id).filter((id) => css.includes(`html[data-skin='${id}']`) || css.includes(`[data-skin='${id}'] {`)))('the buy dialog can show %s', (id) => {
  const page = css.match(new RegExp(`^html(\\[data-theme='\\w+'\\])?\\[data-skin='${id}'\\](?= \\{|,)`, 'gm')) ?? [];
  for (const selector of page) expect(css).toContain(selector.replace('html', '.skin-box'));
});
