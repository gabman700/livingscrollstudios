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
const DISCLAIMER = 'Conceito criativo não oficial e não comissionado. Não é uma campanha, produto ou anúncio da Duolingo, que não patrocina, aprova nem endossa este material.';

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
  assert.match(br, /Solicitar um orçamento/);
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
  assert.match(br, /<button class="btn btn-gold" type="button" disabled>Solicitar um orçamento<\/button>/);
  assert.match(br, /Formulário em preparação/);
});

test('form collects the requested fields', function () {
  [
    'name="nome"', 'name="empresa"', 'name="email"', 'name="whatsapp"',
    'name="tipo"', 'name="objetivo"', 'name="orcamento"', 'name="briefing"',
  ].forEach(function (field) {
    assert.ok(br.includes(field), 'missing field ' + field);
  });
  assert.match(br, /Orçamento estimado <span class="opt">\(opcional\)<\/span>/);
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
  assert.match(br, /\[e-mail de privacidade\]/);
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
  assert.match(heroHtml[0], /Vamos transformar sua marca em uma história musical inesquecível\?/);
});

test('hero uses no image, video or remote background, and the decorative panel is hidden from screen readers', function () {
  const heroHtml = br.match(/<header class="hero"[\s\S]*?<\/header>/)[0];
  assert.equal(/url\(|<img|<video|https?:\/\//i.test(heroHtml), false, 'hero must not reference assets');
  assert.match(heroHtml, /<aside class="hero-panel" aria-hidden="true">/);
});
