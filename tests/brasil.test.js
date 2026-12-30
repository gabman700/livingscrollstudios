'use strict';

// Brazil commercial landing page (preview): Portuguese copy, script-free, strict CSP,
// unofficial-concept disclaimers, no fake submission, no invented prices, contacts or videos.
// Reads files only; no network access.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };
const br = read('brasil/index.html');
const NIGERIA_WA = '2347047237739';
const DISCLAIMER = 'Conceito criativo não oficial e não comissionado. Não é uma campanha, produto ou anúncio do Duolingo, que não patrocina, aprova nem endossa este material.';

test('brasil page is Portuguese, indexable only after approval, and canonical to /brasil/', function () {
  assert.match(br, /<html lang="pt-BR">/);
  assert.match(br, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(br, /<link rel="canonical" href="https:\/\/livingscrollstudios\.com\/brasil\/">/);
});

test('brasil page carries the approved headline, CTA and both portfolio titles', function () {
  assert.match(br, /Sua marca merece um comercial que as pessoas não apenas assistem — <em>elas lembram\.<\/em>/);
  assert.match(br, /Vamos transformar sua marca em uma história musical inesquecível\?/);
  assert.match(br, /DEU ROSA!/);
  assert.match(br, /YES PRA TUDO!/);
  // all three buttons share one label; the quote-section eyebrow keeps its own wording
  assert.match(br, /<nav>[\s\S]*?<a class="btn btn-gold" href="#orcamento"[^>]*>Solicitar orçamento<\/a>[\s\S]*?<\/nav>/);
  assert.equal((br.match(/class="btn btn-gold"[^>]*>Solicitar orçamento</g) || []).length, 3, 'header, hero and form buttons');
  assert.equal((br.match(/>Solicitar um orçamento</g) || []).length, 1, 'only the eyebrow label keeps "um"');
  assert.match(br, /<div class="eyebrow">Solicitar um orçamento<\/div>/);
});

test('brasil page uses no script and sets a strict CSP with form-action none', function () {
  assert.equal(/<script/i.test(br), false, 'no script tags allowed');
  assert.equal(/\son[a-z]+=/i.test(br), false, 'no inline event handlers allowed');
  const csp = br.match(/Content-Security-Policy" content="([^"]+)"/);
  assert.ok(csp, 'CSP meta missing');
  assert.match(csp[1], /default-src 'none'/);
  assert.match(csp[1], /form-action 'none'/);
  assert.equal(/unsafe-inline'[^;]*script|script-src/.test(csp[1]), false, 'no script allowance in CSP');
});

test('unofficial-concept disclaimer appears exactly as approved for YES PRA TUDO!', function () {
  assert.ok(br.includes(DISCLAIMER), 'approved disclaimer wording missing or changed');
  assert.match(br, /Conceito criativo não oficial e não comissionado\./);
});

test('form is a non-submitting draft: no action, disabled submit, no query-string data', function () {
  const form = br.match(/<form[^>]*>/);
  assert.ok(form, 'form missing');
  assert.equal(/\saction=/i.test(form[0]), false, 'form must have no action attribute');
  assert.equal(/method=["']get["']/i.test(form[0]), false, 'form must not use GET (personal data in URL)');
  assert.match(br, /<button class="btn btn-gold" type="button" disabled>Solicitar orçamento<\/button>/);
  assert.match(br, /Formulário em preparação/);
});

test('form collects the requested fields', function () {
  [
    'name="nome"', 'name="empresa"', 'name="email"', 'name="whatsapp"',
    'name="tipo"', 'name="objetivo"', 'name="orcamento"', 'name="briefing"',
  ].forEach(function (field) {
    assert.ok(br.includes(field), 'missing field ' + field);
  });
  assert.match(br, /Investimento previsto <span class="opt">\(opcional\)<\/span>/);
  assert.equal(br.includes('Orçamento estimado'), false, 'budget field must not reuse the word for a quote');
});

test('no invented prices, Nigerian WhatsApp number, or video files', function () {
  assert.equal(/R\$\s?\d/.test(br), false, 'BRL prices must not be invented');
  assert.match(br, /Orçamento sob consulta|sob consulta/);
  assert.equal(br.includes(NIGERIA_WA), false, 'Nigerian WhatsApp number must not appear on the Brazil page');
  assert.equal(/\.mp4|\.webm|<video|<iframe/i.test(br), false, 'no video paths or embeds until assets are approved');
});

test('no invented testimonials, office address or client endorsements', function () {
  assert.equal(/depoimento|testemunho|endossad[oa] por cliente/i.test(br.replace(/não endossa/gi, '')), false);
  assert.equal(/escritório|rua |avenida |av\. /i.test(br), false, 'no invented Brazilian office or address');
});

test('LGPD section is marked as draft with placeholders left for the owner', function () {
  assert.match(br, /RASCUNHO PARA REVISÃO/);
  assert.match(br, /\[nome do responsável ou razão social\]/);
  // the privacy contact is the address confirmed in /privacy.html, not a placeholder
  assert.match(br, /Contato para solicitações de privacidade: <a href="mailto:gabrielogunsanya@livingscrollstudios\.com\?subject=Privacidade%20-%20LGPD"[^>]*>gabrielogunsanya@livingscrollstudios\.com<\/a>\./);
  assert.ok(read('privacy.html').includes('mailto:gabrielogunsanya@livingscrollstudios.com'), 'address must stay the one confirmed in the English notice');
  assert.match(br, /art\. 18 da Lei Geral de Proteção de Dados/);
});

test('brasil page is not added to the sitemap yet', function () {
  assert.equal(read('sitemap.xml').includes('/brasil/'), false);
});

test('hero has no viewport-height block, keeps the headline and offer above the fold', function () {
  const hero = br.match(/\.hero\{([^}]*)\}/);
  assert.ok(hero, 'hero rule missing');
  assert.equal(/min-height:\s*\d+vh/.test(hero[1]), false, 'hero must not force a full-viewport height');
  const heroHtml = br.match(/<header class="hero"[\s\S]*?<\/header>/);
  assert.ok(heroHtml, 'hero markup missing');
  assert.ok(heroHtml[0].indexOf('<h1>') < heroHtml[0].indexOf('class="ctas"'), 'headline must come before CTAs');
  assert.match(heroHtml[0], /<a class="btn btn-gold" href="#orcamento">Solicitar orçamento<\/a>/);
});

test('hero uses no image, video or remote background, and the decorative panel is hidden from screen readers', function () {
  const heroHtml = br.match(/<header class="hero"[\s\S]*?<\/header>/)[0];
  assert.equal(/url\(|<img|<video|https?:\/\//i.test(heroHtml), false, 'hero must not reference assets');
  assert.match(heroHtml, /<aside class="hero-panel" aria-hidden="true">/);
});

test('long e-mail addresses can wrap so the page never scrolls sideways at 320px', function () {
  assert.match(br, /a\[href\^="mailto:"\],\.form-status\{overflow-wrap:anywhere\}/, 'mailto links and the form status must be allowed to wrap');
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

test('Open Graph and Twitter metadata are Brazilian Portuguese and match the site convention', function () {
  const meta = function (attr, key) {
    const m = br.match(new RegExp('<meta ' + attr + '="' + key.replace(/[.:]/g, '\\$&') + '" content="([^"]*)">'));
    assert.ok(m, 'missing ' + key);
    return m[1];
  };
  const IMG = 'https://i.ytimg.com/vi/RBP6v1-6Yxs/maxresdefault.jpg';
  const title = br.match(/<title>([^<]*)<\/title>/)[1];

  assert.equal(meta('property', 'og:type'), 'website');
  assert.equal(meta('property', 'og:site_name'), 'Living Scroll Studios');
  assert.equal(meta('property', 'og:title'), title);
  assert.equal(meta('property', 'og:url'), 'https://livingscrollstudios.com/brasil/');
  assert.equal(meta('property', 'og:locale'), 'pt_BR');
  assert.equal(meta('property', 'og:image'), IMG);
  assert.match(meta('property', 'og:description'), /Sua marca merece um comercial/);

  assert.equal(meta('name', 'twitter:card'), 'summary_large_image');
  assert.equal(meta('name', 'twitter:title'), meta('property', 'og:title'));
  assert.equal(meta('name', 'twitter:description'), meta('property', 'og:description'));
  assert.equal(meta('name', 'twitter:image'), meta('property', 'og:image'));

  // same sharing image as the Nigeria and South Africa landing pages
  ['nigeria/index.html', 'south-africa/index.html'].forEach(function (f) {
    assert.ok(read(f).includes('<meta property="og:image" content="' + IMG + '">'), f + ' uses a different og:image');
  });
  // each tag appears once, and the page stays out of search until approved
  ['og:image', 'og:locale', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'].forEach(function (k) {
    assert.equal(br.split('"' + k + '"').length - 1, 1, k + ' must appear exactly once');
  });
  assert.match(br, /<meta name="robots" content="noindex, nofollow">/);
});

test('approved copy corrections: Duolingo gender, year, personalised proposal, no team-size claim, honest video placeholder', function () {
  assert.equal(br.includes('da Duolingo'), false, 'Brazilian usage is "do Duolingo"');
  assert.match(br, /© 2027 Living Scroll Studios/);
  assert.equal(/© 2026/.test(br), false);
  assert.match(br, /Respondemos com uma proposta personalizada\./);
  assert.equal(/Nossa equipe/i.test(br), false, 'no claim about team size');
  assert.equal((br.match(/<div class="frame">Vídeo em breve<\/div>/g) || []).length, 2, 'both portfolio frames say "Vídeo em breve"');
  assert.equal(/Vídeo em preparação para publicação/.test(br), false);
  // the long question stays as the quote-section heading, no longer as the hero button
  assert.match(br, /<h2>Vamos transformar sua marca em uma história musical inesquecível\?<\/h2>/);
});

test('required fields carry a visual asterisk and the form explains it', function () {
  const form = br.match(/<form[\s\S]*?<\/form>/)[0];
  assert.match(form, /<p class="req-note" aria-hidden="true"><span class="req">\*<\/span> obrigatório<\/p>/);
  ['nome', 'email', 'whatsapp'].forEach(function (name) {
    const label = form.match(new RegExp('<label>((?:(?!<\\/label>)[\\s\\S])*name="' + name + '"[^>]*>)'));
    assert.ok(label, name + ' label missing');
    assert.match(label[1], /<span class="req" aria-hidden="true">\*<\/span>/, name + ' needs a visual asterisk');
    assert.match(label[1], /\srequired[\s>]/, name + ' must stay required');
  });
  const asterisks = (form.match(/class="req"/g) || []).length;
  assert.equal(asterisks, 4, 'three required fields plus the note');
});

test('FAQ shows open/closed state visually while keeping native details/summary', function () {
  assert.equal((br.match(/<details>/g) || []).length, 5);
  assert.equal((br.match(/<summary>/g) || []).length, 5);
  assert.match(br, /\.faq summary::after\{content:"\+";content:"\+"\/""/);
  assert.match(br, /\.faq details\[open\] summary::after\{content:"\\2212";content:"\\2212"\/""/);
  assert.match(br, /\.faq summary:focus-visible\{outline:2px solid/);
  assert.equal(/outline:\s*(none|0)\b/.test(br), false, 'focus outlines must never be removed');
});

test('form stays inactive and the LGPD placeholders stay marked as a draft', function () {
  const csp = br.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.equal(csp, "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; form-action 'none'");
  assert.equal(/web3forms|formspree|<script|gtag|googletagmanager|fbq|connect\.facebook/i.test(br), false, 'no endpoint or tracking');
  assert.equal((br.match(/class="ph"/g) || []).length, 3, 'three unresolved LGPD placeholders still marked (controller, retention, legal basis)');
  assert.match(br, /\[prazo a definir\]/);
});

test('privacy summary describes the inactive form accurately and points to the full notice', function () {
  const box = br.match(/<div class="privacy-box">[\s\S]*?<\/div>/)[0];
  assert.match(box, /<p class="draft">RASCUNHO PARA REVISÃO\./, 'draft marker kept first');
  assert.match(box, /O formulário de orçamento desta página ainda não está ativo: ele não envia nem armazena informações, e não recebemos nada por meio dele\./);
  assert.match(box, /Quando for ativado, coletará seu nome, e-mail, WhatsApp/);
  assert.match(box, /Esses dados serão usados somente para responder/);
  assert.equal(/Quando você envia o formulário|Usamos esses dados|coletamos seu nome/.test(box), false, 'no wording that implies submissions are received');
  ['[nome do responsável ou razão social]', '[prazo a definir]', 'art. 7º da LGPD, a confirmar]'].forEach(function (ph) {
    assert.ok(box.includes(ph), 'unresolved placeholder must stay: ' + ph);
  });
  assert.match(box, /<a href="\/brasil\/privacidade\.html"[^>]*>aviso de privacidade completo<\/a> \(rascunho em revisão jurídica\)/);
  assert.equal(/em conformidade com a LGPD|está em conformidade/i.test(box), false, 'no compliance claim');
});
