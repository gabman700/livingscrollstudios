#!/usr/bin/env node
// Weekly Search Console review from the Performance report's CSV export.
//
// In Search Console: Performance → Search results → set the dates (e.g. last 28 days, Search type: Web)
// → Export → Download CSV. Unzip it into a folder (it holds Queries.csv, Pages.csv, Countries.csv, ...).
//
//   node tools/seo/gsc-report.js <this-period-folder> [<previous-period-folder>] > report.md
//
// Search Console counts only real Google Search results, so this report is not affected by TrafficPeak or any
// other artificial traffic. Enquiries still come from GA4 key events and real messages (see docs/seo).
// Repository-only: tools/ is not published on the website.
'use strict';
const fs = require('fs');
const path = require('path');

const BRAND = /living\s*scroll|livingscroll/i;

// Queries grouped by the service page that should answer them (docs/seo/search-console.md, keyword map).
const CLUSTERS = [
  { page: '/ai-commercials/', re: /commercial|advert|\bads?\b|jingle|brand|product video|comercia|propaganda|publicidade/i },
  { page: '/uk-gospel/', re: /gospel|worship|hymn|praise/i },
  { page: '/biblical-films/', re: /bibl|bible|scripture|church|ministry|christian|faith|sermon|jesus|noah|david/i },
  { page: '/ai-music-videos/', re: /music video|lyric video|visuali[sz]er|afrobeats|amapiano|\br&b\b|song video|artist/i },
];
const MARKET_TERMS = /south africa|\bsa\b|nigeria|lagos|johannesburg|cape town|abuja|\buk\b|london|brasil|brazil/i;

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
function readTable(text) {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  return rows.slice(1).map(function (r) {
    const clicks = num(r[1]); const impressions = num(r[2]);
    return { key: r[0], clicks: clicks, impressions: impressions,
      ctr: impressions ? clicks / impressions : 0, position: num(r[4]) };
  });
}

function loadFolder(dir) {
  const out = {};
  if (!dir) return out;
  fs.readdirSync(dir).forEach(function (f) {
    const m = f.match(/^(Queries|Pages|Countries|Devices)\.csv$/i);
    if (m) out[m[1].toLowerCase()] = readTable(fs.readFileSync(path.join(dir, f), 'utf8'));
  });
  return out;
}

const pct = function (x) { return (x * 100).toFixed(1) + '%'; };
const pos = function (x) { return x ? x.toFixed(1) : '-'; };
const pathOf = function (u) { return String(u).replace(/^https?:\/\/(www\.)?livingscrollstudios\.com/, '') || '/'; };
const sum = function (rows, k) { return rows.reduce(function (a, r) { return a + r[k]; }, 0); };
function clusterOf(query) {
  const c = CLUSTERS.find(function (x) { return x.re.test(query); });
  return c ? c.page : 'unmapped';
}
function table(head, rows) {
  if (!rows.length) return '_None this period._\n';
  return '| ' + head.join(' | ') + ' |\n|' + head.map(function () { return '---'; }).join('|') + '|\n' +
    rows.map(function (r) { return '| ' + r.join(' | ') + ' |'; }).join('\n') + '\n';
}

// Thresholds are deliberately conservative: with little data, flag nothing rather than guess.
const MIN_IMPRESSIONS_CTR = 100;   // a page needs this many impressions before its CTR means anything
const LOW_CTR = 0.02;              // below 2% while ranking on page 1-2 → review title and description
const STRIKING = [8, 20];          // average position band where better content/links can reach page 1
const MIN_IMPRESSIONS_QUERY = 20;

