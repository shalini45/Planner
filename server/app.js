import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { resources, keyed } from './resources.js';
import { hashPassword, verifyPassword, startSession, endSession, requireUser, rateLimit } from './auth.js';

const email = z.string().trim().toLowerCase().email('Enter a valid email').max(200);
const password = z.string().min(8, 'Password needs at least 8 characters').max(200);
const registerSchema = z.object({ name: z.string().trim().min(1, 'Enter your name').max(60), email, password });
const settingsSchema = z.object({
  name: z.string().trim().min(1).max(60),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Use a 3-letter code such as INR or USD'),
  monthly_budget: z.number().min(0).max(1e12),
  water_goal: z.number().int().min(1).max(30),
});

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function parse(schema, body) {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new HttpError(400, issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message);
}

const toRow = (def, value) => Object.fromEntries(Object.entries(value).map(([k, v]) => [
  k, def.json?.includes(k) ? JSON.stringify(v) : typeof v === 'boolean' ? Number(v) : v,
]));

function fromRow(def, row) {
  const { user_id: _, ...out } = row;
  def.json?.forEach((k) => { out[k] = JSON.parse(out[k]); });
  def.bool?.forEach((k) => { out[k] = Boolean(out[k]); });
  return out;
}

export function createApp(db, { staticDir } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    });
    next();
  });

  const api = express.Router();
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    // CSRF guard: a cross-site form cannot send a JSON content type.
    if (req.method !== 'GET' && !req.headers['content-type']?.startsWith('application/json')) {
      return res.status(415).json({ error: 'Send JSON' });
    }
    next();
  });
  api.use(express.json({ limit: '100kb' }));

  const limiter = rateLimit(Number(process.env.AUTH_LIMIT ?? 20), 10 * 60 * 1000);
  const profile = (id) => db.prepare(
    'SELECT name, email, currency, monthly_budget, water_goal FROM users WHERE id = ?').get(id);
  const insert = (table, row) => {
    const cols = Object.keys(row);
    const sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`;
    return Number(db.prepare(sql).run(...Object.values(row)).lastInsertRowid);
  };

  api.post('/auth/register', limiter, async (req, res) => {
    const input = parse(registerSchema, req.body);
    const hash = await hashPassword(input.password);
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(input.email)) {
      throw new HttpError(409, 'An account with that email already exists');
    }
    const id = insert('users', { email: input.email, name: input.name, pass_hash: hash });
    startSession(db, res, id);
    res.status(201).json(profile(id));
  });

  api.post('/auth/login', limiter, async (req, res) => {
    const input = parse(z.object({ email, password: z.string().max(200) }), req.body);
    const user = db.prepare('SELECT id, pass_hash FROM users WHERE email = ?').get(input.email);
    if (!user || !(await verifyPassword(input.password, user.pass_hash))) {
      throw new HttpError(401, 'Wrong email or password');
    }
    startSession(db, res, user.id);
    res.json(profile(user.id));
  });

  api.post('/auth/logout', (req, res) => { endSession(db, req, res); res.json({ ok: true }); });

  api.use(requireUser(db));

  const list = (table, def, userId) =>
    db.prepare(`SELECT * FROM ${table} WHERE user_id = ? ORDER BY id`).all(userId).map((r) => fromRow(def, r));
  const find = (table, id, userId) => {
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ? AND user_id = ?`).get(id, userId);
    if (!row) throw new HttpError(404, 'Not found');
    return row;
  };

  api.get('/data', (req, res) => {
    const out = { user: profile(req.userId) };
    for (const [name, def] of Object.entries({ ...resources, ...keyed })) out[name] = list(name, def, req.userId);
    out.habit_logs = db.prepare('SELECT habit_id, date FROM habit_logs WHERE user_id = ?').all(req.userId);
    res.json(out);
  });

  for (const [name, def] of Object.entries(resources)) {
    const validate = (body, userId) => {
      const value = parse(def.schema, body);
      const problem = def.check?.(value);
      if (problem) throw new HttpError(400, problem);
      if (def.parent) find(def.parent.table, value[def.parent.field], userId);
      return value;
    };
    api.post(`/${name}`, (req, res) => {
      const value = validate(req.body, req.userId);
      const id = insert(name, { ...toRow(def, value), user_id: req.userId });
      res.status(201).json(fromRow(def, find(name, id, req.userId)));
    });
    // PATCH merges the change into the stored record, then validates the result.
    api.patch(`/${name}/:id`, (req, res) => {
      const current = fromRow(def, find(name, req.params.id, req.userId));
      const row = toRow(def, validate({ ...current, ...req.body }, req.userId));
      const sets = Object.keys(row).map((c) => `${c} = ?`).join(',');
      db.prepare(`UPDATE ${name} SET ${sets} WHERE id = ? AND user_id = ?`)
        .run(...Object.values(row), current.id, req.userId);
      res.json(fromRow(def, find(name, current.id, req.userId)));
    });
    api.delete(`/${name}/:id`, (req, res) => {
      find(name, req.params.id, req.userId);
      db.prepare(`DELETE FROM ${name} WHERE id = ? AND user_id = ?`).run(req.params.id, req.userId);
      res.json({ ok: true });
    });
  }

  for (const [name, def] of Object.entries(keyed)) {
    api.put(`/${name}`, (req, res) => {
      const row = { ...toRow(def, parse(def.schema, req.body)), user_id: req.userId };
      const cols = Object.keys(row);
      const conflict = ['user_id', ...def.keys];
      const updates = cols.filter((c) => !conflict.includes(c)).map((c) => `${c} = excluded.${c}`);
      db.prepare(`INSERT INTO ${name} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})
        ON CONFLICT(${conflict.join(',')}) DO UPDATE SET ${updates.join(',')}`).run(...Object.values(row));
      const where = def.keys.map((k) => `${k} = ?`).join(' AND ');
      const saved = db.prepare(`SELECT * FROM ${name} WHERE user_id = ? AND ${where}`)
        .get(req.userId, ...def.keys.map((k) => row[k]));
      res.json(fromRow(def, saved));
    });
  }

  api.put('/habit_logs', (req, res) => {
    const input = parse(z.object({
      habit_id: z.number().int(), date: resources.habits.schema.shape.start_date, done: z.boolean(),
    }), req.body);
    find('habits', input.habit_id, req.userId);
    if (input.done) {
      db.prepare('INSERT OR IGNORE INTO habit_logs (user_id, habit_id, date) VALUES (?, ?, ?)')
        .run(req.userId, input.habit_id, input.date);
    } else {
      db.prepare('DELETE FROM habit_logs WHERE habit_id = ? AND date = ?').run(input.habit_id, input.date);
    }
    res.json(input);
  });

  api.patch('/settings', (req, res) => {
    const value = parse(settingsSchema, { ...profile(req.userId), ...req.body });
    db.prepare('UPDATE users SET name = ?, currency = ?, monthly_budget = ?, water_goal = ? WHERE id = ?')
      .run(value.name, value.currency, value.monthly_budget, value.water_goal, req.userId);
    res.json(profile(req.userId));
  });

  api.post('/settings/password', limiter, async (req, res) => {
    const input = parse(z.object({ current: z.string().max(200), next: password }), req.body);
    const user = db.prepare('SELECT pass_hash FROM users WHERE id = ?').get(req.userId);
    if (!(await verifyPassword(input.current, user.pass_hash))) throw new HttpError(400, 'Current password is wrong');
    db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(await hashPassword(input.next), req.userId);
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(req.userId, req.sessionHash);
    res.json({ ok: true });
  });

  api.post('/settings/delete-account', limiter, async (req, res) => {
    const user = db.prepare('SELECT pass_hash FROM users WHERE id = ?').get(req.userId);
    if (!(await verifyPassword(String(req.body.password ?? ''), user.pass_hash))) {
      throw new HttpError(400, 'Password is wrong');
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(req.userId);
    endSession(db, req, res);
    res.json({ ok: true });
  });

  api.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use('/api', api);

  if (staticDir && existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get('/{*path}', (req, res) => res.sendFile(resolve(staticDir, 'index.html')));
  }

  app.use((err, req, res, next) => {
    const status = err.status ?? err.statusCode ?? 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message });
  });
  return app;
}
