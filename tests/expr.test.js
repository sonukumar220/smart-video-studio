// node tests/expr.test.js — B3: भाव प्रीसेट (मूड), माइक्रो-एक्सप्रेशन, जबड़ा लिप-सिंक, डायलॉग टैग
const assert = require('assert'), path = require('path');
const PU = require('../puppet.js');
const { createCanvas } = require(path.join(__dirname, '../render-kit/node_modules/@napi-rs/canvas'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const W = 160, H = 200;
const shot = (st, preset = 'kisan', style = '') => { const c = createCanvas(W, H), x = c.getContext('2d'); PU.draw(x, PU.fromPreset(preset), Object.assign({ x: W / 2, y: H * 2.4, h: H * 2.2, lt: 0.5, seed: 3, style }, st)); return x.getImageData(0, 0, W, H).data; };
const diff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return d / (a.length / 4); };
// presets
const base = ['neutral', 'happy', 'sad', 'angry', 'scared', 'surprised'];
ok(base.every(k => PU.EXPR[k]), 'old 6 expressions kept (old projects)');
ok(Object.keys(PU.EXPR).length >= 14, '14+ expressions');
for (const [k, m] of Object.entries(PU.MOODS)) { ok(PU.EXPR[k], 'mood has Hindi label: ' + k); ok(base.includes(m.base), 'mood base valid: ' + k); }
for (const sty of ['', 'desi2d']) { const pre = sty ? 'desi_ladka' : 'kisan', neu = shot({ expr: 'neutral', micro: false }, pre, sty);
  for (const k of Object.keys(PU.MOODS)) ok(diff(neu, shot({ expr: k, micro: false }, pre, sty)) > 0.3, `mood ${k} looks different (${sty || '25d'})`); }
ok(diff(shot({ expr: 'nope' }), shot({ expr: 'neutral' })) < 0.01, 'unknown expr → neutral, no crash');
// animals / ghost accept moods without crashing
for (const p of ['bhoot', 'kutta', 'gaay']) { shot({ expr: 'laugh' }, p); shot({ expr: 'cry', talking: true }, p); ok(true, 'mood on ' + p); }
// micro-expressions: deterministic, small, switchable
const m1 = PU.microAt(1.3, 7, true), m2 = PU.microAt(1.3, 7, true);
ok(JSON.stringify(m1) === JSON.stringify(m2), 'micro deterministic (preview = export)');
let maxL = 0; for (let t = 0; t < 20; t += 0.05) { const m = PU.microAt(t, 5, true); maxL = Math.max(maxL, Math.abs(m.look)); ok(Math.abs(m.nod) < 0.05 && m.brow <= 0, 'micro small'); }
ok(maxL > 0.05 && maxL <= 0.35, 'eyes dart a little: ' + maxL.toFixed(2));
ok(PU.microAt(2, 5, false).nod === 0 && PU.microAt(2, 5, false).brow === 0, 'no nods when silent');
let moved = 0; for (let t = 0; t < 6; t += 0.5) if (diff(shot({ lt: t, micro: false }), shot({ lt: t })) > 0.001) moved++;
ok(moved >= 2, 'micro changes some frames: ' + moved);
// jaw lip-sync: open viseme drops the chin, closed does not
const closed = shot({ talking: true, vis: 'A', micro: false }), open = shot({ talking: true, vis: 'D', micro: false }), openNoJaw = shot({ talking: true, vis: 'D', micro: false, jaw: false });
ok(diff(open, openNoJaw) > 0.05, 'jaw moves with open mouth');
ok(diff(shot({ vis: 'X', micro: false }), shot({ vis: 'X', micro: false, jaw: false })) < 0.001, 'rest mouth = old face');
ok(diff(closed, open) > 0.1, 'visemes differ');
// dialogue tags
const T = PU.tagExpr;
ok(T('(हँसते हुए) अरे वाह!').expr === 'laugh' && T('(हँसते हुए) अरे वाह!').text === 'अरे वाह!', 'tag () Hindi + stripped');
ok(T('[गुस्से में] चुप रहो').expr === 'angry', 'tag []');
ok(T('*रोते हुए* माँ…').expr === 'cry', 'tag **');
ok(T('(सोचते हुए) हम्म').expr === 'thinking', 'thinking');
ok(T('(laughing) ha').expr === 'laugh', 'English tag');
ok(T('मुझे डर लग रहा है 😱').expr === 'scared' && T('मुझे डर लग रहा है 😱').text.includes('😱'), 'emoji picks face, text kept');
ok(T('सामान्य बात').expr === '' && T('सामान्य बात').text === 'सामान्य बात', 'no tag');
ok(T('(रामू) नमस्ते').expr === '' && T('(रामू) नमस्ते').text === '(रामू) नमस्ते', 'unknown bracket left alone');
ok(T('').expr === '' && T(null).text === '', 'empty safe');
console.log(`✅ ${n} expression tests passed`);
