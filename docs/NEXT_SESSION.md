# SocialHub — NEXT_SESSION

Written: 2026-12-13. Read this first, then PROJECT_STATUS.md, AUDIT_social-scheduler.md, ROADMAP.md.

## Where we are
M0 approved. M1 in progress; tasks 1 (audit), 2 (auth decision, provisional), 3 (monorepo skeleton), 4 (DB schema + migration), 5 (auth + org/RBAC) and 6 (design system, shell, auth screens) done. Docs are in `docs/`; project root holds the skeleton. Run `pnpm install && pnpm typecheck && pnpm lint && pnpm test` to verify.

## Rules that must not change
- One milestone at a time; only the user's own `APPROVED` starts the next one. Questions or acknowledgements are not approval.
- Stop and report after each stage; update status files; give downloadable files.
- Never claim a Meta feature works until tested on a real Page. No mocks as proof. No secrets in git or ZIPs.
- Never use AGPL code. Official Graph API only.

## Blocker from last session
No network in the chat, so `pnpm install` failed (ENOTFOUND registry.npmjs.org). Resume in a chat/machine with package installs allowed. Task 7 is authorized (user said "approved"); tasks 8-9 and M2 are not.

## Task 7 status
Verified (see PROJECT_STATUS.md). Remaining: K-020 rate-limit storage, K-018 mailer decision, wire the logger into app code, run `prisma:drift` on the user's machine (needs binaries.prisma.sh).

## M2 status
M2 approved and started: research only. Blocked on user's Meta app + test Page (K-027). Do not write DB migrations for social accounts until CI shows `migrate deploy` + `prisma:drift` pass (K-016). Order when unblocked: (1) pin Graph version from the App Dashboard, (2) schema + hand-checked migration for SocialAccount/SocialPage (encrypted tokens), (3) packages/platform-core adapter contract, (4) packages/platform-facebook OAuth + `/me/accounts`, (5) data-deletion callback route, (6) one text post to the test Page, live-tested and recorded with date/version.

## Next steps (in order)
1. Get the user's answers to the open decisions below.
2. **User action (small):** on your machine run `pnpm install`, set `DATABASE_URL` to a local Postgres, then `pnpm --filter @socialhub/db prisma:migrate:deploy` followed by `pnpm --filter @socialhub/db prisma:drift` (must exit 0). Paste the result if it reports drift.
3. M1 task 7: env config (zod) replacing the ad-hoc `required()` in `apps/web/src/lib/auth.ts`, pino logging, crypto package (AES-256-GCM for future OAuth tokens), rate-limit storage (K-020), mailer decision (K-018).
4. Then tasks 8–9 per PROJECT_STATUS.md (8: CI + real Playwright tests replacing the one-off script; 9: Railway deploy). Checkpoint ZIP after each task group.
5. Sandbox facts: Postgres stops between turns, restart it before tests/`next start`; web needs DATABASE_URL, BETTER_AUTH_SECRET (32+ chars), BETTER_AUTH_URL at runtime; browser checks: Playwright+Chromium are preinstalled; `pnpm install` works; run `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true pnpm --filter @socialhub/db prisma:generate` after install (generated client is git-ignored); PostgreSQL 16 via `pg_ctlcluster 16 main start`, apply the migration SQL with psql; `prisma migrate` cannot run here.

## Open decisions for the user (still unanswered)
1. Confirm the audit verdict: **re-implement patterns, copy no code** (instead of borrowing modules). Recommended: yes.
2. Auth library: **Better Auth** proposed (D7). Assumed unless the user objects before task 5.
3. Does the user have a Meta developer app and a test Facebook Page they administer? (needed from M2)
4. Exclude YouTube/third-party site import? Recommended: yes.
5. Railway: does the user already have a Railway account/project? (needed for the M1 deploy task; I cannot deploy from here, the user or Claude Desktop must run it)

## Known open research
See KNOWN_ISSUES.md.

## Update 2026-12-14
CI green (K-016 resolved); M1 live on Railway; user replied `approved` so M2 is authorized. The rule "do not write DB migrations for social accounts until CI shows migrate deploy + drift pass" is now satisfied. Next: pin the Graph version from the user's App Dashboard (needs the user), then schema + migration for SocialAccount/SocialPage with encrypted tokens, then platform-core adapter contract. No live Facebook claim until tested on a real Page.

Done since: M2 step 2 (schema + migration) and step 3 (platform-core contract). Next: confirm CI is green on the new migration, then step 1 (pin Graph version) and step 4 (platform-facebook OAuth + /me/accounts) once the user supplies the Meta app id/secret and a test Page (K-027).

Done since: step 4 adapter code (fake-response tests only). Next: user supplies Meta app id/secret, Graph version and a test Page; then wire env (META_APP_ID, META_APP_SECRET, META_GRAPH_API_VERSION), the connect/callback routes (state check, encrypt tokens with AAD = row id), the data-deletion callback (step 5), and the live text-post test (step 6).

Done since: connect flow, Connections page, data-deletion callback (see PROJECT_STATUS). Next: user creates the Meta app, sets the four variables on Railway, adds the redirect + deletion URLs in Meta; then step 6 live test (connect, list Pages, one text post) with results recorded with date/version. Still to build: privacy policy page, a publish action (M3), reconnect/health-check job.

## Update 2026-12-14 (Checkpoint 06)
Privacy page and docs/META_APP_SETUP.md done. Next: user follows META_APP_SETUP.md and reports; then step 6 live test (connect, list Pages, one text post), recorded with date/version. Still to build: reconnect/health-check job; M3 publish action only after the live test. Re-run the DB-backed tests with DATABASE_URL (skipped in this session).
