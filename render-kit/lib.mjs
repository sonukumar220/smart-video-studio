// Smart Video Studio – server/PC render kit. Same drawing code as the website (render.js, puppet.js, bg.js),
// so the MP4 matches the editor preview. Steps: prepare (assets, Smart Awaaz / Edge-TTS Hindi voice, lip-sync, audio mix, SRT, chunk plan)
// → render (frames → ffmpeg H.264) → finish (join chunks + AAC audio → MP4).
import { createRequire } from 'module';
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');
export const R = require(path.join(ROOT, 'render.js'));
export const PUP = require(path.join(ROOT, 'puppet.js'));
export const LIP = require(path.join(ROOT, 'lipsync.js'));
export const PHOTO = require(path.join(ROOT, 'photo.js')); // 📸 फ़ोटो किरदार (kind 'photo')
require(path.join(ROOT, 'bg.js'));
require(path.join(ROOT, 'bgdesi.js'));
require(path.join(ROOT, 'props.js'));   // 🧺 सामान layers (kind 'prop')
require(path.join(ROOT, 'bgmore.js'));  // 25 more देसी 2D backgrounds (bazaar, station, palace …); animals.js loads with puppet.js

export const RES = { '720': [1280, 720], '1080': [1920, 1080], '4k': [3840, 2160] };
export function size(res, ratio) { const [w, h] = RES[res] || RES['1080']; return ratio === '9:16' ? [h, w] : ratio === '1:1' ? [h, h] : [w, h]; }
const log = (...a) => console.log('[svs]', ...a);

