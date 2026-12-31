# SEO monitoring: weekly review, monthly scorecard, Day 7 / Week 4 / Week 8

Repository-only (`docs/` and `tools/` are not published). Companion to [`growth-plan.md`](growth-plan.md).

**Purpose:** measure genuine Google visibility and qualified enquiries. No website changes are made from this
routine unless the evidence rules in section 6 are met **and** you approve the change.

## 1. Measurement rules (apply to everything below)

| Use for SEO results | Do not use for SEO results |
|---|---|
| Search Console clicks, impressions, CTR, average position, searches, pages, countries | GA4 total users, sessions, page views or engagement (TrafficPeak inflates them) |
| Search Console Indexing → Pages | "Traffic" figures from TrafficPeak or any traffic service |
| GA4 key events, **filtered to Organic Search**, as a cross-check only | Brand searches (people who already know the name) counted as growth |
| The enquiry log: real people, real messages, real deposits | Rankings checked by hand in your own browser (personalised, misleading) |

- **TrafficPeak:** Search Console cannot contain it, because it counts only real Google Search results. GA4
  can. Write the dates TrafficPeak ran in the scorecard's "TrafficPeak running?" column, and as GA4
  annotations. For those periods, trust Search Console clicks over GA4 Organic Search sessions.
- **No invented baseline.** The baseline is whatever the first real export shows, even if it is zero. No figure
  is estimated or forecast, and no ranking is promised.

## 2. Exports to download

All from https://search.google.com/search-console, property **livingscrollstudios.com**.

| Export | Where | Settings | When | Save as |
|---|---|---|---|---|
| **A. Performance** (the main one) | Performance → Search results → Export (top right) → **Download CSV** | Search type **Web** · Date **Last 28 days** · **no Compare** tab · no filters | Every Monday | Unzip into `gsc-exports/YYYY-MM-DD/` (the export date) |
| **B. Indexing** | Indexing → Pages → Export → Download CSV | Default ("All known pages") | Monthly, first Monday | Unzip into `gsc-exports/YYYY-MM-DD-indexing/` |
| **C. Performance, 3 months** | As A, with Date **Last 3 months** | Web, no Compare | Week 8, then quarterly | `gsc-exports/YYYY-MM-DD-3m/` |

- Export A's zip contains `Queries.csv`, `Pages.csv`, `Countries.csv`, `Devices.csv`, `Dates.csv`,
  `Search appearance.csv` and `Filters.csv`. Keep the whole folder.
- **Never** use the Compare tab for exports: the report refuses them. It compares two separate exports instead.
- Keep `gsc-exports/` on your computer or in a private Google Drive folder. If it sits inside this repository
  folder, `.gitignore` stops it from being committed, but don't rely on that alone.
- Search Console data runs about 2 days behind, so Monday's export covers up to Saturday.

## 3. Weekly review (Monday, 15 minutes)

1. Download **export A** (section 2).
2. Run the report, comparing with last week's folder:

   ```bash
   node tools/seo/gsc-report.js gsc-exports/2027-01-14 gsc-exports/2027-01-07 > seo-reports/2027-01-14.md
   ```

   Or send me the two unzipped folders, and I'll run it.
3. Read the report top to bottom (section 4 explains each part). Note any **flags** in the summary line.
4. URL Inspection: any service page **missing** from the report's Pages table → paste its address in the
   search bar at the top → read "Page indexing". "URL is on Google" is good. Anything else: note the reason
   (section 5).
5. Enquiry log: add every new enquiry (section 7). Copy the template `docs/seo/templates/enquiry-log.csv` into a
   **private** Google Sheet first. Never put names, emails or phone numbers in this repository.
6. Decide: **no action** (the normal answer in the first weeks), or note a candidate for the monthly review.
   Never change a page because of a single week.

## 4. Reading the report

