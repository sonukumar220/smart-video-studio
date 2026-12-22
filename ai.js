// Smart Video Studio – AI helper (Gemini free tier, Groq backup). Keys stay in this browser.
const AI = (() => {
  const SK = 'svs_settings_v1';
  const get = () => JSON.parse(localStorage.getItem(SK) || '{}');
  const set = s => localStorage.setItem(SK, JSON.stringify(s));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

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
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${s.gemModel}:generateContent?key=${encodeURIComponent(s.gem)}`;
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.9, responseMimeType: 'application/json' } }) });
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
  async function json(prompt, onWait) {
    const s = get();
    const order = [];
    if (s.gem && s.gemModel) order.push(['Gemini', callGemini]);
    if (s.groq && s.groqModel) order.push(['Groq', callGroq]);
    if (!order.length) throw new Error('पहले ⚙️ सेटिंग में Gemini या Groq की key और मॉडल सेव करें।');
    let last;
    for (let attempt = 0; attempt < 4; attempt++) {
      for (const [name, fn] of order) {
        try { return await fn(s, prompt); }
        catch (e) { last = e; console.warn(name, e, e.body); }
      }
      const wait = 15000 * (attempt + 1);
      onWait && onWait(Math.round(wait / 1000), last);
      await sleep(wait);
    }
    throw last;
  }
  return { get, set, geminiModels, groqModels, json };
})();
