/* Proposal form for /brasil/. Nothing is sent while ENDPOINT is blank. */
(function () {
  'use strict';

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbw6Px_4ob5SLbs4JhpqbD2pv7IA5K4a_eClt0aNRpysv8a_zHTar3uvikj3zzZcw79Lww/exec'; // connected 31 Dec 2026
  var COUNT_VISITS = false; // Anonymous daily counts of visits and form starts. Set only after privacy sign-off.
  var WHATSAPP = '';        // Digits with country code. Set only once replies in PT-BR are covered.

  var EMAIL = 'gabrielogunsanya@livingscrollstudios.com';
  var TIMEOUT_MS = 20000;
  var MESSAGES = {
    nome: 'Informe o seu nome.',
    email: 'Informe um e-mail válido, como nome@empresa.com.br.',
    tipo: 'Selecione o tipo de negócio.',
    relacao: 'Selecione a sua relação com a empresa.',
    anuncios: 'Informe se a empresa investe em anúncios pagos.',
    servico: 'Selecione o serviço desejado.',
    prazo: 'Selecione quando pretende iniciar o projeto.',
    investimento: 'Selecione uma faixa ou “Ainda não defini”.'
  };
  var LABELS = {
    nome: 'Nome', email: 'E-mail', tipo: 'Tipo de negócio',
    relacao: 'Relação com a empresa', anuncios: 'Investe em anúncios pagos', servico: 'Serviço desejado',
    prazo: 'Quando pretende iniciar o projeto', investimento: 'Orçamento de investimento aproximado (US$)'
  };
  var NAMES = Object.keys(MESSAGES);

  var form = document.getElementById('lead-form');
  if (!form) return;
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type="submit"]');
  var fallback = document.getElementById('form-fallback');
  var done = document.getElementById('form-done');
  var sending = false, started = false, lastBody = '', lastId = '';

  function value(name) {
    var el = form.elements[name];
    return (el && el.value ? el.value : '').trim();
  }
  function valid(name) {
    var v = value(name);
    if (name === 'nome') return v.length >= 2;
    if (name === 'email') return /^[^\s@,;<>()"]+@[^\s@,;<>()"]+\.[^\s@,;<>()"]{2,}$/.test(v);
    return v !== '';
  }
  function box(name) {
    return form.querySelector('[data-field="' + name + '"]');
  }
  function check(name) {
    var ok = valid(name), wrap = box(name), err = wrap.querySelector('.err');
    wrap.classList.toggle('invalid', !ok);
    wrap.querySelectorAll('input').forEach(function (i) { i.setAttribute('aria-invalid', String(!ok)); });
    if (ok) { if (err) err.remove(); return true; }
    if (!err) {
      err = document.createElement('span');
      err.className = 'err';
      err.id = 'err-' + name;
      wrap.appendChild(err);
      wrap.querySelectorAll('input').forEach(function (i) { i.setAttribute('aria-describedby', err.id); });
    }
    err.textContent = MESSAGES[name];
    return false;
  }

  function count(evento) {
    if (!ENDPOINT || !COUNT_VISITS || !navigator.sendBeacon) return;
    navigator.sendBeacon(ENDPOINT, JSON.stringify({ evento: evento }));
  }

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  function payload() {
    var data = {};
    NAMES.forEach(function (n) { data[n] = value(n); });
    data.confirmacao_extra = value('confirmacao_extra'); // honeypot: people never see it
    var query = new URLSearchParams(location.search);
    ['utm_source', 'utm_campaign', 'utm_content'].forEach(function (k) {
      data[k] = (query.get(k) || '').slice(0, 100);
    });
    return data;
  }

  // If delivery fails, the answers are carried into an e-mail so the enquiry is not lost.
  function showFallback() {
    var lines = ['Olá! Gostaria de uma proposta comercial.', ''];
    NAMES.forEach(function (n) { lines.push(LABELS[n] + ': ' + value(n)); });
    var link = fallback.querySelector('a');
    link.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Proposta comercial') +
      '&body=' + encodeURIComponent(lines.join('\r\n'));
    fallback.hidden = false;
  }

  function succeed() {
    var email = value('email');
    form.hidden = true;
    done.hidden = false;
    done.querySelector('[data-email]').textContent = email;
    done.focus();
    if (window.lssTrack) window.lssTrack.lead('brasil-proposta');
  }

  function send() {
    var data = payload();
    var body = JSON.stringify(data);
    if (body !== lastBody) { lastBody = body; lastId = newId(); } // same answers, same id: retries are not duplicated
    data.id = lastId;

    sending = true;
    button.disabled = true;
    fallback.hidden = true;
    status.textContent = 'Enviando…';
    var control = new AbortController();
    var timer = setTimeout(function () { control.abort(); }, TIMEOUT_MS);

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data),
      signal: control.signal
    })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (r) {
        if (!r || r.ok !== true || r.id !== data.id) throw new Error('not saved');
        status.textContent = '';
        succeed();
      })
      .catch(function () {
        status.textContent = 'Não foi possível confirmar o envio. Tente novamente ou envie por e-mail; suas respostas continuam preenchidas.';
        showFallback();
      })
      .then(function () {
        clearTimeout(timer);
        sending = false;
        button.disabled = false;
      });
  }

  function touched(e) {
    if (!started) { started = true; count('inicio'); }
    status.textContent = '';
    var wrap = e.target.closest('[data-field]');
    if (wrap && wrap.classList.contains('invalid')) check(wrap.getAttribute('data-field'));
  }
  form.addEventListener('input', touched);
  form.addEventListener('change', touched);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    var bad = NAMES.filter(function (n) { return !check(n); });
    if (bad.length) {
      status.textContent = 'Revise os campos destacados.';
      box(bad[0]).querySelector('input').focus();
      return;
    }
    if (!ENDPOINT) {
      status.textContent = 'Prévia: o formulário ainda não está ativo. Nada foi enviado.';
      return;
    }
    send();
  });

  if (WHATSAPP) {
    var wa = document.getElementById('whatsapp');
    wa.querySelector('a').href = 'https://wa.me/' + WHATSAPP;
    wa.hidden = false;
  }
  count('visita');
})();