function run(cmd, args, opt = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26, ...opt });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || '').slice(-800)}`);
  return r.stdout;
}
const dur = f => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim();
const ext = type => ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/aac': 'aac' }[type] || 'bin');

function rhubarbPath() {
  const c = [process.env.RHUBARB, 'rhubarb'].filter(Boolean);
  for (const p of c) { const r = spawnSync(p, ['--version'], { encoding: 'utf8' }); if (r.status === 0) return p; }
  return null;
}
function lipFor(audioFile, work, rh) {
  const wav = path.join(work, 'lip_' + path.basename(audioFile) + '.wav');
  run('ffmpeg', ['-v', 'error', '-y', '-i', audioFile, '-ac', '1', '-ar', '16000', wav]);
  if (rh) { try { return LIP.fromRhubarb(run(rh, ['-q', '-r', 'phonetic', '-f', 'json', wav])); } catch (e) { log('rhubarb failed, using built-in lip-sync', e.message.slice(0, 120)); } }
  const raw = run('ffmpeg', ['-v', 'error', '-i', wav, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], { encoding: 'buffer' });
  return LIP.analyze(new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4)), 16000);
}

// Edge-TTS (free Microsoft neural voices). python -m edge_tts must be installed.
function tts(text, v, out) {
  const args = ['-m', 'edge_tts', '--voice', v.name || 'hi-IN-MadhurNeural', '--text', text, '--write-media', out];
  if (v.rate && v.rate !== '+0%') args.push('--rate=' + v.rate); if (v.pitch && v.pitch !== '+0Hz') args.push('--pitch=' + v.pitch);
  // some networks set an HTTP(S)_PROXY that aiohttp can't parse (e.g. a ':' inside the login) → retry with a direct connection
  const direct = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(https?|all)_proxy$/i.test(k)));
  for (let i = 0; i < 4; i++) { const r = spawnSync('python3', args, { encoding: 'utf8', env: i % 2 ? direct : process.env }); if (r.status === 0 && fs.existsSync(out) && fs.statSync(out).size > 500) return true; log('edge-tts retry', i + 1, (r.stderr || '').slice(-200)); spawnSync('sleep', [String(2 + i * 3)]); }
  throw new Error('Edge-TTS failed for: ' + text.slice(0, 40));
}

// 🟣 Smart Awaaz (smartawaaz.me API) — default engine; ⭐ expressive voices return WAV. Falls back to Edge-TTS.
const SA_API = 'https://sonu-awaaz.vercel.app/api';
const GEM = /^(Kore|Zephyr|Leda|Aoede|Callirrhoe|Autonoe|Despina|Erinome|Laomedeia|Achernar|Gacrux|Pulcherrima|Vindemiatrix|Sulafat|Puck|Charon|Fenrir|Orus|Enceladus|Iapetus|Umbriel|Algieba|Algenib|Rasalgethi|Alnilam|Schedar|Achird|Zubenelgenubi|Sadachbia|Sadaltager)$/;
async function ttsSmart(text, v, out) {
  const g = v.engine === 'gemini' || GEM.test(v.name || ''), n = x => Math.round(parseFloat(x) || 0);
  const body = g ? { text, voice: GEM.test(v.name || '') ? v.name : 'Kore', style: v.style || '' } : { text, voice: v.name || 'hi-IN-MadhurNeural', rate: n(v.rate), pitch: n(v.pitch), volume: n(v.volume) };
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(SA_API + (g ? '/gemini' : '/tts'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 500) { const f = b.slice(0, 4).toString() === 'RIFF' ? out.replace(/\.mp3$/, '.wav') : out; fs.writeFileSync(f, b); return f; } }
      log('smart-awaaz retry', i + 1, r.status);
    } catch (e) { log('smart-awaaz retry', i + 1, e.message); }
    await new Promise(res => setTimeout(res, 1500 * (i + 1)));
  }
  return null;
}
async function voiceFile(text, v, out, engine) {
  if (engine !== 'edge') { const f = await ttsSmart(text, v, out); if (f) return f; log('Smart Awaaz failed → Edge-TTS'); }
  const g = v.engine === 'gemini' || GEM.test(v.name || '');
  tts(text, g ? { name: 'hi-IN-MadhurNeural', rate: v.rate, pitch: v.pitch } : v, out); return out;
}

function stretchScene(sc, newDur) {
  const old = sc.dur;
  sc.layers.forEach(L => {
    if (L.start + L.dur >= old - 0.06) { const od = L.dur; L.dur = +(newDur - L.start).toFixed(2); if (od > 0 && (L.keys || []).length > 1) L.keys = L.keys.map(k => ({ ...k, t: +(k.t * L.dur / od).toFixed(2) })); }
  });
  sc.dur = +newDur.toFixed(2);
}

// ---------------- prepare ----------------
export async function prepare(jobFile, work, o = {}) {
  fs.mkdirSync(work, { recursive: true }); fs.mkdirSync(path.join(work, 'assets'), { recursive: true }); fs.mkdirSync(path.join(work, 'voice'), { recursive: true });
  const job = JSON.parse(fs.readFileSync(jobFile, 'utf8')), doc = job.doc, set = { res: '1080', fps: 30, tts: true, fit: true, subtitles: true, ...(job.settings || {}), ...(o.settings || {}) };
  doc.ratio = set.ratio || doc.ratio || '16:9';
  const files = {};
  for (const [id, a] of Object.entries(job.assets || {})) { const f = path.join(work, 'assets', id + '.' + ext(a.type)); fs.writeFileSync(f, Buffer.from(a.data, 'base64')); files[id] = f; }
  const rh = rhubarbPath(); log('lip-sync engine:', rh ? 'Rhubarb (' + rh + ')' : 'built-in analyzer');
  const castVoice = id => { const c = doc.cast.find(x => x.id === id); return (c && (c.voice || (c.rig && c.rig.voice))) || (c && c.rig ? PUP.defaultVoice(c.rig) : null) || { name: 'hi-IN-MadhurNeural' }; };
  const narrator = set.narrator || { name: 'hi-IN-MadhurNeural', rate: '-5%' };
  let lineNo = 0;
  for (let si = 0; si < doc.scenes.length; si++) {
    const sc = doc.scenes[si]; sc.lip = {}; sc.lipAudio = null; sc._clips = [];
    const hasDubbing = (sc.lines || []).some(l => l.audioId && files[l.audioId]);
    const preserveTiming = set.timing === 'editor' || (set.timing !== 'reflow' && hasDubbing);
    const wholeVoice = !!(sc.voice && sc.voice.assetId && files[sc.voice.assetId]);
    if (wholeVoice) { // uploaded voice (e.g. smartawaaz.me MP3)
      sc.lipAudio = lipFor(files[sc.voice.assetId], work, rh).map(([t, v]) => [+(t + (sc.voice.offset || 0)).toFixed(3), v]);
      sc._clips.push({ file: files[sc.voice.assetId], at: sc.voice.offset || 0, vol: sc.voice.vol ?? 1 });
      const d = dur(files[sc.voice.assetId]) + (sc.voice.offset || 0) + 0.4; if (!preserveTiming && set.fit && d > sc.dur) stretchScene(sc, d);
    }
    // Editor playback mixes a scene voice alongside uploaded lines. Keep legacy reflow jobs'
    // whole-track precedence, but include explicit per-line dubbing when preserving the timeline.
    if ((!wholeVoice || preserveTiming) && (set.tts || hasDubbing) && (sc.lines || []).some(l => (l.text || '').trim() || (l.audioId && files[l.audioId]))) {
      let t = 0.35; const lists = {};
      for (const ln of sc.lines) {
        const own = ln.audioId && files[ln.audioId]; // voice made in the browser (🎙️) or the user's MP3 for this line
        if (!own && (!(ln.text || '').trim() || !set.tts || wholeVoice)) continue;
        let f = own || path.join(work, 'voice', `s${si + 1}_${++lineNo}.mp3`);
        if (!own) { const wv = f.replace(/\.mp3$/, '.wav'); if (o.cache && fs.existsSync(wv)) f = wv; else if (!fs.existsSync(f) || !o.cache) f = await voiceFile(R.spoken(ln.text).trim(), ln.castId ? castVoice(ln.castId) : (ln.voice || doc.narratorVoice || narrator), f, set.ttsEngine); }
        const d = dur(f);
        const start = Number(ln.start), length = Number(ln.dur);
        ln.start = preserveTiming && Number.isFinite(start) && start >= 0 ? start : +t.toFixed(2);
        ln.dur = preserveTiming && Number.isFinite(length) && length > 0 ? length : +(d + 0.05).toFixed(2);
        t = Math.max(t, ln.start + d + (set.gap ?? 0.3));
        const gain = Number(ln.vol ?? 1);
        sc._clips.push({ file: f, at: ln.start, vol: Number.isFinite(gain) ? Math.max(0, Math.min(2, gain)) : 1 });
        if (ln.castId) (lists[ln.castId] = lists[ln.castId] || []).push(LIP.offset(lipFor(f, work, rh), ln.start));
      }
      for (const k in lists) sc.lip[k] = LIP.merge(lists[k]);
      const need = t + 0.5; if (!preserveTiming && (set.fit ? Math.abs(need - sc.dur) > 0.05 : need > sc.dur)) stretchScene(sc, Math.max(need, 1.5));
    }
    if (sc.music && sc.music.assetId && files[sc.music.assetId]) sc._music = { file: files[sc.music.assetId], vol: sc.music.vol ?? 0.3, loop: !!sc.music.loop };
    log(`scene ${si + 1}/${doc.scenes.length}: ${sc.dur}s, ${sc._clips.length} voice clip(s)`);
  }
  // audio per scene → one AAC track
  const list = [];
  for (let si = 0; si < doc.scenes.length; si++) {
    const sc = doc.scenes[si], out = path.join(work, `aud_${si}.wav`), args = ['-v', 'error', '-y', '-f', 'lavfi', '-t', String(sc.dur), '-i', 'anullsrc=r=48000:cl=stereo'];
    const fl = []; let n = 1;
    sc._clips.forEach(c => { args.push('-i', c.file); fl.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${c.vol},adelay=${Math.round(c.at * 1000)}|${Math.round(c.at * 1000)}[a${n}]`); n++; });
    if (sc._music) { if (sc._music.loop) args.push('-stream_loop', '-1'); args.push('-i', sc._music.file); fl.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${sc._music.vol}[a${n}]`); n++; }
    const ins = ['[0:a]', ...Array.from({ length: n - 1 }, (_, i) => `[a${i + 1}]`)].join('');
    fl.push(`${ins}amix=inputs=${n}:normalize=0:duration=first,atrim=0:${sc.dur}[out]`);
    run('ffmpeg', [...args, '-filter_complex', fl.join(';'), '-map', '[out]', '-ac', '2', '-ar', '48000', out]);
    list.push(`file '${path.resolve(out)}'`); delete sc._clips; delete sc._music;
  }
  fs.writeFileSync(path.join(work, 'aud.txt'), list.join('\n'));
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'aud.txt'), '-c:a', 'aac', '-b:a', '192k', path.join(work, 'audio.m4a')]);
  // Browser and MP4 share the same caption generator: sorted, bounded to the scene, respects sub:false.
  fs.writeFileSync(path.join(work, 'subtitles.srt'), R.captionFile(doc.scenes, 'srt'));
  // asset paths for the renderer
  const prep = { title: job.title || 'video', settings: set, doc, files, total: R.projectLength(doc) };
  prep.chunks = plan(prep, o.chunkSec || set.chunkSec);
  fs.writeFileSync(path.join(work, 'prepared.json'), JSON.stringify(prep));
  log(`prepared: ${prep.total.toFixed(1)} s, ${prep.chunks.length} render chunk(s)`);
  return prep;
}

// Split the timeline into equal frame ranges so each GitHub job stays well under its 6-hour limit (any length up to 5 h+).
export function plan(prep, chunkSec) {
  const fps = prep.settings.fps || 30, is4k = prep.settings.res === '4k';
  const maxSec = +chunkSec || (is4k ? 12 * 60 : 40 * 60); // video seconds per job (4K ≈ 3–6 fps on a free 4-core runner)
  const total = Math.round(prep.total * fps), per = Math.max(1, Math.round(maxSec * fps)), out = [];
  for (let f = 0, i = 0; f < total; f += per, i++) out.push({ id: i, f0: f, f1: Math.min(total, f + per) });
  return out;
}

// ---------------- render one chunk ----------------
export async function renderChunk(prepFile, chunkId, out, o = {}) {
  const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
  for (const f of ['/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf', path.join(HERE, 'fonts/NotoSansDevanagari-Bold.ttf')])
    if (fs.existsSync(f)) GlobalFonts.registerFromPath(f, 'Noto Sans Devanagari');
  PHOTO.setCanvas((w, h) => createCanvas(w, h));
  const prep = JSON.parse(fs.readFileSync(prepFile, 'utf8')), doc = prep.doc, set = prep.settings, fps = set.fps || 30;
  const [W, H] = size(o.res || set.res, doc.ratio), ch = prep.chunks[chunkId];
  const imgs = {}; for (const [id, f] of Object.entries(prep.files)) if (/\.(png|jpe?g|webp)$/i.test(f)) { try { imgs[id] = await loadImage(fs.readFileSync(f)); } catch (e) { log('image load failed', id); } }
  const castOf = L => L.castId ? doc.cast.find(c => c.id === L.castId) : null;
  const getImg = L => imgs[L.kind === 'char' ? (castOf(L)?.assetId || L.assetId) : L.assetId] || null;
  const getSpec = L => { const c = castOf(L); return c && c.rig && !c.useImage ? c.rig : (c && !c.assetId ? PUP.autoSpec(c.name, c.look) : null); };
  const getName = L => castOf(L)?.name || L.name;
  const starts = []; let s = 0; doc.scenes.forEach(sc => { starts.push(s); s += R.sceneLength(sc); });
  const cv = createCanvas(W, H), ctx = cv.getContext('2d');
  const crf = String(o.crf || set.crf || (W * H > 4e6 ? 20 : 19)), preset = o.preset || set.preset || (W * H > 4e6 ? 'veryfast' : 'faster');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', preset, '-tune', 'animation', '-crf', crf, '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(fps), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg exit ' + c))));
  const write = buf => new Promise(r => { if (!ff.stdin.write(buf)) ff.stdin.once('drain', r); else r(); });
  const t0 = Date.now(), N = ch.f1 - ch.f0; let si = 0; while (si < doc.scenes.length - 1 && ch.f0 / fps >= starts[si + 1]) si++;
  for (let f = ch.f0; f < ch.f1; f++) {
    const T = f / fps; while (si < doc.scenes.length - 1 && T >= starts[si + 1]) si++;
    R.drawFrame(ctx, doc.scenes, starts, T, { getImg, getName, getSpec, subtitles: set.subtitles !== false, charStyle: doc.charStyle || '', look: doc.look || '' }, (w, h) => createCanvas(w, h));
    await write(Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer));
    if ((f - ch.f0) % (fps * 5) === 0) { const el = (Date.now() - t0) / 1000, k = f - ch.f0 + 1; log(`chunk ${chunkId}: frame ${k}/${N} · ${(k / el).toFixed(1)} fps · ETA ${Math.round((N - k) / (k / el))} s`); }
  }
  ff.stdin.end(); await done;
  log(`chunk ${chunkId} done: ${N} frames ${W}x${H} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// ---------------- join chunks + audio ----------------
export function finish(work, chunkFiles, out, o = {}) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const lst = path.join(work, 'chunks.txt'); fs.writeFileSync(lst, chunkFiles.map(f => `file '${path.resolve(f)}'`).join('\n'));
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-i', path.join(work, 'audio.m4a'), '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', out]);
  const sz = fs.statSync(out).size, parts = [out];
  if (sz > (o.maxBytes || 1.9e9)) { // GitHub release assets must be < 2 GB → split into playable parts
    const d = dur(out), n = Math.ceil(sz / (o.maxBytes || 1.9e9)), seg = Math.ceil(d / n), base = out.replace(/\.mp4$/, '');
    run('ffmpeg', ['-v', 'error', '-y', '-i', out, '-c', 'copy', '-map', '0', '-f', 'segment', '-segment_time', String(seg), '-reset_timestamps', '1', base + '_part%02d.mp4']);
    parts.length = 0; fs.readdirSync(path.dirname(out)).filter(f => f.startsWith(path.basename(base) + '_part')).sort().forEach(f => parts.push(path.join(path.dirname(out), f)));
    fs.unlinkSync(out);
  }
  log('final:', parts.join(', '));
  return parts;
}
