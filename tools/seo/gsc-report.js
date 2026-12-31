#!/usr/bin/env node
// Living Scroll Studios: weekly Search Console review.
//
// WHAT IT NEEDS
//   One Search Console export: Performance → Search results → Search type "Web", Date "Last 28 days"
//   (no "Compare" tab) → Export (top right) → Download CSV. That gives a .zip; unzip it into a folder named after
//   the day you exported it, e.g. gsc-exports/2027-01-07/. The folder holds Queries.csv, Pages.csv,
//   Countries.csv, Devices.csv, Dates.csv and Filters.csv. Keep every week's folder: the report compares two.
//
// HOW TO RUN (from the repository folder; needs Node.js)
//   node tools/seo/gsc-report.js gsc-exports/2027-01-07                         first week
//   node tools/seo/gsc-report.js gsc-exports/2027-01-14 gsc-exports/2027-01-07  later weeks: this week, then last week
//   node tools/seo/gsc-report.js gsc-exports/2027-01-14 > report.md              save the report to a file
//
// Keep the export folders OUTSIDE this repository, or at least never commit them: the repository is public.
//
// Search Console counts only real Google Search results, so TrafficPeak and other artificial traffic cannot
// appear here. Thresholds and the brand pattern are below; docs/seo/monitoring.md explains each section.
// Repository-only: tools/ is not published on the website.
'use strict';
const fs = require('fs');
const path = require('path');

// Searches that contain the studio's name are "brand": people who already know you. They are reported apart and
// never counted as SEO growth. Add any other name people use for the studio here.
const BRAND = /living\s*scrol|livingscrol|\blss\s*studios?\b/i;

// Which page should answer a search, by the keyword map (docs/seo/growth-plan.md, section 4). First match wins.
const CLUSTERS = [
  { page: '/ai-commercials/', re: /commercial|advert|\bads?\b|jingle|brand|product video|comercia|propaganda|publicidade/i },
  { page: '/uk-gospel/', re: /gospel|worship|hymn|praise/i },
  { page: '/biblical-films/', re: /bibl|bible|scripture|church|ministry|christian|faith|sermon|jesus|noah|david/i },
  { page: '/ai-music-videos/', re: /music video|lyric video|visuali[sz]er|afrobeats|amapiano|\br&b\b|song video|artist/i },
];
const MARKET_TERMS = /south africa|\bsa\b|nigeria|lagos|johannesburg|cape town|abuja|\buk\b|london|brasil|brazil/i;
const TARGET_COUNTRIES = /united states|united kingdom|south africa|nigeria|brazil/i;

// Thresholds are deliberately conservative: with little data the report flags nothing rather than guess.
const MIN_IMPRESSIONS_CTR = 100;   // a page needs this many impressions before its CTR means anything
const LOW_CTR = 0.02;              // under 2% while averaging position 20 or better → review title and description
const STRIKING = [8, 20];          // average position 8-20: bottom of page 1 or on page 2
const MIN_IMPRESSIONS_QUERY = 20;  // a search needs this many impressions to be listed as near page 1
const MIN_GAIN = 10;               // impressions gained since the previous export to count as rising

function parseCsv(text) {
  const rows = []; let row = []; let field = ''; let q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(function (f) { return f !== ''; })) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some(function (f) { return f !== ''; })) rows.push(row);
  return rows;
}

const num = function (s) { return parseFloat(String(s).replace(/[%,]/g, '')) || 0; };

// Rows of {key, clicks, impressions, ctr (0-1), position} from one export CSV.
// An export made with the "Compare" tab has two sets of columns; it is refused rather than misread.
function readTable(text, name) {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  if (rows[0].length > 5) {
    throw new Error((name || 'CSV') + ' has ' + rows[0].length + ' columns: it looks like a "Compare" export. ' +
      'Export again with a single date range (no Compare tab).');
  }
  return rows.slice(1).map(function (r) {
    const clicks = num(r[1]); const impressions = num(r[2]);
    return { key: r[0], clicks: clicks, impressions: impressions,
      ctr: impressions ? clicks / impressions : 0, position: num(r[4]) };
  });
}

