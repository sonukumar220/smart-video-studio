// Smart Video Studio – 🖼️ 4K इमेज स्टूडियो (helpers, browser + node).
// 1) Gemini image models (the user's own key, found at runtime from the models list — names containing "image")
// 2) Pollinations (free fallback, already used by IMG in ai.js)
// 3) Step-wise canvas upscale to 3840×2160 / 2160×3840 + light unsharp mask. Honest label: "AI इमेज, 4K में बड़ी की गई".
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;
  const API = 'https://generativelanguage.googleapis.com/v1beta/';
  // realistic looks only ("2D नहीं") — photorealistic first and default
  const STYLES = {
    photo: { label: '📷 फ़ोटो-रियल (असली जैसा)', en: 'ultra realistic photograph, natural skin texture with pores, 85mm lens, soft natural window light, sharp focus, high detail, true-to-life colors, RAW photo' },
    cinema: { label: '🎬 सिनेमैटिक', en: 'cinematic film still, dramatic soft key light, shallow depth of field, anamorphic lens, rich color grading, photorealistic, highly detailed' },
    pixar3d: { label: '🧸 3D फ़िल्म (Pixar जैसा रियल रेंडर)', en: 'high-end 3D animated feature film render, realistic 3D style like a Pixar movie, subsurface scattering skin, soft global illumination, detailed textures, depth' },
  };
  const KINDS = {
    char: { label: '🧑 किरदार (चेहरा सामने — बोलने वाला)', en: 'single person, front-facing portrait, head and shoulders visible, looking straight at the camera, mouth closed, neutral calm expression, centered in frame, eyes open, plain uncluttered background with depth' },
    scene: { label: '🏞️ दृश्य / बैकग्राउंड', en: 'wide establishing shot, no people, rich depth, foreground and background' },
  };
  const SAFE = 'original fictional person (not a real or famous person), no text, no letters, no watermark, no logo';
  const TARGET = { '16:9': [3840, 2160], '9:16': [2160, 3840] };
  const LABEL = 'AI इमेज, 4K में बड़ी की गई';

  function buildPrompt(text, style, kind) {
    const st = STYLES[style] || STYLES.photo, kd = KINDS[kind] || KINDS.char;
    return [String(text || '').trim().slice(0, 600), kd.en, st.en, SAFE].filter(Boolean).join(', ');
  }
  const hasHindi = s => /[\u0900-\u097F]/.test(s || '');

  // ---- Gemini image models: discovered at runtime, never hard-coded ----
  function pickImageModels(models) {
    const ver = n => { const m = /(\d+(?:\.\d+)?)/.exec(n); return m ? +m[1] : 0; };
    const list = (models || []).map(m => ({ name: String(m.name || '').replace(/^models\//, ''), methods: m.supportedGenerationMethods || [] }))
      .filter(m => /image/i.test(m.name) && !/embed|tts|audio|live/i.test(m.name))
      .map(m => ({ name: m.name, method: m.methods.includes('generateContent') ? 'generateContent' : m.methods.includes('predict') ? 'predict' : null }))
      .filter(m => m.method);
    // generateContent (Gemini "…-image") first, newest + flash first; then Imagen (predict, usually paid)
    return list.sort((a, b) => (a.method === b.method ? 0 : a.method === 'generateContent' ? -1 : 1) || (/flash/i.test(b.name) - /flash/i.test(a.name)) || (ver(b.name) - ver(a.name)) || (/preview|exp/i.test(a.name) - /preview|exp/i.test(b.name)));
  }
  async function geminiImageModels(key, fetchFn) {
    const f = fetchFn || fetch;
    const r = await f(API + 'models?pageSize=200&key=' + encodeURIComponent(key));
    if (!r.ok) throw new Error('Gemini मॉडल सूची: ' + r.status);
    const j = await r.json();
    return pickImageModels(j.models);
  }
  const b64ToBlob = (b64, type) => {
    if (NODE) return { buffer: Buffer.from(b64, 'base64'), type };
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: type || 'image/png' });
  };
  // one model → image blob (throws with .status so the caller can try the next one)
  async function geminiImage(key, model, prompt, ratio, fetchFn) {
    const f = fetchFn || fetch, m = typeof model === 'string' ? { name: model, method: /imagen/i.test(model) ? 'predict' : 'generateContent' } : model;
    const err = async r => { const e = new Error('Gemini ' + m.name + ' ' + r.status); e.status = r.status; try { e.body = (await r.text()).slice(0, 300); } catch (x) {} return e; };
    if (m.method === 'predict') {
      const r = await f(`${API}models/${m.name}:predict?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio: ratio } }) });
      if (!r.ok) throw await err(r);
      const j = await r.json(), p = (j.predictions || [])[0];
      if (!p || !p.bytesBase64Encoded) throw new Error('Gemini: इमेज नहीं लौटी');
      return b64ToBlob(p.bytesBase64Encoded, p.mimeType || 'image/png');
    }
    const body = cfg => JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt + `\nAspect ratio ${ratio}. Return one image.` }] }], generationConfig: cfg });
    const url = `${API}models/${m.name}:generateContent?key=${encodeURIComponent(key)}`;
    let r = await f(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body({ responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: ratio } }) });
    if (r.status === 400) r = await f(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body({ responseModalities: ['TEXT', 'IMAGE'] }) }); // older models: no imageConfig
    if (!r.ok) throw await err(r);
    const j = await r.json(), parts = (j.candidates?.[0]?.content?.parts) || [];
    const im = parts.find(p => (p.inlineData || p.inline_data) && /image/.test((p.inlineData || p.inline_data).mimeType || (p.inlineData || p.inline_data).mime_type || 'image'));
    if (!im) throw new Error('Gemini: इमेज नहीं लौटी' + (parts[0]?.text ? ' — ' + parts[0].text.slice(0, 80) : ''));
    const d = im.inlineData || im.inline_data;
    return b64ToBlob(d.data, d.mimeType || d.mime_type || 'image/png');
  }

  // ---- upscale ----
  // cover-crop rect of a (sw×sh) source for a W×H target
  function coverCrop(sw, sh, W, H) {
    const k = Math.max(W / sw, H / sh), cw = W / k, ch = H / k;
    return { x: (sw - cw) / 2, y: (sh - ch) / 2, w: cw, h: ch };
  }
  // sizes of each ≤2× step from the crop size to the target (last = target)
  function upscalePlan(cw, ch, W, H) {
    const out = []; let w = cw, h = ch;
    while (w * 2 < W && h * 2 < H) { w *= 2; h *= 2; out.push([Math.round(w), Math.round(h)]); }
    out.push([W, H]); return out;
  }
  // unsharp mask in place on RGBA: out = x + amount·(x − blur(x)) where |x − blur| > threshold (separable box blur)
  function unsharp(data, w, h, amount = 0.45, radius = 2, threshold = 2) {
    const n = w * h, tmp = new Uint8ClampedArray(n * 3), bl = new Uint8ClampedArray(n * 3), r = Math.max(1, radius | 0), d = 2 * r + 1;
    for (let y = 0; y < h; y++) { // horizontal
      const row = y * w;
      for (let c = 0; c < 3; c++) {
        let s = 0; for (let k = -r; k <= r; k++) s += data[(row + Math.min(w - 1, Math.max(0, k))) * 4 + c];
        for (let x = 0; x < w; x++) {
          tmp[(row + x) * 3 + c] = s / d;
          const a = Math.max(0, x - r), b = Math.min(w - 1, x + r + 1);
          s += data[(row + b) * 4 + c] - data[(row + a) * 4 + c];
        }
      }
    }
    for (let x = 0; x < w; x++) { // vertical
      for (let c = 0; c < 3; c++) {
        let s = 0; for (let k = -r; k <= r; k++) s += tmp[(Math.min(h - 1, Math.max(0, k)) * w + x) * 3 + c];
        for (let y = 0; y < h; y++) {
          bl[(y * w + x) * 3 + c] = s / d;
          const a = Math.max(0, y - r), b = Math.min(h - 1, y + r + 1);
          s += tmp[(b * w + x) * 3 + c] - tmp[(a * w + x) * 3 + c];
        }
      }
    }
    for (let p = 0; p < n; p++) for (let c = 0; c < 3; c++) {
      const i = p * 4 + c, diff = data[i] - bl[p * 3 + c];
      if (diff > threshold || diff < -threshold) data[i] = data[i] + amount * diff;
    }
    return data;
  }
  // img (HTMLImageElement / ImageBitmap / napi Image / canvas) → W×H canvas. mk(w,h) makes a canvas.
  function upscale(img, W, H, mk, o = {}) {
    const sw = img.width, sh = img.height, cr = coverCrop(sw, sh, W, H);
    let cur = mk(Math.round(cr.w), Math.round(cr.h)); cur.getContext('2d').drawImage(img, cr.x, cr.y, cr.w, cr.h, 0, 0, cur.width, cur.height);
    for (const [w, h] of upscalePlan(cur.width, cur.height, W, H)) {
      const nx = mk(w, h), x = nx.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(cur, 0, 0, w, h); cur = nx;
    }
    if (o.sharpen !== false) {
      const x = cur.getContext('2d'), id = x.getImageData(0, 0, W, H);
      unsharp(id.data, W, H, o.amount ?? 0.45, o.radius ?? Math.max(1, Math.round(Math.min(W, H) / 1080)), 2);
      x.putImageData(id, 0, 0);
    }
    return cur;
  }

  // ---- library (which 4K images the user made; blobs live in IndexedDB via SVSStore) ----
  const LK = 'svs_img4k_v1';
  function lib(storage) { try { return JSON.parse(storage.getItem(LK) || '[]'); } catch (e) { return []; } }
  function libAdd(storage, it) { const l = lib(storage).filter(x => x.assetId !== it.assetId); l.unshift(it); storage.setItem(LK, JSON.stringify(l.slice(0, 80))); return it; }
  function libDel(storage, id) { storage.setItem(LK, JSON.stringify(lib(storage).filter(x => x.assetId !== id))); }

  // pending "इस्तेमाल करें" hand-off to the editor (sessionStorage)
  const PK = 'svs_use_media';
  const setPending = (storage, p) => storage.setItem(PK, JSON.stringify(p));
  function takePending(storage, pid) { try { const p = JSON.parse(storage.getItem(PK) || 'null'); if (p && p.pid === pid) { storage.removeItem(PK); return p; } } catch (e) {} return null; }

  const I = { STYLES, KINDS, TARGET, LABEL, SAFE, buildPrompt, hasHindi, pickImageModels, geminiImageModels, geminiImage, coverCrop, upscalePlan, unsharp, upscale, lib, libAdd, libDel, LK, PK, setPending, takePending };
  if (NODE) module.exports = I; else root.SVSImg4K = I;
})(this);
