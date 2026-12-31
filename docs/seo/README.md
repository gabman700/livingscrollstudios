# SEO foundation: audit, changes and plan

Branch `seo-foundation-main`, built on `main` without the unlaunched Brazil page. It carries only the three
YES PRA TUDO! media files the commercials page needs (`brasil/media/`, identical to the Brazil branch, so a later
merge of that branch does not conflict). This folder is repository-only:
`_config.yml` excludes `docs/`, `tests/` and `tools/` from the GitHub Pages build, so none of it becomes a page
on livingscrollstudios.com.

Nothing here claims rankings or traffic. Search performance can only be measured once the pages are live and
Search Console has data.

---

## 1. Baseline audit (before this branch)

Pages found: `/`, `/south-africa/`, `/nigeria/`, `/booking-request/`, `/uk-gospel/`, `/uk-gospel/thanks.html`,
`/privacy.html`, plus `/brasil/` and `/brasil/privacidade.html`, which are on the Brazil branch only (not in this branch), unlaunched
and `noindex`.

| Area | Finding |
|---|---|
| Service pages | No page per service. The homepage carried every topic, so one URL had to target music videos, biblical films and (only in the footer) brands. Commercials had no English page at all. |
| Orphans | `/uk-gospel/` (a full, indexable landing page) was linked only from the privacy notice and its own thank-you page, and was missing from the sitemap. |
| Sitemap | Listed 4 URLs. It left out `/uk-gospel/`. |
| Descriptions | Too long on the homepage (198 chars), South Africa (221), Nigeria (211) and UK gospel (231); Google truncates at about 155–160. |
| Canonicals | Missing on `/booking-request/`. |
| Social metadata | None on `/booking-request/`; `/uk-gospel/` lacked `og:type` and all Twitter tags. |
| Headings | Process steps used `h4` directly under `h2` on the homepage, South Africa, Nigeria and UK gospel pages (skipped level). |
| Duplicate content | South Africa and Nigeria pages are 93% textually identical (same offer, different currency) with no hreflang, so Google may pick one and drop the other. |
| Structured data | Homepage only: Organization, WebSite, two Services. No breadcrumbs, no page-level data elsewhere. Nothing invented (no ratings, reviews, addresses). |
| Portfolio | Homepage portfolio is rendered by JavaScript from a data array: titles and descriptions are not in the HTML, images are CSS backgrounds with no alt text. |
| Video | The only self-hosted video (YES PRA TUDO!) is on the unlaunched Brazil page; YouTube videos are embedded only after a click. |
| Pages Jekyll would publish | Without `_config.yml`, merging the Brazil branch would turn `tools/brasil-media/*.md` (internal review checklists) into public, indexable pages. |
| 404 | No custom 404 page. |
| Accessibility (axe-core, production) | 18 issues across 4 pages: filter buttons in a `tablist` with no tabs (critical), heading order, no `main` landmark, content outside landmarks. |
| Mobile at 320px | Horizontal scrolling on `/uk-gospel/`, `/south-africa/`, `/nigeria/`, `/booking-request/` (long email address, nav button, a grid column). |
| Robots | `robots.txt` correct (allow all, sitemap). Intentional `noindex` only on the Brazil pages and the UK gospel thank-you page. No accidental `noindex`. |
| Internal links | No broken internal links or anchors. All internal links use trailing slashes, so no redirect hops. |
| Analytics | GA4 (`G-W9CYXQJ501`, a public measurement ID, not a secret) loads only after consent, via `consent.js`, on the homepage, privacy notice and UK gospel pages. The UK gospel form records `generate_lead`. No Search Console verification tag (verify by DNS instead, see section 8). Regional pages deliberately have no scripts (strict CSP). |

Live site (checked 31 December 2026): `https://www.` redirects to `https://livingscrollstudios.com/` in one 301;
`/nigeria` redirects to `/nigeria/` in one 301; the homepage, `robots.txt`, `sitemap.xml` and `/uk-gospel/` return
200; a missing URL returns a real 404. Plain `http://` could not be tested from this environment: confirm
"Enforce HTTPS" is ticked in the repository's GitHub Pages settings.

## 2. What changed

**New service pages** (static HTML, same design as the homepage, indexable, in the sitemap):

