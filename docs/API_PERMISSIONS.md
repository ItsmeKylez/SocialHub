# SocialHub — Meta API Permission Matrix (M0)

Date: 2026-12-13 · Source: developers.facebook.com (Pages API, Video API, Reels, Stories, Page Feed, Facebook Login for Business). Examples in docs used Graph versions v25.0–v27.0; **pin the version in M1**.

Confidence tags: **V** = read on the Meta page this session · **S** = secondhand (third-party) · **U** = unknown, needs test.
"Page task" = the Page-level task the logged-in person must hold on the Page. CREATE_CONTENT is the one named in the Reels/Stories/Video docs.
Availability today for SocialHub: **nothing is approved, nothing is tested**. Every row's status is "5 Planned" until built.

## Access model (V)
- **Standard Access:** works for people with a role on the app (and Pages they admin). Enough to develop and to publish to our own test Pages.
- **Advanced Access (App Review):** required before users without a role on the app can grant a permission. Needed for any real multi-tenant use. Requires Business Verification and ongoing review. A business-type app serving other businesses' assets is a Tech Provider.
- **Login:** Facebook Login for Business. Token choice: user access token (personal login) or business-integration system-user token (login via business portfolio). User tokens can be exchanged to Page tokens; long-lived behaviour must be confirmed in M2.
- App Review needs: privacy policy URL, data-deletion URL/callback, app icon, per-permission screencast/use-case text.

## Permission matrix

