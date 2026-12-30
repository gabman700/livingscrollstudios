'use strict';

// Brazil LGPD privacy notice (DRAFT FOR LEGAL REVIEW) and the links to it from the Brazil page.
// Guards: draft markers, no compliance claim, no invented facts, inactive form, no tracking. Reads files only.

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

test('privacy notice uses the same strict CSP as the Brazil page and loads no script, tracking or form service', function () {
  const csp = function (h) { return h.match(/Content-Security-Policy" content="([^"]+)"/)[1]; };
  assert.equal(csp(pv), csp(br));
  assert.match(csp(pv), /form-action 'none'/);
  assert.equal(/<script|\son[a-z]+=/i.test(pv), false, 'no script or inline handlers');
  assert.equal(/web3forms|formspree|gtag|googletagmanager|fbq|connect\.facebook|consent\.js|<form|<iframe/i.test(pv), false);
});

test('notice is clearly a draft for legal review and makes no compliance claim', function () {
  assert.match(pv, /RASCUNHO PARA REVISÃO JURÍDICA/);
  assert.match(text, /não representa declaração de conformidade com a Lei Geral de Proteção de Dados/);
  const claim = text.replace(/não representa declaração de conformidade/g, '');
  assert.equal(/em conformidade com a LGPD|está em conformidade|LGPD[- ]compliant|totalmente conforme/i.test(claim), false, 'no compliance claim');
  assert.match(pv, /Última atualização: <span class="ph">\[data a definir na publicação\]<\/span>/);
});

test('notice states the form is inactive and never implies submissions are received', function () {
  assert.match(text, /o formulário de orçamento da página Brasil ainda não está ativo/);
  assert.match(text, /não recebemos nenhuma informação por meio dele/);
  assert.match(text, /Pelo formulário de orçamento \(ainda não ativo\)/);
  assert.equal(/Quando você envia o formulário|ao enviar o formulário|recebemos seu formulário/i.test(text), false);
});

test('unconfirmed facts stay as visible placeholders', function () {
  [
    'a confirmar, se houver',                                   // legal name / registration
    'a confirmar se é necessário',                              // representative in Brazil
    'a definir: nomear encarregado',                            // DPO (art. 41)
    'provedor a definir antes da ativação do formulário',       // form service
    'provedor a definir',                                       // payments in Brazil
    'a definir pelo jurídico',                                  // art. 33 transfer mechanism
    'a confirmar se se aplicam aos titulares no Brasil',        // retention
    'a confirmar pelo jurídico, observando o art. 19 da LGPD',  // response time
    'confirmar com o jurídico',                                 // hosting
  ].forEach(function (ph) {
    assert.ok(pv.includes('<span class="ph">[' + ph), 'missing placeholder: ' + ph);
  });
  // every legal basis is a placeholder with a labelled suggestion, never a settled statement
  const rows = pv.match(/<tr><td>[\s\S]*?<\/tr>/g);
  assert.equal(rows.length, 4);
  rows.forEach(function (r) {
    assert.match(r, /<span class="ph">\[a confirmar\]<\/span><span class="review">Sugestão para revisão:/);
  });
});

test('facts reused from the English notice match it exactly in substance', function () {
  assert.ok(en.includes('based in Nigeria') && /sediado na Nigéria/.test(text));
  assert.ok(en.includes('Gabriel Ogunsanya') && text.includes('fundado e dirigido por Gabriel Ogunsanya'));
  assert.ok(en.includes(EMAIL) && pv.includes('mailto:' + EMAIL));
  assert.ok(en.includes('12 months after our last contact') && text.includes('12 meses após o último contato'));
  assert.ok(en.includes('up to 6 years for accounting purposes') && text.includes('até 6 anos, para fins contábeis'));
  assert.ok(en.includes('United States and other countries') && text.includes('Estados Unidos e em outros países'));
  assert.ok(en.includes('Google Workspace') && text.includes('Google Workspace'));
  assert.ok(en.includes('Google Fonts, which receives your IP address') && text.includes('Google Fonts, que recebe o seu endereço IP'));
  assert.ok(en.includes('Our services are for adults') && text.includes('Nossos serviços são destinados a adultos'));
  // services the Brazil page does not use are not presented as current providers
  assert.equal(/Web3Forms|Selar|Google Analytics,? que|Meta Platforms/.test(text.replace('(como Google Analytics)', '')), false);
});

test('notice lists the Brazil form fields as the page actually has them', function () {
  ['name="nome"', 'name="empresa"', 'name="email"', 'name="whatsapp"', 'name="tipo"', 'name="objetivo"', 'name="orcamento"', 'name="briefing"']
    .forEach(function (f) { assert.ok(br.includes(f), 'Brazil page field missing: ' + f); });
  assert.match(text, /nome, e-mail e WhatsApp com código do país \(obrigatórios\)/);
  assert.match(text, /empresa ou marca, tipo de produto ou serviço, objetivo do comercial, investimento previsto e briefing ou mensagem \(opcionais\)/);
});

test('notice covers every required topic, including all nine art. 18 rights and the ANPD', function () {
  ['controlador', 'canal', 'dados', 'finalidades', 'compartilhamento', 'transferencia', 'retencao', 'cookies', 'direitos', 'anpd', 'criancas', 'alteracoes']
    .forEach(function (id) { assert.match(pv, new RegExp('<h2 id="' + id + '">'), 'missing section ' + id); });
  const rights = pv.match(/<h2 id="direitos">[\s\S]*?<\/ol>/)[0];
  assert.equal((rights.match(/<li>/g) || []).length, 9, 'art. 18 lists nine rights');
  assert.match(pv, /<a href="https:\/\/www\.gov\.br\/anpd" rel="noopener">www\.gov\.br\/anpd<\/a>/);
  assert.match(text, /art\. 33 da LGPD/);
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

test('Brazil page links to the Portuguese notice next to the form, in the privacy section and in the footer', function () {
  const form = br.match(/<form[\s\S]*?<\/form>/)[0];
  assert.match(form, /<p class="form-privacy">[^<]*<a href="\/brasil\/privacidade\.html">aviso de privacidade<\/a> \(rascunho em revisão jurídica\)\.<\/p>/);
  const section = br.match(/<section id="privacidade"[\s\S]*?<\/section>/)[0];
  assert.match(section, /href="\/brasil\/privacidade\.html"/);
  assert.match(br.match(/<footer>[\s\S]*?<\/footer>/)[0], /<a href="\/brasil\/privacidade\.html">Privacidade<\/a>/);
  assert.equal(br.includes('href="/privacy.html"'), false, 'Brazil page points to the Portuguese notice, which links to the English one');
  assert.match(pv, /<a href="\/privacy\.html" hreflang="en" lang="en">Privacy notice \(English\)<\/a>/);
  assert.match(pv, /href="\/brasil\/"/);
});

test('form on the Brazil page is still inactive', function () {
  const form = br.match(/<form[^>]*>/)[0];
  assert.equal(/\saction=/.test(form), false);
  assert.match(br, /<button class="btn btn-gold" type="button" disabled>Solicitar orçamento<\/button>/);
  assert.match(br.match(/Content-Security-Policy" content="([^"]+)"/)[1], /form-action 'none'/);
});

test('the English notice is unchanged by this draft', function () {
  assert.match(en, /Last updated: 28 October 2026/);
  assert.equal(/LGPD|ANPD|Brasil|Brazil/.test(en), false);
});
