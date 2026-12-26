// Smart Video Studio – 📸 फ़ोटो किरदार (photo puppet). Same code in the editor preview, phone WebM and server MP4 (render-kit).
// Layer: { kind:'photo', assetId (= mediaId), face:{x,y,w,h}, mouth:{x,y,w}, eyes:[{x,y,r}], motion:{cam,depth,head,breath,blink} }
//   face/mouth/eyes are fractions of the image (x,y,w,h of width/height; r and mouth.w of the image width).
// 2.5D depth: the person (soft matte from the face box + colour difference to an inpainted background) and the background
// plate (person region filled by push-pull inpainting) move at different rates under a slow dolly / orbit camera.
// Head: per-pixel warp around the face (3D-ish yaw on a sphere, nod, sway), jaw drop + pucker for the visemes A–H/X,
// a drawn mouth cavity (teeth, tongue) in colours sampled from the photo, and eyelids for blinking.
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ease = p => { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); };
  const TAU = Math.PI * 2;

  // ---- canvas factory (browser: <canvas>; node: @napi-rs/canvas from render-kit, or setCanvas(createCanvas)) ----
  let MK = null;
  function setCanvas(f) { MK = f; }
  function mk(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (MK) return MK(w, h);
    if (typeof document !== 'undefined' && document.createElement) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    if (NODE) { const p = require('path'); for (const m of [p.join(__dirname, 'render-kit/node_modules/@napi-rs/canvas'), '@napi-rs/canvas']) { try { MK = require(m).createCanvas; return MK(w, h); } catch (e) {} } }
    throw new Error('photo.js: canvas नहीं मिला');
  }

  // ---- visemes → mouth shape (jaw: 0..1 open, puck: + narrower / − wider, teeth, tongue) ----
  const VIS = {
    X: { jaw: 0, puck: 0, teeth: 0, tongue: 0 }, A: { jaw: 0, puck: 0.04, teeth: 0, tongue: 0 },
    B: { jaw: 0.22, puck: -0.08, teeth: 1, tongue: 0 }, C: { jaw: 0.5, puck: -0.04, teeth: 0.7, tongue: 0.3 },
    D: { jaw: 0.85, puck: -0.06, teeth: 0.6, tongue: 0.5 }, E: { jaw: 0.55, puck: 0.22, teeth: 0.3, tongue: 0.3 },
    F: { jaw: 0.28, puck: 0.38, teeth: 0.2, tongue: 0 }, G: { jaw: 0.16, puck: -0.04, teeth: 1, tongue: 0 },
    H: { jaw: 0.5, puck: 0, teeth: 0.5, tongue: 1 },
  };
  const CAMS = { orbit: '🌀 3D घुमाव (डॉली + ऑर्बिट)', dolly: '🔍 धीरे पास (डॉली-इन)', out: '🔭 धीरे दूर (डॉली-आउट)', none: '— स्थिर कैमरा' };
  const MOTION = { cam: 'orbit', depth: 1, head: 1, breath: true, blink: true };

  // ---- face setup ----
  function featuresFromFace(face) {
    const cx = face.x + face.w / 2;
    return {
      eyes: [{ x: +(cx - face.w * 0.2).toFixed(4), y: +(face.y + face.h * 0.42).toFixed(4), r: +(face.w * 0.085).toFixed(4) },
        { x: +(cx + face.w * 0.2).toFixed(4), y: +(face.y + face.h * 0.42).toFixed(4), r: +(face.w * 0.085).toFixed(4) }],
      mouth: { x: +cx.toFixed(4), y: +(face.y + face.h * 0.79).toFixed(4), w: +(face.w * 0.36).toFixed(4) },
    };
  }
  // a front-facing portrait, face centred in the upper part (good default for the 4K studio "किरदार" images)
  function defaults(iw, ih) {
    const land = iw >= ih, fh = (land ? 0.34 : 0.22) * ih, fw = fh * 0.76, cx = 0.5 * iw, cy = (land ? 0.38 : 0.34) * ih;
    const face = { x: +((cx - fw / 2) / iw).toFixed(4), y: +((cy - fh / 2) / ih).toFixed(4), w: +(fw / iw).toFixed(4), h: +(fh / ih).toFixed(4) };
    return { face, ...featuresFromFace(face) };
  }
  // FaceDetector (browser Shape Detection API) result → face/eyes/mouth fractions; null if nothing useful
  function fromDetection(det, iw, ih) {
    if (!det || !det.boundingBox) return null;
    const b = det.boundingBox, face = { x: b.x / iw, y: b.y / ih, w: b.width / iw, h: b.height / ih }, f = featuresFromFace(face);
    (det.landmarks || []).forEach(l => {
      const p = l.locations && l.locations.length ? l.locations.reduce((a, q) => ({ x: a.x + q.x / l.locations.length, y: a.y + q.y / l.locations.length }), { x: 0, y: 0 }) : null; if (!p) return;
      if (l.type === 'mouth') { f.mouth.x = p.x / iw; f.mouth.y = p.y / ih; }
      if (l.type === 'eye') { const i = p.x / iw < face.x + face.w / 2 ? 0 : 1; f.eyes[i].x = p.x / iw; f.eyes[i].y = p.y / ih; }
    });
    return { face, eyes: f.eyes, mouth: f.mouth };
  }

  function layer(assetId, o = {}) {
    const d = o.iw && o.ih ? defaults(o.iw, o.ih) : defaults(16, 9);
    return { id: o.id || 'ph' + Math.random().toString(36).slice(2, 8), kind: 'photo', assetId, mediaId: assetId, castId: o.castId || null, name: o.name || '📸 फ़ोटो किरदार',
      start: o.start || 0, dur: o.dur || 5, action: 'none', flip: false, fadeIn: 0, fadeOut: 0, locked: false, hidden: false,
      keys: [{ t: 0, x: 0.5, y: 1, s: o.s || 1 }], face: o.face || d.face, eyes: o.eyes || d.eyes, mouth: o.mouth || d.mouth, motion: { ...MOTION, ...(o.motion || {}) } };
  }
  const assetOf = L => L.assetId || L.mediaId;
  function normalize(L) { // old/partial layers → complete (never throws)
    if (!L.face) Object.assign(L, defaults(16, 9));
    if (!L.mouth || !L.eyes) Object.assign(L, featuresFromFace(L.face), L.mouth ? { mouth: L.mouth } : {}, L.eyes ? { eyes: L.eyes } : {});
    L.motion = { ...MOTION, ...(L.motion || {}) }; if (!L.assetId && L.mediaId) L.assetId = L.mediaId; return L;
  }

  // ---- geometry in image pixels ----
  function geo(L, iw, ih) {
    const f = L.face, fx = f.x * iw, fy = f.y * ih, fw = f.w * iw, fh = f.h * ih, cx = fx + fw / 2;
    const m = L.mouth || featuresFromFace(f).mouth;
    const g = { fx, fy, fw, fh, cx, hx: cx, hy: fy + fh * 0.4, rx: fw * 0.64, ry: fh * 0.78, mx: m.x * iw, my: m.y * ih, mw: Math.max(4, m.w * iw), chin: fy + fh * 1.02,
      nx: cx, ny: fy + fh * 1.35, eyes: (L.eyes || []).map(e => ({ x: e.x * iw, y: e.y * ih, r: Math.max(2, e.r * iw) })) };
    // warp region: everything the head displacement can touch
    const x0 = Math.max(0, Math.floor(g.hx - g.rx * 1.42)), x1 = Math.min(iw, Math.ceil(g.hx + g.rx * 1.42));
    const y0 = Math.max(0, Math.floor(g.hy - g.ry * 1.42)), y1 = Math.min(ih, Math.ceil(Math.max(g.hy + g.ry * 1.42, g.chin + fh * 0.36)));
    g.R = { x: x0, y: y0, w: Math.max(2, x1 - x0), h: Math.max(2, y1 - y0) };
    return g;
  }
  // person shape: head ellipse ∪ neck ∪ shoulders/torso. k scales the shapes (core < 1 < outer). Returns 0..1 (soft).
  function shape(g, x, y, k, soft) {
    const e = soft || 0.08;
    const head = Math.hypot((x - g.hx) / (g.rx * k), (y - g.hy) / (g.ry * k));
    let a = 1 - ss(1 - e, 1 + e, head);
    const nk = Math.abs(x - g.cx) / (g.fw * 0.34 * k); if (y > g.fy + g.fh * 0.7 && y < g.fy + g.fh * 1.8) a = Math.max(a, 1 - ss(1 - e * 2, 1 + e * 2, nk));
    const ty = g.fy + g.fh * 2.1, tor = Math.hypot((x - g.cx) / (g.fw * 1.6 * k), (y - ty) / (g.fh * 0.85 * k));
    a = Math.max(a, 1 - ss(1 - e, 1 + e, tor));
    if (y > ty) a = Math.max(a, 1 - ss(1 - e, 1 + e, Math.abs(x - g.cx) / (g.fw * 1.6 * k)));
    return a;
  }

  // push-pull inpainting: fills rgb where hole≈1 from the surroundings (pure JS, tiny resolution)
  function inpaint(rgb, w, h, hole) {
    const lv = [{ w, h, c: Float32Array.from(rgb), a: Float32Array.from(hole, v => 1 - v) }];
    while (lv[lv.length - 1].w > 1 || lv[lv.length - 1].h > 1) {
      const p = lv[lv.length - 1], nw = Math.ceil(p.w / 2), nh = Math.ceil(p.h / 2), c = new Float32Array(nw * nh * 3), a = new Float32Array(nw * nh);
      for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
        let ws = 0, r = 0, gg = 0, b = 0;
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const sx = Math.min(p.w - 1, 2 * x + dx), sy = Math.min(p.h - 1, 2 * y + dy), i = sy * p.w + sx, wv = p.a[i]; ws += wv; r += p.c[i * 3] * wv; gg += p.c[i * 3 + 1] * wv; b += p.c[i * 3 + 2] * wv; }
        const o = y * nw + x; if (ws > 1e-6) { c[o * 3] = r / ws; c[o * 3 + 1] = gg / ws; c[o * 3 + 2] = b / ws; } a[o] = Math.min(1, ws);
      }
      lv.push({ w: nw, h: nh, c, a });
    }
    for (let L = lv.length - 2; L >= 0; L--) {
      const f = lv[L], co = lv[L + 1];
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        const i = y * f.w + x, wv = f.a[i]; if (wv >= 0.999) continue;
        const gx = clamp((x + 0.5) / 2 - 0.5, 0, co.w - 1), gy = clamp((y + 0.5) / 2 - 0.5, 0, co.h - 1), x0 = Math.floor(gx), y0 = Math.floor(gy), x1 = Math.min(co.w - 1, x0 + 1), y1 = Math.min(co.h - 1, y0 + 1), ax = gx - x0, ay = gy - y0;
        for (let ch = 0; ch < 3; ch++) {
          const v = lerp(lerp(co.c[(y0 * co.w + x0) * 3 + ch], co.c[(y0 * co.w + x1) * 3 + ch], ax), lerp(co.c[(y1 * co.w + x0) * 3 + ch], co.c[(y1 * co.w + x1) * 3 + ch], ax), ay);
          f.c[i * 3 + ch] = f.c[i * 3 + ch] * wv + v * (1 - wv);
        }
        f.a[i] = 1;
      }
    }
    return lv[0].c;
  }

  // ---- per image + face cache: matte, plate, sprite, colours, warp texture ----
  const CACHE = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function prepare(img, L) {
    const iw = img.width, ih = img.height, key = JSON.stringify([L.face, L.mouth, L.eyes]);
    let per = CACHE && CACHE.get(img); if (per && per.key === key) return per;
    const g = geo(L, iw, ih);
    // analysis copy (≤ 768 px wide)
    const aw = Math.min(768, iw), ah = Math.max(1, Math.round(ih * aw / iw)), sc = iw / aw;
    const an = mk(aw, ah), ax = an.getContext('2d'); ax.drawImage(img, 0, 0, aw, ah);
    const px = ax.getImageData(0, 0, aw, ah).data;
    // matte: feathered face + body shape from the face box (robust on any photo). The plate hole sits inside the
    // sprite's opaque part, so a still frame is exactly the original photo; only motion reveals the inpainted fill.
    const mt = mk(aw, ah), mx = mt.getContext('2d'), md = mx.createImageData(aw, ah), hl = mk(aw, ah), hx = hl.getContext('2d'), hd = hx.createImageData(aw, ah);
    const rgb = new Float32Array(aw * ah * 3), hole = new Float32Array(aw * ah), ha = new Float32Array(aw * ah);
    for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
      const p = y * aw + x, i = p * 4, X = (x + 0.5) * sc, Y = (y + 0.5) * sc;
      const a = shape(g, X, Y, 1.1, 0.12); md.data[i] = md.data[i + 1] = md.data[i + 2] = 255; md.data[i + 3] = Math.round(a * 255);
      ha[p] = shape(g, X, Y, 0.92, 0.08); hole[p] = shape(g, X, Y, 1.0, 0.04) > 0.02 ? 1 : 0;
      rgb[p * 3] = px[i]; rgb[p * 3 + 1] = px[i + 1]; rgb[p * 3 + 2] = px[i + 2];
    }
    const bgc = inpaint(rgb, aw, ah, hole); // background behind the person: push-pull fill from the surroundings
    for (let p = 0; p < aw * ah; p++) { const i = p * 4; hd.data[i] = bgc[p * 3]; hd.data[i + 1] = bgc[p * 3 + 1]; hd.data[i + 2] = bgc[p * 3 + 2]; hd.data[i + 3] = Math.round(ha[p] * 255); }
    mx.putImageData(md, 0, 0); hx.putImageData(hd, 0, 0);
    const sprite = mk(iw, ih), spc = sprite.getContext('2d'); spc.drawImage(img, 0, 0);
    spc.globalCompositeOperation = 'destination-in'; spc.imageSmoothingEnabled = true; spc.drawImage(mt, 0, 0, iw, ih); spc.globalCompositeOperation = 'source-over';
    const plate = mk(iw, ih), plc = plate.getContext('2d'); plc.drawImage(img, 0, 0); plc.imageSmoothingEnabled = true; plc.drawImage(hl, 0, 0, iw, ih);
    // colours sampled from the photo
    const avg = (X, Y, r) => { let n = 0; const o = [0, 0, 0]; const R = Math.max(1, Math.round(r / sc)), cx = Math.round(X / sc), cy = Math.round(Y / sc);
      for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) { if (x < 0 || y < 0 || x >= aw || y >= ah) continue; const i = (y * aw + x) * 4; o[0] += px[i]; o[1] += px[i + 1]; o[2] += px[i + 2]; n++; }
      return n ? o.map(v => Math.round(v / n)) : [200, 150, 120]; };
    const skin = avg(g.cx - g.fw * 0.24, g.fy + g.fh * 0.62, g.fw * 0.05).map((v, i) => Math.round((v + avg(g.cx + g.fw * 0.24, g.fy + g.fh * 0.62, g.fw * 0.05)[i]) / 2));
    const lip = avg(g.mx, g.my + g.fh * 0.025, g.mw * 0.12), lids = g.eyes.map(e => avg(e.x, e.y - e.r * 1.5, e.r * 0.5));
    per = { key, iw, ih, g, sprite, plate, skin, lip, lids, tex: {} };
    if (CACHE) CACHE.set(img, per);
    return per;
  }
  // warp texture (the sprite inside the warp region) at a power-of-two level, premultiplied RGBA
  function texAt(per, f) {
    if (per.tex[f]) return per.tex[f];
    const R = per.g.R, w = Math.max(2, Math.round(R.w * f)), h = Math.max(2, Math.round(R.h * f)), c = mk(w, h), x = c.getContext('2d');
    x.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
    x.drawImage(per.sprite, R.x, R.y, R.w, R.h, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, pm = new Float32Array(w * h * 4);
    for (let i = 0; i < w * h; i++) { const a = d[i * 4 + 3] / 255; pm[i * 4] = d[i * 4] * a; pm[i * 4 + 1] = d[i * 4 + 1] * a; pm[i * 4 + 2] = d[i * 4 + 2] * a; pm[i * 4 + 3] = d[i * 4 + 3]; }
    const out = mk(w, h);
    return (per.tex[f] = { w, h, pm, out, ox: out.getContext('2d'), id: null });
  }

  // ---- motion at local time ----
  function blinkAt(lt, seed) {
    for (const k of [Math.floor(lt / 4) - 1, Math.floor(lt / 4)]) {
      const st = k * 4 + 0.4 + hash(k * 7.3 + seed) * 3, d = lt - st;
      if (d >= 0 && d < 0.18) return Math.pow(1 - Math.abs(d - 0.07) / 0.11, 0.6) || 0;
    }
    return 0;
  }
  function mouthAt(visAt, t) { // smoothed viseme mix
    const o = { jaw: 0, puck: 0, teeth: 0, tongue: 0 };
    [[0, 0.5], [0.035, 0.3], [0.07, 0.2]].forEach(([dt, w]) => { const v = VIS[visAt(t - dt)] || VIS.X; for (const k in o) o[k] += v[k] * w; });
    return o;
  }
  function procVis(t, seed) { const k = Math.floor(t * 7.5), r = hash(k * 3.1 + seed); return r < 0.18 ? 'A' : r < 0.4 ? 'C' : r < 0.58 ? 'D' : r < 0.72 ? 'B' : r < 0.86 ? 'E' : 'F'; }
  function motionAt(L, lt, talking) {
    const m = L.motion || MOTION, seed = ((L.id || '').length * 13 + 7) % 97, D = clamp(+m.depth || 0, 0, 2), Hs = clamp(m.head ?? 1, 0, 2);
    const p = clamp(lt / Math.max(0.1, L.dur || 5), 0, 1), e = ease(p);
    let z = 1, orb = 0;
    if (m.cam === 'orbit') { z = 1 + 0.06 * e; orb = Math.sin(TAU * lt / 10 + seed); }
    else if (m.cam === 'dolly') z = 1 + 0.10 * e;
    else if (m.cam === 'out') z = 1.10 - 0.10 * e;
    const yaw = Hs * (0.09 * Math.sin(TAU * lt / 7.3 + seed) + 0.03 * Math.sin(TAU * lt / 2.9 + 1)) + orb * 0.07 * D * (Hs ? 1 : 0);
    const pitch = Hs * (0.045 * Math.sin(TAU * lt / 5.1 + seed * 0.3) + (talking ? 0.025 * Math.sin(TAU * lt * 1.7) : 0));
    const roll = Hs * 0.022 * Math.sin(TAU * lt / 6.2 + seed * 0.7);
    const breath = m.breath === false ? 0 : 0.006 * Math.sin(TAU * lt / 3.8 + seed);
    return { z, orb, D, yaw, pitch, roll, breath, blink: m.blink === false ? 0 : blinkAt(lt, seed), seed };
  }

  // displacement (image px) at a point; G holds the frame's warp parameters
  function disp(G, x, y, out) {
    let dx = 0, dy = 0;
    const u = (x - G.hx) / G.rx, v = (y - G.hy) / G.ry, r2 = u * u + v * v;
    if (r2 < 1.9) {
      const w = 1 - ss(0.8, 1.35, Math.sqrt(r2));
      if (w > 0) {
        const z = r2 < 1 ? Math.sqrt(1 - r2) : 0;
        dx += G.rx * (u * (G.cy - 1) + z * G.sy) * w * 0.85;       // yaw: turn on a sphere (centre moves, rim stays)
        dy += G.ry * (v * (G.cp - 1) + z * G.sp) * w * 0.85;       // pitch: nod
        const a = G.roll * w, px = x - G.nx, py = y - G.ny, ca = Math.cos(a) - 1, sa = Math.sin(a); // roll/sway around the neck
        dx += px * ca - py * sa; dy += px * sa + py * ca;
      }
    }
    if (G.jaw > 0.01 || Math.abs(G.puck) > 0.01) {
      const ax = Math.abs(x - G.mx) / G.fw, hxw = 1 - ss(0.25, 0.8, ax);
      if (hxw > 0) {
        if (G.jaw > 0.01) dy += G.jaw * ss(G.my - 0.004 * G.fh, G.my + (0.05 + 0.3 * ax) * G.fh, y) * (1 - ss(G.chin, G.chin + 0.32 * G.fh, y)) * hxw;
        const rm = Math.hypot((x - G.mx) / (G.mw * 0.85), (y - G.my) / (G.fh * 0.12));
        if (rm < 1) dx -= (x - G.mx) * G.puck * (1 - ss(0.45, 1, rm));
      }
    }
    out.x = dx; out.y = dy; return out;
  }
  function warpParams(g, mo, mouth) {
    return { hx: g.hx, hy: g.hy, rx: g.rx, ry: g.ry, nx: g.nx, ny: g.ny, mx: g.mx, my: g.my, mw: g.mw, fw: g.fw, fh: g.fh, chin: g.chin,
      cy: Math.cos(mo.yaw), sy: Math.sin(mo.yaw), cp: Math.cos(mo.pitch), sp: Math.sin(mo.pitch), roll: mo.roll, jaw: mouth.jaw * g.fh * 0.16, puck: mouth.puck * 0.5 };
  }
  // inverse-map the warp region into tex.out (canvas) — premultiplied bilinear, then un-premultiply
  function warp(per, f, G) {
    const T = texAt(per, f), R = per.g.R, { w, h, pm } = T;
    if (!T.id) T.id = T.ox.createImageData(w, h);
    const o = T.id.data, d = { x: 0, y: 0 }, inv = 1 / f;
    for (let j = 0; j < h; j++) {
      const Y = R.y + (j + 0.5) * inv;
      for (let i = 0; i < w; i++) {
        const X = R.x + (i + 0.5) * inv; disp(G, X, Y, d);
        const sx = clamp((X - d.x - R.x) * f - 0.5, 0, w - 1), sy = clamp((Y - d.y - R.y) * f - 0.5, 0, h - 1);
        const x0 = sx | 0, y0 = sy | 0, x1 = x0 + 1 < w ? x0 + 1 : x0, y1 = y0 + 1 < h ? y0 + 1 : y0, a = sx - x0, b = sy - y0;
        const i00 = (y0 * w + x0) * 4, i10 = (y0 * w + x1) * 4, i01 = (y1 * w + x0) * 4, i11 = (y1 * w + x1) * 4, k00 = (1 - a) * (1 - b), k10 = a * (1 - b), k01 = (1 - a) * b, k11 = a * b, q = (j * w + i) * 4;
        const al = pm[i00 + 3] * k00 + pm[i10 + 3] * k10 + pm[i01 + 3] * k01 + pm[i11 + 3] * k11;
        if (al < 0.5) { o[q + 3] = 0; continue; }
        const ia = 255 / al;
        o[q] = (pm[i00] * k00 + pm[i10] * k10 + pm[i01] * k01 + pm[i11] * k11) * ia;
        o[q + 1] = (pm[i00 + 1] * k00 + pm[i10 + 1] * k10 + pm[i01 + 1] * k01 + pm[i11 + 1] * k11) * ia;
        o[q + 2] = (pm[i00 + 2] * k00 + pm[i10 + 2] * k10 + pm[i01 + 2] * k01 + pm[i11 + 2] * k11) * ia;
        o[q + 3] = al;
      }
    }
    T.ox.putImageData(T.id, 0, 0);
    return T.out;
  }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const shadeC = (c, k) => c.map(v => clamp(Math.round(v * k), 0, 255));

  function drawMouth(ctx, per, G, mouth, mp) {
    if (G.jaw < 0.6) return;
    const hw = per.g.mw * 0.5 * (1 - mouth.puck * 0.45) * 0.95, hh = Math.max(1, G.jaw * 0.5), cx = mp.x, cy = mp.y + G.jaw * 0.5;
    ctx.save(); ctx.translate(cx, cy);
    const dark = [42, 14, 16];
    ctx.save(); ctx.scale(hw, hh);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, rgba(dark, 0.98)); gr.addColorStop(0.55, rgba(dark, 0.94)); gr.addColorStop(0.8, rgba(shadeC(per.lip, 0.45), 0.75)); gr.addColorStop(1, rgba(shadeC(per.lip, 0.8), 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 0.84, 0.8, 0, 0, TAU); ctx.clip();
    if (mouth.teeth > 0.05) { // upper teeth band
      const tg = ctx.createLinearGradient(0, -0.85, 0, -0.1); tg.addColorStop(0, `rgba(214,204,190,${0.8 * mouth.teeth})`); tg.addColorStop(1, `rgba(150,128,118,${0.5 * mouth.teeth})`);
      ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(0, -0.95, 0.62, 0.5 + 0.25 * (1 - mouth.jaw), 0, 0, TAU); ctx.fill();
    }
    if (mouth.tongue > 0.05) { ctx.fillStyle = `rgba(178,72,78,${0.85 * mouth.tongue})`; ctx.beginPath(); ctx.ellipse(0, 0.75, 0.62, 0.42, 0, 0, TAU); ctx.fill(); }
    ctx.restore(); ctx.restore();
  }
  function drawLids(ctx, per, G, b) {
    if (b < 0.03) return;
    per.g.eyes.forEach((e, i) => {
      const d = disp(G, e.x, e.y, { x: 0, y: 0 }), x = e.x + d.x, y = e.y + d.y, rx = e.r * 1.45, ry = e.r * 0.85, c = per.lids[i] || per.skin;
      ctx.save(); ctx.shadowColor = rgba(c, 0.9); ctx.shadowBlur = e.r * 0.35;
      const lg = ctx.createLinearGradient(0, y - ry * 1.7, 0, y + ry); lg.addColorStop(0, rgba(c, 1)); lg.addColorStop(1, rgba(shadeC(c, 0.86), 1));
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x - rx, y);
      ctx.quadraticCurveTo(x, y - ry * 2.1, x + rx, y);
      ctx.quadraticCurveTo(x, y - ry * 1.5 + ry * 3.1 * b, x - rx, y); ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = `rgba(35,22,20,${0.75 * b})`; ctx.lineWidth = Math.max(1, e.r * 0.13); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - rx * 0.92, y + ry * 0.05); ctx.quadraticCurveTo(x, y - ry * 1.5 + ry * 3.1 * b - ry * 0.05, x + rx * 0.92, y + ry * 0.05); ctx.stroke();
      ctx.restore();
    });
  }

  // ---- draw one photo layer. st = layerState (bottom-centre box), o = { lt, visAt(t)→viseme, talking } ----
  function draw(ctx, img, L, st, o = {}) {
    normalize(L);
    const per = prepare(img, L), g = per.g, iw = per.iw, ih = per.ih, lt = o.lt || 0;
    const bw = st.w, bh = st.h, X0 = st.x - bw / 2, Y0 = st.y - bh, k = bh / ih;
    const mo = motionAt(L, lt, !!o.talking), visAt = o.visAt || (() => 'X');
    const mouth = o.talking ? mouthAt(tt => visAt(tt) || procVis(tt, mo.seed), lt) : { jaw: 0, puck: 0, teeth: 0, tongue: 0 };
    const G = warpParams(g, mo, mouth);
    const F = { x: g.cx, y: g.fy + g.fh * 0.5 }, over = mo.D > 0 || L.motion.cam !== 'none' ? 1.045 : 1;
    const zp = over * mo.z, zb = over * (1 + (mo.z - 1) * (1 - 0.55 * Math.min(1, mo.D)));
    const opx = mo.orb * 0.007 * iw * mo.D, obx = -mo.orb * 0.004 * iw * mo.D, opy = Math.cos(TAU * lt / 10 + mo.seed) * 0.003 * ih * mo.D;
    // warp resolution ~ output pixels (power of two ≤ 1)
    const scr = Math.abs(k * zp * (ctx.getTransform ? Math.hypot(ctx.getTransform().a, ctx.getTransform().b) : 1));
    let f = 1; while (f > 0.126 && f / 2 >= scr * 1.05) f /= 2;
    ctx.save(); ctx.globalAlpha = st.alpha ?? 1;
    ctx.beginPath(); ctx.rect(X0, Y0, bw, bh); ctx.clip();
    ctx.translate(X0, Y0); if (L.flip) { ctx.translate(bw, 0); ctx.scale(-1, 1); } ctx.scale(k, k);
    // background plate (slower)
    ctx.save(); ctx.translate(obx, -opy * 0.5); ctx.translate(F.x, F.y); ctx.scale(zb, zb); ctx.translate(-F.x, -F.y);
    ctx.drawImage(per.plate, 0, 0); ctx.restore();
    // person (faster) + breathing anchored at the bottom
    ctx.save(); ctx.translate(opx, opy); ctx.translate(F.x, F.y); ctx.scale(zp, zp); ctx.translate(-F.x, -F.y);
    ctx.translate(F.x, ih); ctx.scale(1 + mo.breath * 0.35, 1 + mo.breath); ctx.translate(-F.x, -ih);
    const R = g.R;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, iw, ih); ctx.rect(R.x + 2, R.y + 2, R.w - 4, R.h - 4); ctx.clip('evenodd'); ctx.drawImage(per.sprite, 0, 0); ctx.restore();
    ctx.drawImage(warp(per, f, G), R.x, R.y, R.w, R.h);
    const Gh = { ...G, jaw: 0, puck: 0 }, md = disp(Gh, g.mx, g.my, { x: 0, y: 0 });
    drawMouth(ctx, per, G, mouth, { x: g.mx + md.x, y: g.my + md.y });
    drawLids(ctx, per, Gh, mo.blink);
    ctx.restore();
    ctx.restore();
    return { f, mouth, mo };
  }

  const P = { VIS, CAMS, MOTION, setCanvas, defaults, featuresFromFace, fromDetection, layer, normalize, assetOf, geo, shape, inpaint, prepare, blinkAt, mouthAt, motionAt, disp, warpParams, draw };
  if (NODE) module.exports = P; else root.SVSPhoto = P;
})(this);
