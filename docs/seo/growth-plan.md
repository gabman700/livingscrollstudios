# Organic growth plan: baseline, keyword map, 90 days, monitoring

Written 31 December 2026, the day Search Console was verified. Repository-only (`docs/` is not published).
Companion to [`search-console.md`](search-console.md) (setup) and [`README.md`](README.md) (technical foundation).

## 1. Status at day 0

| Item | Status | How it was checked |
|---|---|---|
| Domain property `livingscrollstudios.com` | Verified (owner) | `google-site-verification` TXT record present in public DNS |
| Sitemap | Submitted, Success, 8 URLs discovered (owner) | Live sitemap re-crawled: 8 URLs, all 200, self-canonical, none noindex |
| Search Console ↔ GA4 | Link created (owner) | Not visible from outside; confirm the Search Console reports appear in GA4 within ~48 h |
| Indexed | `/uk-gospel/` confirmed by owner; others awaiting crawl | Sitemap ≠ indexed: check Indexing → Pages and URL Inspection |
| DNS | Unchanged except the new TXT record | A ×4 (GitHub Pages), `www` CNAME, MX `smtp.google.com`, SPF and DKIM all as before |
| Analytics | One GA4 ID (`G-W9CYXQJ501`), loaded only by `consent.js` after consent | No other analytics, pixels or tag managers on any live page |
| `/brasil/` | `noindex, nofollow`, not in the sitemap, privacy notice visibly marked RASCUNHO | Live HTML |

**Baseline figures:** none yet. The property is new; Search Console usually shows data 2–3 days after
verification and fills in over the following weeks. Nothing is estimated here. Record the first real figures on
**day 7** (section 5).

## 2. Measurement rules

1. **Search Console is the scoreboard** for organic search: impressions, clicks, CTR, average position, queries,
   landing pages, countries. It counts only real Google Search results, so TrafficPeak and any other
   artificial traffic cannot inflate it.
2. **GA4 is used only for what happens after the click**, and only filtered to
   *Session default channel group = Organic Search*: landing page, engaged sessions, and key events
   (`contact_click`, `booking_click`, `generate_lead`).
3. **TrafficPeak exclusion:** do not report GA4 totals (all users, sessions, page views, engagement rate) as SEO
   results. Record the dates TrafficPeak ran as GA4 annotations. For those dates, use Search Console clicks
   instead of GA4 organic sessions. If GA4 "Organic Search" sessions exceed Search Console clicks for the same
   page and dates by more than about 30%, treat the GA4 figure as contaminated.
4. **An enquiry counts** when a real person makes contact: email, WhatsApp, booking form or deposit. Ask
   "How did you find us?" and record the answer in a simple sheet (date, service, country, source, outcome).
   Clicks on the email or WhatsApp buttons are only *started* enquiries.
5. Measurement gaps today: `/south-africa/`, `/nigeria/` and `/booking-request/` do not load `consent.js`, so
   GA4 does not see enquiry clicks there. Search Console still sees their search traffic. Closing the gap needs
   your approval (section 7).

## 3. Search intent research (31 Dec 2026, US results)

- **"AI music video production"**: results are dominated by Fiverr gigs and self-serve tools. Searchers compare
  price, turnaround and examples. LSS can win on proof: a directed story, a consistent artist across scenes,
  real portfolio films, fixed USD packages with deposits. The service page already has all four; the gap is
  authority (links, mentions) and case studies.
- **"AI commercial production for brands"**: agencies and freelancers; almost none offer *musical* commercials
  (original song, singing characters). That is LSS's clearest differentiator. Target "musical commercial",
  "AI jingle commercial" and "original song ad" phrases rather than only the crowded "AI commercial".
- **"Bible story films / AI biblical video for churches"**: self-serve generators plus a public debate about
  AI Bible content trivialising scripture. A church searcher needs reassurance about faithfulness and review.
  Content explaining the scripture-checking and approval process answers that objection.
- **"Gospel music video UK"**: few dedicated providers rank; a specialised page can compete. `/uk-gospel/` is
  already indexed: protect and strengthen it.

Search volumes were not measured (no keyword tool access). After 4–6 weeks, Search Console's own query data
replaces this research as the source.

## 4. Keyword map (one primary page per intent, to avoid cannibalisation)

| Priority | Intent / query family | Page | Notes |
|---|---|---|---|
| 1 | ai music video, ai music video production / service / company, cinematic ai music video, ai music video for my song, ai lyric video, ai visualiser | `/ai-music-videos/` | Primary commercial page. The homepage should not compete on these. |
| 1 | afrobeats / amapiano music video (South Africa), ai music video South Africa | `/south-africa/` | ZAR packages. Only market pages with real local pricing and payment. |
| 1 | ai music video Nigeria, afrobeats music video Nigeria | `/nigeria/` | NGN packages. |
| 2 | ai commercial, ai commercial production, ai ad for brands, **musical commercial, ai jingle, original song advert**, product commercial with music | `/ai-commercials/` | YES PRA TUDO! is a labelled spec concept; keep the disclaimer. |
| 2 | comercial musical com IA, comercial com IA para marcas, propaganda com música original | `/brasil/` | Only after legal approval and noindex removal; then hreflang `en`↔`pt-BR` with `/ai-commercials/`. |
| 3 | biblical films, bible story films, christian short films, faith films for churches, sermon series trailer, ministry video production | `/biblical-films/` | Quote-based. Articles on process and scripture review support it. |
| 3 | gospel music video UK, worship music video, hymn film, christian music video UK | `/uk-gospel/` | Indexed. Links to `/biblical-films/` and `/ai-music-videos/` added. |
| 4 | original music for commercials, custom song for a brand | `/ai-commercials/` (section) | No new page until Search Console shows demand. |
| 4 | music for faith films, original worship score | `/biblical-films/` (section) | Same rule. |
| — | living scroll studios (brand) | `/` | Brand queries are tracked separately and never counted as SEO growth. |

