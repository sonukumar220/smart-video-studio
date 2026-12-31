// node tests/tts.test.js — 🎙️ browser voice (Edge-TTS client), auto-timing, per-character lip tracks
// SVS_LIVE=1 node tests/tts.test.js  → also makes real Hindi clips via Smart Awaaz (+ Edge-TTS if reachable) (needs internet + `npm i ws` in render-kit or globally)
const assert = require('assert');
const T = require('../tts.js'), LS = require('../lipsync.js');
const realFetch = global.fetch; let n = 0; const ok = (c, m) => { assert(c, m); n++; };

(async () => {
  // SSML: escaping + voice name + prosody
  const x = T.ssml(`राम & "श्याम" <चलो>`, { name: 'hi-IN-SwaraNeural', pitch: '+20Hz', rate: '-10%' });
  ok(x.includes('Microsoft Server Speech Text to Speech Voice (hi-IN, SwaraNeural)'), 'voice name in SSML');
  ok(x.includes('राम &amp; &quot;श्याम&quot; &lt;चलो&gt;') && !x.includes('<चलो>'), 'xml escaped');
  ok(x.includes("pitch='+20Hz'") && x.includes("rate='-10%'"), 'prosody');
  ok(T.normVoice({ name: 'bad voice', pitch: '999', rate: 'x' }).name === 'hi-IN-MadhurNeural' && T.normVoice({ pitch: '999' }).pitch === '+100Hz' && T.normVoice({ rate: 'x' }).rate === '+0%', 'voice sanitised + clamped');
  ok(T.normVoice(null).rate === '-5%', 'narrator default');
  ok(T.VOICES.some(v => v[0] === 'hi-IN-MadhurNeural') && T.VOICES.some(v => v[0] === 'hi-IN-SwaraNeural'), 'Hindi voices listed');
  ok(Object.keys(T.PRESETS).length >= 8 && T.PRESETS.ghost.pitch.startsWith('-'), 'voice presets');
  // chunking long text at Hindi sentence ends
  const long = Array.from({ length: 60 }, (_, i) => `यह वाक्य नंबर ${i} है।`).join(' ');
  const ch = T.chunks(long, 200);
  ok(ch.length > 3 && ch.every(c => c.length <= 200) && ch.join(' ').replace(/\s+/g, ' ') === T.clean(long), 'chunks keep all text, ≤ max');
  ok(T.chunks('  ').length === 0 && T.chunks('छोटा').length === 1, 'empty / short');
  // Sec-MS-GEC = SHA-256(ticks rounded to 5 min + token), checked against Python hashlib
  ok(await T.secMsGec(1766580000 * 1000 + 123) === '03AC68A4A576DA91977BA0898C3DC9512CB3EC22D981D910E140E29DC261682A', 'Sec-MS-GEC matches reference');
  ok(await T.secMsGec(1766580000 * 1000) === await T.secMsGec((1766580000 + 200) * 1000), 'same 5-minute window');
  const u = await T.wsUrl();
  ok(/^wss:\/\/.+Ocp-Apim-Subscription-Key=.+&ConnectionId=[0-9a-f]{32}&Sec-MS-GEC=[0-9A-F]{64}&Sec-MS-GEC-Version=1-/.test(u), 'ws url shape');
  // frames
  const head = 'X-RequestId:1\r\nContent-Type:audio/mpeg\r\nPath:audio\r\n', hb = Buffer.from(head);
  const frame = new Uint8Array(Buffer.concat([Buffer.from([hb.length >> 8, hb.length & 255]), hb, Buffer.from([1, 2, 3, 4])]));
  ok(Array.from(T.parseBinary(frame)).join() === '1,2,3,4', 'binary audio frame parsed');
  ok(T.parseText('X-RequestId:1\r\nPath:turn.end\r\n\r\n{}').path === 'turn.end', 'text frame path');
  const meta = JSON.stringify({ Metadata: [{ Type: 'WordBoundary', Data: { Offset: 5000000, Duration: 3000000, text: { Text: 'राम' } } }, { Type: 'SessionEnd', Data: {} }] });
  ok(JSON.stringify(T.wordsFromMeta(meta)) === JSON.stringify([{ t: 0.5, d: 0.3, w: 'राम' }]), 'word boundaries (karaoke timing)');

  // full protocol against a fake WebSocket server (offline)
  const sent = [];
  class FakeWS {
    constructor(url) { this.url = url; setTimeout(() => this.onopen && this.onopen(), 1); }
    send(m) {
      sent.push(m);
      if (/Path:ssml/.test(m)) setTimeout(() => {
        this.onmessage({ data: 'X-RequestId:1\r\nPath:turn.start\r\n\r\n{}' });
        this.onmessage({ data: 'X-RequestId:1\r\nPath:audio.metadata\r\n\r\n' + meta });
        const audio = new Uint8Array(6000).fill(7), f = new Uint8Array(frame.length - 4 + audio.length); f.set(frame.subarray(0, frame.length - 4)); f.set(audio, frame.length - 4);
        this.onmessage({ data: f.buffer });
        this.onmessage({ data: 'X-RequestId:1\r\nPath:turn.end\r\n\r\n{}' });
      }, 2);
    }
    close() {}
  }
  const r = await T.synth('नमस्ते दोस्तों।', { name: 'hi-IN-SwaraNeural' }, { WS: FakeWS, engine: 'edge' });
  ok(r.bytes.length === 6000 && Math.abs(r.dur - 1) < 1e-9, 'audio assembled, CBR duration = 1 s');
  ok(r.words.length === 1 && r.words[0].w === 'राम', 'words returned');
  ok(/Path:speech.config/.test(sent[0]) && /audio-24khz-48kbitrate-mono-mp3/.test(sent[0]) && /Path:ssml/.test(sent[1]) && /SwaraNeural/.test(sent[1]), 'config + ssml sent');
  // long text → several requests, word times shifted by previous audio length
  sent.length = 0;
  const r2 = await T.synth(long, null, { WS: FakeWS, engine: 'edge' });
  const nReq = sent.filter(m => /Path:ssml/.test(m)).length;
  ok(nReq === T.chunks(long).length && r2.words.length === nReq && r2.words[1].t > r2.words[0].t, 'multi-chunk synth with shifted word times');
  // failure → clear Hindi error, worker tried first
  class DeadWS { constructor() { setTimeout(() => this.onerror({ message: '403' }), 1); } close() {} send() {} }
  global.fetch = async () => ({ ok: false, status: 502 });
  await assert.rejects(T.synth('नमस्ते', null, { WS: DeadWS, workerUrl: 'https://x.workers.dev', retries: 1, engine: 'edge' }), /आवाज़/); n++;
  // worker path
  global.fetch = async (url, o) => { ok(url === 'https://x.workers.dev/api/tts' && JSON.parse(o.body).voice.name === 'hi-IN-MadhurNeural', 'worker request'); return { ok: true, arrayBuffer: async () => new Uint8Array(12000).buffer, headers: { get: () => Buffer.from(JSON.stringify([{ t: 0.1, d: 0.2, w: 'हाँ' }])).toString('base64') } }; };
  const r3 = await T.synth('हाँ', null, { workerUrl: 'https://x.workers.dev/', direct: false, engine: 'edge' });
  ok(r3.dur === 2 && r3.words[0].w === 'हाँ', 'worker audio + X-Words');

  // ---------- 🟣 Smart Awaaz engine (smartawaaz.me) with mocked fetch ----------
  const calls = [];
  const mp3 = n => ({ ok: true, status: 200, arrayBuffer: async () => new Uint8Array(n).fill(7).buffer, text: async () => '' });
  const wav = sec => { const n = Math.round(24000 * sec) * 2, b = new Uint8Array(44 + n), dv = new DataView(b.buffer);
    b.set([82, 73, 70, 70], 0); dv.setUint32(4, 36 + n, true); b.set([87, 65, 86, 69], 8); dv.setUint16(22, 1, true); dv.setUint32(24, 24000, true); dv.setUint16(34, 16, true); dv.setUint32(40, n, true);
    return { ok: true, status: 200, arrayBuffer: async () => b.buffer, text: async () => '' }; };
  const saFetch = async (url, o) => { calls.push({ url, body: o && JSON.parse(o.body) }); return /gemini/.test(url) ? wav(1.5) : mp3(12000); };
  const s1 = await T.synth('नमस्ते दोस्तों, कैसे हो?', { name: 'hi-IN-SwaraNeural', pitch: '+30Hz', rate: '+8%' }, { fetch: saFetch, WS: DeadWS });
  ok(calls[0].url === 'https://sonu-awaaz.vercel.app/api/tts' && calls[0].body.voice === 'hi-IN-SwaraNeural' && calls[0].body.pitch === 30 && calls[0].body.rate === 8 && calls[0].body.volume === 0, 'Smart Awaaz is the default engine, numeric rate/pitch');
  ok(s1.engine === 'smart' && s1.type === 'audio/mpeg' && s1.dur === 2 && s1.bytes.length === 12000, 'Smart Awaaz mp3 + duration');
  ok(s1.words.length === 4 && s1.words[0].w === 'नमस्ते' && s1.words.every((w, i) => i === 0 || w.t > s1.words[i - 1].t) && s1.words[3].t + s1.words[3].d <= 2, 'word timings estimated from audio length');
  calls.length = 0;
  const s2 = await T.synth('एक बार की बात है।', { engine: 'gemini', name: 'Kore', style: 'Read slowly and softly' }, { fetch: saFetch });
  ok(calls[0].url.endsWith('/api/gemini') && calls[0].body.voice === 'Kore' && calls[0].body.style === 'Read slowly and softly', '⭐ भावपूर्ण voice → /api/gemini');
  ok(s2.type === 'audio/wav' && Math.abs(s2.dur - 1.5) < 1e-6 && s2.words.length === 5, 'gemini WAV duration from header');
  ok(T.isGemini({ name: 'Puck' }) && T.normVoice({ name: 'Puck' }).engine === 'gemini' && T.normVoice({ engine: 'gemini', name: 'evil' }).name === 'Kore', 'gemini voice normalised');
  const j = T.joinWav([new Uint8Array(await wav(0.5).arrayBuffer()), new Uint8Array(await wav(0.25).arrayBuffer())]);
  ok(Math.abs(T.wavInfo(j).dur - 0.75) < 1e-6, 'WAV parts joined');
  // Smart Awaaz down → falls back to Edge (worker) and still works; both down → Hindi error naming Smart Awaaz
  let wk = 0; global.fetch = async () => { wk++; return { ok: true, arrayBuffer: async () => new Uint8Array(6000).buffer, headers: { get: () => null } }; };
  const s3 = await T.synth('हाँ जी', null, { fetch: async () => ({ ok: false, status: 500, text: async () => 'boom' }), workerUrl: 'https://x.workers.dev', direct: false, retries: 1 });
  ok(s3.engine === 'edge' && wk === 1 && s3.words.length === 2, 'fallback to Edge worker, words estimated');
  await assert.rejects(T.synth('हाँ', null, { fetch: async () => ({ ok: false, status: 429, text: async () => '' }), direct: false, retries: 1 }), /Smart Awaaz की आज की मुफ़्त सीमा/); n++;
  await assert.rejects(T.synth('हाँ', null, { fetch: async () => { throw new Error('offline'); }, direct: false, retries: 1 }), /Smart Awaaz से जुड़ नहीं पाए/); n++;
  await assert.rejects(T.synth('हाँ', null, { engine: 'upload' }), /MP3/); n++;
  // voice list: Hindi + multilingual only
  const vl = await T.saVoices({ fetch: async () => ({ ok: true, json: async () => [{ id: 'hi-IN-MadhurNeural', gender: 'Male', locale: 'hi-IN' }, { id: 'fr-FR-DeniseNeural', gender: 'Female', locale: 'fr-FR' }, { id: 'en-US-AvaMultilingualNeural', gender: 'Female', locale: 'en-US' }] }), fresh: true });
  ok(vl.length === 2 && vl[0].label.includes('हिंदी') && vl[1].label.includes('बहुभाषी'), 'voice picker list filtered');
  ok(T.ENGINES[0][0] === 'smart' && T.GEMINI.length >= 20 && T.voiceLabel({ name: 'Kore', style: 'Read slowly and softly' }).includes('भावपूर्ण'), 'engines + expressive labels');
  ok(T.estimateWords('', 2).length === 0 && T.estimateWords('एक', 0).length === 0, 'estimate edge cases');

  if (process.env.SVS_LIVE) {
    const live2 = await T.synth('नमस्ते दोस्तों, आज एक मज़ेदार कहानी सुनिए।', { name: 'hi-IN-MadhurNeural', rate: '+5%' }, { direct: false, fetch: realFetch });
    ok(live2.engine === 'smart' && live2.bytes.length > 5000 && live2.words.length > 3, 'LIVE Smart Awaaz Hindi: ' + live2.dur + 's');
    const lv = await T.saVoices({ fresh: true, fetch: realFetch }); ok(lv.some(v => v.id === 'hi-IN-SwaraNeural'), 'LIVE voice list: ' + lv.length);
  }

  // auto-timing: scene length follows the real voice; layers stretch; lip track per character
  const sc = { dur: 4, layers: [{ kind: 'bg', start: 0, dur: 4, keys: [] }, { kind: 'char', castId: 'c1', start: 0, dur: 4, keys: [{ t: 0, x: 0 }, { t: 4, x: 1 }] }, { kind: 'text', start: 1, dur: 1, keys: [] }],
    lines: [{ castId: 'c1', text: 'a', audioId: 'x1', audioDur: 2.5, lip: [[0, 'X'], [0.1, 'D'], [2.4, 'X']] }, { castId: null, text: 'b', audioId: 'x2', audioDur: 3, lip: [[0, 'C']] }, { castId: 'c1', text: 'c', audioId: 'x3', audioDur: 1, lip: [[0, 'B'], [0.9, 'X']] }] };
  const d = T.applyLineTiming(sc, { LS });
  ok(sc.lines[0].start === 0.4 && sc.lines[0].dur === 2.55 && Math.abs(sc.lines[1].start - 3.25) < 1e-9 && Math.abs(sc.lines[2].start - 6.6) < 1e-9, 'lines laid out by audio length');
  ok(Math.abs(d - 8.35) < 1e-9 && sc.dur === d, 'scene fits voice: ' + d);
  ok(sc.layers[0].dur === d && sc.layers[1].dur === d && sc.layers[1].keys[1].t === d && sc.layers[2].dur === 1, 'full-length layers stretch, short ones stay');
  ok(sc.lip.c1 && sc.lip.c1[1][0] === 0.5 && sc.lip.c1.some(c => c[1] === 'B' && Math.abs(c[0] - 6.6) < 1e-9) && !sc.lip.null, 'per-character lip track, narrator excluded');
  const sc2 = { dur: 20, layers: [{ start: 0, dur: 20, keys: [] }], lines: [{ text: 'x', audioId: 'a', audioDur: 1 }] };
  T.applyLineTiming(sc2, { fit: false }); ok(sc2.dur === 20, 'fit off: never shrinks');
  T.applyLineTiming(sc2, { fit: true }); ok(sc2.dur === 2.15, 'fit on: shrinks to voice');
  ok(T.applyLineTiming({ dur: 5, lines: [{ text: 'x' }], layers: [] }) === 5, 'no audio → unchanged');
  ok(T.wordAt({ start: 1, words: [{ t: 0 }, { t: 0.5 }, { t: 1 }] }, 1.7) === 1 && T.wordAt({ start: 1, words: [] }, 2) === -1, 'karaoke word index');

  // the editor + render.js use scene.lip[castId] for the talking mouth
  const R = require('../render.js');
  global.SVSPuppet = require('../puppet.js');
  const ts = R.talkState(sc, { castId: 'c1', action: 'idle' }, 0.6);
  ok(ts.talking && ts.vis === 'D', 'talking mouth follows the voiced line');

  if (process.env.SVS_LIVE) {
    let WS = null; try { WS = require('ws'); } catch (e) { try { WS = require('../render-kit/node_modules/ws'); } catch (e2) { console.log('ℹ️ LIVE Edge-TTS skipped (npm i ws)'); } }
    if (WS) {
    class EdgeWS extends WS { constructor(url) { super(url, { headers: { Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0' } }); } }
    let live = null; try { live = await T.synth('नमस्ते दोस्तों, आज एक मज़ेदार कहानी सुनिए।', { name: 'hi-IN-SwaraNeural' }, { WS: EdgeWS, engine: 'edge' }); } catch (e) { console.log('ℹ️ LIVE Edge-TTS skipped:', e.message); }
    if (live) ok(live.bytes.length > 5000 && live.words.length > 3, 'LIVE Edge-TTS Hindi: ' + live.dur + 's, ' + live.words.length + ' words');
    }
  }
  // 🟢 Supertonic engine: browser module contract and offline fallback
  ok(T.SUPERTONIC.length === 10 && T.ENGINES.some(e => e[0] === 'supertonic') && T.voiceLabel({engine:'supertonic',name:'F5'}).includes('Supertonic'), 'supertonic voices/engine/label');
  // Test the browser adapter offline, without loading ONNX weights.
  const superModule = 'data:text/javascript,' + encodeURIComponent(`
    export async function synthSupertonic(text, voice, speed) {
      if (!text.includes('नमस्कार') || voice !== 'F5' || speed !== 1.05) throw Error('wrong browser arguments');
      const wav = new Uint8Array(48044), header = new DataView(wav.buffer);
      wav.set([82,73,70,70]); header.setUint16(22,1,true);
      header.setUint32(24,48000,true); header.setUint16(34,16,true);
      return {wav,dur:.5};
    }`);
  const opts = {engine:'supertonic', superModule, direct:false, retries:1};
  let requests=0;
  global.window={}; global.document={};
  try {
    const sr = await T.synth('नमस्कार दोस्तों।',{engine:'supertonic',name:'F5'},{
      ...opts, fetch:async()=>{requests++;throw Error('unexpected network request')}
    });
    ok(!requests && sr.engine==='supertonic' && sr.type==='audio/wav' && sr.dur===.5,'offline browser synth and WAV timing');
  } finally {delete global.window;delete global.document}
  const fr=await T.synth('नमस्कार दोस्तों।',{engine:'supertonic',name:'M1'},{
    ...opts,fetch:async(url,opt)=>{
      requests++;
      ok(url.endsWith('/tts') && JSON.parse(opt.body).voice==='hi-IN-MadhurNeural','server fallback uses Hindi male voice');
      return {ok:true,arrayBuffer:async()=>Buffer.alloc(6000,1).buffer};
    }
  });
  ok(requests===1 && fr.engine==='smart' && fr.type==='audio/mpeg','node fallback reports actual engine');
  console.log('tts tests passed:', n);
})().catch(e => { console.error(e); process.exit(1); });
