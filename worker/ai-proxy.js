// Smart Video Studio – AI proxy. The Gemini key lives only here (Worker secret GEMINI_KEY), never in the public site.
const ALLOWED = ['https://toonkahani.me', 'https://www.toonkahani.me', 'https://sonukumar220.github.io', 'http://localhost:8080', 'http://127.0.0.1:8080'];
// 💳 Razorpay: रकम सर्वर तय करता है (ब्राउज़र नहीं), ताकि कोई कीमत बदल न सके। paise में।
// कीमतें बाज़ार देखकर (दिसंबर 2026): STPro ₹799/महीना, ₹8,499/साल; AutoDraft Base ~₹833/महीना — हम थोड़ा सस्ते।
const PLANS = {
  pro_month: { amount: 69900, days: 31, credits: 100, label: 'Pro — 1 महीना' },
  pro_quarter: { amount: 189900, days: 92, credits: 150, label: 'Pro — 3 महीने', note: '₹633/महीना' },
  pro_year: { amount: 699900, days: 366, credits: 200, label: 'Pro — 1 साल', note: '₹583/महीना · सबसे सस्ता' }
};
// 🪙 रोज़ का क्रेडिट: हर सफल AI काम = 1 क्रेडिट। गिनती सर्वर (KV) में, रात 12 बजे (IST) नया।
const FREE_CREDITS = 10;
const istDay = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const nextReset = () => { const d = new Date(Date.now() + 5.5 * 3600e3); d.setUTCHours(24, 0, 0, 0); return d.getTime() - 5.5 * 3600e3; };
const cleanId = v => /^[A-Za-z0-9_-]{8,64}$/.test(v || '') ? v : '';
async function who(env, dev, tok) {
  let pro = null;
  if (tok && env.CREDITS) { pro = await env.CREDITS.get('pro:' + tok, 'json'); if (pro && pro.until < Date.now()) pro = null; }
  const subject = pro ? 'p:' + tok : (dev ? 'd:' + dev : '');
  const limit = pro ? (PLANS[pro.plan]?.credits || 100) : FREE_CREDITS;
  const key = 'cr:' + subject + ':' + istDay();
  const used = subject && env.CREDITS ? parseInt(await env.CREDITS.get(key) || '0', 10) : 0;
  return { subject, key, limit, used, left: Math.max(0, limit - used), plan: pro ? pro.plan : 'free', until: pro ? pro.until : null, resets: nextReset() };
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)));
}
const cors = o => ({ 'Access-Control-Allow-Origin': ALLOWED.includes(o) ? o : ALLOWED[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,X-SVS-Device,X-SVS-Pro', 'Access-Control-Max-Age': '86400', Vary: 'Origin' });
export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(origin) });
    const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...cors(origin) } });
    if (url.pathname === '/' || url.pathname === '/health') return j({ ok: true, gemini: !!env.GEMINI_KEY, payment: !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) });
    if (!ALLOWED.includes(origin)) return j({ error: 'origin not allowed' }, 403);
    const dev = cleanId(req.headers.get('X-SVS-Device') || url.searchParams.get('svs_dev'));
    const tok = cleanId(req.headers.get('X-SVS-Pro') || url.searchParams.get('svs_pro'));
    const pub = w => ({ plan: w.plan, limit: w.limit, used: w.used, left: w.left, until: w.until, resets: w.resets });
    if (url.pathname === '/credits') return j(pub(await who(env, dev, tok)));
    if (url.pathname.startsWith('/gemini/')) {
      if (!env.GEMINI_KEY || !env.CREDITS) return j({ error: 'AI server not configured' }, 503);
      if (!dev && !tok) return j({ error: 'credits', message: 'पेज रीफ़्रेश करें' }, 400);
      const w = await who(env, dev, tok);
      if (w.left <= 0) return j({ error: 'credits', message: w.plan === 'free' ? 'आज के मुफ़्त क्रेडिट ख़त्म। रात 12 बजे नए मिलेंगे, या 💎 Pro लें।' : 'आज के क्रेडिट ख़त्म। रात 12 बजे नए मिलेंगे।', ...pub(w) }, 429);
      const rest = url.pathname.slice('/gemini/'.length);
      if (req.method !== 'POST' || !/^v1beta\/models\/(gemini-flash-lite-latest|gemini-3-flash-preview|gemini-flash-latest):generateContent$/.test(rest)) return j({ error: 'bad path' }, 400);
      const up = new URL('https://generativelanguage.googleapis.com/' + rest);
      url.searchParams.forEach((v, k) => { if (k !== 'key' && !k.startsWith('svs_')) up.searchParams.set(k, v); });
      up.searchParams.set('key', env.GEMINI_KEY);
      const r = await fetch(up, { method: req.method, headers: { 'Content-Type': 'application/json' }, body: req.method === 'POST' ? await req.text() : undefined });
      const h = new Headers(r.headers); for (const [k, v] of Object.entries(cors(origin))) h.set(k, v);
      let left = w.left;
      if (r.ok && env.CREDITS) { await env.CREDITS.put(w.key, String(w.used + 1), { expirationTtl: 2 * 86400 }); left = w.left - 1; }
      h.set('X-SVS-Credits-Left', String(left)); h.set('X-SVS-Credits-Limit', String(w.limit));
      h.set('Access-Control-Expose-Headers', 'X-SVS-Credits-Left,X-SVS-Credits-Limit');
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
        if (!ok) return j({ ok }, 400);
        // 💎 Pro सर्वर पर दर्ज: ऑर्डर Razorpay से पढ़कर प्लान लें (ब्राउज़र की बात नहीं मानते)
        const orr = await fetch('https://api.razorpay.com/v1/orders/' + encodeURIComponent(oid), { headers: { Authorization: 'Basic ' + btoa(id + ':' + sec) } });
        const ord = await orr.json().catch(() => ({}));
        const plan = PLANS[ord.notes?.plan] ? ord.notes.plan : 'pro_month';
        let token = tok, prev = null;
        if (token && env.CREDITS) prev = await env.CREDITS.get('pro:' + token, 'json');
        if (!prev) token = crypto.randomUUID().replace(/-/g, '');
        const done = env.CREDITS && await env.CREDITS.get('paid:' + pid);
        let rec = prev && prev.until > Date.now() ? prev : null;
        if (!done) {
          const start = Math.max(Date.now(), rec ? rec.until : 0);
          const best = rec && (PLANS[rec.plan]?.credits || 0) > PLANS[plan].credits ? rec.plan : plan;
          rec = { plan: best, until: start + PLANS[plan].days * 864e5, payments: [...(rec?.payments || []), pid].slice(-20) };
          if (env.CREDITS) { await env.CREDITS.put('pro:' + token, JSON.stringify(rec)); await env.CREDITS.put('paid:' + pid, token); }
        } else if (!rec) { token = done; rec = await env.CREDITS.get('pro:' + token, 'json'); }
        return j({ ok, token, plan: rec?.plan, until: rec?.until, credits: PLANS[rec?.plan]?.credits });
      }
      if (url.pathname === '/pay/restore') {
        // पेमेंट ID से Pro दूसरे डिवाइस पर लौटाएँ
        const pid = String(b.payment_id || '').trim();
        if (!/^pay_[A-Za-z0-9]+$/.test(pid) || !env.CREDITS) return j({ ok: false, error: 'पेमेंट ID ग़लत' }, 400);
        const t = await env.CREDITS.get('paid:' + pid); if (!t) return j({ ok: false, error: 'यह पेमेंट ID नहीं मिली' }, 404);
        const rec = await env.CREDITS.get('pro:' + t, 'json');
        if (!rec || rec.until <= Date.now()) return j({ ok: false, error: 'Pro समय पूरा हो गया है' }, 410);
        return j({ ok: true, token: t, plan: rec.plan, until: rec.until });
      }
    }
    return j({ error: 'not found' }, 404);
  }
};
