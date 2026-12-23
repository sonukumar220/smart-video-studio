// node tests/editor.test.js — pure logic of Step 3 editor
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const R = require('../render.js'), T = require('../timeline.js'), S = require('../store.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// keyframe tween
const keys = [{ t: 0, x: 0, y: 0.9, s: 0.5 }, { t: 4, x: 1, y: 0.9, s: 1 }];
ok(R.interpKeys(keys, 2).x === 0.5 && R.interpKeys(keys, 2).s === 0.75, 'linear midpoint');
ok(R.interpKeys(keys, -1).x === 0 && R.interpKeys(keys, 9).x === 1, 'clamped ends');
ok(R.setKey(keys, 2, { x: 0.2, y: 0.5, s: 0.4 }).length === 3, 'insert key');
ok(R.setKey(keys, 4.01, { x: 0.3, y: 0.5, s: 0.4 }).length === 2, 'replace near key');
// actions
ok(R.actionFx('walk', 0.25).dy < 0, 'walk bobs up'); ok(R.actionFx('sit', 1).sy < 1, 'sit squashes');
ok(R.actionFx('talk', 0.1).sy > 1, 'talk bounces'); ok(Math.abs(R.actionFx('idle', 0.6).sy - 1) < 0.02, 'idle breathes small');
// fades
const L = { start: 1, dur: 4, fadeIn: 1, fadeOut: 1, keys };
ok(R.fadeAlpha(L, 1.5) === 0.5 && R.fadeAlpha(L, 3) === 1 && Math.abs(R.fadeAlpha(L, 4.5) - 0.5) < 1e-9, 'fade in/out');
ok(R.isActive(L, 3) && !R.isActive(L, 6) && !R.isActive({ ...L, hidden: true }, 3), 'active window');
// project time
const doc = { scenes: [{ dur: 5 }, { dur: 10 }, { dur: 3 }] };
ok(R.projectLength(doc) === 18, 'project length');
const lc = R.locate(doc, 7); ok(lc.index === 1 && lc.t === 2, 'locate scene');
ok(R.locate(doc, 99).index === 2, 'locate end');
ok(R.procFor('पुरानी भूतिया हवेली') === 'haunted' && R.procFor('स्कूल की कक्षा') === 'school' && R.procFor('गाँव का चौराहा') === 'village', 'proc bg from Hindi location');
// timeline clip ops
const c = { start: 0, dur: 4, keys: [{ t: 0, x: 0, y: 1, s: 1 }, { t: 4, x: 1, y: 1, s: 1 }] };
T.moveClip(c, 3, 5); ok(c.start === 3 && c.dur === 2, 'move clamps into scene');
T.resizeClip(c, 10, 5); ok(c.dur === 2, 'resize clamps');
const c2 = { id: 'a', start: 0, dur: 4, keys: [{ t: 0, x: 0, y: 1, s: 1 }, { t: 4, x: 1, y: 1, s: 1 }] };
const [a, b] = T.splitClip(c2, 1, () => 'b');
ok(a.dur === 1 && b.start === 1 && b.dur === 3 && b.id === 'b', 'split durations');
ok(Math.abs(R.interpKeys(a.keys, 1).x - 0.25) < 1e-9 && Math.abs(R.interpKeys(b.keys, 0).x - 0.25) < 1e-9 && R.interpKeys(b.keys, 3).x === 1, 'split keeps path continuous');
ok(T.splitClip(c2, 0.05, () => 'x') === null, 'no split at edge');
const c3 = { start: 1, dur: 4, keys: [{ t: 0, x: 0, y: 1, s: 1 }, { t: 2, x: 1, y: 1, s: 1 }] };
T.trimStart(c3, 2, 10); ok(c3.start === 2 && c3.dur === 3 && c3.keys[1].t === 1, 'trim start keeps end and shifts keys');
// colour key: 40x40 white image with red 10x20 block in middle
const w = 40, h = 40, d = new Uint8ClampedArray(w * h * 4).fill(255);
for (let y = 10; y < 30; y++) for (let x = 15; x < 25; x++) { const i = (y * w + x) * 4; d[i] = 200; d[i + 1] = 20; d[i + 2] = 20; }
const box = R.colorKey(d, w, h);
ok(box && box.x === 15 && box.y === 10 && box.w === 10 && box.h === 20, 'colour key bbox ' + JSON.stringify(box));
ok(d[3] === 0 && d[((20 * w) + 20) * 4 + 3] === 255, 'bg transparent, subject kept');
// inner white hole not connected to border stays (no flood through subject)
// undo history
const H = new S.History(3); H.push('a'); H.push('b'); ok(H.undo('c') === 'b' && H.redo('b') === 'c', 'undo/redo');
H.push('x'); ok(!H.canRedo, 'push clears redo'); H.push('y'); H.push('z'); H.push('w'); ok(H.undoS.length === 3, 'limit');
// editor: auto-create scenes from Step 2 script (sandboxed)
const ctx = { SVSRender: R, SVSTimeline: T, SVSStore: S, IMG: { STYLES: {} }, console, getP: () => null };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../editor.js'), 'utf8') + ';this.Editor=Editor;', ctx);
const p = { ratio: '16:9', type: 'cartoon', script: { characters: [{ name: 'रामू', look: 'farmer' }, { name: 'भोला' }], parts: [{ scenes: [
  { no: 1, background: 'गाँव', characters: ['रामू', 'भोला'], narration: 'एक गाँव था', dialogues: [{ speaker: 'रामू', text: 'राम राम भोला!' }], duration_sec: 12, image_prompt: 'village' },
  { no: 2, background: 'भूतिया हवेली', characters: ['भोला', 'चुड़ैल'], emotion: 'डर', narration: 'रात को…', dialogues: [], duration_sec: 9 }] }] } };
const ed = ctx.Editor.buildFromScript(p);
ok(ed.scenes.length === 2 && ed.scenes[0].dur === 12, 'scenes from script');
ok(ed.scenes[0].layers.filter(l => l.kind === 'char').length === 2 && ed.scenes[0].layers.some(l => l.kind === 'text' && l.text === 'राम राम भोला!'), 'chars + subtitle');
ok(ed.scenes[0].layers.find(l => l.name === 'रामू').action === 'talk', 'speaker talks');
ok(ed.scenes[1].fx.fog && ed.scenes[1].fx.vignette && ed.scenes[1].layers[0].proc === 'haunted', 'horror scene auto fx');
ok(ed.cast.length === 3, 'unknown character added to cast');
ok(ed.scenes.every(s => s.layers.every(l => l.start + l.dur <= s.dur + 1e-9 && l.dur > 0)), 'layers fit scene');
const empty = ctx.Editor.buildFromScript({ ratio: '9:16', script: null });
ok(empty.scenes.length === 1 && empty.scenes[0].layers.length === 2, 'template scene when no script');
console.log('✅ ' + n + ' tests passed');
