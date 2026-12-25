// node tests/camera.test.js — Step 16: camera shots + scene transitions
const assert = require('assert'), path = require('path');
const R = require('../render.js'); require('../bg.js'); require('../bgdesi.js');
const { createCanvas } = require(path.join(__dirname, '../render-kit/node_modules/@napi-rs/canvas'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const ch = (id, x) => ({ id, kind: 'char', castId: id, start: 0, dur: 6, keys: [{ t: 0, x, y: 0.95, s: 0.6 }] });
const sc = (o) => ({ dur: 6, layers: [{ kind: 'bg', proc: 'desi_street', start: 0, dur: 6, keys: [] }, ch('a', 0.25), ch('b', 0.75)], lines: [{ castId: 'a', start: 0.5, dur: 1.5 }, { castId: 'b', start: 3, dur: 1.5 }], ...o });
const W = 1920, H = 1080;
// script camera words → shot
ok(R.camFromScript('close-up').mode === 'speaker' && R.camFromScript('मीडियम शॉट').mode === 'medium' && R.camFromScript('wide').mode === 'none', 'script camera → shot');
ok(R.camFromScript('भूकंप').mode === 'shake' && R.camFromScript('dialogue').mode === 'dialogue' && R.camFromScript('zoom out').mode === 'out', 'more shots');
// dialogue mode: hard cut to speaker
const d = sc({ cam: { mode: 'dialogue', zoom: 1.5 } });
const c1 = R.camAt(d, 1, W, H), c2 = R.camAt(d, 3.5, W, H), c0 = R.camAt(d, 2.6, W, H);
ok(c1 && c1.z === 1.5 && c2 && c2.z === 1.5, 'dialogue zooms on speakers');
ok(c1.tx > c2.tx, 'A (left) then B (right)'); ok(c0 === null, 'wide between lines');
// medium, drift, pan right, shake
ok(R.camAt(sc({ cam: { mode: 'medium', zoom: 1.25 } }), 2, W, H).z === 1.25, 'medium');
const dr = sc({ cam: { mode: 'drift', zoom: 1.2 } }); ok(R.camAt(dr, 1, W, H).tx !== R.camAt(dr, 3, W, H).tx, 'drift moves');
const pr = sc({ cam: { mode: 'panr', zoom: 1.3 } }); ok(R.camAt(pr, 0, W, H).tx < R.camAt(pr, 6, W, H).tx, 'pan right→left');
const sh = sc({ cam: { mode: 'shake', shake: 0.8 } }); const s1 = R.camAt(sh, 0.11, W, H), s2 = R.camAt(sh, 0.17, W, H);
ok(s1 && s2 && (s1.tx !== s2.tx || s1.ty !== s2.ty), 'shake jitters');
ok(R.camAt(sc({ cam: { mode: 'none', shake: 0.5 } }), 0.3, W, H) !== null, 'shake on top of any shot');
for (const k of Object.keys(R.CAMS)) for (const t of [0, 1, 3.2, 5.9]) { const c = R.camAt(sc({ cam: { mode: k, zoom: 1.4 } }), t, W, H); if (c) ok(c.tx <= 0 && c.tx >= W - W * c.z - 1e-6 && c.ty <= 0 && c.ty >= H - H * c.z - 1e-6, k + ' stays in frame'); }
// transitions: timing
const scenes = [{ dur: 4, layers: [] }, { dur: 4, layers: [], trans: { type: 'wipe', dur: 1 } }], starts = [0, 4];
ok(R.transAt(scenes, starts, 4.5).type === 'wipe' && Math.abs(R.transAt(scenes, starts, 4.5).p - 0.5) < 1e-9, 'in transition');
ok(R.transAt(scenes, starts, 5.2).type === null && R.transAt(scenes, starts, 2).type === null, 'outside transition');
// transitions: pixels — red scene → blue scene
const red = { dur: 2, layers: [{ kind: 'shape', start: 0, dur: 2 }] }, solid = col => ({ getImg: () => null, getName: () => '', getSpec: () => null, _c: col });
const mk = (w, h) => createCanvas(w, h);
const cv = createCanvas(200, 100), x = cv.getContext('2d');
const A = { dur: 2, layers: [{ kind: 'bg', proc: 'desi_street', start: 0, dur: 2, keys: [] }] }, B = { dur: 2, layers: [{ kind: 'bg', proc: 'desi_night', start: 0, dur: 2, keys: [] }] };
const opt = { getImg: () => null, getName: () => '', getSpec: () => null, subtitles: false };
const px = (X, Y) => Array.from(x.getImageData(X, Y, 1, 1).data.slice(0, 3));
const ref = sceneObj => { const c = createCanvas(200, 100); R.drawScene(c.getContext('2d'), sceneObj, 0.01, opt); return c.getContext('2d'); };
const pA = Array.from(ref(A).getImageData(20, 50, 1, 1).data.slice(0, 3)), pB = Array.from(ref(B).getImageData(180, 50, 1, 1).data.slice(0, 3));
for (const type of Object.keys(R.TRANS)) {
  const sB = { ...B, trans: { type, dur: 1 } };
  R.drawFrame(x, [A, sB], [0, 2], 2 + 0.5, opt, mk); ok(true, type + ' draws');
  R.drawFrame(x, [A, sB], [0, 2], 2 + 1.2, opt, mk); const after = px(180, 50); ok(after.every((v, i) => Math.abs(v - pB[i]) < 40), type + ' ends on new scene');
}
R.drawFrame(x, [A, { ...B, trans: { type: 'wipe', dur: 1 } }], [0, 2], 2.5, opt, mk);
ok(px(20, 50).every((v, i) => Math.abs(v - Array.from(ref(B).getImageData(20, 50, 1, 1).data.slice(0, 3))[i]) < 40), 'wipe: left already new');
ok(px(190, 50).some((v, i) => Math.abs(v - Array.from(ref(B).getImageData(190, 50, 1, 1).data.slice(0, 3))[i]) > 10), 'wipe: right still old');
console.log('✅ ' + n + ' camera/transition tests passed');
