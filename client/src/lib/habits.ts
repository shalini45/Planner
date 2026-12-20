// Pure streak and completion maths. `done` is the set of dates a habit was ticked.
import { addDays, weekday } from './dates.ts';

export interface Schedule { days: number[]; start_date: string }

export const isScheduled = (h: Schedule, date: string) => date >= h.start_date && h.days.includes(weekday(date));

// Ticks made before the start date (back-filling) still count.
const firstDate = (h: Schedule, done: Set<string>) =>
  [...done].reduce((min, d) => (d < min ? d : min), h.start_date);

export function currentStreak(h: Schedule, done: Set<string>, today: string) {
  const first = firstDate(h, done);
  let streak = 0;
  for (let d = today; d >= first; d = addDays(d, -1)) {
    if (done.has(d)) streak++;
    // An unticked today is still open, so it does not break the streak.
    else if (h.days.includes(weekday(d)) && d !== today) break;
  }
  return streak;
}

export function longestStreak(h: Schedule, done: Set<string>, today: string) {
  let best = 0;
  let run = 0;
  for (let d = firstDate(h, done); d <= today; d = addDays(d, 1)) {
    if (done.has(d)) best = Math.max(best, ++run);
    else if (h.days.includes(weekday(d)) && d !== today) run = 0;
  }
  return best;
}

/** Percentage of scheduled days completed between two dates (inclusive). */
export function completionRate(h: Schedule, done: Set<string>, from: string, to: string) {
  let due = 0;
  let hit = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue;
    due++;
    if (done.has(d)) hit++;
  }
  return due ? Math.round((hit / due) * 100) : 0;
}
