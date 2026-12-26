// node tests/photo.test.js — 🖼️ 4K इमेज स्टूडियो (Gemini model discovery, prompts, 4K upscale) + 📸 फ़ोटो किरदार
const assert = require('assert'), path = require('path'), fs = require('fs');
const K = require('../img4k.js');
const { createCanvas, loadImage } = require(path.join(__dirname, '../render-kit/node_modules/@napi-rs/canvas'));
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const mk = (w, h) => createCanvas(w, h);

(async () => {
  // ---------- 4K image studio ----------
  const models = [
    { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-2.0-flash-preview-image-generation', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-2.5-flash-image', supportedGenerationMethods: ['generateContent', 'countTokens'] },
    { name: 'models/imagen-4.0-generate-001', supportedGenerationMethods: ['predict'] },
    { name: 'models/gemini-embedding-image-001', supportedGenerationMethods: ['embedContent'] },
    { name: 'models/gemini-2.5-flash-preview-tts', supportedGenerationMethods: ['generateContent'] },
  ];
  const pick = K.pickImageModels(models);
  ok(pick.length === 3 && pick.every(m => /image/i.test(m.name)), 'only image models (by name) with a usable method');
  ok(pick[0].name === 'gemini-2.5-flash-image' && pick[0].method === 'generateContent', 'newest flash image model first: ' + pick[0].name);
  ok(pick[pick.length - 1].method === 'predict', 'Imagen (predict) last');
  ok(K.pickImageModels([]).length === 0 && K.pickImageModels(undefined).length === 0, 'empty list');
  ok(Object.keys(K.STYLES)[0] === 'photo' && !K.STYLES.desi2d && K.STYLES.cinema && K.STYLES.pixar3d, 'photoreal first/default, no 2D style');
  const pr = K.buildPrompt('किसान दादा जी', 'photo', 'char');
  ok(pr.includes('किसान') && /realistic photograph/.test(pr) && /front-facing/.test(pr) && /not a real or famous person/.test(pr), 'prompt: text + style + portrait + safety');
  ok(K.hasHindi('दादा') && !K.hasHindi('farmer'), 'hindi detect');
  // generateContent mock (falls back without imageConfig on 400)
  const png = createCanvas(4, 4).toBuffer('image/png').toString('base64');
  let calls = [];
  const fakeFetch = async (url, o) => { calls.push({ url, body: o && JSON.parse(o.body) });
    if (/models\?/.test(url)) return { ok: true, json: async () => ({ models }) };
    if (calls.length === 1) return { ok: false, status: 400, text: async () => 'imageConfig' };
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'ok' }, { inlineData: { mimeType: 'image/png', data: png } }] } }] }) }; };
  const r = await K.geminiImage('KEY', pick[0], 'p', '16:9', fakeFetch);
  ok(r.buffer.length > 20 && r.type === 'image/png', 'gemini inline image decoded');
  ok(calls[0].body.generationConfig.imageConfig.aspectRatio === '16:9' && !calls[1].body.generationConfig.imageConfig, 'retry without imageConfig');
  ok(/gemini-2\.5-flash-image:generateContent\?key=KEY/.test(calls[0].url), 'REST url');
  calls = []; const im2 = await K.geminiImage('KEY', pick[2], 'p', '9:16', async (u, o) => { calls.push({ u, b: JSON.parse(o.body) }); return { ok: true, json: async () => ({ predictions: [{ bytesBase64Encoded: png, mimeType: 'image/png' }] }) }; });
  ok(/:predict/.test(calls[0].u) && calls[0].b.parameters.aspectRatio === '9:16' && im2.buffer.length > 20, 'imagen predict');
  await assert.rejects(K.geminiImage('KEY', pick[0], 'p', '16:9', async () => ({ ok: false, status: 429, text: async () => 'quota' })), e => e.status === 429); n++;
  const ml = await K.geminiImageModels('KEY', async () => ({ ok: true, json: async () => ({ models }) })); ok(ml.length === 3, 'model discovery via list');
  // upscale
  const cc = K.coverCrop(1024, 1024, 3840, 2160); ok(Math.abs(cc.w / cc.h - 16 / 9) < 1e-6 && cc.x === 0, 'cover crop');
  const plan = K.upscalePlan(768, 432, 3840, 2160); ok(plan.length === 3 && plan[plan.length - 1][0] === 3840 && plan.every((p, i) => i === 0 || p[0] <= plan[i - 1][0] * 2 + 1), 'step-wise ≤2× plan ' + JSON.stringify(plan));
  const d = new Uint8ClampedArray(9 * 4 * 4).fill(100); for (let i = 0; i < 9 * 4; i++) d[i * 4 + 3] = 255; d[(1 * 9 + 4) * 4] = 200;
  K.unsharp(d, 9, 4, 0.5, 1, 2); ok(d[(1 * 9 + 4) * 4] > 200 && d[(1 * 9 + 3) * 4] < 100, 'unsharp boosts the edge');
  const src = createCanvas(640, 360), sx = src.getContext('2d'); const g = sx.createLinearGradient(0, 0, 640, 0); g.addColorStop(0, '#203040'); g.addColorStop(1, '#e0c090'); sx.fillStyle = g; sx.fillRect(0, 0, 640, 360); sx.fillStyle = '#fff'; sx.fillRect(300, 150, 40, 60);
  const t0 = Date.now(), big = K.upscale(src, 3840, 2160, mk);
  ok(big.width === 3840 && big.height === 2160, '16:9 → 3840×2160 in ' + (Date.now() - t0) + ' ms');
  const v = K.upscale(src, 2160, 3840, mk, { sharpen: false }); ok(v.width === 2160 && v.height === 3840, '9:16 → 2160×3840');
  const px = big.getContext('2d').getImageData(1920, 1080, 1, 1).data; ok(px[0] > 200 && px[3] === 255, 'content kept after upscale');
  // library + pending hand-off
  const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; };
  const st = mem(); K.libAdd(st, { assetId: 'a1' }); K.libAdd(st, { assetId: 'a2' }); K.libAdd(st, { assetId: 'a1', prompt: 'x' });
  ok(K.lib(st).map(x => x.assetId).join() === 'a1,a2' && K.lib(st)[0].prompt === 'x', 'library newest first, no duplicates'); K.libDel(st, 'a2'); ok(K.lib(st).length === 1, 'delete');
  K.setPending(st, { pid: 'p1', assetId: 'a1', as: 'bg' }); ok(K.takePending(st, 'p2') === null && K.takePending(st, 'p1').as === 'bg' && K.takePending(st, 'p1') === null, 'pending once, per project');

  if (fs.existsSync(path.join(__dirname, '../photo.js'))) await require('./photo-part2.js')({ ok, mk, createCanvas, loadImage, n: () => n });
  console.log(`✅ photo.test.js: ${n} जाँच पास`);
})().catch(e => { console.error(e); process.exit(1); });
