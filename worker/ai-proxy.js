// Smart Video Studio – AI proxy. The Gemini key lives only here (Worker secret GEMINI_KEY), never in the public site.
const ALLOWED = ['https://sonukumar220.github.io', 'http://localhost:8080', 'http://127.0.0.1:8080'];
const cors = o => ({ 'Access-Control-Allow-Origin': ALLOWED.includes(o) ? o : ALLOWED[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' });
export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...cors(origin) } });
    if (url.pathname === '/' || url.pathname === '/health') return j({ ok: true, gemini: !!env.GEMINI_KEY });
    if (origin && !ALLOWED.includes(origin)) return j({ error: 'origin not allowed' }, 403);
    if (url.pathname.startsWith('/gemini/')) {
      if (!env.GEMINI_KEY) return j({ error: 'Gemini key not set on server' }, 503);
      const rest = url.pathname.slice('/gemini/'.length);
      if (!/^v1(beta)?\//.test(rest)) return j({ error: 'bad path' }, 400);
      const up = new URL('https://generativelanguage.googleapis.com/' + rest);
      url.searchParams.forEach((v, k) => { if (k !== 'key') up.searchParams.set(k, v); });
      up.searchParams.set('key', env.GEMINI_KEY);
      const r = await fetch(up, { method: req.method, headers: { 'Content-Type': 'application/json' }, body: req.method === 'POST' ? await req.text() : undefined });
      const h = new Headers(r.headers); for (const [k, v] of Object.entries(cors(origin))) h.set(k, v);
      return new Response(r.body, { status: r.status, headers: h });
    }
    return j({ error: 'not found' }, 404);
  }
};
