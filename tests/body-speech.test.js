// node tests/body-speech.test.js — speech-driven body movement for painted characters
const assert = require('assert'), fs = require('fs'), path = require('path');
const G = require('../gaon-art.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Speaking moves clearly more than listening/idle.
let speakMax = 0, idleMax = 0;
for (let t = 0; t < 4; t += 1 / 25) {
  const s = G.speechMotion(t, [0.75, 0.5, 0], true, 7);
  const i = G.speechMotion(t, [0, 0.5, 0], false, 8);
  speakMax = Math.max(speakMax, Math.abs(s.sway), Math.abs(s.dx) / 400, Math.abs(s.nod));
  idleMax = Math.max(idleMax, Math.abs(i.sway), Math.abs(i.dx) / 400, Math.abs(i.nod));
}
ok(speakMax > idleMax * 3, 'speaking body movement >> listener idle');
// Pauses settle: no accent/gesture/nod when mouth closed or not talking.
let settled;
for (let t = 0; t < 3; t += 1 / 25) settled = G.speechMotion(t, [.8, .5, 0], false, 11);
ok(settled.accent < .01 && settled.gesture < .01 && Math.abs(settled.nod) < .001 && Math.abs(settled.dx) < .1, 'pause settles gestures smoothly');
// Louder speech => stronger accent; movement stays gentle (no jitter/exaggeration).
ok(G.speechMotion(1, [.9, .5, 0], true, 21).accent > G.speechMotion(1, [.2, .5, 0], true, 22).accent, 'accent follows amplitude');
for (let t = 0; t < 6; t += 1 / 25) {
  const s = G.speechMotion(t, [1, .5, 0], true, 3);
  ok(Math.abs(s.sway) < .025 && Math.abs(s.bob) < 12 && Math.abs(s.dx) < 9 && Math.abs(s.nod) < .06, 'gentle bounds');
}
// No jerk: amplitude step 0->1 must ease, not snap in one frame.
let prev = G.speechMotion(0, [0, .5, 0], false, 31), maxStep = 0;
for (let t = 1 / 25; t < 2; t += 1 / 25) { const s = G.speechMotion(t, [1, .5, 0], true, 31); maxStep = Math.max(maxStep, Math.abs(s.bob - prev.bob), Math.abs(s.dx - prev.dx)); prev = s; }
ok(maxStep < 1.2, 'body eases in, no one-frame jerk');
// Deterministic: same t => same motion (preview/export/MP4 match).
assert.deepStrictEqual(G.speechMotion(2.4, [.6, .5, 0], true, 9), G.speechMotion(2.4, [.6, .5, 0], true, 9)); n++;
// Website copy carries the same motion (gaon-studio) and cache-bust bumped.
const studio = fs.readFileSync(path.join(__dirname, '..', 'gaon-studio.js'), 'utf8');
ok(studio.includes('function speechMotion') && studio.includes('bm.sway'), 'website preview/export uses speechMotion');
ok(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').includes('gaon-studio.js?v=smooth1'), 'cache bust');
console.log(`✅ body-speech.test.js: ${n} जाँच पास`);
