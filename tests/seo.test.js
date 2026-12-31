'use strict';

// Site-wide SEO checks: indexability, sitemap and robots, canonicals, titles and descriptions, headings,
// hreflang, structured data, internal links, images and the service pages. No network access.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://livingscrollstudios.com';
const read = function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); };

function htmlFiles(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(function (e) {
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.isDirectory()) return /^(\.|node_modules|tests|tools|docs)/.test(e.name) ? [] : htmlFiles(rel);
    return e.name.endsWith('.html') ? [rel] : [];
  });
}
const FILES = htmlFiles('');
const urlOf = function (f) { return SITE + '/' + f.replace(/index\.html$/, ''); };
const pages = FILES.map(function (f) {
  const html = read(f);
  const robots = (html.match(/<meta name="robots" content="([^"]*)">/) || [])[1] || '';
  return { file: f, html: html, url: urlOf(f), noindex: /noindex/.test(robots) };
});
const indexable = pages.filter(function (p) { return !p.noindex; });
const get = function (html, re) { const m = html.match(re); return m ? m[1] : null; };
const visible = function (html) {
  return html.replace(/<(script|style|template)[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '');
};
const sitemap = read('sitemap.xml');
const sitemapUrls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), function (m) { return m[1]; });

// The Brazil pages exist only once the Brazil branch is merged; until launch they must stay out of search.
const BRAZIL = ['brasil/index.html', 'brasil/privacidade.html'].filter(function (f) { return fs.existsSync(path.join(ROOT, f)); });
const INTENTIONALLY_NOINDEX = ['404.html', 'uk-gospel/thanks.html'].concat(BRAZIL);
const SERVICE_PAGES = ['ai-music-videos/index.html', 'ai-commercials/index.html', 'biblical-films/index.html'];

test('pages awaiting approval and utility pages stay out of search; everything else is indexable', function () {
  assert.deepEqual(pages.filter(function (p) { return p.noindex; }).map(function (p) { return p.file; }).sort(), INTENTIONALLY_NOINDEX.slice().sort());
  BRAZIL.forEach(function (f) { assert.match(read(f), /<meta name="robots" content="noindex, nofollow">/); });
});

test('sitemap is well-formed and lists exactly the canonical, indexable landing pages', function () {
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
  assert.equal((sitemap.match(/<url>/g) || []).length, (sitemap.match(/<\/url>/g) || []).length);
  assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, 'no duplicates');
  const expected = indexable.map(function (p) { return p.url; }).filter(function (u) { return u !== SITE + '/booking-request/'; });
  assert.deepEqual(sitemapUrls.slice().sort(), expected.sort());
  sitemapUrls.forEach(function (u) {
    const p = pages.find(function (x) { return x.url === u; });
    assert.equal(get(p.html, /<link rel="canonical" href="([^"]+)">/), u, u + ' is its own canonical');
  });
});

test('robots.txt allows crawling and names the sitemap; repository files are kept off the website', function () {
  const robots = read('robots.txt');
  assert.match(robots, /^User-agent: \*\nAllow: \/\n/);
  assert.equal(/^Disallow:\s*\/\s*$/m.test(robots), false);
  assert.match(robots, /^Sitemap: https:\/\/livingscrollstudios\.com\/sitemap\.xml$/m);
  const config = read('_config.yml');
  ['tests', 'tools', 'docs', 'README.md'].forEach(function (x) { assert.match(config, new RegExp('^  - ' + x.replace('.', '\\.') + '$', 'm')); });
});

