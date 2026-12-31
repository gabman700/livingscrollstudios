'use strict';

// Brazil portfolio videos: asset validation and card activation.
//
//   node tools/brasil-media/media.js check                 status of both projects
//   node tools/brasil-media/media.js activate deu-rosa     validate, then swap the title card for the player
//
// No dependencies; reads MP4 (ISO BMFF), JPEG and WebVTT headers directly.
// Specifications and the review workflow are in tools/brasil-media/README.md.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const PAGE = 'brasil/index.html';
const MEDIA_DIR = 'brasil/media';
const YES_DISCLAIMER = 'Conceito criativo não oficial e não comissionado. Não é uma campanha, produto ou anúncio do Duolingo, que não patrocina, aprova nem endossa este material.';
const UNOFFICIAL = 'Conceito criativo não oficial e não comissionado.';

const PROJECTS = {
  'deu-rosa': { title: 'DEU ROSA!', disclaimerId: 'aviso-deu-rosa', disclaimer: UNOFFICIAL },
  'yes-pra-tudo': { title: 'YES PRA TUDO!', disclaimerId: 'aviso-yes-pra-tudo', disclaimer: YES_DISCLAIMER }
};

const LIMITS = {
  minShortSide: 720, maxShortSide: 1080,
  maxBytes: 25 * 1024 * 1024, warnBytes: 15 * 1024 * 1024,
  minSeconds: 5, maxSeconds: 120, warnSeconds: 60,
  warnBitsPerSecond: 4e6,
  h264Profiles: { 66: 'Baseline', 77: 'Main', 100: 'High' },
  maxLevel: 42,
  maxPosterBytes: 150 * 1024, warnPosterBytes: 100 * 1024,
  maxCueChars: 42, maxCueLines: 2
};

function files(id) {
  return {
    video: MEDIA_DIR + '/' + id + '.mp4',
    poster: MEDIA_DIR + '/' + id + '-poster.jpg',
    captions: MEDIA_DIR + '/' + id + '.pt-BR.vtt',
    review: 'tools/brasil-media/review-' + id + '.md'
  };
}

// ---------- MP4 (ISO BMFF) ----------

const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf']);

function boxes(buf, start, end) {
  const out = [];
  let p = start;
  while (p + 8 <= end) {
    let size = buf.readUInt32BE(p);
    const type = buf.toString('latin1', p + 4, p + 8);
    let header = 8;
    if (size === 1) {
      if (p + 16 > end) throw new Error('truncated box header');
      size = Number(buf.readBigUInt64BE(p + 8));
      header = 16;
    } else if (size === 0) {
      size = end - p;
    }
    if (size < header || p + size > end) throw new Error('box "' + type + '" overruns the file');
    out.push({ type: type, start: p, body: p + header, end: p + size });
    p += size;
  }
  return out;
}

function child(buf, box, type) {
  return boxes(buf, box.body, box.end).find(function (b) { return b.type === type; });
}

function fullBoxVersion(buf, box) { return buf.readUInt8(box.body); }

function descLength(buf, p) {
  let len = 0, i = 0, b;
  do { b = buf.readUInt8(p + i); len = (len << 7) | (b & 0x7f); i++; } while (b & 0x80 && i < 4);
  return { len: len, bytes: i };
}

function parseEsdsObjectType(buf, esds) {
  let p = esds.body + 4;
  if (buf.readUInt8(p) !== 0x03) return null;
  p += 1 + descLength(buf, p + 1).bytes;
  const flags = buf.readUInt8(p + 2);
  p += 3;
  if (flags & 0x80) p += 2;
  if (flags & 0x40) p += 1 + buf.readUInt8(p);
  if (flags & 0x20) p += 2;
  if (buf.readUInt8(p) !== 0x04) return null;
  p += 1 + descLength(buf, p + 1).bytes;
  return buf.readUInt8(p);
}

