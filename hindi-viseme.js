// Smart Video Studio – Devanagari syllable → mouth-shape (viseme) rules for Hindi lip-sync.
// Shapes use the Rhubarb alphabet already used by puppet.js/render.js:
//   A closed lips (प ब भ म, फ as aspirated p) · B slightly open, teeth (s, t, r…) · C open (इ ई ए ऐ)
//   D wide open (आ) · E rounded (ओ औ ऑ) · F puckered (उ ऊ) · G lower lip under teeth (फ़ व) · H relaxed schwa (अ) · X rest
// aksharas(word) splits a word into orthographic syllables; visemes(word) applies Hindi rules
// (inherent अ, word-final schwa deletion, halant clusters, anusvara before labials, nukta).
// timeRows(words, text) turns timed words (e.g. Edge-TTS WordBoundary) into wordSync rows with shapes.
// Works in the browser (window.SVSHindiViseme) and in Node (require('./hindi-viseme.js')).
(function (root) {
  'use strict';
  const CONS = '[\\u0915-\\u0939\\u0958-\\u095F\\u0978-\\u097F]';
  const NUKTA = '\\u093C', HALANT = '\\u094D';
  const MATRA = '[\\u093E-\\u094C\\u0962\\u0963\\u0945\\u0949]';
  const MOD = '[\\u0900-\\u0903]'; // chandrabindu, anusvara, visarga
  const VOWEL = '[\\u0904-\\u0914\\u0960\\u0961\\u0972-\\u0977]';
  // consonant cluster (C(़)् )* C(़) + optional matra or final halant + modifiers | independent vowel + modifiers
  const AKSHARA = new RegExp('(?:' + CONS + NUKTA + '?' + HALANT + '\\u200D?)*' + CONS + NUKTA + '?(?:' + MATRA + '|' + HALANT + '(?!' + CONS + '))?' + MOD + '*|' + VOWEL + MOD + '*', 'gu');
  const PRECOMPOSED = { '\u0958': '\u0915\u093C', '\u0959': '\u0916\u093C', '\u095A': '\u0917\u093C', '\u095B': '\u091C\u093C', '\u095C': '\u0921\u093C', '\u095D': '\u0922\u093C', '\u095E': '\u092B\u093C', '\u095F': '\u092F\u093C' };
  const decompose = s => String(s || '').normalize('NFC').replace(/[\u0958-\u095F]/g, c => PRECOMPOSED[c]);

  function aksharas(word) { return decompose(word).match(AKSHARA) || []; }

  const LABIAL = /^[पबभमफ]$/u;              // both lips meet (Hindi फ is aspirated p; फ़ is f)
  function consShape(c, nukta) {
    if (c === 'फ' && nukta) return 'G';
    if (c === 'व') return 'G';                 // व: labiodental approximant in Hindi
    if (LABIAL.test(c)) return 'A';
    return null;                               // tongue consonants: shaped by the following vowel
  }
  function vowelShape(v) {
    if (/[आा]/u.test(v)) return ['D', 1.35];
    if (/[ईीएेऐै]/u.test(v)) return ['C', 1.3];
    if (/[इि]/u.test(v)) return ['C', .86];
    if (/[ऊू]/u.test(v)) return ['F', 1.35];
    if (/[उु]/u.test(v)) return ['F', .86];
    if (/[ओोऔौऑॉ]/u.test(v)) return ['E', 1.35];
    if (/[ऋृॠॄ]/u.test(v)) return ['B', .86];
    if (/[ॅऍ]/u.test(v)) return ['C', 1.1];
    return ['H', .86];                         // inherent अ
  }

  // One word → [{shape, w, s (source akshara)}]. Weights are relative durations.
  function visemes(word) {
    const units = aksharas(word), out = [];
    const push = (shape, w, s) => { const last = out[out.length - 1]; if (last && last.shape === shape && shape === 'A') { last.w += w * .5; return; } out.push({ shape, w, s }); };
    units.forEach((u, i) => {
      const final = i === units.length - 1;
      const isVowel = new RegExp('^' + VOWEL).test(u);
      const nasal = /[\u0901\u0902]/u.test(u), next = units[i + 1] || '';
      if (isVowel) { const [v, w] = vowelShape(u[0]); push(v, w, u); }
      else {
        const cons = [...u.matchAll(new RegExp('(' + CONS + ')(' + NUKTA + ')?', 'gu'))];
        cons.forEach(([, c, nk]) => { const s = consShape(c, !!nk); if (s) push(s, s === 'A' ? .42 : .5, u); });
        const matra = u.match(new RegExp(MATRA, 'u'));
        const halantEnd = u.endsWith(HALANT);
        // Schwa deletion: a bare consonant at the end of a word (कर, हम, अब) carries no vowel,
        // except a one-akshara word (न, व) which keeps it.
        const schwaDropped = !matra && (halantEnd || (final && units.length > 1));
        if (matra) { const [v, w] = vowelShape(matra[0]); push(v, w, u); }
        else if (!schwaDropped) { const [v, w] = vowelShape(''); push(v, w, u); }
        else if (!consShape(cons[cons.length - 1][1], !!cons[cons.length - 1][2])) push('B', .36, u); // final tongue consonant: teeth just apart
      }
      // Anusvara before a labial (कंबल, अंपायर) is pronounced म: the lips close early.
      if (nasal && /\u0902/u.test(u) && /^[पबभम]/u.test(next)) push('A', .36, u);
      if (/\u0903/u.test(u)) push('B', .3, u); // visarga: breathy release
    });
    return out;
  }
  // Shapes string for a wordSync row (render.js reads at most 24 letters).
  function shapes(word) { return visemes(word).map(v => v.shape).join('').slice(0, 24); }

  // Timed words (seconds, local to the clip) → wordSync rows that render.wordTrack accepts.
  // text: the line text; words whose letters do not appear are skipped. dur: clip length.
  function timeRows(words, dur) {
    const rows = [];
    let end = 0;
    for (const w of words || []) {
      const text = String(w.w || '').trim();
      if (!text || !/[\u0900-\u097F]/u.test(text)) continue;
      let t = Math.max(+w.t || 0, end), d = +w.d || 0;
      if (Number.isFinite(dur)) d = Math.min(d, dur - t);
      if (!(d >= .025)) continue;
      const sh = shapes(text);
      rows.push({ t: +t.toFixed(4), d: +d.toFixed(4), w: text, ...(sh ? { shapes: sh } : {}) });
      end = t + d;
    }
    return rows;
  }
  // Mouth cue list [[t, shape], …] directly from timed rows (used when no audio analysis exists).
  // Gaps longer than 90 ms close to rest X so pauses visibly close the mouth.
  function cues(rows) {
    const out = [], add = (t, s) => { if (!out.length || out[out.length - 1][1] !== s) out.push([+t.toFixed(3), s]); };
    rows.forEach((r, i) => {
      const prev = rows[i - 1];
      if (!prev) add(Math.max(0, r.t - .03), 'X');
      else if (r.t - (prev.t + prev.d) > .09) { add(prev.t + prev.d, 'X'); } // the mouth closes as soon as a word ends, not just before the next one
      const vs = visemes(r.w), sum = vs.reduce((a, v) => a + v.w, 0) || 1;
      let t = r.t;
      vs.forEach(v => { add(t, v.shape); t += r.d * v.w / sum; });
    });
    if (rows.length) add(rows[rows.length - 1].t + rows[rows.length - 1].d, 'X');
    return out;
  }
  const API = { aksharas, visemes, shapes, timeRows, cues, vowelShape, consShape };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SVSHindiViseme = API;
})(this);
