// Smart Video Studio – 🦴 शरीर के अंगों का नियंत्रण (2D cut-out rig from a green-screen character picture).
// Pipeline (same code in the browser page body-control.html, in node tests and in the headless MP4 render):
//   1. key()        green screen → alpha (soft edge) + green spill removal
//   2. findChars()  split a character sheet into one box per character
//   3. guessJoints() first guess of neck / shoulders / elbows / wrists / hips / knees / ankles from the silhouette
//   4. buildRig()   cut the picture into parts (head, torso, upper/lower arms, hands, thighs, shins) along the drawn
//                   outlines, add round joint caps (no gaps when a limb turns), fill + re-outline the cut edges
//   5. poseAt()     presets (साँस, सिर हिलाना, सिर घुमाना, बोलना + हाथ के इशारे, पलक, चलना) + per-part keyframes
//   6. draw()       hierarchical transforms + mouth flap + blink overlay, any size, flip
// Coordinates of a rig are pixels of the character crop. Angles in keyframes/sliders are degrees, + = clockwise.
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const D2R = Math.PI / 180, TAU = Math.PI * 2;

  let MK = null;
  function setCanvas(f) { MK = f; }
  function mk(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (MK) return MK(w, h);
    if (typeof document !== 'undefined' && document.createElement) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    if (NODE) { const p = require('path'); for (const m of [p.join(__dirname, 'render-kit/node_modules/@napi-rs/canvas'), '@napi-rs/canvas']) { try { MK = require(m).createCanvas; return MK(w, h); } catch (e) {} } }
    throw new Error('bodyparts.js: canvas नहीं मिला');
  }

  // ---------------- labels (Hindi UI) ----------------
  const PART_LABEL = { torso: 'धड़', head: 'सिर', uarmL: 'बायाँ ऊपरी हाथ', larmL: 'बायाँ निचला हाथ', handL: 'बायाँ पंजा', uarmR: 'दायाँ ऊपरी हाथ', larmR: 'दायाँ निचला हाथ', handR: 'दायाँ पंजा',
    thighL: 'बायीं जाँघ', shinL: 'बायीं पिंडली+पैर', thighR: 'दायीं जाँघ', shinR: 'दायीं पिंडली+पैर' };
  const JOINT_LABEL = { headTop: 'सिर का ऊपर', neck: 'गर्दन', shoulderL: 'बायाँ कंधा', elbowL: 'बायीं कोहनी', wristL: 'बायीं कलाई', handL: 'बायीं उँगली छोर', shoulderR: 'दायाँ कंधा', elbowR: 'दायीं कोहनी', wristR: 'दायीं कलाई', handR: 'दायीं उँगली छोर',
    hipL: 'बायाँ कूल्हा', kneeL: 'बायाँ घुटना', ankleL: 'बायाँ टखना', hipR: 'दायाँ कूल्हा', kneeR: 'दायाँ घुटना', ankleR: 'दायाँ टखना' };
  const PRESETS = { idle: '😮‍💨 खड़ा (साँस)', talk: '🗣️ बोलना + हाथ के इशारे', nod: '🙂 सिर हाँ में हिलाना', turn: '↔️ सिर घुमाना', walk: '🚶 चलना', none: '— स्थिर' };
  // L / R = left / right side of the picture on screen (not the character's own left/right)
  // [id, parent, pivot joint, draw order]
  const PARTS = [
    ['thighL', 'body', 'hipL', 1], ['thighR', 'body', 'hipR', 1], ['shinL', 'thighL', 'kneeL', 2], ['shinR', 'thighR', 'kneeR', 2],
    ['torso', 'body', 'pelvis', 3], ['head', 'torso', 'neck', 4],
    ['uarmL', 'torso', 'shoulderL', 5], ['larmL', 'uarmL', 'elbowL', 6], ['handL', 'larmL', 'wristL', 7],
    ['uarmR', 'torso', 'shoulderR', 5], ['larmR', 'uarmR', 'elbowR', 6], ['handR', 'larmR', 'wristR', 7],
  ];
  const partDef = id => PARTS.find(p => p[0] === id);

  // ---------------- 1. chroma key ----------------
  // returns a new RGBA array: alpha from "greenness" g-max(r,b) (soft between lo..hi), green spill pulled back.
  function key(src, w, h, opt) {
    opt = opt || {}; const lo = opt.lo ?? 38, hi = opt.hi ?? 88, out = new Uint8ClampedArray(w * h * 4);
    for (let i = 0, n = w * h; i < n; i++) {
      const o = i * 4, r = src[o], g = src[o + 1], b = src[o + 2], m = Math.max(r, b), gr = g - m;
      let a = 1 - ss(lo, hi, gr);
      a *= (src[o + 3] ?? 255) / 255;
      let G = g; if (gr > 0) G = m + Math.min(gr, 6); // despill: no pixel stays greener than its neighbours' red/blue
      out[o] = r; out[o + 1] = G; out[o + 2] = b; out[o + 3] = Math.round(a * 255);
    }
    // choke 1px: pixels touching transparent ones lose a little alpha → no bright green fringe after scaling
    const A = new Uint8ClampedArray(w * h); for (let i = 0; i < w * h; i++) A[i] = out[i * 4 + 3];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; if (!A[i]) continue;
      const mn = Math.min(A[i - 1], A[i + 1], A[i - w], A[i + w]);
      if (mn < 255) out[i * 4 + 3] = Math.round(A[i] * (0.55 + 0.45 * mn / 255));
    }
    return out;
  }

  // ---------------- 2. split a sheet ----------------
  function findChars(rgba, w, h, opt) {
    opt = opt || {}; const minGap = opt.minGap || Math.max(4, Math.round(w / 300)), col = new Int32Array(w);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] > 140) col[x]++;
    const runs = []; let s = -1, gap = 0;
    for (let x = 0; x <= w; x++) {
      const on = x < w && col[x] > 1;
      if (on) { if (s < 0) s = x; gap = 0; } else if (s >= 0) { gap++; if (gap >= minGap || x === w) { runs.push([s, x - gap + 1]); s = -1; gap = 0; } }
    }
    let rs = runs.filter(r => r[1] - r[0] > w * 0.03);
    // two characters whose hands almost touch come out as one wide run → split it at the thinnest column
    for (let pass = 0; pass < 3 && rs.length; pass++) {
      const ws = rs.map(r => r[1] - r[0]).sort((a, b) => a - b), med = ws[Math.floor(ws.length / 2)], nx = [];
      for (const r of rs) {
        if (rs.length > 1 && r[1] - r[0] > med * 1.7) {
          let bx = -1, bv = 1e9; for (let x = Math.round(lerp(r[0], r[1], 0.3)); x < lerp(r[0], r[1], 0.7); x++) if (col[x] < bv) { bv = col[x]; bx = x; }
          if (bv < h * 0.03) nx.push([r[0], bx], [bx + 1, r[1]]); else nx.push(r);
        } else nx.push(r);
      }
      if (nx.length === rs.length) break; rs = nx;
    }
    return rs.map(([x0, x1]) => {
      let y0 = h, y1 = 0;
      for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) if (rgba[(y * w + x) * 4 + 3] > 140) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const p = 4; return { x: Math.max(0, x0 - p), y: Math.max(0, y0 - p), w: Math.min(w, x1 + p) - Math.max(0, x0 - p), h: Math.min(h, y1 + 1 + p) - Math.max(0, y0 - p) };
    }).filter(b => b.h > h * 0.25);
  }

  // ---------------- 3. joint guess ----------------
  function span(rgba, w, y, x0 = 0, x1 = w) { let a = -1, b = -1; y = Math.round(y); for (let x = x0; x < x1; x++) if (rgba[(y * w + x) * 4 + 3] > 128) { if (a < 0) a = x; b = x; } return [a, b]; }
  function guessJoints(rgba, w, h) {
    let top = 0, bot = h - 1; while (top < h && span(rgba, w, top)[0] < 0) top++; while (bot > 0 && span(rgba, w, bot)[0] < 0) bot--;
    const H = bot - top, Y = f => top + H * f;
    let neckY = Y(0.22), best = 1e9; // narrowest row between chin and shoulders
    for (let f = 0.15; f <= 0.27; f += 0.005) { const [a, b] = span(rgba, w, Y(f)); if (a >= 0 && b - a < best) { best = b - a; neckY = Y(f); } }
    const [na, nb] = span(rgba, w, neckY), cx = (na + nb) / 2;
    const [sa, sb] = span(rgba, w, neckY + H * 0.1), armW = H * 0.075;
    const [ea, eb] = span(rgba, w, Y(0.45)), [wa, wb] = span(rgba, w, Y(0.58));
    const sw = (sb - sa) / 2;
    const J = {
      headTop: [cx, top], neck: [cx, neckY + H * 0.01],
      shoulderL: [cx - sw * 0.7, neckY + H * 0.065], shoulderR: [cx + sw * 0.7, neckY + H * 0.065],
      elbowL: [ea + armW * 0.6, Y(0.45)], elbowR: [eb - armW * 0.6, Y(0.45)],
      wristL: [wa + armW * 0.55, Y(0.58)], wristR: [wb - armW * 0.55, Y(0.58)],
      handL: [wa + armW * 0.5, Y(0.65)], handR: [wb - armW * 0.5, Y(0.65)],
      hipL: [cx - sw * 0.38, Y(0.62)], hipR: [cx + sw * 0.38, Y(0.62)],
      kneeL: [cx - sw * 0.4, Y(0.79)], kneeR: [cx + sw * 0.4, Y(0.79)],
      ankleL: [cx - sw * 0.42, Y(0.95)], ankleR: [cx + sw * 0.42, Y(0.95)],
    };
    for (const k in J) J[k] = J[k].map(v => Math.round(v));
    return J;
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  function jointsPlus(J) { return Object.assign({ pelvis: mid(J.hipL, J.hipR), foot: [mid(J.ankleL, J.ankleR)[0], Math.max(J.ankleL[1], J.ankleR[1])] }, J); }

  // ---------------- 4. rig ----------------
  // The picture is cut into 3 layers: body (head + torso + both legs, one piece of cloth) and the two arms.
  // Each layer is a fine triangle mesh skinned to the bones: inside a bone the pixels move rigidly, around a joint
  // they bend smoothly (no cut, no gap, no visible joint). The dhoti/saree between the legs stretches like cloth.
  const BONES = ['torso', 'head', 'thighL', 'shinL', 'thighR', 'shinR', 'uarmL', 'larmL', 'handL', 'uarmR', 'larmR', 'handR'];
  const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
  function chainX(ch, y) { // x of the bone polyline at row y
    if (y <= ch[0][1]) return ch[0][0];
    for (let i = 0; i < ch.length - 1; i++) { const a = ch[i], b = ch[i + 1]; if (y <= b[1]) return lerp(a[0], b[0], (y - a[1]) / Math.max(1e-3, b[1] - a[1])); }
    return ch[ch.length - 1][0];
  }
  function chainParam(ch, x, y) { // signed distance along the chain of the nearest point (before the 1st joint < 0)
    let best = 1e18, s = 0, cum = 0;
    for (let i = 0; i < ch.length - 1; i++) {
      const A = ch[i], Bp = ch[i + 1], vx = Bp[0] - A[0], vy = Bp[1] - A[1], L = Math.hypot(vx, vy) || 1;
      let t = ((x - A[0]) * vx + (y - A[1]) * vy) / (L * L);
      if (i > 0) t = Math.max(0, t); if (i < ch.length - 2) t = Math.min(1, t);
      const dx = x - A[0] - vx * t, dy = y - A[1] - vy * t, d = dx * dx + dy * dy;
      if (d < best) { best = d; s = cum + t * L; }
      cum += L;
    }
    return s;
  }
  function median(a) { const b = a.filter(v => v === v).sort((p, q) => p - q); return b.length ? b[b.length >> 1] : NaN; }

  // rgba: keyed pixels of the crop → rig = { w, h, J, H, layers, parts(bones), labels, ids }
  function buildRig(rgba, w, h, joints, opt) {
    opt = opt || {}; const J = jointsPlus(joints), legMode = opt.legMode || 'split';
    const top = J.headTop[1], H = Math.max(10, J.foot[1] - top), N = w * h;
    const A = i => rgba[i * 4 + 3], opaque = i => A(i) > 24;
    const lum = i => 0.3 * rgba[i * 4] + 0.59 * rgba[i * 4 + 1] + 0.11 * rgba[i * 4 + 2];
    const ink = new Uint8Array(N); for (let i = 0; i < N; i++) if (opaque(i) && lum(i) < (opt.ink || 80) && Math.max(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) < 105) ink[i] = 1; // dark and not a saturated cloth colour
    const armW0 = (opt.armR || 0.03) * H;
    // ---- arm masks: a band along the arm bones (inner width measured from the outer sleeve edge), stopped by the
    // green gap between hand and body; colour regions bounded by the drawn lines go whole when mostly inside/outside
    const armHW = [armW0, armW0], geo = new Int8Array(N).fill(-1), handZone = new Uint8Array(N), sleeve = [[], []], chains = { L: [J.shoulderL, J.elbowL, J.wristL, J.handL], R: [J.shoulderR, J.elbowR, J.wristR, J.handR] };
    ['L', 'R'].forEach((side, si) => {
      const ch = chains[side], sg = side === 'L' ? 1 : -1, segs = [];
      let cum = 0; for (let k = 0; k < 3; k++) { const P0 = ch[k], P1 = ch[k + 1], vx = P1[0] - P0[0], vy = P1[1] - P0[1], L = Math.hypot(vx, vy) || 1; segs.push({ P0, vx, vy, L, s0: cum, nx: sg * vy / L, ny: -sg * vx / L }); cum += L; }
      const sEnd = cum;
      for (const S of segs) { // outer half-width of this bone, measured on rows across its middle
        const ws = []; for (let f = 0.2; f <= 0.8; f += 0.05) { const y = Math.round(S.P0[1] + S.vy * f), bx = Math.round(S.P0[0] + S.vx * f); let ox = bx; if (y < 0 || y >= h || bx < 0 || bx >= w || !opaque(y * w + bx)) continue; while (ox - sg >= 0 && ox - sg < w && opaque(y * w + ox - sg)) ox -= sg; ws.push(Math.abs(bx - ox)); }
        const ow = median(ws); S.hw = clamp(ow === ow ? Math.max(ow, armW0 * 2 - ow) : armW0, armW0 * 0.6, armW0 * 1.8); // bone may sit off-centre: the sleeve is ~2·armW0 wide
      }
      armHW[si] = segs[0].hw;
      const yA = Math.max(0, Math.round(ch[0][1] - armW0)), yB = Math.min(h - 1, Math.round(ch[3][1] + armW0 * 0.4));
      for (let y = yA; y <= yB; y++) {
        const bx = Math.round(chainX(ch, y));
        let gap = sg > 0 ? w : -1; // first green pixel from the bone towards the body
        for (let x = bx + sg; x >= 0 && x < w; x += sg) if (!opaque(y * w + x)) { gap = x; break; }
        for (let x = Math.max(0, Math.round(bx - armW0 * 3)); x <= Math.min(w - 1, Math.round(bx + armW0 * 3)); x++) {
          const i = y * w + x; if (!opaque(i)) continue;
          if ((x - gap) * sg >= 0) continue;
          let best = 1e18, bs = 0, lat = 0;
          for (let k = 0; k < 3; k++) { const S = segs[k]; let t = ((x - S.P0[0]) * S.vx + (y - S.P0[1]) * S.vy) / (S.L * S.L); if (k > 0) t = Math.max(0, t); if (k < 2) t = Math.min(1, t);
            const qx = S.P0[0] + S.vx * t, qy = S.P0[1] + S.vy * t, d = (x - qx) ** 2 + (y - qy) ** 2; if (d < best) { best = d; bs = S.s0 + t * S.L; lat = (x - qx) * S.nx + (y - qy) * S.ny; S._k = k; segs._k = k; } }
          const S = segs[segs._k];
          if (bs < -armW0 * 0.7 || bs > sEnd + armW0 * 0.4) continue;
          if (lat <= S.hw && lat >= -armW0 * 3) { geo[i] = si; if (bs > segs[2].s0 - armW0 * 0.15) handZone[i] = 1; else if (bs > segs[1].s0 + armW0 * 0.5 && bs < segs[2].s0 - armW0 * 0.6 && lat > -S.hw * 0.5 && lat < S.hw * 0.5 && !ink[i]) sleeve[si].push(i); } // forearm middle = sleeve cloth (no scarf there)
        }
      }
    });
    const skin = opt.face && opt.face.skin ? [1, 3, 5].map(k => parseInt(opt.face.skin.slice(k, k + 2), 16)) : null;
    const sleeveCol = sleeve.map(list => { const c = [0, 1, 2].map(k => median(list.filter((_, j) => j % 5 === 0).map(i => rgba[i * 4 + k]))); return c; });
    // colour regions (split by ink lines) decide as a whole when they are small or clearly on one side
    const arm = new Int8Array(N).fill(-1), reg = new Int32Array(N).fill(-1), stack = new Int32Array(N);
    const cd = (i, j) => Math.abs(rgba[i * 4] - rgba[j * 4]) + Math.abs(rgba[i * 4 + 1] - rgba[j * 4 + 1]) + Math.abs(rgba[i * 4 + 2] - rgba[j * 4 + 2]);
    let totalOpaque = 0; for (let i = 0; i < N; i++) if (opaque(i)) totalOpaque++;
    for (let s0 = 0, nr = 0; s0 < N; s0++) {
      if (reg[s0] >= 0 || !opaque(s0) || ink[s0]) continue;
      let sp = 0; const members = [], votes = [0, 0, 0]; stack[sp++] = s0; reg[s0] = nr;
      while (sp) { const i = stack[--sp]; members.push(i); votes[geo[i] + 1]++; const x = i % w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && reg[j] < 0 && opaque(j) && !ink[j] && cd(i, j) < 60) { reg[j] = nr; stack[sp++] = j; } }
      const n = members.length; let mr = 0, mg = 0, mb = 0; for (const i of members) { mr += rgba[i * 4]; mg += rgba[i * 4 + 1]; mb += rgba[i * 4 + 2]; }
      const cloth = [0, 1].some(k => { const c = sleeveCol[k]; return c[0] === c[0] && Math.abs(mr / n - c[0]) + Math.abs(mg / n - c[1]) + Math.abs(mb / n - c[2]) < 60; });
      const big = n > totalOpaque * 0.08 && cloth; // only the kurta itself (sleeve = same cloth) is split by geometry
      let lab = null; // null = keep per-pixel geometry
      if (!big) {
        const m = votes[1] >= votes[2] ? 0 : 1, f = Math.max(votes[1], votes[2]) / n; lab = f >= 0.6 ? m : -1;
        if (lab >= 0) { // in the hand zone only a region that is not sleeve/kurta cloth goes with the hand
          let hz = 0, r = 0, g2 = 0, b = 0; for (const i of members) { hz += handZone[i]; r += rgba[i * 4]; g2 += rgba[i * 4 + 1]; b += rgba[i * 4 + 2]; }
          const sc = sleeveCol[lab], dS = sc[0] === sc[0] ? Math.abs(r / n - sc[0]) + Math.abs(g2 / n - sc[1]) + Math.abs(b / n - sc[2]) : 999;
          const dK = skin ? Math.abs(r / n - skin[0]) + Math.abs(g2 / n - skin[1]) + Math.abs(b / n - skin[2]) : 999;
          if (hz > n * 0.5) { if (dS < 70) lab = -1; } // hand zone: anything but kurta cloth (hand, watch, bangles)
          else if (dS >= 120 && dK >= 90) lab = -1; // along the arm only the sleeve cloth or bare skin, never a scarf/gamchha hanging over it
        }
      } // a scarf/gamchha hanging over the shoulder stays with the body
      for (const i of members) arm[i] = lab === null ? (handZone[i] ? -1 : geo[i]) : lab; // big cloth (kurta) never goes with the hand
      nr++;
    }
    { // outline pixels take the label of the nearest coloured pixel
      const set = new Uint8Array(N); let q = []; for (let i = 0; i < N; i++) if (opaque(i) && !ink[i]) { set[i] = 1; q.push(i); }
      while (q.length) { const q2 = []; for (const i of q) { const x = i % w; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && !set[j] && opaque(j)) { set[j] = 1; arm[j] = arm[i]; q2.push(j); } } q = q2; }
    }
    { // in the hand zone everything that is not kurta cloth (hand, its outline, watch, bangles) goes with the hand → no ghost hand left on the body
      const segD = (x, y, P, Q) => { const vx = Q[0] - P[0], vy = Q[1] - P[1], t = clamp(((x - P[0]) * vx + (y - P[1]) * vy) / (vx * vx + vy * vy || 1), -0.15, 1); return Math.hypot(x - P[0] - vx * t, y - P[1] - vy * t); };
      const skinNear = i => { if (!skin) return false; const x = i % w; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const X = x + dx, j = i + dy * w + dx; if (X < 0 || X >= w || j < 0 || j >= N || ink[j] || !opaque(j)) continue; if (Math.abs(rgba[j * 4] - skin[0]) + Math.abs(rgba[j * 4 + 1] - skin[1]) + Math.abs(rgba[j * 4 + 2] - skin[2]) < 90) return true; } return false; };
      const nearHand = i => { const x = i % w, y = (i - x) / w; for (let si = 0; si < 2; si++) { const ch = si ? chains.R : chains.L; if (y <= ch[3][1] + 2 && segD(x, y, ch[2], ch[3]) < armW0 * 1.35) return si; } return -1; };
      for (let i = 0; i < N; i++) { if (arm[i] >= 0 || !opaque(i)) continue; const si = nearHand(i); if (si < 0) continue;
        const c = sleeveCol[si], dS = c[0] === c[0] ? Math.abs(rgba[i * 4] - c[0]) + Math.abs(rgba[i * 4 + 1] - c[1]) + Math.abs(rgba[i * 4 + 2] - c[2]) : 999;
        if (ink[i] ? skinNear(i) : dS >= 70) arm[i] = si; }
    }
    // ---- the body under the arm: continue the kurta's side line from the armpit down to where it shows again,
    // fill it with the kurta colour → lifting an arm or a hand never opens a hole in the body
    const extra = new Map();
    ['L', 'R'].forEach((side, si) => {
      const ch = chains[side], sg = side === 'L' ? 1 : -1, yA = Math.round(ch[0][1] + armW0 * 0.2), yMax = Math.min(h - 1, Math.round(ch[3][1] + armW0 * 3));
      const edge = y => { let x = sg > 0 ? 0 : w - 1; for (; x >= 0 && x < w; x += sg) { const i = y * w + x; if (opaque(i) && arm[i] < 0) return x; } return NaN; };
      const occluded = (y, e) => { const x = e - sg; return x >= 0 && x < w && opaque(y * w + x) && arm[y * w + x] === si; };
      const xa = Math.round(chainX(ch, yA) + sg * armHW[si] * 0.55); // armpit: the body side line runs just inside the sleeve's inner edge
      // hidden stretch: from the armpit to below the hand, anchored at the armpit and the first visible side line below the hand
      const yH = Math.round(ch[3][1] + armW0 * 0.3); let yb = -1, xb = NaN;
      for (let y = yH; y <= Math.min(yMax, yH + armW0 * 2); y++) { const e = edge(y); if (e === e && !occluded(y, e) && (xb !== xb || (e - xb) * sg < 0)) { yb = y; xb = e; } }
      if (yb < 0) { yb = yH; xb = xa; }
      const yS = Math.max(0, Math.round(ch[0][1] - armW0 * 1.2)), kc0 = sleeveCol[si], sideX = new Float64Array(h).fill(NaN);
      for (let y = yS; y < yb; y++) {
        let hasArm = false; for (let x = 0; x < w; x++) if (arm[y * w + x] === si) { hasArm = true; break; }
        if (!hasArm) continue;
        const ex = y < yA ? xa : Math.round(lerp(xa, xb, (y - yA) / Math.max(1, yb - yA)));
        // walk inward from the side line: the arm, its outline and green holes become kurta, up to the first body pixel
        // (above the armpit only inside the drawn silhouette → the shoulder never opens a notch when the arm turns)
        const nearArm = (x) => { for (let d = -5; d <= 5; d++) { const X = x + d; if (X >= 0 && X < w && (arm[y * w + X] === si || !opaque(y * w + X))) return true; } return false; };
        const run = []; let stop = -1;
        for (let x = ex, n = 0; x >= 0 && x < w && n < armW0 * 4; x += sg, n++) { const i = y * w + x;
          if (arm[i] < 0 && opaque(i) && !(ink[i] && nearArm(x))) { stop = x; break; }
          if (y < yA && !opaque(i)) { if (run.length) break; continue; }
          run.push(i); }
        for (let x = ex - sg, n = 0; x >= 0 && x < w && n < armW0 * 3; x -= sg, n++) { const i = y * w + x; if (arm[i] < 0 && opaque(i)) { // outside the side line: outline bits and kurta cloth go with the arm (no stripes sticking out)
            const dk = kc0[0] === kc0[0] ? Math.abs(rgba[i * 4] - kc0[0]) + Math.abs(rgba[i * 4 + 1] - kc0[1]) + Math.abs(rgba[i * 4 + 2] - kc0[2]) : 999;
            if (ink[i] || (y >= yA && (dk < 110 || A(i) < 200))) arm[i] = si; } }
        sideX[y] = ex;
        const c = kc0[0] === kc0[0] ? kc0 : stop >= 0 ? [rgba[(y * w + stop) * 4], rgba[(y * w + stop) * 4 + 1], rgba[(y * w + stop) * 4 + 2]] : null;
        if (c) for (const i of run) extra.set(i, c);
      }
      // small holes left inside the kurta where the hand covered it (green between fingers and cloth)
      const inBody = i => (arm[i] < 0 && opaque(i)) || extra.has(i);
      const kc = sleeveCol[si];
      for (let y = yA; y <= Math.min(h - 1, yb + armW0 * 2); y++) {
        const xs = sideX[y] === sideX[y] ? sideX[y] : Math.round(lerp(xa, xb, clamp((y - yA) / Math.max(1, yb - yA), 0, 1))); let run = -1; // start at the body side line: never bridge from stray outline bits outside it
        for (let n = 0, x = xs; n < armW0 * 5 && x >= 0 && x < w; n++, x += sg) {
          const i = y * w + x;
          if (!inBody(i)) { if (run < 0 && x !== xs && inBody(i - sg)) run = x; continue; }
          if (run >= 0 && Math.abs(x - run) < armW0 * 1.6) { const c = kc[0] === kc[0] ? kc : [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]]; for (let k = run; k !== x; k += sg) extra.set(y * w + k, c); }
          run = -1;
        }
      }
    });
    { // crumbs: tiny 8-connected pieces of the body layer (dots of the arm's old outline) go with the nearer arm
      const inB = i => (arm[i] < 0 && opaque(i)) || extra.has(i), seen = new Uint8Array(N), lim = Math.max(12, totalOpaque * 0.0015);
      for (let s0 = 0; s0 < N; s0++) { if (seen[s0] || !inB(s0)) continue; const comp = [s0]; seen[s0] = 1;
        for (let k = 0; k < comp.length; k++) { const i = comp[k], x = i % w; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx; if (X < 0 || X >= w) continue; const j = i + dy * w + dx; if (j < 0 || j >= N || seen[j] || !inB(j)) continue; seen[j] = 1; comp.push(j); } }
        if (comp.length > lim) continue;
        for (const i of comp) { const x = i % w; arm[i] = Math.abs(x - J.shoulderL[0]) < Math.abs(x - J.shoulderR[0]) ? 0 : 1; extra.delete(i); }
      }
    }
    // ---- weights
    const neckHW = (() => { const [a, b] = span(rgba, w, J.neck[1]); return a >= 0 ? (b - a) / 2 : H * 0.05; })();
    const bN = H * 0.014, bH = H * 0.045, bK = H * 0.03, bC = H * (legMode === 'split' ? 0.022 : 0.05);
    const crotchX = J.pelvis[0], hipY = J.pelvis[1], kneeY = (J.kneeL[1] + J.kneeR[1]) / 2;
    function wBody(x, y) {
      const out = {};
      let wh = 1 - ss(J.neck[1] - bN, J.neck[1] + bN, y);
      if (y > J.neck[1] - bN * 2) wh *= 1 - ss(neckHW * 1.3, neckHW * 2.4, Math.abs(x - J.neck[0]));
      const wl = ss(hipY - bH, hipY + bH * 1.4, y), kL = 1 - ss(crotchX - bC, crotchX + bC, x), ks = ss(kneeY - bK, kneeY + bK, y);
      out.head = wh; const rest = 1 - wh;
      out.torso = rest * (1 - wl);
      out.thighL = rest * wl * kL * (1 - ks); out.shinL = rest * wl * kL * ks;
      out.thighR = rest * wl * (1 - kL) * (1 - ks); out.shinR = rest * wl * (1 - kL) * ks;
      return out;
    }
    const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    function wArm(side, x, y) {
      const ch = chains[side], s = chainParam(ch, x, y), s1 = d2(ch[0], ch[1]), s2 = s1 + d2(ch[1], ch[2]);
      const bS = armW0 * 1.1, bE = armW0 * 0.75, bW = armW0 * 0.45;
      const u = ss(-bS, bS * 0.6, s), e = ss(s1 - bE, s1 + bE, s), wr = ss(s2 - bW, s2 + bW, s);
      return { torso: 1 - u, ['uarm' + side]: u * (1 - e), ['larm' + side]: u * e * (1 - wr), ['hand' + side]: u * e * wr };
    }
    // darkest ink colour of the drawing, used for re-outlining cut edges
    let inkCol = [35, 25, 22]; { let dk = 1e9; for (let i = 0; i < N; i += 7) if (ink[i] && A(i) > 250) { const l = lum(i); if (l < dk) { dk = l; inkCol = [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]]; } } }
    const olw = opt.outline ?? Math.max(1.5, H / 380), g = opt.grid || Math.max(6, Math.round(H / 75));
    const layers = [], labels = new Int8Array(N).fill(-1);
    const defs = [{ id: 'body', has: i => (arm[i] < 0 && opaque(i)) || extra.has(i), wf: wBody }, { id: 'armL', has: i => arm[i] === 0 && opaque(i), wf: (x, y) => wArm('L', x, y) }, { id: 'armR', has: i => arm[i] === 1 && opaque(i), wf: (x, y) => wArm('R', x, y) }];
    for (const L of defs) {
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (L.has(i)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      if (x1 < 0) continue;
      x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(w - 1, x1 + 2); y1 = Math.min(h - 1, y1 + 2);
      const cw = x1 - x0 + 1, chh = y1 - y0 + 1, img = new Uint8ClampedArray(cw * chh * 4);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x; if (!L.has(i)) continue; const o = ((y - y0) * cw + (x - x0)) * 4, f = L.id === 'body' ? extra.get(i) : null; if (f) { img[o] = f[0]; img[o + 1] = f[1]; img[o + 2] = f[2]; img[o + 3] = 255; continue; } img[o] = rgba[i * 4]; img[o + 1] = rgba[i * 4 + 1]; img[o + 2] = rgba[i * 4 + 2]; img[o + 3] = A(i); }
      // re-outline the edge made by cutting (body next to an arm): the side of the kurta shows a clean line when the arm lifts
      // cut edges (body next to an arm, arm next to the body) get a soft re-drawn outline on a separate overlay per arm side;
      // draw() fades it in only when that arm moves away, so a resting arm shows no seam line and a lifted one a clean edge
      const R = Math.ceil(olw), cutA = [new Float32Array(cw * chh), new Float32Array(cw * chh)];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x; if (!L.has(i) || (ink[i] && !(L.id === 'body' && extra.has(i)))) continue; let cut = -1;
        for (let dy = -R; dy <= R && cut < 0; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > olw * olw + 0.5) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (opaque(j) && !L.has(j)) { cut = L.id === 'body' ? Math.max(0, arm[j]) : (L.id === 'armL' ? 0 : 1); break; } }
        if (cut >= 0 && L.id !== 'body' && L.wf(x, y).torso > 0.25) cut = -1;
        if (cut >= 0) cutA[cut][(y - y0) * cw + (x - x0)] = 1;
      }
      const cutCv = cutA.map(m => { // 3×3 soften → no stair steps
        let any = false; for (let k = 0; k < m.length; k++) if (m[k]) { any = true; break; } if (!any) return null;
        const c3 = mk(cw, chh), x3 = c3.getContext('2d'), d3 = x3.createImageData(cw, chh);
        for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= cw || Y >= chh) continue; s += m[Y * cw + X] * (dx || dy ? 1 : 2); n += dx || dy ? 1 : 2; }
          const a = Math.min(1, (s / n) * 1.7) * (img[(y * cw + x) * 4 + 3] / 255), o = (y * cw + x) * 4; if (a <= 0.02) continue; d3.data[o] = inkCol[0]; d3.data[o + 1] = inkCol[1]; d3.data[o + 2] = inkCol[2]; d3.data[o + 3] = Math.round(a * 255); }
        x3.putImageData(d3, 0, 0); return c3; });
      const cv = mk(cw, chh), c2 = cv.getContext('2d'), id = c2.createImageData(cw, chh); id.data.set(img); c2.putImageData(id, 0, 0);
      // mesh
      const nx = Math.ceil(cw / g), ny = Math.ceil(chh / g), verts = [];
      for (let j = 0; j <= ny; j++) for (let k = 0; k <= nx; k++) {
        const X = x0 + Math.min(cw, k * g), Y = y0 + Math.min(chh, j * g), wt = L.wf(X, Y), list = [];
        let tot = 0; for (const b in wt) if (wt[b] > 0.002) { list.push([BI[b], wt[b]]); tot += wt[b]; }
        for (const p of list) p[1] /= tot || 1; verts.push({ x: X, y: Y, w: list });
      }
      const rigid = {}, tris = [];
      for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
        const cx0 = k * g, cy0 = j * g, cx1 = Math.min(cw, cx0 + g), cy1 = Math.min(chh, cy0 + g); let any = false;
        for (let y = cy0; y < cy1 && !any; y++) for (let x = cx0; x < cx1; x++) if (img[(y * cw + x) * 4 + 3] > 8) { any = true; break; }
        if (!any) continue;
        const v = [j * (nx + 1) + k, j * (nx + 1) + k + 1, (j + 1) * (nx + 1) + k + 1, (j + 1) * (nx + 1) + k];
        const pure = v.every(q => verts[q].w.length === 1 && verts[q].w[0][0] === verts[v[0]].w[0][0]) ? verts[v[0]].w[0][0] : -1;
        if (pure >= 0) (rigid[pure] || (rigid[pure] = [])).push([cx0, cy0, cx1, cy1]);
        else tris.push([v[0], v[1], v[2]], [v[0], v[2], v[3]]);
      }
      const cutRigid = src => { const out = {};
        for (const b in rigid) {
          let a0 = 1e9, b0 = 1e9, a1 = -1, b1 = -1; for (const r of rigid[b]) { a0 = Math.min(a0, r[0]); b0 = Math.min(b0, r[1]); a1 = Math.max(a1, r[2]); b1 = Math.max(b1, r[3]); }
          a0 = Math.max(0, a0 - 1); b0 = Math.max(0, b0 - 1); a1 = Math.min(cw, a1 + 1); b1 = Math.min(chh, b1 + 1);
          const rc = mk(a1 - a0, b1 - b0), rx = rc.getContext('2d');
          // A separate canvas copy per mesh cell can exhaust native renderers.
          // Adjacent 1px borders deliberately overlap. Split the regular grid
          // into four non-overlapping sets to retain every alpha blend.
          if (Number.isInteger(g) && g >= 2 && rigid[b].length > 4) {
            for (let group = 0; group < 4; group++) {
              let used = false;
              rx.beginPath();
              for (const [x, y, u, v] of rigid[b]) {
                if (((x / g & 1) + 2 * (y / g & 1)) !== group) continue;
                rx.rect(x - a0 - 1, y - b0 - 1, u - x + 2, v - y + 2);
                used = true;
              }
              if (!used) continue;
              rx.save();
              rx.clip();
              rx.drawImage(src, -a0, -b0);
              rx.restore();
            }
            rx.beginPath();
          } else {
            for (const r of rigid[b]) { const sx = Math.max(0, r[0] - 1), sy = Math.max(0, r[1] - 1), ex = Math.min(cw, r[2] + 1), ey = Math.min(chh, r[3] + 1); rx.drawImage(src, sx, sy, ex - sx, ey - sy, sx - a0, sy - b0, ex - sx, ey - sy); }
          }
          out[b] = { cv: rc, x: x0 + a0, y: y0 + b0 };
        } return out; };
      const rigidCv = cutRigid(cv), cuts = cutCv.map(c => c ? { canvas: c, rigid: cutRigid(c) } : null);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x; if (!L.has(i)) continue; const wt = L.wf(x, y); let bb = 'torso', bv = -1; for (const b in wt) if (wt[b] > bv) { bv = wt[b]; bb = b; } labels[i] = BI[bb]; }
      layers.push({ id: L.id, canvas: cv, x: x0, y: y0, verts, tris, rigid: rigidCv, cuts });
    }
    const parts = {};
    for (const [id, parent, pj, z] of PARTS) parts[id] = { pivot: J[pj], parent, z, label: PART_LABEL[id] };
    return { w, h, J, H, legMode, face: opt.face || null, facing: opt.facing || 1, parts, layers, labels, ids: BONES };
  }

  // debug / UI: coloured part map
  function partMap(rig) {
    const { w, h, labels, ids } = rig, cv = mk(w, h), c = cv.getContext('2d'), im = c.createImageData(w, h);
    const pal = ids.map((_, k) => [Math.round(127 + 127 * Math.sin(k * 2.4)), Math.round(127 + 127 * Math.sin(k * 2.4 + 2)), Math.round(127 + 127 * Math.sin(k * 2.4 + 4))]);
    for (let i = 0; i < w * h; i++) { const l = labels[i]; if (l < 0) continue; const p = pal[l]; im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 200; }
    c.putImageData(im, 0, 0); return cv;
  }

  // ---------------- 5. motion ----------------
  // pose = { root:{dx,dy,rot,sy}, p:{part:{rot(deg),dx,dy,sx,sy}}, mouth:0..1, blink:0..1(closed) }
  const blank = () => ({ root: { dx: 0, dy: 0, rot: 0, sy: 1 }, p: {}, mouth: 0, blink: 0 });
  const P = (pose, id) => pose.p[id] || (pose.p[id] = { rot: 0, dx: 0, dy: 0, sx: 1, sy: 1 });
  function noise(t, seed) { return Math.sin(t * 1.7 + seed) * 0.5 + Math.sin(t * 2.9 + seed * 1.3) * 0.3 + Math.sin(t * 5.3 + seed * 2.1) * 0.2; }
  function blinkAt(t, seed) {
    const per = 3.1 + hash(seed) * 1.2, k = Math.floor((t + seed) / per), ph = (t + seed) - k * per, at = per * (0.3 + 0.5 * hash(k + seed));
    const d = Math.abs(ph - at); return d < 0.075 ? 1 - d / 0.075 * 0.4 : d < 0.12 ? (0.12 - d) / 0.045 * 0.6 : 0;
  }
  function mouthAt(t, seed) { // procedural syllables ~6/s with word pauses
    const word = 1.1 + 0.5 * hash(Math.floor(t / 1.3) + seed), wp = t % word;
    if (wp > word - 0.18) return 0;
    const syl = Math.floor(t * 6.2 + seed), ph = t * 6.2 + seed - syl, amp = 0.45 + 0.55 * hash(syl * 3.3 + seed);
    return amp * Math.pow(Math.sin(ph * Math.PI), 0.8);
  }
  // f = facing (+1 right / −1 left on screen); out(side, deg) turns a limb on that screen side away from the body
  const out = (side, deg) => (side === 'L' ? deg : -deg);
  function presetPose(rig, name, t, o) {
    o = o || {}; const pose = blank(), seed = o.seed || 1, f = o.facing || rig.facing || 1, H = rig.H;
    const front = f > 0 ? 'R' : 'L', back = front === 'R' ? 'L' : 'R';
    // breathing + micro sway is always under everything
    const br = Math.sin(t * TAU / 3.4 + seed);
    pose.root.sy = 1 + 0.006 * br;
    P(pose, 'head').rot = 1.2 * noise(t * 0.5, seed); P(pose, 'head').dy = -0.002 * H * br;
    for (const s of ['L', 'R']) { P(pose, 'uarm' + s).rot = out(s, 1.5 + 1.2 * Math.sin(t * 1.1 + seed + (s === 'L' ? 0 : 1.7))); P(pose, 'larm' + s).rot = out(s, 2 + 1.5 * Math.sin(t * 1.3 + seed + (s === 'L' ? 0.5 : 2))); }
    pose.blink = o.blink === false ? 0 : blinkAt(t, seed * 1.37);
    if (name === 'talk') {
      const beat = 0.5 + 0.5 * noise(t * 1.6, seed * 2.3), b2 = noise(t * 2.4, seed + 9);
      const lift = ss(0, 0.8, o.lt ?? 9) * (o.amount ?? 1);
      const tb = (t + seed) / 3.2, kb = Math.floor(tb), twoOf = k => hash(k + seed) > 0.62 ? 1 : 0, two = lerp(twoOf(kb - 1), twoOf(kb), ss(0, 0.28, tb - kb)); // now and then both hands (eased in/out, never snaps)
      P(pose, 'uarm' + front).rot += out(front, lift * (16 + 10 * beat));
      P(pose, 'larm' + front).rot += out(front, lift * (52 + 22 * beat + 6 * b2));
      P(pose, 'hand' + front).rot = out(front, lift * (14 + 14 * b2));
      P(pose, 'uarm' + back).rot += out(back, lift * two * (8 + 6 * beat));
      P(pose, 'larm' + back).rot += out(back, lift * (two * (40 + 18 * beat) + 4 * beat));
      P(pose, 'hand' + back).rot = out(back, lift * two * 10 * b2);
      P(pose, 'head').rot += 2.6 * Math.sin(t * 3.3 + seed) * lift + f * 1.5 * beat;
      P(pose, 'head').dy += 0.004 * H * Math.max(0, Math.sin(t * 6.6 + seed)) * lift;
      P(pose, 'torso').rot = f * 1.0 * beat * lift;
      { // word-emphasis: head dips at each word start then settles (follow-through), slight look-aside drift
        const wd = 1.1 + 0.5 * hash(Math.floor(t / 1.3) + seed), wp = (t % wd) / 0.35, dip = wp < 1 ? Math.sin(Math.min(1, wp) * Math.PI) * Math.exp(-wp * 1.2) : 0;
        P(pose, 'head').rot += f * 2.2 * dip * lift; P(pose, 'head').dy += 0.006 * H * dip * lift;
        P(pose, 'head').dx += 0.006 * H * noise(t * 0.4, seed + 5) * lift;
      }
      pose.mouth = mouthAt(t, seed) * lift; pose.vis = hash(Math.floor(t * 6.2 + seed) * 7.7 + seed);
    } else if (name === 'nod') {
      const n = Math.max(0, Math.sin(t * TAU * 1.4)); P(pose, 'head').rot += f * 4 * n; P(pose, 'head').dy += 0.008 * H * n; P(pose, 'head').sy = 1 - 0.02 * n;
    } else if (name === 'turn') {
      const k = Math.sin(t * TAU / 3); P(pose, 'head').sx = 1 - 0.07 * Math.abs(k); P(pose, 'head').dx = 0.012 * H * k; P(pose, 'head').rot += 2 * k;
    } else if (name === 'walk') {
      const per = o.period || 0.95, ph = (t / per) * TAU, sw = Math.sin(ph);
      if (rig.legMode === 'split') {
        P(pose, 'thighL').rot = -f * 11 * sw; P(pose, 'thighR').rot = f * 11 * sw;
        P(pose, 'shinL').rot = f * 16 * Math.max(0, Math.sin(ph + 1.1)); P(pose, 'shinR').rot = f * 16 * Math.max(0, Math.sin(ph + 1.1 + Math.PI));
      } else { P(pose, 'thighL').rot = -f * 5 * sw; P(pose, 'thighR').rot = f * 5 * sw; }
      for (const s of ['L', 'R']) { const sg = s === 'L' ? 1 : -1; P(pose, 'uarm' + s).rot = out(s, 1) + f * 6 * sw * sg; P(pose, 'larm' + s).rot = out(s, 3 + 3 * sw * sg * f); }
      pose.root.dy = -Math.abs(Math.cos(ph)) * 0.014 * H; pose.root.rot = 0.8 * Math.sin(ph * 2) * 0;
      P(pose, 'head').rot += 1.2 * Math.sin(ph * 2);
    } else if (name === 'none') { return Object.assign(blank(), { blink: pose.blink }); }
    return pose;
  }
  function addPose(a, b, k = 1) { // a += b*k (rotations/offsets add, scales multiply toward)
    a.root.dx += b.root.dx * k; a.root.dy += b.root.dy * k; a.root.rot += b.root.rot * k; a.root.sy *= 1 + (b.root.sy - 1) * k;
    for (const id in b.p) { const A = P(a, id), B = b.p[id]; A.rot += (B.rot || 0) * k; A.dx += (B.dx || 0) * k; A.dy += (B.dy || 0) * k; A.sx *= 1 + ((B.sx ?? 1) - 1) * k; A.sy *= 1 + ((B.sy ?? 1) - 1) * k; }
    a.mouth += b.mouth * k; if (b.vis != null) a.vis = b.vis; a.blink = Math.max(a.blink, b.blink * (k > 0.5 ? 1 : 0)); return a;
  }
  // keys: { part: [{t, rot, dx, dy}] } — smooth interpolation, added on top of the preset
  function sampleKeys(keys, t) {
    const pose = blank(); if (!keys) return pose;
    for (const id in keys) {
      const ks = (keys[id] || []).slice().sort((a, b) => a.t - b.t); if (!ks.length) continue;
      let v; if (t <= ks[0].t) v = ks[0]; else if (t >= ks[ks.length - 1].t) v = ks[ks.length - 1];
      else { let i = 0; while (ks[i + 1].t < t) i++; const a = ks[i], b = ks[i + 1], e = ss(0, 1, (t - a.t) / Math.max(1e-3, b.t - a.t)); v = { rot: lerp(a.rot || 0, b.rot || 0, e), dx: lerp(a.dx || 0, b.dx || 0, e), dy: lerp(a.dy || 0, b.dy || 0, e) }; }
      if (id === 'mouth') { pose.mouth = v.rot || 0; continue; }
      const p = P(pose, id); p.rot = v.rot || 0; p.dx = v.dx || 0; p.dy = v.dy || 0;
    }
    return pose;
  }
  // Hindi lip-sync: cues = [[t, shape], …] from hindi-viseme.js cues() (Rhubarb letters A–H, X) → mouth opening + width.
  // A (प/ब/म) and X (pause) close the lips; each change eases over ~70 ms so the mouth never snaps.
  const VIS = { X: [0, .5], A: [0, .5], B: [.28, .55], C: [.5, .95], D: [1, .8], E: [.72, .1], F: [.46, 0], G: [.2, .7], H: [.42, .5] };
  function mouthFromCues(cues, t) {
    let i = -1; for (let k = 0; k < cues.length; k++) { if (cues[k][0] <= t) i = k; else break; }
    if (i < 0) return { mouth: 0, vis: .5 };
    const cur = VIS[cues[i][1]] || VIS.X, prev = VIS[i > 0 ? cues[i - 1][1] : 'X'] || VIS.X, e = ss(0, 1, (t - cues[i][0]) / 0.07);
    return { mouth: lerp(prev[0], cur[0], e), vis: lerp(prev[1], cur[1], e) };
  }
  // ---- props held in the hand (drawn in the hand bone's space, so they follow the arm) ----
  function drawProp(ctx, rig, kind, side, M, pose, o) {
    const J = rig.J, m = M['hand' + side]; if (!m) return;
    const w = J['wrist' + side], h = J['hand' + side], g = [(w[0] + h[0]) / 2, (w[1] + h[1]) / 2], U = rig.H * (o.size || 1);
    ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); ctx.translate(g[0], g[1]);
    const ang = Math.atan2(m[1], m[0]); ctx.rotate(-ang + (o.tilt || 0) * D2R); // prop stays upright while the wrist turns
    const skin = (rig.face && rig.face.skin) || '#e9b68a', ink = (rig.face && rig.face.ink) || '#2a1c16';
    const body = (fn) => { ctx.beginPath(); fn(); ctx.fill(); ctx.lineWidth = Math.max(1.5, U * .004); ctx.strokeStyle = ink; ctx.stroke(); };
    if (kind === 'lota' || !kind) {
      const hh = U * .075, ww = U * .052;
      ctx.fillStyle = '#c9972b';
      body(() => { ctx.moveTo(-ww * .55, -hh); ctx.lineTo(ww * .55, -hh); ctx.quadraticCurveTo(ww * .62, -hh * .6, ww, -hh * .1); ctx.quadraticCurveTo(ww * 1.1, hh * .7, ww * .55, hh); ctx.lineTo(-ww * .55, hh); ctx.quadraticCurveTo(-ww * 1.1, hh * .7, -ww, -hh * .1); ctx.quadraticCurveTo(-ww * .62, -hh * .6, -ww * .55, -hh); });
      ctx.fillStyle = '#e8c35a'; ctx.beginPath(); ctx.ellipse(-ww * .35, hh * .1, ww * .14, hh * .5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#a9781c'; ctx.beginPath(); ctx.ellipse(0, -hh, ww * .55, hh * .13, 0, 0, TAU); ctx.fill(); ctx.stroke();
    } else if (kind === 'pot') {
      const hh = U * .06, ww = U * .06; ctx.fillStyle = '#b5532f';
      body(() => { ctx.ellipse(0, 0, ww, hh, 0, 0, TAU); }); ctx.fillStyle = '#8f3d20'; ctx.fillRect(-ww * .6, -hh * 1.12, ww * 1.2, hh * .3);
    } else if (kind === 'book') {
      ctx.fillStyle = '#a63a2e'; body(() => { ctx.rect(-U * .03, -U * .045, U * .06, U * .09); });
    } else { ctx.fillStyle = '#7a8f3a'; body(() => { ctx.arc(0, 0, U * .04, 0, TAU); }); }
    // fingers wrap around the front of the prop, thumb over the top
    ctx.fillStyle = skin; ctx.lineWidth = Math.max(1.5, U * .004); ctx.strokeStyle = ink;
    const fw = U * .02, fl = U * .034;
    for (let k = 0; k < 4; k++) { const y = (k - 1.5) * fw * 1.05; ctx.beginPath(); ctx.rect(-U * .018, y - fw * .5, fl, fw); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(-U * .012, -U * .036, U * .014, U * .02, .5, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function heldAt(holds, ci, t) { return (holds || []).filter(h => h.char === ci && t >= h.t0 && t < h.t1); }

  // track: [{t0,t1,act,from?,to?}] ; returns { pose, x } (x = screen x fraction when walking)
  function poseAt(rig, ch, t) {
    const track = ch.track || [{ t0: 0, t1: 1e9, act: ch.act || 'idle' }], fade = 0.35;
    let pose = blank(), wsum = 0, x = ch.x;
    for (const seg of track) {
      if (seg.from != null) { if (t >= seg.t1) x = seg.to; else if (t >= seg.t0) x = lerp(seg.from, seg.to, (t - seg.t0) / (seg.t1 - seg.t0)); }
    }
    for (const seg of track) {
      const w = ss(seg.t0 - fade, seg.t0 + fade * 0.2, t) * (1 - ss(seg.t1 - fade * 0.2, seg.t1 + fade, t));
      if (w <= 0.001) continue;
      const pp = presetPose(rig, seg.act, t, { seed: ch.seed || 1, facing: ch.facing, lt: t - seg.t0, amount: seg.amount });
      addPose(pose, pp, w); wsum += w;
    }
    if (wsum < 1) addPose(pose, presetPose(rig, 'idle', t, { seed: ch.seed || 1, facing: ch.facing }), 1 - wsum);
    else if (wsum > 1) { /* overlapping fades: normalise */ const s = blank(); addPose(s, pose, 1 / wsum); s.blink = pose.blink; pose = s; }
    addPose(pose, sampleKeys(ch.keys, t), 1);
    if (ch.cues && ch.cues.length) { const m = mouthFromCues(ch.cues, t); pose.mouth = m.mouth; pose.vis = m.vis; }
    pose.mouth = clamp(pose.mouth, 0, 1);
    return { pose, x };
  }

  // ---------------- 6. draw ----------------
  // o: { x, y (feet, canvas px), height (px of the character), facing, alpha }
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  function boneMatrices(rig, pose) {
    const M = {}, body = [1, 0, 0, 1, 0, 0];
    const local = (pv, q, extraSy) => { const r = (q.rot || 0) * D2R, c = Math.cos(r), s = Math.sin(r), sx = q.sx ?? 1, sy = (q.sy ?? 1) * (extraSy || 1);
      const a = c * sx, b = s * sx, cc = -s * sy, d = c * sy; return [a, b, cc, d, pv[0] + (q.dx || 0) - (a * pv[0] + cc * pv[1]), pv[1] + (q.dy || 0) - (b * pv[0] + d * pv[1])]; };
    for (const [id, parent] of PARTS) { const part = rig.parts[id]; if (!part) continue; const pm = parent === 'body' ? body : M[parent] || body; M[id] = mul(pm, local(part.pivot, pose.p[id] || {}, id === 'torso' ? pose.root.sy : 1)); }
    return M;
  }
  // Native drawCanvas replays recorded commands, so record one raster
  // draw first. putImageData alone may be absent from the replay.
  const copies = new WeakMap();
  function recorded(canvas) {
    let copy = copies.get(canvas);
    if (!copy) {
      copy = mk(canvas.width,canvas.height);
      copy.getContext('2d').drawImage(canvas,0,0);
      copies.set(canvas,copy);
    }
    return copy;
  }
  function drawLayer(ctx, L, MB, src) {
    src = src || L; const SC = src.canvas;
    for (const b in src.rigid) { const r = src.rigid[b], m = MB[b]; ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); if (NODE && ctx.drawCanvas) ctx.drawCanvas(recorded(r.cv), r.x, r.y); else ctx.drawImage(r.cv, r.x, r.y); ctx.restore(); }
    if (!L.tris.length) return;
    const P = new Float64Array(L.verts.length * 2).fill(NaN);
    const pos = q => { if (P[q * 2] === P[q * 2]) return; const v = L.verts[q]; let X = 0, Y = 0; for (const [b, wt] of v.w) { const m = MB[b]; X += wt * (m[0] * v.x + m[2] * v.y + m[4]); Y += wt * (m[1] * v.x + m[3] * v.y + m[5]); } P[q * 2] = X; P[q * 2 + 1] = Y; };
    const ex = 0.9;
    for (const t of L.tris) {
      pos(t[0]); pos(t[1]); pos(t[2]);
      const s0 = L.verts[t[0]], s1 = L.verts[t[1]], s2 = L.verts[t[2]];
      const d0x = P[t[0] * 2], d0y = P[t[0] * 2 + 1], d1x = P[t[1] * 2], d1y = P[t[1] * 2 + 1], d2x = P[t[2] * 2], d2y = P[t[2] * 2 + 1];
      const den = (s1.x - s0.x) * (s2.y - s0.y) - (s2.x - s0.x) * (s1.y - s0.y); if (!den) continue;
      const a = ((d1x - d0x) * (s2.y - s0.y) - (d2x - d0x) * (s1.y - s0.y)) / den, c = ((d2x - d0x) * (s1.x - s0.x) - (d1x - d0x) * (s2.x - s0.x)) / den;
      const b = ((d1y - d0y) * (s2.y - s0.y) - (d2y - d0y) * (s1.y - s0.y)) / den, d = ((d2y - d0y) * (s1.x - s0.x) - (d1y - d0y) * (s2.x - s0.x)) / den;
      const e = d0x - a * s0.x - c * s0.y, f = d0y - b * s0.x - d * s0.y;
      const cx = (d0x + d1x + d2x) / 3, cy = (d0y + d1y + d2y) / 3, grow = (x, y) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / l * ex, y + (y - cy) / l * ex]; };
      ctx.save(); ctx.beginPath(); ctx.moveTo(...grow(d0x, d0y)); ctx.lineTo(...grow(d1x, d1y)); ctx.lineTo(...grow(d2x, d2y)); ctx.closePath(); ctx.clip();
      ctx.transform(a, b, c, d, e, f);
      const sx = Math.min(s0.x, s1.x, s2.x) - L.x - 1, sy = Math.min(s0.y, s1.y, s2.y) - L.y - 1, sw = Math.max(s0.x, s1.x, s2.x) - L.x + 1 - sx, sh = Math.max(s0.y, s1.y, s2.y) - L.y + 1 - sy;
      const cx0 = Math.max(0, sx), cy0 = Math.max(0, sy), cw = Math.min(SC.width, sx + sw) - cx0, ch = Math.min(SC.height, sy + sh) - cy0;
      if (cw > 0 && ch > 0) {
        // Avoid retaining a full source snapshot for each small triangle.
        if (NODE && ctx.drawCanvas) ctx.drawCanvas(recorded(SC), cx0, cy0, cw, ch, L.x + cx0, L.y + cy0, cw, ch);
        else ctx.drawImage(SC, cx0, cy0, cw, ch, L.x + cx0, L.y + cy0, cw, ch);
      }
      ctx.restore();
    }
  }
  function draw(ctx, rig, pose, o) {
    const sc = o.height / rig.H, flip = (o.facing || rig.facing) !== rig.facing ? -1 : 1, J = rig.J;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    if (o.shadow !== false) { ctx.save(); ctx.fillStyle = 'rgba(40,30,10,0.22)'; ctx.beginPath(); ctx.ellipse(o.x, o.y + 2, o.height * 0.17, o.height * 0.022, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.translate(o.x + pose.root.dx * sc, o.y + pose.root.dy * sc); ctx.scale(sc * flip, sc); ctx.rotate(pose.root.rot * D2R); ctx.translate(-J.foot[0], -J.foot[1]);
    const M = boneMatrices(rig, pose), MB = BONES.map(b => M[b] || [1, 0, 0, 1, 0, 0]);
    const lift = ['L', 'R'].map(s => { const u = pose.p['uarm' + s] || {}, l = pose.p['larm' + s] || {}; return ss(5, 15, Math.abs(u.rot || 0) + 0.45 * Math.abs(l.rot || 0) + Math.hypot(u.dx || 0, u.dy || 0) * 0.3); });
    for (const L of rig.layers) {
      drawLayer(ctx, L, MB);
      if (L.cuts) L.cuts.forEach((c, si) => { if (!c || lift[si] < 0.02) return; const ga = ctx.globalAlpha; ctx.globalAlpha = ga * lift[si]; drawLayer(ctx, L, MB, c); ctx.globalAlpha = ga; });
      if (L.id === 'body' && rig.face) { const m = M.head; ctx.save(); ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]); drawFace(ctx, rig, pose); ctx.restore(); }
    }
    if (o.held && o.held.length) {
      const run = (c) => { for (const h of o.held) drawProp(c, rig, h.kind, h.hand, M, pose, h); };
      if (o.heldQueue && ctx.getTransform) { const tm = ctx.getTransform(); o.heldQueue.push(() => { ctx.save(); ctx.setTransform(tm); run(ctx); ctx.restore(); }); } // props go on top of every character
      else run(ctx);
    }
    ctx.restore();
  }
  function drawFace(ctx, rig, pose) {
    const F = rig.face, ink = F.ink || '#2a1c16';
    if (F.mouth && pose.mouth > 0.06) {
      const [mx, my, mw] = F.mouth, k = pose.mouth, vw = pose.vis == null ? 0.5 : pose.vis; // vis 0=गोल (ओ/उ) .. 1=चौड़ा (आ/ई)
      const hh = mw * (0.12 + 0.42 * k) * (1.25 - 0.5 * vw), ww = mw * (0.42 + 0.5 * vw) * (0.8 + 0.3 * k);
      ctx.save(); ctx.beginPath(); ctx.ellipse(mx, my + hh * 0.35, ww / 2, hh / 2, 0, 0, TAU);
      ctx.fillStyle = F.mouthCol || '#6b1f1f'; ctx.fill();
      ctx.clip(); ctx.fillStyle = F.tongue || '#d9666f'; ctx.beginPath(); ctx.ellipse(mx, my + hh * 0.75, ww * 0.34, hh * 0.38, 0, 0, TAU); ctx.fill();
      if (k > 0.45) { ctx.fillStyle = '#fbf7ef'; ctx.fillRect(mx - ww * 0.32, my + hh * 0.35 - hh / 2, ww * 0.64, hh * 0.2); }
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(mx, my + hh * 0.35, ww / 2, hh / 2, 0, 0, TAU); ctx.lineWidth = Math.max(1, mw * 0.07); ctx.strokeStyle = ink; ctx.stroke();
    }
    if (F.eyes && pose.blink > 0.05) {
      for (const [ex, ey, rx, ry] of F.eyes) {
        const k = clamp(pose.blink, 0, 1), lidY = ey - ry + 2 * ry * k;
        ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx * 1.12, ry * 1.12, 0, 0, TAU); ctx.clip();
        ctx.fillStyle = F.skin || '#e9b68a'; ctx.fillRect(ex - rx * 1.3, ey - ry * 1.3, rx * 2.6, lidY - (ey - ry * 1.3));
        ctx.restore();
        ctx.beginPath(); ctx.moveTo(ex - rx * 1.05, lidY - ry * 0.05 * (1 - k)); ctx.quadraticCurveTo(ex, lidY + ry * 0.25 * k, ex + rx * 1.05, lidY - ry * 0.05 * (1 - k));
        ctx.lineWidth = Math.max(1.2, ry * 0.22); ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.stroke();
      }
    }
  }


  // ---------------- 7. scene (page preview, export and the MP4 render all use this) ----------------
  function camAt(keys, t) {
    if (!keys || !keys.length) return { z: 1, x: 0.5, y: 0.5 };
    if (t <= keys[0].t) return keys[0]; const L = keys[keys.length - 1]; if (t >= L.t) return L;
    let i = 0; while (keys[i + 1].t < t) i++; const a = keys[i], b = keys[i + 1], e = ss(0, 1, (t - a.t) / (b.t - a.t));
    return { z: lerp(a.z, b.z, e), x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) };
  }
  function renderScene(ctx, scene, rigs, bg, t) {
    const W = ctx.canvas.width, H = ctx.canvas.height, cam = camAt(scene.camera, t);
    ctx.save(); ctx.fillStyle = '#87b5d9'; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2, H * cam.y); ctx.scale(cam.z, cam.z); ctx.translate(-W * cam.x, -H * cam.y);
    if (bg) { const sc = Math.max(W / bg.width, H / bg.height) * 1.02; ctx.drawImage(bg, (W - bg.width * sc) / 2, (H - bg.height * sc) / 2, bg.width * sc, bg.height * sc); }
    const list = scene.chars.map((c, i) => ({ c, i })).sort((a, b) => (a.c.y - b.c.y) || (a.i - b.i));
    const heldQueue = [];
    for (const { c, i } of list) {
      const rig = rigs[c.rig]; if (!rig) continue;
      const { pose, x } = poseAt(rig, c, t);
      if (x < -0.3 || x > 1.3) continue;
      draw(ctx, rig, pose, { x: x * W, y: c.y * H, height: c.height * H, facing: c.facing, held: heldAt(scene.holds, i, t), heldQueue });
    }
    heldQueue.forEach(f => f());
    ctx.restore();
  }

  // ---------------- convenience: picture → rig ----------------
  function imageData(img) { const c = mk(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height); }
  function cropKeyed(img, box, opt) { // returns {rgba,w,h} keyed pixels of one character box
    const c = mk(box.w, box.h), x = c.getContext('2d'); x.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
    const d = x.getImageData(0, 0, box.w, box.h); return { rgba: key(d.data, box.w, box.h, opt), w: box.w, h: box.h };
  }
  function rigFromSpec(img, spec) { // spec: { box, joints, face, legMode, facing } as stored in assets/user-chars/rigs.json
    const k = cropKeyed(img, spec.box, spec.key);
    const J = Object.assign(guessJoints(k.rgba, k.w, k.h), spec.joints || {});
    const rig = buildRig(k.rgba, k.w, k.h, J, { legMode: spec.legMode, face: spec.face, facing: spec.facing, armR: spec.armR, legR: spec.legR });
    rig.name = spec.name; rig.id = spec.id; return rig;
  }

  const API = { setCanvas, camAt, renderScene, mouthFromCues, heldAt, drawProp, key, findChars, guessJoints, buildRig, partMap, presetPose, poseAt, sampleKeys, draw, blinkAt, mouthAt, cropKeyed, rigFromSpec, imageData, PARTS, PART_LABEL, JOINT_LABEL, PRESETS };
  if (NODE) module.exports = API; else root.SVSBodyParts = API;
})(typeof window !== 'undefined' ? window : globalThis);
