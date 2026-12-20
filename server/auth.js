import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const SESSION_DAYS = 30;
const sha = (s) => createHash('sha256').update(s).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':');
  const actual = await scryptAsync(password, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(actual, Buffer.from(key, 'hex'));
}

const cookieOptions = () => ({
  httpOnly: true, sameSite: 'lax', secure: process.env.COOKIE_SECURE === '1', path: '/',
});

export function startSession(db, res, userId) {
  const token = randomBytes(32).toString('hex');
  const maxAge = SESSION_DAYS * 864e5;
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(sha(token), userId, Date.now() + maxAge);
  res.cookie('lifeos', token, { ...cookieOptions(), maxAge });
}

const readToken = (req) => /(?:^|;\s*)lifeos=([a-f0-9]{64})/.exec(req.headers.cookie ?? '')?.[1];

export function endSession(db, req, res) {
  const token = readToken(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
  res.clearCookie('lifeos', cookieOptions());
}

export const requireUser = (db) => (req, res, next) => {
  const token = readToken(req);
  const row = token && db.prepare(
    'SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?').get(sha(token), Date.now());
  if (!row) return res.status(401).json({ error: 'Please sign in' });
  req.userId = row.user_id;
  req.sessionHash = sha(token);
  next();
};

// Small in-memory limiter for sign-in and sign-up attempts.
export function rateLimit(max, windowMs) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const recent = (hits.get(req.ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
    recent.push(now);
    hits.set(req.ip, recent);
    next();
  };
}
