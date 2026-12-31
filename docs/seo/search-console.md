# Google Search Console setup and organic growth plan

Status checked on 31 December 2026 against the live site (`main` = `f64cfdc`). Repository-only file: `docs/` is
not published on livingscrollstudios.com.

## 1. Live site: what is already correct

| Check | Result |
|---|---|
| `robots.txt` | `User-agent: *`, `Allow: /`, `Sitemap: https://livingscrollstudios.com/sitemap.xml`. Nothing is blocked. |
| Sitemap | 8 URLs, all return 200 and are their own canonical: `/`, `/ai-music-videos/`, `/ai-commercials/`, `/biblical-films/`, `/uk-gospel/`, `/south-africa/`, `/nigeria/`, `/privacy.html`. South Africa and Nigeria carry their `en-ZA`/`en-NG` hreflang pair. |
| Excluded from the sitemap | `/brasil/` and `/brasil/privacidade.html` (`noindex, nofollow`, awaiting the final privacy notice), `/uk-gospel/thanks.html` (`noindex`), `/booking-request/` (checkout step: indexable, deliberately not submitted). Review checklists, tests and these notes return 404. |
| Canonicals | Every crawled page has a self-referencing `https://livingscrollstudios.com/...` canonical. `www` → apex and `/brasil` → `/brasil/` are single 301s. |
| Titles / descriptions | Indexable pages: titles 38–68 characters, descriptions 129–155. All unique. |
| Structured data | Valid JSON-LD: homepage (Organization, WebSite, 3 Services), service pages (WebPage, BreadcrumbList, Service; ItemList on music videos; VideoObject on commercials). No ratings, reviews, addresses or awards. |
| Internal links | 11 pages crawled from the homepage and sitemap; no broken internal links. |

Not checkable from here: Google's Rich Results Test and URL Inspection (they need a browser or the owner's
Search Console account).

## 2. Is Search Console already connected?

**Update, 31 Dec 2026:** verified by the owner (DNS TXT record confirmed public), sitemap submitted (Success, 8
URLs), GA4 linked. Current status, baseline and plan: [`growth-plan.md`](growth-plan.md). The notes below record
the pre-verification check.

- **DNS:** no `google-site-verification` TXT record on `livingscrollstudios.com`, so a Domain property has not been
  verified by DNS.
- **Site:** no verification `<meta>` tag and no `google*.html` file.
- **Google Analytics:** GA4 loads only after cookie consent, so Search Console cannot use it to verify.

So verification by DNS, HTML file or tag is not in place. Before starting, open
https://search.google.com/search-console with the studio's Google account and check the property list: if
`livingscrollstudios.com` (Domain) or `https://livingscrollstudios.com/` (URL prefix) already appears, use it and
skip to section 4. Someone else may also have added it with their own account; Settings → Users and permissions
shows who.

## 3. Verify the domain by DNS (Squarespace Domains)

The domain's DNS is hosted by **Squarespace Domains** (`nsd1-4.squarespacedns.com`). There is no Cloudflare in
front of the site: it is served directly by GitHub Pages.

Records that are live and must **not** be changed:

| Host | Type | Value | Used for |
|---|---|---|---|
| `@` | A ×4 | `185.199.108.153`, `.109.153`, `.110.153`, `.111.153` | GitHub Pages website |
| `www` | CNAME | `gabman700.github.io` | GitHub Pages website |
| `@` | MX | `1 smtp.google.com` | Google Workspace email |
| `@` | TXT | `v=spf1 include:_spf.google.com ~all` | Email sender check (SPF) |
| `google._domainkey` | TXT | `v=DKIM1; k=rsa; p=…` | Email signing (DKIM) |

Steps:

1. In Search Console: **Add property → Domain** → enter `livingscrollstudios.com` (no `https://`, no `www`).
2. If Google offers to verify automatically through Squarespace ("Start verification"), you can use it: it adds
   the same TXT record for you. Otherwise choose **Any DNS provider**, and copy the
   `google-site-verification=…` value.
3. In Squarespace: **Domains** → `livingscrollstudios.com` → **DNS** → **DNS Settings** → **Custom records** →
   **Add record**:
   - Type: `TXT`
   - Host: `@`
   - Data: the full `google-site-verification=…` value
   - Save.
4. **Add a new record.** Do not edit the existing SPF TXT record, and do not touch the A, CNAME, MX or DKIM
   records or any Google Workspace preset. Two TXT records on `@` (SPF + verification) is normal.
5. Back in Search Console, click **Verify**. It usually works within minutes; it can take up to a day. If it
   fails, wait an hour and try again rather than changing records.
6. Leave the TXT record in place permanently: Google re-checks it.

## 4. After verification