// Filters.csv: rows such as "Search type,Web" and "Date,Last 28 days".
function readFilters(text) {
  const out = {};
  parseCsv(text).slice(1).forEach(function (r) { if (r[0]) out[r[0].trim().toLowerCase()] = (r[1] || '').trim(); });
  return out;
}

function loadFolder(dir) {
  const out = {};
  if (!dir) return out;
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error('Not a folder: ' + dir + ' (unzip the export first)');
  fs.readdirSync(dir).forEach(function (f) {
    const full = path.join(dir, f);
    const m = f.match(/^(Queries|Pages|Countries|Devices|Dates)\.csv$/i);
    if (m) out[m[1].toLowerCase()] = readTable(fs.readFileSync(full, 'utf8'), f);
    else if (/^Filters\.csv$/i.test(f)) out.filters = readFilters(fs.readFileSync(full, 'utf8'));
  });
  out.label = path.basename(path.resolve(dir));
  return out;
}

const pct = function (x) { return (x * 100).toFixed(1) + '%'; };
const pos = function (x) { return x ? x.toFixed(1) : '-'; };
const signed = function (x) { return (x > 0 ? '+' : '') + x; };
const pathOf = function (u) { return String(u).replace(/^https?:\/\/(www\.)?livingscrollstudios\.com/, '') || '/'; };
const sum = function (rows, k) { return rows.reduce(function (a, r) { return a + r[k]; }, 0); };
function clusterOf(query) {
  const c = CLUSTERS.find(function (x) { return x.re.test(query); });
  return c ? c.page : 'unmapped';
}
function table(head, rows, none) {
  if (!rows.length) return '_' + (none || 'None this period.') + '_\n';
  return '| ' + head.join(' | ') + ' |\n|' + head.map(function () { return '---'; }).join('|') + '|\n' +
    rows.map(function (r) { return '| ' + r.join(' | ') + ' |'; }).join('\n') + '\n';
}
// Totals: Dates.csv (one row per day) matches the Search Console chart; page rows double-count a little.
function totals(data) {
  const src = (data.dates && data.dates.length) ? data.dates : (data.pages || []);
  const clicks = sum(src, 'clicks'); const impressions = sum(src, 'impressions');
  const position = data.dates && data.dates.length && impressions
    ? data.dates.reduce(function (a, r) { return a + r.position * r.impressions; }, 0) / impressions : 0;
  return { clicks: clicks, impressions: impressions, ctr: impressions ? clicks / impressions : 0, position: position };
}

