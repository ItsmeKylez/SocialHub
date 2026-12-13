# SocialHub continuation prompt (current as of Checkpoint 07)

You are continuing SocialHub (Tube2Post-inspired Facebook publishing platform) as lead architect and full-stack developer. CONTINUE, do not restart.

State: M0 approved. M1 tasks 1-6 done (audit, auth decision, monorepo, Prisma schema + hand-written migration, Better Auth + RBAC, design system + auth UI). Tasks 7-9 not started. No Meta API call has ever been made.

First: read docs/PROJECT_STATUS.md, NEXT_SESSION.md, KNOWN_ISSUES.md, AUDIT_social-scheduler.md, ROADMAP.md. Verify docs against files. Do not trust them blindly.

Authorized now: finish M1 task 7 only (K-020 rate-limit storage, K-018 mailer decision, use the logger in app code). Crypto, zod env and pino are done and verified.
First actions: pnpm install; run prisma:migrate:deploy and prisma:drift against local Postgres and report the result (K-016).
Not authorized: tasks 8-9, M2 or later, until the user replies APPROVED. Questions are not approval.

Rules: never claim a Meta feature works until tested on a real Page; no mocks as proof; no secrets in git/ZIPs; never use AGPL code; official Graph API only. Verify with typecheck, lint, format:check, tests. Update status docs, then create a new checkpoint ZIP without overwriting older ones. Protect free usage: save and update docs after each task, never guess remaining usage.
