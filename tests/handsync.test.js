// node tests/handsync.test.js — Hindi viseme cues drive bodyparts.js mouths; props follow the hand bone
const assert = require('assert'), B = require('../bodyparts.js'), V = require('../hindi-viseme.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const rows = V.timeRows([{ t: 0.2, d: 0.5, w: 'बाबा' }, { t: 1.2, d: 0.4, w: 'आओ' }]);
const cues = V.cues(rows);
const at = t => B.mouthFromCues(cues, t);
ok(at(0.0).mouth === 0, 'silence before speech: closed');
ok(at(0.2 + 0.01).mouth < 0.3, 'ब: lips closed/closing at word start');
let maxOpen = 0; for (let t = 0.2; t < 0.7; t += 0.02) maxOpen = Math.max(maxOpen, at(t).mouth);
ok(maxOpen > 0.8, 'आ opens the mouth wide');
ok(at(0.95).mouth === 0, 'pause between words closes the mouth');
ok(at(1.3).vis < at(0.4).vis + 1 && B.mouthFromCues([[0, 'E']], 0.5).vis < B.mouthFromCues([[0, 'C']], 0.5).vis, 'ओ rounder than ई');
// no one-frame snap
let prev = at(0.5).mouth, step = 0; for (let t = 0.51; t < 1.5; t += 0.01) { const m = at(t).mouth; step = Math.max(step, Math.abs(m - prev)); prev = m; }
ok(step < 0.3, 'mouth eases between shapes');
ok(B.heldAt([{ char: 1, t0: 2, t1: 4 }], 1, 3).length === 1 && B.heldAt([{ char: 1, t0: 2, t1: 4 }], 0, 3).length === 0 && B.heldAt([{ char: 1, t0: 2, t1: 4 }], 1, 4).length === 0, 'hold windows (hand-over)');
console.log('handsync ok', n);
{ const s = require('fs').readFileSync(__dirname + '/../render-kit/handsync-build.cjs', 'utf8'); assert(/ch\[0\]\.keys = \{ uarmR/.test(s), 'giver arm keys'); console.log('giver arm ok'); }
{ const s = require('fs').readFileSync(__dirname + '/../render-kit/handsync-build.cjs', 'utf8'); assert(/ch\[1\]\.keys = \{ uarmL: \[\{ t: 0, rot: 0 \}, \{ t: 8\.2/.test(s), 'receiver reach before grab'); console.log('receiver reach ok'); }