1. **Sitemaps** → enter `sitemap.xml` → Submit. Expect "Success" and 8 discovered URLs.
2. **URL Inspection** → paste each URL → **Request indexing**, in this order:
   1. `https://livingscrollstudios.com/ai-music-videos/`
   2. `https://livingscrollstudios.com/ai-commercials/`
   3. `https://livingscrollstudios.com/biblical-films/`
   4. `https://livingscrollstudios.com/uk-gospel/`
   5. `https://livingscrollstudios.com/` (only if "URL is not on Google" or the indexed version is old)

   Requesting indexing does not guarantee it; there is a daily quota, so do not repeat requests.
   Do **not** request `/brasil/` while it is `noindex`.
3. In URL Inspection for each page, check "Page indexing" (no "Excluded by noindex") and "Enhancements"
   (Breadcrumbs, Videos on `/ai-commercials/`).
4. **Settings → Associations**: link the GA4 property, so Search Console queries appear in Analytics.
5. In GA4 **Admin → Events**: mark `contact_click`, `booking_click` and `generate_lead` as **key events**.
6. Optional: run https://search.google.com/test/rich-results on `/ai-commercials/` and `/ai-music-videos/`.

## 5. Measuring real organic results (and excluding TrafficPeak)

**Source of truth: Search Console.** Its impressions, clicks, queries and pages count only real Google search
results, so they are the primary SEO measure.

**TrafficPeak or any artificial traffic must be excluded from every SEO measurement:**

- Do not use total GA4 sessions, page views or "engagement" as SEO success figures: artificial visits inflate them.
- Recommended: stop using TrafficPeak or any paid traffic service. Google treats automated or paid clicks and
  traffic meant to manipulate search signals as spam (click manipulation). Paid traffic can also pollute GA4 data
  in ways that cannot be filtered out afterwards.
- If it has been or is running, note its start and end dates as GA4 annotations, and in GA4 build an exploration
  limited to **Session default channel group = Organic Search** *and* compare those sessions with Search Console
  clicks for the same pages and dates. If GA4 "organic" sessions are much higher than Search Console clicks, treat
  the GA4 figure as contaminated and report Search Console clicks instead.
- Count success as **real enquiries**: `contact_click`, `booking_click`, `generate_lead` from Organic Search
  landing pages, plus emails and WhatsApp messages that say they found you on Google, and deposits paid. Ask new
  enquirers "How did you find us?" and record it.

Weekly scorecard (Search Console, last 28 days, compared with the previous period):

| Measure | Where |
|---|---|
| Impressions and clicks per service page | Performance → Pages |
| Top queries per page (do they match the keyword map?) | Performance → Pages → click a page → Queries |
| Clicks by country: US, GB, ZA, NG (BR once `/brasil/` is indexed) | Performance → Countries |
| Indexed vs not indexed pages | Indexing → Pages |
| Organic enquiries started (key events by landing page) | GA4 → Reports → Engagement → Landing page, filtered to Organic Search |

## 6. 90-day organic plan

The plan is about genuine search traffic and enquiries only. No paid traffic, no link schemes, no mass content.

| When | Owner | Actions | Done when |
|---|---|---|---|
| Days 1–7 | You | Verify the domain (section 3), submit the sitemap, request indexing for the 4 priority pages, link GA4, mark key events. Stop TrafficPeak. | Property verified; sitemap "Success"; key events marked |
| Days 1–14 | You | Add links to the matching service page in the descriptions of your top YouTube videos (music videos → `/ai-music-videos/`, faith films → `/biblical-films/`), and on Instagram and LinkedIn profiles. | Links live |
| Days 7–21 | Claude (with approval) | Small fixes: set the VideoObject `uploadDate` to the publication date (31 Dec 2026); self-hosted 1200×630 social images; self-hosted fonts for faster mobile loading. | Approved and merged |
| Weeks 3–6 | You + Claude | First article, from real work: how a consistent artist is kept across an AI music video, with stills from Yebo or Midnight Bloom. Second: what to send before your music video starts. | 2 articles live, each linking to `/ai-music-videos/` |
| Weeks 4–8 | You | Finalise the Brazil privacy notice with your lawyer. Then (with approval): remove `/brasil/` `noindex`, add it to the sitemap, add the `en`/`pt-BR` hreflang pair with `/ai-commercials/`, request indexing. | `/brasil/` indexed |
| Weeks 4–10 | You | Legitimate mentions: credits with links in client and collaborator video descriptions; a portfolio on Behance/Vimeo linking to service pages; one pitch to a Christian or music publication about AI filmmaking done responsibly. No paid or exchanged links. | 3–5 real mentions |
| Weeks 6–10 | You + Claude | Ministry article: how a Bible story is scripted and approved before production. Commercials article: making YES PRA TUDO! (with the disclaimer). | 2 more articles |
| Weeks 10–13 | Claude | First Search Console review: queries per page vs. the keyword map; rewrite titles and descriptions for pages with impressions but low click-through; add FAQs for real questions clients asked; report organic enquiries by page. | Review report |

What not to expect: new sites and pages often take weeks to be indexed and months to rank. No ranking or traffic
figures are promised.
