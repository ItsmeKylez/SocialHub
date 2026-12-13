# Code audit — Paulorabeloo/social-scheduler

Date: 2026-12-13 · Milestone: M1, task 1 · Commit audited: `515a1fb` (2026-08-13), shallow clone of `main`
License: **MIT, Copyright (c) 2026 Paulo Rabelo** [Verified: LICENSE file in repo]. Reuse is allowed if the notice is kept.

## Method and limits
Cloned and read source. **Not done:** code was not installed, built, or run; no tests were run; no Meta call was made.
**Read in full:** `packages/meta/src/{crypto,token-bundle,errors,oauth,client}.ts`, `publish/facebook.ts`, `apps/web/src/services/publisher.service.ts`, `lib/server/kv.ts`, `tests-e2e/CONTRACT-ISSUES.md` (first part).
**Skimmed or only grepped:** schema (model list), `oauth.service.ts` (state handling), `handler.ts` (roles), repo tree.
**Not read:** `instagram.ts`, `apps/worker/*`, `token-refresh.service.ts`, `r2.ts`/presign routes, `specs.ts`, UI components, e2e specs. Conclusions about those are unknown.

## Repo facts [Verified]
- 2 commits, one author, 212 files. pnpm monorepo: `apps/web` (Next.js), `apps/worker` (BullMQ), `packages/{db,meta,queue}`, `tests-e2e`.
- UI text, comments and routes are in **Portuguese**.
- Targets **Instagram and Facebook** for a **single organization** (comments mention "9 accounts"). Written for serverless (Vercel + external cron every minute); the BullMQ worker is the older path and the web app's `publisher.service.ts` replaced it.
- **No unit tests exist.** Only Playwright e2e that runs against `graph-api-mock.ts` (a mock of Meta). Nothing in the repo proves publishing works against real Meta.
- Its own QA file `tests-e2e/CONTRACT-ISSUES.md` lists 9 "breaking" frontend/backend contract mismatches (dated 2026-07-23, before the last commit). **Not checked whether they were fixed.**

## What the code actually does (checked against the README claims listed in RESEARCH.md §2.1)
| Claim | Verdict | Evidence |
|---|---|---|
| Tokens AES-256-GCM | **Confirmed** | `crypto.ts`: random 12-byte nonce, 16-byte tag, key length check, error text excludes the key. **Gap:** no key id, so no rotation. |
| OAuth state in a TTL table, single use | **Confirmed** | `kv.ts` + `oauth.service.ts`: `randomUUID()` state, 10 min TTL, `kvGetDel` deletes on read. |
| Idempotent claiming of due rows | **Confirmed, partial** | `updateMany({id, status:'PENDING'} → PROCESSING)` is an atomic claim. Stale `PROCESSING` rows are reset after 10 min. |
| Retry policy separating causes | **Partial** | Distinguishes token error, rejected media, container timeout, other (3 tries: 1/5/15 min). No rate-limit class (code 80001), no Reels-cap deferral, **no handling of ambiguous outcomes**. |
| Graph client safety | **Confirmed, good** | Token in `Authorization: Bearer` header, never in URL; Zod check on every 2xx; sanitized request summary (param names only); 30 s timeout. |
| Per-format validation | Exists (`validateFormatMedia`); contents not read | |
| Presigned uploads, roles | Exist; roles are only `ADMIN`/`EDITOR` on a `User` row, **no organization model** | schema has no tenant ("Brand" is a filter field, per the schema comment) |

## Defects and gaps relevant to SocialHub
1. **Duplicate-post risk (serious).** `GraphApiClient` turns a network timeout into `MetaApiError(httpStatus 0)`; the publisher treats it like any error and retries in 1 min. `platformPostId` is saved only after success, and the stale-reclaim also resets to PENDING. If Meta accepted the post but the response was lost, the retry publishes again. No read-back. This is exactly what our D2/§5 forbids.
2. **Multi-photo flow** uploads photos one by one, so a retry re-uploads all photos and leaves orphans. It also does not use `temporary=true` / `unpublished_content_type=SCHEDULED` that RESEARCH.md §3.1 says scheduled multi-photo needs (moot today because it publishes directly).
3. **"Reels" on Facebook is a plain `/videos` post.** The code comment admits the Reels API is not used. Not a Reels implementation.
4. **Scheduling window comment says ~75 days** and is marked "verify"; our M0 read of Meta docs says 10 min–30 days. Unresolved discrepancy (K-013).
5. **Single-tenant.** No organization, membership or org-scoped queries. Not usable as a SaaS data model.
6. **OAuth uses the classic login dialog** with IG and `business_management` scopes, not Facebook Login for Business configuration; scope list is wider than we need.
7. **Long-lived user token stored in every Page's token bundle** (duplicated across Pages). Acceptable for them; we will store it once per connection.
8. **No SSRF protection**, no remote import, no FFmpeg, no carousel-with-links, CTA, Stories-for-Pages, comments, insights.
9. **Public bucket assumed** (Instagram needs public URLs). We target Facebook only and use presigned URLs.
10. No Redis-backed rate limiting; no audit of dependency vulnerabilities (not run).

## Verdict
**Do not fork. Do not copy files wholesale.** The repo is a useful, readable reference for patterns, but it is unproven (never run against real Meta in evidence we can see), single-tenant, serverless-oriented, and has the duplicate-post defect in its core path.

| Piece | Decision |
|---|---|
| Graph client design (header token, Zod gate, sanitized summaries, timeout) | **Re-implement** in `packages/platform-facebook` following the same ideas; add retry/ambiguity classification. |
| AES-256-GCM token crypto | **Re-implement** (≈60 lines) with a key-id prefix for rotation. Same standard algorithm; no code dependency. |
| OAuth state single-use pattern | **Re-implement** (Postgres table, `DELETE … RETURNING`). Pattern is generic. |
| Atomic claim via conditional update | **Re-implement** with unique job keys and read-back-before-retry. |
| Prisma schema, publisher, UI, e2e mock | **Do not use.** Different tenancy and design. |
| e2e idea: contract tests | Keep the idea; our stubs stay labeled as stubs. |

If any of its actual code is later pasted in, it goes into `THIRD_PARTY_NOTICES.md` with the MIT notice. As of now **no code has been copied**, so no notice is needed yet.

## One more data point
It uses **Better Auth** with a custom role field, and Next.js 15. That shows Better Auth works with this stack; it is not evidence about quality. D7 (auth library) is still open.
