'use strict';

// Brazil sales page: Portuguese copy, one neutral concept video, strict CSP, an enquiry form
// that posts only to the studio's Apps Script, no tracking, no invented prices or contacts.
// Reads files only; no network access.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };
const br = read('brasil/index.html');
const js = read('brasil/form.js');
const NIGERIA_WA = '2347047237739';
const DISCLAIMER = 'Conceito criativo não oficial e não comissionado. Criado pela Living Scroll Studios para demonstrar nosso trabalho.';
const CTA = 'Solicitar uma proposta comercial';

test('headline, CTA and the single concept video are as approved', function () {
  assert.match(br, /<h1>Comerciais musicais originais que fazem sua marca <em>ser lembrada\.<\/em><\/h1>/);
  assert.equal((br.match(new RegExp('<a class="btn btn-gold" href="#contato"[^>]*>' + CTA + '</a>', 'g')) || []).length, 2, 'header and hero buttons lead to the form');
  assert.match(br, /<div class="contact-panel" id="contato">/);
  assert.equal((br.match(/<article class="film"/g) || []).length, 1);
  assert.match(br, /<source src="media\/yes-pra-tudo-portfolio-neutro\.mp4" type="video\/mp4">/);
  assert.match(br, /<track kind="captions" srclang="pt-BR"[^>]*src="media\/yes-pra-tudo-portfolio-neutro\.pt_BR\.vtt" default>/);
  assert.match(br, /poster="media\/yes-pra-tudo-portfolio-neutro-poster\.jpg"/);
  assert.equal(/autoplay/i.test(br), false, 'never autoplays');
  assert.ok(br.includes('<p class="disclaimer" id="aviso-yes-pra-tudo">' + DISCLAIMER + '</p>'));
});

test('the page, script and captions never name Duolingo or load the old videos', function () {
  const vtt = read('brasil/media/yes-pra-tudo-portfolio-neutro.pt_BR.vtt');
  assert.match(vtt, /^WEBVTT/);
  assert.equal(/duolingo/i.test(br + js + vtt), false);
  assert.equal(/yes-pra-tudo\.(mp4|pt-BR)|yes-pra-tudo-poster|deu-rosa/i.test(br), false);
});

test('CSP allows only the local script and the Apps Script backend', function () {
  const csp = br.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.equal(csp, "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; media-src 'self'; script-src 'self'; connect-src https://script.google.com https://script.googleusercontent.com; base-uri 'none'; form-action 'none'");
  assert.deepEqual(br.match(/<script[^>]*>/g), ['<script src="form.js" defer>']);
  assert.equal(/\son[a-z]+=/i.test(br), false, 'no inline event handlers');
});

test('the form asks the eight approved questions, including both qualification questions', function () {
  const fields = (br.match(/data-field="[a-z]+"/g) || []).map(function (f) { return f.slice(12, -1); });
  assert.deepEqual(fields, ['nome', 'email', 'tipo', 'relacao', 'anuncios', 'servico', 'prazo', 'investimento']);
  ['Sou dono(a) ou sócio(a)', 'Trabalho no marketing', 'Sou de uma agência', 'Não tenho empresa', 'Sim, atualmente', 'Já investiu', 'Ainda não']
    .forEach(function (v) { assert.ok(br.includes('value="' + v + '"'), 'missing answer ' + v); });
  assert.match(br, /name="confirmacao_extra"/, 'spam trap kept');
  assert.equal((br.match(/href="https:\/\/livingscrollstudios\.com\/brasil\/privacidade\.html"/g) || []).length, 3, 'form, privacy section and footer');
});

test('the script sends to the studio backend and shows success only after confirmation', function () {
  assert.match(js, /var ENDPOINT = 'https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec';/);
  assert.match(js, /r\.ok !== true \|\| r\.id !== data\.id\) throw/);
  assert.equal((js.match(/succeed\(\);/g) || []).length, 1);
  assert.match(js, /var COUNT_VISITS = false;/);
  assert.match(js, /var WHATSAPP = '';/);
});

test('no tracking, cookies, draft markers, invented prices or Nigerian WhatsApp number', function () {
  const all = br + js;
  assert.equal(/gtag|googletagmanager|fbq\(|connect\.facebook|consent\.js|document\.cookie|<iframe/i.test(all), false);
  assert.equal(/rascunho|revisão jurídica|class="ph"/i.test(br), false);
  assert.equal(/R\$\s?\d/.test(br), false);
  assert.equal(all.includes(NIGERIA_WA), false);
  const addrs = all.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi).filter(function (a) { return !/@empresa/.test(a); });
  assert.deepEqual([...new Set(addrs)], ['gabrielogunsanya@livingscrollstudios.com']);
});

