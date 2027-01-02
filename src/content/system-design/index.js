/** The system design course. Its map is small and always here; each lesson is loaded when it is opened. */
const FILES = import.meta.glob('./*.md', { query: '?raw', import: 'default' });

export const loadDesignLesson = (slug) => FILES[`./${slug}.md`]();
export * from './course';
