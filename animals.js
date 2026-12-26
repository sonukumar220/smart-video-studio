// Smart Video Studio – 🐾 more animals for the vector cast (our own art, drawn in code → crisp at 4K).
// Registers into SVSPuppet (puppet.js): goat, buffalo, ox, horse, donkey, elephant, camel, lion, tiger, fox, rabbit, deer, bear,
// pig, sheep, mouse, monkey, hen, rooster, parrot, crow, sparrow, duck, peacock, fish, snake, frog, tortoise.
// Every animal supports idle / walk / run / sit / talk / jump (+ blink and mouth shapes from lip-sync) in both styles (देसी 2D, 2.5D).
// Units match the cast: a grown man is ~100 units tall, feet at y = 0, +x = the way the animal faces.
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;
  const PU = NODE ? require('./puppet.js') : root.SVSPuppet;
  if (!PU || !PU.registerAnimal) return;
  const K = PU.KIT, blob = K.blob, shade = K.shade, MOUTH = K.MOUTH, clamp = K.clamp, hash = K.hash;
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;

  // ---------- small drawing helpers (ink outline = o.OL, colour o.olc, same as dog/cat/cow) ----------
  function path(c, pts, close) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 6) c.bezierCurveTo(...p); else if (p.length === 4) c.quadraticCurveTo(...p); else c.lineTo(p[0], p[1]); } if (close) c.closePath(); }
  function tube(c, pts, w, col, C) { c.lineCap = 'round'; c.lineJoin = 'round'; path(c, pts); c.strokeStyle = C.olc; c.lineWidth = w + C.OL * 2; c.stroke(); path(c, pts); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  function fill(c, pts, col, C, ol = 1) { path(c, pts, true); c.fillStyle = col; c.fill(); if (ol && C.OL) { c.lineWidth = C.OL * ol; c.strokeStyle = C.olc; c.lineJoin = 'round'; c.stroke(); } }
  const mouthOp = o => (MOUTH[o.vis] || MOUTH.X)[0];
  function eye(c, x, y, r, C, iris = '#2b1a10') { const bl = C.o.blink;
    if (bl < 0.2) { c.strokeStyle = C.olc; c.lineWidth = C.OL; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y + r * 0.4, x + r, y); c.stroke(); return; }
    const sc = C.o.expr === 'scared' || C.o.expr === 'surprised' ? 1.2 : 1;
    blob(c, x, y, r * sc, r * 1.15 * bl * sc, '#ffffff', C.OL * 0.6, C.olc); blob(c, x + r * 0.25, y, r * 0.62, r * 0.75 * bl, iris, 0); blob(c, x + r * 0.3, y, r * 0.32, r * 0.5 * bl, '#000000', 0);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + r * 0.05, y - r * 0.35 * bl, r * 0.22, 0, 2 * PI); c.fill();
    if (C.o.expr === 'angry') { c.strokeStyle = C.olc; c.lineWidth = C.OL * 1.2; c.beginPath(); c.moveTo(x - r, y - r * 1.4); c.lineTo(x + r, y - r * 0.9); c.stroke(); }
    if (C.o.expr === 'sad') { c.strokeStyle = C.olc; c.lineWidth = C.OL; c.beginPath(); c.moveTo(x - r, y - r * 1.0); c.lineTo(x + r, y - r * 1.4); c.stroke(); } }
  function ik(S, T, l1, l2, side) { const dx = T[0] - S[0], dy = T[1] - S[1], d = clamp(Math.hypot(dx, dy), 0.01, (l1 + l2) * 0.999), a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); const g = a - side * b; return [S[0] + l1 * cos(g), S[1] + l1 * sin(g)]; }
  const ACT = a => ({ scared: 'shiver', wave: 'talk', point: 'talk', namaste: 'idle' })[a] || a || 'idle';
  const ctxOf = (sp, o, lt) => ({ col: sp.skin, dk: sp.outfit.accent || shade(sp.skin, -0.4), sec: sp.outfit.top || shade(sp.skin, 0.4), bel: sp.outfit.bottom || shade(sp.skin, 0.35), OL: o.OL, olc: o.olc, o, sp, lt });

  // ---------- tails ----------
  function tail(c, C, type, x, y, wag, D) {
    const t = D.tail || {}, L = t.len || 14, col = t.col || C.col;
    if (type === 'tuft') { const e = [x - L * 0.25 + wag * 3, y + L]; tube(c, [[x, y], [x - L * 0.4, y + L * 0.4, e[0], e[1]]], t.w || 2, col, C); blob(c, e[0], e[1] + 2, (t.w || 2) * 1.3, 3.5, t.tuft || C.dk, C.OL * 0.7, C.olc); }
    else if (type === 'hair') fill(c, [[x + 2, y - 2], [x - L * 0.6, y + L * 0.1 + wag * 2, x - L * 0.5, y + L], [x - L * 0.2 + wag * 4, y + L * 1.15], [x - L * 0.1, y + L * 0.5, x + 3, y + 3]], t.col || C.dk, C);
    else if (type === 'bushy') { c.save(); c.translate(x, y); c.rotate(0.5 + wag * 0.3); fill(c, [[0, -3], [-L * 0.5, -L * 0.35, -L, 0], [-L * 0.55, L * 0.45, 0, 4]], col, C); c.save(); path(c, [[0, -3], [-L * 0.5, -L * 0.35, -L, 0], [-L * 0.55, L * 0.45, 0, 4]], true); c.clip(); blob(c, -L, 0, L * 0.28, L * 0.4, t.tip || '#f5f0e6', 0); c.restore(); path(c, [[0, -3], [-L * 0.5, -L * 0.35, -L, 0], [-L * 0.55, L * 0.45, 0, 4]], true); c.lineWidth = C.OL; c.strokeStyle = C.olc; c.stroke(); c.restore(); }
    else if (type === 'short') blob(c, x - 1, y - 1, L * 0.22, L * 0.32, t.col || C.col, C.OL, C.olc, 0.6 + wag * 0.2);
    else if (type === 'stub') blob(c, x, y, L * 0.25, L * 0.25, t.col || C.col, C.OL, C.olc);
    else if (type === 'curly') { c.strokeStyle = C.olc; c.lineWidth = 2.2 + C.OL * 2; c.lineCap = 'round'; const d = () => { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 6, y - 6, x - 10 + wag, y + 2, x - 6, y + 3); c.bezierCurveTo(x - 3, y + 4, x - 4, y - 2, x - 8 - wag, y - 3); }; d(); c.stroke(); c.strokeStyle = col; c.lineWidth = 2.2; d(); c.stroke(); }
    else if (type === 'long') { const pts = [[x, y], [x - L * 0.5, y + L * 0.2 - wag * 4, x - L * 0.8, y - L * 0.1 + wag * 6], [x - L * 1.05, y - L * 0.35 + wag * 4, x - L * 1.1 - wag * 2, y - L * 0.55]]; tube(c, pts, t.w || 2.4, col, C);
      if (t.stripes) { c.save(); c.strokeStyle = C.dk; c.lineWidth = (t.w || 2.4) * 1.05; c.setLineDash([2.2, 3.4]); path(c, pts); c.stroke(); c.restore(); } if (t.tuft) blob(c, x - L * 1.1 - wag * 2, y - L * 0.6, 2.6, 3.2, t.tuft, C.OL * 0.7, C.olc); }
  }

  // ---------- generic four-legged animal ----------
  // D: body {by, rx, ry, bx}, legs {hip, w, foot, lx, legCol}, neck {base:[fx,fy], ang, len, w0, w1, ctrl}, head {...}, tail {type,...}, hooks
  function quad(c, sp, o, action, lt, D) {
    const C = ctxOf(sp, o, lt), act = ACT(action), col = C.col;
    const moving = act === 'walk' || act === 'run', run = act === 'run', f = run ? (D.runF || 2.2) : (D.walkF || 1.3), ph = lt * f * 2 * PI;
    const by = D.by, rx = D.rx, ry = D.ry, bx = D.bx || 0, hipY = by + ry * (D.hip ?? 0.42), Lg = -hipY, l1 = Lg * (D.l1 ?? 0.52), l2 = Lg * (D.l2 ?? 0.52);
    const sit = act === 'sit', hop = D.hop && moving;
    let jump = act === 'jump' ? Math.max(0, sin((lt % 1.1) / 1.1 * PI)) * Lg * 0.7 : 0;
    if (hop) jump = Math.max(0, sin(ph * 0.5 % PI)) * Lg * (run ? 1.1 : 0.7);
    const bob = moving && !hop ? -Math.abs(sin(ph)) * Lg * (run ? 0.07 : 0.025) : act === 'idle' ? sin(lt * 2) * 0.35 : 0;
    const shiv = act === 'shiver' ? sin(lt * 60) * 0.7 : 0, pitch = run && !hop ? sin(ph) * 0.05 : hop ? -sin(ph * 0.5 % PI) * 0.15 : 0;
    const sitA = sit ? -Math.min(0.55, Math.atan2(Lg * (D.sitDrop ?? 0.78), rx * 1.25)) : 0, a = sitA + pitch, pv = [bx + rx * 0.5, hipY];
    const T = p => { const dx = p[0] - pv[0], dy = p[1] - pv[1]; return [pv[0] + dx * cos(a) - dy * sin(a) + shiv, pv[1] + dx * sin(a) + dy * cos(a) + bob - jump]; };
    const toBody = () => { c.translate(shiv, bob - jump); c.translate(pv[0], pv[1]); c.rotate(a); c.translate(-pv[0], -pv[1]); };
    const lx = D.lx || 0.62, lw = D.lw || 5, legCol = D.legCol || col, stride = Lg * (run ? 0.55 : 0.32), lift = Lg * (run ? 0.3 : 0.16);
    const legs = [{ x: -lx * rx + rx * 0.14, p: 0, far: 1, hind: 1, st: 3 }, { x: lx * rx - rx * 0.16, p: run ? 0.9 : PI, far: 1, hind: 0, st: -2.5 }, { x: -lx * rx - rx * 0.04, p: run ? 0.5 : PI, far: 0, hind: 1, st: -1 }, { x: lx * rx + rx * 0.04, p: run ? 1.4 : 0, far: 0, hind: 0, st: 1 }];
    const drawLeg = L => {
      const S = T([bx + L.x, hipY]); let F;
      if (sit) F = L.hind ? [S[0] + Lg * 0.55, -0.5] : [S[0] + 1, 0];
      else if (act === 'jump' || hop) F = [S[0] + (L.hind ? -Lg * 0.25 : Lg * 0.3), S[1] + Lg * 0.62];
      else if (moving) { const q = ph + L.p; F = [S[0] + stride * sin(q), -lift * Math.max(0, cos(q))]; }
      else F = [S[0] + L.st * Lg / 30, 0];
      const Kn = ik(S, F, l1, l2, L.hind ? -1 : 1), lc = L.far ? shade(legCol, -0.16) : legCol;
      if (sit && L.hind) { blob(c, S[0] + 3, S[1] + 2, rx * 0.42, ry * 0.75, L.far ? shade(col, -0.12) : col, C.OL, C.olc, -0.3); }
      tube(c, [S, Kn, F], lw, lc, C);
      const fc = D.footCol || (D.foot === 'hoof' ? '#3a2a20' : shade(legCol, -0.1));
      if (D.foot === 'hoof') fill(c, [[F[0] - lw * 0.55, F[1] - lw * 0.7], [F[0] + lw * 0.6, F[1] - lw * 0.7], [F[0] + lw * 0.85, F[1] + 0.4], [F[0] - lw * 0.6, F[1] + 0.4]], fc, C, 0.7);
      else if (D.foot === 'pad') { blob(c, F[0] + 0.5, F[1] - lw * 0.3, lw * 0.62, lw * 0.4, fc, C.OL * 0.7, C.olc); for (let i = -1; i <= 1; i++) blob(c, F[0] + i * lw * 0.3 + lw * 0.3, F[1] - lw * 0.25, lw * 0.13, lw * 0.13, '#f1ece0', 0); }
      else blob(c, F[0] + lw * 0.35, F[1] - lw * 0.35, lw * 0.7, lw * 0.45, fc, C.OL * 0.7, C.olc);
    };
    const wag = sin(lt * (D.wagF || 2.4)) * (D.wagA || 1);
    // tail (body frame)
    c.save(); toBody(); if (D.tail) tail(c, C, D.tail.type, bx - rx * 0.95, by - ry * (D.tail.y ?? 0.3), wag, D); c.restore();
    drawLeg(legs[0]); drawLeg(legs[1]);
    // neck + body
    const nk = D.neck, nb = nk ? [bx + nk.base[0] * rx, by + nk.base[1] * ry] : [bx + rx * 0.9, by - ry * 0.2];
    const nod = act === 'talk' ? sin(lt * 6) * 0.06 : act === 'idle' ? sin(lt * 0.9) * 0.04 : moving ? sin(ph * 2) * 0.03 : 0;
    const na = (nk ? nk.ang : 1) + (D.grazeIdle && act === 'idle' && sin(lt * 0.35) > 0.6 ? 1.1 : 0);
    const ne = nk ? [nb[0] + nk.len * sin(na), nb[1] - nk.len * cos(na)] : nb;
    c.save(); toBody();
    if (D.under) D.under(c, C);
    if (nk) { const ctrl = nk.ctrl ? [nb[0] + nk.ctrl[0], nb[1] + nk.ctrl[1]] : null; const pts = ctrl ? [nb, [ctrl[0], ctrl[1], ne[0], ne[1]]] : [nb, ne];
      tube(c, pts, nk.w0, col, C); if (nk.w1) tube(c, pts, nk.w1, col, { OL: 0, olc: col }); if (D.neckDecor) D.neckDecor(c, C, nb, ne, ctrl); }
    blob(c, bx, by, rx, ry * (1 + (act === 'idle' ? sin(lt * 2) * 0.015 : 0)), col, C.OL, C.olc);
    if (nk) tube(c, [[nb[0] - nk.w0 * 0.1, nb[1] + nk.w0 * 0.15], [nb[0] + 0.01, nb[1] + 0.01]], nk.w0 * 0.82, col, { OL: 0, olc: col }); // hide the seam neck/body
    if (D.body) { c.save(); c.beginPath(); c.ellipse(bx, by, rx, ry, 0, 0, 2 * PI); c.clip(); D.body(c, C); c.restore(); }
    if (D.over) D.over(c, C);
    c.restore();
    drawLeg(legs[2]); drawLeg(legs[3]);
    // head (counter-rotates a little so it stays level when sitting)
    const hp = T(ne), H = D.head;
    c.save(); c.translate(hp[0], hp[1]); c.rotate((H.rot || 0) - a * 0.75 + nod + (D.grazeIdle && act === 'idle' && sin(lt * 0.35) > 0.6 ? 0.5 : 0));
    head(c, C, H); c.restore();
  }
  function head(c, C, H) {
    const op = mouthOp(C.o), col = H.col || C.col;
    if (H.back) H.back(c, C, op);
    blob(c, H.x || 0, H.y || 0, H.rx, H.ry, col, C.OL, C.olc, H.skullRot || 0);
    if (H.top) H.top(c, C, op);
    const s = H.snout;
    if (s) {
      const jd = op * (H.jaw || s.ry * 1.4);
      if (jd > 0.4) { blob(c, s.x - s.rx * 0.1, s.y + s.ry * 0.55 + jd * 0.45, s.rx * 0.78, jd * 0.55 + s.ry * 0.25, '#5b1414', C.OL * 0.6, C.olc); blob(c, s.x - s.rx * 0.05, s.y + s.ry * 0.6 + jd * 0.7, s.rx * 0.45, jd * 0.25 + 0.6, '#e57373', 0); }
      blob(c, s.x - s.rx * 0.15, s.y + s.ry * 0.62 + jd, s.rx * 0.72, s.ry * 0.42, s.jawCol || s.col || shade(col, 0.15), C.OL, C.olc);
      blob(c, s.x, s.y, s.rx, s.ry, s.col || shade(col, 0.15), C.OL, C.olc, s.rot || 0);
      if (s.nose) blob(c, s.x + s.rx * (s.nose.x ?? 0.62), s.y - s.ry * (s.nose.y ?? 0.15), s.nose.r, s.nose.r * 0.75, s.nose.col || '#2a1a14', 0);
    }
    if (H.mid) H.mid(c, C, op);
    if (H.eye) eye(c, H.eye[0], H.eye[1], H.eye[2], C, H.iris);
    if (H.front) H.front(c, C, op);
  }

  // ---------- ear / horn helpers (head frame, +x forward) ----------
  const ear = (x, y, l, w, ang, col, inner) => (c, C) => { c.save(); c.translate(x, y); c.rotate(ang); fill(c, [[-w, 0], [-w * 0.6, -l * 0.7, 0, -l], [w * 0.6, -l * 0.7, w, 0]], col || C.col, C); if (inner) { fill(c, [[-w * 0.5, -1], [-w * 0.3, -l * 0.6, 0, -l * 0.8], [w * 0.3, -l * 0.6, w * 0.5, -1]], inner, C, 0); } c.restore(); };
  const flopEar = (x, y, l, w, ang, col) => (c, C) => { c.save(); c.translate(x, y); c.rotate(ang); blob(c, 0, l * 0.5, w, l * 0.55, col || C.col, C.OL, C.olc); c.restore(); };
  const roundEar = (x, y, r, col, inner) => (c, C) => { blob(c, x, y, r, r, col || C.col, C.OL, C.olc); if (inner) blob(c, x + r * 0.1, y + r * 0.1, r * 0.55, r * 0.55, inner, 0); };
  const horn = (pts, w, col) => (c, C) => tube(c, pts, w, col || '#efe6d0', C);
  const all = (...fs) => (c, C, op) => fs.forEach(f => f && f(c, C, op));
  function stripes(c, C, x0, x1, y0, y1, n, col) { c.fillStyle = col || '#2a1a14'; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n; c.beginPath(); c.moveTo(x - 1.6, y0); c.quadraticCurveTo(x + 2.5, (y0 + y1) / 2, x - 0.5, y1); c.lineTo(x + 1.2, y1 - 1); c.quadraticCurveTo(x + 4, (y0 + y1) / 2, x + 1.2, y0); c.closePath(); c.fill(); } }

  // ---------- definitions ----------
  const DEF = {};
  DEF.bakri = { by: -30, rx: 17, ry: 10, lw: 3.6, foot: 'hoof', neck: { base: [0.72, -0.45], ang: 0.45, len: 12, w0: 8 }, tail: { type: 'short', len: 12, y: 0.6 }, grazeIdle: false,
    head: { x: 2, y: 0, rx: 7, ry: 4.8, rot: 0.55, skullRot: 0.12, snout: { x: 8.5, y: 1.6, rx: 3.8, ry: 3, rot: 0.15, col: '#cbb89a', jawCol: '#cbb89a', nose: { r: 0.8, x: 0.55 } }, eye: [4, -1.4, 1.5], iris: '#c9a227',
      back: horn([[-2, -4], [-6, -11, -12, -9]], 2.2, '#9c8a6a'), front: all(flopEar(-2.5, -2.5, 5.5, 1.9, 1.15, '#d8c8ae'), (c, C) => fill(c, [[6, 5], [8, 6], [7.5, 10], [6.2, 9]], C.sec, C, 0.8)) },
    body: (c, C) => { blob(c, 4, 4, 12, 5, C.sec, 0); } };
  DEF.bhains = { by: -46, rx: 31, ry: 17, lw: 7, foot: 'hoof', neck: { base: [0.78, -0.25], ang: 1.15, len: 10, w0: 17 }, tail: { type: 'tuft', len: 22, w: 2.4, y: 0.4 },
    head: { x: 5, y: 2, rx: 10, ry: 8.5, rot: 0.5, snout: { x: 12, y: 4, rx: 6.5, ry: 5, col: '#57575c', nose: { r: 1.4, col: '#1a1a1a' } }, eye: [5, -2, 2],
      back: all(horn([[-2, -6], [-12, -10, -16, -2], [-17, 4, -11, 6]], 4.2, '#2b2b2b')), front: flopEar(-4, -2, 7, 3, -1.6) } };
  DEF.bail = { by: -50, rx: 30, ry: 15, lw: 6.5, foot: 'hoof', neck: { base: [0.78, -0.35], ang: 0.95, len: 12, w0: 15 }, tail: { type: 'tuft', len: 24, w: 2.2, y: 0.4 },
    under: (c, C) => blob(c, 18, -64, 10, 8, C.col, C.OL, C.olc, -0.3),
    head: { x: 4, y: 1, rx: 9, ry: 8, rot: 0.6, snout: { x: 11, y: 4, rx: 6, ry: 4.6, col: '#f4c7cf', nose: { r: 1.3, col: '#8d6e63' } }, eye: [4.5, -2, 1.9],
      top: all(horn([[-1, -6], [-2, -14, 3, -17]], 3.4, '#d7c49a'), horn([[3, -6], [5, -13, 9, -15]], 3.2, '#e8d9b2')), front: flopEar(-5, -1, 7, 2.8, -1.7) },
    over: (c, C) => { c.strokeStyle = '#c62828'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(24, -58); c.quadraticCurveTo(30, -50, 27, -44); c.stroke(); } };
  DEF.ghoda = { by: -62, rx: 29, ry: 14, lw: 5.2, foot: 'hoof', l1: 0.52, l2: 0.6, neck: { base: [0.72, -0.5], ang: 0.5, len: 28, w0: 13 }, tail: { type: 'hair', len: 30, y: 0.5 },
    neckDecor: (c, C, nb, ne) => { const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([nb[0] - 5 + (ne[0] - nb[0]) * t - 2 - sin(i * 2.3) * 1.5, nb[1] + (ne[1] - nb[1]) * t - 3]); } fill(c, [[nb[0] - 6, nb[1] + 2], ...pts, [ne[0] + 2, ne[1] - 4], [ne[0] - 1, ne[1] + 2]], C.dk, C); },
    head: { x: 7, y: 3, rx: 13, ry: 6, skullRot: 0.95, rot: 0.15, snout: { x: 12, y: 12, rx: 6, ry: 4.8, rot: 0.9, col: shade('#a0612f', -0.08), nose: { r: 1.1, x: 0.4, y: -0.3 } }, eye: [3, -2, 1.9], jaw: 5,
      back: ear(-1, -5, 8, 2.2, -0.3), front: (c, C) => fill(c, [[-3, -6], [2, -9], [1, -3]], C.dk, C) } };
  DEF.gadha = { by: -42, rx: 23, ry: 13, lw: 5, foot: 'hoof', neck: { base: [0.72, -0.45], ang: 0.65, len: 16, w0: 11 }, tail: { type: 'tuft', len: 18, w: 2, y: 0.5 },
    neckDecor: (c, C, nb, ne) => tube(c, [[nb[0] - 4, nb[1] - 3], [ne[0] - 2, ne[1] - 4]], 3, C.dk, C),
    head: { x: 6, y: 3, rx: 11, ry: 6.5, skullRot: 0.8, rot: 0.1, snout: { x: 12, y: 10, rx: 6, ry: 5, rot: 0.7, col: '#e6e2dc', nose: { r: 1.1, x: 0.4, y: -0.3 } }, eye: [3, -1.5, 2],
      back: ear(-3, -4, 15, 2.8, -0.45, null, '#f2d3d6'), front: ear(1, -5, 14, 2.8, -0.15, null, '#f2d3d6') },
    body: (c, C) => blob(c, 2, 9, 18, 6, C.bel, 0) };
  DEF.hathi = { by: -86, rx: 50, ry: 33, lw: 16, l1: 0.5, l2: 0.52, foot: 'pad', hip: 0.38, lx: 0.58, walkF: 0.9, runF: 1.5, neck: { base: [0.85, -0.3], ang: 1.1, len: 6, w0: 30 }, tail: { type: 'tuft', len: 26, w: 2.6, y: 0.3 }, wagF: 1.5,
    head: { x: 8, y: -2, rx: 25, ry: 24, rot: 0.15,
      top: (c, C) => blob(c, 10, -12, 18, 14, C.col, 0),
      mid: (c, C, op) => { const t = C.lt, sw = sin(t * 1.3) * 0.12, raise = C.o.expr === 'happy' || C.o.vis && C.o.vis !== 'X' ? 0.4 : 0;
        // trunk
        c.save(); c.translate(22, 6); c.rotate(sw - raise); tube(c, [[0, 0], [10, 14, 6, 30], [4, 42 - raise * 20, 12 + raise * 12, 46 - raise * 30]], 9, C.col, C); c.strokeStyle = shade(C.col, -0.3); c.lineWidth = 0.6; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(5 - i * 0.2, 8 + i * 4.6); c.lineTo(11 - i * 0.2, 8 + i * 4.4); c.stroke(); } c.restore();
        // mouth + tusk
        if (op > 0.05) blob(c, 14, 18, 5, 2 + op * 4, '#8a2b2b', C.OL * 0.6, C.olc); tube(c, [[14, 14], [22, 24, 28, 22]], 3.4, '#fbf6e6', C);
        // ear (flaps)
        const fl = sin(t * 2.2) * 0.12; c.save(); c.translate(-4, -2); c.rotate(fl); fill(c, [[0, -16], [-22, -24, -26, 2], [-22, 22, -2, 18], [4, 6, 0, -16]], shade(C.col, -0.05), C); fill(c, [[-3, -11], [-18, -16, -20, 2], [-17, 15, -4, 12]], '#e8a7b0', C, 0); c.restore(); },
      eye: [12, -6, 2.6] }, body: (c, C) => { c.strokeStyle = shade(C.col, -0.25); c.lineWidth = 0.7; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-30 + i * 14, -64); c.quadraticCurveTo(-26 + i * 14, -84, -30 + i * 14, -100); c.stroke(); } } };
  DEF.oont = { by: -76, rx: 32, ry: 17, lw: 7, foot: 'pad', walkF: 1, neck: { base: [0.8, -0.1], ang: 0.35, len: 34, w0: 14, ctrl: [22, 4] }, tail: { type: 'tuft', len: 18, w: 1.8, y: 0.3 },
    under: (c, C) => { blob(c, -2, -94, 15, 13, C.col, C.OL, C.olc); },
    head: { x: 6, y: 0, rx: 13, ry: 7, rot: 0.25, snout: { x: 15, y: 2.5, rx: 6, ry: 5, col: shade('#d2a668', -0.06), nose: { r: 0.9 } }, eye: [5, -2.5, 1.9], back: ear(-3, -4, 5, 1.8, -0.5) } };
  DEF.sher = { by: -36, rx: 26, ry: 13, lw: 6.5, foot: 'paw', neck: { base: [0.8, -0.4], ang: 0.8, len: 8, w0: 13 }, tail: { type: 'long', len: 28, w: 2.6, tuft: '#7a3e12', y: 0.5 },
    head: { x: 5, y: 0, rx: 10.5, ry: 10, rot: 0.1, snout: { x: 10, y: 4, rx: 6, ry: 4.2, col: '#f3dca8', jawCol: '#f3dca8', nose: { r: 1.6, x: 0.55, y: 0.6, col: '#5d3a1a' } }, eye: [6, -3, 2.1], iris: '#a8740c',
      back: (c, C) => { for (let i = 0; i < 14; i++) { const an = i / 14 * 2 * PI; blob(c, 3 + cos(an) * 12, sin(an) * 12, 7, 6, i % 2 ? C.sec : shade(C.sec, -0.12), C.OL, C.olc, an); } blob(c, 3, 0, 14, 14, C.sec, 0); }, front: roundEar(-2, -9, 3, null, '#c98a4a') } };
  DEF.baagh = { by: -34, rx: 28, ry: 12, lw: 6, foot: 'paw', neck: { base: [0.8, -0.4], ang: 0.85, len: 7, w0: 12 }, tail: { type: 'long', len: 30, w: 3, stripes: true, y: 0.5 },
    body: (c, C) => { blob(c, 0, 9, 24, 5, '#fff3df', 0); stripes(c, C, -28, 26, -46, -26, 9); },
    head: { x: 5, y: 0, rx: 10.5, ry: 9.5, rot: 0.1, snout: { x: 10, y: 4, rx: 6, ry: 4.2, col: '#fff3df', jawCol: '#fff3df', nose: { r: 1.6, x: 0.55, y: 0.6, col: '#c25a6a' } }, eye: [6, -3, 2.1], iris: '#b8860b',
      top: (c, C) => { stripes(c, C, -6, 8, -9, -4, 3); stripes(c, C, -8, -3, -2, 6, 1); }, back: roundEar(-3, -8, 3.4, null, '#fff3df') } };
  DEF.lomdi = { by: -18, rx: 16, ry: 7.5, lw: 3.4, foot: 'paw', legCol: '#3a2418', neck: { base: [0.78, -0.4], ang: 0.75, len: 6, w0: 7 }, tail: { type: 'bushy', len: 22, y: 0.3 },
    body: (c, C) => blob(c, 9, 4, 8, 4, C.bel, 0),
    head: { x: 3, y: 0, rx: 6.5, ry: 5.5, rot: 0.1, snout: { x: 8, y: 2.2, rx: 5.5, ry: 2.6, col: C0('#f5ecdc'), jawCol: '#f5ecdc', nose: { r: 1.1, x: 0.85, y: 0.3 } }, eye: [4, -1.5, 1.6], iris: '#b8860b',
      back: ear(-3, -3, 8, 2.4, -0.25, null, '#3a2418'), front: ear(1, -4, 8, 2.4, 0.1, null, '#f5ecdc') } };
  DEF.khargosh = { by: -11, rx: 10, ry: 8, lw: 3.2, foot: 'paw', hop: true, hip: 0.3, neck: { base: [0.75, -0.6], ang: 0.5, len: 3, w0: 7 }, tail: { type: 'stub', len: 12, col: '#ffffff', y: 0.2 }, noSit: true,
    head: { x: 2, y: -1, rx: 6, ry: 5.5, rot: 0.15, snout: { x: 5.5, y: 2, rx: 2.8, ry: 2.2, col: '#ffffff', nose: { r: 0.9, col: '#e57399', x: 0.7 } }, eye: [3, -1.5, 1.7],
      back: ear(-3, -4, 13, 2.2, -0.45, null, '#f4b6c2'), front: ear(0, -4, 13, 2.2, -0.15, null, '#f4b6c2') } };
  DEF.hiran = { by: -48, rx: 23, ry: 11, lw: 3.8, foot: 'hoof', l1: 0.52, l2: 0.6, neck: { base: [0.75, -0.5], ang: 0.3, len: 20, w0: 8 }, tail: { type: 'short', len: 10, col: '#ffffff', y: 0.5 },
    body: (c, C) => { blob(c, 0, 7, 20, 4, C.bel, 0); for (let i = 0; i < 14; i++) blob(c, -18 + hash(i) * 34, -56 + hash(i * 3) * 9, 1.3, 1.1, '#fff6e6', 0); },
    head: { x: 3, y: 0, rx: 7, ry: 5, rot: 0.6, snout: { x: 8, y: 2, rx: 4.5, ry: 3, col: shade('#c27a3a', 0.1), nose: { r: 1 } }, eye: [3, -1.5, 1.9],
      back: ear(-3, -3, 8, 2.2, -1.0, null, '#f2d3d6'), top: (c, C) => { const ant = (s) => { tube(c, [[0 + s, -4], [-2 + s, -12, -6 + s, -16]], 1.8, '#d8c3a0', C); tube(c, [[-1.5 + s, -9], [2 + s, -13]], 1.4, '#d8c3a0', C); tube(c, [[-4 + s, -14], [-2 + s, -19]], 1.4, '#d8c3a0', C); }; ant(-1); ant(2); } } };
  DEF.bhalu = { by: -32, rx: 28, ry: 18, lw: 9, foot: 'paw', walkF: 1.1, neck: { base: [0.82, -0.3], ang: 1.0, len: 5, w0: 16 }, tail: { type: 'stub', len: 12, y: 0.3 },
    head: { x: 5, y: 0, rx: 11, ry: 10, rot: 0.15, snout: { x: 10, y: 4, rx: 6, ry: 4.6, col: '#c9a27e', jawCol: '#c9a27e', nose: { r: 1.6, x: 0.6 } }, eye: [5, -3, 1.8], back: roundEar(-4, -8, 3.4, null, '#c9a27e') } };
  DEF.suar = { by: -22, rx: 21, ry: 13, lw: 5, foot: 'hoof', l1: 0.6, l2: 0.6, neck: { base: [0.85, -0.2], ang: 1.2, len: 4, w0: 14 }, tail: { type: 'curly', y: 0.4 }, wagF: 3,
    head: { x: 4, y: 0, rx: 9, ry: 8.5, rot: 0.05, snout: { x: 10, y: 2, rx: 3, ry: 4.5, col: shade('#f4a6b8', -0.08), nose: { r: 0.9, x: 0.2, y: 0.2, col: '#a6475c' } }, eye: [4, -3, 1.7],
      mid: (c, C) => blob(c, 11, 3.2, 0.8, 1, '#a6475c', 0), back: ear(-3, -6, 7, 3, -0.5), front: (c, C) => { c.save(); c.translate(1, -6); c.rotate(0.6); fill(c, [[-3, 0], [0, -7], [3, 0]], C.col, C); c.restore(); } } };
  DEF.bhed = { by: -28, rx: 20, ry: 13, lw: 3.4, foot: 'hoof', legCol: '#3b3b3b', neck: { base: [0.82, -0.35], ang: 0.9, len: 5, w0: 10 }, tail: { type: 'stub', len: 14, y: 0.2 },
    over: (c, C) => { for (let i = 0; i < 16; i++) { const an = i / 16 * 2 * PI; blob(c, cos(an) * 18, -28 + sin(an) * 11.5, 5, 5, C.col, C.OL, C.olc); } blob(c, 0, -28, 18, 11.5, C.col, 0); for (let i = 0; i < 9; i++) blob(c, -12 + (i % 3) * 11 + (i > 2 ? 4 : 0), -36 + Math.floor(i / 3) * 7, 3.5, 3, shade(C.col, -0.06), C.OL * 0.4, C.olc); },
    head: { x: 3, y: 1, rx: 6, ry: 6.5, rot: 0.5, col: '#3b3b3b', snout: { x: 5, y: 4, rx: 4, ry: 3, col: '#4a4a4a', nose: { r: 0.8, col: '#111' } }, eye: [3, -1, 1.7],
      top: (c, C) => { [[-2, -6], [2, -7], [-4, -3]].forEach(([x, y]) => blob(c, x, y, 3, 2.6, '#f4efe4', C.OL * 0.6, C.olc)); }, front: flopEar(-2, -2, 5, 2, -1.7, '#3b3b3b') } };
  DEF.chuha = { by: -6, rx: 9, ry: 5, lw: 1.6, foot: 'paw', legCol: '#f2b8c6', l1: 0.6, l2: 0.6, walkF: 2.4, runF: 3.6, neck: { base: [0.8, -0.2], ang: 1.1, len: 2, w0: 5 }, tail: { type: 'long', len: 16, w: 1.2, col: '#f2b8c6', y: 0.1 }, wagA: 0.5,
    head: { x: 2.5, y: 0, rx: 5, ry: 4, rot: 0.15, snout: { x: 5, y: 1, rx: 3.5, ry: 2, nose: { r: 0.8, col: '#e57399', x: 0.85 } }, eye: [3, -1, 1.2],
      back: roundEar(-1.5, -4, 3.4, null, '#f2b8c6'), mid: (c, C) => { c.strokeStyle = C.olc; c.lineWidth = 0.3; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(8, 1 + i * 0.6); c.lineTo(12, 0.4 + i * 1.5); c.stroke(); } } } };
  function C0(x) { return x; }

  // ---------- birds ----------
  // B: {s, rx, ry, by, tilt, hx, hy, hr, beak:{t:'cone'|'hook'|'flat', col, l}, leg:{l, col, web}, tail, wing, comb, wattle, crest, neck}
  function bird(c, sp, o, action, lt, B) {
    const C = ctxOf(sp, o, lt), act = ACT(action), op = mouthOp(o), col = C.col, wingCol = B.wing || C.dk;
    const moving = act === 'walk' || act === 'run', f = act === 'run' ? 3.4 : 2, ph = lt * f * 2 * PI;
    const fly = act === 'jump', sit = act === 'sit', L = B.leg.l;
    const lift = fly ? (Math.max(0, sin((lt % 1.6) / 1.6 * PI)) * L * 2.4 + L * 0.8) : sit ? -L * 0.9 : 0, bob = moving ? -Math.abs(sin(ph)) * 1.2 : act === 'idle' ? sin(lt * 2.5) * 0.3 : 0;
    const shiv = act === 'shiver' ? sin(lt * 60) * 0.5 : 0, peck = B.pecks && act === 'idle' && sin(lt * 0.8) > 0.75 ? 1 : 0;
    const headBob = moving && B.pecks ? sin(ph * 2) * 1.6 : 0;
    c.save(); c.translate(shiv, -lift + bob);
    const by = B.by, tilt = B.tilt + (moving ? 0.05 : 0) + (peck ? 0.35 : 0);
    // legs
    if (!sit && !fly) [[-2, 0], [2, PI]].forEach(([dx, p], i) => { const hip = [dx * 0.6, by + B.ry * 0.6], q = ph + p, fx = moving ? hip[0] + sin(q) * L * 0.55 : hip[0] + dx * 0.4, fy = lift - bob + (moving ? -Math.max(0, cos(q)) * L * 0.3 : 0);
      const F = [fx, fy], Kn = ik(hip, F, L * 0.55, L * 0.55, -1); tube(c, [hip, Kn, F], B.leg.w || 1.4, i ? B.leg.col : shade(B.leg.col, -0.15), C);
      if (B.leg.web) fill(c, [[F[0] - 1, F[1]], [F[0] + 5, F[1] - 1.2], [F[0] + 5, F[1] + 0.6]], B.leg.col, C, 0.7); else { c.strokeStyle = B.leg.col; c.lineWidth = 1; c.beginPath(); c.moveTo(F[0] - 1.5, F[1]); c.lineTo(F[0] + 3.5, F[1]); c.stroke(); } });
    if (fly) [[-2], [2]].forEach(([dx]) => tube(c, [[dx * 0.6, by + B.ry * 0.6], [dx * 0.6 - 3, by + B.ry * 0.6 + L * 0.5]], B.leg.w || 1.4, B.leg.col, C));
    c.save(); c.translate(0, by); c.rotate(tilt);
    if (B.tailFn) B.tailFn(c, C, act, lt);
    if (B.neck) tube(c, [[B.rx * 0.5, -B.ry * 0.3], [B.hx, B.hy - by]], B.neck, B.neckCol || col, C);
    blob(c, 0, 0, B.rx, B.ry, col, C.OL, C.olc); if (B.belly) { c.save(); c.beginPath(); c.ellipse(0, 0, B.rx, B.ry, 0, 0, 2 * PI); c.clip(); blob(c, B.rx * 0.25, B.ry * 0.55, B.rx * 0.8, B.ry * 0.6, B.belly, 0); c.restore(); }
    // wing (flaps when flying, small flutter when talking)
    const fa = fly ? -0.9 * Math.abs(sin(lt * 14)) - 0.3 : act === 'talk' ? -0.15 * Math.abs(sin(lt * 8)) : 0;
    c.save(); c.translate(B.rx * 0.15, -B.ry * 0.35); c.rotate(fa); fill(c, [[B.rx * 0.35, 0], [B.rx * 0.1, B.ry * 0.9, -B.rx * 0.9, B.ry * 0.5], [-B.rx * 0.4, -B.ry * 0.1, B.rx * 0.35, 0]], wingCol, C); if (B.wingBand) fill(c, [[-B.rx * 0.2, B.ry * 0.35], [-B.rx * 0.8, B.ry * 0.5], [-B.rx * 0.5, B.ry * 0.2]], B.wingBand, C, 0); c.restore();
    c.restore();
    // head
    c.save(); c.translate(B.hx + headBob, B.hy + (peck ? B.hr * 1.4 : 0)); c.rotate(peck ? 0.6 : (act === 'talk' ? sin(lt * 5) * 0.08 : 0));
    if (B.crest) B.crest(c, C); if (B.comb) { for (let i = 0; i < 3; i++) blob(c, -B.hr * 0.3 + i * B.hr * 0.38, -B.hr * 0.95 - (i === 1 ? B.comb * 0.4 : 0), B.comb * 0.45, B.comb * 0.6, '#e53935', C.OL * 0.8, C.olc); }
    blob(c, 0, 0, B.hr, B.hr * 0.95, B.headCol || col, C.OL, C.olc);
    const bk = B.beak, bl = bk.l, bx0 = B.hr * 0.75, bc = bk.col;
    if (bk.t === 'flat') { fill(c, [[bx0 - 1, -1.5], [bx0 + bl, -1.8 - op * 1.2, bx0 + bl, 0 - op], [bx0, 0]], bc, C); fill(c, [[bx0 - 1, 0.5], [bx0 + bl * 0.9, 0.5 + op * 2.5], [bx0, 1.5]], shade(bc, -0.12), C); }
    else if (bk.t === 'hook') { fill(c, [[bx0 - 1, -2.4], [bx0 + bl, -2.8, bx0 + bl * 0.75, 1.8], [bx0 + bl * 0.4, 0.2], [bx0, 0.4]], bc, C); fill(c, [[bx0, 0.8], [bx0 + bl * 0.5, 1.2 + op * 2.6], [bx0, 2 + op]], shade(bc, -0.25), C); }
    else { fill(c, [[bx0 - 0.5, -1.4], [bx0 + bl, -0.2 - op * 1.5], [bx0, 0.2]], bc, C); fill(c, [[bx0 - 0.5, 0.4], [bx0 + bl * 0.85, 0.6 + op * 2], [bx0, 1.5]], shade(bc, -0.15), C); }
    if (B.wattle) blob(c, bx0 - 0.5, 2.6 + op, B.wattle * 0.5, B.wattle * 0.8, '#e53935', C.OL * 0.7, C.olc);
    if (B.eyeRing) blob(c, B.hr * 0.2, -B.hr * 0.2, B.hr * 0.42, B.hr * 0.42, B.eyeRing, 0);
    eye(c, B.hr * 0.2, -B.hr * 0.2, B.hr * 0.3, C, B.iris || '#2b1a10');
    c.restore(); c.restore();
  }
  const BIRDS = {
    kabootar:{by:-12,rx:10,ry:7,tilt:-.35,hx:7,hy:-21,hr:4.5,beak:{t:'cone',col:'#474054',l:3},leg:{l:6,col:'#c94d60'},headCol:'#527082',wingBand:'#2e384a',eyeRing:'#f1a346',pecks:true,tailFn:(c,C)=>fill(c,[[-6,-1],[-19,2],[-17,5],[-7,4]],'#535d76',C)},
    maina:{by:-11,rx:9,ry:6,tilt:-.3,hx:7,hy:-18,hr:4,beak:{t:'cone',col:'#ffb51c',l:4},leg:{l:6,col:'#efaf33'},headCol:'#242431',eyeRing:'#ffc13a',wingBand:'#fff',pecks:true,tailFn:(c,C)=>fill(c,[[-6,0],[-17,2],[-18,5],[-6,3]],'#302630',C)},
    hans:{by:-16,rx:19,ry:10,tilt:-.12,hx:15,hy:-38,hr:5,neck:5,beak:{t:'flat',col:'#fc762c',l:7},leg:{l:7,col:'#d97725',web:true},wingBand:'#c6d1dd',tailFn:(c,C)=>fill(c,[[-12,-1],[-25,-10],[-19,3]],'#fffefa',C)},
    baaz:{by:-21,rx:12,ry:15,tilt:-.48,hx:9,hy:-36,hr:6,beak:{t:'hook',col:'#ffb300',l:6},leg:{l:9,col:'#db912b'},headCol:'#fffde8',eyeRing:'#fec84c',wingBand:'#281820',tailFn:(c,C)=>fill(c,[[-7,0],[-21,10],[-14,12],[-2,5]],'#f4e2d1',C)},
    saras:{by:-36,rx:15,ry:8,tilt:-.15,hx:13,hy:-65,hr:4.6,neck:4,beak:{t:'cone',col:'#d89645',l:14},leg:{l:29,col:'#cb6561',w:1.4},headCol:'#b72938',wingBand:'#292d3d',tailFn:(c,C)=>fill(c,[[-9,-1],[-22,6],[-11,4]],'#3a4154',C)},
    bulbul:{by:-9,rx:7,ry:5,tilt:-.49,hx:5,hy:-15,hr:3.7,beak:{t:'cone',col:'#211825',l:3},leg:{l:5,col:'#433038'},headCol:'#221e27',wingBand:'#bfa486',tailFn:(c,C)=>{fill(c,[[-4,0],[-15,3],[-13,6],[-4,3]],'#332833',C);blob(c,-5,3,2,1.5,'#ed3545',.3,C.olc)}},

    murgi: { by: -17, rx: 11, ry: 8.5, tilt: -0.25, hx: 9, hy: -27, hr: 5, pecks: true, neck: 5, beak: { t: 'cone', col: '#f2b632', l: 4 }, leg: { l: 8, col: '#f2b632' }, comb: 2.2, wattle: 2.2,
      tailFn: (c, C) => { c.save(); c.rotate(0.25); [[-10, -5, 0.9], [-11, -2, 0.5], [-8, -7, 1.2]].forEach(([x, y, r]) => blob(c, x, y, 4.5, 2.3, shade(C.col, -0.06), C.OL, C.olc, r)); c.restore(); } },
    murga: { by: -20, rx: 12, ry: 9, tilt: -0.3, hx: 10, hy: -33, hr: 5.4, pecks: true, neck: 6, neckCol: '#f29a2e', beak: { t: 'cone', col: '#f2b632', l: 4.4 }, leg: { l: 10, col: '#f2b632' }, comb: 3.4, wattle: 3,
      tailFn: (c, C, act, lt) => { const s = sin(lt * 2) * 0.05; [['#1d4d3a', -0.2], ['#26323a', 0.15], ['#2f6e50', 0.45]].forEach(([col, a], i) => { c.save(); c.translate(-9, -3); c.rotate(a + s); tube(c, [[0, 0], [-10, -18, -20 + i * 2, -6 + i * 3]], 3.4 - i * 0.5, col, C); c.restore(); }); } },
    tota: { by: -16, rx: 7, ry: 10, tilt: -1.0, hx: 4, hy: -29, hr: 5, beak: { t: 'hook', col: '#d32f2f', l: 4.6 }, leg: { l: 6, col: '#8a8a8a' }, wingBand: '#1f6e2a', eyeRing: '#fff7e0',
      tailFn: (c, C) => { c.save(); c.rotate(0.55); fill(c, [[-6, 2], [-20, 3], [-19, 6], [-5, 6]], '#2f8a2f', C); fill(c, [[-6, 4], [-16, 6], [-6, 7]], '#3db0e0', C, 0.6); c.restore(); }, crest: (c, C) => { c.strokeStyle = '#111'; c.lineWidth = 0.8; c.beginPath(); c.arc(0, 0, 6.2, 0.6, 1.8); c.stroke(); } },
    kauwa: { by: -12, rx: 10, ry: 6, tilt: -0.2, hx: 9, hy: -19, hr: 4.6, beak: { t: 'cone', col: '#1a1a1a', l: 6 }, leg: { l: 6, col: '#2a2a2a' }, headCol: '#555a5e', pecks: true, iris: '#111',
      tailFn: (c, C) => fill(c, [[-8, -1], [-18, 2], [-17, 5], [-8, 3]], shade(C.col, -0.1), C) },
    chidiya: { by: -8, rx: 6.5, ry: 4.8, tilt: -0.25, hx: 6, hy: -13, hr: 3.6, beak: { t: 'cone', col: '#3a2a20', l: 2.6 }, leg: { l: 4, col: '#8a6a50', w: 1 }, belly: '#efe3cf', pecks: true, wingBand: '#5d3a1e',
      tailFn: (c, C) => fill(c, [[-5, -1], [-12, -3], [-11, 0], [-5, 2]], shade(C.col, -0.15), C) },
    batakh: { by: -13, rx: 13, ry: 7.5, tilt: -0.1, hx: 11, hy: -24, hr: 5, neck: 4.4, beak: { t: 'flat', col: '#f39c12', l: 6 }, leg: { l: 5, col: '#f39c12', web: true },
      tailFn: (c, C) => fill(c, [[-11, -2], [-17, -9], [-12, 1]], C.col, C) },
    mor: { by: -24, rx: 11, ry: 8, tilt: -0.45, hx: 9, hy: -42, hr: 4.6, neck: 5, neckCol: '#1e5bb8', beak: { t: 'cone', col: '#d8c3a0', l: 3.6 }, leg: { l: 13, col: '#9e8a6a' }, eyeRing: '#ffffff', wing: '#b88a4a',
      crest: (c, C) => { for (let i = -1; i <= 1; i++) { tube(c, [[0, -4], [i * 2.2, -10]], 0.7, '#1e5bb8', { OL: 0.3, olc: C.olc }); blob(c, i * 2.2, -10.5, 1.3, 1.3, '#1e5bb8', C.OL * 0.5, C.olc); } },
      tailFn: (c, C, act, lt) => { const open = act === 'jump' || act === 'talk' || act === 'wave'; c.rotate(0.45);
        if (open) { c.save(); c.translate(-4, -4); const sh = sin(lt * 18) * 0.015; for (let i = 0; i < 17; i++) { const an = -PI * 0.92 + i / 16 * PI * 0.84 + sh; c.save(); c.rotate(an); tube(c, [[0, 0], [44, 0]], 1.2, '#2e6b3a', { OL: 0.3, olc: C.olc }); blob(c, 40, 0, 7, 4.4, '#3f9a4f', C.OL * 0.6, C.olc); blob(c, 41, 0, 3.6, 2.6, '#d4a017', 0); blob(c, 41.5, 0, 2, 1.6, '#1e5bb8', 0); c.restore(); } c.restore(); }
        else { fill(c, [[-8, 0], [-30, 2, -56, 14], [-54, 20], [-26, 12, -6, 5]], '#2e7d4a', C); for (let i = 0; i < 6; i++) { const t = i / 5, x = -14 - t * 36, y = 4 + t * 11; blob(c, x, y, 3.2, 2.2, '#d4a017', 0); blob(c, x, y, 1.6, 1.2, '#1e5bb8', 0); } } } },
  };

  // ---------- fish, snake, frog, tortoise, monkey ----------
  function fish(c, sp, o, action, lt) { const C = ctxOf(sp, o, lt), act = ACT(action), op = mouthOp(o), sw = act === 'run' ? 3 : act === 'walk' ? 2 : 1, w = sin(lt * 6 * sw) * 0.25, y0 = -20 + sin(lt * 1.5) * 2 - (act === 'jump' ? Math.max(0, sin((lt % 1.4) / 1.4 * PI)) * 30 : 0);
    c.save(); c.translate(0, y0); c.rotate(act === 'jump' ? -cos((lt % 1.4) / 1.4 * PI) * 0.6 : 0);
    c.save(); c.translate(-14, 0); c.rotate(w); fill(c, [[2, 0], [-10, -9], [-7, 0], [-10, 9]], C.dk, C); c.restore();
    fill(c, [[-2, -8], [6, -14, 10, -7]], C.dk, C); fill(c, [[-2, 8], [4, 12, 8, 7]], C.dk, C);
    blob(c, 0, 0, 16, 8.5, C.col, C.OL, C.olc); c.save(); c.beginPath(); c.ellipse(0, 0, 16, 8.5, 0, 0, 2 * PI); c.clip(); blob(c, 2, 5, 14, 4, C.bel, 0); c.strokeStyle = sp.skin === C.col ? shade(C.col, -0.25) : C.dk; c.lineWidth = 0.6; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-6 + i * 4, 0, 5, -1, 1); c.stroke(); } c.restore();
    c.strokeStyle = C.olc; c.lineWidth = C.OL * 0.8; c.beginPath(); c.arc(7, 0, 6, -1.1, 1.1); c.stroke();
    blob(c, 14.5, 2, 1.4 + op * 1.5, 0.8 + op * 2.6, '#7a1f2a', C.OL * 0.5, C.olc); eye(c, 10, -2.5, 2.2, C);
    if (act === 'talk' || act === 'idle') { const p = (lt * 0.7) % 1; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.6; c.beginPath(); c.arc(17 + p * 3, -4 - p * 18, 1.2 + p, 0, 2 * PI); c.stroke(); }
    c.restore(); }
  function snake(c, sp, o, action, lt) { const C = ctxOf(sp, o, lt), act = ACT(action), op = mouthOp(o), sp2 = act === 'run' ? 5 : act === 'walk' ? 3 : 0.8, n = 22, len = 52;
    const raise = act === 'jump' ? 14 + Math.max(0, sin((lt % 1.2) / 1.2 * PI)) * 10 : act === 'talk' ? 12 : act === 'sit' ? 2 : 9;
    const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, x = -len * 0.55 + t * len, amp = 3.2 * (0.3 + 0.7 * (1 - t)); let y = -2.5 + sin(t * 9 - lt * sp2) * amp; if (t > 0.78) y -= (t - 0.78) / 0.22 * raise; pts.push([x - (t > 0.78 ? (t - 0.78) * 12 : 0), y]); }
    const w = i => 1.2 + 3.2 * sin(Math.min(1, i / n * 1.15) * PI * 0.85);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]); c.lineCap = 'round'; c.strokeStyle = pass ? (i % 3 === 0 ? C.dk : C.col) : C.olc; c.lineWidth = w(i) * 2 + (pass ? 0 : C.OL * 2); c.stroke(); }
    const h = pts[n], hp = pts[n - 1], an = Math.atan2(h[1] - hp[1], h[0] - hp[0]) * 0.4;
    c.save(); c.translate(h[0], h[1]); c.rotate(an);
    if ((lt * 1.3) % 1 < 0.25 || act === 'talk') { c.strokeStyle = '#d32f2f'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(6, 1); c.lineTo(10, 1); c.lineTo(12, 0); c.moveTo(10, 1); c.lineTo(12, 2.2); c.stroke(); }
    blob(c, 2, 1 + op * 2, 5.4, 2.2, C.bel, C.OL * 0.8, C.olc); blob(c, 1, -0.5, 6.4, 4.2, C.col, C.OL, C.olc); blob(c, 2.5, 0.8, 4, 1.6, C.bel, 0); eye(c, 2.5, -1.6, 1.5, C, '#c9a227'); blob(c, 6.2, -0.8, 0.5, 0.4, '#1b1b1b', 0);
    c.restore(); }
  function frog(c, sp, o, action, lt) { const C = ctxOf(sp, o, lt), act = ACT(action), op = mouthOp(o), moving = act === 'walk' || act === 'run';
    const hopP = moving ? (lt * (act === 'run' ? 1.6 : 1)) % 1 : act === 'jump' ? (lt % 1.1) / 1.1 : 0, air = Math.max(0, sin(hopP * PI)) * (act === 'idle' || act === 'talk' || act === 'sit' ? 0 : 16), ext = air > 1 ? 1 : 0;
    c.save(); c.translate(0, -air);
    // back leg
    if (ext) tube(c, [[-6, -6], [-14, -2], [-20, 2]], 3, shade(C.col, -0.1), C); else { blob(c, -5, -4, 7, 4.5, shade(C.col, -0.05), C.OL, C.olc, -0.3); fill(c, [[-8, -0.5], [2, -1], [3, 0.6], [-8, 0.6]], shade(C.col, -0.15), C, 0.8); }
    blob(c, 0, -7, 10, 6.5, C.col, C.OL, C.olc, -0.2); blob(c, 3, -4, 6, 3, C.bel, 0);
    if (act === 'talk') { const p = 1 + Math.abs(sin(lt * 9)) * 0.6; blob(c, 7, -3, 3.2 * p, 2.6 * p, '#f7f0c8', C.OL * 0.6, C.olc); }
    tube(c, [[5, -4], [7, -1], [8, 0]], 2, C.col, C); // front leg
    blob(c, 6, -10, 6.5, 4.6, C.col, C.OL, C.olc); c.strokeStyle = C.olc; c.lineWidth = C.OL; c.beginPath(); c.moveTo(4, -8.6 + op * 0.5); c.quadraticCurveTo(9, -7 + op * 2.5, 12, -9); c.stroke();
    if (op > 0.2) blob(c, 8.5, -8, 2.5, op * 2, '#9b2c3a', 0);
    [3, 8].forEach((x, i) => { blob(c, x, -14.5, 2.8, 2.8, C.col, C.OL, C.olc); eye(c, x + 0.3, -14.8, 1.7, C, '#3a2a10'); });
    for (let i = 0; i < 5; i++) blob(c, -6 + hash(i) * 10, -10 + hash(i * 3) * 4, 1, 0.8, C.dk, 0);
    c.restore(); }
  function kachhua(c, sp, o, action, lt) { const C = ctxOf(sp, o, lt), act = ACT(action), op = mouthOp(o), moving = act === 'walk' || act === 'run', ph = lt * (act === 'run' ? 1.6 : 0.8) * 2 * PI, hide = act === 'sit' || act === 'shiver';
    const bob = moving ? -Math.abs(sin(ph)) * 0.6 : 0, hx = hide ? 9 : 14 + (act === 'talk' ? sin(lt * 4) * 1 : 0), hy = act === 'jump' ? -13 - Math.abs(sin(lt * 3)) * 2 : -8;
    c.save(); c.translate(0, bob);
    if (!hide) [[-8, 0], [7, PI]].forEach(([x, p]) => { const dx = moving ? sin(ph + p) * 2 : 0; blob(c, x + dx - 1, -2.5, 3, 3, shade(C.sec, -0.12), C.OL, C.olc); });
    if (!hide) { tube(c, [[10, -6], [hx, hy]], 4.2, C.sec, C); c.save(); c.translate(hx, hy); blob(c, 1.5, 0, 4, 3.2, C.sec, C.OL, C.olc); c.strokeStyle = C.olc; c.lineWidth = C.OL * 0.8; c.beginPath(); c.moveTo(3, 1 + op * 0.4); c.quadraticCurveTo(4.5, 1.8 + op * 1.6, 5.4, 0.8); c.stroke(); eye(c, 2.2, -1, 1.2, C); c.restore(); }
    tube(c, [[-14, -4], [-17, -3]], 2, C.sec, C);
    blob(c, 0, -4, 16, 2.6, shade(C.sec, -0.05), C.OL, C.olc);
    c.beginPath(); c.moveTo(-15, -4); c.bezierCurveTo(-14, -18, 14, -18, 15, -4); c.closePath(); c.fillStyle = C.col; c.fill(); c.lineWidth = C.OL; c.strokeStyle = C.olc; c.stroke();
    c.save(); c.clip(); c.strokeStyle = C.dk; c.lineWidth = 0.8; [[-7, -10], [0, -12], [7, -10], [-3.5, -6], [3.5, -6], [-11, -6], [11, -6]].forEach(([x, y]) => { c.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * 2 * PI; c.lineTo(x + cos(an) * 3.6, y + sin(an) * 2.8); } c.closePath(); c.stroke(); }); c.restore();
    if (!hide) [[-6, PI], [9, 0]].forEach(([x, p]) => { const dx = moving ? sin(ph + p) * 2 : 0; blob(c, x + dx, -1.8, 3.2, 2.6, C.sec, C.OL, C.olc); });
    c.restore(); }
  function bandar(c, sp, o, action, lt) { const C = ctxOf(sp, o, lt), act = ACT(action), op = mouthOp(o), moving = act === 'walk' || act === 'run', ph = lt * (act === 'run' ? 2.4 : 1.5) * 2 * PI;
    const sit = act === 'sit', jump = act === 'jump' ? Math.max(0, sin((lt % 1) * PI)) * 22 : 0, bob = moving ? -Math.abs(sin(ph)) * 2 : act === 'idle' ? sin(lt * 2) * 0.4 : 0, face = C.sec;
    const hipY = sit ? -9 : -22, lean = moving ? 0.25 : 0;
    c.save(); c.translate(act === 'shiver' ? sin(lt * 60) * 0.5 : 0, bob - jump);
    // tail
    tube(c, [[-6, hipY + 2], [-26, hipY + 4, -24, hipY - 20 + sin(lt * 2) * 3], [-22, hipY - 30, -16, hipY - 26]], 2.4, C.col, C);
    // legs
    const legsP = [[-3, 0], [3, PI]]; legsP.forEach(([x, p], i) => { const H = [x, hipY]; let F;
      if (sit) F = [x + 9, -1]; else if (jump > 0) F = [x + 4, hipY + 12]; else F = [x + (moving ? sin(ph + p) * 8 : x * 0.6), moving ? -Math.max(0, cos(ph + p)) * 4 : 0];
      const Kn = ik(H, F, 12, 12, 1); tube(c, [H, Kn, F], 4, i ? C.col : shade(C.col, -0.15), C); blob(c, F[0] + 1.5, F[1] - 1, 3, 1.6, face, C.OL * 0.7, C.olc); });
    c.save(); c.translate(0, hipY); c.rotate(lean);
    const sh = [3, -20];
    // far arm
    const armA = act === 'talk' ? -1.2 - sin(lt * 5) * 0.4 : jump > 0 ? -2.6 : moving ? sin(ph) * 0.7 : 0.15;
    const arm = (s, a, colA) => { const E = [sh[0] + sin(a) * 11 * (s ? 1 : -0.2) + (s ? 0 : -3), sh[1] + cos(a) * 11]; const W = [E[0] + sin(a * 0.6) * 10, E[1] + cos(a * 0.6) * 10]; tube(c, [sh, E, W], 3.4, colA, C); blob(c, W[0], W[1], 2.4, 2.2, face, C.OL * 0.7, C.olc); };
    arm(0, moving ? -armA : 0.2, shade(C.col, -0.15));
    blob(c, 0, -10, 9, 13, C.col, C.OL, C.olc, 0.1); blob(c, 2, -8, 5.5, 9, face, 0, 0, 0.1);
    arm(1, armA, C.col);
    // head
    c.save(); c.translate(4, -28); c.rotate(-lean + (act === 'talk' ? sin(lt * 5) * 0.07 : 0));
    blob(c, -7.5, -1, 3.4, 3.4, C.col, C.OL, C.olc); blob(c, -7.2, -0.8, 1.8, 1.8, face, 0);
    blob(c, 0, -2, 8.5, 8, C.col, C.OL, C.olc);
    c.beginPath(); c.moveTo(-1, -2); c.bezierCurveTo(-1, -9, 4, -9, 4.6, -5); c.bezierCurveTo(5.4, -9, 10, -8, 9.5, -2); c.bezierCurveTo(11, 4, 6, 6, 3, 6); c.bezierCurveTo(-1, 6, -3, 3, -1, -2); c.closePath(); c.fillStyle = face; c.fill(); c.lineWidth = C.OL * 0.8; c.strokeStyle = C.olc; c.stroke();
    eye(c, 2.4, -3.4, 1.6, C); eye(c, 7, -3.4, 1.6, C);
    blob(c, 6.5, 0.4, 0.6, 0.45, '#5d3a1a', 0); blob(c, 7.8, 0.4, 0.6, 0.45, '#5d3a1a', 0);
    if (op > 0.08) blob(c, 6.5, 3, 2.6, 0.6 + op * 2.4, '#7a1f2a', C.OL * 0.5, C.olc); else { c.strokeStyle = C.olc; c.lineWidth = C.OL * 0.8; c.beginPath(); c.moveTo(4.4, 2.8); c.quadraticCurveTo(6.6, C.o.expr === 'sad' ? 2 : 4.4, 9, 2.8); c.stroke(); }
    c.restore(); c.restore(); c.restore(); }

  // ---------- register ----------
  // Hindi words match at the start of a word (बकरी, बकरियाँ, बकरे …); English words match whole words (+s/es)
  const W = (...a) => { const dev = a.filter(w => !/^[a-z ]+$/i.test(w)), eng = a.filter(w => /^[a-z ]+$/i.test(w));
    return new RegExp([dev.length ? '(?:^|[^\\u0900-\\u097F])(?:' + dev.join('|') + ')' : '', eng.length ? '\\b(?:' + eng.join('|') + ')(?:s|es)?\\b' : ''].filter(Boolean).join('|'), 'i'); };
  const LIST = [
    ['kabootar','कबूतर','#8e9dae','#524455','#f0eee5','#e7e6da',[0.45,0.31],10,W('कबूतर(?![ा-ौअ-ह])','pigeon'),{pitch:'+25Hz'}],
    ['maina','मैना','#916448','#524455','#f0eee5','#e7e6da',[0.37,0.25],10,W('मैना(?![ा-ौअ-ह])','myna'),{pitch:'+25Hz'}],
    ['hans','हंस','#faf8ed','#524455','#f0eee5','#e7e6da',[0.62,0.47],10,W('हंस(?![ा-ौअ-ह])','swan'),{pitch:'+25Hz'}],
    ['baaz','बाज','#79503d','#524455','#f0eee5','#e7e6da',[0.53,0.47],10,W('बाज(?![ा-ौअ-ह])','eagle'),{pitch:'+25Hz'}],
    ['saras','सारस','#eaeef0','#524455','#f0eee5','#e7e6da',[0.62,0.74],10,W('सारस(?![ा-ौअ-ह])','crane'),{pitch:'+25Hz'}],
    ['bulbul','बुलबुल','#83634d','#524455','#f0eee5','#e7e6da',[0.31,0.22],10,W('बुलबुल(?![ा-ौअ-ह])','bulbul'),{pitch:'+25Hz'}],

    // key, label, skin, accent, top(sec), bottom(belly), box [w,h], shadow, words, voice, kind of drawer
    ['bakri', '🐐 बकरी', '#e9e0cf', '#6d4c41', '#c9a27e', '#ffffff', [0.55, 0.56], 18, W('बकर', 'बकरा', 'goat', 'kid goat'), { pitch: '+20Hz' }],
    ['bhains', '🐃 भैंस', '#3d3d42', '#1e1e22', '#5a5a60', '#4a4a50', [0.95, 0.75], 36, W('भैंस', 'भैस', 'buffalo'), { pitch: '-30Hz', rate: '-10%' }],
    ['bail', '🐂 बैल', '#f1ece2', '#8d7a66', '#ffffff', '#ffffff', [0.92, 0.86], 34, W('बैल', 'सांड', 'साँड', 'ox', 'bull', 'bullock'), { pitch: '-30Hz', rate: '-8%' }],
    ['ghoda', '🐎 घोड़ा', '#a0612f', '#3b2314', '#3b2314', '#b8763f', [0.98, 1.12], 34, W('घोड़', 'घोड', 'अश्व', 'horse', 'pony'), { pitch: '-12Hz' }],
    ['gadha', '🫏 गधा', '#9e9e9e', '#4a4a4a', '#e6e2dc', '#dcd8d2', [0.78, 0.9], 28, W('गधा', 'गधे', 'गधी', 'donkey'), { pitch: '-8Hz', rate: '+5%' }],
    ['hathi', '🐘 हाथी', '#8e9aa6', '#5f6b76', '#a7b2bd', '#a7b2bd', [1.55, 1.6], 58, W('हाथी', 'elephant'), { pitch: '-40Hz', rate: '-12%' }],
    ['oont', '🐪 ऊँट', '#d2a668', '#8a6230', '#e6c48e', '#e6c48e', [1.05, 1.5], 34, W('ऊँट', 'ऊंट', 'camel'), { pitch: '-25Hz', rate: '-15%' }],
    ['sher', '🦁 शेर', '#e0a645', '#8a5418', '#a65e1c', '#f3dca8', [0.9, 0.72], 30, W('शेर(?!ू)', 'शेरनी', 'वनराज', 'lion'), { pitch: '-35Hz', rate: '-8%' }],
    ['baagh', '🐅 बाघ', '#f08a24', '#2a1a14', '#fff3df', '#fff3df', [0.95, 0.64], 30, W('बाघ', 'चीता', 'तेंदुआ', 'tiger', 'leopard', 'cheetah'), { pitch: '-28Hz' }],
    ['lomdi', '🦊 लोमड़ी', '#e8742a', '#3a2418', '#f5ecdc', '#f5ecdc', [0.6, 0.38], 18, W('लोमड़', 'लोमड', 'सियार', 'गीदड़', 'fox', 'jackal'), { pitch: '+10Hz', rate: '+8%' }],
    ['khargosh', '🐇 खरगोश', '#f4f1ec', '#b9a99a', '#ffffff', '#ffffff', [0.32, 0.36], 11, W('खरगोश', 'ख़रगोश', 'शशक', 'rabbit', 'bunny', 'hare'), { pitch: '+40Hz', rate: '+10%' }],
    ['hiran', '🦌 हिरन', '#c27a3a', '#6d4020', '#f6e6cc', '#f6e6cc', [0.75, 0.95], 24, W('हिरन', 'हिरण', 'मृग', 'deer'), { pitch: '+15Hz' }],
    ['bhalu', '🐻 भालू', '#5a3d2e', '#2e1e14', '#c9a27e', '#7a5a46', [0.9, 0.68], 32, W('भालू', 'रीछ', 'bear'), { pitch: '-35Hz', rate: '-10%' }],
    ['suar', '🐖 सूअर', '#f4a6b8', '#b85a72', '#ffd0db', '#ffd0db', [0.65, 0.45], 24, W('सूअर', 'सुअर', 'pig'), { pitch: '-5Hz' }],
    ['bhed', '🐑 भेड़', '#f4efe4', '#3b3b3b', '#ffffff', '#ffffff', [0.6, 0.48], 22, W('भेड़(?!ि)', 'भेड(?![़ि])', 'मेमना', 'sheep', 'lamb'), { pitch: '+20Hz' }],
    ['chuha', '🐁 चूहा', '#9e9e9e', '#5a5a5a', '#d6d6d6', '#d6d6d6', [0.36, 0.17], 9, W('चूह', 'चुहिया', 'mouse', 'rat'), { pitch: '+60Hz', rate: '+15%' }],
    ['bandar', '🐒 बंदर', '#8d5a2b', '#5a3416', '#f2c9a0', '#f2c9a0', [0.5, 0.62], 14, W('बंदर', 'बन्दर', 'वानर', 'लंगूर', 'monkey'), { pitch: '+30Hz', rate: '+10%' }],
    ['murgi', '🐔 मुर्गी', '#f6efe0', '#c9a27e', '#ffffff', '#ffffff', [0.32, 0.34], 10, W('मुर्गी', 'मुर्गियाँ', 'hen', 'chicken'), { pitch: '+40Hz', rate: '+10%' }],
    ['murga', '🐓 मुर्गा', '#c0392b', '#7a1f16', '#f29a2e', '#f29a2e', [0.36, 0.44], 11, W('मुर्गा', 'मुर्गे', 'rooster', 'cock'), { pitch: '+25Hz', rate: '+10%' }],
    ['tota', '🦜 तोता', '#3fae3f', '#2a7a2e', '#9be07a', '#9be07a', [0.34, 0.38], 9, W('तोत', 'मिट्ठू', 'parrot'), { pitch: '+55Hz', rate: '+12%' }],
    ['kauwa', '🐦‍⬛ कौआ', '#2b2b2e', '#141416', '#555a5e', '#3b3b3e', [0.32, 0.26], 9, W('कौआ', 'कौवा', 'कौए', 'कौवे', 'crow'), { pitch: '+10Hz', rate: '+10%' }],
    ['chidiya', '🐦 चिड़िया', '#a8743f', '#5d3a1e', '#efe3cf', '#efe3cf', [0.22, 0.18], 6, W('चिड़िया', 'चिडिया', 'गौरैया', 'sparrow', 'bird'), { pitch: '+65Hz', rate: '+15%' }],
    ['batakh', '🦆 बत्तख', '#fafafa', '#d8d8d8', '#ffffff', '#ffffff', [0.38, 0.32], 12, W('बत्तख', 'बतख', 'duck'), { pitch: '+35Hz', rate: '+10%' }],
    ['mor', '🦚 मोर', '#1e5bb8', '#b88a4a', '#2e7d4a', '#2e7d4a', [0.85, 0.6], 14, W('मोर', 'मोरनी', 'peacock'), { pitch: '+20Hz' }],
    ['machhli', '🐟 मछली', '#ff8a3d', '#d4552a', '#ffd6a8', '#ffe6c8', [0.42, 0.32], 0, W('मछली', 'मछलियाँ', 'मछलियों', 'fish'), { pitch: '+45Hz', rate: '+5%' }],
    ['saanp', '🐍 साँप', '#5c9a3a', '#2f5e1e', '#d9e8a0', '#d9e8a0', [0.65, 0.26], 22, W('साँप', 'सांप', 'नागराज', 'सर्प', 'snake', 'cobra'), { pitch: '-15Hz', rate: '-10%' }],
    ['mendhak', '🐸 मेंढक', '#6abf3a', '#2f6e1e', '#e8f5c0', '#e8f5c0', [0.28, 0.2], 9, W('मेंढ', 'मेढ', 'frog', 'toad'), { pitch: '-10Hz', rate: '+5%' }],
    ['kachhua', '🐢 कछुआ', '#7a8c3a', '#3f4a1e', '#a9bd6a', '#a9bd6a', [0.38, 0.2], 16, W('कछुआ', 'कछुए', 'tortoise', 'turtle'), { pitch: '-15Hz', rate: '-25%' }],
  ];
  LIST.forEach(([k, label, skin, acc, top, bottom, bx, sw, re, voice]) => {
    const fn = DEF[k] ? (c, sp, o, a, lt) => quad(c, sp, o, a, lt, DEF[k]) : BIRDS[k] ? (c, sp, o, a, lt) => bird(c, sp, o, a, lt, BIRDS[k]) : { machhli: fish, saanp: snake, mendhak: frog, kachhua, bandar }[k];
    PU.registerAnimal(k, { label, draw: fn, box: bx, shadow: sw, noShadow: k === 'machhli', shadowX: k === 'hathi' ? 6 : 0, voice, words: [re], preset: { size: 1, skin, outfit: { top, bottom, accent: acc } } });
  });
  // a wolf is our fox drawn grey and larger (भेड़िया)
  PU.PRESETS.bhediya = { label: '🐺 भेड़िया', kind: 'lomdi', size: 1.35, skin: '#8a8f96', outfit: { top: '#d9dde2', bottom: '#d9dde2', accent: '#3b3f45' } };
  PU.EXTRA_WORDS.unshift([W('भेड़िय', 'भेडिय', 'wolf', 'wolves'), 'bhediya']); // before sheep (भेड़)
  PU.animalPreset = k => { const p = PU.PRESETS[k]; return p ? JSON.parse(JSON.stringify(Object.assign({}, p, { label: undefined }))) : {}; };
  PU.ANIMAL_KEYS = LIST.map(x => x[0]);
  if (NODE) module.exports = { DEF, BIRDS, LIST };
})(this);