function report(cur, prev) {
  prev = prev || {};
  const q = cur.queries || []; const p = cur.pages || [];
  const out = [];
  out.push('# Search Console review\n');
  out.push('Source: Google Search Console (real Google Search results only; no artificial traffic).\n');
  if (!q.length && !p.length) {
    out.push('No Queries.csv or Pages.csv found. Export Performance → Search results as CSV and unzip it.\n');
    return out.join('\n');
  }
  const brand = q.filter(function (r) { return BRAND.test(r.key); });
  const nonBrand = q.filter(function (r) { return !BRAND.test(r.key); });
  out.push('## Totals\n');
  out.push(table(['Measure', 'Clicks', 'Impressions', 'CTR'], [
    ['All pages', sum(p, 'clicks'), sum(p, 'impressions'), pct(sum(p, 'impressions') ? sum(p, 'clicks') / sum(p, 'impressions') : 0)],
    ['Brand queries (listed)', sum(brand, 'clicks'), sum(brand, 'impressions'), '-'],
    ['Non-brand queries (listed)', sum(nonBrand, 'clicks'), sum(nonBrand, 'impressions'), '-'],
  ]));
  out.push('Search Console hides rare queries for privacy, so listed queries add up to less than the page totals.\n');

  out.push('## Pages\n');
  const prevPages = new Map((prev.pages || []).map(function (r) { return [pathOf(r.key), r]; }));
  out.push(table(['Page', 'Clicks', 'Impressions', 'CTR', 'Avg position', 'Impressions change'],
    p.slice().sort(function (a, b) { return b.impressions - a.impressions; }).map(function (r) {
      const before = prevPages.get(pathOf(r.key));
      return [pathOf(r.key), r.clicks, r.impressions, pct(r.ctr), pos(r.position),
        before ? (r.impressions - before.impressions >= 0 ? '+' : '') + (r.impressions - before.impressions) : 'new'];
    })));

  out.push('## Pages with impressions but weak CTR (review title and description)\n');
  out.push(table(['Page', 'Impressions', 'CTR', 'Avg position'],
    p.filter(function (r) { return r.impressions >= MIN_IMPRESSIONS_CTR && r.position && r.position <= 20 && r.ctr < LOW_CTR; })
      .map(function (r) { return [pathOf(r.key), r.impressions, pct(r.ctr), pos(r.position)]; })));
  out.push('Only pages with at least ' + MIN_IMPRESSIONS_CTR + ' impressions, an average position of 20 or better and CTR under ' +
    pct(LOW_CTR) + '. Check the queries behind each page before rewriting.\n');

  out.push('## Near page 1 (average position ' + STRIKING[0] + '–' + STRIKING[1] + ')\n');
  out.push(table(['Query', 'Impressions', 'Clicks', 'Avg position', 'Should land on'],
    nonBrand.filter(function (r) { return r.impressions >= MIN_IMPRESSIONS_QUERY && r.position >= STRIKING[0] && r.position <= STRIKING[1]; })
      .sort(function (a, b) { return b.impressions - a.impressions; }).slice(0, 25)
      .map(function (r) { return [r.key, r.impressions, r.clicks, pos(r.position), clusterOf(r.key)]; })));

  if (prev.queries) {
    const before = new Map(prev.queries.map(function (r) { return [r.key, r]; }));
    out.push('## Queries gaining impressions\n');
    out.push(table(['Query', 'Impressions now', 'Before', 'Avg position', 'Should land on'],
      nonBrand.map(function (r) { const b = before.get(r.key); return { r: r, gain: r.impressions - (b ? b.impressions : 0), b: b }; })
        .filter(function (x) { return x.gain >= 10; })
        .sort(function (a, b) { return b.gain - a.gain; }).slice(0, 20)
        .map(function (x) { return [x.r.key, x.r.impressions, x.b ? x.b.impressions : 0, pos(x.r.position), clusterOf(x.r.key)]; })));
  }

  out.push('## Non-brand queries by service\n');
  const groups = {};
  nonBrand.forEach(function (r) { const c = clusterOf(r.key); (groups[c] = groups[c] || []).push(r); });
  out.push(table(['Service page', 'Queries', 'Impressions', 'Clicks', 'Market-specific queries'],
    Object.keys(groups).sort().map(function (k) {
      const g = groups[k];
      return [k, g.length, sum(g, 'impressions'), sum(g, 'clicks'), g.filter(function (r) { return MARKET_TERMS.test(r.key); }).length];
    })));
  const unmapped = (groups.unmapped || []).sort(function (a, b) { return b.impressions - a.impressions; }).slice(0, 15);
  if (unmapped.length) {
    out.push('Unmapped queries (new topics, or irrelevant searches to ignore):\n');
    out.push(table(['Query', 'Impressions', 'Clicks', 'Avg position'],
      unmapped.map(function (r) { return [r.key, r.impressions, r.clicks, pos(r.position)]; })));
  }

  if (cur.countries && cur.countries.length) {
    out.push('## Target markets\n');
    const want = /united states|united kingdom|south africa|nigeria|brazil/i;
    out.push(table(['Country', 'Clicks', 'Impressions', 'CTR', 'Avg position'],
      cur.countries.filter(function (r) { return want.test(r.key); })
        .map(function (r) { return [r.key, r.clicks, r.impressions, pct(r.ctr), pos(r.position)]; })));
  }
  return out.join('\n');
}

module.exports = { parseCsv: parseCsv, readTable: readTable, report: report, clusterOf: clusterOf };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error('Usage: node tools/seo/gsc-report.js <export-folder> [<previous-export-folder>]');
    process.exit(2);
  }
  process.stdout.write(report(loadFolder(args[0]), loadFolder(args[1])) + '\n');
}
