// Tests for tools/seo/gsc-report.js. The CSV rows below are made-up test input, not Search Console data.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { parseCsv, readTable, loadFolder, report, clusterOf, BRAND } = require('../tools/seo/gsc-report.js');

const TOOL = path.join(__dirname, '..', 'tools', 'seo', 'gsc-report.js');
const pages = '\uFEFFTop pages,Clicks,Impressions,CTR,Position\r\n' +
  'https://livingscrollstudios.com/ai-music-videos/,1,400,0.25%,9.5\r\n' +
  'https://livingscrollstudios.com/uk-gospel/,6,120,5%,7\r\n' +
  'https://livingscrollstudios.com/biblical-films/,0,30,0%,30\r\n';
const queries = 'Top queries,Clicks,Impressions,CTR,Position\n' +
  'living scroll studios,5,20,25%,1.2\n' +
  '"ai music video, nigeria",0,60,0%,12.3\n' +
  'gospel music video uk,2,45,4.4%,8.1\n' +
  'cheap logo design,0,25,0%,40\n';
const dates = 'Date,Clicks,Impressions,CTR,Position\n2027-01-01,4,300,1.3%,10\n2027-01-02,3,200,1.5%,20\n';
const filters = 'Filter,Value\nSearch type,Web\nDate,Last 28 days\n';
const prevQueries = 'Top queries,Clicks,Impressions,CTR,Position\n"ai music video, nigeria",0,10,0%,30\n';

function folder(name, files) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gsc-')), name);
  fs.mkdirSync(dir);
  Object.keys(files).forEach(function (f) { fs.writeFileSync(path.join(dir, f), files[f]); });
  return dir;
}
const section = function (md, title) { return md.split('## ' + title)[1].split('\n## ')[0]; };

test('parses quoted fields, BOM and CRLF from a Search Console export', function () {
  const rows = parseCsv(queries);
  assert.equal(rows.length, 5);
  assert.deepEqual(rows[2], ['ai music video, nigeria', '0', '60', '0%', '12.3']);
  const t = readTable(pages);
  assert.equal(t[0].key, 'https://livingscrollstudios.com/ai-music-videos/');
  assert.equal(t[0].impressions, 400);
  assert.equal(t[0].position, 9.5);
});

test('refuses a "Compare" export instead of misreading its columns', function () {
  const compare = 'Top queries,Last 28 days Clicks,Previous period Clicks,Last 28 days Impressions,Previous period Impressions,CTR,CTR,Position,Position\nx,1,0,10,5,1%,0%,9,12\n';
  assert.throws(function () { readTable(compare, 'Queries.csv'); }, /Compare/);
});

test('separates brand searches, including spacing and typo variants', function () {
  ['living scroll studios', 'livingscroll', 'living scrol studio', 'LSS studios'].forEach(function (q) { assert.ok(BRAND.test(q), q); });
  ['scroll animation', 'ai music video', 'living water worship'].forEach(function (q) { assert.ok(!BRAND.test(q), q); });
});

test('maps searches to the page that should answer them', function () {
  assert.equal(clusterOf('ai music video nigeria'), '/ai-music-videos/');
  assert.equal(clusterOf('gospel music video uk'), '/uk-gospel/');
  assert.equal(clusterOf('bible story film for church'), '/biblical-films/');
  assert.equal(clusterOf('ai commercial for my brand'), '/ai-commercials/');
  assert.equal(clusterOf('cheap logo design'), 'unmapped');
});

test('reads an export folder: period, totals from Dates.csv, flags and comparison', function () {
  const cur = loadFolder(folder('2027-01-14', { 'Pages.csv': pages, 'Queries.csv': queries, 'Dates.csv': dates, 'Filters.csv': filters }));
  const prev = loadFolder(folder('2027-01-07', { 'Queries.csv': prevQueries }));
  const md = report(cur, prev);
  assert.match(md, /Search Console weekly review \(2027-01-14\)/);
  assert.match(md, /Period: Last 28 days · Search type: Web · Compared with the export of 2027-01-07/);
  assert.match(section(md, 'Summary'), /Clicks \(all searches\) \| 7 \|/);
  assert.match(section(md, 'Summary'), /Impressions \(all searches\) \| 500 \|/);
  assert.match(section(md, 'Summary'), /Average position \| 14\.0 \|/);
  assert.match(section(md, 'Summary'), /Brand clicks \(listed searches\) \| 5 \|/);
  assert.match(section(md, 'Summary'), /Flags: 1 page\(s\) with weak CTR · 2 search\(es\) near page 1 · 3 rising/);
  assert.match(section(md, 'Pages with impressions'), /\/ai-music-videos\/ \| 400 \| 0\.3%/);
  assert.doesNotMatch(section(md, 'Pages with impressions'), /uk-gospel|biblical-films/);
  assert.match(section(md, 'Searches near page 1'), /ai music video, nigeria \| 60 \| 0 \| 12\.3 \| \/ai-music-videos\//);
  assert.doesNotMatch(section(md, 'Searches near page 1'), /living scroll/);
  assert.match(section(md, 'Rising searches'), /ai music video, nigeria \| 60 \| 10/);
  assert.match(md, /cheap logo design/);
  assert.match(md, /TrafficPeak/);
});

test('says so plainly when there is no data yet, instead of inventing figures', function () {
  const md = report(loadFolder(folder('2027-01-07', { 'Filters.csv': filters })));
  assert.match(md, /No search data in this export yet/);
  assert.doesNotMatch(md, /## Summary/);
});

test('warns when the export is not for Web search', function () {
  const md = report({ filters: { 'search type': 'Image', date: 'Last 28 days' }, pages: readTable(pages) });
  assert.match(md, /not Web/);
});

test('command line: help, a missing folder and a normal run', function () {
  const help = execFileSync('node', [TOOL, '--help'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.equal(help, '');
  assert.throws(function () { execFileSync('node', [TOOL, '/no/such/folder'], { stdio: 'pipe' }); }, /Not a folder/);
  const out = execFileSync('node', [TOOL, folder('2027-01-14', { 'Pages.csv': pages, 'Filters.csv': filters })], { encoding: 'utf8' });
  assert.match(out, /## Pages/);
});
