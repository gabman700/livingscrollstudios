'use strict';

// Brazil portfolio videos: the asset validator, the inert player templates and card activation.
// Test media are synthetic MP4/JPEG headers built in memory: no binary fixtures in the repo.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const M = require('../tools/brasil-media/media.js');

const ROOT = path.join(__dirname, '..');
const br = fs.readFileSync(path.join(ROOT, 'brasil/index.html'), 'utf8');

// ---------- synthetic media ----------

function u32(n) { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; }
function u16(n) { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; }
function box(type) {
  const body = Buffer.concat([].slice.call(arguments, 1));
  return Buffer.concat([u32(8 + body.length), Buffer.from(type, 'latin1'), body]);
}
const FULL = u32(0);

function mp4(o) {
  o = Object.assign({ w: 720, h: 1280, codec: 'avc1', profile: 100, level: 31, audio: true, objectType: 0x40, fastStart: true, durationS: 30, rotate: false }, o);
  const matrix = o.rotate ? [0, 0x10000, 0, -0x10000, 0, 0, 0, 0, 0x40000000] : [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000];
  const tkhd = function (w, h) {
    const m = Buffer.alloc(36); matrix.forEach(function (v, i) { m.writeInt32BE(v, i * 4); });
    return box('tkhd', FULL, Buffer.alloc(20), Buffer.alloc(16), m, u32(w * 65536), u32(h * 65536));
  };
  const hdlr = function (t) { return box('hdlr', FULL, u32(0), Buffer.from(t, 'latin1'), Buffer.alloc(13)); };
  const visual = Buffer.alloc(78); visual.writeUInt16BE(o.w, 24); visual.writeUInt16BE(o.h, 26);
  const avcC = box('avcC', Buffer.from([1, o.profile, 0, o.level, 0xff, 0xe0, 0]));
  const vtrak = box('trak', tkhd(o.w, o.h), box('mdia', box('mdhd', FULL, Buffer.alloc(20)), hdlr('vide'),
    box('minf', box('stbl', box('stsd', FULL, u32(1), box(o.codec, visual, avcC))))));
  const esds = box('esds', FULL, Buffer.from([0x03, 0x19, 0x00, 0x01, 0x00, 0x04, 0x11, o.objectType, 0x15]), Buffer.alloc(16));
  const atrak = box('trak', tkhd(0, 0), box('mdia', box('mdhd', FULL, Buffer.alloc(20)), hdlr('soun'),
    box('minf', box('stbl', box('stsd', FULL, u32(1), box('mp4a', Buffer.alloc(28), esds))))));
  const moov = box('moov', box('mvhd', FULL, u32(0), u32(0), u32(1000), u32(o.durationS * 1000), Buffer.alloc(80)), vtrak, o.audio ? atrak : Buffer.alloc(0));
  const ftyp = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomavc1mp41'));
  const mdat = box('mdat', Buffer.alloc(32));
  return o.fastStart ? Buffer.concat([ftyp, moov, mdat]) : Buffer.concat([ftyp, mdat, moov]);
}

function jpeg(w, h, comps) {
  comps = comps || 3;
  const sof = Buffer.concat([Buffer.from([0xff, 0xc0]), u16(8 + comps * 3), Buffer.from([8]), u16(h), u16(w), Buffer.from([comps]), Buffer.alloc(comps * 3)]);
  return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), u16(16), Buffer.from('JFIF\0'), Buffer.alloc(9), sof, Buffer.from([0xff, 0xd9])]);
}

const MB = 1024 * 1024;
const ok = function (r) { assert.deepEqual(r.errors, [], r.errors.join('; ')); };
const fails = function (r, re) { assert.ok(r.errors.some(function (e) { return re.test(e); }), 'expected an error matching ' + re + ', got: ' + JSON.stringify(r.errors)); };

// ---------- MP4 ----------

test('a fast-start H.264/AAC 720x1280 MP4 passes and reports its size, duration and orientation', function () {
  const r = M.checkMp4(mp4(), 9 * MB);
  ok(r);
  assert.equal(r.info.width, 720);
  assert.equal(r.info.height, 1280);
  assert.equal(r.info.orientation, 'portrait');
  assert.equal(r.info.durationS, 30);
  const l = M.checkMp4(mp4({ w: 1280, h: 720 }), 9 * MB);
  ok(l);
  assert.equal(l.info.orientation, 'landscape');
  ok(M.checkMp4(mp4({ w: 1080, h: 1920, level: 40 }), 12 * MB));
});

