# SocialHub — M0 Research Report

Date: 2026-12-13 · Milestone: M0 (Research and Foundation Planning) · Status: awaiting user approval

How to read this: every finding carries a confidence tag.
- **[Verified]** — read directly on the primary source (Tube2Post site, Meta docs, the repo page) in this session.
- **[Secondhand]** — reported by a third party (blog, issue, fork); not confirmed on the primary source.
- **[Unknown]** — could not be determined from public sources; needs an experiment with a real Page.

No code was written and no API call was made in M0. Nothing here has been tested against Meta.

---

## 1. Tube2Post — what is publicly visible

Sources: tube2post.cc home, /price.html, /contact.html, /terms.html, /privacy.html. The logged-in dashboard ("Old UI Log In" is offered too) was NOT inspected, so UI details and any feature not named on public pages are unknown.

### 1.1 Feature inventory by plan [Verified: tube2post.cc/price.html]

| Plan | Price | Facebook accounts | Features named |
|---|---|---|---|
| Standard | $3/mo | 20 | Unlimited Pages, Share Link, Post Text, Post Photo, Post Video, Post Video Carousel, Post Photo Carousel, Auto Reply Comments (3 rules) |
| Advance | $4/mo | 40 | + Clone Videos, Delete Posts, Post Reels, Post Video CTA, Post Photo CTA, Post Instant Experience, Post Photos in Bulk, Post Stories, Auto Reply (4 rules) |
| Professional | $5/mo | 60 | + Live Stream (10/day, 1 at a time, 2 Pages per stream, 2 h, 480p), Custom Watermark, Edit Photo, Auto Reply (5 rules) |
| Business | $10/mo | 120 | + Edit Video, Live Stream (20/day, 2 at a time, 4 Pages, 4 h, 720p), AI Translate & Dub (100 min/mo), Auto Reply (10 rules) |
| Enterprise | $20/mo | 250 | + Live Stream (30/day, 3 at a time, 6 Pages, 6 h, 1080p), AI Translate & Dub (200 min/mo), Auto Reply (20 rules) |
| VIP | $200/mo | Unlimited | + unlimited live streams, 8 h, Dedicated Server, AI Translate & Dub (1000 min/mo), unlimited rules |

AI Translate & Dub top-ups: $3 per 150 minutes (Business plan or higher).

### 1.2 Positioning claims [Verified: home page]
- "Official Facebook Graph API Integration"; OAuth 2.0; never sees passwords.
- Cross-publish videos, carousels, Reels, Stories to multiple Pages in one action.
- "Direct Cloud-to-Cloud Syndication": videos delivered to Facebook without passing through the user's computer.
- "Carousel (PE)" is described as a "high-converting PE format"; the meaning of "PE" is **not defined anywhere public** [Unknown].
- A Telegram group description calls it "An online tool to post video carousel (PE), video, photo, link and text to Facebook page, groups and account" [Secondhand]. Group/profile posting is outside the SocialHub spec (Pages only) and is not researched.

### 1.3 Gaps between the user's spec and Tube2Post's public inventory
The following spec features are NOT visible on Tube2Post's public pages: scheduling calendar, queue, recurring schedules, analytics, dashboard statistics, media library, CSV import, AI captions/subtitles. They remain in scope because the user asked for them, but "parity with Tube2Post" cannot be claimed for them. Tube2Post features with no counterpart in the spec so far: Clone Videos, Instant Experience, Auto Reply rule limits per plan, Live Stream limits.

### 1.4 Terms-of-service notes [Verified: terms.html]
Tube2Post tells users to follow Facebook's terms and the rules of any website a video URL comes from, and says features may change as Facebook's APIs change. SocialHub should do the same, and should NOT build scrapers for third-party sites (see ARCHITECTURE.md, media import).

### 1.5 Legal approach
We reproduce workflows and capabilities, not code, branding, copy, or assets. The name "Tube2Post" is not used in the product.

---

## 2. Open-source candidates

Method: GitHub repo pages fetched where reachable; otherwise search snippets and third-party evaluations. The original `ghassenbrg/graphpost` and `arillera/meta-scheduler` pages could not be opened directly in this session (the fetch tool only opens URLs surfaced by search), so those two rest on secondhand data and a fork.

