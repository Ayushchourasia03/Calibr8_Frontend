import { CODING_TOPICS } from '@/config';

/** "Linked Lists" and "linked list" are the same topic. */
const norm = (s) => String(s ?? '').trim().toLowerCase().replace(/s$/, '');

/** Does a problem row belong to a roadmap topic? By its main topic, or by one of its tags. */
export function matchesTopic(topic, row) {
  if (topic.easyOnly && row.difficulty !== 'easy') return false;
  if (topic.topics?.some((t) => norm(t) === norm(row.topic))) return true;
  return !!topic.tags?.some((t) => (row.tags ?? []).some((x) => norm(x) === norm(t)) || norm(t) === norm(row.topic));
}

/** The roadmap topic that covers a topic name of the problem set: "Stack" is part of stack-and-queue. */
export const roadmapTopicFor = (name) => CODING_TOPICS.find((t) => t.topics?.some((x) => norm(x) === norm(name)))?.slug;

/** Every problem for a topic slug: a roadmap topic, or any other topic the problem bank uses. */
export function problemsInTopic(slug, rows = []) {
  const topic = CODING_TOPICS.find((t) => t.slug === slug);
  return topic ? rows.filter((r) => matchesTopic(topic, r)) : rows.filter((r) => r.topicSlug === slug);
}