test('MP4 problems that would hurt playback or the page are rejected', function () {
  fails(M.checkMp4(mp4({ fastStart: false }), MB), /not fast-start/);
  fails(M.checkMp4(mp4({ codec: 'hvc1' }), MB), /not H\.264/);
  fails(M.checkMp4(mp4({ profile: 110 }), MB), /profile 110 unsupported/);
  fails(M.checkMp4(mp4({ level: 51 }), MB), /level 5\.1/);
  fails(M.checkMp4(mp4({ w: 1000, h: 1000 }), MB), /not exactly 9:16 or 16:9/);
  fails(M.checkMp4(mp4({ w: 540, h: 960 }), MB), /short side 540px/);
  fails(M.checkMp4(mp4({ w: 2160, h: 3840 }), MB), /short side 2160px/);
  fails(M.checkMp4(mp4({ rotate: true }), MB), /rotation matrix/);
  fails(M.checkMp4(mp4({ audio: false }), MB), /no audio track/);
  fails(M.checkMp4(mp4({ objectType: 0x6b }), MB), /not AAC/);
  fails(M.checkMp4(mp4({ durationS: 3 }), MB), /duration 3\.0s/);
  fails(M.checkMp4(mp4({ durationS: 200 }), MB), /duration 200\.0s/);
  fails(M.checkMp4(mp4(), 30 * MB), /exceeds 25\.0 MB/);
  fails(M.checkMp4(Buffer.from('not a video at all, just text'), 30), /not an MP4/);
  assert.ok(M.checkMp4(mp4({ durationS: 90 }), 20 * MB).warnings.length >= 2, 'long and heavy files warn');
});

// ---------- poster ----------

test('poster must be an sRGB JPEG the same size as the video and within the size budget', function () {
  const video = { width: 720, height: 1280 };
  ok(M.checkPoster(jpeg(720, 1280), 80 * 1024, video));
  fails(M.checkPoster(jpeg(1280, 720), 80 * 1024, video), /must match the video/);
  fails(M.checkPoster(jpeg(720, 1280, 4), 80 * 1024, video), /CMYK/);
  fails(M.checkPoster(jpeg(720, 1280), 200 * 1024, video), /exceeds 150 KB/);
  fails(M.checkPoster(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]), 100, video), /not a JPEG/);
  assert.equal(M.checkPoster(jpeg(720, 1280), 120 * 1024, video).warnings.length, 1);
});

// ---------- captions ----------

test('WebVTT captions are parsed strictly', function () {
  const good = 'WEBVTT\n\nNOTE revisado\n\n1\n00:00.500 --> 00:02.000\n[música]\n\n00:00:02.100 --> 00:00:04.000 line:90%\nDeu rosa!\n<i>A camisa branca…</i>\n';
  const r = M.checkVtt(Buffer.from(good), 30);
  ok(r);
  assert.equal(r.info.cues, 2);
  ok(M.checkVtt(Buffer.from('\uFEFF' + good.replace(/\n/g, '\r\n')), 30));
  fails(M.checkVtt(Buffer.from('1\n00:00.000 --> 00:01.000\nOi\n'), 30), /first line must be "WEBVTT"/);
  fails(M.checkVtt(Buffer.from('WEBVTT\n\n00:00,000 --> 00:01,000\nOi\n'), 30), /bad timing/);
  fails(M.checkVtt(Buffer.from('WEBVTT\n\n00:02.000 --> 00:01.000\nOi\n'), 30), /ends before it starts/);
  fails(M.checkVtt(Buffer.from('WEBVTT\n\n00:05.000 --> 00:06.000\nA\n\n00:01.000 --> 00:02.000\nB\n'), 30), /out of order/);
  fails(M.checkVtt(Buffer.from('WEBVTT\n\n00:29.000 --> 00:45.000\nA\n'), 30), /after the video/);
  fails(M.checkVtt(Buffer.from('WEBVTT\n'), 30), /no cues/);
  fails(M.checkVtt(Buffer.from([0x57, 0x45, 0x42, 0x56, 0x54, 0x54, 0x0a, 0xff, 0xfe]), 30), /UTF-8/);
  assert.ok(M.checkVtt(Buffer.from('WEBVTT\n\n00:01.000 --> 00:02.000\nUma linha de legenda longa demais para caber na tela\n'), 30).warnings.length);
});

// ---------- brand review ----------

