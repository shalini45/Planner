# LifeOS – My Personal Life Planner

One calm place for your day: tasks, calendar, habits, goals, journal, weekly and
monthly planning, money and health. Each account's data is private to it.

## Run it

Needs Node.js 24 or newer.

```bash
npm install
npm run build
npm start          # http://127.0.0.1:4600
```

For development, `npm run dev` starts the API and Vite (http://localhost:5173) with reload.

The server listens on this machine only. To use it from your laptop when it runs on a
remote host, tunnel to it (`ssh -L 4600:127.0.0.1:4600 you@host`). To put it on a
network, place it behind an HTTPS reverse proxy and set `COOKIE_SECURE=1`; do not
serve it over plain HTTP, because passwords would travel unencrypted.

## Settings

| Variable        | Default          | Use |
|-----------------|------------------|-----|
| `PORT`          | `4600`           | Port to listen on |
| `HOST`          | `127.0.0.1`      | Address to bind |
| `DB_PATH`       | `data/lifeos.db` | SQLite database file |
| `COOKIE_SECURE` | unset            | `1` to send the session cookie over HTTPS only |
| `AUTH_LIMIT`    | `20`             | Sign-in attempts per address per 10 minutes |

Behind a reverse proxy every visitor has the proxy's address, so they share `AUTH_LIMIT`.

## Backup

Stop the server and copy the `data/` folder. Each user can also export their own data
as JSON from Settings.

## Layout

```
server/   Express API, SQLite schema, validation, sessions
client/   React + TypeScript app (pages/, components/, lib/)
test/     API tests and streak/date logic tests
```

To add a record type: add its table in `server/db.js`, its rules in
`server/resources.js` (routes are generated), and its type in `client/src/lib/types.ts`.

## Test

```bash
npm test           # API and logic tests
npm run build      # includes the type check
```

## Not included yet

Password reset by email, reminders or notifications, repeating tasks and events,
offline use, and data import. Drag to reschedule needs a mouse; on touch screens,
open the event and edit it.
