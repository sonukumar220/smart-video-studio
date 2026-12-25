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
// ---- part 2: wiring (render face, subtitles, TTS, server SRT) ----
{
  const R = require('../render.js'), TT = require('../tts.js');
  ok(R.lineExpr({ text: '(हँसते हुए) वाह' }) === 'laugh', 'render: tag → face');
  ok(R.lineExpr({ text: '(हँसते हुए) वाह', expr: 'angry' }) === 'angry', 'render: chosen 🙂 भाव wins over tag');
  ok(R.lineExpr({ text: 'वाह' }) === '' && R.lineExpr(null) === '', 'render: no tag');
  ok(R.spoken('[गुस्से में] चुप!') === 'चुप!', 'subtitle/SRT/voice text without tag');
  ok(TT.untag('(रोते हुए) माँ').text === 'माँ' && TT.untag('(रोते हुए) माँ').expr === 'cry', 'tts untag');
  ok(Object.keys(PU.EXPR).every(k => k === 'neutral' || TT.MOOD_STYLE[k]), 'every mood has a voice style');
  // synth: tag stripped before sending; Gemini voice gets mood style; own style kept
  const sent = []; const fakeFetch = async (u, o) => { sent.push(JSON.parse(o.body)); const wav = new Uint8Array(44 + 4800); const dv = new DataView(wav.buffer);
    [82, 73, 70, 70].forEach((b, i) => wav[i] = b); [87, 65, 86, 69].forEach((b, i) => wav[8 + i] = b); [102, 109, 116, 32].forEach((b, i) => wav[12 + i] = b); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 24000, true); dv.setUint32(28, 48000, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    [100, 97, 116, 97].forEach((b, i) => wav[36 + i] = b); dv.setUint32(40, 4800, true);
    return { ok: true, status: 200, arrayBuffer: async () => wav.buffer, text: async () => '' }; };
  (async () => {
    const g = TT.GEMINI[0][0];
    try { await TT.synth('(हँसते हुए) अरे वाह', { engine: 'gemini', name: g }, { fetch: fakeFetch, fallback: false, direct: false }); } catch (e) {}
    ok(sent.length && sent[0].text === 'अरे वाह', 'synth sends text without tag: ' + JSON.stringify(sent[0] && sent[0].text));
    ok(sent[0].style === TT.MOOD_STYLE.laugh, 'gemini voice laughs');
    sent.length = 0; try { await TT.synth('(हँसते हुए) अरे', { engine: 'gemini', name: g, style: 'Read slowly and softly' }, { fetch: fakeFetch, fallback: false, direct: false }); } catch (e) {}
    ok(sent[0].style === 'Read slowly and softly', 'own voice style kept');
    sent.length = 0; try { await TT.synth('ठीक है', { engine: 'gemini', name: g }, { fetch: fakeFetch, fallback: false, direct: false, expr: 'cry' }); } catch (e) {}
    ok(sent[0].style === TT.MOOD_STYLE.cry, 'chosen line mood → style');
    console.log(`✅ ${n} expression tests passed (with wiring)`);
  })().catch(e => { console.error(e); process.exit(1); });
}
