const plain = (s) => s.replace(/[*`]/g, '').trim();

/** A stable link target for a heading: "2. Mental Model" is #2-mental-model. */
export const headingId = (text) => plain(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The main sections (##) of a lesson, without their numbers and ignoring code blocks. */
export const outline = (text = '') => [...text.replace(/^```[\s\S]*?^```/gm, '').matchAll(/^##\s+(.+)$/gm)]
  .map(([, h]) => ({ id: headingId(h), label: plain(h).replace(/^\d+[.)]\s*/, '') }));

/** Lessons open with their own title, which the page already shows above them. */
export const withoutTitle = (text = '') => text.replace(/^\s*#\s.*(\r?\n)+/, '');
