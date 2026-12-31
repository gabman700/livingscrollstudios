// Tests for tools/seo/gsc-report.js. The CSV rows below are made-up test input, not Search Console data.
const test = require('node:test');
const assert = require('node:assert');
const { parseCsv, readTable, report, clusterOf } = require('../tools/seo/gsc-report.js');

const pages = '\uFEFFTop pages,Clicks,Impressions,CTR,Position\r\n' +
  'https://livingscrollstudios.com/ai-music-videos/,1,400,0.25%,9.5\r\n' +
  'https://livingscrollstudios.com/uk-gospel/,6,120,5%,7\r\n' +
  'https://livingscrollstudios.com/biblical-films/,0,30,0%,30\r\n';
const queries = 'Top queries,Clicks,Impressions,CTR,Position\n' +
  'living scroll studios,5,20,25%,1.2\n' +
  '"ai music video, nigeria",0,60,0%,12.3\n' +
  'gospel music video uk,2,45,4.4%,8.1\n' +
  'cheap logo design,0,25,0%,40\n';
const prevQueries = 'Top queries,Clicks,Impressions,CTR,Position\nai music video, nigeria,0,10,0%,30\n';

test('parses quoted fields, BOM and CRLF from a Search Console export', function () {
  const rows = parseCsv(queries);
  assert.equal(rows.length, 5);
  assert.deepEqual(rows[2], ['ai music video, nigeria', '0', '60', '0%', '12.3']);
  const t = readTable(pages);
  assert.equal(t[0].key, 'https://livingscrollstudios.com/ai-music-videos/');
  assert.equal(t[0].impressions, 400);
  assert.equal(t[0].position, 9.5);
});

test('maps queries to the page that should answer them', function () {
  assert.equal(clusterOf('ai music video nigeria'), '/ai-music-videos/');
  assert.equal(clusterOf('gospel music video uk'), '/uk-gospel/');
  assert.equal(clusterOf('bible story film for church'), '/biblical-films/');
  assert.equal(clusterOf('ai commercial for my brand'), '/ai-commercials/');
  assert.equal(clusterOf('cheap logo design'), 'unmapped');
});

test('flags weak CTR, near-page-1 and rising queries, and separates brand searches', function () {
  const md = report({ pages: readTable(pages), queries: readTable(queries) },
    { queries: readTable(prevQueries.replace('ai music video, nigeria', '"ai music video, nigeria"')) });
  const section = function (title) { return md.split('## ' + title)[1].split('\n## ')[0]; };
  assert.match(section('Pages with impressions'), /\/ai-music-videos\/ \| 400 \| 0\.3%/);
  assert.doesNotMatch(section('Pages with impressions'), /uk-gospel|biblical-films/);
  assert.match(section('Near page 1'), /ai music video, nigeria \| 60 \| 0 \| 12\.3 \| \/ai-music-videos\//);
  assert.match(section('Near page 1'), /gospel music video uk/);
  assert.doesNotMatch(section('Near page 1'), /living scroll/);
  assert.match(section('Queries gaining impressions'), /ai music video, nigeria \| 60 \| 10/);
  assert.match(section('Totals'), /Brand queries \(listed\) \| 5 \| 20/);
  assert.match(md, /cheap logo design/);
});

test('says so plainly when there is no data yet, instead of inventing figures', function () {
  assert.match(report({}), /No Queries\.csv or Pages\.csv found/);
});
