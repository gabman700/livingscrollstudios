'use strict';

// Brazil LGPD privacy notice (approved by the owner's lawyer) and the links to it from the Brazil page.
// Guards: no leftover draft markers, no compliance claim, matches the live form, no tracking. Reads files only.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };
const pv = read('brasil/privacidade.html');
const br = read('brasil/index.html');
const en = read('privacy.html');
const EMAIL = 'gabrielogunsanya@livingscrollstudios.com';
const text = pv.replace(/<style[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('privacy notice is Portuguese, noindex, canonical to /brasil/privacidade.html and not in the sitemap', function () {
  assert.match(pv, /<html lang="pt-BR">/);
  assert.match(pv, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(pv, /<link rel="canonical" href="https:\/\/livingscrollstudios\.com\/brasil\/privacidade\.html">/);
  assert.equal(read('sitemap.xml').includes('privacidade'), false);
});

test('privacy notice has a strict CSP and loads no script, tracking or form service', function () {
  const csp = pv.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.equal(csp, "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'none'; form-action 'none'");
  assert.equal(/<script|\son[a-z]+=|<form|<iframe|gtag|googletagmanager|fbq|consent\.js/i.test(pv), false);
});

test('notice carries no draft markers or placeholders and makes no compliance claim', function () {
  assert.equal(/rascunho|class="ph"|a confirmar|a definir|sugestão/i.test(text), false);
  assert.match(text, /Última atualização: 1 de janeiro de 2027/);
  assert.equal(/em conformidade com a LGPD|está em conformidade|LGPD[- ]compliant|totalmente conforme/i.test(text), false);
});

test('notice describes what the live form collects and who receives it', function () {
  ['nome, e-mail, tipo de negócio, sua relação com a empresa', 'se a empresa investe em anúncios pagos', 'faixa aproximada de investimento',
   'utm_source, utm_campaign, utm_content', 'Google Apps Script', 'Meta (Facebook e Instagram)', 'Nenhum pedido é recusado automaticamente',
   '12 meses após o último contato', 'até 6 anos']
    .forEach(function (s) { assert.ok(text.includes(s), 'notice must mention ' + s); });
  assert.match(br, /<form\b/);
  assert.equal((pv.match(/<tr><td>/g) || []).length, 7, 'seven purposes, each with a legal basis');
});

test('notice covers every required topic, including all nine art. 18 rights and the ANPD', function () {
  ['controlador', 'canal', 'dados', 'finalidades', 'compartilhamento', 'transferencia', 'retencao', 'cookies', 'direitos', 'anpd', 'criancas', 'alteracoes']
    .forEach(function (id) { assert.match(pv, new RegExp('<h2 id="' + id + '">'), 'missing section ' + id); });
  const rights = pv.match(/<h2 id="direitos">[\s\S]*?<\/ol>/)[0];
  assert.equal((rights.match(/<li>/g) || []).length, 9, 'art. 18 lists nine rights');
  assert.match(pv, /<a href="https:\/\/www\.gov\.br\/anpd" rel="noopener">www\.gov\.br\/anpd<\/a>/);
  assert.match(text, /Esta página não grava cookies/);
});

test('notice is accessible: one main, one h1, no skipped heading levels, labelled navs', function () {
  assert.equal((pv.match(/<main\b/g) || []).length, 1);
  assert.equal((pv.match(/<h1\b/g) || []).length, 1);
  const levels = (pv.match(/<h[1-6]\b/g) || []).map(function (h) { return Number(h[2]); });
  for (let i = 1; i < levels.length; i++) assert.ok(levels[i] <= levels[i - 1] + 1, 'heading jump to h' + levels[i]);
  (pv.match(/<nav\b[^>]*>/g) || []).forEach(function (n) { assert.match(n, /aria-label="/); });
  (pv.match(/href="#([a-z]+)"/g) || []).forEach(function (h) {
    const id = h.slice(7, -1);
    assert.match(pv, new RegExp('id="' + id + '"'), 'table of contents points to missing #' + id);
  });
  assert.match(pv, /<th scope="col">Finalidade<\/th>/);
  // the fixed header style must not leak onto the table-of-contents <nav>
  assert.equal(/(^|[}\s])nav\s*\{/.test(pv.match(/<style>([\s\S]*?)<\/style>/)[1]), false, 'no bare nav{} rule');
  assert.match(pv, /\.site-nav\{position:fixed;/);
  assert.match(pv, /<nav class="site-nav" aria-label="Navegação principal">/);
  assert.match(pv, /<nav class="toc" aria-label="Neste aviso">/);
});

test('Brazil page links to the Portuguese notice, which links back and to the English one', function () {
  assert.equal((br.match(/href="https:\/\/livingscrollstudios\.com\/brasil\/privacidade\.html"/g) || []).length, 3);
  assert.equal(br.includes('href="/privacy.html"'), false);
  assert.match(pv, /<a href="\/privacy\.html" hreflang="en" lang="en">Privacy notice \(English\)<\/a>/);
  assert.match(pv, /href="\/brasil\/"/);
});

test('the English notice is unchanged by this draft', function () {
  assert.match(en, /Last updated: 28 October 2026/);
  assert.equal(/LGPD|ANPD|Brasil|Brazil/.test(en), false);
});

