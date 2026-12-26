#!/usr/bin/env node
// Smart Video Studio render kit CLI
//   node render-kit/svs-render.mjs video.json --res 4k --out video.mp4        (all steps, on a PC / Linux)
//   node render-kit/svs-render.mjs prepare video.json work [--res 4k]          (GitHub Actions: step 1)
//   node render-kit/svs-render.mjs chunk work/prepared.json <id> out.mp4        (step 2, one per job)
//   node render-kit/svs-render.mjs finish work out.mp4 chunk0.mp4 chunk1.mp4 …  (step 3)
import { prepare, renderChunk, finish } from './lib.mjs';
import path from 'path';
const a = process.argv.slice(2), flag = (k, d) => { const i = a.indexOf('--' + k); if (i < 0) return d; const v = a[i + 1]; a.splice(i, 2); return v; };
const res = flag('res'), fps = flag('fps'), out = flag('out'), work = flag('work'), chunkSec = flag('chunk-sec'), timing = flag('timing'), noTts = a.includes('--no-tts');
const settings = {}; if (res) settings.res = res; if (fps) settings.fps = +fps; if (noTts) settings.tts = false; if (timing) { if(!['editor','reflow'].includes(timing)) throw Error('--timing editor|reflow'); settings.timing=timing; }
if (noTts) a.splice(a.indexOf('--no-tts'), 1);
const cmd = a[0];
try {
  if (cmd === 'prepare') await prepare(a[1], a[2] || 'work', { settings, chunkSec: chunkSec && +chunkSec });
  else if (cmd === 'chunk') await renderChunk(a[1], +a[2], a[3], { res });
  else if (cmd === 'finish') finish(a[1], a.slice(3), a[2]);
  else {
    const job = a[0]; if (!job) { console.log('usage: svs-render.mjs video.json --res 4k|1080 --out video.mp4'); process.exit(1); }
    const w = work || path.join(path.dirname(path.resolve(job)), 'svs-work'), o = out || job.replace(/\.json$/, '') + '.mp4';
    const prep = await prepare(job, w, { settings, chunkSec: chunkSec && +chunkSec, cache: true });
    const files = [];
    for (const c of prep.chunks) { const f = path.join(w, `chunk_${c.id}.mp4`); await renderChunk(path.join(w, 'prepared.json'), c.id, f); files.push(f); }
    finish(w, files, o);
  }
} catch (e) { console.error('❌', e.message); process.exit(1); }
