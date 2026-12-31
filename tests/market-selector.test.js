'use strict';

// Homepage market selector: Brazil (BR) sits beside South Africa (ZAR) and Nigeria (NGN) in the desktop
// and mobile navigation and leads to the Brazilian landing page. It is a landing-page selector, not a
// currency switch: the homepage keeps its USD pricing and nothing offers BRL. No network access.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };
const home = read('index.html');
const br = read('brasil/index.html');
const desktop = home.match(/<div class="navlinks">([\s\S]*?)<\/div>/)[1];
const mobile = home.match(/<div class="mnav-panel">([\s\S]*?)<\/div>/)[1];
const hrefs = function (block) { return Array.from(block.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g), function (m) { return [m[1], m[2]]; }); };

test('desktop and mobile navigation list the three markets in the same order, Brazil last', function () {
  [desktop, mobile].forEach(function (block) {
    const markets = hrefs(block).filter(function (l) { return /^\/(south-africa|nigeria|brasil)\/$/.test(l[0]); });
    assert.deepEqual(markets, [['/south-africa/', 'South Africa (ZAR)'], ['/nigeria/', 'Nigeria (NGN)'], ['/brasil/', 'Brazil (BR)']]);
  });
});

test('the Brazil link is a plain nav link like the others, marked as leading to Brazilian Portuguese', function () {
  assert.match(desktop, /\n      <a href="\/brasil\/" hreflang="pt-BR">Brazil \(BR\)<\/a>\n/);
  assert.match(mobile, /<a href="\/brasil\/" hreflang="pt-BR">Brazil \(BR\)<\/a><a class="mnav-cta"/);
  assert.equal((home.match(/href="\/brasil\/"/g) || []).length, 2, 'once in each menu, nowhere else');
});

test('South Africa and Nigeria links are unchanged', function () {
  assert.equal((home.match(/<a href="\/south-africa\/">South Africa \(ZAR\)<\/a>/g) || []).length, 2);
  assert.equal((home.match(/<a href="\/nigeria\/">Nigeria \(NGN\)<\/a>/g) || []).length, 2);
});

test('it is a market selector, not a currency switch: USD pricing stays and no BRL appears', function () {
  assert.match(home, /Prices in USD\./);
  ['$150', '$350–500', '$700+'].forEach(function (p) { assert.ok(home.includes('<div class="price">' + p + '</div>'), p); });
  [home, br].forEach(function (page) {
    assert.equal(/\bBRL\b|R\$\s?\d|currency=BRL|reais\b/i.test(page), false, 'no BRL prices or currency');
  });
  assert.equal(/<select|data-currency|currency-switch/i.test(home), false, 'no currency control');
});

test('the destination exists and is the Brazilian landing page in Brazilian Portuguese', function () {
  assert.match(br, /<html lang="pt-BR">/);
  assert.match(br, /<article class="film"[^>]*data-video="yes-pra-tudo"/);
  assert.match(br, /<article class="film"[^>]*data-video="deu-rosa"/);
});

test('the navigation row has room for every link on desktop, and the mobile menu scrolls on short screens', function () {
  assert.match(home, /nav \.wrap\{[^}]*max-width:1280px/);
  assert.match(home, /nav \.btn\{white-space:nowrap;flex:0 0 auto\}/);
  assert.match(home, /@media\(max-width:1279px\) and \(min-width:1024px\)\{/);
  assert.match(home, /@media\(max-width:1099px\) and \(min-width:1024px\)\{/);
  assert.match(home, /\.mnav-panel\{[^}]*max-height:calc\(100dvh - 90px\);overflow-y:auto/);
});

test('every page with the main menu offers the same three markets, so Brazil (BR) is reachable site-wide', function () {
  ['ai-music-videos/index.html', 'ai-commercials/index.html', 'biblical-films/index.html'].forEach(function (f) {
    const page = read(f);
    const d = page.match(/<div class="navlinks">([\s\S]*?)<\/div>/)[1];
    const m = page.match(/<div class="mnav-panel">([\s\S]*?)<\/div>/)[1];
    [d, m].forEach(function (block) {
      const markets = hrefs(block).filter(function (l) { return /^\/(south-africa|nigeria|brasil)\/$/.test(l[0]); });
      assert.deepEqual(markets, [['/south-africa/', 'South Africa (ZAR)'], ['/nigeria/', 'Nigeria (NGN)'], ['/brasil/', 'Brazil (BR)']], f);
    });
    assert.ok(page.includes('<a href="/brasil/" hreflang="pt-BR">Brazil (BR)</a>'), f);
  });
});
