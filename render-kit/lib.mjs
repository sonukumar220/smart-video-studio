// Smart Video Studio – server/PC render kit. Same drawing code as the website (render.js, puppet.js, bg.js),
// so the MP4 matches the editor preview. Steps: prepare (assets, Smart Awaaz / Edge-TTS Hindi voice, lip-sync, audio mix, SRT, chunk plan)
// → render (frames → ffmpeg H.264) → finish (join chunks + AAC audio → MP4).
import { createRequire } from 'module';
import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');
export const R = require(path.join(ROOT, 'render.js'));
export const PUP = require(path.join(ROOT, 'puppet.js'));
export const LIP = require(path.join(ROOT, 'lipsync.js'));
export const HV = require(path.join(ROOT, 'hindi-viseme.js'));
export const PHOTO = require(path.join(ROOT, 'photo.js')); // 📸 फ़ोटो किरदार (kind 'photo')
require(path.join(ROOT, 'bg.js'));
require(path.join(ROOT, 'bgdesi.js'));
require(path.join(ROOT, 'props.js'));   // 🧺 सामान layers (kind 'prop')
require(path.join(ROOT, 'bgmore.js'));  // 25 more देसी 2D backgrounds (bazaar, station, palace …); animals.js loads with puppet.js

export const RES = { '720': [1280, 720], '1080': [1920, 1080], '4k': [3840, 2160] };
export function size(res, ratio) { const [w, h] = RES[res] || RES['1080']; return ratio === '9:16' ? [h, w] : ratio === '1:1' ? [h, h] : [w, h]; }
const log = (...a) => console.log('[svs]', ...a);
const digest=(v)=>createHash('sha256').update(v).digest('hex');
export function renderIdentity(jobFile,settings={},chunkSec){
  const hash=createHash('sha256').update(fs.readFileSync(jobFile)).update(JSON.stringify({settings,chunkSec:chunkSec||null}));
  for(const name of ['render.js','puppet.js','volume.js','kesar-rig.js','kesar-v1.glb','moti-v1.glb','tara-v1.glb','sheru-v1.glb','motion.js','photo.js','bg.js','bgdesi.js','bgmore.js','props.js','animals.js','lipsync.js','hindi-viseme.js','gaon-art.js','painted-cast.js',...['lead','cast','more','walk','family','royal','town','village','castle','magic','f70','f71','f72','f73','f74'].map(k=>'kp-'+k+'.webp'),'palace.js','premium-human-rig.js','render-kit/lib.mjs',...['mohan','gauri','ramesh','radha','chandan','kiran','dada','dadi','raja','rani','yuva','rajakumari','vaidya','doctor','teacher','craft','musician','sage','guard','mystic'].map(k=>'premium3d-'+k+'.glb')]){
    const f=path.join(ROOT,name);if(fs.existsSync(f))hash.update(name).update(fs.readFileSync(f));
  }
  const PA=require(path.join(ROOT,'painted-cast.js'));
  const ids=JSON.parse(fs.readFileSync(jobFile,'utf8')).doc?.cast||[];
  for(const name of new Set(ids.map(c=>PA.record(c.rig?.acc?.original10)?.file).filter(Boolean))){
    const f='people-'+name+'.webp';hash.update(f).update(fs.readFileSync(path.join(ROOT,f)));
  }
  return hash.digest('hex');
}
const validGain=(n,def=1)=>Number.isFinite(Number(n))?Math.max(0,Math.min(2,Number(n))):def;
const validOffset=n=>Number.isFinite(Number(n))?Math.max(0,Number(n)):0;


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
  // Prefer the helper that also saves WordBoundary timings (out + '.words.json') for syllable lip-sync.
  const timed = ['-u', path.join(ROOT, 'render-kit', 'edge-words.py'), text, v.name || 'hi-IN-MadhurNeural', out, v.rate && v.rate !== '+0%' ? v.rate : '', v.pitch && v.pitch !== '+0Hz' ? v.pitch : ''];
  for (let i = 0; i < 4; i++) { const r = spawnSync('python3', timed, { encoding: 'utf8', env: i === 3 ? process.env : direct }); if (r.status === 0 && fs.existsSync(out) && fs.statSync(out).size > 500) return true; spawnSync('sleep', [String(1 + i * 2)]); }
  fs.rmSync(out + '.words.json', { force: true });
  for (let i = 0; i < 4; i++) { const r = spawnSync('python3', args, { encoding: 'utf8', env: i % 2 ? direct : process.env }); if (r.status === 0 && fs.existsSync(out) && fs.statSync(out).size > 500) return true; log('edge-tts retry', i + 1, (r.stderr || '').slice(-200)); spawnSync('sleep', [String(2 + i * 3)]); }
  throw new Error('Edge-TTS failed for: ' + text.slice(0, 40));
}

