// node tests/charai.test.js — AI character builder: prompts + validation of Gemini answers (recorded real answers in fixtures/)
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('../charai.js'), PU = require('../puppet.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const fx = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
// prompts carry the description and the allowed values
const p = C.describePrompt('50 साल का किसान, मूँछ, सफ़ेद धोती, पगड़ी');
ok(p.includes('पगड़ी') && p.includes('kurta_dhoti') && p.includes('hi-IN-SwaraNeural'), 'describe prompt');
ok(C.editPrompt(PU.fromPreset('mahila'), 'गीता', 'साड़ी लाल करो').includes('साड़ी लाल करो'), 'edit prompt');
ok(C.castPrompt([{ name: 'रामू', look: 'किसान' }], 'कहानी').includes('रामू'), 'cast prompt');
// real Gemini answer → valid rig
const r = C.applyAI(null, fx('ai-kisan.json'));
ok(r.kind === 'human' && r.body === 'elder' && r.outfit.style === 'kurta_dhoti', 'kisan mapped');
ok(r.acc.turban && r.acc.mustache === 'thick' && r.acc.stick, 'kisan accessories');
ok(/^#[0-9a-f]{6}$/.test(r.skin) && r.voice.name === 'hi-IN-MadhurNeural' && r.voice.pitch === '-12Hz', 'skin + voice');
// real edit answer: green turban, glasses, red border — rest kept
const e = C.applyAI(r, fx('ai-edit.json'));
ok(e.acc.turban === '#008000' && e.acc.glasses === true && e.outfit.accent === '#ff0000', 'edit applied');
ok(e.outfit.style === 'kurta_dhoti' && e.body === 'elder', 'edit kept the rest');
// garbage never breaks a character
const g = C.applyAI(PU.fromPreset('ladki'), { kind: 'dragon', body: 'x', size: 99, skin: 'नीला-पीला', hair: { style: 'mohawk', color: 'लाल' }, outfit: { top: '#abc' }, acc: { mustache: 'huge', turban: 'हरा' }, voice: { name: 'x', pitch: '900Hz', rate: 'fast' } });
ok(g.kind === 'human' && g.body === 'child' && g.size === 1.3 && g.hair.style === 'twotails', 'invalid enums/numbers clamped');
ok(g.hair.color === '#c62828' && g.outfit.top === '#aabbcc' && g.acc.turban === '#2e7d32' && !g.acc.mustache, 'colour words + short hex');
ok(g.voice.pitch === '+70Hz' && g.voice.rate === PU.defaultVoice(g).rate && g.voice.name === PU.defaultVoice(g).name, 'bad voice → clamped / default');
ok(C.applyAI(null, null).kind === 'human' && C.applyAI(null, 'oops').outfit, 'null answer safe');
ok(C.skin('गेहुँआ', '#000000') === PU.SKIN[2] && C.color('saffron', null) === '#ef6c00', 'skin/colour words');
// every rig the AI can produce draws without throwing (Node canvas)
const { createCanvas } = require('../render-kit/node_modules/@napi-rs/canvas'); const cv = createCanvas(200, 240), x = cv.getContext('2d');
[r, e, g, ...Object.keys(PU.PRESETS).map(k => PU.fromPreset(k))].forEach(sp => ['idle', 'walk', 'run', 'sit', 'talk', 'wave', 'point', 'namaste', 'scared', 'jump'].forEach(a => Object.keys(PU.EXPR).forEach(ex => PU.draw(x, sp, { x: 100, y: 230, h: 200, action: a, lt: 1.3, expr: ex, talking: true, vis: 'D' }))));
ok(true, 'all presets × actions × expressions draw');
console.log('✅', n, 'tests passed');
