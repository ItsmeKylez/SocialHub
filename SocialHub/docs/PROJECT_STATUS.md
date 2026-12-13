# SocialHub — Project Status

Last updated: 2026-12-13 22:15 (Asia/Phnom_Penh)

> Session note (superseded for task 7 by the later verification below): the session that opened from Checkpoint 05 initially had NO network (npm registry unreachable), so task 7 was NOT started and no code changed. Verified only: ZIP integrity, no secrets, docs present, doc/version claims match files. Tests were not re-run.

## Update 2026-12-13 (late): M2 started (user replied APPROVED)
Only M2 research items verifiable from public docs are done (see API_PERMISSIONS.md 'M2 findings'). **No M2 code yet** by design: the live test needs the user's Meta app and test Page (K-027), and the DB migration path is still unverified (K-016; first GitHub CI run). M1 deploy has not been confirmed by the user either, so M1's exit criteria are open.

## Current milestone
**M1 — Project foundation: IN PROGRESS (tasks 1–6 done).**
M0 approved by the user on 2026-12-13 (reply: "approved"). M2 must not start until the user replies `APPROVED` again.

## M1 task list (from ROADMAP.md)
| # | Task | State |
|---|---|---|
| 1 | Audit `social-scheduler` and decide what to borrow | **Done** — see AUDIT_social-scheduler.md. Verdict: do not fork, do not copy files; re-implement patterns. No code copied. |
| 2 | Auth library decision (Better Auth vs Auth.js) | **Done, provisional** — Better Auth recommended (decision D7, ARCHITECTURE.md); user may overrule before task 5 |
| 3 | Monorepo init (pnpm, TS, lint, format) | **Done** — tooling skeleton only; typecheck, lint, format:check, vitest all exit 0 (1 smoke test) |
| 4 | Prisma schema v1 + first migration (orgs, memberships, RBAC) | **Done with one caveat** — 8 tables (Better Auth core + organization plugin + AuditLog); migration `20261213000000_init` applied to real PostgreSQL 16; 8 integration tests pass. **Caveat:** migration SQL was hand-written because the Prisma schema engine cannot be downloaded in this sandbox; Prisma's own drift check (`pnpm --filter @socialhub/db prisma:drift`) has NOT been run and must be run on the user's machine / CI |
| 5 | Auth + org/RBAC | **Done (backend only)** — `packages/auth`: Better Auth 1.7.30 + organization plugin, email/password, roles owner/admin/editor/viewer, `can()` policy; `apps/web` has only the `/api/auth/*` handler. Verified: 7 unit + 5 real-PostgreSQL tests, `next build`, and live HTTP calls (sign-up, session, org create, 401/403). **No sign-in/sign-up UI yet** (task 6). Email verification/mailer not set up (K-018) |
| 6 | Design system + dashboard shell | **Done** — Tailwind 4 dark tokens, UI primitives, real sign-up/sign-in/sign-out, create-workspace onboarding, workspace switcher, dashboard (role, member count) and read-only Members page, mobile nav. Verified in a real browser (Playwright, Chromium) against `next start` + PostgreSQL; screenshots reviewed. No publishing features exist and none are shown as working |
| 7 | Env config (zod), pino logging, crypto package | **Done, verified 2026-12-13 with network:** `packages/crypto` (AES-256-GCM), `packages/shared` env.ts (zod 4.6.7) + logger.ts (pino 9.14.0) + tests; `apps/web/src/lib/auth.ts` uses `getEnv()`. typecheck, lint, format:check exit 0; 28 tests pass against real PostgreSQL 16; `next build` succeeds. **Decisions recorded:** D8 mailer (Resend, provisional), D9 rate limiting stays in-memory on one instance, D10 secrets at rest. Logger now used by `apps/web/src/lib/logger.ts` (auth init). Mailer itself NOT built. Not verified: `prisma:drift` (blocked: binaries.prisma.sh not reachable in sandbox) |
| 8 | CI + tests (unit, integration, e2e) | **Done locally; CI workflow written but NOT yet run on GitHub.** `e2e/app.spec.ts` (5 Playwright tests against the production build: health, auth guard, short password, full account/workspace/role/sign-out journey, 390 px no horizontal scroll) pass 3 consecutive runs; `playwright.config.ts`; `.github/workflows/ci.yml` (Postgres 16 service, install --frozen-lockfile, format, lint, typecheck, `db:migrate`, `prisma:drift`, vitest, build, e2e, report upload on failure). Fixed a real bug found by the e2e: top bar overflowed 29 px on a 390 px phone (K-022 area). First CI run is the first real `migrate deploy` + `prisma:drift` (K-016) |
| 9 | Railway deploy: web + Postgres (+ Redis, worker skeleton) | **Prepared and tested locally; NOT deployed (I cannot reach your Railway account).** Done: `apps/worker` (BullMQ + ioredis + tsx, `/health`, graceful shutdown, `ping` skeleton job, zod worker env), 2 real-Redis integration tests, CI Redis service, `railway.worker.json`, DEPLOY_RAILWAY.md worker section; web deploy files from Checkpoint 08. Verified locally: 31 tests, live worker round trip. **Unverified:** an actual Railway deploy of either service, `prisma migrate deploy`, `prisma:drift`, the first GitHub CI run. M1 is complete only when the user deploys and reports back |

## Working application features
Working and tested in a browser: create account, sign in/out, create and switch workspaces, see your role and members. **No social-media features exist** (no Facebook connection, no posts, no publishing). No Meta API call has ever been made.

## Test results
Run 2026-12-13 (Checkpoint 05): `pnpm typecheck`, `pnpm lint`, `pnpm format:check` exit 0; `pnpm test` with DATABASE_URL: 21 passed in 4 files (1 smoke, 8 DB schema, 7 RBAC unit, 5 auth integration against real PostgreSQL 16). Without DATABASE_URL the 13 DB-backed tests are skipped. `next build` succeeds. Manual HTTP run against `next start`: sign-up 200 + session cookie, get-session returns the session, organization create returns the org, create without cookie 401, request with foreign Origin 403. Task 6 browser run (one-off Playwright script, 15 checks, 4 consecutive passing runs, no console errors; sign-in rate limit observed). Not verified: `prisma:drift` (K-016), e-mail flows, other browsers, multi-instance rate limiting, accessibility audit.

## Blockers / needed from user
1. Decisions listed in NEXT_SESSION.md.
2. Meta developer app + test Facebook Page (needed from M2, not M1). User has not answered yet.

## Backup
Latest: `SocialHub_M1_Checkpoint_05.zip` (adds UI shell + auth screens). Earlier, kept unchanged: `SocialHub_M1_Checkpoint_04.zip`, `_03`, `_02`, `_01`, `SocialHub_M0_Research.zip`. Note: files now live under `docs/`; project root has the code skeleton.