// 🟣 Smart Awaaz (smartawaaz.me API) — default engine; ⭐ expressive voices return WAV. Falls back to Edge-TTS.
const SA_API = 'https://sonu-awaaz.vercel.app/api';
const GEM = /^(Kore|Zephyr|Leda|Aoede|Callirrhoe|Autonoe|Despina|Erinome|Laomedeia|Achernar|Gacrux|Pulcherrima|Vindemiatrix|Sulafat|Puck|Charon|Fenrir|Orus|Enceladus|Iapetus|Umbriel|Algieba|Algenib|Rasalgethi|Alnilam|Schedar|Achird|Zubenelgenubi|Sadachbia|Sadaltager)$/;
// Female expressive voices (same list/order as tts.js GEMINI 'F' rows).
const GEM_FEMALE = /^(Kore|Zephyr|Leda|Aoede|Callirrhoe|Autonoe|Despina|Erinome|Laomedeia|Achernar|Gacrux|Pulcherrima|Vindemiatrix|Sulafat)$/;
// 🇮🇳 Hindi guarantee: Devanagari text must NEVER go to a Gemini expressive
// voice (it sometimes reads Hindi lines in English). Remap to the hi-IN
// neural voice of the same gender via Smart /tts (Edge fallback), keeping
// pitch/rate/volume. Non-Hindi text and non-Gemini voices pass through.
export function hindiVoice(text, v) {
  v = v || {};
  if (!/[\u0900-\u097F]/.test(String(text || ''))) return v;
  if (!(v.engine === 'gemini' || GEM.test(v.name || ''))) return v;
  const out = { name: GEM_FEMALE.test(v.name || '') ? 'hi-IN-SwaraNeural' : 'hi-IN-MadhurNeural' };
  if (v.pitch != null) out.pitch = v.pitch;
  if (v.rate != null) out.rate = v.rate;
  if (v.volume != null) out.volume = v.volume;
  return out;
}
async function ttsSmart(text, v, out) {
  v = hindiVoice(text, v);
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
async function ttsSuper(text, v, out) {
  const name = /^[MF][1-5]$/.test(v.name || '') ? v.name : 'M1';
  try {
    const r = await fetch(SA_API + '/supertonic', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice: name, lang: 'hi', speed: 1 }) });
    if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 500) { const f = b.slice(0, 4).toString() === 'RIFF' ? out.replace(/\.mp3$/, '.wav') : out; fs.writeFileSync(f, b); return f; } }
    log('supertonic route', r.status, '→ Smart Awaaz Hindi fallback');
  } catch (e) { log('supertonic failed → Smart Awaaz Hindi fallback', e.message); }
  return null;
}
async function voiceFile(text, v, out, engine) {
  if (engine === 'supertonic' || v.engine === 'supertonic') { const f = await ttsSuper(text, v, out); if (f) return f; }
  v = hindiVoice(text, v);
  if (engine !== 'edge') { const f = await ttsSmart(text, v, out); if (f) return f; log('Smart Awaaz failed → Edge-TTS'); }
  const g = v.engine === 'gemini' || GEM.test(v.name || '');
  tts(text, g ? { name: 'hi-IN-MadhurNeural', rate: v.rate, pitch: v.pitch } : v, out); return out;
}

// Give a generated voice line its own clip-local lip track, loudness detail and (Edge-TTS)
// word timings, so render.js aligns Hindi syllables to the actual audio instead of the scene track.
function lineSpeech(ln, file, lip, work) {
  const id = 'tts_' + digest(file).slice(0, 16);
  ln.audioId = id; ln.lip = lip; ln.audioDur = dur(file);
  try {
    const raw = run('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], { encoding: 'buffer' });
    const s = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + Math.floor(raw.length / 4) * 4));
    ln.lipDetail = LIP.detail({ numberOfChannels: 1, sampleRate: 16000, getChannelData: () => s }, id);
  } catch (e) { log('lip detail skipped', e.message.slice(0, 80)); }
  const wf = file + '.words.json';
  if (fs.existsSync(wf)) {
    try {
      const rows = HV.timeRows(JSON.parse(fs.readFileSync(wf, 'utf8')), ln.dur);
      const sync = { id, text: ln.text, rows };
      if (rows.length && R.wordTrack({ ...ln, wordSync: sync })) ln.wordSync = sync;
    } catch (e) { log('word timings skipped', e.message.slice(0, 80)); }
  }
}

