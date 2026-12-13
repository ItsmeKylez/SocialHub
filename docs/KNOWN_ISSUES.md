# SocialHub — Known Issues and Open Research

Last updated: 2026-12-14

| ID | Issue | Impact | Planned resolution |
|---|---|---|---|
| K-001 | Mechanism behind Tube2Post "Video Carousel (PE)" / "Photo Carousel (PE)" is not public; meaning of "PE" unknown | Highest-priority feature may be unsupported by public APIs | M4 experiments H1/H2/H3 on a real Page (RESEARCH.md §3.2) |
| K-002 | Organic `child_attachments` carousel: reference page is old; behaviour on current Graph versions not confirmed | Photo carousel may fail or need different params | Test in M4 |
| K-003 | Organic CTA on video/photo posts unconfirmed | CTA features may need ads infrastructure | Test in M4 |
| K-004 | Instant Experience likely tied to ads surfaces | May be class 3/4 | Research in M4 |
| K-005 | `publish_video` requirement inconsistent between Meta docs | Wrong permission set in App Review | Verify in M2/M3 |
| K-006 | Reels cap documented as 30 API posts per rolling 24 h; scope (per Page vs per app) not confirmed | Bulk Reels design | Confirm in M3 |
| K-007 | Reel scheduling parameter not captured | Scheduling Reels | Confirm in M3/M4 |
| K-008 | graphpost and the original meta-scheduler repo pages could not be opened; findings are secondhand/via a fork | Candidate assessment less certain | Low impact; neither is planned as a foundation |
| K-009 | Tube2Post's logged-in dashboard not inspected | Feature parity details (UI, limits, bulk behaviour) unknown | User may share screenshots or a walkthrough |
| K-010 | Live Video API, Instagram publishing, crossposting guide, Page/app-level rate limits not researched | Gaps for M7 and rate-limit design | M2 (rate limits), M7 (live, IG) |
| K-011 | `social-scheduler` README claims untested; only 2 commits | Borrowed code could be unreliable | **Resolved 2026-12-13:** audited (AUDIT_social-scheduler.md). Crypto/state/claim claims confirmed in code; duplicate-post defect and single-tenancy found; decision: copy no code. |
| K-012 | Meta App Review/Business Verification lead times unknown | Public launch timing | Start paperwork during M2 |
| K-013 | Meta native scheduling window: M0 read says 10 min–30 days; social-scheduler code comment says ~75 days (marked "verify" by its author) | Wrong limit would break scheduling validation | Confirm on current Meta docs/real Page in M3 |
| K-014 | social-scheduler's own QA file lists 9 breaking frontend/backend mismatches; not checked whether fixed | Does not affect us (no code copied) | None |
| K-015 | Prisma `latest` npm tag is an 8.0 release candidate; we pin 7.10.x. TypeScript 7 exists but `typescript-eslint` does not support it yet | Upgrading later needs a compatibility check | Re-check at M8 |
| K-016 | **RESOLVED 2026-12-14:** GitHub CI run #1 (commit fca2a89, green, 1m 43s) ran real `pnpm db:migrate` and `prisma:drift` on PostgreSQL 16 with no drift; web and Postgres also deployed on Railway | None | None |
| K-017 | Auth tables generated with Better Auth CLI 1.7.30 `auth generate`; the older `@better-auth/cli` package is deprecated | Schema could change on library upgrade | Re-run `npx auth@latest generate` and diff on every better-auth upgrade |
| K-018 | Email verification, password reset and invitation e-mails are NOT enabled: no mail provider exists yet. Accounts are usable immediately after sign-up. | Unverified e-mail addresses; invitations can be created but not delivered | Provider decision D8 (Resend, provisional); implement mailer + enable `requireEmailVerification` before any public use (M8 at latest) |
| K-019 | `socialPage`, `post`, `media` permissions are policy only; nothing enforces them until M2+ feature code calls `can()` | None today (features do not exist) | Enforce in each feature's API; add a test per endpoint |
| K-020 | Better Auth's built-in rate limiter is active in production mode (observed: sign-in limited to 3 attempts per 10 s, then HTTP 429 with a clear message) but uses in-memory storage | Limits are per server instance and reset on restart; not enough once there are several web instances | Deferred by decision D9: single instance until Redis exists |
| K-021 | PARTLY RESOLVED: Playwright e2e now in repo (5 tests, Chromium only, 3 clean local runs). CI workflow not yet executed on GitHub; no other browsers; no accessibility audit | Regressions in other browsers undetected | Run CI once on GitHub; add axe/Firefox later |
| K-022 | Members table scrolls inside its card on very narrow screens (Role column partly hidden at 390 px) | Minor mobile polish | Task 6 follow-up or later |
| K-023 | No role-change, invite or remove-member UI; `can()` is not yet used by any UI because no permission-gated action exists | By design for now | Add with the mailer (K-018) |

| K-024 | RESOLVED 2026-12-13: task 7 code verified after network returned (typecheck, lint, format, 28 tests, build) | None | None |
| K-025 | Graph API version not pinned: Meta pages disagree (v25.0 'latest' vs v25-v27 examples seen in M0) and fetch returned stored copies | Wrong version could break calls or hit deprecation | Read the version in the user's App Dashboard; pin it in env as `META_GRAPH_API_VERSION` |
| K-026 | Page-token lifetime is described inconsistently by two Meta pages | Reconnect logic may be wrong | Test with a real Page and record dates; keep health check + reconnect regardless |
| K-027 | M2 live test is BLOCKED: no Meta developer app / test Page from the user (open decision 3) | Cannot claim any Facebook feature works | User supplies app id, app secret, a test Page they admin; add redirect URI + data-deletion URL in the app |

| K-028 | Railway free plan refused a Railway-hosted Redis (resource limit). Worker uses an external Redis Cloud free database via `REDIS_URL` (set in Railway only, never in git) | Free-tier limits (30 MB); external latency; plan may change | Revisit when upgrading Railway or when background jobs matter (M3) |

| K-029 | Unknown whether the user's new Meta app offers "Facebook Login" or only "Facebook Login for Business"; the connect flow was written for classic OAuth | Flow may need a `config_id` for Business login | Ask the user which they see in META_APP_SETUP.md step 2 |
| K-030 | `/privacy` text is a draft written by Claude, not legal review | Meta/App Review or law may require more | Review before any public launch |