function parseMp4(buf) {
  const info = { brand: null, fastStart: false, durationS: null, video: null, audio: null, tracks: [] };
  if (buf.length < 8 || buf.toString('latin1', 4, 8) !== 'ftyp') throw new Error('not an MP4 file (no leading ftyp box)');
  const top = boxes(buf, 0, buf.length);
  const ftyp = top.find(function (b) { return b.type === 'ftyp'; });
  if (!ftyp || top[0].type !== 'ftyp') throw new Error('not an MP4 file (no leading ftyp box)');
  info.brand = buf.toString('latin1', ftyp.body, ftyp.body + 4);
  const moovIdx = top.findIndex(function (b) { return b.type === 'moov'; });
  const mdatIdx = top.findIndex(function (b) { return b.type === 'mdat'; });
  if (moovIdx < 0) throw new Error('no moov box');
  if (mdatIdx < 0) throw new Error('no mdat box (no media data)');
  info.fastStart = moovIdx < mdatIdx;
  const moov = top[moovIdx];
  const mvhd = child(buf, moov, 'mvhd');
  if (mvhd) {
    const v1 = fullBoxVersion(buf, mvhd) === 1;
    const ts = buf.readUInt32BE(mvhd.body + (v1 ? 20 : 12));
    const dur = v1 ? Number(buf.readBigUInt64BE(mvhd.body + 24)) : buf.readUInt32BE(mvhd.body + 16);
    info.durationS = ts ? dur / ts : null;
  }
  boxes(buf, moov.body, moov.end).filter(function (b) { return b.type === 'trak'; }).forEach(function (trak) {
    const mdia = child(buf, trak, 'mdia');
    const tkhd = child(buf, trak, 'tkhd');
    if (!mdia || !tkhd) return;
    const hdlr = child(buf, mdia, 'hdlr');
    const handler = hdlr ? buf.toString('latin1', hdlr.body + 8, hdlr.body + 12) : null;
    const v1 = fullBoxVersion(buf, tkhd) === 1;
    const wOff = tkhd.body + (v1 ? 88 : 76);
    const m = [];
    for (let i = 0; i < 9; i++) m.push(buf.readInt32BE(wOff - 36 + i * 4));
    const track = {
      handler: handler,
      displayWidth: buf.readUInt32BE(wOff) / 65536,
      displayHeight: buf.readUInt32BE(wOff + 4) / 65536,
      identityMatrix: m[0] === 0x10000 && m[1] === 0 && m[3] === 0 && m[4] === 0x10000,
      codec: null
    };
    const stbl = child(buf, child(buf, mdia, 'minf') || mdia, 'stbl');
    const stsd = stbl && child(buf, stbl, 'stsd');
    if (stsd) {
      const entry = boxes(buf, stsd.body + 8, stsd.end)[0];
      if (entry) {
        track.codec = entry.type;
        if (handler === 'vide' && entry.body + 78 <= entry.end) {
          track.codedWidth = buf.readUInt16BE(entry.body + 24);
          track.codedHeight = buf.readUInt16BE(entry.body + 26);
          const avcC = boxes(buf, entry.body + 78, entry.end).find(function (b) { return b.type === 'avcC'; });
          if (avcC) { track.profile = buf.readUInt8(avcC.body + 1); track.level = buf.readUInt8(avcC.body + 3); }
        }
        if (handler === 'soun' && entry.body + 28 <= entry.end) {
          const esds = boxes(buf, entry.body + 28, entry.end).find(function (b) { return b.type === 'esds'; });
          track.objectType = esds ? parseEsdsObjectType(buf, esds) : null;
        }
      }
    }
    info.tracks.push(track);
    if (handler === 'vide' && !info.video) info.video = track;
    if (handler === 'soun' && !info.audio) info.audio = track;
  });
  return info;
}

