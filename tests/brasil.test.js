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
  assert.match(br, /<nav>[\s\S]*?<a class="btn btn-gold" href="#contato"[^>]*>Solicitar orçamento<\/a>[\s\S]*?<\/nav>/);
  assert.equal((br.match(/class="btn btn-gold"[^>]*>Solicitar orçamento</g) || []).length, 2, 'header and hero buttons lead to the contact panel');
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

test('no misleading inactive form: no form, inputs or disabled buttons anywhere on the page', function () {
  assert.equal(/<form\b|<input\b|<select\b|<textarea\b|<button\b/i.test(br), false, 'visitors must not be able to type into a form that cannot send');
  assert.equal(/\sdisabled[\s>]|aria-disabled/.test(br), false, 'no disabled controls');
  assert.equal(/Formulário em preparação/.test(br), false);
});

test('e-mail is the visible contact route, prefilled with the quote details', function () {
  const panel = br.match(/<div class="contact-panel" id="contato">[\s\S]*?<\/div>/)[0];
  const btn = panel.match(/<a class="btn btn-gold contact-btn" href="(mailto:[^"]+)">Enviar e-mail<\/a>/);
  assert.ok(btn, 'e-mail button missing');
  const href = btn[1].replace(/&amp;/g, '&');
  assert.ok(href.startsWith('mailto:gabrielogunsanya@livingscrollstudios.com?subject='), 'confirmed address only');
  const body = decodeURIComponent(href.split('body=')[1]);
  ['Nome:', 'Empresa ou marca:', 'Site ou Instagram (opcional):', 'Produto ou serviço que você quer divulgar:', 'Objetivo do comercial (ex.:', 'Onde o vídeo será usado (ex.: Reels, Stories, TikTok, feed):', 'Prazo desejado (opcional):', 'Investimento previsto (opcional):', 'WhatsApp com código do país (opcional):', 'Sua ideia (pode ser simples):']
    .forEach(function (f) { assert.ok(body.includes(f), 'e-mail template missing ' + f); });
  assert.equal(decodeURIComponent(href.split('subject=')[1].split('&')[0]), 'Orçamento - Comercial musical');
  // the plain address is shown for visitors without a mail app
  // the fallback is plain, selectable text (a second mailto link would fail exactly when the button does)
  const plain = panel.match(/<p class="email-plain">([\s\S]*?)<\/p>/)[1];
  assert.equal(/<a\b/.test(plain), false, 'fallback address must not be another mailto link');
  assert.equal(plain.match(/<span class="email-copy">([\s\S]*?)<\/span>/)[1].replace(/<wbr>/g, ''), 'gabrielogunsanya@livingscrollstudios.com');
  assert.match(br, /\.email-copy\{[^}]*-webkit-user-select:all;user-select:all/);
  assert.equal(br.includes('Orçamento estimado'), false, 'budget wording stays "investimento previsto"');
  // every e-mail address on the page is the confirmed one
  const addrs = br.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi);
  assert.deepEqual([...new Set(addrs)], ['gabrielogunsanya@livingscrollstudios.com']);
});