test('sharing metadata is Brazilian Portuguese and uses the page\'s own image', function () {
  const meta = function (key) { return br.match(new RegExp('<meta (?:property|name)="' + key + '" content="([^"]*)">'))[1]; };
  assert.equal(meta('og:locale'), 'pt_BR');
  assert.equal(meta('og:url'), 'https://livingscrollstudios.com/brasil/');
  assert.equal(meta('og:image'), 'https://livingscrollstudios.com/brasil/media/compartilhar.jpg');
  assert.equal(meta('twitter:image'), meta('og:image'));
  assert.ok(fs.existsSync(path.join(ROOT, 'brasil/media/compartilhar.jpg')));
});

test('brasil page is Portuguese, indexable only after approval, and canonical to /brasil/', function () {
  assert.match(br, /<html lang="pt-BR">/);
  assert.match(br, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(br, /<link rel="canonical" href="https:\/\/livingscrollstudios\.com\/brasil\/">/);
});

test('no invented testimonials, office address or client endorsements', function () {
  assert.equal(/depoimento|testemunho|endossad[oa] por cliente/i.test(br.replace(/não endossa/gi, '')), false);
  assert.equal(/escritório|rua |avenida |av\. /i.test(br), false, 'no invented Brazilian office or address');
});

test('brasil page is not added to the sitemap yet', function () {
  assert.equal(read('sitemap.xml').includes('/brasil/'), false);
});

test('hero uses no image, video or remote background, and the decorative panel is hidden from screen readers', function () {
  const heroHtml = br.match(/<header class="hero"[\s\S]*?<\/header>/)[0];
  assert.equal(/url\(|<img|<video|https?:\/\//i.test(heroHtml), false, 'hero must not reference assets');
  assert.match(heroHtml, /<aside class="hero-panel" aria-hidden="true">/);
});

test('long e-mail addresses can wrap so the page never scrolls sideways at 320px', function () {
  assert.match(br, /a\[href\^="mailto:"\],\.email-plain\{overflow-wrap:anywhere\}/, 'mailto links and the plain address must be allowed to wrap');
});

// Real 320px render. Runs where Playwright and a browser are installed; skipped otherwise (for example in CI).
let playwright = null;
try { playwright = require('playwright'); } catch (e) { playwright = null; }

test('page has no horizontal overflow in a real 320px viewport', { skip: playwright ? false : 'playwright not installed' }, async function () {
  const url = 'file://' + path.join(ROOT, 'brasil/index.html');
  const browser = await playwright.chromium.launch();
  try {
    for (const width of [320, 360, 390]) {
      const page = await browser.newPage({ viewport: { width: width, height: 800 } });
      await page.goto(url, { waitUntil: 'load', timeout: 15000 }).catch(function () {});
      await page.evaluate(function () { return document.fonts && document.fonts.ready; }).catch(function () {});
      const m = await page.evaluate(function () {
        return { scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth };
      });
      assert.ok(m.scroll <= m.client, width + 'px: page is ' + m.scroll + 'px wide in a ' + m.client + 'px viewport');
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test('page content sits inside one <main id="conteudo"> landmark between nav and footer', function () {
  assert.equal((br.match(/<main\b/g) || []).length, 1, 'exactly one <main>');
  assert.match(br, /<\/nav>\s*<main id="conteudo">\s*<header class="hero"/);
  assert.match(br, /<\/section>\s*<\/main>\s*<footer>/);
  const main = br.match(/<main id="conteudo">([\s\S]*?)<\/main>/)[1];
  ['id="servico"', 'id="portfolio"', 'id="processo"', 'id="perguntas"', 'id="orcamento"', 'id="privacidade"'].forEach(function (id) {
    assert.ok(main.includes(id), id + ' must be inside <main>');
  });
});

test('heading levels never skip (process steps are h3 under their h2)', function () {
  assert.equal(/<h4\b/.test(br), false, 'no h4 left on the page');
  const levels = (br.match(/<h[1-6]\b/g) || []).map(function (h) { return Number(h[2]); });
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i] <= levels[i - 1] + 1, 'heading jumps from h' + levels[i - 1] + ' to h' + levels[i]);
  }
  const steps = br.match(/<section id="processo">[\s\S]*?<\/section>/)[0];
  assert.equal((steps.match(/<h3>/g) || []).length, 6, 'six process steps as h3');
});

test('FAQ shows open/closed state visually while keeping native details/summary', function () {
  assert.equal((br.match(/<details>/g) || []).length, 5);
  assert.equal((br.match(/<summary>/g) || []).length, 5);
  assert.match(br, /\.faq summary::after\{content:"\+";content:"\+"\/""/);
  assert.match(br, /\.faq details\[open\] summary::after\{content:"\\2212";content:"\\2212"\/""/);
  assert.match(br, /\.faq summary:focus-visible\{outline:2px solid/);
  assert.equal(/outline:\s*(none|0)\b/.test(br), false, 'focus outlines must never be removed');
});

test('footer speaks to Brazilian commercial clients', function () {
  const footer = br.match(/<footer>[\s\S]*?<\/footer>/)[0];
  assert.match(footer, /Comerciais musicais com IA para marcas e empresas\./);
  assert.equal(/ministérios|artistas/.test(footer), false);
});
