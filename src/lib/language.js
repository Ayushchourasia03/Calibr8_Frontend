/**
 * The language a fresh editor opens in: your preferred one when the problem has starter code
 * for it, otherwise the first language that does.
 */
export function pickLanguage(languages, preferred, starterCode = {}) {
  const has = (l) => !!starterCode?.[l];
  if (languages.includes(preferred) && has(preferred)) return preferred;
  return languages.find(has) ?? (languages.includes(preferred) ? preferred : languages[0]);
}
