# SocialHub — Milestone Roadmap

Date: 2026-12-13 · Rule: one milestone at a time. Only the user's reply `APPROVED` starts the next one. Every milestone ends with: saved project, tests run, docs updated, ZIP backup, continuation prompt, report, stop.

## M0 — Research and foundation planning (this milestone)
Deliverables: RESEARCH, FEATURE_MATRIX, ARCHITECTURE, API_PERMISSIONS, PROJECT_STATUS, NEXT_SESSION (+ ROADMAP, CHANGELOG, KNOWN_ISSUES, CONTINUATION_PROMPT). Tests: none applicable (docs only). **Exit:** user approval.

## M1 — Project foundation
Scope: monorepo init; audit `social-scheduler` code and decide what (if anything) to borrow; Prisma schema v1 + first migration; auth (library chosen here); org/membership/RBAC; dashboard shell and design system; env config; structured logging; Railway deploy of `web` + Postgres (+ Redis, worker skeleton).
Before coding: user creates (or confirms) a Meta developer app and a test Page — not required to finish M1, required for M2.
Tests: unit (config, crypto, RBAC), integration (DB), e2e (login, shell), deployment smoke test on Railway.
Exit: deployable app, green CI, docs updated.

## M2 — Facebook integration
Scope: Facebook Login for Business, account + Page discovery, encrypted tokens, health/permission checks, reconnect, removal + data-deletion callback, one basic text post to a test Page; confirm `publish_video`, token lifetimes, Graph version.
Tests: unit/integration + **live test on a real test Page** (recorded with date/version).
Meta work started in parallel: privacy policy, data-deletion URL, App Review materials drafted.

## M3 — Publishing engine
Scope: text, link, photo, multi-photo, video (resumable), multi-Page, drafts, scheduler/calendar, queue, logs, retries, duplicate prevention; own vs native scheduling decision; Reels basic path.
Tests: idempotency under concurrency, retry classification, timezone math, live tests per format.

## M4 — Carousel publishing engine
Scope: **experiments first** (H1/H2/H3 from RESEARCH.md §3.2) on a real Page, written up before any UI. Then build what works: photo carousel, video carousel (if possible), mixed, CTA, Stories, Instant Experience (if possible), editor, preview, validation. Anything proven unsupported is reclassified (class 3 or 4) and the UI says so.
Tests: live tests required before any "works" claim.

## M5 — Bulk publisher and Media Studio
Scope: bulk upload/CSV, per-item config, progress, per-item retry; media library; sharp/FFmpeg jobs; thumbnails, watermarks; remote import with SSRF guard; storage integration.
Tests: SSRF suite, FFmpeg golden-file tests, bulk failure/retry.

## M6 — Post manager, automation, analytics
Scope: post manager (search/filter/edit/delete/clone), comment auto-reply via webhooks, notifications, insights and exportable reports, real data only.
Tests: webhook signature/dedup, rule engine, analytics mapping against real insights.

## M7 — Advanced features
Scope: AI Studio (provider-swappable captions, translation, transcription, subtitles; dubbing if practical), advanced media, **research then decide** on Live Studio and Instagram/other adapters.

## M8 — Production readiness
Scope: full test pass, security review, performance, load of queues, Railway production config, runbooks, feature-parity audit against FEATURE_MATRIX, Meta App Review status report, final ZIP.

## Checkpoint cadence inside each milestone
Small tasks; `PROJECT_STATUS.md` + `NEXT_SESSION.md` updated after every meaningful task; ZIP `SocialHub_Mx_Checkpoint_NN.zip` before risky changes. Reports are never batched until the end.