| Section | What it shows | How it's decided | What to do |
|---|---|---|---|
| **Summary** | Clicks, impressions, CTR, position for all searches, then non-brand and brand totals | Totals from `Dates.csv`, same as the Search Console chart | Watch **non-brand** clicks and impressions: that is the SEO result |
| **Brand vs non-brand** | Brand = the search contains the studio's name: "living scroll", "livingscroll", typos like "living scrol", "LSS studios" | Pattern `BRAND` at the top of `tools/seo/gsc-report.js`; edit it if people use another name | Brand clicks reflect reputation and social media, not SEO. Report them apart |
| **Pages** | Each page's clicks, impressions, CTR, average position, change since last export | `Pages.csv` | A service page missing here had no impressions: check indexing |
| **Weak CTR** | Pages Google shows but people rarely click | ≥100 impressions **and** average position ≤20 **and** CTR <2% | Candidate for a title/description rewrite at the monthly review, only after reading the page's searches |
| **Near page 1** | Non-brand searches at average position 8–20 with ≥20 impressions, and the page that should answer them | `Queries.csv` + keyword map | Best opportunities: a better section or FAQ on that page, a case study, genuine links |
| **Rising searches** | Non-brand searches that gained ≥10 impressions since the previous export, including new ones | Two exports compared | Act only if it rises 2+ weeks in a row. Week-to-week exports share 21 of 28 days, so they show direction, not size |
| **By service** | Non-brand searches grouped under `/ai-music-videos/`, `/ai-commercials/`, `/biblical-films/`, `/uk-gospel/` or "unmapped" | Keyword patterns in the tool | Unmapped: a new topic worth content, or an irrelevant search to ignore |
| **Target markets** | US, UK, South Africa, Nigeria, Brazil | `Countries.csv` | Brazil stays near zero while `/brasil/` is noindex: expected |

"Average position" is an average over every time the site appeared. Position 9.5 does not mean the page sits at
#9 for everyone.

## 5. Indexing statuses (export B / URL Inspection)

| Status | Meaning | Action |
|---|---|---|
| Indexed / "URL is on Google" | Can appear in results | None |
| Discovered – currently not indexed | Google knows the URL but hasn't crawled it yet | Normal for weeks on a new site. Request indexing once; then wait. Genuine links help |
| Crawled – currently not indexed | Crawled, not yet chosen | Wait 4 weeks; if it persists, review the page's depth and uniqueness at the monthly review |
| Excluded by "noindex" | Deliberate for `/brasil/`, `/brasil/privacidade.html`, `/uk-gospel/thanks.html`, the 404 page | Expected. A service page here would be an error: tell me at once |
| Alternate page with proper canonical / Page with redirect | `www`, `/nigeria` without slash, etc. | Expected |
| Not found (404) | A broken or old address | Tell me if it is one of the site's own pages |

**Service pages to track (4):** `/ai-music-videos/`, `/ai-commercials/`, `/biblical-films/`, `/uk-gospel/`.
Market pages (`/south-africa/`, `/nigeria/`) and the homepage are tracked too, but the scorecard counts the 4
service pages.

## 6. When a change is justified (evidence rules)

A website change is proposed only when **all** of these hold, and it goes ahead only with your approval:

- the signal appears in **two monthly reviews in a row**, or 4+ consecutive weekly reports;
- the page has ≥100 impressions in the 28-day window (for CTR changes);
- you've read the actual searches behind the page;
- **one change per page**, recorded in the scorecard's "Changes made this month" column, then judged after 4 weeks.

## 7. Enquiries and lead quality

The enquiry log (`docs/seo/templates/enquiry-log.csv` → copy to a private Google Sheet) records every real
enquiry. Ask each one: **"How did you find us?"**

- **Organic enquiry:** "How they found us" = Google search, or the landing page is a service page reached from
  Google.
- **Qualified:** the service is one the studio offers, it fits a published package or a realistic budget for a
  quoted project, and the timeline is realistic. Mark yes/no; "unknown" counts as no until clarified.
- **Lead quality** = qualified organic enquiries ÷ organic enquiries. Report it from 5+ organic enquiries;
  below that, list them individually.
