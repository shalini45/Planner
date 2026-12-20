import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { createApp } from './app.js';

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const port = Number(process.env.PORT ?? 4600);
const host = process.env.HOST ?? '127.0.0.1';
const db = openDb(process.env.DB_PATH ?? root('data/lifeos.db'));

createApp(db, { staticDir: root('dist') }).listen(port, host, (err) => {
  if (err) throw err;
  console.log(`LifeOS running at http://${host}:${port}`);
});