test('brand reviews block activation until every item is ticked and signed', function () {
  ['deu-rosa', 'yes-pra-tudo'].forEach(function (id) {
    const text = fs.readFileSync(path.join(ROOT, M.files(id).review), 'utf8');
    if (!M.isActive(br, id)) assert.ok(M.checkReview(text).errors.length, id + ' is not active, so its review must not be complete yet');
    const unsigned = text.replace(/^- \[[xX]\]/gm, '- [ ]').replace(/^(Revisado por|Data da revisão):.*$/gm, '$1:');
    const r = M.checkReview(unsigned);
    assert.ok(r.errors.length > 3);
    fails(r, /Revisado por/);
    fails(r, /Data da revisão/);
    const oneOpen = unsigned.replace(/^- \[ \]/gm, '- [x]').replace(/^Revisado por:.*$/m, 'Revisado por: Fulano').replace(/^Data da revisão:.*$/m, 'Data da revisão: 2027-01-10').replace('- [x]', '- [ ]');
    assert.equal(M.checkReview(oneOpen).errors.length, 1, 'a single unticked item still blocks');
    const signed = unsigned.replace(/^- \[ \]/gm, '- [x]').replace(/^Revisado por:.*$/m, 'Revisado por: Fulano').replace(/^Data da revisão:.*$/m, 'Data da revisão: 2027-01-10');
    ok(M.checkReview(signed));
  });
  const yes = fs.readFileSync(path.join(ROOT, M.files('yes-pra-tudo').review), 'utf8');
  ['"Duolingo" não aparece', 'coruja, mascote verde', 'verde característico', 'Nenhum som, notificação, jingle', 'rede hoteleira real', M.YES_DISCLAIMER, 'INPI']
    .forEach(function (s) { assert.ok(yes.includes(s), 'YES PRA TUDO! review must cover: ' + s); });
  const deu = fs.readFileSync(path.join(ROOT, M.files('deu-rosa').review), 'utf8');
  ['escudo, patrocinador', 'marca real de lava-roupas', 'Música e letra originais ou licenciadas']
    .forEach(function (s) { assert.ok(deu.includes(s), 'DEU ROSA! review must cover: ' + s); });
});

// ---------- page: templates and state ----------

