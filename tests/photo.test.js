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

  // ---------- 📸 फ़ोटो किरदार ----------
  const PH = require('../photo.js'), R = require('../render.js'); PH.setCanvas(mk);
  // procedural original face (no real person): gradient background, shirt, skin oval, eyes, lips
  const face = createCanvas(1280, 720), fx = face.getContext('2d');
  const bgG = fx.createLinearGradient(0, 0, 1280, 0); bgG.addColorStop(0, '#2e5d34'); bgG.addColorStop(1, '#9cc27a'); fx.fillStyle = bgG; fx.fillRect(0, 0, 1280, 720);
  fx.fillStyle = '#e8e8e0'; fx.beginPath(); fx.ellipse(640, 760, 330, 230, 0, 0, 7); fx.fill();
  fx.fillStyle = '#b5835a'; fx.fillRect(590, 420, 100, 140); fx.beginPath(); fx.ellipse(640, 300, 105, 140, 0, 0, 7); fx.fill();
  fx.fillStyle = '#1a1210'; fx.beginPath(); fx.ellipse(640, 200, 115, 70, 0, Math.PI, 0); fx.fill();
  [[598, 280], [682, 280]].forEach(([x, y]) => { fx.fillStyle = '#fff'; fx.beginPath(); fx.ellipse(x, y, 16, 9, 0, 0, 7); fx.fill(); fx.fillStyle = '#2a1a10'; fx.beginPath(); fx.arc(x, y, 7, 0, 7); fx.fill(); });
  fx.fillStyle = '#8e4a48'; fx.beginPath(); fx.ellipse(640, 372, 34, 9, 0, 0, 7); fx.fill();
  const img = face, d0 = PH.defaults(1280, 720);
  ok(d0.face.w > 0 && d0.face.h > 0 && d0.eyes.length === 2 && d0.mouth.y > d0.eyes[0].y && d0.eyes[0].x < d0.eyes[1].x, 'default face/eyes/mouth layout');
  const geo = { face: { x: 535 / 1280, y: 160 / 720, w: 210 / 1280, h: 280 / 720 }, eyes: [{ x: 598 / 1280, y: 280 / 720, r: 16 / 1280 }, { x: 682 / 1280, y: 280 / 720, r: 16 / 1280 }], mouth: { x: 0.5, y: 372 / 720, w: 70 / 1280 } };
  const L = PH.layer('asset1', { id: 'p1', castId: 'c1', dur: 4, ...geo });
  ok(L.kind === 'photo' && L.assetId === 'asset1' && L.mediaId === 'asset1' && L.motion.cam === 'orbit' && L.motion.depth === 1, 'photo layer shape {kind, mediaId, face, mouth, eyes, motion}');
  const old = PH.normalize({ kind: 'photo', mediaId: 'm9' }); ok(old.assetId === 'm9' && old.face && old.mouth && old.eyes.length === 2 && old.motion.blink, 'partial/old photo layer normalised');
  const det = PH.fromDetection({ boundingBox: { x: 100, y: 50, width: 200, height: 260 }, landmarks: [{ type: 'mouth', locations: [{ x: 200, y: 260 }] }, { type: 'eye', locations: [{ x: 150, y: 140 }] }] }, 1000, 500);
  ok(Math.abs(det.face.x - 0.1) < 1e-9 && Math.abs(det.mouth.y - 0.52) < 1e-9 && Math.abs(det.eyes[0].x - 0.15) < 1e-9, 'FaceDetector result → fractions');
  // warp is seamless: no displacement on the warp-region border, real displacement inside
  const gm = PH.geo(L, 1280, 720), G = PH.warpParams(gm, { yaw: 0.12, pitch: 0.05, roll: 0.03 }, { jaw: 0.8, puck: 0.2 }), o = { x: 0, y: 0 };
  let maxB = 0; for (let k = 0; k <= 40; k++) { const u = k / 40; for (const [x, y] of [[gm.R.x + u * gm.R.w, gm.R.y], [gm.R.x + u * gm.R.w, gm.R.y + gm.R.h], [gm.R.x, gm.R.y + u * gm.R.h], [gm.R.x + gm.R.w, gm.R.y + u * gm.R.h]]) { if (y <= 0 || x <= 0 || y >= 720 || x >= 1280) continue; /* an image edge needs no seam */ PH.disp(G, x, y, o); maxB = Math.max(maxB, Math.hypot(o.x, o.y)); } }
  PH.disp(G, gm.hx, gm.hy, o); const cen = Math.hypot(o.x, o.y);
  ok(maxB < 0.5 && cen > 5, `warp border ${maxB.toFixed(3)} px, centre ${cen.toFixed(1)} px`);
  PH.disp(G, gm.mx, gm.my + gm.fh * 0.12, o); const jawD = o.y; PH.disp({ ...G, jaw: 0 }, gm.mx, gm.my + gm.fh * 0.12, o); ok(jawD - o.y > 10, 'jaw drop moves the lower lip down');
  // inpaint fills a hole from its surroundings
  const ip = PH.inpaint(Float32Array.from({ length: 16 * 16 * 3 }, (_, i) => (i % 3 === 0 ? 200 : 50)), 16, 16, Float32Array.from({ length: 256 }, (_, p) => (Math.abs((p % 16) - 8) < 3 && Math.abs(Math.floor(p / 16) - 8) < 3 ? 1 : 0)));
  ok(Math.abs(ip[(8 * 16 + 8) * 3] - 200) < 1 && Math.abs(ip[(8 * 16 + 8) * 3 + 1] - 50) < 1, 'push-pull inpaint');
  ok(PH.blinkAt(0, 1) === 0 && [...Array(400)].some((_, i) => PH.blinkAt(i * 0.02, 5) > 0.9), 'blinks happen (and not always)');
  // draw through the shared renderer
  const scOf = vis => ({ dur: 4, layers: [L], lines: [{ castId: 'c1', start: 0, dur: 4, text: 'नमस्ते' }], lip: { c1: [[0, vis]] } });
  const opt = { getImg: () => img, getName: () => '', subtitles: false };
  const frame = (sc, t, W = 640, H = 360) => { const c = createCanvas(W, H), x = c.getContext('2d'); R.drawScene(x, sc, t, opt); return c; };
  const blank = createCanvas(640, 360).getContext('2d').getImageData(0, 0, 640, 360).data, fX = frame(scOf('X'), 1);
  const px2 = fX.getContext('2d').getImageData(0, 0, 640, 360).data; let lit = 0; for (let i = 0; i < px2.length; i += 4) if (px2[i] + px2[i + 1] + px2[i + 2] > 30) lit++;
  ok(lit > 640 * 360 * 0.95 && px2.some((v, i) => v !== blank[i]), 'photo layer draws (fills the frame)');
  const mouthBox = c => { const p = c.getContext('2d').getImageData(290, 170, 60, 40).data; let s2 = 0; for (let i = 0; i < p.length; i += 4) s2 += p[i] + p[i + 1] + p[i + 2]; return s2 / (p.length / 4); };
  const mX = mouthBox(fX), mD = mouthBox(frame(scOf('D'), 1)), mB = mouthBox(frame(scOf('B'), 1)), mF = mouthBox(frame(scOf('F'), 1));
  ok(mX - mD > 8, `open mouth (D) darker than closed (X): ${mX.toFixed(1)} → ${mD.toFixed(1)}`);
  ok(Math.abs(mD - mB) > 2 && Math.abs(mD - mF) > 2, `visemes differ: D ${mD.toFixed(1)} B ${mB.toFixed(1)} F ${mF.toFixed(1)}`);
  const quiet = { ...scOf('D'), lines: [] }; ok(Math.abs(mouthBox(frame(quiet, 1)) - mX) < 3, 'no line → mouth stays closed');
  const a1 = frame(scOf('C'), 2.3).toBuffer('image/png'), a2 = frame(scOf('C'), 2.3).toBuffer('image/png'); ok(a1.equals(a2), 'deterministic frame (same t → same pixels)');
  const t4 = Date.now(), f4 = frame(scOf('D'), 1.5, 3840, 2160), ms4 = Date.now() - t4, c4 = f4.getContext('2d').getImageData(3839, 2159, 1, 1).data;
  ok(f4.width === 3840 && f4.height === 2160 && c4[3] === 255, '4K frame 3840×2160 in ' + ms4 + ' ms');
  const v4 = frame({ ...scOf('C'), layers: [{ ...L, keys: [{ t: 0, x: 0.5, y: 1, s: 16 / 9 / (1280 / 720) * (16 / 9) }] }] }, 1, 2160, 3840); ok(v4.width === 2160 && v4.height === 3840, '4K 9:16 frame');
  // JSON round trip (project file) draws the same picture
  const doc = { v: 1, ratio: '16:9', cast: [{ id: 'c1', name: 'फ़ोटो', photo: true, useImage: true, assetId: 'asset1', voice: { name: 'hi-IN-MadhurNeural' } }], scenes: [scOf('E')] };
  const back = JSON.parse(JSON.stringify(doc)); ok(back.scenes[0].layers[0].kind === 'photo' && back.scenes[0].layers[0].face.w === L.face.w, 'photo layer survives the project JSON');
  ok(frame(back.scenes[0], 1.7).toBuffer('image/png').equals(frame(doc.scenes[0], 1.7).toBuffer('image/png')), 'round-tripped doc renders identically');
  // motion: the person moves against the background (depth), still frame at depth 0 + no camera ≈ original photo
  const still = PH.layer('asset1', { id: 'p2', dur: 4, ...geo, motion: { cam: 'none', depth: 0, head: 0, breath: false, blink: false } });
  const sf = frame({ dur: 4, layers: [still], lines: [] }, 1, 1280, 720).getContext('2d').getImageData(0, 0, 1280, 720).data, orig = fx.getImageData(0, 0, 1280, 720).data;
  let diff = 0; for (let i = 0; i < sf.length; i += 16) diff += Math.abs(sf[i] - orig[i]) + Math.abs(sf[i + 1] - orig[i + 1]); diff /= sf.length / 16;
  ok(diff < 3, 'no motion → the original photo (avg diff ' + diff.toFixed(2) + ')');
  const mo = PH.motionAt(L, 2.5, false); ok(mo.orb !== 0 && mo.z > 1 && Math.abs(mo.yaw) > 0, 'orbit camera + head turn active');
  // hit-test / selection box use the same layer box
  const hc = createCanvas(640, 360).getContext('2d'); ok(R.hitTest(hc, scOf('X'), 1, 320, 180, () => img) === L, 'tap selects the photo layer');
  // render-kit: a real MP4 through the server renderer (720p, no TTS)
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'svsph-'));
  const job = { svsJob: 1, title: 'photo-test', settings: { res: '720', fps: 10, tts: false, subtitles: false }, doc: { ...JSON.parse(JSON.stringify(doc)), scenes: [{ ...scOf('D'), id: 's1', name: 'x', dur: 1.2, layers: [{ ...L, dur: 1.2 }], lines: [] }] }, assets: { asset1: { type: 'image/png', name: 'face', data: face.toBuffer('image/png').toString('base64') } } };
  job.doc.scenes[0].layers[0].action = 'talk';
  fs.writeFileSync(path.join(tmp, 'job.json'), JSON.stringify(job));
  const r2 = require('child_process').spawnSync('node', [path.join(__dirname, '../render-kit/svs-render.mjs'), path.join(tmp, 'job.json'), '--no-tts', '--out', path.join(tmp, 'out.mp4')], { encoding: 'utf8' });
  ok(r2.status === 0 && fs.existsSync(path.join(tmp, 'out.mp4')), 'render-kit MP4 with a photo layer ' + (r2.status ? r2.stderr.slice(-300) : ''));
  const probe = require('child_process').spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path.join(tmp, 'out.mp4')], { encoding: 'utf8' }).stdout.trim();
  ok(probe === '1280,720', 'MP4 size ' + probe);
  const jpg = path.join(tmp, 'f.png'); require('child_process').spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', '0.5', '-i', path.join(tmp, 'out.mp4'), '-frames:v', '1', jpg]);
  const fr = await loadImage(fs.readFileSync(jpg)), fc2 = createCanvas(1280, 720), fcx = fc2.getContext('2d'); fcx.drawImage(fr, 0, 0); const pc = fcx.getImageData(640, 300, 1, 1).data;
  ok(Math.abs(pc[0] - 0xb5) < 40 && Math.abs(pc[1] - 0x83) < 40, 'server frame shows the face (skin at centre) ' + [...pc].slice(0, 3));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`✅ photo.test.js: ${n} जाँच पास`);
})().catch(e => { console.error(e); process.exit(1); });