- GA4 key events (`contact_click`, `booking_click`, `generate_lead`), filtered to Session default channel group =
  **Organic Search**, are a cross-check: a click is a *started* enquiry, not an enquiry. If GA4 Organic Search
  sessions are more than ~30% above Search Console clicks for the same pages and dates, note "GA4 contaminated"
  in the scorecard and rely on Search Console plus the log.

## 8. Monthly scorecard (first Monday of the month)

Copy `docs/seo/templates/monthly-scorecard.csv` into the same private Sheet. One row per month, from
**non-overlapping** 28-day exports, i.e. this month's export A and the one from 4 weeks earlier.

| Column | Source |
|---|---|
| Non-brand clicks / impressions, brand clicks | Report → Summary |
| Total clicks, impressions, CTR, average position | Report → Summary |
| Service pages indexed (of 4) | Export B or URL Inspection |
| Service pages with impressions (of 4) | Report → Pages |
| Searches near page 1 | Report → Summary flags |
| Organic enquiries, qualified, quotes, deposits | Enquiry log |
| GA4 organic key events | GA4 → Reports → Engagement → Events, filter Organic Search |
| GA4 check | "OK" or "contaminated" (section 7) |
| TrafficPeak running? | Dates, or "no" |
| Changes made this month | Page and change, or "none" |

**Read it like this:** the trend that matters, in order:
1. service pages indexed;
2. non-brand impressions;
3. non-brand clicks;
4. qualified organic enquiries.

Total traffic is not on the scorecard.

## 9. Operating guide: Day 7, Week 4, Week 8

### Day 7 (about 7 January 2027): first look
**Download:** export A, plus a screenshot of Indexing → Pages.
**Run:** `node tools/seo/gsc-report.js gsc-exports/<date>`, with no previous folder yet.
**Expect:** very little, possibly "No search data in this export yet". That is normal for a property verified
a week earlier.
**Check:**
- Which of the 4 service pages are indexed? Use URL Inspection on each, and request indexing once for any that
  aren't and haven't been requested yet.
- Sitemap still "Success".
- Do brand searches appear? That shows Google associates the name with the site.

**Record:** this export as the **first observation**, not a baseline month (it covers mostly days before the site
was verified and the new pages existed). Start the enquiry log and the scorecard Sheet.
**Don't:** change anything on the website.

### Week 4 (about 28 January 2027): the first real baseline
**Download:** export A (Last 28 days: now almost entirely after the launch) and export B.
**Run:** the report against last week's folder.
**This is the baseline:** fill the first scorecard row from it. Whatever it shows (zero is a valid baseline) is
what later months are compared with.
**Interpret:**
- **Service pages indexed (of 4):** the first goal. Any still "Discovered – not indexed": normal, keep earning
  genuine links (YouTube descriptions, profiles).
- **Non-brand impressions by service:** which services Google is starting to match. Note the first
  near-page-1 searches; no action yet.
- **Countries:** which target markets are appearing.

**Don't:** rewrite titles yet. There isn't enough data for the CTR rule.

### Week 8 (about 25 February 2027): first comparison
**Download:** export A (compare with the Week 4 folder: the two windows don't overlap), export B, and
export C (last 3 months).
**Run:** `node tools/seo/gsc-report.js gsc-exports/<week 8> gsc-exports/<week 4>` and fill the second scorecard
row.
**Interpret:**
- **Up:** more service pages indexed, rising non-brand impressions. The site is gaining visibility, even before
  clicks.
- **Flat at zero:** check indexing first, then whether genuine links were added. Don't conclude anything about
  the content yet.
- **Weak CTR flags:** only now can one qualify (≥100 impressions). If the same page is flagged in weekly
  reports since Week 4, I'll propose one title/description change, for your approval.
- **Near page 1 searches** that appear at both Week 4 and Week 8 are the shortlist for the first case study or
  article. Your approval is needed before anything is published.
- **Enquiries:** count organic and qualified enquiries from the log. With fewer than 5, list them individually
  instead of a percentage.

**Decide (with me):** at most one approved website change and one content piece for the next 4 weeks, chosen
from the evidence.
