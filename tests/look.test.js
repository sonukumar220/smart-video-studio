// node tests/look.test.js — B2: 🖌️ आर्ट लुक (whole-frame grading), same code in preview, WebM and server MP4
const assert = require('assert'), path = require('path');
const R = require('../render.js'); require('../bg.js'); require('../bgdesi.js');
const { createCanvas } = require(path.join(__dirname, '../render-kit/node_modules/@napi-rs/canvas'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const sc = { dur: 3, layers: [{ kind: 'bg', proc: 'desi_street', start: 0, dur: 3, keys: [] }], lines: [] };
const W = 320, H = 180, opt = { getImg: () => null, subtitles: false };
const shot = look => { const c = createCanvas(W, H), x = c.getContext('2d'); R.drawScene(x, look === null ? sc : sc, 1, { ...opt, look }); return x.getImageData(0, 0, W, H).data; };
const diff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return d / (a.length / 4); };
const base = shot('');
ok(Object.keys(R.LOOKS).length >= 6 && R.LOOKS[''] && R.LOOKS.watercolor, 'look list');
ok(R.applyLook(createCanvas(10, 10).getContext('2d'), '', 10, 10, 0) === false, 'no look = untouched');
ok(R.applyLook(createCanvas(10, 10).getContext('2d'), 'nope', 10, 10, 0) === false, 'unknown look ignored (old projects safe)');
for (const k of Object.keys(R.LOOKS).filter(Boolean)) ok(diff(base, shot(k)) > 3, 'look changes frame: ' + k);
// sketch = grayscale
const sk = shot('sketch'); let maxSat = 0; for (let i = 0; i < sk.length; i += 4) maxSat = Math.max(maxSat, Math.max(sk[i], sk[i + 1], sk[i + 2]) - Math.min(sk[i], sk[i + 1], sk[i + 2]));
ok(maxSat < 30, 'sketch is (almost) black & white: ' + maxSat);
// scene.look overrides project look
const c = createCanvas(W, H), x = c.getContext('2d'); R.drawScene(x, { ...sc, look: 'sketch' }, 1, { ...opt, look: 'anime' });
ok(diff(sk, x.getImageData(0, 0, W, H).data) < 1, 'scene look wins');
// drawFrame passes look through
const c2 = createCanvas(W, H), x2 = c2.getContext('2d'); R.drawFrame(x2, [sc], [0], 1, { ...opt, look: 'sketch' });
ok(diff(sk, x2.getImageData(0, 0, W, H).data) < 1, 'drawFrame look');
console.log(`✅ ${n} art-look tests passed`);
