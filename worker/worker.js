// Smart Video Studio backend (Cloudflare Worker, free plan)
// Secrets: OPENROUTER_KEY (optional). Binding: AI (Workers AI).
const ORIGINS = ['https://sonukumar220.github.io'];
const OR_MODELS_FALLBACK = ['openrouter/free'];
const CF_TEXT = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const CF_IMAGE = '@cf/black-forest-labs/flux-1-schnell';

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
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
