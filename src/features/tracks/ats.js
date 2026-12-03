/*
 * Resume vs job description check, run entirely in the browser (nothing is uploaded).
 * It approximates what applicant tracking systems look for: keyword overlap with the job
 * description, standard sections, quantified impact, action verbs and a sensible length.
 */

const STOP = new Set(['skills', 'skill', 'and', 'or', 'the', 'a', 'an', 'with', 'of', 'in', 'for', 'to', 'on', 'experience', 'knowledge', 'basics', 'basic', 'good', 'strong', 'ability', 'engineer', 'software engineer', 'software development engineer', 'analyst', 'trainee', 'technology analyst', 'software engineer trainee', 'role', 'requirements', 'responsibilities', 'preferred', 'required', 'etc', 'years']);

const ACTION_VERBS = ['built', 'designed', 'developed', 'implemented', 'led', 'created', 'optimised', 'optimized', 'improved', 'reduced', 'increased', 'launched', 'automated', 'deployed', 'migrated', 'architected', 'shipped', 'scaled', 'refactored', 'integrated', 'analysed', 'analyzed', 'won', 'mentored', 'owned'];

const SECTIONS = [
  ['Education', /\b(education|b\.?\s?tech|b\.?\s?e\.?|bachelor|university|college|cgpa|gpa)\b/i],
  ['Experience or internships', /\b(experience|intern(ship)?|work history|employment)\b/i],
  ['Projects', /\bprojects?\b/i],
  ['Skills', /\b(skills|technologies|tech stack|tools)\b/i],
  ['Contact details', /([\w.+-]+@[\w-]+\.[\w.]+)|(\+?\d[\d\s-]{8,}\d)/],
];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Pulls short skill-like phrases out of a job description. */
export function extractKeywords(jd) {
  const seen = new Set();
  const out = [];
  for (const raw of jd.split(/[,;:\n•·|()/]+|\.\s/)) {
    const k = raw.trim().replace(/\.$/, '').toLowerCase();
    if (!k || k.length < 2 || k.split(/\s+/).length > 3 || STOP.has(k) || /^\d+$/.test(k)) continue;
    if (!seen.has(k)) {
      seen.add(k);
      out.push(k);
    }
  }
  return out.slice(0, 40);
}

const has = (text, phrase) => new RegExp(`(^|[^a-z0-9+#])${escape(phrase)}([^a-z0-9+#]|$)`, 'i').test(text);

export function atsCheck(resume, jd) {
  const text = resume.toLowerCase();
  const keywords = extractKeywords(jd);
  const matched = keywords.filter((k) => has(text, k));
  const missing = keywords.filter((k) => !has(text, k));
  const coverage = keywords.length ? matched.length / keywords.length : 0;

  const sections = SECTIONS.map(([name, re]) => [name, re.test(resume)]);
  const sectionScore = sections.filter(([, ok]) => ok).length / sections.length;

  const lines = resume.split('\n').map((l) => l.trim()).filter((l) => l.length > 25);
  const quantified = lines.filter((l) => /\d/.test(l)).length;
  const impact = lines.length ? Math.min(1, quantified / Math.max(3, lines.length * 0.4)) : 0;

  const verbs = ACTION_VERBS.filter((v) => has(text, v));
  const verbScore = Math.min(1, verbs.length / 5);

  const words = resume.split(/\s+/).filter(Boolean).length;
  const lengthScore = words < 150 ? words / 150 : words <= 900 ? 1 : Math.max(0.4, 1 - (words - 900) / 1200);

  const score = Math.round(100 * (0.55 * coverage + 0.15 * sectionScore + 0.12 * impact + 0.08 * verbScore + 0.1 * lengthScore));

  const advice = [];
  if (missing.length) advice.push(`Add the job description keywords you genuinely have: ${missing.slice(0, 6).join(', ')}.`);
  sections.filter(([, ok]) => !ok).forEach(([name]) => advice.push(`Add a clear "${name}" section; ATS parsers look for standard headings.`));
  if (impact < 0.6) advice.push('Quantify more bullets: users, time saved, accuracy, rank or percentage.');
  if (verbs.length < 5) advice.push('Start bullets with action verbs such as built, optimised, led or shipped.');
  if (words < 250) advice.push('Your resume looks short. Describe projects and internships in two or three bullets each.');
  if (words > 900) advice.push('Your resume looks long for a fresher. Keep it to one page.');

  return { score, coverage, matched, missing, sections, quantified, lines: lines.length, verbs, words, advice };
}
