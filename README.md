# Resolution Bingo

A mobile-first PWA for five friends playing a shared 5x5 New Year's resolution bingo in 2027.
SvelteKit on Node 26, SQLite (WAL) through Drizzle, Web Push, and an in-process scheduler.

## Run it locally

```bash
npm install
ADMIN_SECRET=dev DATABASE_PATH=./data/bingo.db npm run dev
```

Open http://localhost:5173. The first visit goes to `/setup`: enter the admin secret and the
five names, then send each friend their invite link.

The app reads real environment variables. To use a `.env` file with a production build:

```bash
cp .env.example .env
npm run build && node --env-file=.env build
```

## Run the container

```bash
docker build -t resolution-bingo .
docker run -p 3000:3000 -v bingo-data:/data \
  -e ADMIN_SECRET=change-me \
  -e ORIGIN=https://bingo.example.com \
  -e VAPID_PUBLIC_KEY=... -e VAPID_PRIVATE_KEY=... -e VAPID_SUBJECT=mailto:you@example.com \
  resolution-bingo
```

The container runs as the non-root `node` user, keeps all state in `/data`, applies migrations
on startup and answers `GET /api/health`. Run exactly one instance: the database and the
scheduler both live inside it.

Back up with the bundled CLI:

```bash
docker exec <container> sqlite3 /data/bingo.db ".backup /data/backup.db"
```

## Environment variables

| Variable            | Default          | Purpose                                                |
| ------------------- | ---------------- | ------------------------------------------------------ |
| `ADMIN_SECRET`      | none             | Gates `/setup`. Setup is disabled when unset.          |
| `DATABASE_PATH`     | `/data/bingo.db` | SQLite file.                                           |
| `ORIGIN`            | from the request | Public URL, for invite links and `Secure` cookies.     |
| `PORT`              | `3000`           | HTTP port.                                             |
| `VAPID_PUBLIC_KEY`  | none             | Web Push. Without all three, payloads are only logged. |
| `VAPID_PRIVATE_KEY` | none             | Web Push.                                              |
| `VAPID_SUBJECT`     | none             | Web Push contact, a `mailto:` or `https:` URL.         |

Push needs HTTPS. On iPhone it also needs the app added to the Home Screen. If the Home Screen
app asks you to sign in, paste your invite link into it.

## Rules as implemented

- A habit week counts when it has at least the weekly target in logs (Monday to Sunday,
  Europe/Amsterdam). Ten counting weeks inside any 12-week window sends the square for approval.
- One-off squares go for approval with "Mark done". One other player approves; never the owner
  or the adopter.
- Two swaps per person. A swap or an adoption clears that square's logs.
- A dropped-out player's open squares can be adopted. Their row earns no row reward.
- Reminders go only to Active squares (at most two each): Thursday 18:00 if a habit is short of
  this week's target, Sunday 19:00 after four quiet weeks on a habit (at most once every 28 days).
- Dropped-out players get no push notifications. They can still open the board and approve.

## Development

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run db:generate   # after changing src/lib/server/db/schema.ts
```

Architecture rules and conventions are in [AGENTS.md](AGENTS.md); UI screenshots are in
[docs/design/](docs/design/).
