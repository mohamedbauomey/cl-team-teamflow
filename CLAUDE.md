# Project: TeamFlow

## What this product does
TeamFlow is a B2B SaaS that lets engineering teams write and execute operational
runbooks (deploy checklists, incident response procedures, on-call playbooks).
Customers are engineering teams of 3–50 people who want their procedures to
actually get followed.

## Stack
- Next.js 15 (App Router, server components by default)
- TypeScript (strict mode, no `any`)
- PostgreSQL via Prisma
- Tailwind + shadcn/ui
- NextAuth (Auth.js v5) with email magic links
- Stripe per-seat billing (deferred — see scope note)
- Resend for transactional email
- Vercel + Supabase (Postgres) for hosting
- Vitest + Playwright for testing

## Multi-tenancy model
- Tenant = workspace
- Users belong to workspaces via `WorkspaceMember` join table with a role
- Roles: `owner`, `admin`, `member`
- Every domain table has `workspaceId`
- Repository functions in `lib/repositories/` always require a `workspaceId` arg
- API routes use `requireWorkspaceContext()` middleware to load workspace + role
- A user can belong to multiple workspaces; their "current" workspace is in the
  URL path (`/w/[workspaceSlug]/...`)

## Permissions
Centralized in `lib/permissions.ts`:
```ts
canDo(member: WorkspaceMember, action: Action, resource?: { ownerId?: string }): boolean
```
Never check role strings inline. Always go through `canDo`.

## Conventions
- All API routes use Zod for input validation
- Database access only through repository functions in `lib/repositories/`
- Components in `components/`, organized by feature
- Tests in `__tests__/` next to the file they test
- No `any` types — use `unknown` with type guards
- All times stored as UTC, displayed in viewer's timezone via Intl.DateTimeFormat
- Soft deletes via `deletedAt` for runbooks and workspaces; hard delete for sessions

## Subagent team
- @pm writes PRDs (asks 2–5 clarifying questions first)
- @architect produces implementation plans with numbered tasks
- @database owns Prisma schema and migrations
- @backend implements API routes and business logic
- @frontend implements UI, all states (loading/empty/error/success)
- @security audits auth, payments, multi-tenancy, file handling
- @qa writes integration tests
- @devops handles deployment, env vars, cron
- @writer documents shipped features

For ANY feature touching payments, auth, or cross-workspace data: MUST invoke
@security after implementation. No exceptions.

## Things to never do
- Never query a domain table without a `workspaceId` filter
- Never commit secrets
- Never use raw SQL when Prisma can express the query
- Never modify existing migrations after they've shipped
- Never use Math.random for security tokens
