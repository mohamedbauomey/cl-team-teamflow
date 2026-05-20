# TeamFlow

A B2B SaaS for engineering teams to write and execute operational runbooks (deploy checklists, incident-response procedures, on-call playbooks). Companion to **Chapter 15** of [*Claude Code Subagent Team for SaaS Development*](../../../files/) by Mohamed Bayomey Ismail.

This is the reference implementation. The book walks through building it from an empty repo using a 9-subagent team in Claude Code. See [`../REPRODUCTION_NOTES.md`](../REPRODUCTION_NOTES.md) for every place the manuscript text and this code differ.

## What it does

- **Multi-tenant** — users belong to workspaces via `WorkspaceMember`; every domain query filters by `workspaceId`.
- **Roles** — `owner`, `admin`, `member`; permission checks go through `lib/permissions.ts`.
- **Magic-link auth** — Auth.js v5 / email provider with a console-transport fallback so you can sign up locally without a Resend account.
- **Runbook editor** — drag-to-reorder steps via `@dnd-kit`, soft-delete with audit logging, two-phase position rewrite to coexist with a unique `(runbookId, position)` constraint.
- **Audit log** — every state change writes to `AuditEvent`; viewable at `/w/[slug]/audit`.
- **Cross-tenant isolation** — Bob hitting Alice's workspace URL gets the same 404 he'd get for a nonexistent workspace (404 not 403; tested in `__tests__/runbooks.test.ts`).

## Stack

- Next.js 16 (App Router, Turbopack)
- TypeScript (strict)
- Prisma 6 + PostgreSQL 16 (Prisma 7 pinned out — schema-format breakage; see `REPRODUCTION_NOTES.md` D2)
- NextAuth / Auth.js v5 (beta)
- Tailwind CSS
- `@dnd-kit/sortable`
- Vitest + Playwright

## Prerequisites

- Node.js 20+
- Docker (for the local Postgres)
- npm

## Quickstart

```bash
# 1. Postgres in Docker (port 5433 to avoid clashing with any host Postgres)
docker run -d --name teamflow-postgres \
  -e POSTGRES_USER=teamflow -e POSTGRES_PASSWORD=teamflow_dev \
  -e POSTGRES_DB=teamflow_dev \
  -p 5433:5432 postgres:16-alpine

# 2. Install deps
npm install

# 3. Env files — Prisma reads .env, Next.js reads .env.local; same content in both
cp .env.example .env.local
cp .env.example .env

# 4. Migrate
npx prisma migrate dev --name init

# 5. Dev server
npm run dev
# → http://localhost:3000
```

Sign up with any email — by default the magic link prints to the dev server stdout (`EMAIL_TRANSPORT=console`). Copy the URL, paste it into your browser, and you're in.

To use real email instead, set up [Resend](https://resend.com), add `RESEND_API_KEY` to `.env.local`, and switch `EMAIL_TRANSPORT=resend`.

## Tests

```bash
npm test
```

13/13 integration tests passing. The headline test is the cross-tenant 404 in `__tests__/runbooks.test.ts` — Bob (member of one workspace) tries to read Alice's runbook by direct URL; the server returns 404 (not 403). All other tenant-isolation tests live alongside it.

## Capturing screenshots

```bash
PLAYWRIGHT_BROWSERS_PATH=$(realpath ./playwright-browsers) \
  npx tsx scripts/screenshots.ts <session-token>
```

Get `<session-token>` from `npx tsx scripts/seed-test-user.ts`.

## Known issues / deferred

- **Stripe per-seat billing** referenced in `CLAUDE.md` is intentionally not implemented; the book scope-notes this and defers it to a `stripe/` branch.
- See `../REPRODUCTION_NOTES.md` for the 21 places the manuscript prose and this code don't quite match — almost all are small "the chapter showed X but a working build needs X plus this line" items.

## License

MIT. Code samples in the book are illustrative; production use is at your own risk.