test('every indexable page has a unique title, a 70–160 character description, a self canonical and a language', function () {
  const titles = new Set();
  indexable.forEach(function (p) {
    const title = get(p.html, /<title>([^<]+)<\/title>/);
    const desc = get(p.html, /<meta name="description" content="([^"]+)">/);
    assert.ok(title && title.length <= 70, p.file + ' title length ' + (title || '').length);
    assert.ok(!titles.has(title), p.file + ' duplicate title'); titles.add(title);
    assert.ok(desc && desc.length >= 70 && desc.length <= 160, p.file + ' description length ' + (desc || '').length);
    assert.equal(get(p.html, /<link rel="canonical" href="([^"]+)">/), p.url, p.file + ' canonical');
    assert.match(p.html, /<html lang="(en|en-GB|pt-BR)">/, p.file + ' lang');
    assert.ok(p.url.startsWith('https://'));
  });
});

test('every indexable page has Open Graph and Twitter metadata that matches the page', function () {
  indexable.filter(function (p) { return p.file !== 'privacy.html'; }).forEach(function (p) {
    ['og:title', 'og:description', 'og:image', 'og:url', 'og:type'].forEach(function (k) {
      assert.ok(get(p.html, new RegExp('<meta property="' + k + '" content="([^"]+)">')), p.file + ' ' + k);
    });
    assert.ok(get(p.html, /<meta name="twitter:card" content="([^"]+)">/), p.file + ' twitter:card');
    assert.equal(get(p.html, /<meta property="og:url" content="([^"]+)">/), p.url, p.file + ' og:url');
  });
});

test('each page has one h1 and headings never skip a level', function () {
  pages.forEach(function (p) {
    const levels = Array.from(visible(p.html).matchAll(/<h([1-6])[\s>]/g), function (m) { return +m[1]; });
    assert.equal(levels.filter(function (l) { return l === 1; }).length, 1, p.file + ' h1 count');
    for (let i = 1; i < levels.length; i++) assert.ok(levels[i] <= levels[i - 1] + 1, p.file + ' skips from h' + levels[i - 1] + ' to h' + levels[i]);
  });
});

test('internal links and anchors resolve to real files', function () {
  pages.forEach(function (p) {
    const hrefs = Array.from(visible(p.html).matchAll(/\shref="([^"]+)"/g), function (m) { return m[1]; });
    hrefs.forEach(function (href) {
      if (/^(mailto:|tel:|data:|https?:\/\/(?!livingscrollstudios\.com))/.test(href)) return;
      let target = href.replace(SITE, '').split('?')[0];
      const hash = target.split('#')[1]; target = target.split('#')[0];
      let file = target === '' ? p.file : target.startsWith('/') ? target.slice(1) : path.posix.join(path.posix.dirname(p.file), target);
      if (file === '' || file.endsWith('/')) file += 'index.html';
      assert.ok(fs.existsSync(path.join(ROOT, file)), p.file + ' links to missing ' + href);
      if (hash && file.endsWith('.html')) assert.ok(new RegExp('id="' + hash + '"').test(read(file)), p.file + ' links to missing anchor ' + href);
    });
  });
});

test('hreflang is used only for the genuine regional pair, and it is reciprocal', function () {
  const pair = ['en-ZA ' + SITE + '/south-africa/', 'en-NG ' + SITE + '/nigeria/'];
  pages.forEach(function (p) {
    const alts = Array.from(p.html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g), function (m) { return m[1] + ' ' + m[2]; });
    if (p.file === 'south-africa/index.html' || p.file === 'nigeria/index.html') assert.deepEqual(alts, pair, p.file);
    else assert.deepEqual(alts, [], p.file + ' has no equivalent localized page');
  });
  ['south-africa', 'nigeria'].forEach(function (s) {
    const block = sitemap.match(new RegExp('<url>\\s*<loc>' + SITE + '/' + s + '/</loc>([\\s\\S]*?)</url>'))[1];
    assert.match(block, /hreflang="en-ZA" href="https:\/\/livingscrollstudios\.com\/south-africa\/"/);
    assert.match(block, /hreflang="en-NG" href="https:\/\/livingscrollstudios\.com\/nigeria\/"/);
  });
});