function stretchScene(sc, newDur) {
  const old = sc.dur;
  sc.layers.forEach(L => {
    if (L.start + L.dur >= old - 0.06) { const od = L.dur; L.dur = +(newDur - L.start).toFixed(2); if (od > 0) { const sc2 = items => items.map(k => ({ ...k, t: +(k.t * L.dur / od).toFixed(2) })); if ((L.keys || []).length > 1) L.keys = sc2(L.keys); if (L.cues?.length) L.cues = sc2(L.cues); if (L.gripTrack?.length) L.gripTrack = sc2(L.gripTrack); if (L.angles?.length) L.angles = sc2(L.angles); for (const j of Object.values(L.joints || {})) if (Array.isArray(j) && j.length) { const scaled = sc2(j); j.splice(0,j.length,...scaled); } } }
  });
  sc.dur = +newDur.toFixed(2);
}

// ---------------- prepare ----------------
export async function prepare(jobFile, work, o = {}) {
  const job=JSON.parse(fs.readFileSync(jobFile,'utf8')),doc=job.doc,set={res:'1080',fps:30,tts:true,fit:true,subtitles:true,...(job.settings||{}),...(o.settings||{})};
  R.validateProjectDuration(doc);
  set.fps=Number(set.fps);if(!Number.isInteger(set.fps)||set.fps<1||set.fps>60)throw Error('FPS 1–60 होना चाहिए।');
  if(!Object.hasOwn(RES,set.res))throw Error('क्वालिटी 720, 1080 या 4k चुनें।');
  // Keep old prepared jobs on their original encoding profile when resumed.
  set.mobileAVC=String(set.res)==='720' && set.fps<=30;
  doc.ratio=set.ratio||doc.ratio||'16:9';if(!['16:9','9:16','1:1'].includes(doc.ratio))throw Error('अमान्य अनुपात।');
  fs.mkdirSync(work,{recursive:true});fs.mkdirSync(path.join(work,'assets'),{recursive:true});fs.mkdirSync(path.join(work,'voice'),{recursive:true});
  // Invalidate a previous completed manifest before overwriting its inputs.
  fs.rmSync(path.join(work,'prepared.json'),{force:true});
  const files={};
  for(const [id,a] of Object.entries(job.assets||{})){
    if(!/^[a-zA-Z0-9_-]{1,160}$/.test(id))throw Error('अमान्य एसेट ID: '+id);
    const f=path.join(work,'assets',id+'.'+ext(a.type));fs.writeFileSync(f,Buffer.from(a.data,'base64'));files[id]=f;
  }
  const rh = rhubarbPath(); log('lip-sync engine:', rh ? 'Rhubarb (' + rh + ')' : 'built-in analyzer');
  const castVoice = id => { const c = doc.cast.find(x => x.id === id); return (c && (c.voice || (c.rig && c.rig.voice))) || (c && c.rig ? PUP.defaultVoice(c.rig) : null) || { name: 'hi-IN-MadhurNeural' }; };
  const narrator = set.narrator || { name: 'hi-IN-MadhurNeural', rate: '-5%' };

  for (let si = 0; si < doc.scenes.length; si++) {
    const sc = doc.scenes[si]; sc.lip = {}; sc.lipAudio = null; sc._clips = [];
    const hasDubbing = (sc.lines || []).some(l => l.audioId && files[l.audioId]);
    const preserveTiming = set.timing === 'editor' || (set.timing !== 'reflow' && hasDubbing);
    const wholeVoice = !!(sc.voice && sc.voice.assetId && files[sc.voice.assetId]);
    if (wholeVoice) { // uploaded voice (e.g. smartawaaz.me MP3)
      sc.lipAudio = lipFor(files[sc.voice.assetId], work, rh).map(([t, v]) => [+(t + (validOffset(sc.voice.offset))).toFixed(3), v]);
      sc._clips.push({ file: files[sc.voice.assetId], at: validOffset(sc.voice.offset), vol: validGain(sc.voice.vol??1) });
      const d = dur(files[sc.voice.assetId]) + (validOffset(sc.voice.offset)) + 0.4; if (!preserveTiming && set.fit && d > sc.dur) stretchScene(sc, d);
    }
    // Editor playback mixes a scene voice alongside uploaded lines. Keep legacy reflow jobs'
    // whole-track precedence, but include explicit per-line dubbing when preserving the timeline.
    if ((!wholeVoice || preserveTiming) && (set.tts || hasDubbing) && (sc.lines || []).some(l => (l.text || '').trim() || (l.audioId && files[l.audioId]))) {
      let t = 0.35; const lists = {};
      for (const ln of sc.lines) {
        const own = ln.audioId && files[ln.audioId]; // voice made in the browser (🎙️) or the user's MP3 for this line
        if (!own && (!(ln.text || '').trim() || !set.tts || wholeVoice)) continue;
        const spoken=R.spoken(ln.text).trim(),voice=hindiVoice(spoken,ln.castId?castVoice(ln.castId):(ln.voice||doc.narratorVoice||narrator));
        let f=own||path.join(work,'voice','voice_'+digest(JSON.stringify([spoken,voice,set.ttsEngine||'smart'])).slice(0,32)+'.mp3');
        if(!own){
          const wv=f.replace(/\.mp3$/,'.wav');
          const cached=o.cache?[wv,f].find(q=>{try{return fs.statSync(q).size>500&&Number.isFinite(dur(q))&&dur(q)>0;}catch{return false;}}):null;
          if(cached)f=cached;else f=await voiceFile(spoken,voice,f,set.ttsEngine);
        }
        const d = dur(f);
        const start = Number(ln.start), length = Number(ln.dur);
        ln.start = preserveTiming && Number.isFinite(start) && start >= 0 ? start : +t.toFixed(2);
        ln.dur = preserveTiming && Number.isFinite(length) && length > 0 ? length : +(d + 0.05).toFixed(2);
        t = Math.max(t, ln.start + d + (set.gap ?? 0.3));
        const gain = Number(ln.vol ?? 1);
        sc._clips.push({ file: f, at: ln.start, vol: Number.isFinite(gain) ? Math.max(0, Math.min(2, gain)) : 1 });
        const local = lipFor(f, work, rh);
        if (ln.castId) (lists[ln.castId] = lists[ln.castId] || []).push(LIP.offset(local, ln.start));
        if (!own && ln.castId) lineSpeech(ln, f, local, work);
      }
      for (const k in lists) sc.lip[k] = LIP.merge(lists[k]);
      const need = t + 0.5; if (!preserveTiming && (set.fit ? Math.abs(need - sc.dur) > 0.05 : need > sc.dur)) stretchScene(sc, Math.max(need, 1.5));
    }
    if (sc.music && sc.music.assetId && files[sc.music.assetId]) sc._music = { file: files[sc.music.assetId], vol: validGain(sc.music.vol??.3,.3), loop: !!sc.music.loop };
    else if(set.music!=='off'&&sc.style==='village'&&fs.existsSync(path.join(ROOT,'marigold.mp3')))sc._music={file:path.join(ROOT,'marigold.mp3'),vol:.08,loop:true};
    log(`scene ${si + 1}/${doc.scenes.length}: ${sc.dur}s, ${sc._clips.length} voice clip(s)`);
  }
  R.validateProjectDuration(doc); // automatic reflow cannot silently exceed five hours
  // audio per scene → one AAC track. Compact mode uses lossless FLAC to limit disk use.
  const list=[],audioParts=[],musicDur={};let cumStart=0;
  for (let si = 0; si < doc.scenes.length; si++) {
    const sc = doc.scenes[si], out = path.join(work,`aud_${si}.${o.compact?'flac':'wav'}`), args = ['-v', 'error', '-y', '-f', 'lavfi', '-t', String(sc.dur), '-i', 'anullsrc=r=48000:cl=stereo'];
    const fl = []; let n = 1; const voiceLabels=[];
    sc._clips.forEach(c => { args.push('-i', c.file); fl.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${c.vol},adelay=${Math.round(c.at * 1000)}|${Math.round(c.at * 1000)}[a${n}]`); voiceLabels.push(`[a${n}]`); n++; });
    let musicLabel=null;
    if (sc._music) { if (sc._music.loop) args.push('-stream_loop', '-1'); args.push('-i', sc._music.file);
      // Continuous bed: offset into the looped track by elapsed story time so music
      // does not restart at every scene (Drive-style long-form), with soft edges.
      let off=0; if(sc._music.loop){ musicDur[sc._music.file]??=dur(sc._music.file); if(musicDur[sc._music.file]>0)off=+(cumStart%musicDur[sc._music.file]).toFixed(3); }
      fl.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start=${off}:end=${(off+sc.dur).toFixed(3)},asetpts=PTS-STARTPTS,volume=${sc._music.vol},afade=t=in:st=0:d=0.4,afade=t=out:st=${Math.max(0,sc.dur-0.4).toFixed(3)}:d=0.4[mus]`); musicLabel='[mus]'; n++; }
    if(musicLabel&&voiceLabels.length){ // duck music under dialogue
      fl.push(`${voiceLabels.join('')}amix=inputs=${voiceLabels.length}:normalize=0:duration=longest,asplit=2[voice][side]`);
      fl.push(`[mus][side]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[duck]`);
      fl.push(`[0:a][voice][duck]amix=inputs=3:normalize=0:duration=first,atrim=0:${sc.dur}[out]`);
    } else {
      const ins = ['[0:a]', ...voiceLabels, ...(musicLabel?[musicLabel]:[])].join('');
      fl.push(`${ins}amix=inputs=${1+voiceLabels.length+(musicLabel?1:0)}:normalize=0:duration=first,atrim=0:${sc.dur}[out]`);
    }
    run('ffmpeg', [...args, '-filter_complex', fl.join(';'), '-map', '[out]', '-ac', '2', '-ar', '48000', out]);
    list.push(`file '${path.resolve(out).replace(/'/g,"'\\''")}'`);audioParts.push(out);delete sc._clips;delete sc._music;cumStart+=sc.dur;
  }
  fs.writeFileSync(path.join(work, 'aud.txt'), list.join('\n'));
  const audioTmp=path.join(work,'audio.partial.m4a');
  run('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',path.join(work,'aud.txt'),'-c:a','aac','-b:a','192k',audioTmp]);
  fs.renameSync(audioTmp,path.join(work,'audio.m4a'));
  if(o.compact){
    for(const f of audioParts)fs.rmSync(f,{force:true});
    // Keep the original job and content-keyed voice cache; render workers only need image assets and final mixed audio.
    for(const [id,f] of Object.entries(files))if(!/\.(png|jpe?g|webp)$/i.test(f)){fs.rmSync(f,{force:true});delete files[id];}
    for(const name of fs.readdirSync(work))if(/^lip_.*\.wav$/.test(name))fs.rmSync(path.join(work,name),{force:true});
  }
  // Browser and MP4 share the same caption generator: sorted, bounded to the scene, respects sub:false.
  fs.writeFileSync(path.join(work, 'subtitles.srt'), R.captionFile(doc.scenes, 'srt'));
  // asset paths for the renderer
  const prep={title:job.title||'video',identity:o.identity||null,settings:set,doc,files,total:R.projectLength(doc)};
  prep.chunks = plan(prep, o.chunkSec || set.chunkSec);
  fs.writeFileSync(path.join(work,'prepared.partial.json'),JSON.stringify(prep));fs.renameSync(path.join(work,'prepared.partial.json'),path.join(work,'prepared.json'));
  log(`prepared: ${prep.total.toFixed(1)} s, ${prep.chunks.length} render chunk(s)`);
  return prep;
}

