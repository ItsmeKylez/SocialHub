# Deploying SocialHub web to Railway

Scope: `web`, `worker` (skeleton), PostgreSQL and Redis. No storage and no Meta/Facebook features exist; the worker only answers a `ping` test job.
Config as code: `railway.json` (build `pnpm build`, pre-deploy `pnpm db:migrate`, start `pnpm start`, health check `/api/health`).

## Steps (you do these in Railway; I cannot deploy from the sandbox)
1. Push the repo to GitHub (the ZIP is not a repo; `*.zip`, `.env` are git-ignored).
2. Railway: New Project -> Deploy from GitHub repo. Add a **PostgreSQL** service to the same project.
3. On the web service set Variables:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}` (reference variable; use the service name you see)
   - `BETTER_AUTH_SECRET` = output of `openssl rand -base64 32` (at least 32 chars; keep it stable, changing it logs everyone out)
   - `BETTER_AUTH_URL` = `https://${{RAILWAY_PUBLIC_DOMAIN}}` (or your custom domain: exact https origin, no trailing slash)
   - `NODE_ENV` = `production` (Railway usually sets it at runtime; do NOT set it as a build variable or devDependencies such as the prisma CLI are not installed)
   - optional: `LOG_LEVEL=info`
4. Web service -> Settings -> Networking -> Generate Domain. If you change the domain, update BETTER_AUTH_URL and redeploy, or sign-in fails with 403 (origin check).
5. Deploy. Build runs `prisma generate` + `next build`; pre-deploy runs `prisma migrate deploy`; the health check hits `/api/health`.

## Verified in the sandbox (2026-12-13, clean copy of the repo)
`pnpm install --frozen-lockfile`, `pnpm build`, init migration on an empty PostgreSQL 16, `pnpm start` with `PORT=4000` and `NODE_ENV=production`: `/api/health` 200, sign-up 200 + session cookie, get-session returns the session, `/sign-in` 200, `/dashboard` redirects when signed out. Missing `DATABASE_URL` gives a clear "Invalid environment configuration" error and no secret values.

## NOT verified (cannot be tested from the sandbox)
- Railway's builder (Railpack) honouring `packageManager: pnpm@12.29.0`, Node >= 22 and `railway.json`. If it picks the wrong Node/pnpm, set versions explicitly or add a Dockerfile.
- `prisma generate` and `prisma migrate deploy` with real engine downloads (sandbox blocks binaries.prisma.sh; generate was bypassed and the migration SQL applied with psql). The migration was hand-written and `prisma:drift` has never run (K-016): if `migrate deploy` complains, fix the migration before real data exists.
- Pre-deploy needing the prisma CLI and `dotenv` (devDependencies) at deploy time. If it fails with "prisma: not found", move `prisma` and `dotenv` to `dependencies` in packages/db.
- Multi-instance behaviour: rate limiting is in memory (K-020); keep one instance.
- E-mail verification/password reset do not exist (K-018): do not announce publicly.

## Troubleshooting
- Build fails on prisma generate -> check build logs for network errors.
- Health check fails -> Deploy logs; usually a missing variable (the error lists names only).
- Sign-in 403 / "Invalid origin" -> BETTER_AUTH_URL does not exactly match the public URL.
- 500 on first request -> migrations did not run; check pre-deploy logs.

## Worker + Redis (added in task 9)
1. In the same Railway project add a **Redis** service.
2. Add a second service from the SAME GitHub repo, name it `worker`. Settings -> Config-as-code path: `railway.worker.json`. Do not give it a public domain.
3. Worker variables: `REDIS_URL` = `${{Redis.REDIS_URL}}` (use your Redis service name). `LOG_LEVEL` optional. No database or auth secrets needed yet.
4. Health check is `/health` on Railway's `PORT`; it returns 200 only while Redis answers PING. Logs should show `worker started`.

Verified in the sandbox with a real local Redis: queue round trip (2 integration tests, unknown jobs fail loudly), the worker process starts, `/health` 200, processes a `ping` job sent from a separate process and returns `{"pong":true}`, exits on SIGTERM, refuses to start without `REDIS_URL`.
NOT verified: Railway's builder/Railpack for this second service; `tsx` running TypeScript in Railway's runtime; Redis TLS (`rediss://`) or Railway private-network DNS; behaviour when Redis restarts mid-job.

## Facebook connection variables (added in M2)
Set on the **web** service (all four, or the Connections page says "Not configured"):
- `TOKEN_ENCRYPTION_KEY` = base64 of 32 random bytes (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`). Losing or changing it makes stored tokens unreadable: users must reconnect.
- `META_APP_ID`, `META_APP_SECRET`, `META_GRAPH_API_VERSION` (e.g. `v25.0`) from the Meta app dashboard.

In the Meta app settings add:
- Valid OAuth redirect URI: `<BETTER_AUTH_URL>/api/connections/facebook/callback` (exact match, https).
- Data deletion request URL: `<BETTER_AUTH_URL>/api/facebook/data-deletion`.
- A privacy policy URL (Meta requires one; the app does not have a privacy policy page yet).
