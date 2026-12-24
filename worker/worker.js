// Smart Video Studio backend (Cloudflare Worker, free plan)
// Secrets: OPENROUTER_KEY (optional). Binding: AI (Workers AI).
// /api/tts: free Hindi Edge-TTS relay for the website (browsers can't send the Edge headers themselves).
const ORIGINS = ['https://sonukumar220.github.io'];
const OR_MODELS_FALLBACK = ['openrouter/free'];
const CF_TEXT = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const CF_IMAGE = '@cf/black-forest-labs/flux-1-schnell';

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Expose-Headers': 'X-Words', 'Vary': 'Origin' };
}
const json = (req, obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });

let freeCache = { at: 0, list: [] };
async function freeModels(env) {
  if (Date.now() - freeCache.at < 6 * 3600e3 && freeCache.list.length) return freeCache.list;
  try {
    const r = await fetch('https://openrouter.ai/api/v1/models');
    const j = await r.json();
    const list = (j.data || []).filter(m => m.id.endsWith(':free') && (m.context_length || 0) >= 32000)
      .sort((a, b) => (b.context_length || 0) - (a.context_length || 0)).map(m => m.id);
    if (list.length) freeCache = { at: Date.now(), list };
  } catch (e) {}
  return freeCache.list.length ? freeCache.list : OR_MODELS_FALLBACK;
}

async function chat(env, prompt) {
  const errors = [];
  if (env.OPENROUTER_KEY) {
    const models = (await freeModels(env)).slice(0, 6);
    for (const model of models) {
      try {
        const r = await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.OPENROUTER_KEY,
            'HTTP-Referer': ORIGINS[0], 'X-Title': 'Smart Video Studio' },
          body: JSON.stringify({ model, temperature: 0.9, response_format: { type: 'json_object' },
            messages: [{ role: 'system', content: 'Reply with valid JSON only. Write Hindi in Devanagari.' }, { role: 'user', content: prompt }] }) });
        if (!r.ok) { errors.push(model + ' ' + r.status); continue; }
        const j = await r.json();
        const text = j.choices?.[0]?.message?.content;
        if (text) return { text, model };
        errors.push(model + ' empty');
      } catch (e) { errors.push(model + ' ' + e.message); }
    }
  }
  try {
    const r = await env.AI.run(CF_TEXT, { messages: [{ role: 'system', content: 'Reply with valid JSON only. Write Hindi in Devanagari.' }, { role: 'user', content: prompt }], max_tokens: 4096 });
    const text = typeof r.response === 'string' ? r.response : JSON.stringify(r.response);
    if (text) return { text, model: CF_TEXT };
  } catch (e) { errors.push('workers-ai ' + e.message); }
  throw new Error(errors.join('; '));
}

// ---------- Edge-TTS (Microsoft neural voices, free, no key) ----------
const TTS_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4', TTS_VER = '1-140.0.3485.14';
const TTS_WSS = 'https://api.msedgeservices.com/tts/cognitiveservices/websocket/v1';
const xmlEsc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const pm = (v, u) => { const n = Math.max(-100, Math.min(100, Math.round(parseFloat(v) || 0))); return (n >= 0 ? '+' : '') + n + u; };
async function gec() {
  let t = Math.floor(Date.now() / 1000) + 11644473600; t -= t % 300;
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((BigInt(t) * 10000000n).toString() + TTS_TOKEN));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}
async function tts(text, voice = {}) {
  const name = /^[a-z]{2}-[A-Z]{2}-\w+Neural$/.test(voice.name || '') ? voice.name : 'hi-IN-MadhurNeural', [l, r, n] = name.split('-');
  const id = crypto.randomUUID().replace(/-/g, ''), now = new Date().toUTCString();
  const resp = await fetch(`${TTS_WSS}?Ocp-Apim-Subscription-Key=${TTS_TOKEN}&ConnectionId=${id}&Sec-MS-GEC=${await gec()}&Sec-MS-GEC-Version=${TTS_VER}`, { headers: {
    Upgrade: 'websocket', Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold', Pragma: 'no-cache', 'Cache-Control': 'no-cache',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0' } });
  const ws = resp.webSocket; if (!ws) throw new Error('tts upstream ' + resp.status);
  ws.accept();
  const parts = [], words = [];
  const done = new Promise((res, rej) => {
    const timer = setTimeout(() => rej(new Error('tts timeout')), 30000);
    ws.addEventListener('message', ev => {
      if (typeof ev.data === 'string') {
        if (ev.data.includes('Path:audio.metadata')) { try { JSON.parse(ev.data.split('\r\n\r\n')[1]).Metadata.forEach(m => m.Type === 'WordBoundary' && words.push({ t: m.Data.Offset / 1e7, d: m.Data.Duration / 1e7, w: m.Data.text.Text })); } catch (e) {} }
        if (ev.data.includes('Path:turn.end')) { clearTimeout(timer); res(); }
        return;
      }
      const u8 = new Uint8Array(ev.data), hl = (u8[0] << 8) | u8[1];
      if (new TextDecoder().decode(u8.subarray(2, 2 + hl)).includes('Path:audio')) parts.push(u8.slice(2 + hl));
    });
    ws.addEventListener('close', () => { clearTimeout(timer); res(); });
    ws.addEventListener('error', () => rej(new Error('tts socket error')));
  });
  ws.send(`X-Timestamp:${now}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"true"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n`);
  ws.send(`X-RequestId:${id}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${now}Z\r\nPath:ssml\r\n\r\n<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><voice name='Microsoft Server Speech Text to Speech Voice (${l}-${r}, ${n})'><prosody pitch='${pm(voice.pitch, 'Hz')}' rate='${pm(voice.rate, '%')}' volume='+0%'>${xmlEsc(text)}</prosody></voice></speak>`);
  await done; try { ws.close(); } catch (e) {}
  const size = parts.reduce((a, b) => a + b.length, 0); if (!size) throw new Error('tts empty');
  const out = new Uint8Array(size); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; });
  return { audio: out, words };
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    const url = new URL(req.url);
    try {
      if (url.pathname === '/api/health') return json(req, { ok: true, openrouter: !!env.OPENROUTER_KEY });
      if (url.pathname === '/api/chat' && req.method === 'POST') {
        const { prompt } = await req.json();
        if (!prompt || prompt.length > 60000) return json(req, { error: 'bad prompt' }, 400);
        return json(req, await chat(env, prompt));
      }
      if (url.pathname === '/api/tts' && req.method === 'POST') {
        const { text, voice } = await req.json();
        if (!text || String(text).length > 3000) return json(req, { error: 'bad text' }, 400);
        const r = await tts(String(text).replace(/\s+/g, ' ').trim(), voice || {});
        const w = btoa(unescape(encodeURIComponent(JSON.stringify(r.words.map(x => ({ t: +x.t.toFixed(3), d: +x.d.toFixed(3), w: x.w }))))));
        return new Response(r.audio, { headers: { 'Content-Type': 'audio/mpeg', 'X-Words': w, ...cors(req) } });
      }
      if (url.pathname === '/api/image' && req.method === 'POST') {
        const { prompt, steps = 4, seed } = await req.json();
        if (!prompt) return json(req, { error: 'bad prompt' }, 400);
        const r = await env.AI.run(CF_IMAGE, { prompt: String(prompt).slice(0, 2000), steps: Math.min(8, Math.max(1, steps)), ...(seed ? { seed } : {}) });
        return json(req, { image: 'data:image/jpeg;base64,' + r.image });
      }
      return json(req, { error: 'not found' }, 404);
    } catch (e) {
      return json(req, { error: e.message }, 502);
    }
  }
};
