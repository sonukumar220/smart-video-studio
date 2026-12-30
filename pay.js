// Smart Video Studio – 💎 Pro पेमेंट (Razorpay). ऑर्डर और रकम अपने ☁️ सर्वर (Cloudflare Worker) से बनते हैं,
// Key Secret सिर्फ़ सर्वर में है। पेमेंट के बाद सर्वर signature जाँचता है, तभी Pro चालू होता है (इस ब्राउज़र में)।
const SVSPay = (() => {
  const API = 'https://svs-ai.sonukumar220.workers.dev';
  const PK = 'svs_pro_v1';
  const pro = () => { try { const p = JSON.parse(localStorage.getItem(PK) || 'null'); return p && p.until > Date.now() ? p : null; } catch (e) { return null; } };
  const loadSdk = () => window.Razorpay ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; s.onerror = () => rej(new Error('Razorpay लोड नहीं हुआ — इंटरनेट देखें')); document.head.appendChild(s);
  });
  const hdr = () => { const q = new URLSearchParams(typeof svsIds === 'function' ? svsIds() : ''); const h = { 'Content-Type': 'application/json' }; if (q.get('svs_dev')) h['X-SVS-Device'] = q.get('svs_dev'); if (q.get('svs_pro')) h['X-SVS-Pro'] = q.get('svs_pro'); return h; };
  const credits = () => fetch(API + '/credits', { headers: hdr() }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok || !Number.isFinite(j.left)) throw new Error(j.error || 'क्रेडिट नहीं मिले'); return j; });
  async function restore(pid) {
    const v = await post('/pay/restore', { payment_id: pid });
    if (!v.ok) throw new Error(v.error || 'नहीं मिला');
    localStorage.setItem(PK, JSON.stringify({ plan: v.plan, payment: pid, token: v.token, at: Date.now(), until: v.until })); render(); return v;
  }
  const post = (p, b) => fetch(API + p, { method: 'POST', headers: hdr(), body: JSON.stringify(b) }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || ('सर्वर ' + r.status)); return j; });
  let buying = false;
  async function buy(plan, say) {
    if (buying) throw new Error("पेमेंट पहले से खुला है"); buying = true;
    try { return await buyOnce(plan, say); } finally { buying = false; }
  }
  async function buyOnce(plan, say) {
    say = say || (() => {});
    say('⏳ पेमेंट खुल रहा है…');
    const [, o] = await Promise.all([loadSdk(), post('/pay/order', { plan })]);
    return new Promise((res, rej) => {
      const rz = new window.Razorpay({ key: o.key_id, order_id: o.order_id, amount: o.amount, currency: o.currency,
        name: 'Smart Video Studio', description: o.label, theme: { color: '#ff7a1a' },
        handler: async r => {
          try {
            say('🔐 पेमेंट जाँच रहे हैं…');
            const v = await post('/pay/verify', Object.assign({}, r, { token: (pro() || {}).token }));
            if (!v.ok) throw new Error('पेमेंट की जाँच फ़ेल');
            const p = { plan: v.plan || plan, payment: r.razorpay_payment_id, token: v.token, at: Date.now(), until: v.until || (Math.max(Date.now(), (pro() || {}).until || 0) + (o.days || 31) * 864e5) };
            localStorage.setItem(PK, JSON.stringify(p)); say('✅ धन्यवाद! 💎 Pro चालू हो गया (पेमेंट ID ' + r.razorpay_payment_id + ')'); render(); res(p);
          } catch (e) { say('⚠️ ' + e.message + ' — पैसे कटे हों तो पेमेंट ID संभालकर रखें।'); rej(e); }
        },
        modal: { ondismiss: () => { say('पेमेंट रद्द किया गया।'); rej(new Error('cancelled')); } } });
      rz.on('payment.failed', e => say('❌ पेमेंट नहीं हुआ: ' + (e.error && e.error.description || '')));
      rz.open();
    });
  }
  async function meter() {
    const m = document.getElementById('svs-credit-meter'); if (!m) return;
    try { const c = await credits(); m.innerHTML = `🪙 आज के क्रेडिट: <b>${c.left}</b> / ${c.limit} बचे <small class="hint">(हर AI काम = 1, रात 12 बजे नए)</small>`; } catch (e) { m.textContent = ''; }
  }
  async function render() {
    const el = document.getElementById('pro-card'); if (!el) return;
    const p = pro();
    setTimeout(meter, 0);
    if (p) { el.innerHTML = `<b>💎 Pro चालू है</b><p class="hint">${new Date(p.until).toLocaleDateString('hi-IN')} तक · पेमेंट ID ${p.payment}</p><p id="svs-credit-meter"></p><a href="pricing.html">और समय जोड़ें →</a>`; return; }
    let plans = { pro_month: { amount: 69900, label: 'Pro — 1 महीना' }, pro_quarter: { amount: 189900, label: 'Pro — 3 महीने' }, pro_year: { amount: 699900, label: 'Pro — 1 साल' } };
    try { const c = await fetch(API + '/pay/config').then(r => r.json()); if (c.plans) plans = c.plans; } catch (e) {}
    const rs = n => '₹' + (n / 100).toLocaleString('en-IN');
    el.innerHTML = `<b>💎 Pro लें</b><p class="hint">रोज़ ज़्यादा AI क्रेडिट; बाकी स्टूडियो मुफ़्त में भी है। UPI, कार्ड, नेटबैंकिंग — Razorpay से सुरक्षित पेमेंट।</p>
      <div class="pro-plans">${Object.entries(plans).map(([k, p]) => `<button class="pro-plan${k === 'pro_year' ? ' best' : ''}" data-plan="${k}"><b>${p.label.replace('Pro — ', '')}</b><span class="price">${rs(p.amount)}</span>${p.note ? `<small>${p.note}</small>` : ''}</button>`).join('')}</div><p id="pro-msg" role="status"></p><p id="svs-credit-meter"></p><a href="pricing.html">📋 पूरा प्लान और फ़र्क देखें →</a>`;
    el.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => buy(b.dataset.plan, t => { const m = document.getElementById('pro-msg'); if (m) m.textContent = t; }).catch(() => {}));
  }
  if (typeof document !== 'undefined') { document.addEventListener('DOMContentLoaded', render); window.addEventListener('svs-credits', meter); }
  return { buy, pro, render, API, credits, restore };
})();
if (typeof module !== 'undefined') module.exports = SVSPay;
