// Smart Video Studio – 🎙️ हिंदी आवाज़ ब्राउज़र में (Edge-TTS, मुफ़्त Microsoft neural voices, बिना key)
// synth(text, voice) → { blob (audio/mpeg), words: [{t, d, w}] (seconds, for karaoke/timing) }
// Engines: 🟣 Smart Awaaz (default, smartawaaz.me API, CORS open) → fallback 🔷 Edge-TTS via your worker URL or direct WebSocket (Edge browser); 📤 MP3 upload.
// Works in Node too (tests): pass a WebSocket class via opt.WS.
(function (root) {
  const TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
  const GEC_VERSION = '1-140.0.3485.14';
  const WSS = 'wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1';
  // Hindi voices (Microsoft neural). Multilingual voices also speak Hindi.
  const VOICES = [
    ['hi-IN-MadhurNeural', '👨 मधुर (पुरुष)'], ['hi-IN-SwaraNeural', '👩 स्वरा (महिला)'],
    ['en-US-AndrewMultilingualNeural', '🧔 एंड्रयू (मल्टीलिंगुअल पुरुष)'], ['en-US-AvaMultilingualNeural', '👩‍🦱 आवा (मल्टीलिंगुअल महिला)'],
    ['en-IN-PrabhatNeural', '🧑 प्रभात (हिंग्लिश पुरुष)'], ['en-IN-NeerjaNeural', '👱‍♀️ नीरजा (हिंग्लिश महिला)'],
  ];
  // one-tap voice presets (pitch/rate on top of a base voice)
  const PRESETS = {
    man: { label: '👨 आदमी', name: 'hi-IN-MadhurNeural', pitch: '+0Hz', rate: '+0%' },
    woman: { label: '👩 औरत', name: 'hi-IN-SwaraNeural', pitch: '+0Hz', rate: '+0%' },
    boy: { label: '👦 लड़का', name: 'hi-IN-MadhurNeural', pitch: '+35Hz', rate: '+8%' },
    girl: { label: '👧 लड़की', name: 'hi-IN-SwaraNeural', pitch: '+30Hz', rate: '+8%' },
    oldman: { label: '👴 दादा जी', name: 'hi-IN-MadhurNeural', pitch: '-12Hz', rate: '-12%' },
    oldwoman: { label: '👵 दादी माँ', name: 'hi-IN-SwaraNeural', pitch: '-10Hz', rate: '-12%' },
    ghost: { label: '👻 भूत', name: 'hi-IN-MadhurNeural', pitch: '-30Hz', rate: '-20%' },
    narrator: { label: '🎙️ कथावाचक', name: 'hi-IN-MadhurNeural', pitch: '+0Hz', rate: '-5%' },
  };
  const NARRATOR = { name: 'hi-IN-MadhurNeural', pitch: '+0Hz', rate: '-5%' };

  // ---------- 🟣 Smart Awaaz (smartawaaz.me — Sonu's own voice site; CORS open, works in every browser) ----------
  const SA_API = 'https://sonu-awaaz.vercel.app/api';
  const ENGINES = [['smart', '🟣 Smart Awaaz (smartawaaz.me) — हर ब्राउज़र में'], ['supertonic', '🟢 Smart Awaaz Supertonic (असीमित, 10 हिंदी आवाज़ें)'], ['edge', '🔷 Edge-TTS सीधे / अपना Worker रिले'], ['upload', '📤 सिर्फ़ अपनी MP3 अपलोड']];
  // 🟢 Supertonic 3 voices (smartawaaz.me Supertonic tab / offline skill). Server route: SA_API/supertonic.
  const SUPERTONIC = [['M1','वीर','M'],['M2','करण','M'],['M3','मोहन','M'],['M4','राघव','M'],['M5','देव','M'],['F1','सिया','F'],['F2','नेहा','F'],['F3','मीरा','F'],['F4','रिया','F'],['F5','तारा','F']];
  const isSupertonic = v => !!v && (v.engine === 'supertonic' || SUPERTONIC.some(x => x[0] === v.name));
  // ⭐ भावपूर्ण (expressive) voices: smartawaaz.me /api/gemini → audio/wav. [id, Hindi name, M/F, mood]
  const GEMINI = [['Kore', 'कोमल', 'F', 'मज़बूत, भरोसेमंद'], ['Zephyr', 'ज़ोया', 'F', 'चमकदार'], ['Leda', 'लता', 'F', 'युवा'], ['Aoede', 'आरती', 'F', 'हल्की, सुकूनभरी'],
    ['Callirrhoe', 'काव्या', 'F', 'सहज'], ['Autonoe', 'अनु', 'F', 'साफ़'], ['Despina', 'दीपा', 'F', 'मधुर'], ['Erinome', 'ऋतु', 'F', 'स्पष्ट'], ['Laomedeia', 'लावण्या', 'F', 'उत्साही'],
    ['Achernar', 'अर्चना', 'F', 'कोमल'], ['Gacrux', 'गायत्री', 'F', 'परिपक्व'], ['Pulcherrima', 'पल्लवी', 'F', 'आत्मविश्वासी'], ['Vindemiatrix', 'वंदना', 'F', 'शांत'], ['Sulafat', 'सुलोचना', 'F', 'गर्मजोशी भरी'],
    ['Puck', 'प्रकाश', 'M', 'जोशीला'], ['Charon', 'चिराग', 'M', 'गहरी, जानकार'], ['Fenrir', 'फ़रहान', 'M', 'उत्साही'], ['Orus', 'ओम', 'M', 'दृढ़'], ['Enceladus', 'ईशान', 'M', 'धीमी, साँसभरी'],
    ['Iapetus', 'इंदर', 'M', 'साफ़'], ['Umbriel', 'उमेश', 'M', 'सहज'], ['Algieba', 'अजय', 'M', 'नरम'], ['Algenib', 'अर्जुन', 'M', 'भारी'], ['Rasalgethi', 'राजेश', 'M', 'ज्ञानी'],
    ['Alnilam', 'अनिल', 'M', 'दमदार'], ['Schedar', 'शेखर', 'M', 'संतुलित'], ['Achird', 'अमित', 'M', 'दोस्ताना'], ['Zubenelgenubi', 'ज़ुबैर', 'M', 'आम बोलचाल'], ['Sadachbia', 'सचिन', 'M', 'जीवंत'], ['Sadaltager', 'सागर', 'M', 'समझदार']];
  const STYLES = [['', 'सामान्य'], ['Read in Hindi like a calm devotional storyteller, with warmth and pauses', 'कथा/भक्ति'], ['Read cheerfully and energetically', 'खुशी से'],
    ['Read slowly and softly', 'धीरे, नरमी से'], ['Read with a sad, emotional tone', 'भावुक'], ['Read in a scary, whispering horror voice', 'डरावनी'], ['Read angrily and loudly', 'गुस्से में'],
    ['Read like a teacher explaining to students, clear and friendly', 'टीचर'], ['Read like a news anchor, clear and confident', 'न्यूज़ एंकर'], ['Read like an excited YouTuber', 'यूट्यूबर']];
  // B3: line mood → ⭐ भावपूर्ण (Gemini) voice style, used only when the voice has no style of its own
  const MOOD_STYLE = { happy: 'Read cheerfully and energetically', laugh: 'Read while laughing happily, cheerful and amused', cry: 'Read while crying, sad and emotional, voice breaking',
    sad: 'Read with a sad, emotional tone', angry: 'Read angrily and loudly', scared: 'Read in a scared, trembling, whispering voice', surprised: 'Read with surprise and amazement',
    thinking: 'Read slowly and thoughtfully, like thinking aloud', shy: 'Read shyly and softly', confused: 'Read in a confused, puzzled tone', smirk: 'Read in a sly, teasing tone',
    sleepy: 'Read sleepily and slowly, with a yawn', proud: 'Read proudly and confidently' };
  const MOOD_PROSODY={happy:{pitch:8,rate:6},laugh:{pitch:12,rate:8},cry:{pitch:-8,rate:-18,volume:-10},sad:{pitch:-6,rate:-12},angry:{pitch:6,rate:10,volume:15},scared:{pitch:10,rate:12},surprised:{pitch:14,rate:8},thinking:{pitch:-4,rate:-15},shy:{pitch:4,rate:-10,volume:-12},confused:{pitch:6,rate:-6},smirk:{pitch:3,rate:-4},sleepy:{pitch:-10,rate:-25},proud:{pitch:-3,rate:-4,volume:8}};
  const PUPT = () => root.SVSPuppet || (typeof require !== 'undefined' ? (() => { try { return require('./puppet.js'); } catch (e) { return null; } })() : null);
  // "(हँसते हुए) अरे!" → speak "अरे!" (the tag only sets the face/voice mood)
  function untag(text) { const P = PUPT(); return P && P.tagExpr ? P.tagExpr(text) : { expr: '', text: String(text || '') }; }
  const isGemini = v => !!v && (v.engine === 'gemini' || GEMINI.some(g => g[0] === v.name));
  const num = v => Math.round(parseFloat(v) || 0);

  const xmlEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  const sign = (v, unit, lim) => { const n = Math.max(-lim, Math.min(lim, Math.round(parseFloat(v) || 0))); return (n >= 0 ? '+' : '') + n + unit; };
  function normVoice(v) {
    v = v || NARRATOR;
    if (isSupertonic(v)) return { engine: 'supertonic', name: SUPERTONIC.some(x => x[0] === v.name) ? v.name : 'M1', pitch: sign(v.pitch, 'Hz', 100), rate: sign(v.rate, '%', 100), volume: sign(v.volume, '%', 100) };
    if (isGemini(v)) return { engine: 'gemini', name: GEMINI.some(g => g[0] === v.name) ? v.name : 'Kore', style: String(v.style || '').slice(0, 200), pitch: sign(v.pitch, 'Hz', 100), rate: sign(v.rate, '%', 100), volume: sign(v.volume, '%', 100) };
    return { name: /^[a-z]{2}-[A-Z]{2}-\w+Neural$/.test(v.name || '') ? v.name : 'hi-IN-MadhurNeural', pitch: sign(v.pitch, 'Hz', 100), rate: sign(v.rate, '%', 100), volume: sign(v.volume, '%', 100) };
  }
  // Microsoft rejects some control chars; also keep requests small
  const clean = t => String(t || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  function ssml(text, voice) {
    const v = normVoice(voice), [lang, reg, nm] = v.name.split('-');
    return `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><voice name='Microsoft Server Speech Text to Speech Voice (${lang}-${reg}, ${nm})'><prosody pitch='${v.pitch}' rate='${v.rate}' volume='${v.volume}'>${xmlEsc(clean(text))}</prosody></voice></speak>`;
  }
  // split long text at sentence ends (। ? ! .) so each request stays small (Edge limit ≈ 4 KB SSML)
  function chunks(text, max = 900) {
    const t = clean(text); if (t.length <= max) return t ? [t] : [];
    const parts = t.split(/(?<=[।!?.|])\s+/), out = []; let cur = '';
    for (const p of parts) {
      if ((cur + ' ' + p).trim().length > max && cur) { out.push(cur.trim()); cur = ''; }
      if (p.length > max) { for (let i = 0; i < p.length; i += max) out.push(p.slice(i, i + max)); continue; }
      cur += ' ' + p;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  const uuid = () => 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
  const hex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  async function sha256Hex(str) {
    const data = new TextEncoder().encode(str);
    const subtle = (typeof crypto !== 'undefined' && crypto.subtle) || (typeof require === 'function' ? require('crypto').webcrypto.subtle : null);
    return hex(await subtle.digest('SHA-256', data));
  }
  // Sec-MS-GEC: SHA-256 of (Windows file-time ticks rounded down to 5 minutes) + token, upper-case hex
  async function secMsGec(nowMs = Date.now()) {
    let ticks = Math.floor(nowMs / 1000) + 11644473600; ticks -= ticks % 300;
    return (await sha256Hex(BigInt(ticks) * 10000000n + TOKEN)).toUpperCase();
  }
  async function wsUrl(nowMs) { return `${WSS}?Ocp-Apim-Subscription-Key=${TOKEN}&ConnectionId=${uuid()}&Sec-MS-GEC=${await secMsGec(nowMs)}&Sec-MS-GEC-Version=${GEC_VERSION}`; }
  const stamp = () => new Date().toUTCString().replace('GMT', 'GMT+0000 (Coordinated Universal Time)');
  function configMsg() {
    return `X-Timestamp:${stamp()}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n` +
      '{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"true"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n';
  }
  function ssmlMsg(text, voice) { return `X-RequestId:${uuid()}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${stamp()}Z\r\nPath:ssml\r\n\r\n${ssml(text, voice)}`; }
  // binary frame: 2-byte big-endian header length, headers, then MP3 bytes
  function parseBinary(u8) {
    if (u8.length < 2) return null;
    const hl = (u8[0] << 8) | u8[1], head = new TextDecoder().decode(u8.subarray(2, 2 + hl));
    if (!/Path:audio\r?\n/.test(head + '\n')) return null;
    return u8.subarray(2 + hl);
  }
  function parseText(s) {
    const i = s.indexOf('\r\n\r\n'), head = i >= 0 ? s.slice(0, i) : s, body = i >= 0 ? s.slice(i + 4) : '';
    const path = (head.match(/Path:([^\r\n]+)/) || [])[1] || '';
    return { path: path.trim(), body };
  }
  function wordsFromMeta(body, base = 0) {
    try { return (JSON.parse(body).Metadata || []).filter(m => m.Type === 'WordBoundary').map(m => ({ t: +(base + m.Data.Offset / 1e7).toFixed(3), d: +(m.Data.Duration / 1e7).toFixed(3), w: m.Data.text?.Text || '' })); }
    catch (e) { return []; }
  }

  // one request over WebSocket → { bytes: Uint8Array[], words }
  function synthWS(text, voice, opt = {}) {
    const WS = opt.WS || root.WebSocket;
    if (!WS) return Promise.reject(new Error('WebSocket नहीं मिला'));
    return wsUrl().then(url => new Promise((resolve, reject) => {
      const ws = opt.wsOptions ? new WS(url, opt.wsOptions) : new WS(url); ws.binaryType = 'arraybuffer';
      const bytes = [], words = []; let done = false;
      const timer = setTimeout(() => fail(new Error('आवाज़ सर्वर ने समय पर जवाब नहीं दिया')), opt.timeout || 30000);
      function fail(e) { if (done) return; done = true; clearTimeout(timer); try { ws.close(); } catch (x) {} reject(e); }
      ws.onopen = () => { ws.send(configMsg()); ws.send(ssmlMsg(text, voice)); };
      ws.onmessage = ev => {
        const d = ev.data;
        if (typeof d === 'string') {
          const m = parseText(d);
          if (m.path === 'audio.metadata') words.push(...wordsFromMeta(m.body));
          if (m.path === 'turn.end') { done = true; clearTimeout(timer); try { ws.close(); } catch (x) {} if (!bytes.length) reject(new Error('आवाज़ नहीं बनी (खाली)')); else resolve({ bytes, words }); }
          return;
        }
        const u8 = d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : null;
        if (!u8) return; const a = parseBinary(u8); if (a && a.length) bytes.push(a.slice());
      };
      ws.onerror = e => fail(new Error('आवाज़ सर्वर से जुड़ नहीं पाए' + (e && e.message ? ': ' + e.message : '')));
      ws.onclose = () => { if (!done) fail(new Error('आवाज़ सर्वर ने कनेक्शन बंद किया')); };
    }));
  }
  // your own Cloudflare Worker (worker/worker.js) → POST {text, voice} → audio/mpeg (+ X-Words header, base64 JSON)
  async function synthWorker(base, text, voice) {
    const r = await fetch(base.replace(/\/+$/, '') + '/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice: normVoice(voice) }) });
    if (!r.ok) throw new Error('आवाज़ सर्वर ' + r.status);
    const buf = new Uint8Array(await r.arrayBuffer()); let words = [];
    try { const w = r.headers.get('X-Words'); if (w) words = JSON.parse(decodeURIComponent(escape(atob(w)))); } catch (e) {}
    return { bytes: [buf], words };
  }
  // MP3 duration (CBR 48 kbps) in seconds — exact enough for timing without decoding
  const mp3Dur = len => len * 8 / 48000;
  // WAV (PCM) duration from its header
  function wavInfo(u8) {
    if (u8.length < 44 || String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'RIFF') return null;
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), ch = dv.getUint16(22, true), rate = dv.getUint32(24, true), bits = dv.getUint16(34, true);
    return { ch, rate, bits, dur: (u8.length - 44) / (rate * ch * bits / 8) };
  }
  // join PCM WAV parts (same format) into one WAV
  function joinWav(parts) {
    const pcm = parts.map(b => b.subarray(44)), len = pcm.reduce((a, b) => a + b.length, 0), out = new Uint8Array(44 + len);
    out.set(parts[0].subarray(0, 44)); const dv = new DataView(out.buffer); dv.setUint32(4, 36 + len, true); dv.setUint32(40, len, true);
    let o = 44; pcm.forEach(b => { out.set(b, o); o += b.length; }); return out;
  }
  // no word timings from the server → spread the words over the audio (by length, Hindi ≈ even per character)
  function estimateWords(text, dur, base = 0) {
    const ws = clean(text).split(' ').filter(Boolean); if (!ws.length || !(dur > 0)) return [];
    const lead = Math.min(0.12, dur * 0.05), tail = Math.min(0.15, dur * 0.05), span = Math.max(0.05, dur - lead - tail);
    const wt = ws.map(w => w.replace(/[।,!?.;:"'“”‘’]/g, '').length + 1), tot = wt.reduce((a, b) => a + b, 0) + ws.length * 0.6;
    let t = lead; return ws.map((w, i) => { const d = span * (wt[i] + 0.6) / tot; const r = { t: +(base + t).toFixed(3), d: +(d * 0.92).toFixed(3), w }; t += d; return r; });
  }
  const saErr = (st, body) => new Error(st === 429 ? 'Smart Awaaz की आज की मुफ़्त सीमा पूरी (बाद में या दूसरी आवाज़ से कोशिश करें)' : 'Smart Awaaz सर्वर ' + st + (body ? ': ' + String(body).slice(0, 80) : ''));
  // 🟢 Supertonic: POST SA_API/supertonic {text, voice:'M1'..'F5', lang:'hi', speed} → wav/mp3.
  // If that route is not live yet the caller falls back to Smart Awaaz Hindi and reports the real engine.
  async function synthSuper(text, voice, opt = {}) {
    const f = opt.fetch || (typeof fetch !== 'undefined' ? fetch : null); if (!f) throw new Error('fetch नहीं मिला');
    const v = normVoice(voice), api = (opt.saApi || SA_API).replace(/\/+$/, '');
    const speed = Math.max(.7, Math.min(1.4, 1 + num(v.rate) / 100));
    let r; try { r = await f(api + '/supertonic', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, voice: v.name, lang: 'hi', speed }) }); }
    catch (e) { throw new Error('Supertonic से जुड़ नहीं पाए'); }
    if (!r.ok) throw new Error('Supertonic सर्वर ' + r.status);
    const u8 = new Uint8Array(await r.arrayBuffer()); if (u8.length < 200) throw new Error('Supertonic से आवाज़ खाली आई');
    const wav = wavInfo(u8), d = wav ? wav.dur : mp3Dur(u8.length);
    return { bytes: [u8], words: estimateWords(text, d), wav: !!wav, dur: d, estimated: true };
  }
  // smartawaaz.me → POST /api/tts {text, voice, rate, pitch, volume} → audio/mpeg; ⭐ POST /api/gemini {text, voice, style} → audio/wav
  async function synthSA(text, voice, opt = {}) {
    const f = opt.fetch || (typeof fetch !== 'undefined' ? fetch : null); if (!f) throw new Error('fetch नहीं मिला');
    const v = normVoice(voice), api = (opt.saApi || SA_API).replace(/\/+$/, ''), g = v.engine === 'gemini';
    const body = g ? { text, voice: v.name, style: v.style || '' } : { text, voice: v.name, rate: num(v.rate), pitch: num(v.pitch), volume: num(v.volume) };
    let r; try { r = await f(api + (g ? '/gemini' : '/tts'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
    catch (e) { throw new Error('Smart Awaaz से जुड़ नहीं पाए (इंटरनेट जाँचें)'); }
    if (!r.ok) { let b = ''; try { b = await r.text(); } catch (e) {} throw saErr(r.status, b); }
    const u8 = new Uint8Array(await r.arrayBuffer()); if (u8.length < 200) throw new Error('Smart Awaaz से आवाज़ खाली आई');
    const wav = wavInfo(u8), d = wav ? wav.dur : mp3Dur(u8.length);
    return { bytes: [u8], words: estimateWords(text, d), wav: !!wav, dur: d, estimated: true };
  }
  // voice list for pickers: Hindi + multilingual (speak Hindi) from /api/voices, cached
  let voiceCache = null;
  async function saVoices(opt = {}) {
    if (voiceCache && !opt.fresh) return voiceCache;
    const f = opt.fetch || fetch; const r = await f((opt.saApi || SA_API) + '/voices'); if (!r.ok) throw saErr(r.status);
    const all = await r.json();
    voiceCache = (Array.isArray(all) ? all : []).filter(v => v && v.id && (v.locale === 'hi-IN' || /Multilingual/.test(v.id) || v.locale === 'en-IN'))
      .map(v => ({ id: v.id, gender: v.gender, locale: v.locale, label: (v.gender === 'Female' ? '👩 ' : '👨 ') + v.id.split('-').slice(2).join('-').replace(/Multilingual|Neural/g, '') + (v.locale === 'hi-IN' ? ' (हिंदी)' : v.locale === 'en-IN' ? ' (हिंग्लिश)' : ' (बहुभाषी)') }));
    return voiceCache;
  }

  // engine: 'smart' (default, smartawaaz.me) → falls back to Edge (worker / direct); 'edge' → worker / direct; 'upload' → no synthesis
  async function synth(text, voice, opt = {}) {
    const engine = opt.engine || 'smart', tg = untag(text), mood = opt.expr || tg.expr; text = tg.text;
    if (mood && MOOD_STYLE[mood] && isGemini(voice) && !(voice.style || '').trim()) voice = Object.assign({}, voice, { style: MOOD_STYLE[mood] });
    else if(mood&&MOOD_PROSODY[mood]&&!isGemini(voice)){const m=MOOD_PROSODY[mood],b=normVoice(voice);voice={name:b.name,pitch:sign(num(b.pitch)+(m.pitch||0),'Hz',100),rate:sign(num(b.rate)+(m.rate||0),'%',100),volume:sign(num(b.volume)+(m.volume||0),'%',100)};}
    if (engine === 'upload') throw new Error('आवाज़ इंजन "📤 अपनी MP3" चुना है — 📤 से MP3 डालें या ⚙️ सेटिंग में Smart Awaaz चुनें');
    const v = normVoice(voice), g = v.engine === 'gemini';
    const parts = chunks(text, g ? 2500 : 900); if (!parts.length) throw new Error('टेक्स्ट खाली है');
    const all = [], words = []; let base = 0, isWav = false, usedEngine = null;
    const edgeVoice = g ? { name: /^[A-Z]/.test(v.name) && GEMINI.find(x => x[0] === v.name)?.[2] === 'F' ? 'hi-IN-SwaraNeural' : 'hi-IN-MadhurNeural', pitch: v.pitch, rate: v.rate } : v;
    for (const p of parts) {
      let r = null;
      const tries = [];
      if (engine === 'supertonic' || v.engine === 'supertonic') tries.push(['supertonic', () => synthSuper(p, v.engine === 'supertonic' ? v : { engine: 'supertonic', name: 'M1' }, opt)]);
      if (engine === 'smart' || engine === 'supertonic') tries.push(['smart', () => synthSA(p, v.engine === 'supertonic' ? { name: /^F/.test(v.name) ? 'hi-IN-SwaraNeural' : 'hi-IN-MadhurNeural', pitch: v.pitch, rate: v.rate, volume: v.volume } : v, opt)]);
      if (!(g && all.length && isWav)) { // can't mix WAV + MP3 parts in one clip
        if (opt.workerUrl) tries.push(['edge', () => synthWorker(opt.workerUrl, p, edgeVoice)]);
        if (opt.direct !== false && (engine === 'edge' || opt.fallback !== false)) tries.push(['edge', () => synthWS(p, edgeVoice, opt)]);
      }
      const errs = [];
      for (const [nm, f] of tries) { for (let k = 0; k < (opt.retries ?? 2) && !r; k++) { try { r = await f(); usedEngine = usedEngine || nm; } catch (e) { if (!errs.includes(e.message)) errs.push(e.message); } } if (r) break; }
      if (!r) throw new Error(errs.join(' · ') || 'आवाज़ नहीं बनी');
      if (r.wav) isWav = true; else if (isWav) throw new Error('आवाज़ के हिस्से अलग-अलग फ़ॉर्मेट में बने — दोबारा कोशिश करें');
      const d = r.dur ?? mp3Dur(r.bytes.reduce((a, b) => a + b.length, 0));
      words.push(...(r.words.length ? r.words : estimateWords(p, d)).map(w => ({ ...w, t: +(w.t + base).toFixed(3) })));
      all.push(...r.bytes); base += d;
    }
    let out;
    if (isWav) out = joinWav(all);
    else { const size = all.reduce((a, b) => a + b.length, 0); out = new Uint8Array(size); let o = 0; all.forEach(b => { out.set(b, o); o += b.length; }); }
    const type = isWav ? 'audio/wav' : 'audio/mpeg';
    const blob = typeof Blob !== 'undefined' ? new Blob([out], { type }) : null;
    return { blob, bytes: out, words, type, engine: usedEngine, dur: +base.toFixed(3) };
  }

  // lay lines one after another using their real audio durations; returns needed scene length
  function layoutLines(lines, gap = 0.3, lead = 0.4) {
    let t = lead;
    (lines || []).forEach(l => { if (l.audioDur) l.dur = +(l.audioDur + 0.05).toFixed(2); l.start = +t.toFixed(2); t += (l.dur || 1.5) + gap; });
    return +(t + lead).toFixed(2);
  }
  // after line audio exists: lay out lines, fit the scene length to the voice (auto-timing), build per-character lip tracks
  function stretchScene(sc, newDur) {
    const old = sc.dur;
    const scaleTimes = (items, ratio) => items.map(k => ({...k,t:+(k.t*ratio).toFixed(2)}));
    if (old > 0 && sc.cam?.keys?.length) sc.cam.keys = scaleTimes(sc.cam.keys,newDur/old);
    (sc.layers || []).forEach(L => {
      if (L.start + L.dur >= old - 0.06) {
        const od = L.dur;
        L.start = Math.min(L.start, Math.max(0,newDur-.2));
        L.dur = +Math.max(0.2, newDur - L.start).toFixed(2);
        if (od > 0 && (L.keys || []).length > 1) L.keys = scaleTimes(L.keys,L.dur/od);
        if (od > 0 && L.cues?.length) L.cues = scaleTimes(L.cues,L.dur/od);
        if (od > 0 && L.gripTrack?.length) L.gripTrack = scaleTimes(L.gripTrack,L.dur/od);
        if (od > 0 && L.angles?.length) L.angles = scaleTimes(L.angles,L.dur/od);
        if (od > 0) for (const j of Object.values(L.joints || {})) if (Array.isArray(j) && j.length) { const scaled = scaleTimes(j,L.dur/od); j.splice(0,j.length,...scaled); }
      }
      else if (L.start >= newDur) { L.start = Math.max(0, newDur - 0.5); L.dur = +(newDur - L.start).toFixed(2); }
      else if (L.start + L.dur > newDur) L.dur = +(newDur - L.start).toFixed(2);
    });
    sc.dur = +newDur.toFixed(2);
  }
  function applyLineTiming(sc, o = {}) {
    const lines = sc.lines || [], has = lines.some(l => l.audioId);
    if (!has) return sc.dur;
    const need = layoutLines(lines, o.gap ?? 0.3, o.lead ?? 0.4);
    if (o.fit !== false ? Math.abs(need - sc.dur) > 0.05 : need > sc.dur) stretchScene(sc, Math.max(need, 1.5));
    if (o.LS) lipTracks(sc, o.LS);
    return sc.dur;
  }
  function lipTracks(sc, LS) {
    const lists = {}; (sc.lines || []).forEach(l => { if (l.audioId && l.castId && l.lip && l.lip.length) (lists[l.castId] = lists[l.castId] || []).push(LS.offset(l.lip, l.start)); });
    sc.lip = {}; for (const k in lists) sc.lip[k] = LS.merge(lists[k]); return sc.lip;
  }
  // karaoke helper: index of the word being spoken at time t (seconds, scene time) in a line
  function wordAt(line, t) {
    const w = line && line.words; if (!w || !w.length) return -1; const lt = t - line.start; let i = -1;
    for (let k = 0; k < w.length; k++) if (lt >= w[k].t) i = k; return i;
  }
  const voiceLabel = v => { v = v || {}; if (isSupertonic(v)) { const g = SUPERTONIC.find(x => x[0] === v.name) || SUPERTONIC[0]; return `🟢 ${g[1]} (Supertonic ${g[0]})`; } if (isGemini(v)) { const g = GEMINI.find(x => x[0] === v.name) || GEMINI[0]; const st = STYLES.find(x => x[0] === (v.style || '')); return `⭐ ${g[1]} (भावपूर्ण${st && st[0] ? ', ' + st[1] : ''})`; }
    const n = v.name || 'hi-IN-MadhurNeural'; const f = VOICES.find(x => x[0] === n); return (f ? f[1] : n) + ' · पिच ' + (v.pitch || '+0Hz') + ' · रफ़्तार ' + (v.rate || '+0%'); };

  const T = { MOOD_STYLE, MOOD_PROSODY, untag, VOICES, PRESETS, NARRATOR, SA_API, ENGINES, GEMINI, STYLES, SUPERTONIC, isGemini, isSupertonic, synthSA, synthSuper, saVoices, estimateWords, wavInfo, joinWav, synthWorker, normVoice, ssml, chunks, secMsGec, wsUrl, parseBinary, parseText, wordsFromMeta, configMsg, ssmlMsg, synth, synthWS, layoutLines, applyLineTiming, lipTracks, stretchScene, wordAt, mp3Dur, voiceLabel, clean };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else root.SVSTTS = T;
})(typeof window !== 'undefined' ? window : this);