| URL | Primary purpose | Content |
|---|---|---|
| `/ai-music-videos/` | Hire someone to make an AI music video | What can be commissioned, 7 portfolio videos with written context, process, the same USD packages and Selar deposit links as the homepage, 6 FAQs, cross-links to SA/NG prices |
| `/ai-commercials/` | Brands looking for an AI (musical) commercial | Offer, YES PRA TUDO! video with poster, captions and the unofficial-concept disclaimer, process, 6 FAQs, quoted per project |
| `/biblical-films/` | Churches and ministries | Formats, 4 faith films, process, 5 FAQs, quote within 48 hours, link to `/uk-gospel/` |

All copy reuses facts already published on the site (packages, revision terms, deposits, reply times, process,
portfolio descriptions, the 30,000-subscriber figure). No new prices, testimonials, clients, awards, locations or
turnaround promises. The 5-day production time and refund commitment appear only on the regional pages today,
so they were not repeated on USD pages.

Pages considered and not created, to avoid thin or duplicate pages: "Cinematic videos for independent artists"
(same intent as AI music videos, merged into it), "AI musical advertising" (merged into AI commercials), US and UK
country pages (no localized offer exists, so they would be doorway pages; the main site already serves both),
a separate South Africa business page (the SA page already serves SA).

**Existing pages**

- Homepage: shorter description (now also mentions brands); service cards and footer link to the new pages; a
  "For brands" strip links to commercials; JSON-LD services point to their pages and a third Service was added;
  process headings `h4 → h3` (same look); `main` landmark; portfolio filters are now a labelled button group with
  `aria-pressed`.
- South Africa and Nigeria: shorter descriptions; reciprocal `hreflang` `en-ZA` ↔ `en-NG` (also in the sitemap);
  heading fix; `main` landmark; email wraps at 320px. Strict CSP and no-script policy unchanged.
- UK gospel: description shortened, `og:type` and Twitter tags added, now in the sitemap and linked from the
  homepage footer and the new pages; heading fix; `main` landmark; 320px fixes.
- Booking page: canonical, Open Graph tags, a missing `</p>`, email wraps at 320px. Kept out of the sitemap
  (checkout step) but still indexable.
- `404.html` (`noindex`) with links to the main pages. `_config.yml` keeps repository files off the site.
- `consent.js`: after analytics consent only, sends `contact_click` (method `email` / `whatsapp`) and
  `booking_click` (`deposit_checkout` / `booking_page`). Only the kind of link is sent, no addresses or text.
  The cookie banner's privacy link is now underlined (contrast/link check).

**Unchanged on purpose:** prices and checkout links; English privacy notice; Brazil page and its notice (still
`noindex, nofollow`, not in the sitemap); disclaimers; the approved Portuguese disclaimer wording.

## 3. Keyword-to-page map

Research method: live Google results for representative queries (December 2026). No keyword-volume tool was
available, so **volumes are unknown**; labels below are *observed* (what ranks today) or *hypothesis* (to be
checked against Search Console queries after launch).

Observed: "AI music video production service" results are dominated by Fiverr gigs and AI tools, which signals
strong buying intent with price comparison. Studios that rank lead with lip-sync and a consistent artist across
shots. "AI commercial production" shows agencies (Shutterstock Studios, freelancers) and tools. "AI biblical
films for churches" shows news coverage of AI Bible content debates plus tools (Pray.com, Fliki), so ministries
care about faithfulness and trust. In Portuguese, "comercial com IA" mostly means *sales* ("comercial" = sales
team); the video sense is "comercial com IA" + "vídeo publicitário com IA" / "produtora".

| Page | Primary cluster | Secondary terms | Intent |
|---|---|---|---|
| `/` | Living Scroll Studios (brand), cinematic AI films | AI filmmaking studio, AI music videos and biblical films | Navigational, discovery |
| `/ai-music-videos/` | AI music video production | AI music video for artists, cinematic AI music video, AI music video with lip-sync, Afrobeats/Amapiano/R&B AI music video, music video for independent artists | Commercial |
| `/booking-request/` | book an AI music video | music video packages USD | Transactional (supports the page above, not a ranking target) |
| `/ai-commercials/` | AI commercial production for brands | AI musical commercial, AI video ad with original song, AI brand commercial, AI advertising video for social media | Commercial, service discovery |
| `/biblical-films/` | biblical film production for churches | AI Bible films, Christian cinematic videos, sermon openers, sermon series trailers, worship films | Ministry, commercial |
| `/uk-gospel/` | gospel music video UK | cinematic gospel music video, worship music video, gospel visualiser | Artist, ministry (UK) |
| `/south-africa/` | AI music video South Africa | music video packages in rand, Amapiano music video | Commercial, local |
| `/nigeria/` | AI music video Nigeria | music video packages in naira, Afrobeats music video | Commercial, local |
| `/brasil/` (after launch) | comercial com IA para marcas | vídeo publicitário com IA, comercial musical, produtora de vídeo com IA | Commercial, pt-BR |

