# AGENTS.md

Guidance for AI agents working on this repository. For running the app, environment variables,
and container setup, read `README.md` first. This file covers architecture constraints,
project conventions, and the dev workflow.

## What Resolution Bingo is

Resolution Bingo is a mobile-first progressive web app (PWA) for 5 friends playing a shared
5x5 New Year's resolution bingo game during 2027. It runs as a single Docker container backed
by SQLite (WAL mode) with PWA Web Push notifications and an in-process cron scheduler
(`Europe/Amsterdam`).

## Repo layout

```
.devcontainer/                devcontainer.json + Dockerfile (Node 26, build tools, sqlite3 CLI)
.github/workflows/ci.yml      CI checks: lint, typecheck, test, build, and Docker build
.nvmrc                        Node version pin (26)
docs/design/                  Framer screenshots: UI source of truth (390px mobile-first)
src/lib/domain/               pure game rules and scheduler evaluators (no DB or Svelte imports)
src/lib/server/               SQLite/Drizzle setup, auth, push sender, cron runner
src/routes/                   SvelteKit pages and API endpoints
drizzle/                      SQLite migrations
Dockerfile                    multi-stage production image (node:26-alpine, non-root, port 3000)
```

## Architecture rules

- **Single container, SQLite only.** Persist all state in SQLite at `DATABASE_PATH` (default
  `/data/bingo.db`) in WAL mode with `busy_timeout = 5000` and foreign keys enabled. Do not add
  an external database service, Redis, or object storage.
- **UI source of truth is `docs/design/`.** Inspect the screenshots before changing layout,
  colors, or components. Match the 390px single-column mobile layout (centered single column
  on desktop), warm cream palette, soft tile states, 3-tab bottom bar (`Board`, `Log`,
  `Rewards`), `B I N G O` headers with muted theme labels, and plain human copy with no
  motivational slogans or filler cards. Keep these two intentional fixes over the mockups:
  1. On the **Log** tab, pair each progress bar directly with the metric it shows (one bar for
     `X of Y this week`, one bar for `W of 10 weeks`).
  2. On the **Rewards** tab, track unlocked **Square** rewards per individual filled square
     with individual `Claimed` toggles instead of one shared toggle for all filled squares.
- **Pure domain logic with co-located `*.test.ts`.** Keep ISO week math (`Europe/Amsterdam`),
  the rolling 10-of-12 window check, swap limits, dropout adoption, abandoned-row reward
  exclusion, bingo / 1-away detection, and scheduled nudge selection in pure functions under
  `src/lib/domain/` with an injectable `now` timestamp for cron logic. Co-locate `*.test.ts`
  next to the module it tests rather than creating a separate `__tests__/` tree.
- **Explicit non-goals.** Do not build a social feed, reactions, comment threads, photo
  uploads, email/password accounts, magic links, SMTP email sending, or multi-group tenancy.
- **Deployment lives outside this repo.** Production runs on k3s at
  `https://bingo.sebastiaanram.nl` (`Recreate` strategy, `local-path` PVC mounted at `/data`,
  health checks on `GET /api/health`) managed in a separate infrastructure repository. Agents
  working in this repo never deploy directly or touch cluster config.

## Git and GitHub conventions

### Optional workspace PAT

If this repo uses a workspace `.env` with a repo-scoped `GITHUB_PAT` (never committed), load
it without echoing it:

```bash
export GH_TOKEN="$(sed -n 's/^GITHUB_PAT=//p' .env)"
```

Never print, log, or commit the token. For one-off git fetch/push with that token without
storing it in git config:

```bash
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' fetch origin
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -u origin <branch>
```

### Branches, PRs, and commits

- **One feature or fix, one branch, one PR.** Name branches `<issue-number>-<kebab-case-title>`
  when tied to an issue, otherwise `feat/<topic>` or `fix/<topic>`. Open PRs against `main`.
- **No AI/agent co-author or attribution trailers.** Do not add `Co-Authored-By: Claude ...`
  (or any tool/agent trailer) or "Generated with" footers to commit messages. Describe what
  changed and why; commits are authored under the human committer only.
- **No secrets in git.** Never commit `.env`, `ADMIN_SECRET`, `VAPID_PRIVATE_KEY`, or real
  player invite tokens. Keep placeholders in `.env.example`.

### Handling a Copilot review (only when requested by the maintainer)

Copilot autofix commits are generated, not run. Treat them as untrusted suggestions:

1. Pull the branch (`git fetch` and `git pull --ff-only`).
2. Read the full message of each commit: `git log <base>..HEAD --format='%h %an%n%B'`.
3. Read the review summary and inline comments via `gh api`.
4. Re-run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` before
   trusting any patch. Replace partial band-aids with proper fixes.
5. Address or reply to every comment, then push and tell the maintainer.

## Definition of Done

A task is done only when all of these hold:

1. Acceptance criteria are met and stay within the non-goals above.
2. Co-located tests exist and pass for new behavior (docs/config-only changes excepted).
3. `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass locally and in CI.
4. No secrets, real invite tokens, or unrequested features were added.

## Dev workflow and CI

Node **26** is the project runtime. Keep these in step when bumping:

- `.nvmrc` (`26`)
- `engines.node` in `package.json` (`>=26`)
- `.devcontainer/devcontainer.json` (Node feature `version: "26"`)
- `Dockerfile` (`node:26-alpine`)
- `.github/workflows/ci.yml` (reads `.nvmrc`)

Common commands:

```bash
npm install        # preferred over npm ci because platform-specific optional native deps vary across OSes
npm run dev        # Vite dev server (forwarded on port 5173)
npm run lint       # ESLint / formatting checks
npm run typecheck  # svelte-check / tsc
npm test           # vitest run
npm run build      # production SvelteKit build (node adapter)
```

`.github/workflows/ci.yml` runs on PRs and pushes to `main` using `npm install` (not `npm ci`).
It runs `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and a Docker image
build check (`docker build -t resolution-bingo:ci .`).