| | Paulorabeloo/social-scheduler | chentaymane/Postly | ghassenbrg/graphpost | arillera/meta-scheduler |
|---|---|---|---|---|
| License | **MIT** [Verified] | **AGPL-3.0** [Verified] | MIT [Secondhand] | MIT [Secondhand, README of fork says MIT] |
| Stack | Next.js 15, React 19, Tailwind v4, shadcn/ui, Prisma 7, PostgreSQL, S3, Better Auth, Zod, pino, pnpm workspaces [Verified] | Next.js 14, Auth.js, Postgres (Neon), Python worker (Piper/FFmpeg) [Verified] | Python (publisher.py, instagram.py), keyring [Secondhand] | Node ≥18, Playwright [Verified via fork] |
| Facebook approach | Official Graph API, Facebook Login for Business [Verified README] | Official API; Facebook formats: image, carousel, video [Verified README] | Official Meta API: Pages Reels/video/photos [Secondhand] | **Browser automation of Meta Business Suite; no Graph API** [Verified via fork] |
| Maturity | 2 commits, 1 star, 0 forks; last activity Aug 2026 [Verified] | 75 commits, 2 stars, 9 forks [Verified] | Unknown | Fork has 7 commits; original unknown |
| Tests | Playwright e2e suite (README claim; not run) | `npm test` offline regressions (README claim; not run) | Unknown | None seen |
| Scheduling | Postgres-as-queue + 1/min cron tick; BullMQ worker as alternate VPS path [Verified README] | Cron tick endpoint, post slots written a day ahead, idempotent slot keys [Verified README] | FB native schedule + local IG queue [Secondhand] | Schedules inside Business Suite UI |
| Fit with our stack | Very close (differs: serverless-first) | Partial; heavy AI-autopilot focus | Different language | Different approach |

### 2.1 Assessments

**social-scheduler (Paulorabeloo) — best reference, not yet a trusted foundation.** MIT allows reuse with the copyright notice kept. Its README matches our stack and describes several things we need: encrypted tokens (AES-256-GCM), OAuth state in a TTL table, idempotent claiming of due rows, retry policy that separates causes, token-health refresh, per-format validation, presigned S3 uploads, roles. Risks: only two commits by one author, so the code is unproven; README claims were not checked against code; its Facebook formats are not documented in enough detail to know whether it handles link carousels, CTA, or Reels for Pages (it names Reels and Stories generally). It does not do carousel cards with per-card links as far as the README shows. Verdict: audit the code at the start of M1 and borrow audited, attributed modules; do not fork wholesale.

**Postly (chentaymane) — reference only; do not copy code.** AGPL-3.0 means that if we run a modified or derived version as a network service we must publish our corresponding source under AGPL. For a commercial SaaS this is a real constraint. We can read it for ideas (slot keys, catch-up windows, timezone-safe scheduling), but should not paste or port code. Its focus is AI content generation, which is not our core.

**graphpost — compact reference for the official API flows.** Secondhand data only; Python, local tool, not a SaaS. Possibly useful to compare Reels/video upload sequences, but we will implement against Meta's docs directly.

**meta-scheduler — rejected as a foundation.** It drives Meta Business Suite's web composer with Playwright and needs a logged-in browser profile. It sidesteps the Graph API (so no App Review), but it is brittle (UI selectors, macOS-tested only, one run per profile) and automating a logged-in Business Suite session likely conflicts with Meta's terms on automated access (to be checked by the user before any use). It cannot back a multi-tenant SaaS. It is worth knowing about only as evidence that carousel scheduling is something users want.

### 2.2 Other projects seen in search (not evaluated)
Postiz (gitroomhq/postiz-app), TryPost (trypostit/trypost, AGPL-3.0 per its page), CCNDA/social-scheduler. Licenses other than TryPost's were not verified; Postiz's current license should be checked before any consideration.

### 2.3 Recommendation
Build from scratch on the preferred stack, structured as a modular monorepo, and **borrow audited MIT patterns** from social-scheduler where they save time. Do not use AGPL code. Reject browser-automation approaches. Final call is the user's (see NEXT_SESSION.md decisions).

---

## 3. Meta Graph API findings (Pages)

Primary sources: developers.facebook.com Pages API, Video API, Reels, Stories, Page Feed reference, Facebook Login for Business. Docs examples show Graph versions v25.0–v27.0; the exact current version must be pinned in M1. Details and permission matrix: API_PERMISSIONS.md.

### 3.1 Confirmed (documented) publishing paths for Pages
- **Text / link post:** POST `/{page-id}/feed` with `message` and/or `link`. [Verified]
- **Scheduling:** `published=false` + `scheduled_publish_time`; publish time must be between 10 minutes and 30 days from the request. [Verified]
- **Single photo:** POST `/{page-id}/photos` with `url`. [Verified]
- **Multi-photo post:** upload photos unpublished, then POST `/feed` with `attached_media[n]={"media_fbid":...}`; scheduled multi-photo posts need `published=false`, `scheduled_publish_time`, `unpublished_content_type=SCHEDULED`, and photos uploaded with `temporary=true`. [Verified]
- **Video:** Video API, POST `/{page-id}/videos` on graph-video.facebook.com with a resumable-upload handle. [Verified]
- **Reels:** three-step flow on `/{page-id}/video_reels` (start → upload to rupload.facebook.com or by `file_url` → finish/publish). 9:16, 1080×1920 recommended, minimum 540×960. **Limit: 30 API-published Reels per rolling 24 hours.** Pages only. Files hosted on Meta's own CDN are rejected. Cross-posting to multiple Pages is supported. [Verified]
- **Stories:** `/{page-id}/photo_stories` (photo uploaded unpublished first) and `/{page-id}/video_stories`; video stories max 60 seconds; media must not have been used in an earlier post. [Verified]
- **Comments:** read/post/delete via `/{object-id}/comments`; Pages webhooks give real-time comment/reaction notifications. [Verified]
- **Insights:** `/{page-id}/insights`. [Verified]