Rules that keep pages from competing: music-video terms → `/ai-music-videos/`; brand/advertising terms →
`/ai-commercials/`; church/ministry terms → `/biblical-films/`; gospel *artists* in the UK → `/uk-gospel/`;
country + currency terms → the regional page. The homepage links to each instead of targeting them.

US and UK: served by the main site and USD pricing. No country pages unless a genuinely different offer exists.

## 4. International setup

- `hreflang` only between `/south-africa/` (`en-ZA`) and `/nigeria/` (`en-NG`): the same offer localized by
  currency. Both pages are self-canonical; the pair is in the HTML and the sitemap.
- No `hreflang` on the homepage or service pages: no equivalent localized page exists for them.
- **When `/brasil/` launches:** remove its `noindex`, add it to the sitemap, and add an `en` ↔ `pt-BR` pair between
  `/ai-commercials/` and `/brasil/` (same service, localized), in both pages and the sitemap. Also link the two
  pages to each other ("em português" on the commercials page) once `/brasil/` exists on the site.
- Brazil uses the same USD pricing as the main site; no BRL prices exist anywhere (tested).

## 5. Tests and checks run

- `node --test tests/*.test.js`: 119 passing, including the new `tests/seo.test.js` (indexability, sitemap ↔
  indexable pages, robots, `_config.yml`, titles and descriptions, canonicals, OG/Twitter, one `h1` and no heading
  skips, internal links and anchors, reciprocal hreflang, structured data validity and banned claims, breadcrumb
  data matching the visible breadcrumb, USD packages identical on three pages, no prices on quote-only pages,
  disclaimer on the commercials page, VideoObject files exist and match the video shown, image alt/size/lazy,
  cross-links, consent-gated events).
- Responsive (Playwright, 320/390/768/1024/1440px, 9 pages): no horizontal overflow (production had 4).
- Accessibility (axe-core WCAG 2 A/AA + best practice, 390 and 1440px): 0 violations (production had 18).
- Lighthouse (mobile, local server, YouTube images blocked): SEO 100 and Best practices 100 on all four pages
  tested; Accessibility 100 after the cookie-banner link fix (it was 96 on three pages); Performance
  84–90. The main delay is the render-blocking Google Fonts stylesheet. Cache and compression warnings come from the
  local server, not GitHub Pages.
- Jekyll build: only site files are published; HTML is copied byte-for-byte.

Structured data was validated as JSON and against the fields Google documents for VideoObject and
BreadcrumbList. Run Google's Rich Results Test on the live URLs after launch; it cannot be run from here.

## 6. Remaining blockers and decisions for the owner

1. **English disclaimer: approved by the project owner on 31 December 2026.** On `/ai-commercials/`, translated from the approved Portuguese one:
   "Unofficial, uncommissioned creative concept. It is not a Duolingo campaign, product or advertisement, and
   Duolingo does not sponsor, approve or endorse it."
2. **Release branch:** `release-brasil` = `seo-foundation-main` + `brasil-landing-page`, with the Brazil (BR) link in
   the service pages' menus and an "em português" link from `/ai-commercials/` to `/brasil/`. `/brasil/` goes live
   but stays `noindex` (out of Google and the sitemap) until its privacy notice is final; then add the
   `en`/`pt-BR` hreflang pair (section 4).
3. **VideoObject `uploadDate`** is `2026-12-30` (when the video was added). Set it to the real publication date
   when merging.
4. **Search Console** needs the owner's Google account (section 8).
5. **Social preview image:** every page uses a YouTube thumbnail hosted on i.ytimg.com. A self-hosted
   1200×630 image per page would be more reliable.
6. **Fonts:** self-hosting the two fonts (or `preload`) would cut about 0.5–1 s from first paint on mobile.
7. **Portfolio facts to confirm** before writing more about each project: release dates, whether any piece was made
   for a client, and the story behind "Lift Up Your Head" (left off the service pages because no description
   exists yet).

## 7. Search Console and analytics

The full, checked setup (DNS at Squarespace, records to leave alone, indexing order, measuring without artificial
traffic) and the current 90-day plan are in [`search-console.md`](search-console.md); status, keyword map, monitoring and the 90-day roadmap are in
[`growth-plan.md`](growth-plan.md).