test('structured data is valid JSON and makes no unverifiable claims', function () {
  pages.forEach(function (p) {
    Array.from(p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)).forEach(function (m) {
      const data = JSON.parse(m[1]);
      const s = JSON.stringify(data);
      ['aggregateRating', '"review"', 'award', 'address', 'telephone', 'founder', 'foundingDate'].forEach(function (k) {
        assert.equal(s.includes(k), false, p.file + ' claims ' + k);
      });
    });
  });
});

test('service pages: breadcrumb, Service and WebPage data match what the page shows', function () {
  SERVICE_PAGES.forEach(function (f) {
    const html = read(f);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const byType = function (t) { return graph.find(function (n) { return n['@type'] === t; }); };
    const crumb = byType('BreadcrumbList').itemListElement;
    const shown = html.match(/<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="\/">Home<\/a><\/li><li aria-current="page">([^<]+)<\/li><\/ol><\/nav>/);
    assert.ok(shown, f + ' visible breadcrumb');
    assert.deepEqual(crumb.map(function (c) { return c.name; }), ['Home', shown[1]]);
    assert.equal(crumb[1].item, urlOf(f));
    assert.equal(byType('Service').url, urlOf(f));
    assert.equal(byType('Service').provider['@id'], SITE + '/#organization');
    assert.equal(byType('WebPage').description, get(html, /<meta name="description" content="([^"]+)">/));
    assert.match(html, /<script src="\/consent\.js" defer><\/script>/, 'consent-gated analytics like the homepage');
    assert.match(html, /href="mailto:gabrielogunsanya@livingscrollstudios\.com\?subject=/, 'email enquiry');
    assert.match(html, /href="https:\/\/wa\.me\/2347047237739\?text=/, 'verified WhatsApp number');
  });
});

test('music video page repeats the USD packages exactly as the homepage and booking page show them', function () {
  const prices = function (html) { return Array.from(html.matchAll(/<div class="price">([^<]+)<\/div>/g), function (m) { return m[1]; }); };
  const deposits = function (html) { return Array.from(html.matchAll(/href="(https:\/\/selar\.com\/[a-z0-9]+\?currency=USD)"[^>]*>Pay (\$\d+) deposit/g), function (m) { return m[1] + ' ' + m[2]; }); };
  const music = read('ai-music-videos/index.html');
  assert.deepEqual(prices(music), ['$150', '$350–500', '$700+']);
  assert.deepEqual(prices(music), prices(read('index.html')));
  assert.deepEqual(deposits(music), deposits(read('booking-request/index.html')));
  const offers = JSON.parse(music.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(function (n) { return n['@type'] === 'Service'; }).offers;
  assert.deepEqual(offers.map(function (o) { return o.price || o.priceSpecification.minPrice; }), ['150', '350', '700']);
  offers.forEach(function (o) { assert.equal(o.priceCurrency || o.priceSpecification.priceCurrency, 'USD'); });
  SERVICE_PAGES.concat(['index.html']).forEach(function (f) { assert.equal(/\bBRL\b|R\$\s?\d/.test(read(f)), false, f + ' has no BRL'); });
  ['ai-commercials/index.html', 'biblical-films/index.html'].forEach(function (f) {
    assert.equal(/class="price"|\$\d/.test(visible(read(f))), false, f + ' is quoted per project, with no invented prices');
    assert.match(read(f), /quoted per project/);
  });
});

test('commercials page: the concept is labelled unofficial and never presented as a brand campaign', function () {
  const html = read('ai-commercials/index.html');
  const card = html.match(/<article class="concept">([\s\S]*?)<\/article>/)[1];
  assert.match(card, /<p class="disclaimer" id="yes-disclaimer">Unofficial, uncommissioned creative concept\. It is not a Duolingo campaign, product or advertisement, and Duolingo does not sponsor, approve or endorse it\.<\/p>/);
  assert.match(card, /aria-describedby="yes-disclaimer"/);
  assert.match(html, /It is not a campaign commissioned by any brand\./);
  assert.equal(/(commissioned|sponsored|approved|endorsed) by Duolingo|Duolingo (commissioned|sponsored|approved|endorsed)|official Duolingo|for Duolingo|client:/i.test(visible(html)), false);
  const video = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'].find(function (n) { return n['@type'] === 'VideoObject'; });
  ['name', 'description', 'thumbnailUrl', 'contentUrl', 'uploadDate', 'duration'].forEach(function (k) { assert.ok(video[k], 'VideoObject ' + k); });
  assert.match(video.description, /Unofficial, uncommissioned creative concept, not a Duolingo campaign\./);
  [video.thumbnailUrl, video.contentUrl].forEach(function (u) {
    assert.ok(u.startsWith(SITE + '/brasil/media/'));
    assert.ok(fs.existsSync(path.join(ROOT, u.replace(SITE + '/', ''))), u + ' exists');
    assert.ok(card.includes(u.replace(SITE, '')), u + ' is the video shown on the page');
  });
  assert.match(card, /<video controls preload="none" playsinline width="720" height="1280" poster="\/brasil\/media\/yes-pra-tudo-poster\.jpg"/);
  assert.match(card, /<track kind="captions" srclang="pt-BR"[^>]*src="\/brasil\/media\/yes-pra-tudo\.pt-BR\.vtt" default>/);
});

test('portfolio images on the service pages have alt text, dimensions and lazy loading', function () {
  ['ai-music-videos/index.html', 'biblical-films/index.html'].forEach(function (f) {
    const imgs = Array.from(read(f).matchAll(/<img [^>]*>/g), function (m) { return m[0]; });
    assert.ok(imgs.length >= 4, f + ' shows real examples');
    imgs.forEach(function (img) {
      assert.match(img, /alt="[^"]{10,}"/, f + ' ' + img);
      assert.match(img, /width="\d+" height="\d+"/);
      assert.match(img, /loading="lazy"/);
    });
  });
});

test('service pages are reachable from the homepage and from each other', function () {
  const home = read('index.html');
  ['/ai-music-videos/', '/ai-commercials/', '/biblical-films/', '/uk-gospel/'].forEach(function (u) {
    assert.ok(home.includes('href="' + u + '"'), 'homepage links to ' + u);
  });
  SERVICE_PAGES.forEach(function (f) {
    SERVICE_PAGES.filter(function (g) { return g !== f; }).forEach(function (g) {
      assert.ok(read(f).includes('href="/' + g.replace('index.html', '') + '"'), f + ' links to ' + g);
    });
  });
});

test('enquiry click events are consent-gated and carry no personal data', function () {
  const js = read('consent.js');
  const block = js.slice(js.indexOf('function enquiryKind'), js.indexOf('/* Any element with data-cookie-settings'));
  assert.match(block, /if \(kind && c && c\.analytics && loaded\.analytics && window\.gtag\) window\.gtag\('event', kind\[0\], kind\[1\]\);/);
  assert.equal(/href\b[^;]*gtag|gtag\([^)]*href|email:|textContent|innerText|location/.test(block.replace(/var href = a\.getAttribute\('href'\) \|\| '';/, '')), false, 'only the kind of link is sent');
  assert.deepEqual(Array.from(block.matchAll(/\['(\w+)', \{ (\w+): '(\w+)' \}\]/g), function (m) { return m.slice(1).join(' '); }),
    ['contact_click method email', 'contact_click method whatsapp', 'booking_click link_type deposit_checkout', 'booking_click link_type booking_page']);
});

test('regional pages link to the matching service pages, so their authority reaches them', function () {
  ['south-africa/index.html', 'nigeria/index.html', 'uk-gospel/index.html'].forEach(function (f) {
    const page = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(page.includes('href="/biblical-films/"'), f + ' → /biblical-films/');
    assert.ok(page.includes('href="/ai-music-videos/"'), f + ' → /ai-music-videos/');
  });
});
