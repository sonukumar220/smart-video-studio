// Devanagari akshara segmentation and Hindi viseme rules used by render.js phrasing().
const assert = require('node:assert/strict');
const H = require('../hindi-viseme.js'), R = require('../render.js');

assert.deepEqual(H.aksharas('नमस्ते'), ['न', 'म', 'स्ते']);
assert.deepEqual(H.aksharas('क्या'), ['क्या']);
assert.deepEqual(H.aksharas('ईमानदार'), ['ई', 'मा', 'न', 'दा', 'र']);
assert.deepEqual(H.aksharas('फ़ायदा'), ['फ़ा', 'य', 'दा']);
assert.deepEqual(H.aksharas('दुःख'), ['दुः', 'ख']);

// Vowels: आ wide, ई/ए spread, ऊ puckered, ओ rounded.
assert.equal(H.shapes('आ'), 'D');
assert.equal(H.shapes('ई'), 'C');
assert.equal(H.shapes('ऊ'), 'F');
assert.equal(H.shapes('ओ'), 'E');
assert.equal(H.shapes('लाया'), 'DD');
assert.equal(H.shapes('दोनों'), 'EE');
// Labials close both lips before the vowel; Hindi फ is aspirated p.
assert.equal(H.shapes('पानी'), 'ADC');
assert.equal(H.shapes('फल'), 'AHB');
assert.equal(H.shapes('मैं'), 'AC', 'nasalised vowel does not reseal the lips');
// फ़ and व are lip-teeth.
assert.equal(H.shapes('फ़ायदा')[0], 'G');
assert.equal(H.shapes('वह')[0], 'G');
// Word-final schwa is dropped: हम / अब seal, कर ends on a tongue consonant.
assert.equal(H.shapes('हम'), 'HA');
assert.equal(H.shapes('अब'), 'HA');
assert.equal(H.shapes('कर'), 'HB');
assert.equal(H.shapes('न'), 'H', 'a one-letter word keeps its vowel');
// Anusvara before a labial is pronounced म.
assert.equal(H.shapes('कंबल'), 'HAHB');
// Clusters: स्ते gives one syllable.
assert.equal(H.shapes('नमस्ते'), 'HAHC');

// Timed words (Edge-TTS WordBoundary) → rows accepted by render.wordTrack.
const words = [{ t: .1, d: .7875, w: 'नमस्ते,' }, { t: 1.15, d: .25, w: 'मैं' }, { t: 1.4125, d: .3625, w: 'दूध' }];
const rows = H.timeRows(words, 1.7);
assert.equal(rows.length, 3);
assert.equal(rows[0].shapes, 'HAHC');
assert.ok(rows[2].t + rows[2].d <= 1.7 + 1e-9, 'clamped to the clip');
const line = { audioId: 'a1', text: 'नमस्ते, मैं दूध', dur: 1.7, wordSync: { id: 'a1', text: 'नमस्ते, मैं दूध', rows } };
assert.ok(R.wordTrack(line), 'wordTrack accepts generated rows');
// Pauses close the mouth: a gap > 90 ms produces X.
const cues = H.cues(rows);
assert.equal(cues[0][1], 'X');
assert.ok(cues.some(([t, v]) => v === 'X' && t > .85 && t < 1.15), 'gap between words closes to rest');
assert.equal(cues.at(-1)[1], 'X');
assert.ok(cues.some(([, v]) => v === 'A'), 'म closes the lips');

// render.js uses the same rules for untimed audio: फ़ायदा gets a G hint, not H.
const lip = [[0, 'X'], [.1, 'C'], [.9, 'X']];
const plain = { audioId: 'b', text: 'फ़ायदा होगा', dur: 1, lip };
const hints = R.alignedHints(plain, null);
assert.ok(hints.some(h => h.shape === 'G'), 'फ़ maps to lip-teeth');
assert.ok(!hints.some(h => h.shape === 'X'));
console.log('Hindi viseme tests passed');
