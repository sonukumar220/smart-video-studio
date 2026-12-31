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
ok(speakMax > idleMax && idleMax > 0.008, 'speaker moves more, listener alive not frozen');
// Pauses settle: no accent/gesture/nod when mouth closed or not talking.
let settled;
for (let t = 0; t < 3; t += 1 / 25) settled = G.speechMotion(t, [.8, .5, 0], false, 11);
ok(settled.accent < .01 && settled.gesture < .01 && Math.abs(settled.nod) < .04 && Math.abs(settled.dx) < 2, 'pause: speech gestures settle, listener idle stays alive');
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
ok(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').includes('gaon-studio.js?v=gesture1'), 'cache bust');

// Gesture variety beyond the two leads: every seed gets a varied, one-sided
// (outward-only) arm gesture + head tilt while speaking; listener settles.
for (const seed of [10, 12, 14, 18, 25, 40, 55]) {
  let armMax = 0, tiltMax = 0; const seen = new Set();
  for (let t = 0; t < 8; t += 1 / 25) {
    const m = G.speechMotion(t, [.7, .5, 0], true, seed);
    ok(m.arm >= 0 && m.arm <= .11, 'arm one-sided and bounded seed ' + seed);
    armMax = Math.max(armMax, m.arm); tiltMax = Math.max(tiltMax, Math.abs(m.tilt));
    seen.add(m.arm.toFixed(3));
  }
  ok(armMax > .07 && seen.size > 25, 'varied arm gesture seed ' + seed);
  ok(tiltMax > .008, 'head tilt while speaking seed ' + seed);
  let idle; for (let t = 0; t < 3; t += 1 / 25) idle = G.speechMotion(t, [0, .5, 0], false, seed + 200);
  ok(idle.arm < .025 && Math.abs(idle.tilt) < .02, 'listener alive small arm/tilt seed ' + seed);
}
// Different characters gesture differently (tempo/emphasis mix by seed).
const seq = seed => Array.from({length: 50}, (_, i) => G.speechMotion(i / 25, [.7, .5, 0], true, seed + 300).arm.toFixed(3)).join(',');
ok(seq(3) !== seq(5) && seq(5) !== seq(9), 'gesture pattern differs per character');
// No jerk in arm either: speech onset eases the hand up.
let p = G.speechMotion(0, [0, .5, 0], false, 77), armStep = 0;
for (let t = 1 / 25; t < 2; t += 1 / 25) { const m = G.speechMotion(t, [1, .5, 0], true, 77); armStep = Math.max(armStep, Math.abs(m.arm - p.arm)); p = m; }
ok(armStep < .02, 'arm eases in, no one-frame snap');
// Browser copy carries the same arm/tilt gesture code as render-kit copy.
ok(studio.includes('bm.arm') && studio.includes('bm.tilt'), 'website preview/export uses arm+tilt gesture');
console.log(`✅ body-speech.test.js: ${n} जाँच पास`);
