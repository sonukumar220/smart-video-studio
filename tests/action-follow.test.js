// node tests/action-follow.test.js — painted walk/pickup/give for every
// gaonInk id, follow props (hand-held jhola/bora/matka), Hindi TTS guarantee.
const assert = require('assert'), fs = require('fs'), path = require('path');
const G = require('../gaon-art.js'), R = require('../render.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (a, b, m) => ok(Math.abs(a - b) < 1e-6, `${m} (${a} != ${b})`);

// ---- actionMotion curves: smooth, bounded, zero at both ends ----
for (const [action, dur] of [['walk', 3], ['pickup', 1.6], ['give', 1.8], ['give', 3]]) {
  let prev = G.actionMotion(0, action, dur, 7), maxStep = 0, peak = 0;
  ok(prev.amt === 0 && prev.bob === 0 && prev.arm === 0, action + ' starts at rest');
  for (let t = 1 / 60; t <= dur + 0.5; t += 1 / 60) {
    const m = G.actionMotion(t, action, dur, 7);
    maxStep = Math.max(maxStep, Math.abs(m.bob - prev.bob), Math.abs(m.dx - prev.dx),
      Math.abs(m.bend - prev.bend) * 100, Math.abs(m.lean - prev.lean) * 100, Math.abs(m.arm - prev.arm) * 100);
    peak = Math.max(peak, m.amt); prev = m;
  }
  ok(peak > 0.9, action + ' reaches full amount');
  ok(maxStep < 2.2, action + ' no jerk/snap, max frame step ' + maxStep.toFixed(2));
  ok(prev.amt < 0.01 && Math.abs(prev.bob) < 0.5 && prev.arm < 0.01, action + ' settles back to rest');
}
// Walk: bob/sway/lean/step rhythm while keys move x.
let bobMin = 0, swayMax = 0, armMax = 0;
for (let t = 0; t < 3; t += 1 / 60) { const m = G.actionMotion(t, 'walk', 3, 9); bobMin = Math.min(bobMin, m.bob); swayMax = Math.max(swayMax, Math.abs(m.sway)); armMax = Math.max(armMax, m.arm); ok(m.lean >= 0 && m.arm >= 0, 'walk lean/arm one-sided'); }
ok(bobMin < -3 && bobMin > -7 && swayMax > 0.01 && swayMax < 0.025 && armMax > 0.05 && armMax < 0.12, 'walk upright small bob/sway/arm, Drive-like');
// Pickup: bends down and returns in ~1.6s even without a known cue length.
ok(G.actionMotion(0.8, 'pickup').bend > 0.1 && G.actionMotion(0.8, 'pickup').bend < 0.2, 'pickup slight bend only, not falling');
ok(G.actionMotion(1.6, 'pickup').bend < 0.01 && G.actionMotion(2.5, 'pickup').amt === 0, 'pickup back up by 1.6s');
ok(G.actionMotion(0.8, 'pickup').arm > 0.15, 'pickup arm reaches');
// Give: leans/extends toward facing side, arm out, then returns.
const give = G.actionMotion(0.9, 'give', 1.8, 7);
ok(give.lean > 0.05 && give.lean < 0.12 && give.dx > 6 && give.arm > 0.18, 'give gentle lean+extend+arm');
ok(G.actionMotion(3, 'give', 3, 7).amt < 0.01, 'long give cue holds then eases back at cue end');
ok(G.actionMotion(1.5, 'give', 3, 7).amt > 0.9, 'long give cue holds the extend');
assert.deepStrictEqual(G.actionMotion(1, 'idle', 2, 7), { bob: 0, sway: 0, lean: 0, dx: 0, squash: 1, arm: 0, bend: 0, extend: 0, amt: 0, shadow: 1 }); n++;

// ---- install(): walk/pickup/give accepted for ALL painted ids, mouth on face ----
function mockCtx() {
  const calls = { drawImage: 0, ellipse: 0, rotate: [] };
  const c = { calls, globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1,
    save() {}, restore() {}, translate() {}, scale() {}, rotate(a) { calls.rotate.push(a); },
    beginPath() {}, ellipse() { calls.ellipse++; }, fill() {}, clip() {}, rect() {},
    moveTo() {}, lineTo() {}, closePath() {}, quadraticCurveTo() {}, stroke() {}, fillRect() {},
    drawImage() { calls.drawImage++; } };
  return c;
}
const pup = { draw: () => 'procedural-fallback', KIT: { MOUTH: { X: [0, 0.5, 0] } }, blinkAt: () => 1 };
G.install(pup, Array.from({ length: 15 }, () => ({})));
for (let id = 0; id < G.poses.length; id++) {
  for (const action of ['walk', 'pickup', 'give']) {
    const c = mockCtx();
    const r = pup.draw(c, { gaonInk: id }, { action, actDur: 2, x: 400, y: 680, h: 560, lt: 0.8, seed: id + 7, talking: true, mouth: [0.8, 0.5, 0] });
    ok(r !== 'procedural-fallback' && c.calls.drawImage > 0, `painted ${action} id ${id}`);
    ok(c.calls.ellipse > 1, `lip-sync mouth drawn while ${action} id ${id}`); // shadow + mouth
  }
}
// Unknown action still falls back to the procedural puppet.
ok(pup.draw(mockCtx(), { gaonInk: 5 }, { action: 'dance', x: 0, y: 0, h: 100, lt: 0 }) === 'procedural-fallback', 'unknown action falls back');
// Browser copy carries the same actions (preview == MP4).
const studio = fs.readFileSync(path.join(__dirname, '..', 'gaon-studio.js'), 'utf8');
ok(studio.includes('function actionMotion') && studio.includes("'walk','pickup','give'"), 'website preview/export uses actionMotion');

// ---- follow prop: stays in hand while character keys move ----
const W = 1280, H = 720;
const char = { id: 'hero', kind: 'char', start: 0, dur: 6, keys: [{ t: 0, x: 0.2, y: 0.95, s: 0.78 }, { t: 4, x: 0.6, y: 0.95, s: 0.78 }] };
const scene = { dur: 6, layers: [char] };
const jhola = { id: 'bag', kind: 'prop', prop: 'jhola', start: 1, dur: 3, follow: { layer: 'hero', dx: 0.065, dy: -0.23 }, keys: [{ t: 0, x: 0.1, y: 0.95, s: 0.16 }] };
let st = R.propState(scene, jhola, 1, W, H);           // char x=0.3 at t=1
near(st.x, (0.3 + 0.065) * W, 'follow x = char key x + dx*W');
near(st.y, (0.95 - 0.23) * H, 'follow y = char key y + dy*H');
near(st.h, 0.16 * H, 'prop size from its own key s');
st = R.propState(scene, jhola, 3, W, H);               // char walked to x=0.5
near(st.x, (0.5 + 0.065) * W, 'prop moves with walking character');
near(st.y, (0.95 - 0.23) * H, 'prop hand height constant while walking');
// Char layer start offset respected; dx/dy default 0; bad follow -> own keys.
const late = { ...char, id: 'late', start: 2, keys: [{ t: 0, x: 0.4, y: 0.9, s: 0.7 }, { t: 2, x: 0.8, y: 0.9, s: 0.7 }] };
near(R.followPos({ layers: [late] }, { follow: { layer: 'late' } }, 3, W, H).x, 0.6 * W, 'follow uses target-local key time');
ok(R.followPos(scene, { follow: { layer: 'missing', dx: 0.1, dy: 0 } }, 1, W, H) === null, 'missing target -> null');
ok(R.followPos(scene, {}, 1, W, H) === null, 'no follow -> null');
const plain = { ...jhola, follow: undefined };
st = R.propState(scene, plain, 1, W, H);
near(st.x, 0.1 * W, 'no-follow prop keeps existing key position');
near(st.y, 0.95 * H, 'no-follow prop keeps existing key y');
// Ground -> hand -> other hand: windows alone switch the segment.
const ground = { ...jhola, id: 'g', start: 0, dur: 1, follow: undefined, keys: [{ t: 0, x: 0.365, y: 0.95, s: 0.16 }] };
ok(R.isActive(ground, 0.5) && !R.isActive(jhola, 0.5) && R.isActive(jhola, 2) && !R.isActive(ground, 2), 'start/dur windows switch ground/hand segments');

// ---- Hindi TTS guarantee (render-kit) ----
(async () => {
  const { hindiVoice } = await import('../render-kit/lib.mjs');
  const hi = 'किशनलाल ने झोला उठाया।';
  assert.deepStrictEqual(hindiVoice(hi, { name: 'Kore', pitch: '+5Hz', rate: '-5%' }),
    { name: 'hi-IN-SwaraNeural', pitch: '+5Hz', rate: '-5%' }); n++;
  assert.deepStrictEqual(hindiVoice(hi, { name: 'Sulafat', volume: '+10%' }),
    { name: 'hi-IN-SwaraNeural', volume: '+10%' }); n++;
  assert.deepStrictEqual(hindiVoice(hi, { engine: 'gemini', name: 'Puck', style: 'cheerful', pitch: '-8Hz' }),
    { name: 'hi-IN-MadhurNeural', pitch: '-8Hz' }); n++;
  assert.deepStrictEqual(hindiVoice(hi, { engine: 'gemini', name: 'Charon' }), { name: 'hi-IN-MadhurNeural' }); n++;
  // Already-Hindi and non-Devanagari voices pass through untouched.
  const swara = { name: 'hi-IN-SwaraNeural', pitch: '+3Hz' };
  ok(hindiVoice(hi, swara) === swara, 'hi-IN voice unchanged for Hindi');
  const kore = { name: 'Kore' };
  ok(hindiVoice('Hello, how are you?', kore) === kore, 'Gemini voice allowed for non-Hindi text');
  ok(hindiVoice('', kore) === kore && hindiVoice(hi, null).name === undefined, 'empty text / no voice safe');
  {let bobR=0,nodR=0,armR=0;for(let t=0;t<12;t+=1/30){const m=G.speechMotion(t,[0,0,0],false,11);bobR=Math.max(bobR,Math.abs(m.bob));nodR=Math.max(nodR,Math.abs(m.nod));armR=Math.max(armR,m.arm);}ok(bobR>1.5&&nodR>0.015&&armR>0.008,'listener alive: breathing+nod+hand shift, not frozen');}
console.log(`✅ action-follow.test.js: ${n} जाँच पास`);
})().catch(e => { console.error(e); process.exit(1); });
