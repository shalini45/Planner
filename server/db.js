import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const owner = 'id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE';
const text = (name) => `${name} TEXT NOT NULL DEFAULT ''`;

const schema = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  pass_hash TEXT NOT NULL, currency TEXT NOT NULL DEFAULT 'INR',
  monthly_budget REAL NOT NULL DEFAULT 0, water_goal INTEGER NOT NULL DEFAULT 8);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tasks (${owner}, title TEXT NOT NULL, ${text('description')}, ${text('category')},
  tags TEXT NOT NULL DEFAULT '[]', priority TEXT NOT NULL DEFAULT 'medium',
  ${text('due_date')}, ${text('start_time')}, ${text('completed_on')});
CREATE TABLE IF NOT EXISTS events (${owner}, title TEXT NOT NULL, ${text('description')}, ${text('category')},
  date TEXT NOT NULL, start_time TEXT NOT NULL, end_time TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS habits (${owner}, name TEXT NOT NULL, ${text('icon')}, color TEXT NOT NULL DEFAULT 'sage',
  days TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]', start_date TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS habit_logs (${owner},
  habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE, date TEXT NOT NULL,
  UNIQUE(habit_id, date));
CREATE TABLE IF NOT EXISTS goals (${owner}, title TEXT NOT NULL, ${text('description')},
  category TEXT NOT NULL DEFAULT 'personal', ${text('start_date')}, ${text('target_date')},
  progress INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'active', ${text('notes')});
CREATE TABLE IF NOT EXISTS milestones (${owner},
  goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE, title TEXT NOT NULL,
  ${text('due_date')}, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS journal (${owner}, date TEXT NOT NULL, ${text('mood')}, ${text('went_well')},
  ${text('improve')}, ${text('gratitude')}, ${text('lessons')}, ${text('tomorrow')}, UNIQUE(user_id, date));
CREATE TABLE IF NOT EXISTS plans (${owner}, kind TEXT NOT NULL, period TEXT NOT NULL,
  priorities TEXT NOT NULL DEFAULT '[]', goals TEXT NOT NULL DEFAULT '[]', ${text('reflection')},
  ${text('wins')}, ${text('improvements')}, UNIQUE(user_id, kind, period));
CREATE TABLE IF NOT EXISTS important_dates (${owner}, title TEXT NOT NULL, date TEXT NOT NULL, ${text('note')});
CREATE TABLE IF NOT EXISTS transactions (${owner}, date TEXT NOT NULL, type TEXT NOT NULL,
  amount REAL NOT NULL, category TEXT NOT NULL DEFAULT 'Other', ${text('note')});
CREATE TABLE IF NOT EXISTS health (${owner}, date TEXT NOT NULL, water INTEGER NOT NULL DEFAULT 0,
  sleep_hours REAL NOT NULL DEFAULT 0, exercise_minutes INTEGER NOT NULL DEFAULT 0,
  ${text('workout')}, weight REAL NOT NULL DEFAULT 0, UNIQUE(user_id, date));
`;

export function openDb(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  db.exec(schema);
  return db;
}
