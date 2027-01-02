/** Topic lessons, one Markdown file per roadmap topic (format: src/lib/lesson.js). Loaded when opened. */
const FILES = import.meta.glob('./*.md', { query: '?raw', import: 'default' });

export const hasTopicLesson = (slug) => `./${slug}.md` in FILES;
export const loadTopicLesson = (slug) => FILES[`./${slug}.md`]();
export { TOPIC_VIDEOS } from './videos';
