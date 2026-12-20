import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { createApp } from '../server/app.js';

let server, base;
before(async () => {
  server = createApp(openDb(':memory:')).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

function client() {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: { cookie, 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    cookie = res.headers.get('set-cookie')?.split(';')[0] ?? cookie;
    return { status: res.status, body: await res.json() };
  };
}

const signUp = async (email) => {
  const api = client();
  const res = await api('POST', '/auth/register', { name: 'Test', email, password: 'password123' });
  assert.equal(res.status, 201);
  return api;
};

test('requires sign in and rejects non-JSON writes', async () => {
  assert.equal((await client()('GET', '/data')).status, 401);
  const res = await fetch(`${base}/auth/logout`, { method: 'POST' });
  assert.equal(res.status, 415);
});

test('login, wrong password, duplicate email, logout', async () => {
  const api = await signUp('a@example.com');
  const other = client();
  assert.equal((await other('POST', '/auth/register', { name: 'x', email: 'A@example.com', password: 'password123' })).status, 409);
  assert.equal((await other('POST', '/auth/login', { email: 'a@example.com', password: 'nope' })).status, 401);
  assert.equal((await other('POST', '/auth/login', { email: 'a@example.com', password: 'password123' })).status, 200);
  await api('POST', '/auth/logout', {});
  assert.equal((await api('GET', '/data')).status, 401);
});

test('task create, partial update, delete and validation', async () => {
  const api = await signUp('b@example.com');
  const made = await api('POST', '/tasks', { title: 'Pay rent', tags: ['home'], due_date: '2026-12-21', priority: 'high' });
  assert.equal(made.status, 201);
  const done = await api('PATCH', `/tasks/${made.body.id}`, { completed_on: '2026-12-21' });
  assert.equal(done.body.title, 'Pay rent');
  assert.deepEqual(done.body.tags, ['home']);
  assert.equal((await api('POST', '/tasks', { title: '  ' })).status, 400);
  assert.equal((await api('POST', '/tasks', { title: 'x', due_date: '2026-02-30' })).status, 400);
  assert.equal((await api('POST', '/events', { title: 'x', date: '2026-12-21', start_time: '10:00', end_time: '09:00' })).status, 400);
  assert.equal((await api('DELETE', `/tasks/${made.body.id}`, {})).status, 200);
  assert.equal((await api('GET', '/data')).body.tasks.length, 0);
});

test('users cannot see or touch each other\'s records', async () => {
  const one = await signUp('c@example.com');
  const two = await signUp('d@example.com');
  const goal = (await one('POST', '/goals', { title: 'Run 10k' })).body;
  const habit = (await one('POST', '/habits', { name: 'Read', days: [1], start_date: '2026-12-01' })).body;
  assert.equal((await two('PATCH', `/goals/${goal.id}`, { title: 'mine' })).status, 404);
  assert.equal((await two('DELETE', `/goals/${goal.id}`, {})).status, 404);
  assert.equal((await two('POST', '/milestones', { goal_id: goal.id, title: 'x' })).status, 404);
  assert.equal((await two('PUT', '/habit_logs', { habit_id: habit.id, date: '2026-12-20', done: true })).status, 404);
  assert.equal((await two('GET', '/data')).body.goals.length, 0);
});

test('keyed records are replaced, habit logs toggle and cascade', async () => {
  const api = await signUp('e@example.com');
  await api('PUT', '/journal', { date: '2026-12-20', mood: 'good' });
  await api('PUT', '/journal', { date: '2026-12-20', mood: 'great', gratitude: 'tea' });
  await api('PUT', '/plans', { kind: 'month', period: '2026-12', priorities: [{ text: 'Rest', done: false }] });
  const habit = (await api('POST', '/habits', { name: 'Walk', days: [0, 1], start_date: '2026-12-01' })).body;
  const log = { habit_id: habit.id, date: '2026-12-20', done: true };
  await api('PUT', '/habit_logs', log);
  await api('PUT', '/habit_logs', log);
  let data = (await api('GET', '/data')).body;
  assert.equal(data.journal.length, 1);
  assert.equal(data.journal[0].mood, 'great');
  assert.equal(data.plans[0].priorities[0].text, 'Rest');
  assert.equal(data.habit_logs.length, 1);
  await api('DELETE', `/habits/${habit.id}`, {});
  data = (await api('GET', '/data')).body;
  assert.equal(data.habit_logs.length, 0);
});

test('settings and account deletion', async () => {
  const api = await signUp('f@example.com');
  assert.equal((await api('PATCH', '/settings', { currency: 'USD' })).body.currency, 'USD');
  assert.equal((await api('PATCH', '/settings', { currency: 'rupees' })).status, 400);
  assert.equal((await api('POST', '/settings/delete-account', { password: 'bad' })).status, 400);
  assert.equal((await api('POST', '/settings/delete-account', { password: 'password123' })).status, 200);
  assert.equal((await api('GET', '/data')).status, 401);
});