function checkMp4(buf, size) {
  const errors = [], warnings = [];
  let info;
  try { info = parseMp4(buf); } catch (e) { return { errors: ['video: ' + e.message], warnings: warnings, info: null }; }
  const v = info.video, a = info.audio;
  if (!info.fastStart) errors.push('video: not fast-start (moov after mdat); re-encode with -movflags +faststart');
  if (!v) errors.push('video: no video track');
  else {
    if (v.codec !== 'avc1') errors.push('video: codec "' + v.codec + '" is not H.264 (avc1); HEVC/AV1/VP9 do not play everywhere');
    if (v.profile !== undefined && !LIMITS.h264Profiles[v.profile]) errors.push('video: H.264 profile ' + v.profile + ' unsupported; use High (100), Main or Baseline at 8-bit 4:2:0');
    if (v.level !== undefined && v.level > LIMITS.maxLevel) errors.push('video: H.264 level ' + (v.level / 10) + ' above ' + (LIMITS.maxLevel / 10));
    if (!v.identityMatrix) errors.push('video: track has a rotation matrix; re-encode upright');
    const w = v.codedWidth || v.displayWidth, h = v.codedHeight || v.displayHeight;
    if (v.codedWidth && (Math.round(v.displayWidth) !== v.codedWidth || Math.round(v.displayHeight) !== v.codedHeight)) errors.push('video: display size ' + v.displayWidth + 'x' + v.displayHeight + ' differs from coded size ' + w + 'x' + h + ' (non-square pixels)');
    const portrait = w * 16 === h * 9, landscape = w * 9 === h * 16;
    if (!portrait && !landscape) errors.push('video: ' + w + 'x' + h + ' is not exactly 9:16 or 16:9');
    const short = Math.min(w, h);
    if (short < LIMITS.minShortSide || short > LIMITS.maxShortSide) errors.push('video: short side ' + short + 'px outside ' + LIMITS.minShortSide + '-' + LIMITS.maxShortSide + 'px (use 720x1280 or 1280x720)');
    info.width = w; info.height = h; info.orientation = portrait ? 'portrait' : landscape ? 'landscape' : null;
  }
  if (!a) errors.push('video: no audio track (a musical commercial needs its soundtrack)');
  else if (a.codec !== 'mp4a' || (a.objectType !== null && a.objectType !== 0x40)) errors.push('video: audio is not AAC (mp4a / MPEG-4 Audio)');
  if (info.durationS === null) errors.push('video: duration unreadable');
  else {
    if (info.durationS < LIMITS.minSeconds || info.durationS > LIMITS.maxSeconds) errors.push('video: duration ' + info.durationS.toFixed(1) + 's outside ' + LIMITS.minSeconds + '-' + LIMITS.maxSeconds + 's');
    else if (info.durationS > LIMITS.warnSeconds) warnings.push('video: ' + info.durationS.toFixed(1) + 's is long for a commercial and costs mobile data');
    const bps = size * 8 / info.durationS;
    if (bps > LIMITS.warnBitsPerSecond) warnings.push('video: average ' + (bps / 1e6).toFixed(1) + ' Mbps; aim for 2-3 Mbps');
  }
  if (size > LIMITS.maxBytes) errors.push('video: ' + mb(size) + ' exceeds ' + mb(LIMITS.maxBytes));
  else if (size > LIMITS.warnBytes) warnings.push('video: ' + mb(size) + ' is above the ' + mb(LIMITS.warnBytes) + ' target');
  info.size = size;
  return { errors: errors, warnings: warnings, info: info };
}

// ---------- JPEG ----------

function parseJpeg(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error('not a JPEG file');
  let p = 2;
  while (p + 4 <= buf.length) {
    if (buf[p] !== 0xff) throw new Error('corrupt JPEG marker stream');
    const marker = buf[p + 1];
    if (marker === 0xff) { p++; continue; }
    if (marker === 0xd9 || marker === 0xda) break;
    const len = buf.readUInt16BE(p + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(p + 5), width: buf.readUInt16BE(p + 7), components: buf[p + 9], progressive: marker === 0xc2 };
    }
    p += 2 + len;
  }
  throw new Error('no JPEG frame header (SOF) found');
}