| # | Feature | Endpoint(s) | Permissions | Page task | App Review | Known restrictions | Conf. |
|---|---|---|---|---|---|---|---|
| 1 | List Pages, get Page tokens | `GET /me/accounts` | `pages_show_list` (+ `business_management` as dependency in some flows) | — | Advanced for others' users | Only Pages the user manages | V |
| 2 | Text / link post | `POST /{page}/feed` | `pages_manage_posts`, `pages_read_engagement` | CREATE_CONTENT | Advanced | `link` and `picture` handling follows Open Graph scrape | V |
| 3 | Scheduled post | `POST /{page}/feed` `published=false`, `scheduled_publish_time` | same as 2 | CREATE_CONTENT | Advanced | Time must be 10 min–30 days ahead | V |
| 4 | Photo post | `POST /{page}/photos` (`url`) | `pages_manage_posts` | CREATE_CONTENT | Advanced | Image formats: jpeg, bmp, png, gif, tiff; Facebook strips location metadata and resizes | V |
| 5 | Multi-photo post | upload `published=false`, then `/feed` with `attached_media` | `pages_manage_posts` | CREATE_CONTENT | Advanced | Scheduled version needs `unpublished_content_type=SCHEDULED` and `temporary=true` on photos | V |
| 6 | Video post | `POST /{page}/videos` (graph-video host) + Resumable Upload API | `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`; `publish_video` is named in the Pages posts guide | CREATE_CONTENT | Advanced | Whether `publish_video` is still required is inconsistent across docs — **verify in M2/M3** | V/U |
| 7 | Reels | `POST /{page}/video_reels` (start → rupload.facebook.com or `file_url` → finish) | `pages_show_list`, `pages_read_engagement`, `pages_manage_posts` | CREATE_CONTENT | Advanced | 9:16; 1080×1920 recommended, 540×960 minimum; **30 API-published Reels per rolling 24 h**; Pages only; Meta-CDN-hosted files rejected; crossposting to other Pages supported | V |
| 8 | Reel scheduling | `video_reels` finish step | same as 7 | CREATE_CONTENT | Advanced | Status docs mention scheduled publishing; exact parameter not captured — **confirm** | U |
| 9 | Photo Story | `POST /{page}/photo_stories` (`photo_id`) | `pages_manage_posts`, `pages_read_engagement`, `pages_show_list` | CREATE_CONTENT | Advanced | Photo uploaded `published=false` first; media not reusable from an earlier post | V |
| 10 | Video Story | `POST /{page}/video_stories` | same as 9 | CREATE_CONTENT | Advanced | ≤ 60 s; ≥540p; reads of story list require Story archive turned on | V |
| 11 | Link / photo carousel (organic) | `POST /{page}/feed` with `child_attachments`, `multi_share_end_card`, `multi_share_optimized` | `pages_manage_posts` | CREATE_CONTENT | Advanced | Reference page is old; third parties report 2–10 cards, Pages only, link per card. **Must be tested on a real Page.** | U (S) |
| 12 | Video carousel (organic) | unknown | unknown | unknown | unknown | Per-card video is documented for carousel **ads** only. **Mechanism unknown** | U |
| 13 | Carousel via ads infrastructure | `/act_{id}/adcreatives` `object_story_spec.link_data.child_attachments` (or `asset_feed_spec.carousels`) | `ads_management`, `business_management`, `pages_manage_ads` (check) | ADVERTISE | Advanced + ad account | 2–5 cards (10 with `multi_share_optimized`); needs an ad account; different product from organic | V |
| 14 | Post-level CTA | `call_to_action` field | not captured for organic posts; Page CTA button uses `pages_manage_cta` | — | Advanced | Types are an enum (e.g. SHOP_NOW, LEARN_MORE, SIGN_UP, WATCH_VIDEO); organic video/photo support **unconfirmed** | U |
| 15 | Page CTA button | `/{page}/call_to_actions` | `pages_manage_cta` | — | Advanced | Page-level, not per post | V |
| 16 | Delete post | `DELETE /{post-id}` | `pages_manage_posts` (+ `pages_manage_engagement` listed for delete in Pages guide) | MANAGE/CREATE_CONTENT | Advanced | Confirm exact set in M6 | V/U |
| 17 | Edit post | `POST /{post-id}` | `pages_manage_posts` | CREATE_CONTENT | Advanced | Not every type is editable — confirm per type | U |
| 18 | List Page posts | `GET /{page}/feed`, `/published_posts` | `pages_read_engagement`, `pages_manage_posts` | — | Advanced | Public content may need Page Public Content Access | V |
| 19 | Read / reply / moderate comments | `/{object}/comments` | `pages_manage_engagement`, `pages_read_user_engagement` (plus `pages_read_user_content` for user content) | MODERATE | Advanced | — | V |
| 20 | Comment/reaction notifications | Pages Webhooks | webhook subscription on Page | — | Advanced | Requires public HTTPS callback and verified token | V |
| 21 | Page insights | `GET /{page}/insights` | `pages_read_engagement`, `read_insights` (check) | ANALYZE | Advanced | Metric names change over time | V/U |
| 22 | Cross-post video to many Pages | crossposting feature on Video/Reels | as 6/7 | CREATE_CONTENT | Advanced | Details in Meta's crossposting guide, not yet read | V/U |
| 23 | Live video | Live Video API | not researched | — | — | N/R | — |
| 24 | Instagram publishing (future) | IG Content Publishing | `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `business_management` | — | Advanced | Public-URL media required | S |

## Rate limits and errors (V)
- Reels: 30 API-published posts per 24 h moving window; Meta recommends the app enforce it, especially for scheduled posts.
- Page-level call throttling: error code **80001** "too many calls to this Page account". Back off and retry.
- Token errors: **190** (invalid token), **200** (permissions). Mark account "needs reconnect".
- Meta is a shared limit across a Page; per-app limits and Business Use Case limits were not captured — add in M2.

## What requires App Review and what does not
- Developing and testing on Pages the developer administers: Standard Access, no review.
- Letting any other person connect their Pages: **Advanced Access for at least pages_show_list, pages_read_engagement, pages_manage_posts** (and each additional one used: pages_manage_engagement, pages_manage_cta, read_insights, publish_video if needed) plus Business Verification.
- Anything that touches ads (rows 13) additionally needs the Marketing API access tier and an ad account.

## Classification summary (all currently class 5 "Planned")
- Documented and implementable now: rows 1–10, 15, 18–20, 22 (confirm details).
- Documented but needs a test/caveat: 6, 8, 16, 17, 21.
- Unknown until experiment: 11 (likely works), 12, 14.
- Needs different infrastructure: 13.
- Not researched: 23, 24 (secondhand).

---

## M2 findings (2026-12-13) — official Meta pages read this session

Sources: developers.facebook.com `/docs/pages/access-tokens/`, `/documentation/facebook-login/guides/access-tokens/get-long-lived`, `/documentation/development/create-an-app/app-dashboard/data-deletion-callback`. The fetch tool returned a stored copy; one copy was dated 2026-10-21 and one had no date, so re-check in the App Dashboard before relying on exact numbers.

| Topic | Finding | Conf. |
|---|---|---|
| Token chain | User token -> exchange on the server for a long-lived user token (`GET /{version}/oauth/access_token?grant_type=fb_exchange_token&client_id&client_secret&fb_exchange_token`) -> `GET /{user-id}/accounts` returns each Page with its `access_token`, `category`, `tasks` | V |
| Short-lived tokens | Expire "in hours" (about 1-2 h) | V |
| Long-lived user token | About 60 days (`expires_in` 5183944 in the sample). Meta says: do not depend on lifetimes; they may change or expire early | V |
| Page tokens from a long-lived user token | The long-lived-tokens page says Page tokens "do not have an expiration date" but can be invalidated under unlisted conditions. The Pages access-token page states no Page-token lifetime and does not say whether it inherits the user token's life. The two pages are not fully consistent on this | V (inconsistent) |
| Page token scope | "Unique to each Page, admin, and app combination." Revoked if that admin loses the role, changes password, or removes the app -> design for reconnect (error 190/200) | V/S |
| Required task for a token | The Pages token page names no task; tasks (ANALYZE, ADVERTISE, MODERATE, CREATE_CONTENT, MANAGE) are returned per Page and must be checked per feature | V |
| Latest Graph version | The long-lived-tokens page says "Latest Graph API Version is v25.0". Earlier M0 notes saw v25-v27 examples. **Not pinned.** The version shown in the user's App Dashboard is the authority | U |
| Data deletion callback | HTTPS POST with `signed_request`; split on first `.`, base64url-decode both parts, verify HMAC-SHA256 of the encoded payload with the app secret (constant-time compare), payload has `user_id` (app-scoped), `algorithm`, `expires`, `issued_at`. Respond JSON `{ "url": "<status page>", "confirmation_code": "<alphanumeric>" }`. Must start deleting the user's data; status page must be human-readable and justify any refusal. Set in App Dashboard "Data Deletion Request URL" | V |

Design consequences recorded for M2: encrypt long-lived user token and Page tokens at rest (packages/crypto, AAD = row id); store `expires_at` for the user token but treat Page-token validity as unknown, so verify with a cheap call on a schedule and on every failure; the deletion callback must be idempotent and keyed by confirmation code.

Still needing a real app/Page: confirm that `publish_video` is required (K-005), real token lifetimes, tasks returned for the test Page, Graph version in use.
