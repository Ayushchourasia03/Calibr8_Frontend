import { describe, expect, it } from 'vitest';
import { addDays, buildSchedule, customSubject, daysBetween, hoursToFinishBy, shareHours, subjectsFor, weekday, DEFAULT_PLAN } from '@/features/prep/planner';

const own = (id, hours) => { const s = customSubject({ id, name: id, hours }); return { ...s, items: s.items() }; };
const MON = '2027-01-04';

describe('study planner', () => {
  it('handles dates across months and weekdays', () => {
    expect(weekday(MON)).toBe(0);
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
    expect(daysBetween('2027-01-31', '2027-03-01')).toBe(29);
  });

  it('uses each subject’s own weekday hours and skips days off', () => {
    const a = own('a', 4);
    const r = buildSchedule([a], { a: [1, 0, 1, 0, 1, 0, 0] }, MON);
    expect(r.days.filter((d) => d.tasks.length).map((d) => d.date)).toEqual([MON, '2027-01-06', '2027-01-08', '2027-01-11']);
    expect(r.finish).toBe('2027-01-11');
  });

  it('carries a long item over to the next session without losing time', () => {
    const a = own('a', 1);
    const r = buildSchedule([a], { a: Array(7).fill(0.5) }, MON);
    expect(r.days).toHaveLength(2);
    expect(r.days[0].tasks[0]).toMatchObject({ minutes: 30, ends: false });
    expect(r.days[1].tasks[0]).toMatchObject({ minutes: 30, resumed: true, ends: true });
  });

  it('leaves out finished items and reports subjects with no hours', () => {
    const a = own('a', 3);
    const b = own('b', 2);
    const r = buildSchedule([a, b], { a: Array(7).fill(1) }, MON, new Set([a.items[0].key]));
    expect(r.bySubject.a.left).toBe(2);
    expect(r.stuck).toEqual(['b']);
    expect(r.finish).toBeNull();
  });

  it('shares exactly the hours given, so subjects finish together', () => {
    const subs = subjectsFor(DEFAULT_PLAN);
    const perDay = [2, 2, 2, 2, 2, 4, 4];
    const hours = shareHours(subs, perDay);
    perDay.forEach((h, d) => expect(subs.reduce((n, s) => n + hours[s.id][d], 0)).toBe(h));
    const r = buildSchedule(subs, hours, MON);
    const ends = Object.values(r.bySubject).map((x) => x.last).sort();
    expect(daysBetween(ends[0], ends.at(-1))).toBeLessThanOrEqual(10);
    expect(r.days.reduce((n, d) => n + d.minutes, 0)).toBe(r.minutes);
  });

  it('finds hours that really meet a goal date, or says it cannot', () => {
    const subs = subjectsFor(DEFAULT_PLAN);
    const goal = addDays(MON, 59);
    const h = hoursToFinishBy(subs, MON, goal);
    expect(buildSchedule(subs, shareHours(subs, Array(7).fill(h)), MON).finish <= goal).toBe(true);
    expect(hoursToFinishBy(subs, MON, addDays(MON, 2))).toBeNull();
  });
});
