# SocialHub

Professional social media publishing platform. Facebook Pages first; platform adapters keep the door open for others. Commercial SaaS, in development.

**Status:** M1 (foundation) code complete and verified locally; M2 (platform connections) research only. No social-media features exist yet. See `docs/PROJECT_STATUS.md`.

## Layout

- `apps/` — deployables (`web` Next.js app, `worker` BullMQ worker)
- `packages/shared` — env validation and logging
- `packages/auth`, `packages/crypto` — Better Auth + RBAC, AES-256-GCM helpers
- `packages/platform-core` — adapter interface and error taxonomy (placeholder, M2)
- `packages/platform-facebook` — Graph API client and publish flows (placeholder, M2+)
- `packages/db` — Prisma schema and migrations
- `docs/` — research, architecture, audit, roadmap, status files

## Requirements

Node >= 22, pnpm 12 (`packageManager` field).

## Commands

```
pnpm install
pnpm typecheck   # tsc in every package
pnpm lint
pnpm format:check
pnpm test        # vitest (DB/Redis tests need DATABASE_URL / REDIS_URL, see .env.example)
pnpm test:e2e    # Playwright (needs a production build and env vars)
```

## Rules

Official Meta Graph API only. No AGPL code. No secrets in git (`.env` is ignored; only `.env.example` is tracked).
