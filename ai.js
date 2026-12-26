// Smart Video Studio – AI helper (Gemini free tier, Groq backup). Keys stay in this browser.
// 🪙 रोज़ का क्रेडिट: सर्वर इस डिवाइस-ID (और Pro टोकन) से गिनता है
function svsIds() {
  let d = localStorage.getItem('svs_dev_v1');
  if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).replace(/[^A-Za-z0-9]/g, '').slice(0, 32); localStorage.setItem('svs_dev_v1', d); }
  let t = ''; try { t = (JSON.parse(localStorage.getItem('svs_pro_v1') || 'null') || {}).token || ''; } catch (e) {}
  return 'svs_dev=' + d + (t ? '&svs_pro=' + t : '');
}
const AI = (() => {
  const SK = 'svs_settings_v1';
  const get = () => JSON.parse(localStorage.getItem(SK) || '{}');
  const set = s => localStorage.setItem(SK, JSON.stringify(s));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // ☁️ Sonu का अपना AI सर्वर (Cloudflare Worker): Gemini key वहीं छुपी है, इसलिए बिना key डाले भी AI चलता है।
  // अपनी key ⚙️ सेटिंग में डालें तो वही पहले इस्तेमाल होती है।
  const PROXY = 'https://svs-ai.sonukumar220.workers.dev';
  const PROXY_MODELS = ['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-flash-latest']; // पहला न चले (404) तो अगला
  const PROXY_MODEL = PROXY_MODELS[0];
  const proxyOn = s => !(s.gem || '').trim() && s.noProxy !== true;
  // Gemini REST URL — अपनी key हो तो सीधे Google, नहीं तो सर्वर से होकर (path जैसे 'v1beta/models/x:generateContent')
  function gemUrl(path, s) {
    s = s || get(); const k = (s.gem || '').trim();
    return k ? 'https://generativelanguage.googleapis.com/' + path + (path.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(k) : PROXY + '/gemini/' + path + (path.includes('?') ? '&' : '?') + svsIds();
  }

  async function geminiModels(key) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=' + encodeURIComponent(key));
    if (!r.ok) throw new Error('Gemini: ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const j = await r.json();
    return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => m.name.replace('models/', '')).filter(n => /gemini|gemma/i.test(n) && !/image|tts|embed|vision-only|live/i.test(n));
  }
  async function groqModels(key) {
    const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + key } });
    if (!r.ok) throw new Error('Groq: ' + r.status);
    const j = await r.json();
    return (j.data || []).map(m => m.id).filter(id => !/whisper|tts|guard|orpheus/i.test(id));
  }

  function parseJSON(t) {
    t = (t || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    try { return JSON.parse(t); } catch (e) {
      const a = t.indexOf('{'), b = t.lastIndexOf('}');
      if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
      throw e;
    }
  }

  async function callGemini(s, prompt) {
    const models = proxyOn(s) ? PROXY_MODELS : [s.gemModel];
    let r;
    for (const model of models) {
      r = await fetch(gemUrl(`v1beta/models/${model}:generateContent`, s), { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9, responseMimeType: 'application/json' } }) });
      if (r.status !== 404) break;
    }
    const left = r.headers.get('X-SVS-Credits-Left');
    if (left !== null && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('svs-credits', { detail: { left: +left, limit: +r.headers.get('X-SVS-Credits-Limit') } }));
    if (r.status === 429 && proxyOn(s)) {
      const b = await r.clone().json().catch(() => ({}));
      if (b.error === 'credits') { const e = new Error('🪙 ' + b.message); e.credits = true; e.status = 429; if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('svs-credits', { detail: { left: 0, limit: b.limit } })); throw e; }
    }
    if (!r.ok) { const e = new Error('Gemini ' + r.status); e.status = r.status; e.body = (await r.text()).slice(0, 300); throw e; }
    const j = await r.json();
    const txt = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    if (!txt) throw new Error('Gemini: खाली जवाब');
    return parseJSON(txt);
  }
  async function callGroq(s, prompt) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.groq },
      body: JSON.stringify({ model: s.groqModel, temperature: 0.9, response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: 'You reply with valid JSON only.' }, { role: 'user', content: prompt }] }) });
    if (!r.ok) { const e = new Error('Groq ' + r.status); e.status = r.status; throw e; }
    const j = await r.json();
    return parseJSON(j.choices?.[0]?.message?.content);
  }

  // Try Gemini, then Groq; retry with backoff on rate limits.
  async function json(prompt, onWait, opt = {}) {
    const s = get();
    const order = [];
    if ((s.gem && s.gemModel) || proxyOn(s)) order.push(['Gemini', callGemini]);
    if (s.groq && s.groqModel) order.push(['Groq', callGroq]);
    if (opt.prefer === 'groq') order.reverse(); // चुना हुआ मॉडल पहले, दूसरा बैकअप
    if (!order.length) throw new Error('पहले ⚙️ सेटिंग में Gemini या Groq की key और मॉडल सेव करें।');
    let last;
    for (let attempt = 0; attempt < 4; attempt++) {
      for (const [name, fn] of order) {
        try { return await fn(s, prompt); }
        catch (e) { last = e; console.warn(name, e, e.body); }
      }
      if (last && last.credits) throw last; // क्रेडिट ख़त्म — इंतज़ार से फ़ायदा नहीं
      const wait = 15000 * (attempt + 1);
      onWait && onWait(Math.round(wait / 1000), last);
      await sleep(wait);
    }
    throw last;
  }
  const ready = () => { const s = get(); return { gemini: !!(s.gem && s.gemModel) || proxyOn(s), groq: !!(s.groq && s.groqModel), proxy: proxyOn(s) }; };
  return { get, set, geminiModels, groqModels, json, ready, gemUrl, PROXY, PROXY_MODEL };
})();

