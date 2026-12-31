// Supertonic 3 core (ported from supertone-inc/supertonic web/helper.js, MIT) — environment-agnostic: pass `ort`.
const LANGS = ['en','ko','ja','ar','bg','cs','da','de','el','es','et','fi','fr','hi','hr','hu','id','it','lt','lv','nl','pl','pt','ro','ru','sk','sl','sv','tr','uk','vi','na'];

function preprocess(text, lang) {
  text = text.normalize('NFKD');
  text = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu, '');
  const rep = {'–':'-','‑':'-','—':'-','_':' ','\u201C':'"','\u201D':'"','\u2018':"'",'\u2019':"'",'´':"'",'`':"'",'[':' ',']':' ','|':' ','/':' ','#':' ','→':' ','←':' '};
  for (const [k, v] of Object.entries(rep)) text = text.replaceAll(k, v);
  text = text.replace(/[♥☆♡©\\]/g, '');
  text = text.replaceAll('@', ' at ');
  text = text.replace(/ ,/g, ',').replace(/ \./g, '.').replace(/ !/g, '!').replace(/ \?/g, '?').replace(/ ;/g, ';').replace(/ :/g, ':').replace(/ '/g, "'");
  while (text.includes('""')) text = text.replace('""', '"');
  while (text.includes("''")) text = text.replace("''", "'");
  text = text.replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(text)) text += '.';
  if (!LANGS.includes(lang)) throw new Error('bad lang ' + lang);
  return `<${lang}>${text}</${lang}>`;
}

// Split long Hindi/English text into chunks (<= maxLen) on sentence ends incl. danda.
function chunkText(text, maxLen = 250) {
  const out = [];
  const paras = text.replace(/\r/g, '').split(/\n+/).map(p => p.trim()).filter(Boolean);
  for (const p of paras) {
    const sents = p.split(/(?<=[।॥.!?])\s+/).filter(Boolean);
    let cur = '';
    const pushLong = (s) => {
      while (s.length > maxLen) {
        let k = s.lastIndexOf(',', maxLen); if (k < maxLen / 3) k = s.lastIndexOf(' ', maxLen); if (k < maxLen / 3) k = maxLen;
        out.push(s.slice(0, k + 1).trim()); s = s.slice(k + 1).trim();
      }
      return s;
    };
    for (let s of sents) {
      if (s.length > maxLen) { if (cur) { out.push(cur); cur = ''; } s = pushLong(s); if (!s) continue; }
      if ((cur ? cur.length + 1 : 0) + s.length <= maxLen) cur = cur ? cur + ' ' + s : s; else { if (cur) out.push(cur); cur = s; }
    }
    if (cur) out.push(cur);
  }
  return out.filter(x => /[\p{L}\p{N}]/u.test(x));
}

class Supertonic {
  constructor(ort, cfg, indexer, sess) { this.ort = ort; this.cfg = cfg; this.indexer = indexer; this.s = sess; this.sr = cfg.ae.sample_rate; }

  static async create(ort, files, opts) {
    // files: {cfg, indexer, dp, enc, vec, voc} where onnx entries are Uint8Array
    const mk = (b) => ort.InferenceSession.create(b, opts);
    const dp = await mk(files.dp), enc = await mk(files.enc), vec = await mk(files.vec), voc = await mk(files.voc);
    return new Supertonic(ort, files.cfg, files.indexer, { dp, enc, vec, voc });
  }

  style(json) {
    const T = this.ort.Tensor;
    const t = json.style_ttl, d = json.style_dp;
    return { ttl: new T('float32', Float32Array.from(t.data.flat(Infinity)), t.dims), dp: new T('float32', Float32Array.from(d.data.flat(Infinity)), d.dims) };
  }

  async infer(text, lang, style, steps = 8, speed = 1.05, onStep = null) {
    const T = this.ort.Tensor;
    const s = preprocess(text, lang);
    const L = s.length;
    const ids = new BigInt64Array(L);
    for (let j = 0; j < L; j++) { const c = s.codePointAt(j); ids[j] = BigInt(c < this.indexer.length ? this.indexer[c] : -1); }
    const idsT = new T('int64', ids, [1, L]);
    const maskT = new T('float32', new Float32Array(L).fill(1), [1, 1, L]);
    const dpo = await this.s.dp.run({ text_ids: idsT, style_dp: style.dp, text_mask: maskT });
    const dur = dpo.duration.data[0] / speed;
    const eo = await this.s.enc.run({ text_ids: idsT, style_ttl: style.ttl, text_mask: maskT });
    const cs = this.cfg.ae.base_chunk_size * this.cfg.ttl.chunk_compress_factor;
    const wavLen = Math.floor(dur * this.sr);
    const latLen = Math.floor((wavLen + cs - 1) / cs);
    const dim = this.cfg.ttl.latent_dim * this.cfg.ttl.chunk_compress_factor;
    let xt = new Float32Array(dim * latLen);
    for (let i = 0; i < xt.length; i++) { const u1 = Math.max(1e-4, Math.random()), u2 = Math.random(); xt[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); }
    const lmT = new T('float32', new Float32Array(latLen).fill(1), [1, 1, latLen]);
    const totT = new T('float32', new Float32Array([steps]), [1]);
    for (let st = 0; st < steps; st++) {
      if (onStep) onStep(st + 1, steps);
      const out = await this.s.vec.run({ noisy_latent: new T('float32', xt, [1, dim, latLen]), text_emb: eo.text_emb, style_ttl: style.ttl, latent_mask: lmT, text_mask: maskT, current_step: new T('float32', new Float32Array([st]), [1]), total_step: totT });
      xt = Float32Array.from(out.denoised_latent.data);
    }
    const vo = await this.s.voc.run({ latent: new T('float32', xt, [1, dim, latLen]) });
    const w = vo.wav_tts.data;
    return w.length > wavLen && wavLen > 0 ? w.slice(0, wavLen) : w;
  }
}

