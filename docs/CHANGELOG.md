# Changelog

## M0 — 2026-12-13
- Added RESEARCH.md, FEATURE_MATRIX.md, ARCHITECTURE.md, API_PERMISSIONS.md, ROADMAP.md.
- Added PROJECT_STATUS.md, NEXT_SESSION.md, KNOWN_ISSUES.md, CONTINUATION_PROMPT.md.
- No code. No dependencies installed. No database changes.

## M1 — 2026-12-13 (in progress)
- M0 approved by user.
- Added AUDIT_social-scheduler.md (code audit; no code copied).
- Updated PROJECT_STATUS.md, NEXT_SESSION.md, KNOWN_ISSUES.md, ARCHITECTURE.md (D1), CONTINUATION_PROMPT.md.
- No application code. No dependencies installed.
- M1 task 2: decision D7 recorded (Better Auth).
- M1 task 3: monorepo skeleton (pnpm 12.29, TypeScript 6.0.3, ESLint 10, Prettier, Vitest 5.1.2, packages shared/platform-core/platform-facebook/db as empty stubs), README.md, .gitignore, .env.example. Markdown docs moved to docs/. Git repo initialised locally (no commits yet).
- M1 task 4: packages/db with Prisma 7.10.1 schema v1 (user, session, account, verification, organization, member, invitation, audit_log), hand-written init migration, `createPrismaClient`, 8 integration tests, db scripts incl. `prisma:drift`. vitest config renamed to .mts. Generated client is git-ignored.
- M1 task 5: `packages/auth` (Better Auth 1.7.30 + organization plugin; email/password, min 12 chars; creator becomes `owner`), RBAC policy in `rbac.ts` (owner/admin/editor/viewer; pure `can()` fails closed), 7 unit + 5 real-PostgreSQL integration tests. Minimal `apps/web` (Next.js 16.5.1): `/api/auth/*` route handler and placeholder page only, no UI. `pnpm-workspace.yaml`: `allowBuilds` denies prisma postinstall so `pnpm install` exits 0.
- M1 task 6: `apps/web` now has Tailwind 4 with the SocialHub dark tokens, shadcn-style primitives (Button, Input, Card, Field; hand-written, the shadcn CLI was not used), real screens: /sign-up, /sign-in, /onboarding (create workspace), app shell with sidebar (Dashboard, Members only), workspace switcher, sign-out, mobile nav. Server-side guard `requireAppContext()` redirects to /sign-in or /onboarding. Dashboard and Members are read-only and show real data (role, member count, member list). Invite/role-change UI intentionally absent (needs e-mail, K-018). Fixed during testing: workspace switcher used a Better Auth React hook during SSR (second React copy, intermittent 500); the server now passes the workspace list as props.

- Packaging fixes: committed `apps/web/src/env.d.ts` so typecheck works on a fresh checkout (verified from a clean extract: install, typecheck, lint, format, 21 tests, `next build` all pass); `.env.example` was missing from Checkpoint 04's ZIP and is included in 05.

- 2026-12-13 (later): recovery session from Checkpoint 05; no network, no code changes; status docs annotated.
- M1 task 7 (partial, unverified): packages/crypto, shared env.ts + logger.ts + env.test.ts, auth.ts uses getEnv, web depends on shared, .env.example updated.
- Task 7 verified (network restored): prettier fixes; 28 tests + build pass. Checkpoint 07. prisma:drift still blocked in sandbox.
- Railway readiness: scripts, railway.json, /api/health, DEPLOY_RAILWAY.md; web start binds 0.0.0.0 and honours PORT. Checkpoint 08.
- Task 7 closed: prisma+dotenv moved to dependencies (Railway pre-deploy), web logger, decisions D8-D10. Checkpoint 09.
- M1 task 8: Playwright e2e (5 tests), playwright.config.ts, GitHub Actions CI (incl. migrate deploy + drift), mobile header overflow fixed. Checkpoint 10.
- M1 task 9: apps/worker (BullMQ skeleton, health, graceful shutdown), parseWorkerEnv, real-Redis tests, CI Redis, railway.worker.json, deploy doc. Checkpoint 11.
- Fix: pnpm-workspace.yaml denies esbuild/msgpackr-extract install scripts so `pnpm install --frozen-lockfile` exits 0 (CI/Railway). Found by re-running a clean install.
- M2 started: research findings added to API_PERMISSIONS.md (token chain, lifetimes, data-deletion callback); K-025..K-027. No code. Checkpoint 12.

## 2026-12-14
- M2: added `social_account` / `social_page` tables (migration 20261214000000_social_accounts) and the platform-core adapter contract + error taxonomy. No Facebook API code yet.
- M2: `@socialhub/platform-facebook` adapter (fake-response tests only, never run against Facebook).
- M2: Connections page, Facebook start/callback routes, data-deletion callback, token vault service, Meta env settings. Not live-tested against Facebook.
- M2 (Checkpoint 06): `/privacy` page, `PRIVACY_CONTACT_EMAIL` in .env.example, docs/META_APP_SETUP.md.
