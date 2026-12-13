# SocialHub — Feature Matrix (M0)

Date: 2026-12-13 · Nothing is implemented yet, so no row is "Implemented and tested".

**Status classes (from the master prompt):** 1 Implemented and tested · 2 Implemented, awaiting Meta approval · 3 Unsupported by available APIs · 4 Requires an external service · 5 Planned.
**API verdict (M0 research only):** DOC = documented in Meta's docs · DOC* = documented but with a caveat to test · TEST = mechanism unknown or unconfirmed, needs an experiment on a real Page · EXT = needs an external service/library · N/R = not researched in M0 · N/A = not an API feature.
**T2P** = evidence on Tube2Post's public pricing/home pages (plan name where listed). "Spec" = only in the user's master prompt, not visible on Tube2Post's public pages.

Current status of every row: **5 Planned**, unless noted.

## A. Dashboard
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| A1 | Overview, stats, scheduled/published/failed lists | Spec | N/A (own DB) | M1 shell, M3 data |
| A2 | Account health, notifications | Spec | DOC (token debug, webhooks) | M2/M6 |
| A3 | Quick publishing actions | Spec | N/A | M3 |

## B. Account management
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| B1 | Facebook Login for Business OAuth | Home (OAuth 2.0) | DOC | M2 |
| B2 | Multiple FB accounts / Pages, page selection, switching | All plans (20–unlimited accounts) | DOC (`/me/accounts`, `pages_show_list`) | M2 |
| B3 | Token management, encrypted storage, expiry monitoring | Spec | DOC | M2 |
| B4 | Permission monitoring, reconnect workflow | Spec | DOC (debug_token) — confirm in M2 | M2 |
| B5 | Account removal / data deletion callback | Spec (required by Meta) | DOC | M2 |

## C. Publishing
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| C1 | Text post | Standard | DOC | M2/M3 |
| C2 | Link post (share link) | Standard | DOC | M3 |
| C3 | Photo post | Standard | DOC | M3 |
| C4 | Video post | Standard | DOC (Video API, resumable upload) | M3 |
| C5 | Multi-photo post | Advance ("Photos in Bulk") — meaning to confirm | DOC | M3 |
| C6 | Multiple-video / mixed image+video in one post | Spec | TEST (not documented for Page feed) | M3 research, may be 3 |
| C7 | Multi-Page publishing | All plans | DOC (one call per Page; Reels cross-posting documented) | M3 |
| C8 | Bulk publishing | Advance | N/A (own orchestration) | M5 |
| C9 | Drafts, preview, history, logs | Spec | N/A | M3 |
| C10 | Edit published post | Spec | DOC* (text edits on Page posts; limits per type — confirm) | M6 |
| C11 | Delete post | Advance ("Delete Posts") | DOC | M6 |
| C12 | Clone video (reuse existing video on another Page) | Advance ("Clone Videos") — meaning inferred, confirm | DOC* (Reels crosspost documented; general video crosspost to confirm) | M5/M6 |

## D. Special carousel publishing (highest priority)
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| D1 | Photo carousel (per-card link, headline, description) | Standard ("Post Photo Carousel", "(PE)") | TEST — organic `child_attachments` is documented in the Page Feed reference and used by third-party schedulers, age of reference suggests re-test | M4 |
| D2 | Video carousel (video cards) | Standard ("Post Video Carousel", "(PE)") | **TEST — mechanism unknown.** Per-card video is documented for carousel *ads* only | M4 (may become class 3 or 4) |
| D3 | Mixed-media carousel | Spec | TEST | M4 |
| D4 | Card ordering, thumbnails, headlines, descriptions, links, CTA per card | Spec | DOC* (fields exist: name, description, link, picture; CTA per card is an ad field) | M4 |
| D5 | Carousel preview and validation (2–10 cards, aspect ratio, link required per card) | Spec | N/A (own rules; card limits from docs/third parties) | M4 |
| D6 | Instant Experience post | Advance | TEST — likely an ads-surface format | M4 research, likely 3 or 4 |
| D7 | Publishing status and error reporting for carousels | Spec | N/A | M4 |