// Small independent ranges avoid risking an entire long project on one encoder.
// 5h / 120s = 150 chunks at the heaviest default; custom local chunk length is allowed.
export function plan(prep,chunkSec){
  const fps=Number(prep.settings.fps||30),totalSec=Number(prep.total);
  if(!Number.isInteger(fps)||fps<1||fps>60||!Number.isFinite(totalSec)||totalSec<=0||totalSec>R.MAX_PROJECT_SECONDS+.00001)throw Error('अमान्य रेंडर अवधि / FPS।');
  const volume=prep.doc?.charStyle==='volume'||prep.doc?.cast?.some(c=>c.rig?.style==='volume')||prep.doc?.scenes?.some(sc=>sc.charStyle==='volume'||sc.layers?.some(l=>l.useRig));
  const is4k=prep.settings.res==='4k',defaultSec=volume?(is4k?120:180):(is4k?180:300);
  const maxSec=chunkSec==null?defaultSec:Number(chunkSec);
  if(!Number.isFinite(maxSec)||maxSec<=0)throw Error('chunk-sec सकारात्मक होना चाहिए।');
  const total=Math.round(totalSec*fps),per=Math.max(1,Math.round(maxSec*fps)),out=[];
  if(Math.ceil(total/per)>18000)throw Error('बहुत छोटे रेंडर हिस्से। chunk-sec बढ़ाएँ।');
  const scenes=prep.doc?.scenes||[],edges=[]
  if(scenes.some(s=>s.chapter!=null)){
    const {starts}=R.timelineStarts(scenes)
    for(let i=1;i<scenes.length;i++)if(scenes[i].chapter!==scenes[i-1].chapter){
      const f=Math.round(starts[i]*fps)
      if(f>0&&f<total&&f!==edges.at(-1))edges.push(f)
    }
  }
  for(let f=0,i=0,j=0;f<total;i++){
    while(j<edges.length&&edges[j]<=f)j++
    const end=Math.min(total,f+per,edges[j]??total)
    out.push({id:i,f0:f,f1:end});f=end
  }
  return out;
}
export function validChunk(file,chunk,settings,ratio){
  try{
    const [w,h]=size(settings.res,ratio);
    const q=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=codec_name,width,height,nb_frames,profile,pix_fmt,level,has_b_frames,avg_frame_rate','-of','json',file])).streams[0];
    if(settings.mobileAVC&&String(settings.res)==='720'&&settings.fps<=30){
      const [num,den]=String(q?.avg_frame_rate).split('/').map(Number);
      if(!['Baseline','Constrained Baseline'].includes(q?.profile)||q.level!==31||
         q.pix_fmt!=='yuv420p'||q.has_b_frames!==0||!(den>0)||num!==settings.fps*den)return false;
    }
    return q?.codec_name==='h264'&&q.width===w&&q.height===h&&Number(q.nb_frames)===chunk.f1-chunk.f0;
  }catch{return false;}
}
export function resumablePrepared(work,identity){
  try{const p=JSON.parse(fs.readFileSync(path.join(work,'prepared.json'),'utf8'));
    if(p.identity!==identity||!fs.existsSync(path.join(work,'audio.m4a'))||!fs.existsSync(path.join(work,'subtitles.srt')))return null;
    const length=dur(path.join(work,'audio.m4a'));if(!Number.isFinite(length)||Math.abs(length-p.total)>.25)return null;
    if(!Array.isArray(p.chunks)||!p.chunks.length||p.chunks[0].f0!==0||p.chunks.at(-1).f1!==Math.round(p.total*p.settings.fps)||p.chunks.some((c,i)=>c.id!==i||c.f1<=c.f0||(i>0&&c.f0!==p.chunks[i-1].f1)))return null;
    if(Object.values(p.files).some(f=>/\.(png|jpe?g|webp)$/i.test(f)&&!fs.existsSync(f)))return null;
    return p;
  }catch{return null;}
}