function toInt16(f32) { const o = new Int16Array(f32.length); for (let i = 0; i < f32.length; i++) { const v = Math.max(-1, Math.min(1, f32[i])); o[i] = v < 0 ? v * 32768 : v * 32767; } return o; }

// ---- Browser loader (same route as smartawaaz.me Supertonic tab: ONNX in visitor browser, model from HuggingFace, cached) ----
const BASE='https://huggingface.co/Supertone/supertonic-3/resolve/724fb5abbf5502583fb520898d45929e62f02c0b/';
const CACHE='supertonic3-724fb5a';
let TTS=null,LOADP=null;const STY={};
function progress(msg){try{let el=document.getElementById('svs-super-progress');if(!el){el=document.createElement('div');el.id='svs-super-progress';el.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;background:#123;color:#fff;padding:10px 16px;border-radius:12px;font:14px system-ui;max-width:92vw;text-align:center;box-shadow:0 4px 20px #0006';document.body.appendChild(el);}el.textContent=msg;el.style.display=msg?'block':'none';}catch(e){}}
async function getBuf(path,onProg){const url=BASE+path;let c=null;try{c=await caches.open(CACHE);const hit=await c.match(url);if(hit)return new Uint8Array(await hit.arrayBuffer());}catch(e){}
 const r=await fetch(url);if(!r.ok)throw new Error('Supertonic model download nahi hua ('+r.status+')');
 const total=+r.headers.get('content-length')||0,rd=r.body.getReader();let got=0,b=new Uint8Array(total||1<<20);
 for(;;){const{done,value}=await rd.read();if(done)break;if(got+value.length>b.length){const nb=new Uint8Array(Math.max(b.length*2,got+value.length));nb.set(b.subarray(0,got));b=nb;}b.set(value,got);got+=value.length;onProg&&onProg(got,total);}
 if(got!==b.length)b=b.slice(0,got);try{c&&await c.put(url,new Response(b,{headers:{'content-type':'application/octet-stream'}}));}catch(e){}return b;}
const getJson=async p=>JSON.parse(new TextDecoder().decode(await getBuf(p)));
async function load(onProgress){if(TTS)return TTS;if(LOADP)return LOADP;
 LOADP=(async()=>{const say=t=>{progress(t);onProgress&&onProgress(t);};
  const ort=await import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.webgpu.min.mjs');
  ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
  ort.env.wasm.numThreads=(self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1);
  const files=[['dp','onnx/duration_predictor.onnx',4],['enc','onnx/text_encoder.onnx',36],['vec','onnx/vector_estimator.onnx',257],['voc','onnx/vocoder.onnx',102]];
  const totalMB=399;let doneMB=0;const f={};f.cfg=await getJson('onnx/tts.json');f.indexer=await getJson('onnx/unicode_indexer.json');
  for(const[k,p,sz]of files){f[k]=await getBuf(p,(g)=>{const pc=Math.round((doneMB+g/1048576)*100/totalMB);say('🎵 Supertonic model download ho raha hai… '+pc+'% · sirf pehli baar (~400 MB, Wi-Fi behtar)');});doneMB+=sz;}
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}
  say('🎵 Supertonic model chalu ho raha hai…');
  try{if(!navigator.gpu)throw 0;TTS=await Supertonic.create(ort,f,{executionProviders:['webgpu'],graphOptimizationLevel:'all'});}
  catch(e){TTS=await Supertonic.create(ort,f,{executionProviders:['wasm'],graphOptimizationLevel:'all'});}
  progress('');return TTS;})();
 try{return await LOADP;}catch(e){LOADP=null;progress('');throw e;}}
function wavBytes(i16,sr){const b=new ArrayBuffer(44+i16.length*2),v=new DataView(b),ws=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
 ws(0,'RIFF');v.setUint32(4,36+i16.length*2,true);ws(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,i16.length*2,true);
 new Int16Array(b,44).set(i16);return new Uint8Array(b);}
export async function synthSupertonic(text,voice='M1',speed=1.05,onProgress){
 const tts=await load(onProgress);
 if(!STY[voice])STY[voice]=tts.style(await getJson('voice_styles/'+voice+'.json'));
 const parts=chunkText(String(text||''),250);if(!parts.length)throw new Error('Supertonic: text khali hai');
 const gap=new Int16Array(Math.floor(0.2*tts.sr)),seq=[];let total=0;
 for(let i=0;i<parts.length;i++){const msg='🎵 Supertonic awaaz ban rahi hai… '+(i+1)+'/'+parts.length;progress(msg);onProgress&&onProgress(msg);
  const pcm=toInt16(await tts.infer(parts[i],'hi',STY[voice],8,Math.max(.7,Math.min(1.4,speed||1.05))));
  // trim leading/trailing silence (keep 40ms)
  let a=0,z=pcm.length-1;while(a<z&&Math.abs(pcm[a])<300)a++;while(z>a&&Math.abs(pcm[z])<300)z--;
  const pad=Math.floor(.04*tts.sr),cut=pcm.subarray(Math.max(0,a-pad),Math.min(pcm.length,z+pad));
  seq.push(cut);total+=cut.length;if(i<parts.length-1){seq.push(gap);total+=gap.length;}}
 const all=new Int16Array(total);let o=0;for(const s of seq){all.set(s,o);o+=s.length;}
 progress('');return{wav:wavBytes(all,tts.sr),dur:total/tts.sr,sampleRate:tts.sr};}
export const _core={preprocess,chunkText,toInt16,wavBytes};
