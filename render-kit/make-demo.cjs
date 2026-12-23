// Builds examples/demo-gaon.json: a ~25 s Hindi demo episode with our own vector characters.
const fs = require('fs'), path = require('path'), PU = require('../puppet.js');
let n = 0; const id = () => 'd' + (++n);
const cast = [['रामू', 'kisan'], ['गीता', 'mahila'], ['छोटू', 'ladka'], ['शेरू', 'kutta']].map(([name, pre]) => { const rig = PU.fromPreset(pre); return { id: id(), name, look: '', assetId: null, rig, voice: rig.voice }; });
const [ramu, geeta, chhotu, sheru] = cast;
const ch = (c, o) => ({ id: id(), kind: 'char', castId: c.id, name: c.name, start: o.start || 0, dur: o.dur, action: o.action || 'idle', expr: o.expr || 'neutral', flip: !!o.flip, fadeIn: 0, fadeOut: 0, keys: o.keys });
const k = (x, s = 0.6, t = 0) => ({ t, x, y: 0.95, s });
const bg = (proc, dur, cam) => ({ id: id(), kind: 'bg', name: 'बैकग्राउंड', proc, start: 0, dur, locked: true, cam, kenburns: true, keys: [] });
const L = (c, text) => ({ id: id(), castId: c ? c.id : null, speaker: c ? c.name : 'कथावाचक', text });
const s1 = { id: id(), name: 'गाँव की सुबह', dur: 14, fx: {}, layers: [bg('village', 14, 'lr'),
  ch(geeta, { dur: 14, action: 'namaste', expr: 'happy', flip: true, keys: [k(0.72)] }),
  ch(ramu, { dur: 3.2, action: 'walk', keys: [k(-0.12), { ...k(0.33), t: 3.2 }] }),
  ch(ramu, { start: 3.2, dur: 10.8, action: 'idle', expr: 'happy', keys: [k(0.33)] })],
  lines: [L(null, 'रामपुर गाँव की एक सुहानी सुबह।'), L(ramu, 'राम राम गीता बहन! आज गाँव में मेला लगा है, चलोगी?'), L(geeta, 'राम राम रामू भैया! हाँ, छोटू को भी साथ ले चलते हैं।')] };
const s2 = { id: id(), name: 'चाय की दुकान', dur: 12, fx: {}, layers: [bg('teashop', 12, 'rl'),
  ch(ramu, { dur: 12, action: 'idle', expr: 'happy', keys: [k(0.22)] }),
  ch(geeta, { dur: 12, action: 'idle', flip: true, keys: [k(0.84)] }),
  ch(sheru, { dur: 3, action: 'run', keys: [k(1.15, 0.6), { ...k(0.66, 0.6), t: 3 }], flip: true }),
  ch(sheru, { start: 3, dur: 9, action: 'idle', flip: true, keys: [k(0.66, 0.6)] }),
  ch(chhotu, { dur: 2.6, action: 'run', expr: 'happy', flip: true, keys: [k(1.1), { ...k(0.52), t: 2.6 }] }),
  ch(chhotu, { start: 2.6, dur: 9.4, action: 'wave', expr: 'happy', flip: true, keys: [k(0.52)] })],
  lines: [L(chhotu, 'मैं तैयार हूँ! शेरू भी चलेगा!'), L(ramu, 'चलो फिर, पहले चाय की दुकान पर एक-एक कप चाय हो जाए!'), L(geeta, 'हाँ हाँ, चलो!')] };
const doc = { v: 1, ratio: '16:9', cast, media: [], scenes: [s1, s2], styleDefault: 'village', subtitles: true };
const job = { svsJob: 1, title: 'डेमो – गाँव का मेला', settings: { res: '4k', fps: 30, tts: true, ratio: '16:9', subtitles: true }, doc, assets: {} };
fs.writeFileSync(path.join(__dirname, '../examples/demo-gaon.json'), JSON.stringify(job, null, 1));
console.log('examples/demo-gaon.json');