// ---------------- render one chunk ----------------
export async function renderChunk(prepFile, chunkId, out, o = {}) {
  const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
  for (const f of ['/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf', path.join(HERE, 'fonts/NotoSansDevanagari-Bold.ttf')])
    if (fs.existsSync(f)) GlobalFonts.registerFromPath(f, 'Noto Sans Devanagari');
  PHOTO.setCanvas((w, h) => createCanvas(w, h));
  const prep = JSON.parse(fs.readFileSync(prepFile, 'utf8')), doc = prep.doc, set = prep.settings, fps = set.fps || 30;
  const [W,H]=size(o.res||set.res,doc.ratio),ch=prep.chunks[chunkId];
  if(!ch||ch.f1<=ch.f0)throw Error('रेंडर हिस्सा नहीं मिला: '+chunkId);
  const {starts}=R.timelineStarts(doc.scenes),first=R.sceneIndexAt(starts,ch.f0/fps),last=R.sceneIndexAt(starts,(ch.f1-1)/fps);
  const castMap=new Map(doc.cast.map(c=>[c.id,c])),needed=new Set();
  for(const scene of doc.scenes.slice(Math.max(0,first-1),last+1))for(const L of scene.layers||[]){
    if(L.assetId)needed.add(L.assetId);const c=castMap.get(L.castId);
    if(c?.assetId&&(c.useImage||c.rig?.atlas||!c.rig))needed.add(c.assetId);
  }
  const imgs={};for(const id of needed){const f=prep.files[id];if(!f||!/\.(png|jpe?g|webp)$/i.test(f))continue;
    try{imgs[id]=await loadImage(fs.readFileSync(f));}catch(e){throw Error('चित्र लोड नहीं हुआ: '+id+' ('+e.message+')');}
  }
  // Painted village characters: same sheets/mouth as website (gaon-art.js)
  const gaonBg=[...new Set(doc.scenes.flatMap(sc=>(sc.layers||[]).map(L=>L.proc).filter(x=>/^gaon_v1_\d+$/.test(x||'')).map(x=>+x.slice(8))))];
  if(gaonBg.length||doc.cast.some(c=>Number.isInteger(c.rig?.gaonInk))){
    const GA=require(path.join(ROOT,'gaon-art.js')),sheets=[];
    for(const [n,name] of GA.SHEET_NAMES.entries()){
      const im=await loadImage(fs.readFileSync(path.join(ROOT,'kp-'+name+'.webp')));
      const cv2=createCanvas(im.width,im.height),c2=cv2.getContext('2d');c2.drawImage(im,0,0);
      const px=c2.getImageData(0,0,cv2.width,cv2.height),d=px.data;
      for(let k=0;k<d.length;k+=4){const mx=Math.max(d[k],d[k+2]),spill=d[k+1]-mx;
        if(spill>32){d[k+3]=Math.max(0,255-(spill-32)*2.45);d[k+1]=mx+9}}
      c2.putImageData(px,0,0);sheets[n]=cv2;
    }
    GA.install(PUP,sheets);
    if(gaonBg.length){const maps=[],home=await loadImage(fs.readFileSync(path.join(ROOT,'kp-home.webp')));for(const f of GA.BG_MAPS)maps.push(await loadImage(fs.readFileSync(path.join(ROOT,f))));const BG=require(path.join(ROOT,'bg.js'));for(const i of gaonBg)BG.SCENES['gaon_v1_'+i]=()=>[{d:0,draw:c=>GA.paintBg(c,i,BG.DW,BG.DH,maps,home)}];}
  }
  // Load only sheets used in these chapters; reuse the exact browser painter.
  const PA=require(path.join(ROOT,'painted-cast.js')),painted=new Map(),paintedSheets=new Map();
  const paintedCast=new Set(doc.scenes.slice(Math.max(0,first-1),last+1).flatMap(sc=>(sc.layers||[]).map(L=>L.castId).filter(Boolean)));
  for(const c of doc.cast){if(!paintedCast.has(c.id))continue;const id=c.rig?.acc?.original10,o=PA.record(id);if(!o)continue;
    if(!paintedSheets.has(o.file))paintedSheets.set(o.file,await loadImage(fs.readFileSync(path.join(ROOT,'people-'+o.file+'.webp'))));
    painted.set(id,{o,p:paintedSheets.get(o.file)});
  }
  const castOf=L=>castMap.get(L.castId)||null;
  const getImg = L => imgs[L.kind === 'char' ? (castOf(L)?.assetId || L.assetId) : L.assetId] || null;
  const getSpec = L => { const c = castOf(L); return c && c.rig && !c.useImage ? c.rig : (c && !c.assetId ? PUP.autoSpec(c.name, c.look) : null); };
  const getName = L => castOf(L)?.name || L.name;
  const cv = createCanvas(W, H), ctx = cv.getContext('2d');
  const crf = String(o.crf || set.crf || (W * H > 4e6 ? 20 : 19)), preset = o.preset || set.preset || (W * H > 4e6 ? 'veryfast' : 'faster');
  fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});const temp=out+'.partial.mp4';
  const mobile=set.mobileAVC&&String(o.res||set.res)==='720'&&fps<=30;
  const avc=mobile?['-profile:v','baseline','-level:v','3.1','-bf','0','-refs','1',
    '-maxrate','3800k','-bufsize','4800k','-tag:v','avc1']:['-profile:v','high'];
  const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',String(fps),'-i','-',
    '-c:v','libx264','-preset',preset,'-tune','animation','-crf',crf,'-pix_fmt','yuv420p',...avc,'-r',String(fps),'-g',String(mobile?fps:fps*2),'-movflags','+faststart',temp],{stdio:['pipe','inherit','inherit']});
  let pipeError;ff.stdin.on('error',e=>{pipeError=e;});
  const done=new Promise((resolve,reject)=>{ff.once('error',reject);ff.once('close',c=>c===0?resolve():reject(Error('ffmpeg exit '+c)));});done.catch(()=>{});
  const write=async buf=>{if(pipeError)throw pipeError;if(!ff.stdin.write(buf))await Promise.race([once(ff.stdin,'drain'),done.then(()=>{throw Error('Encoder ended before all frames');})]);};
  const t0=Date.now(),N=ch.f1-ch.f0;
  const beforePaintedDraw=PUP.draw;
  if(painted.size)PUP.draw=function(c,spec,st){
    const a=painted.get(spec?.acc?.original10);
    if(a&&PA.drawWithPose(PUP,c,a.o,a.p,spec,st))return;
    return beforePaintedDraw.call(PUP,c,spec,st);
  };
  try{
    for(let f=ch.f0;f<ch.f1;f++){
      const T=f/fps;
      if(o.onFrame&&((f-ch.f0)%Math.max(1,Math.floor(fps/2))===0||f+1===ch.f1))await o.onFrame(f,R.sceneIndexAt(starts,T));
      R.drawFrame(ctx,doc.scenes,starts,T,{getImg,getName,getSpec,subtitles:set.subtitles!==false&&doc.subtitles!==false,charStyle:doc.charStyle||'',look:doc.look||''},(w,h)=>createCanvas(w,h));
      await write(Buffer.from(ctx.getImageData(0,0,W,H).data.buffer));
      if((f-ch.f0)%(fps*5)===0){const el=(Date.now()-t0)/1000,k=f-ch.f0+1;log(`chunk ${chunkId}: frame ${k}/${N} · ${(k/Math.max(.01,el)).toFixed(1)} fps · ETA ${Math.round((N-k)*el/k)} s`);}
    }
    ff.stdin.end();await done;
    if(!validChunk(temp,ch,{...set,res:o.res||set.res},doc.ratio))throw Error('रेंडर हिस्से का फ़्रेम/रिज़ॉल्यूशन सत्यापन असफल: '+chunkId);
    fs.renameSync(temp,out);
  }catch(err){try{ff.stdin.destroy();ff.kill();}catch{}await done.catch(()=>{});throw err;}
  finally{PUP.draw=beforePaintedDraw;fs.rmSync(temp,{force:true});}
  log(`chunk ${chunkId} done: ${N} frames ${W}x${H} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

// ---------------- join chunks + audio ----------------
export function finish(work, chunkFiles, out, o = {}) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const prep=JSON.parse(fs.readFileSync(path.join(work,'prepared.json'),'utf8'));
  if(chunkFiles.length!==prep.chunks.length)throw Error('अधूरे रेंडर हिस्से: '+chunkFiles.length+'/'+prep.chunks.length);
  chunkFiles.forEach((f,i)=>{if(!validChunk(f,prep.chunks[i],prep.settings,prep.doc.ratio))throw Error('गलत/अधूरा हिस्सा: '+i);});
  const lst=path.join(work,'chunks.txt');fs.writeFileSync(lst,chunkFiles.map(f=>`file '${path.resolve(f).replace(/'/g,"'\\''")}'`).join('\n'));

  // Audio follows the editor timeline; picture count is rounded to its nearest frame.
  // -shortest can silently drop the last encoded picture (even with no B-frames).
  // Keep both validated streams, allowing at most a frame plus one AAC packet of rounding.
  const temp=out+'.partial.mp4',endFrame=prep.chunks.at(-1).f1;
  try {
    run('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',lst,'-i',path.join(work,'audio.m4a'),'-map','0:v','-map','1:a','-c','copy','-movflags','+faststart',temp]);
    const streams=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_type,codec_name,duration','-of','json',temp])).streams;
    const video=streams.find(s=>s.codec_type==='video'),audio=streams.find(s=>s.codec_type==='audio');
    const vd=Number(video?.duration),ad=Number(audio?.duration),tolerance=1/prep.settings.fps+.025;
    if(!validChunk(temp,{f0:0,f1:endFrame},prep.settings,prep.doc.ratio)||
       audio?.codec_name!=='aac'||!Number.isFinite(ad)||!Number.isFinite(vd)||
       Math.abs(ad-vd)>tolerance||Math.abs(vd-endFrame/prep.settings.fps)>.025)
      throw Error('अंतिम MP4 के फ़्रेम या आवाज़ का समय मेल नहीं खाता; सुरक्षित हिस्से उपलब्ध हैं।');
    fs.renameSync(temp,out);
  } catch(e) {fs.rmSync(temp,{force:true});throw e;}
  const sz=fs.statSync(out).size,parts=[out],limit=o.maxBytes??1.9e9;
  if(!Number.isFinite(limit)||limit<=0)throw Error('अमान्य रिलीज़ आकार सीमा।');
  if(o.split!==false&&sz>=limit){ // GitHub release assets must each be safely below 2 GiB.
    const d=dur(out),n=Math.ceil(sz/limit),base=out.replace(/\.mp4$/,''),splitList=path.join(work,'finished-parts.txt');
    let segmentSec=Math.max(.05,d/Math.max(2,n)*.92),ok=false;
    for(let attempt=0;attempt<6;attempt++){
      run('ffmpeg',['-v','error','-y','-i',out,'-c','copy','-map','0','-f','segment','-segment_time',String(segmentSec),'-segment_time_delta',String(.5/prep.settings.fps),'-reset_timestamps','1','-segment_list',splitList,'-segment_list_type','flat',base+'_part%03d.mp4']);
      parts.length=0;
      for(const f of fs.readFileSync(splitList,'utf8').trim().split(/\r?\n/).filter(Boolean))parts.push(path.isAbsolute(f)?f:path.join(path.dirname(out),path.basename(f)));
      if(parts.length>1&&parts.every(f=>fs.existsSync(f)&&fs.statSync(f).size>0&&fs.statSync(f).size<limit)){ok=true;break;}
      // Remove only the parts generated by this attempt; the complete MP4 remains available.
      for(const f of parts)fs.rmSync(f,{force:true});
      segmentSec=Math.max(.05,segmentSec*.62);
    }
    if(!ok)throw Error('सुरक्षित आकार सीमा में वीडियो विभाजित नहीं हुआ। पूरा MP4 सुरक्षित है; छोटे अध्याय बनाएँ।');
    fs.unlinkSync(out);
  }
  log('final:', parts.join(', '));
  return parts;
}
