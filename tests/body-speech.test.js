// node tests/body-speech.test.js — speech-driven body movement for painted characters
const assert = require('assert'), fs = require('fs'), path = require('path');
const G = require('../gaon-art.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Speaking moves clearly more than listening/idle.
let speakMax = 0, idleMax = 0;
for (let t = 0; t < 4; t += 1 / 25) {
  const s = G.speechMotion(t, [0.75, 0.5, 0], true, 7);
  const i = G.speechMotion(t, [0, 0.5, 0], false, 7);
  speakMax = Math.max(speakMax, Math.abs(s.sway), Math.abs(s.dx) / 400, Math.abs(s.nod));
  idleMax = Math.max(idleMax, Math.abs(i.sway), Math.abs(i.dx) / 400, Math.abs(i.nod));
}
ok(speakMax > idleMax * 3, 'speaking body movement >> listener idle');
// Pauses settle: no accent/gesture/nod when mouth closed or not talking.
for (const m of [G.speechMotion(1.3, [0, .5, 0], true, 7), G.speechMotion(1.3, [.8, .5, 0], false, 7)])
  ok(m.accent === 0 && m.gesture === 0 && m.nod === 0 && m.dx === 0, 'pause settles gestures');
// Louder speech => stronger accent; movement stays gentle (no jitter/exaggeration).
ok(G.speechMotion(1, [.9, .5, 0], true, 7).accent > G.speechMotion(1, [.2, .5, 0], true, 7).accent, 'accent follows amplitude');
for (let t = 0; t < 6; t += 1 / 25) {
  const s = G.speechMotion(t, [1, .5, 0], true, 3);
  ok(Math.abs(s.sway) < .025 && Math.abs(s.bob) < 12 && Math.abs(s.dx) < 9 && Math.abs(s.nod) < .06, 'gentle bounds');
}
// Deterministic: same t => same motion (preview/export/MP4 match).
assert.deepStrictEqual(G.speechMotion(2.4, [.6, .5, 0], true, 9), G.speechMotion(2.4, [.6, .5, 0], true, 9)); n++;
// Website copy carries the same motion (gaon-studio) and cache-bust bumped.
const studio = fs.readFileSync(path.join(__dirname, '..', 'gaon-studio.js'), 'utf8');
ok(studio.includes('function speechMotion') && studio.includes('bm.sway'), 'website preview/export uses speechMotion');
ok(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').includes('gaon-studio.js?v=body1'), 'cache bust');
console.log(`✅ body-speech.test.js: ${n} जाँच पास`);