function report(cur, prev) {
  prev = prev || {};
  const q = cur.queries || []; const p = cur.pages || [];
  const out = [];
  const f = cur.filters || {};
  out.push('# Search Console weekly review' + (cur.label ? ' (' + cur.label + ')' : '') + '\n');
  out.push('Period: ' + (f.date || 'not stated (Filters.csv missing)') + ' · Search type: ' + (f['search type'] || 'not stated') +
    (prev.label ? ' · Compared with the export of ' + prev.label : '') + '\n');
  out.push('Source: Google Search Console. It counts only real Google Search results, so TrafficPeak and other ' +
    'artificial visits are not in these figures. Search Console data runs about 2 days behind.\n');
  if (f['search type'] && !/^web$/i.test(f['search type'])) {
    out.push('**Warning:** this export is for "' + f['search type'] + '", not Web. Export again with Search type: Web.\n');
  }
  if (!q.length && !p.length) {
    out.push('**No search data in this export yet.** That is normal for a new property. Nothing is estimated. ' +
      'Check Indexing → Pages instead, and export again next week.\n');
    return out.join('\n');
  }

  const brand = q.filter(function (r) { return BRAND.test(r.key); });
  const nonBrand = q.filter(function (r) { return !BRAND.test(r.key); });
  const t = totals(cur); const tp = prev.pages || prev.dates ? totals(prev) : null;
  const weakCtr = p.filter(function (r) { return r.impressions >= MIN_IMPRESSIONS_CTR && r.position && r.position <= 20 && r.ctr < LOW_CTR; });
  const near = nonBrand.filter(function (r) { return r.impressions >= MIN_IMPRESSIONS_QUERY && r.position >= STRIKING[0] && r.position <= STRIKING[1]; })
    .sort(function (a, b) { return b.impressions - a.impressions; }).slice(0, 25);
  const before = new Map((prev.queries || []).map(function (r) { return [r.key, r]; }));
  const rising = prev.queries ? nonBrand.map(function (r) { const b = before.get(r.key); return { r: r, gain: r.impressions - (b ? b.impressions : 0), b: b }; })
    .filter(function (x) { return x.gain >= MIN_GAIN; }).sort(function (a, b) { return b.gain - a.gain; }).slice(0, 20) : null;

  out.push('## Summary\n');
  out.push(table(['Measure', 'This export', 'Previous export', 'Change'], [
    ['Clicks (all searches)', t.clicks, tp ? tp.clicks : '-', tp ? signed(t.clicks - tp.clicks) : '-'],
    ['Impressions (all searches)', t.impressions, tp ? tp.impressions : '-', tp ? signed(t.impressions - tp.impressions) : '-'],
    ['CTR', pct(t.ctr), tp ? pct(tp.ctr) : '-', '-'],
    ['Average position', pos(t.position), tp ? pos(tp.position) : '-', '-'],
    ['Non-brand clicks (listed searches)', sum(nonBrand, 'clicks'), prev.queries ? sum(prev.queries.filter(function (r) { return !BRAND.test(r.key); }), 'clicks') : '-', '-'],
    ['Non-brand impressions (listed searches)', sum(nonBrand, 'impressions'), prev.queries ? sum(prev.queries.filter(function (r) { return !BRAND.test(r.key); }), 'impressions') : '-', '-'],
    ['Brand clicks (listed searches)', sum(brand, 'clicks'), prev.queries ? sum(prev.queries.filter(function (r) { return BRAND.test(r.key); }), 'clicks') : '-', '-'],
  ]));
  out.push('Flags: ' + weakCtr.length + ' page(s) with weak CTR · ' + near.length + ' search(es) near page 1' +
    (rising ? ' · ' + rising.length + ' rising search(es)' : ' · rising searches need a previous export') + '\n');
  out.push('Non-brand searches are the SEO result: people who found the studio without knowing its name. ' +
    'Search Console hides rare searches for privacy, so listed searches add up to less than the totals. ' +
    'The previous export usually covers 21 of the same 28 days, so week-to-week changes show direction, not size.\n');

  out.push('## Pages\n');
  const prevPages = new Map((prev.pages || []).map(function (r) { return [pathOf(r.key), r]; }));
  out.push(table(['Page', 'Clicks', 'Impressions', 'CTR', 'Avg position', 'Impressions change'],
    p.slice().sort(function (a, b) { return b.impressions - a.impressions; }).map(function (r) {
      const b = prevPages.get(pathOf(r.key));
      return [pathOf(r.key), r.clicks, r.impressions, pct(r.ctr), pos(r.position), prev.pages ? (b ? signed(r.impressions - b.impressions) : 'new') : '-'];
    })));
  out.push('A service page missing from this list had no impressions: check it in Indexing → Pages or URL Inspection.\n');

  out.push('## Pages with impressions but weak CTR\n');
  out.push(table(['Page', 'Impressions', 'CTR', 'Avg position'],
    weakCtr.map(function (r) { return [pathOf(r.key), r.impressions, pct(r.ctr), pos(r.position)]; }),
    'None: no page has enough impressions to judge yet, or CTR is healthy.'));
  out.push('Listed only with at least ' + MIN_IMPRESSIONS_CTR + ' impressions, average position 20 or better and CTR under ' +
    pct(LOW_CTR) + '. Meaning: Google shows the page but few people click. Before changing anything, open the page in ' +
    'Performance → Pages → Queries and check the title and description answer those searches. One page at a time, ' +
    'then wait 4 weeks.\n');

  out.push('## Searches near page 1 (average position ' + STRIKING[0] + '–' + STRIKING[1] + ', non-brand)\n');
  out.push(table(['Search', 'Impressions', 'Clicks', 'Avg position', 'Should land on'],
    near.map(function (r) { return [r.key, r.impressions, r.clicks, pos(r.position), clusterOf(r.key)]; }),
    'None with ' + MIN_IMPRESSIONS_QUERY + '+ impressions yet.'));
  out.push('Meaning: Google already considers the studio relevant, at the bottom of page 1 or on page 2. These are the ' +
    'best candidates for a better answer on the mapped page (a section, an FAQ, a case study) and for genuine links. ' +
    '"unmapped" means no service page covers it: decide whether it is a real opportunity or an irrelevant search.\n');

  out.push('## Rising searches (non-brand)\n');
  if (!rising) out.push('_Needs a previous export: run the report with last week\'s folder as the second argument._\n');
  else {
    out.push(table(['Search', 'Impressions now', 'Before', 'Avg position', 'Should land on'],
      rising.map(function (x) { return [x.r.key, x.r.impressions, x.b ? x.b.impressions : 0, pos(x.r.position), clusterOf(x.r.key)]; }),
      'No search gained ' + MIN_GAIN + '+ impressions since the previous export.'));
    out.push('Meaning: demand Google is starting to match to the site. One week is noise; act on a search that rises ' +
      'two or more weeks in a row.\n');
  }

  out.push('## Non-brand searches by service\n');
  const groups = {};
  nonBrand.forEach(function (r) { const c = clusterOf(r.key); (groups[c] = groups[c] || []).push(r); });
  out.push(table(['Service page', 'Searches', 'Impressions', 'Clicks', 'With a market name'],
    Object.keys(groups).sort().map(function (k) {
      const g = groups[k];
      return [k, g.length, sum(g, 'impressions'), sum(g, 'clicks'), g.filter(function (r) { return MARKET_TERMS.test(r.key); }).length];
    })));
  const unmapped = (groups.unmapped || []).sort(function (a, b) { return b.impressions - a.impressions; }).slice(0, 15);
  if (unmapped.length) {
    out.push('Top unmapped searches:\n');
    out.push(table(['Search', 'Impressions', 'Clicks', 'Avg position'],
      unmapped.map(function (r) { return [r.key, r.impressions, r.clicks, pos(r.position)]; })));
  }

  if (cur.countries && cur.countries.length) {
    out.push('## Target markets\n');
    out.push(table(['Country', 'Clicks', 'Impressions', 'CTR', 'Avg position'],
      cur.countries.filter(function (r) { return TARGET_COUNTRIES.test(r.key); })
        .map(function (r) { return [r.key, r.clicks, r.impressions, pct(r.ctr), pos(r.position)]; }),
      'No impressions from the US, UK, South Africa, Nigeria or Brazil yet.'));
  }
  out.push('---\nNot in this report: indexing (Indexing → Pages) and enquiries (enquiry log and GA4 key events, ' +
    'Organic Search only). Both go on the monthly scorecard.\n');
  return out.join('\n');
}

module.exports = { parseCsv: parseCsv, readTable: readTable, readFilters: readFilters, loadFolder: loadFolder,
  report: report, clusterOf: clusterOf, BRAND: BRAND };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === '-h' || args[0] === '--help') {
    console.error([
      'Usage: node tools/seo/gsc-report.js <this-week-folder> [<previous-week-folder>]',
      '',
      'Each folder is one unzipped Search Console export: Performance → Search results,',
      'Search type Web, Last 28 days, no Compare → Export → Download CSV.',
      'Example: node tools/seo/gsc-report.js gsc-exports/2027-01-14 gsc-exports/2027-01-07 > report.md',
      'Guide: docs/seo/monitoring.md',
    ].join('\n'));
    process.exit(args.length ? 0 : 2);
  }
  try {
    process.stdout.write(report(loadFolder(args[0]), loadFolder(args[1])) + '\n');
  } catch (e) {
    console.error('Error: ' + e.message);
    process.exit(1);
  }
}
