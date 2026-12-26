// Smart Video Studio – AI proxy. The Gemini key lives only here (Worker secret GEMINI_KEY), never in the public site.
const ALLOWED = ['https://sonukumar220.github.io', 'http://localhost:8080', 'http://127.0.0.1:8080'];
// 💳 Razorpay: रकम सर्वर तय करता है (ब्राउज़र नहीं), ताकि कोई कीमत बदल न सके। paise में।
// कीमतें बाज़ार देखकर (दिसंबर 2026): STPro ₹799/महीना, ₹8,499/साल; AutoDraft Base ~₹833/महीना — हम थोड़ा सस्ते।
const PLANS = {
  pro_month: { amount: 69900, days: 31, label: 'Pro — 1 महीना' },
  pro_quarter: { amount: 189900, days: 92, label: 'Pro — 3 महीने', note: '₹633/महीना' },
  pro_year: { amount: 699900, days: 366, label: 'Pro — 1 साल', note: '₹583/महीना · सबसे सस्ता' }
};
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)));
}
const cors = o => ({ 'Access-Control-Allow-Origin': ALLOWED.includes(o) ? o : ALLOWED[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' });
export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...cors(origin) } });
    if (url.pathname === '/' || url.pathname === '/health') return j({ ok: true, gemini: !!env.GEMINI_KEY, payment: !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) });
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
    if (url.pathname.startsWith('/pay/')) {
      const id = (env.RAZORPAY_KEY_ID || '').trim(), sec = (env.RAZORPAY_KEY_SECRET || '').trim();
      if (!id || !sec) return j({ error: 'payment not configured' }, 503);
      if (url.pathname === '/pay/config') return j({ key_id: id, plans: PLANS });
      if (req.method !== 'POST') return j({ error: 'POST only' }, 405);
      const b = await req.json().catch(() => ({}));
      if (url.pathname === '/pay/order') {
        const p = PLANS[b.plan]; if (!p) return j({ error: 'unknown plan' }, 400);
        const r = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(id + ':' + sec) },
          body: JSON.stringify({ amount: p.amount, currency: 'INR', receipt: 'svs_' + Date.now(), notes: { plan: b.plan, user: String(b.user || '').slice(0, 80) } }) });
        const o = await r.json();
        if (!r.ok) return j({ error: o.error?.description || 'order failed' }, 502);
        return j({ order_id: o.id, amount: o.amount, currency: o.currency, key_id: id, plan: b.plan, label: p.label, days: p.days });
      }
      if (url.pathname === '/pay/verify') {
        const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = b;
        if (!oid || !pid || !sig) return j({ ok: false, error: 'missing fields' }, 400);
        const ok = (await hmac(sec, oid + '|' + pid)) === String(sig);
        return j({ ok }, ok ? 200 : 400);
      }
    }
    return j({ error: 'not found' }, 404);
  }
};