**Rules:**
- **No thin or doorway pages:** no new country or city page unless it has real local pricing, payment,
  examples or language, as South Africa, Nigeria and Brazil do. US and UK are served by the main English pages
  in USD; `/uk-gospel/` is a real service page, not a location page.
- **Articles support a service page and link to it.** They never target that page's primary query.

## 5. Monitoring routine

**Superseded by [`monitoring.md`](monitoring.md)**: exports, weekly review, report sections, evidence rules,
enquiry log, monthly scorecard and the Day 7 / Week 4 / Week 8 guide. Summary kept below.

**Weekly (15 minutes, Monday):**
1. Search Console → Performance → Search results → Last 28 days → Export → CSV. Keep each export in a dated
   folder.
2. Run `node tools/seo/gsc-report.js <this week> <last week>` (or send me the export). It lists:
   - pages and their trend
   - pages with impressions but weak CTR
   - non-brand queries at positions 8–20
   - queries gaining impressions
   - queries by service and by target country
3. Indexing → Pages: any new "Not indexed" reason for a sitemap URL? Use URL Inspection on it.
4. Enquiry sheet: new enquiries and their source.

**Monthly (first Monday):**
1. Compare 28 days with the previous 28 days: non-brand clicks, impressions per service page, indexed pages,
   organic enquiries and deposits.
2. Title and description changes **only with evidence**: a page with at least 100 impressions, an average
   position of 20 or better and CTR under 2%. Rewrite it to match the queries it actually receives. Change one
   page at a time and judge it after 4 weeks.
3. Content: a query family with impressions at positions 8–20 gets a section or FAQ on its mapped page, or a
   supporting article.
4. Report: one table per month (non-brand clicks, impressions, indexed pages, organic enquiries, deposits),
   plus what changed and why.

## 6. 90-day roadmap

| Weeks | Work | Owner | Approval |
|---|---|---|---|
| 1 | Request indexing for `/ai-music-videos/`, `/ai-commercials/`, `/biblical-films/` (if not done). Stop TrafficPeak; annotate its dates in GA4. Mark key events. Start the enquiry sheet. | You | — |
| 1 | Day-7 baseline: first export, run the report, record in section 1. | You + Claude | — |
| 1–2 | Links from your own profiles: YouTube descriptions of each portfolio film → matching service page; YouTube channel, Instagram and LinkedIn bio links. | You | — |
| 2 | Merge this branch: internal links from the regional pages, corrected video date (section 8). | Claude | **Yes** |
| 2–3 | Add consent-gated `consent.js` to `/south-africa/` and `/nigeria/` so their enquiries are measured. CSP update needed. | Claude | **Yes** |
| 3–4 | Case study 1: a real music video (e.g. Yebo or Midnight Bloom), covering brief, character consistency, shots and delivery. Linked from `/ai-music-videos/`. | You (facts, stills) + Claude (draft) | **Yes**, new page |
| 4–6 | Article: "How we keep scripture faithful in AI biblical films" (real review steps). Supports `/biblical-films/`. | You + Claude | **Yes** |
| 4–8 | Brazil: legal approval of the privacy notice, then remove noindex, add to sitemap, add hreflang, request indexing. | You, then Claude | **Yes**, legal |
| 5–8 | Case study 2: YES PRA TUDO!, "how a musical commercial concept is made", clearly labelled unofficial, uncommissioned spec work with the approved disclaimer. Supports `/ai-commercials/`. | You + Claude | **Yes** |
| 5–10 | Authority, all genuine: | You | — |
| | - portfolio on Vimeo and Behance linking to service pages | | |
| | - credits on clients' own video descriptions (ask past clients) | | |
| | - one pitch to a Christian media or music publication about responsible AI filmmaking | | |
| | No paid, exchanged or automated links. | | |
| 8–10 | Article: "What to prepare before your AI music video" (brief, audio, references), linked from the market pages. | You + Claude | **Yes** |
| 10–13 | First evidence review: titles and descriptions for weak-CTR pages, FAQs for real query families, a decision on page 4 (original music) only if Search Console shows demand. | Claude | **Yes**, for changes |

**What success looks like:** more pages indexed, non-brand impressions growing on the service pages, the first
non-brand clicks, and at least some enquiries with a Google source. No ranking or traffic figure is promised:
new domains often take several months to rank.

## 7. Approvals needed

1. Merge `seo-growth-90d` into `main` (section 8).
2. Analytics on `/south-africa/`, `/nigeria/` (consent-gated, same GA4 ID, CSP change). Optional: `/booking-request/`.
3. Each new article or case study page, and any public claim in it.
4. Brazil: legal sign-off of the privacy notice, then removal of `noindex`.

## 8. Changes on branch `seo-growth-90d` (not deployed)

- `/uk-gospel/`: "More about our biblical films" link in the Church & ministry card. Footer links to
  `/ai-music-videos/` and `/biblical-films/`.
- `/south-africa/`, `/nigeria/`: "See our biblical films" link in the ministry box. Footer links to the main
  site, `/ai-music-videos/` and `/biblical-films/`.
- `/ai-commercials/`: VideoObject `uploadDate` 2026-12-31, the day the video was published.
- `tools/seo/gsc-report.js` (repository-only) and its tests; a test that the regional pages keep these links.
- No pricing, Brazil, legal, tracking or sitemap changes.