// ---------- Step 3: image generation queue (Pollinations) ----------
// Free (no key): https://image.pollinations.ai/prompt/{prompt} — 1 image / 45 s per network, max 768x768 area.
// Optional own key (⚙️ सेटिंग): https://gen.pollinations.ai/image/{prompt} with Bearer header, faster.
const IMG = (() => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // ☁️ Sonu का अपना AI सर्वर (Cloudflare Worker): Gemini key वहीं छुपी है, इसलिए बिना key डाले भी AI चलता है।
  // अपनी key ⚙️ सेटिंग में डालें तो वही पहले इस्तेमाल होती है।
  const PROXY = 'https://svs-ai.sonukumar220.workers.dev';
  const PROXY_MODELS = ['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-flash-latest']; // पहला न चले (404) तो अगला
  const PROXY_MODEL = PROXY_MODELS[0];
  const proxyOn = s => !(s.gem || '').trim() && s.noProxy !== true;
  // Gemini REST URL — अपनी key हो तो सीधे Google, नहीं तो सर्वर से होकर (path जैसे 'v1beta/models/x:generateContent')
  function gemUrl(path, s) {
    s = s || get(); const k = (s.gem || '').trim();
    return k ? 'https://generativelanguage.googleapis.com/' + path + (path.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(k) : PROXY + '/gemini/' + path + (path.includes('?') ? '&' : '?') + svsIds();
  }
  const STYLES = {
    village: 'Indian 2D cartoon animation style, colorful rural Indian village, flat vector art, vibrant, clean lines',
    horror: 'dark horror cartoon style, spooky eerie atmosphere, moonlight, blue and purple tones, 2D animation',
    desi2d: 'Indian TV cartoon style 2D illustration, flat bright colors, thick clean dark outlines, simple cel shading, rural Indian village, original characters, no text',
    kids: 'kids storybook illustration, cute soft cartoon, warm pastel colors, children book art',
  };
  let queue = [], busy = false, lastAt = 0, status = () => {};
  const fit = (w, h) => { const k = Math.min(1, Math.sqrt((768 * 768) / (w * h)), 768 / Math.max(w, h)); return [Math.round(w * k / 8) * 8, Math.round(h * k / 8) * 8]; };
  function url(prompt, w, h, seed, key) {
    const p = encodeURIComponent(prompt.slice(0, 900));
    if (key) return `https://gen.pollinations.ai/image/${p}?width=${w}&height=${h}&seed=${seed}&nologo=true`;
    [w, h] = fit(w, h);
    return `https://image.pollinations.ai/prompt/${p}?width=${w}&height=${h}&seed=${seed}&nologo=true`;
  }
  async function one(job) {
    const key = (AI.get().pol || '').trim();
    const gap = key ? 3000 : 46000;
    for (let attempt = 0; attempt < 8; attempt++) {
      let wait = lastAt + gap - Date.now();
      while (wait > 0) { status(`⏳ अगली इमेज ${Math.ceil(wait / 1000)} सेकंड में (मुफ़्त सीमा: 45 सेकंड में 1) · कतार ${queue.length + 1}`); await sleep(Math.min(wait, 1000)); wait = lastAt + gap - Date.now(); }
      status(`🎨 बन रही है: ${job.label || ''} · कतार ${queue.length + 1}`);
      lastAt = Date.now();
      try {
        const r = await fetch(url(job.prompt, job.width, job.height, job.seed, key), key ? { headers: { Authorization: 'Bearer ' + key } } : {});
        const ct = r.headers.get('content-type') || '';
        if (r.ok && ct.startsWith('image')) return await r.blob();
        const txt = await r.text();
        const m = /Retry after (\d+)/i.exec(txt), ra = +(r.headers.get('retry-after') || (m && m[1]) || 0);
        if (r.status === 402 || r.status === 429) { lastAt = Date.now() - gap + (ra ? ra * 1000 + 1500 : 20000); continue; }
        throw new Error('इमेज सर्वर ' + r.status + ': ' + txt.slice(0, 120));
      } catch (e) { if (attempt >= 3) throw e; lastAt = Date.now() - gap + 15000; }
    }
    throw new Error('इमेज नहीं बनी (बार-बार सीमा)');
  }
  async function pump() {
    if (busy) return; busy = true;
    while (queue.length) {
      const job = queue.shift();
      try { job.resolve(await one(job)); } catch (e) { job.reject(e); }
    }
    busy = false; status('');
  }
  function request(o) {
    return new Promise((resolve, reject) => {
      queue.push({ seed: Math.floor(Math.random() * 1e6), ...o, resolve, reject }); pump();
    });
  }
  return { request, STYLES, fit, url, set onStatus(f) { status = f; }, get pending() { return queue.length + (busy ? 1 : 0); } };
})();