## E. CTA publishing
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| E1 | Video CTA | Advance | TEST (CTA documented on ad creatives; organic support unconfirmed) | M4 |
| E2 | Photo CTA | Advance | TEST | M4 |
| E3 | Custom labels / destination URLs / preview | Spec | DOC* (CTA type is an enum, labels are not free text) | M4 |

## F. Reels and Stories
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| F1 | Reels publish (9:16, 540×960 min, 30 per 24 h cap) | Advance | DOC | M3/M4 |
| F2 | Stories (photo; video ≤ 60 s) | Advance | DOC | M4 |
| F3 | Media validation, captions | Spec | DOC | M4 |
| F4 | Scheduling for Reels/Stories | Spec | DOC* (Reels status mentions scheduled publishing; Stories — not documented) | M4, confirm |

## G. Scheduling
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| G1 | Scheduler, queue, calendar, timezones | Spec | N/A (own, BullMQ) | M3 |
| G2 | Use Meta native scheduling (10 min–30 days) vs own scheduling | Spec | DOC | M3 decision |
| G3 | Recurring schedules | Spec | N/A (own) | M3/M6 |
| G4 | Retry failed jobs, duplicate prevention | Spec | N/A (idempotency by design) | M3 |

## H. Bulk publisher
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| H1 | Bulk upload, bulk post creation, CSV import | Advance (photos in bulk) / Spec | N/A | M5 |
| H2 | Multi-Page targeting, per-item config, progress, retry one failure | Spec | N/A | M5 |

## I. Media Studio
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| I1 | Media library, drag-and-drop, metadata | Spec | N/A | M5 |
| I2 | Image crop/resize/compress/convert | Professional ("Edit Photo") | EXT (sharp) | M5 |
| I3 | Video trim/compress/convert, thumbnails | Business ("Edit Video") | EXT (FFmpeg) | M5 |
| I4 | Watermarks | Professional ("Custom Watermark") | EXT (FFmpeg/sharp) | M5 |

## J. Cloud media and syndication
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| J1 | Remote media import from direct URLs with SSRF protection | Home ("cloud-to-cloud") | N/A; Meta also accepts `file_url` for Reels | M5 |
| J2 | Cloud storage integration (S3-compatible; others later) | Spec | EXT | M5 |
| J3 | Import from third-party video sites (e.g. YouTube) | Implied by the name; not stated | **Not planned** — site terms; decision needed | — |

## K. Post manager
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| K1 | View/search/filter published and scheduled posts | Spec | DOC (`/feed`, `/published_posts`) | M6 |
| K2 | Edit / delete / clone / reuse | Advance (delete, clone videos) | DOC* | M6 |

## L. Automation
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| L1 | Auto-reply to comments with rule limits per plan | All plans (3–unlimited rules) | DOC (webhooks + `pages_manage_engagement`) | M6 |
| L2 | Notification rules, publishing rules, multi-Page workflows | Spec | N/A | M6 |

## M. Analytics
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| M1 | Page and post insights, charts, export | Spec | DOC* (`/insights`; metric availability changes over time — verify) | M6 |
| M2 | Own publishing statistics | Spec | N/A | M3/M6 |

## N. AI Studio
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| N1 | Caption generation / rewriting | Spec | EXT (LLM provider, swappable) | M7 |
| N2 | AI Translate & Dub, subtitles, transcription | Business and above (minutes/month) | EXT (speech/translation providers) | M7 |

## O. Advanced
| ID | Feature | T2P | API verdict | Milestone |
|---|---|---|---|---|
| O1 | Live Stream / Live Studio | Professional and above, with per-plan limits | N/R | M7 research |
| O2 | Instagram and other platforms | Not on T2P | N/R (Instagram needs `instagram_content_publish`) | M7 |
| O3 | Dedicated server tier | VIP | N/A (commercial decision) | — |

## Summary of unknowns that block parity claims
1. D2 Video carousel mechanism. 2. D6 Instant Experience. 3. E1/E2 organic CTA on video/photo. 4. C6 mixed-media post. 5. O1 live. All are tracked in KNOWN_ISSUES.md and scheduled for experiments, not assumptions.
