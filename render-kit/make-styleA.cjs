// Builds examples/styleA-test.json: ~20 s देसी 2D test — desi backgrounds, camera zoom, per-line expressions, AI illustration scene (Ken Burns).
const fs = require('fs'), path = require('path'), PU = require('../puppet.js');
let n = 0; const id = () => 'a' + (++n);
const mk = (name, pre) => { const rig = PU.fromPreset(pre); rig.voice = PU.defaultVoice(rig); return { id: id(), name, look: '', assetId: null, rig, voice: rig.voice }; };
const dada = mk('दादा जी', 'desi_dada'), bahu = mk('सुनीता', 'desi_bahu'), chhotu = mk('छोटू', 'desi_bachcha'), sabzi = mk('रमेश', 'desi_sabziwala'), gaay = mk('गौरी', 'gaay');
const cast = [dada, bahu, chhotu, sabzi, gaay];
const ch = (c, o) => ({ id: id(), kind: 'char', castId: c.id, name: c.name, start: o.start || 0, dur: o.dur, action: o.action || 'idle', expr: o.expr || 'neutral', flip: !!o.flip, fadeIn: o.fadeIn || 0, fadeOut: 0, keys: o.keys });
const k = (x, s = 0.66, t = 0) => ({ t, x, y: 0.96, s });
const bg = (proc, dur, extra = {}) => ({ id: id(), kind: 'bg', name: 'बैकग्राउंड', proc, start: 0, dur, locked: true, keys: [], ...extra });
const txt = (text, dur) => ({ id: id(), kind: 'text', name: 'टाइटल', text, start: 0, dur, action: 'none', fadeIn: 0.3, fadeOut: 0.5, color: '#ffe082', keys: [{ t: 0, x: 0.5, y: 0.16, s: 0.075 }] });
const L = (c, text, expr) => ({ id: id(), castId: c ? c.id : null, speaker: c ? c.name : 'कथावाचक', text, ...(expr ? { expr } : {}) });
const s1 = { id: id(), name: 'सब्ज़ी वाला', dur: 7, fx: {}, cam: { mode: 'speaker', zoom: 1.3 }, layers: [bg('desi_street', 7), txt('देसी 2D स्टाइल टेस्ट', 2.2),
  ch(sabzi, { dur: 7, expr: 'happy', keys: [k(0.3)] }), ch(bahu, { dur: 7, flip: true, keys: [k(0.7)] })],
  lines: [L(sabzi, 'ताज़ी सब्ज़ी ले लो, बहन जी!', 'happy'), L(bahu, 'इतनी महँगी टमाटर? भैया, ठीक भाव लगाओ!', 'angry')] };
const s2 = { id: id(), name: 'आँगन (AI चित्र)', dur: 7, fx: {}, cam: { mode: 'in', zoom: 1.15 }, layers: [bg('desi_aangan', 7, { assetId: 'illus1', kenburns: true, illus: true }),
  ch(dada, { dur: 7, expr: 'neutral', keys: [k(0.28, 0.62)] }), ch(chhotu, { dur: 7, flip: true, action: 'idle', keys: [k(0.68, 0.62)] })],
  lines: [L(chhotu, 'दादा जी! गौरी खेत की तरफ़ भाग गई!', 'scared'), L(dada, 'अरे! चलो जल्दी चलते हैं।', 'surprised')] };
const s3 = { id: id(), name: 'खेत', dur: 6, fx: {}, cam: { mode: 'out', zoom: 1.25 }, layers: [bg('desi_khet', 6),
  ch(gaay, { dur: 6, flip: true, keys: [k(0.72, 0.5)] }), ch(chhotu, { dur: 6, action: 'walk', expr: 'happy', keys: [k(0.05, 0.6), { ...k(0.42, 0.6), t: 3 }] })],
  lines: [L(chhotu, 'मिल गई गौरी! चलो घर चलें।', 'happy')] };
const doc = { v: 1, ratio: '16:9', cast, media: [], scenes: [s1, s2, s3], styleDefault: 'village', charStyle: 'desi2d', subtitles: true };
const img = fs.readFileSync(path.join(__dirname, '../examples/illus_aangan.jpg')).toString('base64');
const job = { svsJob: 1, title: 'टेस्ट क्लिप – देसी 2D स्टाइल A', settings: { res: '1080', fps: 30, tts: true, ratio: '16:9', subtitles: true }, doc, assets: { illus1: { type: 'image/jpeg', data: img } } };
fs.writeFileSync(path.join(__dirname, '../examples/styleA-test.json'), JSON.stringify(job));
console.log('examples/styleA-test.json');