### 3.2 Carousels — what is and is not established

Three different things get called "carousel". They must not be confused:

1. **Multi-photo post** (photos grouped in a post, no per-card links) — documented, see 3.1.
2. **Organic link carousel** (swipeable cards, each with its own link, title, description) — the Page Feed reference documents `child_attachments` ("sub-shares of a multi-link share post") and `multi_share_end_card`. Several third-party products (Publer, Pallyy, Ayrshare, and the hosted product postly.ai, which is unrelated to the open-source Postly repo) publish these as organic Page posts, and Publer documents Pages-only and up to 10 cards [Secondhand]. A public GitHub PR shows the call shape `child_attachments` on `/{page}/feed` with `multi_share_optimized=false` [Secondhand]. The Page Feed reference page we found appears old, so **whether the parameter still works today, and with which Graph version, must be tested on a real Page.** Per-card video is **not** documented for this organic path.
3. **Carousel ads** (Marketing API) — `child_attachments` in an ad creative's `link_data`, 2–5 cards (up to 10 with `multi_share_optimized`), supports video cards in ads. This needs an ad account and Marketing API permissions; it is a different product from organic publishing. [Verified]

**Tube2Post "Video Carousel (PE)" and "Photo Carousel (PE)": mechanism UNKNOWN.** We cannot tell from public sources whether they use path 2, path 3 (an ad-creative-derived Page post), or something else; nor what "PE" stands for. Hypotheses to test, in order, in M4 with a real eligible Page:
- H1: organic `child_attachments` with photo cards works for Pages; video cards do or do not.
- H2: a post generated through ad-creative `object_story_spec` (needs ad account, `ads_management`, App Review) can serve as the video-card carousel.
- H3: neither works as a public API → mark "Unsupported by available APIs" and offer the closest alternative.

Rule from the spec stands: no carousel format is claimed to work until tested on a real Page. "Instant Experience" (Tube2Post Advance plan) is a Marketing API/ad-surface format; treated as **Unknown**, likely tied to H2.

### 3.3 CTA
- Page-level CTA buttons (`/page/call_to_actions`) require `pages_manage_cta`. [Verified]
- Post-level `call_to_action` (type + link) appears in Marketing API examples for link/video creatives with types such as SHOP_NOW, LEARN_MORE, SIGN_UP, WATCH_VIDEO. Whether an organic video or photo Page post accepts it without ad infrastructure is **not established** — test in M4. [Unknown]

### 3.4 Access and App Review [Verified, Pages API docs]
- Standard Access works for people who have a role on the app/Page (your own Pages); the Postly README (a candidate repo) says a Development-mode Meta app can publish to accounts you own without review [Secondhand].
- Serving other businesses' Pages requires Advanced Access through App Review, plus Business Verification; apps with Advanced Access undergo Ongoing Review. A Tech Provider status applies when accessing business assets owned by other portfolios.
- Facebook Login for Business is Meta's preferred login for this; token types: user access tokens or business-integration system-user tokens (which require login via a business portfolio).
- App needs privacy-policy URL, data-deletion URL, app icon; DPO contact if doing business in the EU.
- Review lead time is not documented in what we read; plan for delays and start early.

### 3.5 Not researched in M0
Live Video API (Live Studio), Instagram publishing, Meta AI/translation, rate-limit specifics beyond Reels' 30/24h and error 80001, Facebook Groups. These are scheduled for M7/M8 or out of scope.

---

## 4. Answers to the 13 first-session tasks

1. Tube2Post features: done (public pages only). 2. Inventory: FEATURE_MATRIX.md. 3–4. Repos and licenses: section 2. 5. Meta support: section 3 + API_PERMISSIONS.md. 6. Carousel PE: **mechanism unknown, hypotheses defined**. 7. App Review: API_PERMISSIONS.md. 8. Architecture: ARCHITECTURE.md. 9. Deliverables: created. 10. Roadmap: ROADMAP.md. 11. Status files: updated. 12. ZIP: see PROJECT_STATUS.md. 13. Continuation prompt: CONTINUATION_PROMPT.md.
