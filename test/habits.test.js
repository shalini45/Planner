import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentStreak, longestStreak, completionRate, isScheduled } from '../client/src/lib/habits.ts';
import { addDays, addMonths, monthGrid, weekStart } from '../client/src/lib/dates.ts';

const daily = { days: [0, 1, 2, 3, 4, 5, 6], start_date: '2026-12-01' };
const set = (...d) => new Set(d);

test('an unticked today does not break the streak, a missed day does', () => {
  assert.equal(currentStreak(daily, set('2026-12-18', '2026-12-19'), '2026-12-20'), 2);
  assert.equal(currentStreak(daily, set('2026-12-18'), '2026-12-20'), 0);
  assert.equal(currentStreak(daily, set(), '2026-12-20'), 0);
});

test('unscheduled days are skipped', () => {
  // 2026-12-14 is a Monday; habit runs Mon, Wed, Fri.
  const mwf = { days: [1, 3, 5], start_date: '2026-12-01' };
  assert.equal(currentStreak(mwf, set('2026-12-14', '2026-12-16', '2026-12-18'), '2026-12-20'), 3);
  assert.equal(isScheduled(mwf, '2026-12-19'), false);
});

test('longest streak, back-filled ticks and completion rate', () => {
  const done = set('2026-11-29', '2026-11-30', '2026-12-01', '2026-12-05');
  assert.equal(longestStreak(daily, done, '2026-12-20'), 3);
  assert.equal(completionRate(daily, done, '2026-12-01', '2026-12-10'), 20);
  assert.equal(completionRate(daily, set(), '2026-11-01', '2026-11-30'), 0);
});

test('date helpers cross month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(weekStart('2026-12-20'), '2026-12-14');
  assert.equal(monthGrid('2027-02').length, 35);
  assert.equal(monthGrid('2026-08').length, 42);
});