test('no invented prices, Nigerian WhatsApp number, or video files', function () {
  assert.equal(/R\$\s?\d/.test(br), false, 'BRL prices must not be invented');
  assert.match(br, /Orçamento sob consulta|sob consulta/);
  assert.equal(br.includes(NIGERIA_WA), false, 'Nigerian WhatsApp number must not appear on the Brazil page');
  const media = require('../tools/brasil-media/media.js');
  let rendered = br.replace(/<template[\s\S]*?<\/template>/g, '');
  ['deu-rosa', 'yes-pra-tudo'].forEach(function (id) { if (media.isActive(br, id)) rendered = rendered.replace(media.card(rendered, id), ''); });
  assert.equal(/\.mp4|\.webm|<video|<iframe/i.test(rendered), false, 'no video paths or embeds outside an activated card');
  assert.equal(/<iframe|\.webm|https?:\/\/[^"]*\.mp4/i.test(br), false, 'never an embed or an external video URL');
});

test('no invented testimonials, office address or client endorsements', function () {
  assert.equal(/depoimento|testemunho|endossad[oa] por cliente/i.test(br.replace(/não endossa/gi, '')), false);
  assert.equal(/escritório|rua |avenida |av\. /i.test(br), false, 'no invented Brazilian office or address');
});

test('LGPD section is marked as draft with placeholders left for the owner', function () {
  assert.match(br, /RASCUNHO PARA REVISÃO/);
  assert.match(br, /\[a confirmar, se houver\]/);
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
  assert.match(heroHtml[0], /<a class="btn btn-gold" href="#contato">Solicitar orçamento<\/a>/);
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
  const media = require('../tools/brasil-media/media.js');
  const inactive = ['deu-rosa', 'yes-pra-tudo'].filter(function (id) { return !media.isActive(br, id); }).length;
  assert.equal((br.match(/<div class="frame">[^]*?<span class="soon">Vídeo em breve<\/span><\/div>/g) || []).length, inactive, 'every card without an approved video says "Vídeo em breve"');
  assert.equal(/Vídeo em preparação para publicação/.test(br), false);
  // the long question stays as the quote-section heading, no longer as the hero button
  assert.match(br, /<h2>Vamos transformar sua marca em uma história musical inesquecível\?<\/h2>/);
});

test('WhatsApp stays a non-rendered placeholder with no number until one is approved', function () {
  const tpl = br.match(/<template id="whatsapp-pendente">([\s\S]*?)<\/template>/);
  assert.ok(tpl, 'placeholder template missing');
  assert.match(tpl[1], /href="https:\/\/wa\.me\/NUMERO_APROVADO"/);
  const outside = br.replace(/<template[\s\S]*?<\/template>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  assert.equal(/wa\.me|api\.whatsapp|whatsapp:\/\//i.test(outside), false, 'no live WhatsApp link');
  assert.equal(/\+?\d[\d\s().-]{7,}\d/.test(br.replace(/<style[\s\S]*?<\/style>/, '').replace(/content="[^"]*"/g, '').replace(/href="data:[^"]*"/g, '')), false, 'no phone number anywhere in the page (favicon data URL excluded)');
  assert.equal(br.includes(NIGERIA_WA), false);
});

test('FAQ shows open/closed state visually while keeping native details/summary', function () {
  assert.equal((br.match(/<details>/g) || []).length, 5);
  assert.equal((br.match(/<summary>/g) || []).length, 5);
  assert.match(br, /\.faq summary::after\{content:"\+";content:"\+"\/""/);
  assert.match(br, /\.faq details\[open\] summary::after\{content:"\\2212";content:"\\2212"\/""/);
  assert.match(br, /\.faq summary:focus-visible\{outline:2px solid/);
  assert.equal(/outline:\s*(none|0)\b/.test(br), false, 'focus outlines must never be removed');
});

test('no form endpoint, tracking or cookies; LGPD placeholders stay marked as a draft', function () {
  const csp = br.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.equal(csp, "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; media-src 'self'; base-uri 'none'; form-action 'none'", 'media-src self is the only addition, for the self-hosted portfolio videos');
  assert.equal(/web3forms|formspree|<script|gtag|googletagmanager|fbq|connect\.facebook|consent\.js|document\.cookie|<iframe/i.test(br), false, 'no endpoint, tracking or cookies');
  assert.equal((br.match(/class="ph"/g) || []).length, 3, 'three unresolved LGPD placeholders still marked (legal name, retention, legal basis)');
  assert.match(br, /<meta name="robots" content="noindex, nofollow">/);
});

test('privacy summary matches the e-mail-only page and the full notice', function () {
  const box = br.match(/<div class="privacy-box">[\s\S]*?<\/div>/)[0];
  const pv = read('brasil/privacidade.html');
  assert.match(box, /<p class="draft">RASCUNHO PARA REVISÃO\./, 'draft marker kept first');
  assert.match(box, /Esta página não tem formulário ativo e não coleta dados por formulário\. O contato é feito por e-mail/);
  assert.equal(/Quando você envia o formulário|Quando for ativado|coletamos seu nome/.test(box), false, 'no wording about a working or upcoming form');
  // controller: same identity as the notice, legal name still open
  assert.match(box, /Controlador: Living Scroll Studios, estúdio sediado na Nigéria \(nome empresarial e registro: <span class="ph">\[a confirmar, se houver\]<\/span>\)/);
  assert.match(pv, /A Living Scroll Studios é a controladora/);
  assert.equal(/Responsável pelo tratamento|\[nome do responsável/.test(box), false);
  // retention: same periods as the notice, still subject to confirmation
  assert.match(box, /12 meses após o último contato; registros de clientes, até 6 anos para fins contábeis <span class="ph">\[prazos a confirmar para titulares no Brasil\]<\/span>/);
  assert.ok(pv.includes('12 meses após o último contato') && pv.includes('até 6 anos, para fins contábeis'));
  // legal basis open; consent withdrawal only where consent is the basis
  assert.match(box, /Base legal: <span class="ph">\[a confirmar pelo jurídico\]<\/span>/);
  assert.equal(/consentimento ou procedimentos/.test(box), false);
  assert.match(box, /A revogação do consentimento se aplica somente quando o tratamento se basear no consentimento\./);
  assert.equal(/e revogar seu consentimento/.test(box), false, 'no unconditional consent-withdrawal wording');
  assert.match(pv, /revogação do consentimento, quando o tratamento se basear nele/);
  assert.match(box, /<a href="mailto:gabrielogunsanya@livingscrollstudios\.com\?subject=Privacidade%20-%20LGPD"/);
  assert.match(box, /<a href="\/brasil\/privacidade\.html"[^>]*>aviso de privacidade completo<\/a> \(rascunho em revisão jurídica\)/);
  assert.equal(/em conformidade com a LGPD|está em conformidade/i.test(box), false, 'no compliance claim');
});

test('footer speaks to Brazilian commercial clients', function () {
  const footer = br.match(/<footer>[\s\S]*?<\/footer>/)[0];
  assert.match(footer, /Comerciais musicais com IA para marcas e empresas\./);
  assert.equal(/ministérios|artistas/.test(footer), false);
});

test('quote buttons land on the contact panel, which clears the fixed header', function () {
  assert.match(br, /<div class="contact-panel" id="contato">/);
  assert.equal((br.match(/class="btn btn-gold"[^>]*href="#contato"[^>]*>Solicitar orçamento</g) || []).length, 2, 'header and hero buttons');
  assert.equal(/class="btn[^"]*" href="#orcamento"/.test(br), false, 'no quote button stops at the section heading');
  assert.match(br, /<a href="#orcamento">Orçamento<\/a>/, 'the section link in the desktop menu still goes to the section');
  assert.match(br, /\.contact-panel\{scroll-margin-top:84px;/);
});

test('e-mail link is strictly encoded: UTF-8 accents, CRLF line breaks, no raw spaces or characters', function () {
  const href = br.match(/class="btn btn-gold contact-btn" href="([^"]+)"/)[1].replace(/&amp;/g, '&');
  assert.equal(/[^\x21-\x7E]/.test(href), false, 'only printable ASCII in the href');
  assert.equal((href.match(/&/g) || []).length, 1, 'only the subject/body separator');
  const body = href.split('body=')[1];
  assert.equal(/%0A/.test(body.replace(/%0D%0A/g, '')), false, 'every line break is CRLF');
  assert.ok(decodeURIComponent(body).includes('Olá! Gostaria de um orçamento para um comercial musical.'));
});

test('contact panel reassures owners who are new to AI video and matches the e-mail template', function () {
  const panel = br.match(/<div class="contact-panel" id="contato">[\s\S]*?<\/div>/)[0];
  assert.match(panel, /Não precisa ter tudo definido nem entender de produção com IA/);
  assert.match(panel, /O botão abaixo já abre a mensagem com um roteiro para você preencher/);
  assert.equal(/briefing/i.test(panel.replace(/href="[^"]*"/g, '')), false, 'no marketing jargon in the visible instructions');
  assert.equal(/R\$|\bprazo de resposta\b|em até \d+|24 ?h/i.test(panel.replace(/href="[^"]*"/g, '')), false, 'no invented prices or response times');
});

test('portfolio placeholders are compact title cards: honest, consistent, no media or play affordance', function () {
  const pf = br.match(/<section id="portfolio"[\s\S]*?<\/section>/)[0];
  const media = require('../tools/brasil-media/media.js');
  [['deu-rosa', 'DEU ROSA!'], ['yes-pra-tudo', 'YES PRA TUDO!']].forEach(function (p) {
    if (media.isActive(br, p[0])) return; // an active card is checked by brasil-media.test.js
    assert.match(media.card(br, p[0]), new RegExp('<div class="frame"><span class="frame-title" aria-hidden="true">' + p[1] + '<\\/span><span class="soon">Vídeo em breve<\\/span><\\/div>'));
  });
  const rendered = pf.replace(/<template[\s\S]*?<\/template>/g, '');
  assert.equal(/<iframe|<img|youtube|ytimg|vimeo|▶|&#9654;/i.test(pf), false, 'no embeds, thumbnails or play icons');
  assert.equal(/<video/.test(rendered), media.isActive(br, 'deu-rosa') || media.isActive(br, 'yes-pra-tudo'), 'a player renders only for an activated card');
  assert.match(br, /\.film \.frame\{aspect-ratio:16\/9;max-height:300px;/, 'one compact ratio at every width');
  assert.equal((pf.match(/<div class="tag">Conceito criativo · Comercial musical · /g) || []).length, 2, 'consistent tag structure');
  assert.equal((pf.match(/Conceito criativo não oficial e não comissionado\./g) || []).length, 2, 'both cards keep the unofficial label');
  assert.match(pf, /Não são campanhas contratadas por marcas\./);
  assert.equal(/de forma divertida e cinematográfica/.test(pf), false, '"cinematográfico" describes the commercial, not how she learns');
});

test('each portfolio card states the business idea and what the concept shows, without claiming a client', function () {
  const pf = br.match(/<section id="portfolio"[\s\S]*?<\/section>/)[0];
  const cards = pf.match(/<article class="film"[^>]*>[\s\S]*?<\/article>/g);
  assert.equal(cards.length, 2);
  cards.forEach(function (c) {
    assert.match(c, /<dl class="concept">\s*<div><dt>A ideia<\/dt><dd>Um conceito [^<]+<\/dd><\/div>\s*<div><dt>O que mostramos<\/dt><dd>[^<]+<\/dd><\/div>\s*<\/dl>/);
    assert.match(c, /<p class="disclaimer" id="aviso-[a-z-]+">Conceito criativo não oficial e não comissionado\./, 'unofficial label kept after the description');
  });
  assert.match(cards[0], /marcas de lava-roupas e cuidados com roupas/);
  assert.match(cards[0], /camisa de time vermelha deixa a camisa branca cor-de-rosa/);
  assert.match(cards[1], /aplicativos e serviços de idiomas/);
  assert.match(cards[1], new RegExp('<p class="disclaimer" id="aviso-yes-pra-tudo">' + DISCLAIMER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</p>'));
  assert.equal((pf.match(/Duolingo/g) || []).length, 1, 'Duolingo named only in the disclaimer');
  assert.equal(/\bdetergente\b|cliente|encomendad|contratad[oa] por|parceri|Midjourney|Runway|Sora|Kling|Hailuo|MiniMax|ComfyUI|Veo\b|Suno/i.test(pf.replace('Não são campanhas contratadas por marcas.', '')), false, 'no client claim, no named AI tools');
});
