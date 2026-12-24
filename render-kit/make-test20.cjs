// Builds examples/test20-v2.json: ~20 s Hindi test clip with the v2 (2.5D) characters, Edge-TTS voices + lip-sync.
const fs = require('fs'), path = require('path'), PU = require('../puppet.js');
let n = 0; const id = () => 't' + (++n);
const mk = (name, pre, over) => { const rig = PU.fromPreset(pre, over); rig.voice = PU.defaultVoice(rig); return { id: id(), name, look: '', assetId: null, rig, voice: rig.voice }; };
const ramu = mk('रामू', 'kisan'), geeta = mk('गीता', 'mahila'), muniya = mk('मुनिया', 'ladki'), bholu = mk('भोलू', 'bhoot');
const cast = [ramu, geeta, muniya, bholu];
const ch = (c, o) => ({ id: id(), kind: 'char', castId: c.id, name: c.name, start: o.start || 0, dur: o.dur, action: o.action || 'idle', expr: o.expr || 'neutral', flip: !!o.flip, fadeIn: o.fadeIn || 0, fadeOut: 0, keys: o.keys });
const k = (x, s = 0.62, t = 0) => ({ t, x, y: 0.95, s });
const bg = (proc, dur, cam) => ({ id: id(), kind: 'bg', name: 'बैकग्राउंड', proc, start: 0, dur, locked: true, cam, kenburns: true, keys: [] });
const txt = (text, dur, y = 0.2, s = 0.075) => ({ id: id(), kind: 'text', name: 'टाइटल', text, start: 0, dur, action: 'none', fadeIn: 0.4, fadeOut: 0.6, color: '#ffe082', keys: [{ t: 0, x: 0.5, y, s }] });
const L = (c, text) => ({ id: id(), castId: c ? c.id : null, speaker: c ? c.name : 'कथावाचक', text });
const s1 = { id: id(), name: 'गाँव की सुबह', dur: 9, fx: {}, layers: [bg('village', 9, 'lr'), txt('भूतिया बरगद का राज़', 2.6),
  ch(geeta, { dur: 9, action: 'namaste', expr: 'happy', flip: true, keys: [k(0.7)] }),
  ch(ramu, { dur: 2.6, action: 'walk', keys: [k(-0.1), { ...k(0.34), t: 2.6 }] }),
  ch(ramu, { start: 2.6, dur: 6.4, action: 'idle', expr: 'happy', keys: [k(0.34)] })],
  lines: [L(ramu, 'राम राम गीता! मुनिया कहाँ है?'), L(geeta, 'बरगद के पास खेल रही है, भैया।')] };
const s2 = { id: id(), name: 'बरगद (रात)', dur: 10, fx: { vignette: true, fog: true }, layers: [bg('forest_night', 10, 'rl'),
  ch(muniya, { dur: 10, action: 'scared', expr: 'scared', keys: [k(0.32, 0.5)] }),
  ch(bholu, { dur: 10, action: 'wave', expr: 'happy', flip: true, fadeIn: 1.2, keys: [k(0.7, 0.55)] })],
  lines: [L(muniya, 'क… कौन है वहाँ?'), L(bholu, 'डरो मत! मैं भोलू हूँ, तुम्हारा दोस्त।'), L(muniya, 'सच में? चलो खेलें!')] };
const doc = { v: 1, ratio: '16:9', cast, media: [], scenes: [s1, s2], styleDefault: 'village', subtitles: true };
const job = { svsJob: 1, title: 'टेस्ट क्लिप – नए कैरेक्टर (v2)', settings: { res: '1080', fps: 30, tts: true, ratio: '16:9', subtitles: true }, doc, assets: {} };
fs.writeFileSync(path.join(__dirname, '../examples/test20-v2.json'), JSON.stringify(job, null, 1));
console.log('examples/test20-v2.json');
