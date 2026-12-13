# SocialHub — Architecture (M0 proposal)

Date: 2026-12-13 · Status: **proposal for approval; nothing built.** Stack follows the master prompt. Only deviations are noted and justified.

## 1. Decisions in plain language

| # | Decision | Why |
|---|---|---|
| D1 | Build from scratch, pnpm monorepo. **M1 audit result:** social-scheduler is a pattern reference only; no code is copied (single-tenant, unproven against real Meta, duplicate-post risk in its retry path; see AUDIT_social-scheduler.md). Awaiting user confirmation. | Closest stack match, but only 2 commits and unaudited. AGPL (Postly) is avoided to keep the SaaS code proprietary. Browser automation (meta-scheduler) is rejected. |
| D2 | Long-running **worker service with BullMQ + Redis** (not DB-polling cron) | Railway runs always-on services, and video upload/FFmpeg jobs outlast serverless limits. Keep a DB-level guard (unique keys) as well, so Redis loss cannot cause duplicate posts. |
| D3 | Own scheduling by default; Meta's native scheduling as an optional per-target mode | Own scheduling gives full control (timezones, retries, edits). Native scheduling (10 min–30 days) keeps posts alive if we are down, but cannot be changed as freely. Decide per format in M3. |
| D4 | Platform adapter interface; Facebook is the first adapter | Spec requires adding platforms without rebuilding. |
| D5 | Official Graph API only | Spec requirement; keeps ToS-safe. |
| D6 | Media upload straight to S3-compatible storage by presigned URL; worker pulls from storage | App server never proxies large files. |
| D7 | **Better Auth** (provisional, M1 task 2) | Sources checked 2026-12-13: Auth.js has been in security-only maintenance under the Better Auth team since Sept 2025, its v5 stayed in beta, and the Better Auth team recommends itself for new projects; Better Auth supports Next 16 and Prisma 7 (peer deps checked). Trade-off: young library, opinionated; Auth.js's stateless sessions are not needed. User can overrule before task 5. |
| D8 | Pinned toolchain (M1 task 3): TypeScript 6.0.x (typescript-eslint supports <6.1; TS 7 is `latest` but unsupported by it), Prisma 7.10.x (8.0 is only a release candidate), Node 22, pnpm 12 | Avoid pre-release and unsupported combinations. |

## 2. Services (Railway)

```
                 ┌────────────────────────────┐
 Browser ───────►│ web (Next.js, TS)           │──► PostgreSQL (Prisma)
                 │ UI + API route handlers     │──► Redis (BullMQ producer, rate limits)
                 └────────────┬───────────────┘
                              │ presigned PUT                     
                              ▼                                    
                 S3-compatible bucket  ◄───────────────┐
                              ▲                        │ read/write media
                 ┌────────────┴───────────────┐        │
                 │ worker (Node, TS, FFmpeg)   │────────┘
                 │ BullMQ consumers:           │──► Meta Graph API (rupload / graph / graph-video)
                 │ publish, media, token,      │
                 │ automation, analytics       │
                 └─────────────────────────────┘
 Meta ── webhooks ──► web /api/webhooks/meta  ──► queue
```
Services: `web`, `worker` (Docker image with FFmpeg), Postgres, Redis, bucket. A single repo, two deployables. Railway specifics (bucket product vs. external R2/S3, build config) are verified in M1, not assumed.

## 3. Repository layout (proposed)
```
apps/web        Next.js (App Router), TS, Tailwind, shadcn/ui
apps/worker     BullMQ consumers, FFmpeg
packages/db     Prisma schema, migrations, seed
packages/platform-core    adapter interface, shared types, error taxonomy
packages/platform-facebook  Graph client, OAuth, publish flows, format specs, validators
packages/shared  logging (pino), config (zod env), crypto (AES-256-GCM), ssrf guard
tests/          vitest (unit/integration), playwright (e2e)
docs/           the markdown deliverables
```

## 4. Platform adapter contract
```ts
interface PlatformAdapter {
  id: 'facebook' | string
  connect(): OAuthStart / handleCallback()        // account + page discovery
  refresh(connection): TokenHealth                // permission + expiry check
  validate(post: PostDraft, target): ValidationResult   // format rules BEFORE any API call
  publish(job: PublishJob): PublishResult         // idempotent; returns external ids
  status(externalId): RemoteStatus                // read-back for reconciliation
  delete?/edit?/insights?/comments? optional capabilities
  capabilities(): CapabilityMap                   // drives UI: what is available per target
}
```
Capabilities are reported honestly per Page (for example "carousel: untested") so the UI never shows a working button for something unverified.

## 5. Publishing pipeline and idempotency
1. User creates a `Post` with one or more `PostTarget` (one per Page), each with a format.
2. `validate()` runs in the API and again in the worker.
3. A `PublishJob` row is created with a **unique key** (`postTargetId + attemptGroup`) and a BullMQ job with the same id.
4. Worker claims the row atomically (`PENDING → PROCESSING`), calls the adapter, stores external ids at each step (upload session id, container/video id, post id) so a restart **resumes instead of repeating**.
5. On an ambiguous result (timeout), the worker **reads back** from Meta before retrying. A publish is never re-sent while its previous outcome is unknown.
6. Retry policy by cause: invalid media → fail now; token dead → mark connection broken, pause that account's queue; transient/rate limit (80001, 5xx) → backoff; Reels cap → defer until the window frees.
7. Every attempt is appended to `PublishAttempt` (request summary, response, error code). Tokens and secrets are never logged.