function checkPoster(buf, size, video) {
  const errors = [], warnings = [];
  let j;
  try { j = parseJpeg(buf); } catch (e) { return { errors: ['poster: ' + e.message], warnings: warnings }; }
  if (j.components !== 3 && j.components !== 1) errors.push('poster: ' + j.components + ' colour components (CMYK?); save as sRGB');
  if (video && video.width && (j.width !== video.width || j.height !== video.height)) errors.push('poster: ' + j.width + 'x' + j.height + ' must match the video (' + video.width + 'x' + video.height + ')');
  if (size > LIMITS.maxPosterBytes) errors.push('poster: ' + kb(size) + ' exceeds ' + kb(LIMITS.maxPosterBytes));
  else if (size > LIMITS.warnPosterBytes) warnings.push('poster: ' + kb(size) + ' is above the ' + kb(LIMITS.warnPosterBytes) + ' target');
  return { errors: errors, warnings: warnings, info: j };
}

// ---------- WebVTT ----------

function vttTime(t) {
  const m = t.match(/^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/);
  if (!m) return null;
  return (Number(m[1] || 0) * 3600) + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

function checkVtt(buf, durationS) {
  const errors = [], warnings = [];
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { return { errors: ['captions: not valid UTF-8'], warnings: warnings }; }
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = text.split(/\n{2,}/);
  if (!/^WEBVTT(?:[ \t][^\n]*)?(?:\n|$)/.test(blocks[0])) return { errors: ['captions: first line must be "WEBVTT"'], warnings: warnings };
  let cues = 0, lastStart = -1, lastEnd = 0;
  blocks.slice(1).forEach(function (block) {
    const lines = block.split('\n').filter(function (l, i, a) { return !(l === '' && i === a.length - 1); });
    if (!lines.length || /^(NOTE|STYLE|REGION)\b/.test(lines[0])) return;
    const ti = lines.findIndex(function (l) { return l.includes('-->'); });
    if (ti < 0 || ti > 1) { errors.push('captions: block without a timing line: "' + lines[0].slice(0, 40) + '"'); return; }
    const m = lines[ti].match(/^(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/);
    const s = m && vttTime(m[1]), e = m && vttTime(m[2]);
    if (s === null || e === null || !m) { errors.push('captions: bad timing "' + lines[ti] + '"'); return; }
    if (e <= s) errors.push('captions: cue at ' + m[1] + ' ends before it starts');
    if (s < lastStart) errors.push('captions: cue at ' + m[1] + ' is out of order');
    const body = lines.slice(ti + 1);
    if (!body.length || !body.join('').trim()) errors.push('captions: cue at ' + m[1] + ' has no text');
    if (body.length > LIMITS.maxCueLines) warnings.push('captions: cue at ' + m[1] + ' has ' + body.length + ' lines (max ' + LIMITS.maxCueLines + ')');
    body.forEach(function (l) { if (l.replace(/<[^>]+>/g, '').length > LIMITS.maxCueChars) warnings.push('captions: line over ' + LIMITS.maxCueChars + ' characters at ' + m[1]); });
    lastStart = s; lastEnd = Math.max(lastEnd, e); cues++;
  });
  if (!cues) errors.push('captions: no cues');
  if (durationS && lastEnd > durationS + 0.5) errors.push('captions: last cue ends at ' + lastEnd.toFixed(1) + 's, after the video (' + durationS.toFixed(1) + 's)');
  return { errors: errors, warnings: warnings, info: { cues: cues, lastEnd: lastEnd } };
}

// ---------- brand review sign-off ----------

function checkReview(text) {
  const errors = [];
  const open = (text.match(/^- \[ \] .+$/gm) || []);
  const done = (text.match(/^- \[[xX]\] .+$/gm) || []);
  if (!open.length && !done.length) errors.push('review: checklist missing');
  open.forEach(function (l) { errors.push('review: not confirmed: ' + l.slice(6, 110)); });
  ['Revisado por', 'Data da revisão'].forEach(function (k) {
    const m = text.match(new RegExp('^' + k + ':[ \\t]*(.*)$', 'm'));
    if (!m || !m[1].trim()) errors.push('review: "' + k + '" not filled in');
  });
  return { errors: errors, warnings: [] };
}

// ---------- page ----------

function card(html, id) {
  const m = html.match(new RegExp('<article class="film" data-video="' + id + '">[\\s\\S]*?<\\/article>'));
  return m ? m[0] : null;
}

function isActive(html, id) {
  const c = card(html, id);
  return !!c && /<video\b/.test(c.replace(/<template[\s\S]*?<\/template>/g, ''));
}

function checkPage(html, id) {
  const p = PROJECTS[id], errors = [];
  const c = card(html, id);
  if (!c) return { errors: ['page: card data-video="' + id + '" not found'], warnings: [] };
  const disc = c.match(new RegExp('<p class="disclaimer" id="' + p.disclaimerId + '">([^<]*)<\\/p>'));
  if (!disc) errors.push('page: disclaimer #' + p.disclaimerId + ' missing');
  else if (disc[1] !== p.disclaimer) errors.push('page: disclaimer wording changed');
  if (!c.includes(UNOFFICIAL)) errors.push('page: unofficial-concept label missing');
  const csp = (html.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  if (!/(^|; )media-src 'self'(;|$)/.test(csp)) errors.push('page: CSP lacks media-src \'self\'');
  return { errors: errors, warnings: [] };
}

// ---------- project ----------

function validateProject(id, root) {
  root = root || ROOT;
  if (!PROJECTS[id]) throw new Error('unknown project "' + id + '"; use ' + Object.keys(PROJECTS).join(' or '));
  const f = files(id), out = { id: id, errors: [], warnings: [], missing: [], meta: null };
  const abs = function (rel) { return path.join(root, rel); };
  ['video', 'poster', 'captions'].forEach(function (k) { if (!fs.existsSync(abs(f[k]))) out.missing.push(f[k]); });
  out.missing.forEach(function (m) { out.errors.push('missing: ' + m); });
  const add = function (r) { out.errors.push.apply(out.errors, r.errors); out.warnings.push.apply(out.warnings, r.warnings); return r; };
  let video = null;
  if (fs.existsSync(abs(f.video))) {
    const r = add(checkMp4(fs.readFileSync(abs(f.video)), fs.statSync(abs(f.video)).size));
    video = r.info;
  }
  if (fs.existsSync(abs(f.poster))) add(checkPoster(fs.readFileSync(abs(f.poster)), fs.statSync(abs(f.poster)).size, video));
  if (fs.existsSync(abs(f.captions))) add(checkVtt(fs.readFileSync(abs(f.captions)), video && video.durationS));
  add(fs.existsSync(abs(f.review)) ? checkReview(fs.readFileSync(abs(f.review), 'utf8')) : { errors: ['missing: ' + f.review], warnings: [] });
  add(checkPage(fs.readFileSync(abs(PAGE), 'utf8'), id));
  if (video && video.width) out.meta = { width: video.width, height: video.height, orientation: video.orientation, durationS: video.durationS, size: video.size };
  return out;
}

// ---------- activation ----------

function formatMeta(meta) {
  const s = Math.round(meta.durationS);
  const dur = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const size = (meta.size / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB';
  return 'Vídeo de ' + dur + ' · ' + size + ' · legendas em português';
}

function activateHtml(html, id, meta) {
  const c = card(html, id);
  if (!c) throw new Error('card data-video="' + id + '" not found');
  const tpl = c.match(new RegExp('\\n?[ \\t]*<template id="video-' + id + '">\\n?([\\s\\S]*?)\\n?[ \\t]*<\\/template>'));
  if (!tpl) throw new Error(id + ' is already active (no template)');
  const placeholder = c.match(/[ \t]*<div class="frame">[\s\S]*?<\/div>/);
  if (!placeholder) throw new Error('title-card placeholder for ' + id + ' not found');
  let player = tpl[1].replace(/^  /gm, '')
    .replace(/frame-video--(portrait|landscape)/, 'frame-video--' + meta.orientation)
    .replace(/ width="\d+" height="\d+"/, ' width="' + meta.width + '" height="' + meta.height + '"');
  player = player.replace(/(\n?[ \t]*)<\/div>\s*$/, '$1  <p class="video-meta">' + formatMeta(meta) + '</p>$1</div>');
  const updated = c.replace(tpl[0], '').replace(placeholder[0], player);
  let out = html.replace(c, updated);
  // the "videos will be shown after approval" note goes once no card is waiting for its video
  if (Object.keys(PROJECTS).every(function (p) { return isActive(out, p); })) out = out.replace(/\n[ \t]*<p class="note">Os vídeos serão exibidos aqui somente após a aprovação final da publicação\.<\/p>/, '');
  return out;
}

// ---------- CLI ----------

function mb(n) { return (n / (1024 * 1024)).toFixed(1) + ' MB'; }
function kb(n) { return Math.round(n / 1024) + ' KB'; }

function report(r, html) {
  const state = isActive(html, r.id) ? 'ACTIVE (video shown)' : 'placeholder (title card shown)';
  console.log('\n' + PROJECTS[r.id].title + ' [' + r.id + ']: ' + state);
  if (r.meta) console.log('  video: ' + r.meta.width + 'x' + r.meta.height + ' ' + r.meta.orientation + ', ' + r.meta.durationS.toFixed(1) + 's, ' + mb(r.meta.size));
  r.errors.forEach(function (e) { console.log('  ✗ ' + e); });
  r.warnings.forEach(function (w) { console.log('  ! ' + w); });
  if (!r.errors.length) console.log('  ✓ ready' + (isActive(html, r.id) ? '' : ': run "node tools/brasil-media/media.js activate ' + r.id + '"'));
}

function main(argv) {
  const cmd = argv[0];
  const html = fs.readFileSync(path.join(ROOT, PAGE), 'utf8');
  if (cmd === 'check') {
    let bad = false;
    Object.keys(PROJECTS).forEach(function (id) {
      const r = validateProject(id);
      report(r, html);
      if (isActive(html, id) && r.errors.length) bad = true;
    });
    if (bad) { console.log('\nAn active card has invalid assets.'); process.exitCode = 1; }
    return;
  }
  if (cmd === 'activate' && PROJECTS[argv[1]]) {
    const id = argv[1];
    if (isActive(html, id)) { console.log(PROJECTS[id].title + ' is already active; nothing to do.'); return; }
    const r = validateProject(id);
    report(r, html);
    if (r.errors.length) { console.log('\nNot activated: fix the errors above. The title card stays in place.'); process.exitCode = 1; return; }
    fs.writeFileSync(path.join(ROOT, PAGE), activateHtml(html, id, r.meta));
    console.log('\nActivated ' + id + ' in ' + PAGE + '. Next: node --test tests/*.test.js, then review on phone and desktop.');
    return;
  }
  console.log('usage: node tools/brasil-media/media.js check | activate <' + Object.keys(PROJECTS).join('|') + '>');
  process.exitCode = 2;
}

module.exports = { PROJECTS, LIMITS, YES_DISCLAIMER, files, parseMp4, checkMp4, parseJpeg, checkPoster, checkVtt, checkReview, checkPage, card, isActive, validateProject, activateHtml, formatMeta };

if (require.main === module) main(process.argv.slice(2));
