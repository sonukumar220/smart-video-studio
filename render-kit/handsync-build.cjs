// Smart Video Studio – 15 s "हाथ में लोटा + हिंदी लिप-सिंक" sample from Sonu's own characters (bodyparts.js rigs).
//   node handsync-build.cjs DIR   (DIR has l1.mp3.. + .words.json from edge-words.py)  → DIR/scene.json, DIR/audio.m4a
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const V = require('../hindi-viseme.js'), dir = process.argv[2] || '.';
const LINES = [{ ch: 0, at: 0.4 }, { ch: 1, at: 4.9 }, { ch: 0, at: 8.8 }, { ch: 1, at: 10.9 }];
const scene = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets/user-chars/sample-scene.json'), 'utf8'));
scene.name = 'हाथ में लोटा + हिंदी लिप-सिंक · 15 सेकंड'; scene.dur = 15; scene.bg = 'story-yard.jpg';
scene.camera = [{ t: 0, z: 1.0, x: 0.5, y: 0.55 }, { t: 15, z: 1.04, x: 0.5, y: 0.55 }];
const A = (rig, x, f, seed, y = 0.925) => ({ rig, x, y, height: 0.73, facing: f, seed, track: [], keys: {}, cues: [] });
const ch = [A('ramu', 0.44, 1, 1, 0.93), A('dada', 0.585, -1, 2)];
const inputs = [], delays = [];
LINES.forEach((L, i) => {
  const words = JSON.parse(fs.readFileSync(path.join(dir, `l${i + 1}.mp3.words.json`), 'utf8'));
  const rows = V.timeRows(words); const cues = V.cues(rows).map(([t, s]) => [+(t + L.at).toFixed(3), s]);
  ch[L.ch].cues.push(...cues);
  const end = L.at + rows[rows.length - 1].t + rows[rows.length - 1].d;
  ch[L.ch].track.push({ t0: L.at, t1: end + 0.1, act: 'talk' });
  inputs.push(path.join(dir, `l${i + 1}.mp3`)); delays.push(Math.round(L.at * 1000));
});
// cue lists must be time-sorted and close at the end of each line
ch.forEach(c => c.cues.sort((a, b) => a[0] - b[0]));
scene.chars = ch; scene.holds = [{ kind: 'lota', char: 0, hand: 'R', t0: 0, t1: 9.5 }, { kind: 'lota', char: 1, hand: 'L', t0: 9.5, t1: 99 }];
ch[1].keys = { uarmL: [{ t: 0, rot: 0 }, { t: 8.2, rot: 0 }, { t: 9.4, rot: -30 }, { t: 9.6, rot: -30 }, { t: 10.6, rot: -22 }], larmL: [{ t: 0, rot: 0 }, { t: 8.2, rot: 0 }, { t: 9.4, rot: -12 }, { t: 9.6, rot: -12 }, { t: 10.6, rot: -50 }] }; // dada reaches out from 8.2 s, grabs at 9.5, then draws it in; // after taking the lota the arm comes in, holding it at the chest
ch[0].keys = { uarmR: [{ t: 0, rot: 0 }, { t: 1.2, rot: -12 }, { t: 8.0, rot: -12 }, { t: 9.4, rot: -32 }], larmR: [{ t: 0, rot: 0 }, { t: 1.2, rot: -20 }, { t: 8.0, rot: -20 }, { t: 9.4, rot: -10 }] }; // ramu lifts the lota to his chest, then offers it
scene.audio = 'audio.m4a';
fs.writeFileSync(path.join(dir, 'scene.json'), JSON.stringify(scene));
const args = ['-y', '-loglevel', 'error']; inputs.forEach(f => args.push('-i', f));
args.push('-filter_complex', delays.map((d, i) => `[${i}:a]adelay=${d}|${d}[a${i}]`).join(';') + ';' + delays.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${delays.length}:normalize=0,atrim=0:15[o]`, '-map', '[o]', '-c:a', 'aac', '-b:a', '128k', path.join(dir, 'audio.m4a'));
execFileSync('ffmpeg', args); console.log('ok', dir);