test('each card carries an inert, accessible player template that never autoplays', function () {
  Object.keys(M.PROJECTS).forEach(function (id) {
    const c = M.card(br, id);
    assert.ok(c, id + ' card missing');
    const tpl = c.match(new RegExp('<template id="video-' + id + '">([\\s\\S]*?)<\\/template>'));
    if (!tpl) { assert.ok(M.isActive(br, id), id + ' has neither template nor player'); return; }
    const v = tpl[1].match(/<video([^>]*)>/)[1];
    ['controls', 'preload="none"', 'playsinline', 'width="720" height="1280"', 'poster="/brasil/media/' + id + '-poster.jpg"',
      'aria-describedby="' + M.PROJECTS[id].disclaimerId + '"']
      .forEach(function (a) { assert.ok(v.includes(a), id + ' <video> needs ' + a); });
    assert.match(v, new RegExp('aria-label="' + M.PROJECTS[id].title.replace('!', '!') + ': vídeo do conceito criativo, com legendas em português"'));
    assert.equal(/\b(autoplay|loop|muted)\b/.test(tpl[1]), false, 'no autoplay, loop or forced mute');
    assert.match(tpl[1], new RegExp('<source src="/brasil/media/' + id + '\\.mp4" type="video/mp4">'));
    assert.match(tpl[1], new RegExp('<track kind="captions" srclang="pt-BR" label="Português \\(Brasil\\)" src="/brasil/media/' + id + '\\.pt-BR\\.vtt" default>'));
    assert.match(tpl[1], new RegExp('<p class="video-fallback">Seu navegador não reproduz este vídeo\\. <a href="/brasil/media/' + id + '\\.mp4" type="video/mp4" download>Baixar o vídeo \\(MP4\\)</a>\\.</p>'));
    assert.equal(/https?:\/\//.test(tpl[1]), false, 'self-hosted paths only, no external URLs');
  });
});

test('every card shows its title card until activated, and every active card has valid, signed-off assets', function () {
  Object.keys(M.PROJECTS).forEach(function (id) {
    const c = M.card(br, id);
    const rendered = c.replace(/<template[\s\S]*?<\/template>/g, '');
    if (M.isActive(br, id)) {
      const r = M.validateProject(id);
      assert.deepEqual(r.errors, [], id + ' is active but: ' + r.errors.join('; '));
      assert.equal(/<div class="frame">/.test(rendered), false, 'title card replaced');
      assert.match(rendered, new RegExp('<video[^>]* width="' + r.meta.width + '" height="' + r.meta.height + '"'));
    } else {
      assert.match(rendered, new RegExp('<div class="frame"><span class="frame-title" aria-hidden="true">' + M.PROJECTS[id].title + '</span><span class="soon">Vídeo em breve</span></div>'));
      assert.equal(/<video|<source|<track/.test(rendered), false, 'no media outside the template');
    }
    assert.deepEqual(M.checkPage(br, id).errors, [], 'disclaimer, unofficial label and CSP');
  });
});

test('brasil/media holds only the expected asset names', function () {
  const dir = path.join(ROOT, 'brasil/media');
  if (!fs.existsSync(dir)) return;
  const allowed = [];
  Object.keys(M.PROJECTS).forEach(function (id) { const f = M.files(id); allowed.push(f.video, f.poster, f.captions); });
  fs.readdirSync(dir).forEach(function (name) {
    assert.ok(allowed.includes('brasil/media/' + name), 'unexpected file in brasil/media: ' + name);
  });
});

// ---------- activation ----------

test('activation swaps only that card\'s title card for the player, with real dimensions and a data note', function () {
  if (M.isActive(br, 'deu-rosa')) return;
  const out = M.activateHtml(br, 'deu-rosa', { width: 720, height: 1280, orientation: 'portrait', durationS: 31.4, size: 9.8 * MB });
  const c = M.card(out, 'deu-rosa');
  assert.ok(M.isActive(out, 'deu-rosa'));
  assert.equal(/<template|<div class="frame">|Vídeo em breve/.test(c), false, 'template and title card removed');
  assert.match(c, /\n        <div class="frame frame-video frame-video--portrait">\n          <video controls preload="none" playsinline width="720" height="1280"/);
  assert.match(c, /<p class="video-meta">Vídeo de 0:31 · 9,8 MB · legendas em português<\/p>\s*<\/div>\s*<div class="body">/);
  assert.match(c, /<p class="disclaimer" id="aviso-deu-rosa">Conceito criativo não oficial e não comissionado\.<\/p>/);
  assert.equal(M.card(out, 'yes-pra-tudo'), M.card(br, 'yes-pra-tudo'), 'the other card is untouched');
  const noNote = function (h) { return h.replace(/\n *<p class="note">Os vídeos serão exibidos aqui[^\n]*<\/p>/, ''); };
  assert.equal(noNote(out.replace(M.card(out, 'deu-rosa'), '')), noNote(br.replace(M.card(br, 'deu-rosa'), '')), 'nothing outside the card changes, apart from the pending-videos note');
  assert.throws(function () { M.activateHtml(out, 'deu-rosa', { width: 720, height: 1280, orientation: 'portrait', durationS: 30, size: MB }); }, /already active/);
  const note = /<p class="note">Os vídeos serão exibidos aqui somente após a aprovação final da publicação\.<\/p>/;
  let y;
  if (!M.isActive(br, 'yes-pra-tudo')) {
    const land = M.activateHtml(br, 'yes-pra-tudo', { width: 1280, height: 720, orientation: 'landscape', durationS: 75, size: 14.2 * MB });
    y = M.card(land, 'yes-pra-tudo');
    assert.match(y, /frame-video--landscape">\s*<video [^>]*width="1280" height="720"/);
    assert.match(y, /Vídeo de 1:15 · 14,2 MB/);
    assert.match(out, note, 'the pending-videos note stays while a title card remains');
    const both = M.activateHtml(out, 'yes-pra-tudo', { width: 720, height: 1280, orientation: 'portrait', durationS: 30, size: MB });
    assert.equal(note.test(both), false, 'and goes once every card shows its video');
  } else {
    y = M.card(br, 'yes-pra-tudo');
    assert.match(br, note, 'the pending-videos note stays while a title card remains');
    assert.equal(note.test(out), false, 'and goes once every card shows its video');
  }
  assert.ok(y.includes('<p class="disclaimer" id="aviso-yes-pra-tudo">' + M.YES_DISCLAIMER + '</p>'), 'approved disclaimer unchanged beside the player');
});

test('the activate command refuses to change the page while assets are missing or unsigned', function () {
  const missing = Object.keys(M.PROJECTS).filter(function (id) { return !M.isActive(br, id) && M.validateProject(id).errors.length; });
  missing.forEach(function (id) {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/brasil-media/media.js'), 'activate', id], { encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /Not activated/);
    assert.equal(fs.readFileSync(path.join(ROOT, 'brasil/index.html'), 'utf8'), br, 'page unchanged');
  });
});

test('player styles reserve space for both orientations and keep a visible focus ring', function () {
  assert.match(br, /\.frame-video--portrait video\{width:min\(100%,320px\);aspect-ratio:9\/16\}/);
  assert.match(br, /\.frame-video--landscape video\{width:100%;aspect-ratio:16\/9;/);
  assert.match(br, /\.frame-video video:focus-visible\{outline:2px solid var\(--gold2\)/);
});