## 6. Data model (outline; refined in M1)
Entities from the master prompt, kept deliberately small:

- `User`, `Organization`, `Membership(role)` — roles: owner, admin, editor, viewer.
- `SocialAccount` (provider user), `SocialPage` (the publishing target), `OAuthConnection` (encrypted tokens, scopes granted, expiry, health, last_checked).
- `MediaAsset` (storage key, type, size, dimensions, duration, checksum, source), `MediaJob` (op, params, status).
- `Post` (type, text, link, status, created_by), `PostCard` (position, media, headline, description, link, cta), `PostTarget` (page, format, status, scheduled_at, tz, external_ids).
- `PublishJob`, `PublishAttempt`.
- `Schedule` (recurrence rule, timezone).
- `AutomationRule`, `AutomationExecution`.
- `AnalyticsSnapshot` (page/post metrics fetched from Meta; never synthetic).
- `Notification`, `AuditLog`, `WebhookEvent` (raw, dedup key).

Indexes/constraints: unique (`PostTarget.id`,`PublishJob.key`); index `PostTarget(status, scheduled_at)`; unique (`SocialPage.provider_page_id`, `organization_id`); `WebhookEvent` unique dedup hash; all tenant tables carry `organization_id` and every query is scoped by it.

## 7. Security design
- OAuth `state` generated per attempt, stored server-side with TTL, single use.
- Tokens encrypted at rest with AES-256-GCM; key from environment; envelope with key id to allow rotation. Never returned to the browser, never logged.
- Sessions: httpOnly, secure, SameSite cookies; CSRF protection on mutating routes that use cookies.
- Zod validation on every API boundary; centralized error mapper; structured pino logs with request ids and redaction.
- Rate limiting (Redis) per user/IP on auth and publish endpoints.
- RBAC checks in a single policy layer; audit log for connect/disconnect, publish, delete, role changes.
- Secure uploads: size and type limits, content sniffing, presigned URLs scoped to key and content type, virus-scan hook point (not implemented in M1).
- **SSRF guard** for remote imports: only http/https; resolve DNS then connect to the resolved IP; block private, loopback, link-local, and metadata ranges (IPv4 and IPv6) on every redirect hop; cap redirects, size, time; no credentials in URLs.
- Remote import scope: direct file URLs and the user's own storage. **No scraping of third-party video sites** (their terms; also Tube2Post's own terms warn about this).
- Secrets only in Railway/environment variables; `.env*` is git-ignored and excluded from every ZIP.

## 8. Media pipeline
Upload (presigned) → `MediaAsset` → inspect with ffprobe → optional `MediaJob` (resize, transcode H.264/AAC, trim, thumbnail, watermark) → output stored as a new asset → publishing uses the asset's storage URL or streams it to Meta's resumable endpoint. FFmpeg runs only in the worker; per-job CPU/time limits; temp files cleaned. Reels input is normalized to Meta's specs (9:16, ≥540×960).

## 9. Testing strategy
- **Unit (Vitest):** validators, format rules, crypto, SSRF guard, scheduling math, retry classifier.
- **Integration (Vitest + real Postgres/Redis in CI):** repositories, job lifecycle, idempotency under concurrent claims.
- **E2E (Playwright):** auth, composer, calendar, error states, responsive layouts.
- **Adapter contract tests with a recorded-fixture Meta stub** — labelled as stubs and **never** counted as proof that publishing works.
- **Live tests** (manual or gated CI) against a real test Page with real Meta credentials; results recorded with date, Graph version, Page id. Only these can move a feature to "Implemented and tested".

## 10. UI direction
Dark premium SaaS per the master prompt (#09090B background, #101014 / #141419 / #191920 surfaces, #8B5CF6 / #A78BFA accents), shadcn/ui, responsive sidebar, account switcher, loading/empty/error/success states. Every visible control is wired or explicitly marked unavailable (driven by `capabilities()`).

## 11. Risks
1. Carousel/CTA/Instant Experience mechanisms unknown (see RESEARCH.md §3.2). 2. App Review and Business Verification timelines are outside our control. 3. Reels cap (30 API-published Reels per rolling 24 h; whether it is per Page or per app is unconfirmed) limits bulk Reels. 4. Meta docs and Graph versions change; pin versions and re-verify. 5. Free Claude usage limits — mitigated by small milestones, status files and ZIP checkpoints.

## Decisions added in M1 task 7
| ID | Decision | Status |
|---|---|---|
| D8 | **Mailer:** use an HTTP e-mail API (Resend recommended; Postmark equivalent) rather than SMTP, behind a small `Mailer` interface in its own package so it can be swapped or faked. Needed for verification, password reset and invitations. NOT implemented; e-mail verification stays off until it is (K-018). | Provisional, user may choose another provider |
| D9 | **Rate limiting:** keep Better Auth's in-memory limiter while the web service runs as ONE instance. Before scaling to several instances, move storage to Redis (arrives with the worker/Redis service) or a database table. A DB table would need a hand-written migration, which we avoid until `prisma:drift` works (K-016). | Deferred on purpose (K-020) |
| D10 | **Secrets at rest:** `packages/crypto` AES-256-GCM, key `TOKEN_ENCRYPTION_KEY` (base64, 32 bytes), ciphertext bound to its row id via AAD; format `v1.iv.tag.ct` allows future key rotation. | Implemented, tested |
| D11 | Worker runs TypeScript via `tsx` (no separate build step) because workspace packages ship TS source. Revisit with a compiled build or Docker image when FFmpeg is added (M5). | Provisional |