1. Add a **Domain property** for `livingscrollstudios.com` in Google Search Console and verify it with the DNS TXT
   record (covers http/https/www; no file or tag in this public repo).
2. Submit `https://livingscrollstudios.com/sitemap.xml`.
3. URL Inspection → Request indexing for `/ai-music-videos/`, `/ai-commercials/`, `/biblical-films/`,
   `/uk-gospel/` after launch.
4. Link Search Console to GA4 (Admin → Product links) to see organic landing pages with engagement.
5. In GA4, mark `contact_click`, `booking_click` and `generate_lead` as **key events**. These are clicks that
   *start* an enquiry, not confirmed leads; Selar payments and emails happen off-site.
6. Weekly: Search Console → Performance → Pages, filtered by country (US, GB, BR, ZA, NG). Look at queries per page
   to check the keyword map, and at pages with impressions but a low click-through rate (rewrite title/description).
7. Monthly: Page indexing report (anything "Crawled – currently not indexed"), Core Web Vitals report once enough
   Chrome data exists.

## 8. Off-page and authority (legitimate only)

No paid links, link farms, automated outreach or account creation without the owner's approval.

- **Profiles that are real listings of the studio's work:** Google Business Profile only if eligible (it needs a
  real address or service area, so check first), LinkedIn company page, Behance/Vimeo portfolio with links back to
  the matching service page, Contra or similar freelance portfolio pages.
- **AI filmmaking communities:** share breakdowns (how a consistent character was kept across shots) on
  r/aivideo, Civitai/ComfyUI communities, Runway/Kling creator showcases. Link only where the rules allow it.
- **Music:** artist collaborations credited in YouTube descriptions ("Video: Living Scroll Studios" + link), music
  blogs covering African and diaspora releases (Music In Africa, OkayAfrica, SA Hip Hop Mag have covered AI music
  videos), playlist and release-day features.
- **Ministry:** Christian media covering AI and Scripture (Christianity Today, Christian Today, Premier Christian
  News in the UK) are actively writing on the topic; a considered guest piece or interview on doing biblical films
  responsibly is a realistic earned mention.
- **Brands and advertising:** once a client commercial exists (with permission), a case study page plus outreach
  to marketing trade press (Meio & Mensagem in Brazil, The Drum, LBB Online).
- **Credits:** ask every client to credit and link the studio in video descriptions and press releases.

## 9. Content plan (articles worth writing, slowly)

Write only from real projects and decisions; each article links to one service page.

| Article | Audience | Links to |
|---|---|---|
| How we keep an artist's face consistent across an AI music video (with stills from Yebo or Midnight Bloom) | Artists, managers | `/ai-music-videos/` |
| What to send us before your AI music video starts (song, brief, references) | Artists | `/ai-music-videos/` |
| AI commercial vs. a traditional shoot: what changes in cost, time and approvals | Marketing managers | `/ai-commercials/` |
| Why a song works in an ad: making YES PRA TUDO! (with the disclaimer) | Brands, agencies | `/ai-commercials/`, `/brasil/` |
| Telling a Bible story with AI responsibly: how the script is checked and approved | Pastors, media teams | `/biblical-films/` |
| Sermon series trailers: formats, lengths and where to use them | Church media teams | `/biblical-films/` |

When the first article exists, create `/journal/` (or similar) with an index page, add it to the sitemap and nav
footer. Do not publish placeholder or AI-filler articles.

## 10. 90-day plan

| Weeks | Actions |
|---|---|
| 0–2 | Approve and merge (owner). Verify Search Console, submit the sitemap, request indexing of the new pages, mark GA4 key events. Check the live redirects and run the Rich Results Test. |
| 2–4 | Add self-hosted social preview images. Self-host fonts. Write the first article (consistent characters). Update YouTube video descriptions to link to the matching service page. |
| 4–8 | Launch `/brasil/` once the legal notice is final: remove `noindex`, add to the sitemap, add `en`/`pt-BR` hreflang with `/ai-commercials/`. Publish the DEU ROSA! concept with the same disclaimer standards. Second and third articles. Start community sharing and the credit requests. |
| 8–12 | First Search Console review: queries per page vs. the keyword map; rewrite titles/descriptions with low CTR; add FAQs for real questions clients asked; consider a case study for the first commissioned commercial (with permission). |

Success is measured in enquiries started (`contact_click`, `booking_click`, `generate_lead`) from organic landing
pages, not in page views.
