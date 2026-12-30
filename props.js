// Smart Video Studio – 🧺 सामान (props) library: fruits, vegetables, utensils, furniture, school, village & story objects.
// Our own art, drawn in code (thick ink outline + flat देसी 2D colours + one cel-shade tone) → crisp at any size, incl. 4K.
// Works in the browser (window.SVSProps) and in Node (require('./props.js')) so the server MP4 matches the editor.
// Units: every prop is 100 units tall, origin at its bottom-centre, +x = right. draw(ctx, key, x, y, h, opt) places it.
(function (root) {
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const INK = '#2a1a10';
  const shade = (hex, f) => { const n = parseInt(String(hex || '#888888').slice(1, 7), 16); const m = v => clamp(Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f), 0, 255);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => m(v).toString(16).padStart(2, '0')).join(''); };
  const rgba = (hex, a) => { const n = parseInt(String(hex).slice(1, 7), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  let LW = 2, T = 0; // ink width (units) and time for the prop being drawn

  // ---------- drawing kit (units) ----------
  function S(c, build, fill, w = 1) { c.beginPath(); build(c); if (fill) { c.fillStyle = fill; c.fill(); } if (w && LW) { c.lineWidth = LW * w; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
  function F(c, build, col, off = 4, w = 1) { // flat fill + one cel-shade tone (bottom/right) + ink outline
    c.save(); c.beginPath(); build(c); c.clip(); c.fillStyle = shade(col, -0.2); c.fillRect(-600, -600, 1200, 1200);
    c.save(); c.translate(-off, -off * 0.8); c.beginPath(); build(c); c.restore(); c.fillStyle = col; c.fill(); c.restore();
    S(c, build, null, w);
  }
  const E = (x, y, rx, ry, r = 0) => c => c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, 2 * PI);
  const R = (x, y, w, h, r = 0) => c => { if (!r) return c.rect(x, y, w, h); r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const P = pts => c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
  const B = pts => c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 6) c.bezierCurveTo(...p); else if (p.length === 4) c.quadraticCurveTo(...p); else c.lineTo(p[0], p[1]); } c.closePath(); };
  const Bl = pts => c => { const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let s = m(pts[n - 1], pts[0]); c.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const e = m(pts[i], pts[(i + 1) % n]); c.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } c.closePath(); };
  const A = (x, y, r, a0, a1) => c => { c.moveTo(x, y); c.arc(x, y, r, a0, a1); c.closePath(); };
  function HL(c, x, y, rx, ry, r = 0, a = 0.5) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, 2 * PI); c.fill(); }
  function tube(c, pts, col, w) { // inked stroke (handles, stems, ropes)
    const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) c.quadraticCurveTo(...p); else c.lineTo(p[0], p[1]); } };
    c.lineCap = 'round'; c.lineJoin = 'round'; path(); c.strokeStyle = INK; c.lineWidth = w + LW * 2; c.stroke(); path(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  }
  function line(c, x0, y0, x1, y1, col = INK, w = 1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = col; c.lineWidth = LW * w; c.lineCap = 'round'; c.stroke(); }
  function leaf(c, x, y, len, ang, col = '#3f9a3f', wid = 0.32) { c.save(); c.translate(x, y); c.rotate(ang); F(c, B([[0, 0], [len * 0.45, -len * wid, len, 0], [len * 0.45, len * wid, 0, 0]]), col, len * 0.08); line(c, len * 0.08, 0, len * 0.85, 0, rgba('#1b4d1b', 0.6), 0.6); c.restore(); }
  function glow(c, x, y, r, col = '255,200,90', a = 0.45) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function flame(c, x, y, s = 1, seed = 0) { const f = 1 + 0.14 * sin(T * 13 + seed) * sin(T * 7.3 + seed * 2), sw = sin(T * 9 + seed) * 2 * s;
    glow(c, x, y - 10 * s, 40 * s * f);
    S(c, B([[x, y], [x - 9 * s, y - 2 * s, x - 7 * s, y - 14 * s], [x - 5 * s, y - 24 * s * f, x + sw, y - 34 * s * f], [x + 6 * s, y - 22 * s * f, x + 7 * s, y - 13 * s], [x + 9 * s, y - 2 * s, x, y]]), '#ff9a1f', 0.7);
    S(c, B([[x, y - 2 * s], [x - 4 * s, y - 4 * s, x - 3 * s, y - 11 * s], [x - 1 * s, y - 18 * s * f, x + sw * 0.6, y - 22 * s * f], [x + 4 * s, y - 14 * s, x + 3 * s, y - 9 * s], [x + 4 * s, y - 3 * s, x, y - 2 * s]]), '#ffe36a', 0); }
  function steam(c, x, y, s = 1) { c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const p = ((T * 0.6 + i / 3) % 1), yy = y - p * 40 * s, a = Math.sin(p * PI) * 0.55; c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 4 * s;
    c.beginPath(); c.moveTo(x + (i - 1) * 9 * s, yy); c.bezierCurveTo(x + (i - 1) * 9 * s + 8 * s, yy - 8 * s, x + (i - 1) * 9 * s - 8 * s, yy - 16 * s, x + (i - 1) * 9 * s, yy - 24 * s); c.stroke(); } }
  function text(c, s, x, y, size, col = INK, font = '700') { c.save(); c.fillStyle = col; c.font = `${font} ${size}px "Noto Sans Devanagari", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); c.restore(); }
  function dots(c, n, x0, y0, w, h, col, r, seed = 1, clipB) { c.save(); if (clipB) { c.beginPath(); clipB(c); c.clip(); } c.fillStyle = col; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(x0 + hash(i * 3.1 + seed) * w, y0 + hash(i * 7.7 + seed) * h, r * (0.7 + hash(i + seed) * 0.6), 0, 2 * PI); c.fill(); } c.restore(); }
  function clipDo(c, build, f) { c.save(); c.beginPath(); build(c); c.clip(); f(); c.restore(); }
  function mini(c, key, x, y, h, rot = 0) { const d = LIB[key]; if (!d) return; const lw = LW; c.save(); c.translate(x, y); c.rotate(rot); c.scale(h / 100, h / 100); LW = lw * 100 / h * 0.8; d.draw(c, T, {}); c.restore(); LW = lw; }
  const STEEL = '#d5dde2', STEEL_D = '#9aa8b1', WOOD = '#a86b3c', WOOD_D = '#7a4a26', CLAY = '#c8693a', BRASS = '#e8b230', BLACK = '#3b3b3b';
  function steelPot(c, x, y, w, h, col = STEEL) { F(c, R(x - w / 2, y - h, w, h, 4), col, w * 0.08); HL(c, x - w * 0.28, y - h * 0.5, w * 0.06, h * 0.32); }
  function wheel(c, x, y, r, col = WOOD, spokes = 10, rot = 0) { S(c, E(x, y, r, r), null, 0); c.save(); c.translate(x, y); c.rotate(rot);
    for (let i = 0; i < spokes; i++) { const a = i * 2 * PI / spokes; tube(c, [[0, 0], [cos(a) * r * 0.9, sin(a) * r * 0.9]], shade(col, -0.1), r * 0.07); }
    c.restore(); c.lineWidth = r * 0.14 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.arc(x, y, r * 0.93, 0, 2 * PI); c.stroke(); c.lineWidth = r * 0.14; c.strokeStyle = col; c.stroke(); F(c, E(x, y, r * 0.16, r * 0.16), shade(col, -0.25), 1); }
  function basket(c, w, h, inside, col = '#c8955a') { // woven tokri; inside(c) draws contents
    S(c, E(0, -h, w / 2, h * 0.2), shade(col, -0.35), 1); if (inside) inside(c);
    const body = B([[-w / 2, -h], [-w * 0.42, -h * 0.1, -w * 0.32, 0], [w * 0.32, 0], [w * 0.42, -h * 0.1, w / 2, -h], [0, -h + h * 0.22, -w / 2, -h]]);
    F(c, body, col, w * 0.05); clipDo(c, body, () => { c.strokeStyle = rgba(shade(col, -0.45), 0.6); c.lineWidth = LW * 0.6; for (let i = -8; i <= 8; i++) { c.beginPath(); c.moveTo(i * w / 14, -h * 1.2); c.lineTo(i * w / 14 * 0.7, 0); c.stroke(); } for (let j = 1; j < 5; j++) { c.beginPath(); c.moveTo(-w, -h + j * h / 5 + h * 0.12); c.quadraticCurveTo(0, -h + j * h / 5 + h * 0.3, w, -h + j * h / 5 + h * 0.12); c.stroke(); } });
    S(c, B([[-w / 2, -h], [0, -h + h * 0.24, w / 2, -h], [w / 2 - 3, -h + 7], [0, -h + h * 0.3, -w / 2 + 3, -h + 7]]), shade(col, -0.1), 1);
  }

  // ---------- library ----------
  // each: { cat, hi (Hindi label), en, e (emoji), w (width units at 100 tall), s (default height as fraction of frame), kw (extra keywords), anim, draw(c, t, opt) }
  const LIB = {};
  const add = (key, d) => { LIB[key] = Object.assign({ w: 100, s: 0.12 }, d); };

  // ===== फल (fruits) =====
  add('aam', { cat: 'fruit', hi: 'आम', en: 'mango', e: '🥭', w: 82, s: 0.07, kw: ['आमों', 'mangoes'], draw: c => {
    const b = B([[-4, -96], [30, -104, 46, -62, 36, -30], [27, -4, -10, 2, -30, -12], [-46, -26, -42, -72, -4, -96]]);
    F(c, b, '#f6b21b', 6); clipDo(c, b, () => { glow(c, 20, -80, 50, '232,80,40', 0.75); }); S(c, b, null);
    HL(c, -16, -60, 5, 14, 0.3); tube(c, [[-4, -96], [-2, -104]], '#6d4c41', 4); leaf(c, -2, -103, 34, -0.35, '#3f9a3f'); } });
  add('kela', { cat: 'fruit', hi: 'केले का गुच्छा', en: 'banana bunch', e: '🍌', w: 110, s: 0.08, kw: ['केला', 'केले', 'banana', 'bananas'], draw: c => {
    [-0.62, -0.25, 0.12, 0.5].forEach((a, i) => { c.save(); c.translate(0, -92); c.rotate(a);
      const b = B([[-6, 0], [-34, 44, 8, 82], [12, 86], [-10, 44, 8, 0]]); F(c, b, i % 2 ? '#f7d23e' : '#fbe055', 5); S(c, E(10, 83, 3, 3), '#4e342e', 0); line(c, -4, 10, 0, 70, rgba('#b68b1c', 0.6), 0.6); c.restore(); });
    F(c, R(-7, -100, 14, 12, 3), '#8a9a3a', 2); } });
  add('seb', { cat: 'fruit', hi: 'सेब', en: 'apple', e: '🍎', w: 92, s: 0.07, kw: ['सेबों', 'apples'], draw: c => {
    const b = B([[0, -80], [20, -96, 46, -86, 44, -52], [42, -16, 18, 0, 0, -6], [-18, 0, -42, -16, -44, -52], [-46, -86, -20, -96, 0, -80]]);
    F(c, b, '#d9262b', 7); HL(c, -22, -62, 6, 12, 0.4); tube(c, [[0, -80], [3, -98]], '#6d4c41', 4); leaf(c, 3, -92, 30, -0.5); } });
  add('santra', { cat: 'fruit', hi: 'संतरा', en: 'orange', e: '🍊', w: 94, s: 0.07, kw: ['संतरे', 'narangi', 'नारंगी', 'oranges'], draw: c => {
    F(c, E(0, -46, 45, 44), '#f7941d', 7); dots(c, 26, -38, -86, 76, 76, rgba('#c4600b', 0.45), 1.6, 3, E(0, -46, 43, 42)); HL(c, -18, -62, 7, 11, 0.5, 0.45); leaf(c, 2, -90, 26, -0.4); S(c, E(0, -89, 4, 3), '#6d8a2a', 0.8); } });
  add('angoor', { cat: 'fruit', hi: 'अंगूर', en: 'grapes', e: '🍇', w: 84, s: 0.08, kw: ['grape'], draw: (c, t, o) => { const col = (o && o.col) || '#8bc34a';
    const rows = [[4, -84], [4, -68], [3, -52], [3, -37], [2, -22], [1, -9]];
    rows.forEach(([n, y], r) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 17 + (r % 2 ? 2 : -2); F(c, E(x, y, 9.5, 9.5), col, 2.5, 0.9); HL(c, x - 3, y - 3, 2.2, 2.2, 0, 0.6); } });
    tube(c, [[0, -94], [2, -100]], '#6d4c41', 4); leaf(c, 2, -98, 30, -0.2, '#5aa43a'); } });
  add('tarbooz', { cat: 'fruit', hi: 'तरबूज़', en: 'watermelon', e: '🍉', w: 150, s: 0.1, kw: ['तरबूज', 'watermelon'], draw: c => {
    const b = E(0, -46, 72, 45); F(c, b, '#3c8f3a', 8);
    clipDo(c, b, () => { c.strokeStyle = '#1f5e22'; c.lineWidth = 7; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 17, -96); for (let y = -96; y <= 4; y += 8) c.lineTo(i * 17 * (1 - Math.abs(y + 46) / 140) + sin(y * 0.3) * 3, y); c.stroke(); } });
    S(c, b, null); HL(c, -34, -66, 14, 7, -0.3, 0.3); S(c, E(66, -50, 5, 4), '#6d8a2a', 0.8); } });
  add('tarbooz_tukda', { cat: 'fruit', hi: 'तरबूज़ का टुकड़ा', en: 'watermelon slice', e: '🍉', w: 190, s: 0.08, kw: ['तरबूज की फांक', 'watermelon slice'], draw: c => {
    S(c, A(0, -97, 95, 0, PI), '#2f8a34'); S(c, A(0, -97, 86, 0, PI), '#e9f5c9', 0); S(c, A(0, -97, 78, 0, PI), '#e83a45', 0.6); line(c, -95, -97, 95, -97, INK, 1);
    for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.3, r = 30 + (i % 3) * 14; S(c, E(cos(a) * r, -97 + sin(a) * r, 3, 5, a), '#2b1b16', 0); } } });
  add('papita', { cat: 'fruit', hi: 'पपीता', en: 'papaya', e: '🥭', w: 72, s: 0.1, kw: ['papaya'], draw: c => {
    const b = B([[0, -100], [22, -100, 26, -70, 30, -45], [36, -8, 18, 0, 0, 0], [-18, 0, -36, -8, -30, -45], [-26, -70, -22, -100, 0, -100]]);
    F(c, b, '#9bbf3a', 5); c.save(); c.translate(0, -48); c.scale(0.82, 0.88); c.translate(0, 48); S(c, b, '#ff8f3a', 0.6); c.restore();
    S(c, E(0, -34, 13, 22), '#ffb46b', 0.5); dots(c, 22, -11, -54, 22, 40, '#241612', 2.6, 5, E(0, -34, 12, 21)); } });
  add('amrood', { cat: 'fruit', hi: 'अमरूद', en: 'guava', e: '🍐', w: 92, s: 0.07, kw: ['guava', 'अमरुद'], draw: c => {
    const b = Bl([[0, -92], [30, -86], [44, -50], [32, -8], [0, 0], [-32, -8], [-44, -50], [-30, -86]]);
    F(c, b, '#a5d65a', 7); dots(c, 14, -34, -80, 68, 70, rgba('#6f9d2c', 0.5), 1.8, 9, b); HL(c, -18, -58, 6, 12, 0.3);
    S(c, P([[-6, -92], [0, -100], [6, -92], [0, -88]]), '#6d4c41', 0.8); leaf(c, 2, -94, 30, -0.6, '#4e9a3a'); } });
  add('anar', { cat: 'fruit', hi: 'अनार', en: 'pomegranate', e: '🔴', w: 90, s: 0.07, kw: ['pomegranate'], draw: c => {
    F(c, E(0, -44, 44, 42), '#c62835', 7); S(c, P([[-12, -82], [-14, -98], [-6, -90], [0, -100], [6, -90], [14, -98], [12, -82]]), '#a51f2c', 1); HL(c, -18, -58, 7, 12, 0.4, 0.4); } });
  add('nariyal', { cat: 'fruit', hi: 'नारियल', en: 'coconut', e: '🥥', w: 96, s: 0.07, kw: ['coconut', 'नारियल'], draw: c => {
    const b = Bl([[0, -96], [36, -86], [47, -46], [34, -6], [0, 2], [-34, -6], [-47, -46], [-36, -86]]); F(c, b, '#7b5235', 7);
    clipDo(c, b, () => { c.strokeStyle = rgba('#3e2516', 0.55); c.lineWidth = 1.6; for (let i = 0; i < 40; i++) { const x = -46 + hash(i) * 92, y = -96 + hash(i * 3) * 96; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6, y + 6, x + 3 + hash(i * 5) * 10, y + 14); c.stroke(); } });
    [[-8, -74], [8, -74], [0, -62]].forEach(([x, y]) => S(c, E(x, y, 4, 5), '#3e2516', 0)); } });
  add('litchi', { cat: 'fruit', hi: 'लीची', en: 'litchi', e: '🔴', w: 100, s: 0.07, kw: ['lychee', 'litchi'], draw: c => {
    tube(c, [[0, -96], [-22, -58]], '#6d4c41', 2.5); tube(c, [[0, -96], [22, -56]], '#6d4c41', 2.5); tube(c, [[0, -96], [0, -40]], '#6d4c41', 2.5);
    [[-24, -40], [24, -38], [0, -22]].forEach(([x, y], i) => { const b = E(x, y, 22, 21); F(c, b, '#d8324a', 4); dots(c, 30, x - 22, y - 21, 44, 42, rgba('#8e1a2b', 0.6), 1.6, i + 4, b); HL(c, x - 8, y - 8, 4, 6, 0.4, 0.4); });
    leaf(c, 0, -96, 34, -0.3, '#3f9a3f'); leaf(c, 0, -96, 30, -2.6, '#3f9a3f'); } });
  add('ananas', { cat: 'fruit', hi: 'अनानास', en: 'pineapple', e: '🍍', w: 70, s: 0.1, kw: ['pineapple', 'अनन्नास'], draw: c => {
    [-0.7, -0.35, 0, 0.35, 0.7].forEach((a, i) => { c.save(); c.translate(0, -60); c.rotate(a - PI / 2); F(c, B([[0, -6], [24, -9, 44 - Math.abs(a) * 10, 0], [24, 9, 0, 6]]), i % 2 ? '#3f9a3f' : '#2f7d32', 2); c.restore(); });
    const b = E(0, -32, 30, 33); F(c, b, '#f4b400', 6);
    clipDo(c, b, () => { c.strokeStyle = rgba('#a86d00', 0.75); c.lineWidth = 1.6; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 11 - 40, -70); c.lineTo(i * 11 + 40, 6); c.stroke(); c.beginPath(); c.moveTo(i * 11 + 40, -70); c.lineTo(i * 11 - 40, 6); c.stroke(); } });
    S(c, b, null); } });
  add('nashpati', { cat: 'fruit', hi: 'नाशपाती', en: 'pear', e: '🍐', w: 76, s: 0.08, kw: ['pear'], draw: c => {
    const b = B([[0, -88], [16, -88, 16, -66, 22, -54], [40, -30, 34, 0, 0, 0], [-34, 0, -40, -30, -22, -54], [-16, -66, -16, -88, 0, -88]]); F(c, b, '#c3d94a', 6); HL(c, -12, -40, 5, 12, 0.2);
    tube(c, [[0, -88], [4, -100]], '#6d4c41', 3.5); leaf(c, 4, -96, 24, -0.5); } });
  add('strawberry', { cat: 'fruit', hi: 'स्ट्रॉबेरी', en: 'strawberry', e: '🍓', w: 80, s: 0.06, kw: ['strawberry'], draw: c => {
    const b = B([[0, 0], [-40, -40, -36, -76], [-20, -92, 0, -84], [20, -92, 36, -76], [40, -40, 0, 0]]); F(c, b, '#e53935', 6);
    for (let i = 0; i < 16; i++) { const x = (hash(i) - 0.5) * 50, y = -10 - hash(i * 4) * 66; if (Math.abs(x) < 34 - (y + 80) * -0.1) S(c, E(x, y, 1.6, 2.6), '#ffe082', 0); }
    [-1.4, -0.8, -0.2, 0.4, 1.0].forEach(a => leaf(c, 0, -84, 22, a - PI / 2 + 0.2, '#3f9a3f', 0.4)); } });
  add('phal_tokri', { cat: 'fruit', hi: 'फलों की टोकरी', en: 'fruit basket', e: '🧺', w: 150, s: 0.13, kw: ['फल', 'फलों', 'fruits', 'fruit basket'], draw: c => {
    basket(c, 140, 58, cc => { mini(cc, 'kela', -30, -58, 52, -0.3); mini(cc, 'aam', 18, -60, 38, 0.3); mini(cc, 'seb', -6, -54, 34); mini(cc, 'santra', 42, -52, 32); mini(cc, 'angoor', -46, -50, 36, -0.2); }); } });

  // ===== सब्ज़ी (vegetables) =====
  add('aloo', { cat: 'veg', hi: 'आलू', en: 'potato', e: '🥔', w: 120, s: 0.06, kw: ['potato', 'potatoes', 'आलुओं'], draw: c => {
    const b = Bl([[-50, -54], [-20, -78], [26, -74], [56, -48], [48, -12], [10, -4], [-36, -8], [-58, -26]]); F(c, b, '#d1a463', 8);
    [[-24, -50], [10, -60], [30, -30], [-8, -24]].forEach(([x, y]) => S(c, E(x, y, 3, 2), rgba('#7a5528', 0.8), 0)); HL(c, -18, -62, 12, 5, -0.2, 0.35); } });
  add('pyaz', { cat: 'veg', hi: 'प्याज़', en: 'onion', e: '🧅', w: 86, s: 0.07, kw: ['प्याज', 'onion', 'onions'], draw: c => {
    const b = B([[0, -88], [10, -70, 36, -62, 40, -38], [42, -10, 20, -4, 0, -4], [-20, -4, -42, -10, -40, -38], [-36, -62, -10, -70, 0, -88]]); F(c, b, '#a8436a', 6);
    clipDo(c, b, () => { c.strokeStyle = rgba('#5e1c38', 0.55); c.lineWidth = 1.8; [-22, -10, 10, 22].forEach(x => { c.beginPath(); c.moveTo(0, -86); c.quadraticCurveTo(x * 1.6, -40, x * 0.4, -4); c.stroke(); }); });
    S(c, b, null); tube(c, [[0, -88], [-2, -100]], '#cfa66a', 3); for (let i = -2; i <= 2; i++) line(c, i * 3, -4, i * 5, 3, '#cfa66a', 0.8); HL(c, -16, -46, 5, 12, 0.3); } });
  add('tamatar', { cat: 'veg', hi: 'टमाटर', en: 'tomato', e: '🍅', w: 100, s: 0.06, kw: ['tomato', 'tomatoes', 'टमाटरों'], draw: c => {
    F(c, Bl([[0, -84], [36, -82], [48, -44], [30, -4], [0, 0], [-30, -4], [-48, -44], [-36, -82]]), '#e6392f', 8); HL(c, -20, -56, 7, 12, 0.3, 0.45);
    S(c, P([[0, -80], [-18, -86], [-6, -78], [-14, -70], [0, -76], [14, -70], [6, -78], [18, -86]]), '#3f8f32', 0.9); tube(c, [[0, -80], [2, -92]], '#3f8f32', 3.5); } });
  add('baingan', { cat: 'veg', hi: 'बैंगन', en: 'brinjal', e: '🍆', w: 70, s: 0.09, kw: ['बैगन', 'eggplant', 'brinjal'], draw: c => {
    const b = B([[-6, -78], [10, -82, 24, -60, 28, -40], [34, -10, 16, 2, 0, 0], [-18, -2, -24, -24, -18, -50], [-14, -66, -14, -76, -6, -78]]); F(c, b, '#5b2c74', 6); HL(c, -6, -44, 4, 14, -0.1, 0.35);
    S(c, P([[-14, -76], [-20, -64], [-8, -70], [-2, -60], [4, -70], [16, -64], [12, -80]]), '#4f9a3a', 0.9); tube(c, [[0, -80], [-4, -98]], '#4f9a3a', 5); } });
  add('gobhi', { cat: 'veg', hi: 'फूलगोभी', en: 'cauliflower', e: '🥦', w: 120, s: 0.09, kw: ['गोभी', 'फूल गोभी', 'cauliflower'], draw: c => {
    [PI + 0.25, PI + 0.75, -0.25, -0.75].forEach(a => leaf(c, 0, -12, 60, a, '#4f9a3a', 0.42));
    const pts = [[0, -86, 18], [-22, -78, 17], [22, -78, 17], [-36, -60, 16], [36, -60, 16], [-14, -62, 17], [14, -62, 17], [0, -48, 18], [-28, -42, 15], [28, -42, 15]];
    pts.forEach(([x, y, r]) => { F(c, E(x, y, r, r * 0.9), '#f6f0d8', 3, 0.8); HL(c, x - 4, y - 4, r * 0.25, r * 0.2, 0, 0.6); });
    [PI + 0.35, -0.35].forEach(a => leaf(c, 0, -6, 48, a, '#3f8f32', 0.4)); } });
  add('patta_gobhi', { cat: 'veg', hi: 'पत्ता गोभी', en: 'cabbage', e: '🥬', w: 110, s: 0.08, kw: ['बंदगोभी', 'cabbage'], draw: c => {
    F(c, E(0, -46, 52, 46), '#9ccc65', 8); F(c, B([[-50, -40], [-40, -96, 20, -90], [-10, -70, -6, -40], [-20, 0, -50, -40]]), '#8bc34a', 4); F(c, B([[50, -38], [40, -94, -16, -92], [14, -70, 8, -40], [22, 0, 50, -38]]), '#aed581', 4);
    c.strokeStyle = rgba('#e9f5d0', 0.9); c.lineWidth = 2; [[0, -86, -30, -20], [0, -86, 26, -24], [-30, -60, -40, -20], [30, -60, 42, -22]].forEach(([a, b2, x, y]) => { c.beginPath(); c.moveTo(a, b2); c.quadraticCurveTo((a + x) / 2 + 6, (b2 + y) / 2, x, y); c.stroke(); }); } });
  add('gajar', { cat: 'veg', hi: 'गाजर', en: 'carrot', e: '🥕', w: 56, s: 0.09, kw: ['carrot', 'carrots'], draw: c => {
    [-0.5, -0.15, 0.2, 0.5].forEach(a => leaf(c, 0, -74, 30, a - PI / 2, '#3f9a3f', 0.25)); F(c, B([[-15, -76], [15, -76], [10, -40, 2, -2], [0, 2], [-10, -40, -15, -76]]), '#f57c1f', 4);
    [-60, -44, -28, -16].forEach((y, i) => line(c, i % 2 ? -8 : 2, y, i % 2 ? -2 : 8, y + 2, '#b0480e', 0.7)); } });
  add('mooli', { cat: 'veg', hi: 'मूली', en: 'radish', e: '🥕', w: 56, s: 0.1, kw: ['radish', 'मूलियाँ'], draw: c => {
    [-0.45, -0.1, 0.25].forEach(a => leaf(c, 0, -62, 40, a - PI / 2, '#3f9a3f', 0.35)); F(c, B([[-13, -64], [13, -64], [12, -30, 2, -6], [0, 0], [-12, -30, -13, -64]]), '#f7f4ec', 4);
    clipDo(c, B([[-13, -64], [13, -64], [12, -30, 2, -6], [0, 0], [-12, -30, -13, -64]]), () => glow(c, 0, -66, 22, '229,115,153', 0.7)); S(c, B([[-13, -64], [13, -64], [12, -30, 2, -6], [0, 0], [-12, -30, -13, -64]]), null); line(c, 0, 0, 1, 6, INK, 0.7); } });
  add('matar', { cat: 'veg', hi: 'मटर', en: 'peas', e: '🫛', w: 150, s: 0.05, kw: ['peas', 'pea'], draw: c => {
    F(c, B([[-70, -40], [-30, -86, 40, -80], [70, -60], [30, -30, -70, -40]]), '#5ea83a', 6); S(c, B([[-62, -46], [-24, -78, 38, -72], [62, -60], [28, -42, -62, -46]]), '#c5e59a', 0.7);
    for (let i = 0; i < 5; i++) { const x = -40 + i * 21, y = -60 + i * 1; F(c, E(x, y, 9.5, 9.5), '#7cc142', 2, 0.8); HL(c, x - 3, y - 3, 2.5, 2.5, 0, 0.6); } tube(c, [[-70, -40], [-80, -50]], '#3f8f32', 3); } });
  add('bhindi', { cat: 'veg', hi: 'भिंडी', en: 'okra', e: '🫑', w: 100, s: 0.08, kw: ['okra', 'ladyfinger', 'lady finger'], draw: c => {
    [[-26, -0.35], [0, 0], [26, 0.35]].forEach(([x, a]) => { c.save(); c.translate(x, -6); c.rotate(a); F(c, B([[-8, -78], [8, -78], [7, -30, 0, 0], [-7, -30, -8, -78]]), '#6bb240', 3); line(c, 0, -76, 0, -6, rgba('#2f6e1e', 0.7), 0.6); line(c, -4, -74, -2, -16, rgba('#2f6e1e', 0.5), 0.5); F(c, R(-6, -90, 12, 12, 3), '#4f8f32', 1); c.restore(); }); } });
  add('mirch', { cat: 'veg', hi: 'हरी/लाल मिर्च', en: 'chilli', e: '🌶️', w: 110, s: 0.07, kw: ['मिर्च', 'मिर्ची', 'chilli', 'chili'], draw: c => {
    [['#d62828', -14, -0.35], ['#3f9a2f', 16, 0.4]].forEach(([col, x, a]) => { c.save(); c.translate(x, -8); c.rotate(a); F(c, B([[-8, -78], [8, -76], [10, -30, 30, 0], [-6, -26, -8, -78]]), col, 3); HL(c, -2, -50, 2, 12, 0, 0.4); tube(c, [[0, -78], [-6, -94]], '#3f7a2a', 4); c.restore(); }); } });
  add('kaddu', { cat: 'veg', hi: 'कद्दू', en: 'pumpkin', e: '🎃', w: 150, s: 0.1, kw: ['कद्दू', 'pumpkin', 'सीताफल'], draw: c => {
    [[-44, 30], [44, 30], [-20, 36], [20, 36], [0, 34]].forEach(([x, rx]) => F(c, E(x, -40, rx, 40), '#f08a1c', 6, 0.9)); tube(c, [[0, -78], [6, -98]], '#5d7a2a', 7); leaf(c, 6, -86, 34, -0.3, '#4f9a3a'); } });
  add('lauki', { cat: 'veg', hi: 'लौकी', en: 'bottle gourd', e: '🥒', w: 62, s: 0.1, kw: ['घीया', 'घिया', 'lauki', 'bottle gourd'], draw: c => {
    const b = B([[-6, -96], [6, -96], [10, -70, 12, -56], [32, -36, 26, -4, 0, 0], [-26, -4, -32, -36, -12, -56], [-10, -70, -6, -96]]); F(c, b, '#a7d06a', 6); dots(c, 20, -28, -90, 56, 88, rgba('#f4ffe0', 0.7), 1.4, 7, b); HL(c, -10, -32, 4, 14, 0.1, 0.35); tube(c, [[0, -96], [3, -100]], '#4f7a2a', 5); } });
  add('palak', { cat: 'veg', hi: 'पालक (गड्डी)', en: 'spinach bunch', e: '🥬', w: 100, s: 0.1, kw: ['पालक', 'साग', 'spinach', 'greens'], draw: c => {
    [-0.55, -0.3, -0.05, 0.2, 0.45].forEach((a, i) => { c.save(); c.translate(0, -4); c.rotate(a); tube(c, [[0, 0], [0, -46]], '#8bc34a', 3.5); c.restore(); leaf(c, sin(a) * 40, -4 - cos(a) * 42, 48, a - PI / 2, i % 2 ? '#2f7d32' : '#3c9440', 0.42); });
    F(c, R(-9, -22, 18, 8, 2), '#d32f2f', 1); } });
  add('nimbu', { cat: 'veg', hi: 'नींबू', en: 'lemon', e: '🍋', w: 130, s: 0.05, kw: ['नीबू', 'lemon', 'lime'], draw: c => {
    F(c, B([[-62, -46], [-50, -92, 0, -92], [50, -92, 62, -46], [50, 0, 0, 0], [-50, 0, -62, -46]]), '#f7e03b', 8); HL(c, -20, -66, 14, 6, -0.2, 0.5); S(c, E(64, -46, 4, 4), '#9bb22a', 0.8); } });
  add('lahsun', { cat: 'veg', hi: 'लहसुन', en: 'garlic', e: '🧄', w: 96, s: 0.06, kw: ['लहसन', 'garlic'], draw: c => {
    const b = B([[0, -96], [8, -74, 44, -60, 44, -32], [44, -4, 16, -2, 0, -2], [-16, -2, -44, -4, -44, -32], [-44, -60, -8, -74, 0, -96]]); F(c, b, '#f4ece0', 6);
    clipDo(c, b, () => { c.strokeStyle = rgba('#a58a7a', 0.7); c.lineWidth = 1.6; [-24, -10, 10, 24].forEach(x => { c.beginPath(); c.moveTo(0, -92); c.quadraticCurveTo(x * 1.7, -50, x * 0.6, -2); c.stroke(); }); });
    S(c, b, null); for (let i = -2; i <= 2; i++) line(c, i * 4, -2, i * 6, 4, '#bfa98f', 0.8); } });
  add('adrak', { cat: 'veg', hi: 'अदरक', en: 'ginger', e: '🫚', w: 130, s: 0.06, kw: ['ginger', 'अदरख'], draw: c => {
    const b = Bl([[-60, -30], [-48, -56], [-30, -40], [-18, -70], [0, -60], [6, -40], [28, -62], [46, -54], [44, -30], [60, -22], [52, -4], [0, -6], [-50, -6]]); F(c, b, '#d9b077', 6);
    [[-40, -30], [0, -40], [30, -36], [-16, -20]].forEach(([x, y]) => line(c, x - 6, y, x + 6, y + 2, rgba('#8a6236', 0.8), 0.8)); } });
  add('kheera', { cat: 'veg', hi: 'खीरा', en: 'cucumber', e: '🥒', w: 120, s: 0.06, kw: ['ककड़ी', 'cucumber'], draw: c => {
    c.save(); c.translate(0, -48); c.rotate(-0.5); const b = R(-56, -16, 112, 32, 16); F(c, b, '#4e9a3a', 5); dots(c, 18, -50, -12, 100, 24, rgba('#d6f0b0', 0.8), 1.5, 3, b); HL(c, -10, -8, 30, 3, 0, 0.3); c.restore(); } });
  add('shimla_mirch', { cat: 'veg', hi: 'शिमला मिर्च', en: 'capsicum', e: '🫑', w: 96, s: 0.07, kw: ['capsicum', 'bell pepper'], draw: c => {
    [[-22, 22], [22, 22], [0, 24]].forEach(([x, r], i) => F(c, B([[x - r, -70], [x - r - 4, -10, x, -4], [x + r + 4, -10, x + r, -70], [x, -84, x - r, -70]]), i === 2 ? '#43a047' : '#388e3c', 4, 0.9));
    HL(c, -4, -46, 4, 14, 0, 0.35); tube(c, [[0, -78], [6, -96]], '#2e6b22', 6); } });
  add('bhutta', { cat: 'veg', hi: 'भुट्टा (मक्का)', en: 'corn', e: '🌽', w: 70, s: 0.1, kw: ['मक्का', 'मकई', 'corn', 'maize'], draw: c => {
    const cob = B([[-16, -92], [16, -92], [20, -50, 10, -14], [-10, -14], [-20, -50, -16, -92]]); F(c, cob, '#f6c93a', 4);
    clipDo(c, cob, () => { for (let y = -92; y < -10; y += 8) for (let x = -20; x <= 20; x += 8) { c.fillStyle = rgba('#d79b12', 0.8); c.beginPath(); c.arc(x + ((y / 8) % 2 ? 4 : 0), y, 2.2, 0, 2 * PI); c.fill(); } });
    F(c, B([[-6, 0], [-36, -30, -26, -70], [-14, -40, -4, -18]]), '#6bb240', 3); F(c, B([[6, 0], [36, -30, 26, -74], [14, -40, 4, -18]]), '#5aa33a', 3); } });
  add('karela', { cat: 'veg', hi: 'करेला', en: 'bitter gourd', e: '🥒', w: 80, s: 0.08, kw: ['karela', 'bitter gourd'], draw: c => {
    c.save(); c.translate(0, -50); c.rotate(0.35); const b = B([[0, -48], [18, -30, 16, 10], [10, 40, 0, 48], [-10, 40, -16, 10], [-18, -30, 0, -48]]); F(c, b, '#4b9a2e', 4);
    clipDo(c, b, () => { for (let i = 0; i < 40; i++) { const x = (hash(i) - 0.5) * 30, y = (hash(i * 3) - 0.5) * 92; S(c, E(x, y, 3, 4), '#6cc046', 0.4); } }); S(c, b, null); tube(c, [[0, -48], [4, -56]], '#3f7a2a', 3); c.restore(); } });
  add('sabzi_tokri', { cat: 'veg', hi: 'सब्ज़ी की टोकरी', en: 'vegetable basket', e: '🧺', w: 150, s: 0.13, kw: ['सब्ज़ी', 'सब्जी', 'सब्ज़ियाँ', 'सब्जियां', 'vegetables'], draw: c => {
    basket(c, 140, 58, cc => { mini(cc, 'gobhi', -32, -56, 40); mini(cc, 'baingan', 30, -58, 44, 0.4); mini(cc, 'tamatar', 4, -56, 30); mini(cc, 'gajar', -52, -54, 44, -0.6); mini(cc, 'pyaz', 50, -54, 28); }); } });

  // ===== बर्तन (utensils) =====
  add('matka', { cat: 'utensil', hi: 'मटका / घड़ा', en: 'clay pot', e: '🏺', w: 100, s: 0.13, kw: ['मटका', 'मटके', 'घड़ा', 'घड़े', 'सुराही', 'matka', 'pot'], draw: c => {
    const b = B([[-18, -84], [-58, -70, -54, -10, -22, -2], [22, -2], [54, -10, 58, -70, 18, -84]]); F(c, b, CLAY, 9);
    clipDo(c, b, () => { c.strokeStyle = rgba('#f5e1c0', 0.85); c.lineWidth = 3; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(-60, -56 + k * 8); c.quadraticCurveTo(0, -46 + k * 8, 60, -56 + k * 8); c.stroke(); } for (let i = -5; i <= 5; i++) S(c, E(i * 10, -42 + Math.abs(i) * -1, 2, 2), '#f5e1c0', 0); });
    S(c, b, null); F(c, R(-18, -94, 36, 12), shade(CLAY, -0.05), 3); S(c, E(0, -95, 24, 6), '#8a3f1b'); S(c, E(0, -95, 16, 3.5), '#3a1a0c', 0); HL(c, -30, -48, 6, 16, 0.2, 0.35); } });
  add('lota', { cat: 'utensil', hi: 'लोटा', en: 'lota (brass pot)', e: '🏺', w: 84, s: 0.07, kw: ['lota', 'कलश'], draw: c => {
    F(c, B([[-14, -64], [-44, -56, -44, -6, -16, -2], [16, -2], [44, -6, 44, -56, 14, -64]]), BRASS, 7); F(c, B([[-14, -64], [14, -64], [12, -80], [-12, -80]]), BRASS, 3);
    S(c, E(0, -84, 26, 7), '#f5cb55'); S(c, E(0, -84, 18, 4), '#6b4a0c', 0); HL(c, -22, -34, 5, 14, 0.2, 0.5); line(c, -40, -40, 40, -40, rgba('#8f6510', 0.6), 0.8); } });
  add('thali', { cat: 'utensil', hi: 'थाली (स्टील)', en: 'steel plate', e: '🍽️', w: 160, s: 0.05, kw: ['थाली', 'प्लेट', 'plate'], draw: c => {
    S(c, E(0, -30, 78, 26), STEEL_D); S(c, E(0, -34, 78, 24), STEEL); S(c, E(0, -34, 62, 17), '#e9eef1', 0.6); HL(c, -30, -40, 22, 4, -0.1, 0.6); } });
  add('khana_thali', { cat: 'utensil', hi: 'खाने की थाली', en: 'meal thali', e: '🍛', w: 170, s: 0.06, kw: ['खाना', 'भोजन', 'रोटी', 'दाल', 'चावल', 'food', 'meal', 'roti'], draw: c => {
    S(c, E(0, -30, 82, 28), STEEL_D); S(c, E(0, -34, 82, 26), STEEL); S(c, E(0, -34, 66, 19), '#e9eef1', 0.6);
    S(c, E(16, -30, 30, 11), '#fbf6e9', 0.8); dots(c, 30, -12, -40, 56, 18, '#efe6cc', 2, 4, E(16, -30, 28, 10));
    [[-46, -40, '#f2b632'], [-20, -50, '#a8492a'], [52, -42, '#5aa33a']].forEach(([x, y, col]) => { S(c, E(x, y + 4, 15, 6), STEEL_D); S(c, E(x, y, 15, 6), STEEL); S(c, E(x, y, 11.5, 4), col, 0.6); });
    S(c, E(-36, -22, 26, 9), '#e6b56c'); S(c, E(-36, -25, 24, 8), '#f0c77e'); dots(c, 8, -56, -30, 40, 12, '#a8742e', 1.5, 2); } });
  add('katori', { cat: 'utensil', hi: 'कटोरी', en: 'small bowl', e: '🥣', w: 110, s: 0.04, kw: ['कटोरा', 'bowl'], draw: (c, t, o) => {
    F(c, B([[-50, -62], [-46, -14, 0, -4], [46, -14, 50, -62]]), STEEL, 6); S(c, E(0, -62, 50, 14), '#eef2f4'); S(c, E(0, -62, 42, 10), (o && o.col) || '#f2b632', 0.6); HL(c, -28, -34, 5, 12, 0.4); } });
  add('gilas', { cat: 'utensil', hi: 'गिलास', en: 'glass / tumbler', e: '🥛', w: 64, s: 0.05, kw: ['गिलास', 'ग्लास', 'glass', 'tumbler'], draw: c => {
    F(c, B([[-28, -96], [28, -96], [22, -2], [-22, -2]]), STEEL, 5); S(c, E(0, -96, 28, 6), '#eef2f4'); S(c, E(0, -95, 24, 4), '#cfe8ff', 0.5); line(c, -26, -80, 26, -80, STEEL_D, 0.8); line(c, -23, -14, 23, -14, STEEL_D, 0.8); HL(c, -12, -50, 4, 26, 0, 0.55); } });
  add('kadhai', { cat: 'utensil', hi: 'कड़ाही', en: 'kadhai (wok)', e: '🥘', w: 170, s: 0.07, kw: ['कढ़ाई', 'कड़ाई', 'kadai', 'wok'], draw: c => {
    [-1, 1].forEach(s => { c.lineWidth = 6 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.ellipse(s * 76, -54, 12, 9, 0, 0, 2 * PI); c.stroke(); c.lineWidth = 6; c.strokeStyle = '#555'; c.stroke(); });
    F(c, B([[-72, -56], [-60, -2, 0, -2], [60, -2, 72, -56]]), BLACK, 8); S(c, E(0, -56, 72, 16), '#4a4a4a'); S(c, E(0, -56, 64, 12), '#c97a2a', 0.6); dots(c, 10, -50, -64, 100, 14, '#f2b632', 3, 6, E(0, -56, 62, 11)); } });
  add('tawa', { cat: 'utensil', hi: 'तवा', en: 'tawa (griddle)', e: '🍳', w: 190, s: 0.05, kw: ['तवा', 'tawa', 'griddle'], draw: c => {
    tube(c, [[54, -32], [96, -40]], '#5d4037', 9); S(c, E(0, -28, 64, 24), '#2e2e2e'); S(c, E(0, -32, 60, 21), '#444'); S(c, E(-6, -34, 34, 12), '#f0c77e', 0.7); dots(c, 7, -34, -42, 50, 14, '#a8742e', 2, 5); } });
  add('cooker', { cat: 'utensil', hi: 'प्रेशर कुकर', en: 'pressure cooker', e: '🍲', w: 200, s: 0.1, anim: 'steam', kw: ['कुकर', 'cooker', 'pressure cooker'], draw: c => {
    F(c, R(-44, -64, 88, 62, 10), '#c7cfd4', 8); S(c, E(0, -64, 46, 10), '#dfe5e8'); S(c, B([[-40, -68], [0, -86, 40, -68], [0, -74, -40, -68]]), '#b8c1c7');
    F(c, R(-6, -100, 12, 18, 3), BLACK, 2); tube(c, [[38, -70], [92, -78]], '#222', 10); tube(c, [[-40, -40], [-54, -40]], '#222', 7); HL(c, -26, -36, 5, 18, 0, 0.45); steam(c, 0, -102, 0.9); } });
  add('patila', { cat: 'utensil', hi: 'पतीला / देगची', en: 'cooking pot', e: '🍲', w: 120, s: 0.08, anim: 'steam', kw: ['पतीला', 'पतीली', 'देगची', 'भगोना', 'pot', 'pan'], draw: c => {
    F(c, B([[-50, -70], [50, -70], [46, -6, 36, -2], [-36, -2], [-46, -6, -50, -70]]), STEEL, 8); S(c, E(0, -72, 54, 11), '#eef2f4'); S(c, E(0, -72, 46, 8), '#e8c26a', 0.6);
    HL(c, -28, -36, 5, 20, 0, 0.5); line(c, -48, -58, 48, -58, STEEL_D, 0.7); steam(c, 0, -80); } });
  add('belan_chakla', { cat: 'utensil', hi: 'चकला-बेलन', en: 'rolling board & pin', e: '🫓', w: 180, s: 0.05, kw: ['बेलन', 'चकला', 'rolling pin'], draw: c => {
    [-50, 50].forEach(x => F(c, R(x - 8, -24, 16, 22, 3), WOOD_D, 2)); S(c, E(0, -34, 72, 24), WOOD_D); S(c, E(0, -40, 72, 24), '#c58a52'); S(c, E(-10, -42, 34, 12), '#f3e2bf', 0.7);
    c.save(); c.translate(10, -54); c.rotate(-0.18); F(c, R(-70, -7, 140, 14, 7), '#d6a26a', 3); F(c, R(-88, -4, 20, 8, 4), WOOD_D, 1); F(c, R(68, -4, 20, 8, 4), WOOD_D, 1); c.restore(); } });
  add('chulha', { cat: 'utensil', hi: 'चूल्हा (आग)', en: 'clay stove', e: '🔥', w: 150, s: 0.1, anim: 'flame', kw: ['चूल्हे', 'अंगीठी', 'stove', 'chulha'], draw: c => {
    F(c, B([[-64, 0], [-60, -70], [0, -84, 60, -70], [64, 0]]), '#b8743f', 8); S(c, B([[-26, 0], [-24, -38], [0, -54, 24, -38], [26, 0]]), '#2a1208');
    flame(c, -6, -4, 1.1, 1); flame(c, 8, -6, 0.8, 4); [[-50, -4, -14, -14], [50, -4, 14, -12]].forEach(([a, b2, x, y]) => tube(c, [[a, b2], [x, y]], '#6d4426', 7));
    S(c, E(0, -74, 50, 10), '#3b3b3b'); } });
  add('gas_stove', { cat: 'utensil', hi: 'गैस चूल्हा', en: 'gas stove', e: '🔥', w: 200, s: 0.07, anim: 'flame', kw: ['गैस', 'stove', 'gas stove'], draw: c => {
    F(c, R(-94, -40, 188, 38, 6), '#b0bcc4', 6); F(c, B([[-94, -40], [94, -40], [80, -60], [-80, -60]]), '#3a3f44', 3);
    [-46, 46].forEach((x, i) => { S(c, E(x, -51, 26, 6), '#222'); for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI, f = 1 + 0.25 * sin(T * 14 + k + i * 3); S(c, B([[x + cos(a) * 14 - 2, -52], [x + cos(a) * 16, -52 - 12 * f], [x + cos(a) * 14 + 2, -52]]), '#3d7bff', 0); } });
    [-60, -20, 20, 60].forEach(x => S(c, E(x, -20, 7, 7), '#222')); } });
  add('chammach', { cat: 'utensil', hi: 'चम्मच', en: 'spoon', e: '🥄', w: 60, s: 0.05, kw: ['spoon', 'चमचा'], draw: c => {
    c.save(); c.translate(0, -50); c.rotate(0.5); tube(c, [[0, 0], [0, 46]], STEEL, 7); F(c, E(0, -20, 13, 22), STEEL, 3); HL(c, -4, -24, 3, 9, 0, 0.6); c.restore(); } });
  add('karchhi', { cat: 'utensil', hi: 'करछी / कलछी', en: 'ladle', e: '🥄', w: 70, s: 0.07, kw: ['कलछी', 'करछुल', 'ladle'], draw: c => {
    c.save(); c.translate(0, -50); c.rotate(0.35); tube(c, [[0, -48], [0, 24]], STEEL, 6); F(c, B([[-18, 22], [-18, 46, 0, 48], [18, 46, 18, 22]]), STEEL, 3); S(c, E(0, 22, 18, 5), '#eef2f4'); c.restore(); } });
  add('ketli', { cat: 'utensil', hi: 'केतली', en: 'kettle', e: '🫖', w: 160, s: 0.08, anim: 'steam', kw: ['केतली', 'kettle', 'teapot'], draw: c => {
    tube(c, [[-30, -70], [-30, -96, 0, -98], [30, -96, 30, -70]], BLACK, 6); F(c, B([[40, -40], [70, -70], [74, -64], [48, -24]]), STEEL, 2);
    F(c, B([[-46, -2], [-54, -56, 0, -70], [54, -56, 46, -2]]), '#c9d2d8', 8); S(c, E(0, -66, 22, 6), '#dfe5e8'); F(c, E(0, -74, 7, 6), BLACK, 1); HL(c, -26, -32, 5, 16, 0.2, 0.5); steam(c, 74, -70, 0.7); } });
  add('chai_cup', { cat: 'utensil', hi: 'चाय का कप', en: 'tea cup', e: '☕', w: 120, s: 0.04, anim: 'steam', kw: ['चाय', 'कप', 'tea', 'cup', 'chai'], draw: c => {
    S(c, E(0, -10, 56, 12), '#f3f3f3'); c.lineWidth = 7 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.arc(36, -42, 14, -1.2, 1.3); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#fafafa'; c.stroke();
    F(c, B([[-36, -66], [36, -66], [30, -22, 0, -16], [-30, -22, -36, -66]]), '#fafafa', 5); S(c, E(0, -66, 36, 9), '#fafafa'); S(c, E(0, -66, 31, 7), '#b5713a', 0.6); line(c, -34, -54, 34, -54, '#d32f2f', 1.2); steam(c, 0, -74, 0.8); } });
  add('kulhad', { cat: 'utensil', hi: 'कुल्हड़', en: 'clay cup', e: '🍵', w: 80, s: 0.04, anim: 'steam', kw: ['कुल्हड़', 'kulhad'], draw: c => {
    F(c, B([[-34, -78], [34, -78], [24, -2], [-24, -2]]), CLAY, 5); S(c, E(0, -78, 34, 8), '#d98a56'); S(c, E(0, -78, 28, 6), '#b5713a', 0.6); steam(c, 0, -86, 0.8); } });
  add('balti', { cat: 'utensil', hi: 'बाल्टी', en: 'bucket', e: '🪣', w: 110, s: 0.08, kw: ['बाल्टी', 'bucket'], draw: (c, t, o) => { const col = (o && o.col) || '#2f80c9';
    c.lineWidth = 4 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.ellipse(0, -84, 46, 40, 0, PI, 2 * PI); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#bdbdbd'; c.stroke();
    F(c, B([[-48, -84], [48, -84], [36, -2], [-36, -2]]), col, 7); S(c, E(0, -84, 48, 10), shade(col, 0.15)); S(c, E(0, -84, 42, 7), '#8fd3ff', 0.6); line(c, -45, -70, 45, -70, shade(col, -0.35), 0.8); HL(c, -24, -40, 5, 20, 0.1, 0.35); } });
  add('mug', { cat: 'utensil', hi: 'मग', en: 'mug', e: '🫙', w: 100, s: 0.05, kw: ['mug', 'मग्गा'], draw: c => {
    c.lineWidth = 9 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.arc(32, -48, 20, -1.3, 1.3); c.stroke(); c.lineWidth = 9; c.strokeStyle = '#e53935'; c.stroke();
    F(c, B([[-34, -86], [34, -86], [30, -2], [-30, -2]]), '#e53935', 6); S(c, E(0, -86, 34, 8), '#ef6c6c'); HL(c, -16, -46, 4, 20, 0, 0.35); } });
  add('jug', { cat: 'utensil', hi: 'जग', en: 'jug', e: '🫗', w: 100, s: 0.08, kw: ['jug', 'जग'], draw: c => {
    c.lineWidth = 7 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.moveTo(24, -80); c.quadraticCurveTo(62, -76, 58, -46); c.quadraticCurveTo(54, -24, 28, -20); c.stroke(); c.lineWidth = 7; c.strokeStyle = STEEL; c.stroke();
    F(c, B([[-30, -90], [24, -90], [38, -100], [30, -74], [34, -6], [-34, -6], [-30, -90]]), STEEL, 6); HL(c, -14, -50, 4, 24, 0, 0.55); } });
  add('botal', { cat: 'utensil', hi: 'पानी की बोतल', en: 'water bottle', e: '🍶', w: 44, s: 0.08, kw: ['बोतल', 'bottle'], draw: c => {
    F(c, B([[-18, -70], [-8, -80], [8, -80], [18, -70], [18, -4], [-18, -4]]), '#9ed8f5', 4); F(c, R(-9, -96, 18, 16, 3), '#1e63b5', 2); F(c, R(-18, -50, 36, 20), '#1e88e5', 2); HL(c, -9, -62, 3, 10, 0, 0.6); } });
  add('handi', { cat: 'utensil', hi: 'हांडी', en: 'clay handi', e: '🍲', w: 120, s: 0.09, anim: 'steam', kw: ['हांडी', 'हंडिया', 'handi'], draw: c => {
    F(c, B([[-30, -70], [-62, -60, -56, -4, 0, -2], [56, -4, 62, -60, 30, -70]]), '#9c4a22', 8); const hb = B([[-30, -70], [-62, -60, -56, -4, 0, -2], [56, -4, 62, -60, 30, -70]]); clipDo(c, hb, () => { c.fillStyle = rgba('#1e1208', 0.55); c.fillRect(-70, -30, 140, 40); }); S(c, hb, null);
    S(c, E(0, -72, 34, 8), '#7a3818'); F(c, B([[-34, -72], [0, -94, 34, -72]]), '#b55a2c', 3); F(c, E(0, -92, 6, 5), '#7a3818', 1); steam(c, 0, -96, 0.8); } });
  add('tiffin', { cat: 'utensil', hi: 'टिफ़िन (डिब्बा)', en: 'tiffin box', e: '🍱', w: 70, s: 0.07, kw: ['टिफिन', 'डिब्बा', 'tiffin', 'lunch box'], draw: c => {
    for (let i = 0; i < 3; i++) F(c, R(-28, -28 - i * 26, 56, 24, 4), STEEL, 4); tube(c, [[-30, -80], [-30, -96], [30, -96], [30, -80]], STEEL_D, 4); F(c, R(-30, -84, 60, 6), STEEL_D, 1); } });

  // ===== घर का सामान (home & furniture) =====
  add('charpai', { cat: 'home', hi: 'चारपाई / खाट', en: 'charpai (cot)', e: '🛏️', w: 230, s: 0.16, kw: ['चारपाई', 'खाट', 'खटिया', 'cot', 'charpai'], draw: c => {
    const tl = [-96, -64], tr = [84, -64], br = [108, -40], bl = [-108, -40];
    [[-100, -64], [88, -64]].forEach(([x, y]) => F(c, R(x - 5, y, 10, 40), WOOD_D, 2));
    S(c, P([tl, tr, br, bl]), '#e7d7b4'); clipDo(c, P([tl, tr, br, bl]), () => { c.strokeStyle = '#b9a27a'; c.lineWidth = 2.4; for (let i = -30; i < 30; i++) { c.beginPath(); c.moveTo(i * 8, -70); c.lineTo(i * 8 + 34, -36); c.stroke(); c.beginPath(); c.moveTo(i * 8 + 34, -70); c.lineTo(i * 8, -36); c.stroke(); } });
    tube(c, [tl, tr], WOOD, 6); tube(c, [tr, br], WOOD, 6); tube(c, [bl, tl], WOOD, 6); tube(c, [bl, br], WOOD, 7);
    [[-110, -40], [104, -40]].forEach(([x, y]) => F(c, R(x - 6, y - 4, 12, 44, 3), WOOD, 2)); } });
  add('kursi', { cat: 'home', hi: 'कुर्सी (लकड़ी)', en: 'wooden chair', e: '🪑', w: 80, s: 0.15, kw: ['कुर्सी', 'chair'], draw: c => {
    [-22, 38].forEach(x => F(c, R(x - 3, -44, 6, 44, 2), WOOD_D, 1.5)); [[-30, -100, 8, 60], [22, -100, 8, 60]].forEach(([x, y, w, h]) => F(c, R(x, y, w, h, 2), WOOD_D, 2)); F(c, R(-30, -96, 60, 12, 3), WOOD, 2); F(c, R(-30, -78, 60, 8, 2), WOOD, 2);
    F(c, P([[-38, -50], [34, -50], [40, -40], [-32, -40]]), '#c58a52', 2); [-34, 32].forEach(x => F(c, R(x - 3.5, -40, 7, 40, 2), WOOD, 1.5)); } });
  add('plastic_kursi', { cat: 'home', hi: 'प्लास्टिक कुर्सी', en: 'plastic chair', e: '🪑', w: 84, s: 0.15, kw: ['प्लास्टिक की कुर्सी', 'plastic chair'], draw: (c, t, o) => { const col = (o && o.col) || '#f4f4f4';
    F(c, B([[-30, -100], [30, -100], [34, -52], [-34, -52]]), col, 4); S(c, R(-18, -92, 36, 6, 3), shade(col, -0.15), 0.5); S(c, R(-18, -80, 36, 6, 3), shade(col, -0.15), 0.5);
    F(c, B([[-40, -52], [40, -52], [44, -42], [-44, -42]]), col, 2); [[-40, 1], [40, -1]].forEach(([x, s]) => F(c, P([[x - 4 * s, -44], [x + 4 * s, -44], [x + 2 * s, 0], [x - 6 * s, 0]]), shade(col, -0.05), 1.5)); } });
  add('mez', { cat: 'home', hi: 'मेज़', en: 'table', e: '🪵', w: 170, s: 0.13, kw: ['मेज', 'टेबल', 'table'], draw: c => {
    [[-66, -60], [58, -60]].forEach(([x, y]) => F(c, R(x, y, 8, 60), WOOD_D, 1.5)); S(c, P([[-80, -78], [72, -78], [84, -64], [-72, -64]]), '#c58a52'); F(c, R(-80, -66, 164, 10), WOOD, 2);
    [[-76, -56], [72, -56]].forEach(([x, y]) => F(c, R(x, y, 10, 56, 2), WOOD, 1.5)); F(c, R(-66, -50, 138, 6), WOOD_D, 1); } });
  add('stool', { cat: 'home', hi: 'स्टूल / पीढ़ा', en: 'stool', e: '🪑', w: 80, s: 0.08, kw: ['स्टूल', 'पीढ़ा', 'पटरा', 'stool'], draw: c => {
    S(c, E(0, -92, 36, 8), '#c58a52'); F(c, R(-36, -92, 72, 8), WOOD, 2); [[-30, 0.08], [30, -0.08], [-12, 0.03], [12, -0.03]].forEach(([x, a], i) => { c.save(); c.translate(x, -84); c.rotate(a); F(c, R(-4, 0, 8, 84, 2), i > 1 ? WOOD_D : WOOD, 1.5); c.restore(); }); F(c, R(-30, -36, 60, 5), WOOD_D, 1); } });
  add('moodha', { cat: 'home', hi: 'मूढ़ा', en: 'cane stool', e: '🪑', w: 80, s: 0.09, kw: ['मूढ़ा', 'मोढ़ा'], draw: c => {
    const b = B([[-36, -90], [36, -90], [16, -46], [36, -2], [-36, -2], [-16, -46]]); F(c, b, '#d9b26a', 5); clipDo(c, b, () => { c.strokeStyle = rgba('#8a6430', 0.6); c.lineWidth = 1.6; for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(i * 8, -92); c.lineTo(-i * 8, 0); c.stroke(); } });
    S(c, E(0, -90, 36, 8), '#c9973e'); S(c, E(0, -2, 36, 6), null); } });
  add('palang', { cat: 'home', hi: 'पलंग / बिस्तर', en: 'bed', e: '🛏️', w: 240, s: 0.18, kw: ['बिस्तर', 'पलंग', 'bed'], draw: c => {
    F(c, R(-116, -100, 18, 100, 3), WOOD_D, 2); F(c, R(-114, -96, 14, 6), WOOD, 1); F(c, R(-104, -44, 220, 26, 3), WOOD, 3); F(c, R(102, -60, 14, 60, 3), WOOD_D, 2);
    F(c, R(-102, -62, 206, 20, 8), '#f2efe6', 3); F(c, B([[-30, -64], [104, -64], [104, -44], [-24, -44]]), '#4f8fd8', 3); clipDo(c, B([[-30, -64], [104, -64], [104, -44], [-24, -44]]), () => { for (let i = 0; i < 10; i++) S(c, E(-10 + i * 13, -54, 3, 3), '#ffe082', 0); });
    F(c, B([[-98, -66], [-96, -82, -60, -80], [-44, -78, -46, -64], [-70, -60, -98, -66]]), '#fff8e1', 3); [-110, 108].forEach(x => F(c, R(x - 6, -18, 12, 18, 2), WOOD_D, 1.5)); } });
  add('aaina', { cat: 'home', hi: 'आईना / शीशा', en: 'mirror', e: '🪞', w: 80, s: 0.16, kw: ['आईना', 'शीशा', 'दर्पण', 'mirror'], draw: c => {
    F(c, R(-6, -36, 12, 34), WOOD_D, 2); F(c, R(-26, -6, 52, 8, 3), WOOD, 2); F(c, E(0, -66, 34, 32), WOOD, 4); S(c, E(0, -66, 27, 25), '#bfe6f5', 0.8);
    clipDo(c, E(0, -66, 27, 25), () => { c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.moveTo(-20, -60); c.lineTo(-6, -90); c.lineTo(2, -90); c.lineTo(-14, -56); c.fill(); c.beginPath(); c.moveTo(0, -52); c.lineTo(12, -76); c.lineTo(16, -74); c.lineTo(4, -50); c.fill(); }); } });
  add('jhadu', { cat: 'home', hi: 'झाड़ू', en: 'broom', e: '🧹', w: 60, s: 0.16, kw: ['झाडू', 'broom'], draw: c => {
    c.save(); c.translate(0, 0); c.rotate(0.12); const b = B([[-6, -60], [6, -60], [24, -2], [-24, -2]]); F(c, b, '#d9b45a', 4); clipDo(c, b, () => { c.strokeStyle = rgba('#8a6a20', 0.7); c.lineWidth = 1.4; for (let i = -12; i <= 12; i++) { c.beginPath(); c.moveTo(i * 0.5, -60); c.lineTo(i * 2, 0); c.stroke(); } });
    F(c, B([[-6, -100], [6, -100], [7, -58], [-7, -58]]), '#c9973e', 2); F(c, R(-8, -68, 16, 7, 2), '#c62828', 1); F(c, R(-7, -88, 14, 5, 2), '#c62828', 1); c.restore(); } });
  add('table_pankha', { cat: 'home', hi: 'टेबल पंखा', en: 'table fan', e: '🌀', w: 100, s: 0.12, anim: 'spin', kw: ['पंखा', 'fan'], draw: c => {
    F(c, B([[-30, -2], [-26, -14], [26, -14], [30, -2]]), '#455a64', 3); F(c, R(-5, -52, 10, 40), '#607d8b', 2); S(c, E(0, -66, 40, 40), 'rgba(207,216,220,0.5)', 0);
    c.save(); c.translate(0, -66); const a = T * 25; for (let i = 0; i < 3; i++) { c.save(); c.rotate(a + i * 2 * PI / 3); S(c, E(0, -19, 10, 19), 'rgba(41,182,246,0.85)', 0.8); c.restore(); } c.restore();
    c.strokeStyle = INK; c.lineWidth = LW; c.beginPath(); c.arc(0, -66, 40, 0, 2 * PI); c.stroke(); c.lineWidth = LW * 0.5; for (let i = 0; i < 12; i++) { const an = i * PI / 6; c.beginPath(); c.moveTo(0, -66); c.lineTo(cos(an) * 40, -66 + sin(an) * 40); c.stroke(); } F(c, E(0, -66, 8, 8), '#37474f', 1); } });
  add('chhat_pankha', { cat: 'home', hi: 'छत का पंखा', en: 'ceiling fan', e: '🌀', w: 200, s: 0.1, anim: 'spin', shadow: false, kw: ['छत का पंखा', 'ceiling fan'], draw: c => {
    F(c, R(-4, -100, 8, 60), '#795548', 1.5); F(c, B([[-16, -44], [16, -44], [20, -28], [-20, -28]]), '#8d6e63', 2); const a = T * 6;
    c.save(); c.translate(0, -36); c.scale(1, 0.24); for (let i = 0; i < 3; i++) { c.save(); c.rotate(a + i * 2 * PI / 3); F(c, E(52, 0, 44, 13), '#a1887f', 3, 0.7); c.restore(); } c.restore();
    F(c, E(0, -36, 18, 7), '#6d4c41', 1.5); } });
  add('tv', { cat: 'home', hi: 'टीवी', en: 'TV', e: '📺', w: 150, s: 0.13, kw: ['टीवी', 'टेलीविज़न', 'television', 'tv'], draw: c => {
    F(c, B([[-30, 0], [-12, -16], [12, -16], [30, 0]]), '#333', 2); F(c, R(-70, -98, 140, 84, 6), '#222', 4); const g = c.createLinearGradient(0, -90, 0, -22); g.addColorStop(0, '#5ec8ff'); g.addColorStop(1, '#ffe08a'); S(c, R(-62, -90, 124, 68, 3), g, 0.6);
    clipDo(c, R(-62, -90, 124, 68), () => { S(c, E(20, -72, 10, 10), '#ffcf3a', 0); c.fillStyle = '#5aa33a'; c.beginPath(); c.moveTo(-62, -22); c.quadraticCurveTo(-20, -50, 20, -34); c.quadraticCurveTo(44, -28, 62, -40); c.lineTo(62, -22); c.fill(); HL(c, -40, -80, 18, 5, -0.4, 0.3); }); } });
  add('ghadi', { cat: 'home', hi: 'दीवार घड़ी', en: 'wall clock', e: '🕰️', w: 100, s: 0.08, anim: 'tick', shadow: false, kw: ['घड़ी', 'clock', 'time'], draw: c => {
    F(c, E(0, -50, 48, 48), '#8d5a2b', 4); S(c, E(0, -50, 40, 40), '#fffdf4', 0.8); for (let i = 0; i < 12; i++) { const a = i * PI / 6; line(c, cos(a) * 34, -50 + sin(a) * 34, cos(a) * 38, -50 + sin(a) * 38, INK, i % 3 ? 0.6 : 1.2); }
    const m = T * 0.6, h = m / 12 + 1.2; tube(c, [[0, -50], [sin(h) * 20, -50 - cos(h) * 20]], INK, 3); tube(c, [[0, -50], [sin(m) * 30, -50 - cos(m) * 30]], INK, 2); line(c, 0, -50, sin(T * 6.28) * 32, -50 - cos(T * 6.28) * 32, '#d32f2f', 0.7); S(c, E(0, -50, 3, 3), '#d32f2f', 0); } });
  add('almari', { cat: 'home', hi: 'अलमारी', en: 'steel almirah', e: '🗄️', w: 110, s: 0.24, kw: ['अलमारी', 'almirah', 'cupboard'], draw: c => {
    F(c, R(-52, -100, 104, 96, 3), '#8fa3ad', 6); line(c, 0, -98, 0, -6, INK, 1); F(c, R(-6, -62, 4, 16, 1), '#ddd', 0.8); F(c, R(2, -62, 4, 16, 1), '#ddd', 0.8); [-40, 40].forEach(x => F(c, R(x - 6, -6, 12, 6), '#546e7a', 1)); HL(c, -30, -60, 4, 30, 0, 0.3); } });
  add('sandook', { cat: 'home', hi: 'संदूक', en: 'trunk / chest', e: '🧳', w: 150, s: 0.1, kw: ['संदूक', 'बक्सा', 'पेटी', 'trunk', 'chest'], draw: c => {
    F(c, R(-70, -60, 140, 58, 4), '#3a6ea5', 6); F(c, B([[-70, -60], [-70, -84, -50, -90], [50, -90], [70, -84, 70, -60]]), '#4a7fb8', 4); [-46, 46].forEach(x => F(c, R(x - 6, -90, 12, 88), '#c9a227', 1.5));
    F(c, R(-10, -66, 20, 18, 3), '#e8c233', 1.5); S(c, E(0, -56, 3, 3), INK, 0); } });
  add('khazana', { cat: 'home', hi: 'ख़ज़ाना', en: 'treasure chest', e: '💰', w: 150, top: 106, s: 0.11, kw: ['खजाना', 'ख़ज़ाना', 'treasure', 'सोने के सिक्के', 'gold'], draw: c => {
    glow(c, 0, -64, 80, '255,215,80', 0.5); F(c, B([[-64, -68], [-62, -104, -20, -106], [-20, -92], [-56, -92, -64, -68]]), '#7b4a24', 3);
    for (let i = 0; i < 12; i++) S(c, E(-48 + (i % 6) * 19, -66 - Math.floor(i / 6) * 9, 9, 6), i % 3 ? '#ffd23f' : '#ffb300', 0.6); S(c, P([[-6, -88], [6, -100], [18, -88], [6, -78]]), '#e53935', 0.8);
    F(c, R(-66, -66, 132, 64, 4), '#8d5a2b', 5); [-44, 44].forEach(x => F(c, R(x - 6, -66, 12, 64), '#c9a227', 1.5)); F(c, R(-10, -60, 20, 18, 3), '#e8c233', 1.5); } });
  add('lalten', { cat: 'home', hi: 'लालटेन', en: 'lantern', e: '🏮', w: 70, s: 0.09, anim: 'flame', kw: ['लालटेन', 'लैंप', 'lantern', 'lamp'], draw: c => {
    glow(c, 0, -46, 70 * (0.95 + 0.05 * sin(T * 11)), '255,200,90', 0.55); c.lineWidth = 3 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.arc(0, -84, 18, PI, 2 * PI); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#555'; c.stroke();
    F(c, R(-26, -16, 52, 14, 3), '#c62828', 3); S(c, E(0, -46, 20, 30), 'rgba(255,240,190,0.75)'); flame(c, 0, -30, 0.7, 2); F(c, B([[-22, -74], [22, -74], [14, -86], [-14, -86]]), '#c62828', 2); [-22, 22].forEach(x => tube(c, [[x, -18], [x, -74]], '#444', 3)); } });
  add('diya', { cat: 'home', hi: 'दीया', en: 'oil lamp (diya)', e: '🪔', w: 100, s: 0.04, anim: 'flame', kw: ['दिया', 'दीपक', 'दीये', 'दिवाली', 'diya', 'diwali'], draw: c => {
    F(c, B([[-46, -40], [-40, -2, 0, -2], [40, -2, 50, -40], [56, -48], [20, -36, -46, -40]]), '#c8693a', 5); S(c, E(0, -40, 40, 8), '#8a3f1b'); flame(c, 44, -44, 1.3, 1); } });
  add('mombatti', { cat: 'home', hi: 'मोमबत्ती', en: 'candle', e: '🕯️', w: 50, s: 0.05, anim: 'flame', kw: ['मोमबत्ती', 'candle'], draw: c => {
    F(c, R(-14, -62, 28, 60, 3), '#fff4d6', 3); S(c, E(0, -62, 14, 4), '#fffaf0'); line(c, 0, -62, 0, -70, INK, 1); flame(c, 0, -68, 0.8, 3); } });
  add('bulb', { cat: 'home', hi: 'बल्ब', en: 'light bulb', e: '💡', w: 50, s: 0.1, shadow: false, kw: ['बल्ब', 'bulb'], draw: c => {
    line(c, 0, -100, 0, -60, INK, 1.2); F(c, R(-8, -62, 16, 12, 2), '#9e9e9e', 2); glow(c, 0, -34, 60, '255,236,150', 0.6); S(c, B([[-8, -50], [-22, -40, -20, -24], [-16, -6, 0, -6], [16, -6, 20, -24], [22, -40, 8, -50]]), '#fff59d'); } });
  add('chatai', { cat: 'home', hi: 'चटाई', en: 'woven mat', e: '🟫', w: 220, s: 0.05, kw: ['चटाई', 'दरी', 'mat'], draw: c => {
    const b = P([[-90, -40], [90, -40], [110, -2], [-110, -2]]); F(c, b, '#d9b26a', 0); clipDo(c, b, () => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#c99a48' : '#e2c27e'; c.fillRect(-120, -40 + i * 3.5, 240, 3.5); } c.strokeStyle = rgba('#c62828', 0.7); c.lineWidth = 4; [-24, -16].forEach(y => { c.beginPath(); c.moveTo(-120, y); c.lineTo(120, y); c.stroke(); }); }); S(c, b, null); } });
  add('radio', { cat: 'home', hi: 'रेडियो', en: 'radio', e: '📻', w: 120, s: 0.06, kw: ['रेडियो', 'radio'], draw: c => {
    line(c, 30, -60, 54, -100, '#777', 1.2); F(c, R(-54, -62, 108, 60, 8), '#8d5a2b', 5); S(c, E(-22, -32, 20, 20), '#3e2723', 0.8); clipDo(c, E(-22, -32, 20, 20), () => { for (let i = -20; i < 20; i += 5) line(c, -44, -32 + i, 0, -32 + i, '#6d4c41', 0.5); }); F(c, R(8, -50, 38, 14, 2), '#ffe082', 1); [14, 34].forEach(x => S(c, E(x, -20, 6, 6), '#222')); } });
  add('rangoli', { cat: 'home', hi: 'रंगोली', en: 'rangoli', e: '🌸', w: 200, s: 0.05, shadow: false, kw: ['रंगोली', 'rangoli'], draw: c => {
    c.save(); c.translate(0, -26); c.scale(1, 0.28); const cols = ['#e53935', '#ffb300', '#43a047', '#1e88e5', '#8e24aa'];
    for (let r = 4; r >= 0; r--) { for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * PI / 4 + r * 0.2); S(c, E(0, -(r + 1) * 17, 10 + r * 2, 16 + r * 3), cols[(r + i) % 5], 1.6); c.restore(); } } S(c, E(0, 0, 14, 14), '#fff', 1.6); c.restore(); } });

  // ===== पढ़ाई / दफ़्तर (school & office) =====
  add('kitab', { cat: 'study', hi: 'किताबें', en: 'books', e: '📚', w: 110, s: 0.07, kw: ['किताब', 'पुस्तक', 'book', 'books'], draw: c => {
    [['#c62828', -2, 0], ['#1565c0', 4, 1], ['#2e7d32', -4, 2]].forEach(([col, dx, i]) => { const y = -2 - i * 26; F(c, R(-48 + dx, y - 24, 96, 24, 3), col, 3); S(c, R(-44 + dx, y - 20, 86, 16), '#fffdf4', 0.5); line(c, -40 + dx, y - 12, 38 + dx, y - 12, rgba('#000000', 0.15), 0.5); F(c, R(-48 + dx, y - 24, 12, 24, 2), shade(col, -0.2), 1); }); } });
  add('khuli_kitab', { cat: 'study', hi: 'खुली किताब', en: 'open book', e: '📖', w: 170, s: 0.06, kw: ['पढ़', 'पढ़ाई', 'open book'], draw: c => {
    F(c, B([[0, -14], [-40, -30, -80, -20], [-80, -66], [-40, -76, 0, -60]]), '#fffdf4', 3); F(c, B([[0, -14], [40, -30, 80, -20], [80, -66], [40, -76, 0, -60]]), '#fffaf0', 3);
    for (let i = 0; i < 5; i++) { line(c, -70, -60 + i * 8, -10, -54 + i * 8 - 4, rgba('#555555', 0.5), 0.5); line(c, 10, -54 + i * 8 - 4, 70, -60 + i * 8, rgba('#555555', 0.5), 0.5); }
    S(c, B([[-82, -18], [-40, -28, 0, -10], [40, -28, 82, -18], [82, -14], [40, -22, 0, -6], [-40, -22, -82, -14]]), '#8d1d1d', 1); } });
  add('slate', { cat: 'study', hi: 'स्लेट / पट्टी', en: 'slate', e: '🖍️', w: 130, s: 0.07, kw: ['स्लेट', 'पट्टी', 'slate'], draw: c => {
    F(c, R(-60, -96, 120, 92, 6), '#a86b3c', 4); S(c, R(-50, -86, 100, 72, 3), '#2b3a35', 0.7); text(c, 'क ख ग', 0, -60, 22, '#f0f0e6'); text(c, '१ २ ३', 0, -32, 18, '#f0f0e6'); } });
  add('basta', { cat: 'study', hi: 'स्कूल बैग / बस्ता', en: 'school bag', e: '🎒', w: 100, s: 0.08, kw: ['बस्ता', 'बैग', 'school bag', 'backpack'], draw: (c, t, o) => { const col = (o && o.col) || '#e53935';
    c.lineWidth = 6 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.arc(0, -84, 14, PI, 2 * PI); c.stroke(); c.lineWidth = 6; c.strokeStyle = shade(col, -0.3); c.stroke();
    F(c, R(-40, -88, 80, 86, 16), col, 7); F(c, R(-30, -40, 60, 32, 8), shade(col, 0.15), 3); line(c, -24, -32, 24, -32, '#ffd54f', 1); F(c, B([[-40, -88], [40, -88], [40, -62], [0, -54], [-40, -62]]), shade(col, -0.1), 3); S(c, E(0, -56, 4, 4), '#ffd54f', 0.8); } });
  add('pencil', { cat: 'study', hi: 'पेंसिल', en: 'pencil', e: '✏️', w: 70, s: 0.06, kw: ['पेंसिल', 'कलम', 'पेन', 'pencil', 'pen'], draw: c => {
    c.save(); c.translate(0, -50); c.rotate(0.6); F(c, R(-6, -40, 12, 70), '#ffca28', 2); F(c, R(-6, -48, 12, 9, 2), '#f48fb1', 1.5); F(c, R(-6, -40, 12, 5), '#bdbdbd', 1); S(c, P([[-6, 30], [6, 30], [0, 46]]), '#f3d7a7'); S(c, P([[-2, 40], [2, 40], [0, 46]]), INK, 0); c.restore(); } });
  add('copy', { cat: 'study', hi: 'कॉपी', en: 'notebook', e: '📓', w: 80, s: 0.06, kw: ['कॉपी', 'notebook'], draw: c => {
    F(c, R(-34, -96, 68, 94, 3), '#26a69a', 4); S(c, R(-18, -76, 40, 22, 2), '#fff', 0.7); for (let i = 0; i < 9; i++) S(c, E(-34, -88 + i * 10, 3, 3), '#eee', 0.5); } });
  add('mobile', { cat: 'study', hi: 'मोबाइल फ़ोन', en: 'mobile phone', e: '📱', w: 56, s: 0.06, kw: ['मोबाइल', 'फ़ोन', 'फोन', 'mobile', 'phone'], draw: c => {
    F(c, R(-24, -98, 48, 96, 8), '#263238', 4); const g = c.createLinearGradient(0, -90, 0, -14); g.addColorStop(0, '#4fc3f7'); g.addColorStop(1, '#7e57c2'); S(c, R(-19, -88, 38, 74, 3), g, 0.5);
    for (let i = 0; i < 6; i++) S(c, R(-14 + (i % 3) * 11, -80 + Math.floor(i / 3) * 12, 7, 7, 2), ['#ffca28', '#66bb6a', '#ef5350'][i % 3], 0); S(c, E(0, -8, 3, 3), '#90a4ae', 0); } });
  add('laptop', { cat: 'study', hi: 'लैपटॉप', en: 'laptop', e: '💻', w: 160, s: 0.08, kw: ['लैपटॉप', 'कंप्यूटर', 'computer', 'laptop'], draw: c => {
    F(c, B([[-56, -96], [56, -96], [56, -30], [-56, -30]]), '#37474f', 4); S(c, R(-48, -88, 96, 52), '#90caf9', 0.6); [0, 1, 2].forEach(i => S(c, R(-40, -80 + i * 14, 50 - i * 10, 6), '#e3f2fd', 0));
    F(c, P([[-62, -30], [62, -30], [78, -4], [-78, -4]]), '#b0bec5', 3); S(c, P([[-14, -12], [14, -12], [16, -6], [-16, -6]]), '#90a4ae', 0.5); } });
  add('akhbar', { cat: 'study', hi: 'अख़बार', en: 'newspaper', e: '📰', w: 110, s: 0.07, kw: ['अखबार', 'अख़बार', 'समाचार', 'newspaper'], draw: c => {
    F(c, P([[-48, -96], [44, -92], [48, -4], [-44, -8]]), '#f2efe4', 3); text(c, 'समाचार', 0, -82, 15); S(c, R(-36, -70, 34, 26), '#b0bec5', 0.5); for (let i = 0; i < 6; i++) line(c, 4, -68 + i * 5, 38, -68 + i * 5, rgba('#555555', 0.5), 0.5); for (let i = 0; i < 6; i++) line(c, -36, -38 + i * 5, 38, -38 + i * 5, rgba('#555555', 0.5), 0.5); } });
  add('globe', { cat: 'study', hi: 'ग्लोब', en: 'globe', e: '🌍', w: 90, s: 0.08, kw: ['ग्लोब', 'globe'], draw: c => {
    F(c, B([[-26, 0], [-20, -10], [20, -10], [26, 0]]), WOOD_D, 2); tube(c, [[0, -10], [0, -22]], WOOD_D, 5); c.lineWidth = 4 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.arc(0, -58, 40, 0.6, PI + 2.2); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#c9a227'; c.stroke();
    const b = E(0, -58, 34, 34); S(c, b, '#4fa3e0'); clipDo(c, b, () => { S(c, Bl([[-20, -80], [0, -84], [6, -66], [-6, -50], [-24, -60]]), '#66bb6a', 0); S(c, Bl([[8, -50], [26, -56], [30, -36], [14, -28]]), '#66bb6a', 0); }); S(c, b, null); } });
  add('chitthi', { cat: 'study', hi: 'चिट्ठी / लिफ़ाफ़ा', en: 'letter', e: '✉️', w: 130, s: 0.05, kw: ['चिट्ठी', 'पत्र', 'लिफाफा', 'letter'], draw: c => {
    F(c, R(-60, -80, 120, 76, 4), '#fff3d6', 4); S(c, P([[-60, -80], [0, -36], [60, -80]]), null); line(c, -60, -4, -14, -44, INK, 0.7); line(c, 60, -4, 14, -44, INK, 0.7); F(c, R(34, -74, 18, 20), '#e53935', 1); } });

  // ===== गाँव / बाहर / कहानी का सामान (village, outdoor & story props) =====
  add('cycle', { cat: 'outdoor', hi: 'साइकिल', en: 'bicycle', e: '🚲', w: 190, s: 0.17, kw: ['साइकिल', 'सायकिल', 'bicycle', 'cycle'], draw: (c, t, o) => { const col = (o && o.col) || '#1e3a8a', rot = o && o.roll ? -T * 4 : 0;
    wheel(c, -60, -34, 32, '#444', 12, rot); wheel(c, 62, -34, 32, '#444', 12, rot);
    tube(c, [[-60, -34], [-6, -34], [-22, -76], [-60, -34]], col, 6); tube(c, [[-6, -34], [46, -78], [-22, -76]], col, 6); tube(c, [[46, -78], [62, -34]], col, 6); tube(c, [[46, -78], [40, -92], [56, -96]], '#555', 4);
    F(c, B([[-38, -82], [-8, -84], [-10, -78], [-34, -76]]), '#222', 1.5); F(c, E(-6, -34, 7, 7), '#777', 1); tube(c, [[-6, -34], [2, -22]], '#555', 3); } });
  add('bailgadi', { cat: 'outdoor', hi: 'बैलगाड़ी', en: 'bullock cart', e: '🛒', w: 250, top: 112, s: 0.24, kw: ['बैलगाड़ी', 'बैल गाड़ी', 'गाड़ी', 'bullock cart', 'cart'], draw: c => {
    tube(c, [[10, -54], [122, -48]], WOOD_D, 7); tube(c, [[110, -56], [118, -36]], WOOD_D, 5);
    F(c, P([[-110, -86], [40, -86], [40, -52], [-110, -52]]), '#c58a52', 4); for (let i = 0; i < 8; i++) line(c, -104 + i * 20, -86, -104 + i * 20, -52, rgba('#5d3a1e', 0.6), 0.7);
    [[-110, -110], [40, -110]].forEach(([x]) => F(c, R(x - 4, -110, 8, 26), WOOD_D, 1.5)); tube(c, [[-110, -104], [40, -104]], WOOD_D, 4); wheel(c, -40, -48, 46, '#8d5a2b', 12); } });
  add('thela', { cat: 'outdoor', hi: 'ठेला (सब्ज़ी)', en: 'vegetable cart', e: '🛒', w: 220, top: 132, s: 0.26, kw: ['ठेला', 'ठेले', 'रेहड़ी', 'cart', 'thela'], draw: c => {
    tube(c, [[-90, -58], [-112, -52]], WOOD_D, 6); wheel(c, -54, -30, 28, '#555', 10); wheel(c, 56, -30, 28, '#555', 10);
    mini(c, 'aloo', -70, -60, 20); mini(c, 'tamatar', -40, -60, 22); mini(c, 'tamatar', -24, -62, 20); mini(c, 'gobhi', 4, -60, 30); mini(c, 'baingan', 34, -60, 28, 0.4); mini(c, 'pyaz', 58, -60, 22); mini(c, 'kela', 82, -60, 30, 0.4);
    F(c, R(-96, -62, 192, 20, 3), '#b27a48', 3); for (let i = 1; i < 6; i++) line(c, -96 + i * 32, -60, -96 + i * 32, -44, rgba('#4a2c14', 0.6), 0.7);
    tube(c, [[-90, -62], [-90, -120]], WOOD_D, 4); tube(c, [[90, -62], [90, -120]], WOOD_D, 4); S(c, P([[-104, -118], [104, -118], [92, -132], [-92, -132]]), '#d32f2f'); } });
  add('auto', { cat: 'outdoor', hi: 'ऑटो रिक्शा', en: 'auto rickshaw', e: '🛺', w: 170, s: 0.2, kw: ['ऑटो', 'रिक्शा', 'auto', 'rickshaw'], draw: c => {
    F(c, B([[-70, -20], [-74, -84], [-60, -100], [40, -100], [64, -80], [78, -40], [76, -20]]), '#2e7d32', 6); F(c, B([[-70, -20], [-70, -58], [76, -58], [78, -40], [76, -20]]), '#fdd835', 5);
    S(c, P([[10, -94], [38, -94], [60, -76], [60, -62], [10, -62]]), '#b3e5fc', 0.8); S(c, R(-62, -92, 60, 30, 4), '#1b1b1b', 0.8); wheel(c, -40, -18, 18, '#333', 8); wheel(c, 58, -18, 18, '#333', 8); S(c, E(76, -46, 5, 6), '#fff59d'); } });
  add('tokri', { cat: 'outdoor', hi: 'टोकरी', en: 'basket', e: '🧺', w: 130, s: 0.08, kw: ['टोकरी', 'डलिया', 'basket'], draw: c => basket(c, 120, 70) });
  add('bora', { cat: 'outdoor', hi: 'बोरा (अनाज)', en: 'sack', e: '🛍️', w: 100, s: 0.1, kw: ['बोरा', 'बोरी', 'अनाज', 'गेहूँ', 'sack', 'grain'], draw: c => {
    const b = B([[-14, -84], [-46, -70, -50, -10, -36, -2], [36, -2], [50, -10, 46, -70, 14, -84]]); F(c, b, '#d8c08a', 8);
    clipDo(c, b, () => { c.strokeStyle = rgba('#8a7340', 0.4); c.lineWidth = 1; for (let i = -60; i < 60; i += 5) { c.beginPath(); c.moveTo(i, -90); c.lineTo(i + 8, 0); c.stroke(); } }); S(c, b, null);
    S(c, P([[-14, -84], [-22, -100], [0, -92], [22, -100], [14, -84]]), '#d8c08a'); tube(c, [[-16, -86], [16, -86]], '#8a5a32', 3); text(c, 'अनाज', 0, -40, 16, '#2f6e1e'); } });
  add('jhola', { cat: 'outdoor', hi: 'झोला (थैला)', en: 'cloth bag', e: '👜', w: 90, s: 0.08, kw: ['झोला', 'थैला', 'bag'], draw: c => {
    c.lineWidth = 5 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.moveTo(-26, -66); c.quadraticCurveTo(0, -110, 26, -66); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#a1887f'; c.stroke();
    F(c, B([[-36, -66], [36, -66], [40, -4], [-40, -4]]), '#c19a6b', 6); S(c, E(0, -36, 12, 12), null, 0.8); S(c, E(0, -36, 4, 4), '#e53935', 0); } });
  add('paise', { cat: 'outdoor', hi: 'पैसे (नोट)', en: 'money (notes)', e: '💵', w: 140, s: 0.05, kw: ['पैसे', 'पैसा', 'रुपये', 'रुपया', 'नोट', 'money', 'cash'], draw: c => {
    [0, 1, 2].forEach(i => { c.save(); c.translate(i * 6 - 6, -14 - i * 14); c.rotate(-0.05 + i * 0.06); F(c, R(-60, -14, 120, 30, 3), '#9fd39a', 3); S(c, R(-50, -8, 100, 18, 2), null, 0.5); text(c, '₹', 0, 1, 18, '#2e7d32'); S(c, E(-34, 1, 6, 6), '#c8e6c9', 0.4); c.restore(); }); } });
  add('sikke', { cat: 'outdoor', hi: 'सिक्के', en: 'coins', e: '🪙', w: 110, s: 0.05, kw: ['सिक्का', 'सिक्के', 'coins', 'coin'], draw: c => {
    for (let i = 0; i < 5; i++) { S(c, E(-22, -8 - i * 9, 22, 7), '#c9971a'); S(c, E(-22, -12 - i * 9, 22, 7), '#f5c542'); }
    for (let i = 0; i < 3; i++) { S(c, E(24, -8 - i * 9, 22, 7), '#c9971a'); S(c, E(24, -12 - i * 9, 22, 7), '#f5c542'); } F(c, E(4, -72, 18, 18), '#f5c542', 3); text(c, '₹', 4, -72, 18, '#8f6510'); } });
  add('gullak', { cat: 'outdoor', hi: 'गुल्लक', en: 'piggy bank (gullak)', e: '🏺', w: 96, s: 0.07, kw: ['गुल्लक', 'piggy bank'], draw: c => {
    F(c, Bl([[0, -92], [32, -84], [46, -46], [32, -6], [0, -2], [-32, -6], [-46, -46], [-32, -84]]), '#c8693a', 8); F(c, E(0, -94, 10, 6), '#b55a2c', 2); S(c, R(-14, -70, 28, 5, 2), '#3a1a0c', 0); line(c, -40, -40, 40, -40, rgba('#f5e1c0', 0.9), 1.2); HL(c, -20, -56, 5, 12, 0.3, 0.35); } });
  add('ped', { cat: 'outdoor', hi: 'पेड़ (नीम)', en: 'tree', e: '🌳', w: 180, s: 0.55, anim: 'sway', kw: ['पेड़', 'पेड़ों', 'नीम', 'पीपल', 'tree'], draw: c => {
    F(c, B([[-14, 0], [-10, -40], [-34, -62], [-28, -66], [-4, -50], [0, -64], [8, -50], [30, -66], [36, -60], [12, -40], [14, 0]]), '#7a4a26', 3);
    const cl = [[-50, -66, 34], [50, -66, 34], [-28, -84, 38], [28, -86, 38], [0, -70, 36], [0, -96, 26], [-60, -50, 22], [60, -50, 22]];
    cl.forEach(([x, y, r], i) => F(c, E(x, y, r, r * 0.82), ['#2f7d32', '#3c9440', '#348a38'][i % 3], r * 0.18, 0.9)); for (let i = 0; i < 6; i++) HL(c, (hash(i) - 0.5) * 100, -90 + hash(i * 3) * 30, 9, 6, 0, 0.12); } });
  add('aam_ped', { cat: 'outdoor', hi: 'आम का पेड़', en: 'mango tree', e: '🌳', w: 180, s: 0.55, anim: 'sway', kw: ['आम का पेड़', 'आम के पेड़', 'आम के पेड़ों', 'आम के बाग', 'बगीचा', 'बाग', 'mango tree', 'orchard'], draw: (c, t) => { LIB.ped.draw(c, t, {});
    [[-40, -60], [30, -70], [-10, -82], [52, -52], [-58, -46], [10, -56]].forEach(([x, y]) => { F(c, E(x, y, 6, 8, 0.3), '#f6b21b', 1.5, 0.8); }); } });
  add('nariyal_ped', { cat: 'outdoor', hi: 'नारियल का पेड़', en: 'coconut palm', e: '🌴', w: 160, s: 0.6, anim: 'sway', kw: ['नारियल का पेड़', 'नारियल के पेड़', 'ताड़', 'palm', 'coconut tree'], draw: c => {
    tube(c, [[0, 0], [14, -50, 6, -86]], '#a1887f', 10); for (let i = 0; i < 9; i++) line(c, 4 + i * 0.6, -8 - i * 9, 14 - i * 0.6, -8 - i * 9, rgba('#5d4037', 0.6), 0.6);
    for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.48; c.save(); c.translate(6, -88); c.rotate(a); F(c, B([[0, -4], [36, -16, 70, 14], [36, 0, 0, 4]]), i % 2 ? '#2f7d32' : '#3c9440', 3); c.restore(); }
    [[-2, -84], [12, -84], [5, -80]].forEach(([x, y]) => F(c, E(x, y, 6, 6), '#6b8e23', 1.5, 0.8)); } });
  add('gamla', { cat: 'outdoor', hi: 'गमला (पौधा)', en: 'plant pot', e: '🪴', w: 90, s: 0.1, anim: 'sway', kw: ['गमला', 'पौधा', 'plant', 'pot plant'], draw: c => {
    for (let i = 0; i < 7; i++) leaf(c, 0, -46, 44 + (i % 2) * 10, -PI / 2 + (i - 3) * 0.34, i % 2 ? '#3f9a3f' : '#2f7d32', 0.34);
    F(c, P([[-30, -46], [30, -46], [22, -2], [-22, -2]]), '#c46a35', 4); F(c, R(-36, -54, 72, 12, 2), '#b35c2c', 2); } });
  add('tulsi', { cat: 'outdoor', hi: 'तुलसी चौरा', en: 'tulsi planter', e: '🌿', w: 90, s: 0.14, kw: ['तुलसी', 'tulsi'], draw: c => {
    for (let i = 0; i < 11; i++) leaf(c, 0, -62, 22 + (i % 3) * 8, -PI / 2 + (i - 5) * 0.24, i % 2 ? '#3f9a3f' : '#2a7a2e', 0.4);
    F(c, R(-30, -64, 60, 62, 2), '#f0e0c0', 4); F(c, R(-36, -70, 72, 10, 2), '#e0c9a0', 2); S(c, R(-14, -46, 28, 24, 3), '#e46b2c', 0.7); text(c, 'ॐ', 0, -34, 16, '#fff'); } });
  add('kuan', { cat: 'outdoor', hi: 'कुआँ', en: 'well', e: '⛲', w: 170, s: 0.3, kw: ['कुआँ', 'कुंआ', 'कुएँ', 'well'], draw: c => {
    [-60, 60].forEach(x => F(c, R(x - 5, -100, 10, 64), WOOD_D, 2)); tube(c, [[-66, -96], [66, -96]], WOOD, 6); F(c, E(0, -96, 9, 9), '#8d6e63', 1.5); line(c, 8, -96, 8, -60, '#cdb48a', 1.2); F(c, B([[0, -60], [16, -60], [14, -46], [2, -46]]), '#9e9e9e', 2);
    S(c, E(0, -38, 70, 14), '#9e9e9e'); S(c, E(0, -38, 56, 9), '#1e2a30', 0.7); F(c, B([[-70, -38], [70, -38], [70, -2], [-70, -2]]), '#a8a8a8', 6);
    clipDo(c, R(-70, -38, 140, 36), () => { for (let r = 0; r < 3; r++) for (let i = -4; i < 5; i++) S(c, R(i * 28 + (r % 2) * 14 - 14, -36 + r * 12, 28, 12), null, 0.5); }); S(c, R(-70, -38, 140, 36), null); } });
  add('handpump', { cat: 'outdoor', hi: 'हैंडपंप / नल', en: 'hand pump', e: '🚰', w: 120, s: 0.2, kw: ['हैंडपंप', 'हैंड पंप', 'नल', 'चापाकल', 'hand pump', 'tap'], draw: (c, t, o) => { const a = o && o.pump ? sin(T * 4) * 0.25 : 0;
    F(c, R(-50, -10, 100, 10, 2), '#9e9e9e', 2); F(c, R(-12, -90, 24, 80, 4), '#3f6c80', 4); F(c, B([[12, -70], [46, -60], [46, -52], [12, -58]]), '#3f6c80', 2);
    c.save(); c.translate(-10, -86); c.rotate(-0.35 + a); tube(c, [[0, 0], [-64, 0]], '#3f6c80', 7); c.restore(); F(c, R(-16, -98, 32, 10, 3), '#2f5566', 2); S(c, E(46, -48, 3, 4 + 2 * sin(T * 8)), 'rgba(110,190,240,0.9)', 0); } });
  add('chhata', { cat: 'outdoor', hi: 'छाता', en: 'umbrella', e: '☂️', w: 150, s: 0.14, kw: ['छाता', 'छतरी', 'umbrella'], draw: (c, t, o) => { const col = (o && o.col) || '#283593';
    tube(c, [[0, -78], [0, -14], [0, -2, 12, -6]], '#5d4037', 4); const b = B([[-70, -70], [-60, -116, 0, -118], [60, -116, 70, -70], [52, -78, 35, -70], [18, -78, 0, -70], [-18, -78, -35, -70], [-52, -78, -70, -70]]);
    c.save(); c.translate(0, 18); F(c, b, col, 6); [-35, 0, 35].forEach(x => line(c, 0, -118, x, -70, shade(col, -0.4), 0.7)); c.restore(); } });
  add('lathi', { cat: 'outdoor', hi: 'लाठी / डंडा', en: 'walking stick', e: '🦯', w: 30, s: 0.3, kw: ['लाठी', 'डंडा', 'छड़ी', 'stick'], draw: c => { tube(c, [[2, -100], [-2, 0]], '#8d5a2b', 6); F(c, R(-4, -76, 8, 6, 2), '#c9a227', 1); } });
  add('rassi', { cat: 'outdoor', hi: 'रस्सी', en: 'rope coil', e: '🪢', w: 120, s: 0.05, kw: ['रस्सी', 'rope'], draw: c => {
    for (let i = 4; i >= 0; i--) { c.lineWidth = 7 + LW * 2; c.strokeStyle = INK; c.beginPath(); c.ellipse(0, -16 - i * 7, 54 - i * 4, 14 - i, 0, 0, 2 * PI); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#d4b483'; c.stroke(); } tube(c, [[40, -16], [60, -8], [62, -2]], '#d4b483', 7); } });
  add('bhusa', { cat: 'outdoor', hi: 'भूसे का ढेर', en: 'haystack', e: '🌾', w: 180, s: 0.2, kw: ['भूसा', 'भूसे', 'पुआल', 'hay', 'haystack'], draw: c => {
    const b = B([[-84, -2], [-80, -60, -20, -96], [0, -104, 20, -96], [80, -60, 84, -2]]); F(c, b, '#e8c25a', 10); clipDo(c, b, () => { c.strokeStyle = rgba('#a8801c', 0.6); c.lineWidth = 1.6; for (let i = 0; i < 70; i++) { const x = (hash(i) - 0.5) * 170, y = -hash(i * 3) * 100; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8 * (hash(i * 5) - 0.5), y - 12); c.stroke(); } }); S(c, b, null); } });
  add('patthar', { cat: 'outdoor', hi: 'पत्थर / चट्टान', en: 'rock', e: '🪨', w: 150, s: 0.1, kw: ['पत्थर', 'चट्टान', 'rock', 'stone'], draw: c => { F(c, Bl([[-70, -2], [-64, -46], [-30, -84], [16, -90], [54, -60], [72, -20], [70, -2]]), '#9e9e9e', 10); line(c, -20, -60, 0, -40, rgba('#5f5f5f', 0.8), 0.8); HL(c, -20, -70, 14, 5, -0.4, 0.3); } });
  add('jhadi', { cat: 'outdoor', hi: 'झाड़ी', en: 'bush', e: '🌿', w: 160, s: 0.1, anim: 'sway', kw: ['झाड़ी', 'झाड़ियाँ', 'bush'], draw: c => { [[-46, -30, 34], [44, -30, 34], [-18, -50, 40], [22, -52, 38], [0, -30, 40]].forEach(([x, y, r], i) => F(c, E(x, y, r, r * 0.8), ['#2f7d32', '#3c9440', '#348a38'][i % 3], r * 0.18, 0.9)); } });
  add('phool', { cat: 'outdoor', hi: 'फूलों का पौधा', en: 'flower plant', e: '🌼', w: 110, s: 0.1, anim: 'sway', kw: ['फूल', 'गेंदा', 'गुलाब', 'flower', 'flowers'], draw: c => {
    [[-30, -70, '#ff8f00'], [0, -92, '#e53935'], [28, -74, '#ffb300'], [-10, -54, '#f06292']].forEach(([x, y, col]) => { tube(c, [[x * 0.3, 0], [x, y]], '#3f8f32', 3); leaf(c, x * 0.6, y * 0.5, 20, x < 0 ? -2.6 : -0.5, '#3f9a3f'); for (let i = 0; i < 8; i++) S(c, E(x + cos(i * PI / 4) * 8, y + sin(i * PI / 4) * 8, 7, 5, i * PI / 4), col, 0.6); S(c, E(x, y, 5, 5), '#6d4c41', 0.5); }); } });
  add('board', { cat: 'outdoor', hi: 'साइनबोर्ड', en: 'signboard', e: '🪧', w: 140, s: 0.2, kw: ['बोर्ड', 'साइनबोर्ड', 'sign', 'board'], draw: (c, t, o) => { [-46, 46].forEach(x => F(c, R(x - 4, -60, 8, 60), WOOD_D, 1.5)); F(c, R(-64, -100, 128, 46, 4), '#2e7d32', 4); S(c, R(-58, -94, 116, 34, 2), null, 0.5); text(c, (o && o.text) || 'गाँव', 0, -77, 20, '#fff'); } });
  add('bench', { cat: 'outdoor', hi: 'बेंच', en: 'bench', e: '🪑', w: 200, s: 0.12, kw: ['बेंच', 'bench'], draw: c => {
    [-80, 80].forEach(x => F(c, R(x - 6, -50, 12, 50), '#455a64', 2)); [[-92, -100], [-92, -86]].forEach(([x, y]) => F(c, R(x, y, 184, 10, 3), '#c58a52', 2)); F(c, R(-96, -56, 192, 12, 3), '#b27a48', 2); [-80, 80].forEach(x => F(c, R(x - 4, -96, 8, 44), '#455a64', 1.5)); } });
  add('alaav', { cat: 'outdoor', hi: 'अलाव / आग', en: 'campfire', e: '🔥', w: 130, s: 0.1, anim: 'flame', kw: ['आग', 'अलाव', 'अग्नि', 'fire', 'campfire', 'bonfire'], draw: c => {
    glow(c, 0, -40, 90, '255,150,40', 0.45); flame(c, -10, -16, 1.6, 1); flame(c, 12, -14, 1.3, 3); flame(c, 0, -10, 2, 5);
    tube(c, [[-50, -4], [40, -20]], '#6d4426', 9); tube(c, [[50, -4], [-40, -20]], '#5d3a1e', 9); [-60, -36, 36, 60].forEach((x, i) => F(c, E(x, -6, 10, 7), '#8a8a8a', 2)); } });
  add('lakdi', { cat: 'outdoor', hi: 'लकड़ी का गट्ठर', en: 'bundle of wood', e: '🪵', w: 210, s: 0.07, kw: ['लकड़ी', 'लकड़ियाँ', 'गट्ठर', 'wood', 'firewood', 'logs'], draw: c => {
    [[-20, -16], [20, -16], [0, -36], [-40, -36], [40, -36], [-20, -56], [20, -56]].forEach(([x, y]) => { F(c, R(x - 60, y - 9, 120, 18, 8), '#9c6a3c', 2); S(c, E(x + 60, y, 6, 9), '#e0b989', 0.8); S(c, E(x + 60, y, 2.5, 4), null, 0.5); });
    tube(c, [[-14, -70], [-14, -6]], '#d32f2f', 3); tube(c, [[24, -70], [24, -6]], '#d32f2f', 3); } });
  add('kulhadi', { cat: 'outdoor', hi: 'कुल्हाड़ी', en: 'axe', e: '🪓', w: 80, s: 0.1, kw: ['कुल्हाड़ी', 'axe'], draw: c => {
    c.save(); c.translate(0, 0); c.rotate(0.3); tube(c, [[0, 0], [0, -96]], '#a86b3c', 7); F(c, B([[-4, -96], [-4, -74], [-30, -66], [-36, -84, -28, -100], [-14, -98, -4, -96]]), '#90a4ae', 3); c.restore(); } });
  add('naav', { cat: 'outdoor', hi: 'नाव', en: 'boat', e: '🛶', w: 220, s: 0.14, anim: 'bob', kw: ['नाव', 'नौका', 'boat'], draw: c => {
    tube(c, [[20, -46], [60, -98]], '#8d5a2b', 4); F(c, B([[-104, -56], [-70, -16, 0, -14], [70, -16, 104, -56], [60, -40, 0, -40], [-60, -40, -104, -56]]), '#a0522d', 6);
    line(c, -94, -50, 94, -50, rgba('#ffd54f', 0.9), 1.2); S(c, E(0, -10, 110, 8), 'rgba(80,170,230,0.5)', 0); } });
  add('patang', { cat: 'outdoor', hi: 'पतंग', en: 'kite', e: '🪁', w: 90, s: 0.1, anim: 'sway', shadow: false, kw: ['पतंग', 'kite'], draw: c => {
    S(c, P([[0, -100], [36, -64], [0, -30], [-36, -64]]), '#e53935'); S(c, P([[0, -100], [36, -64], [0, -64]]), '#ffeb3b', 0.6); line(c, 0, -100, 0, -30, INK, 0.7); line(c, -36, -64, 36, -64, INK, 0.7);
    c.strokeStyle = INK; c.lineWidth = LW * 0.7; c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(-10 + sin(T * 3) * 6, -18, 10, -10, sin(T * 3) * 8, 0); c.stroke(); } });
  add('gend', { cat: 'outdoor', hi: 'गेंद', en: 'ball', e: '⚽', w: 100, s: 0.04, anim: 'bob', kw: ['गेंद', 'ball'], draw: c => { F(c, E(0, -48, 46, 46), '#e53935', 8); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -48, 46, 14, 0, 0, 2 * PI); c.stroke(); S(c, E(0, -48, 46, 46), null); HL(c, -16, -66, 8, 6, -0.4, 0.5); } });
  add('balla', { cat: 'outdoor', hi: 'क्रिकेट बैट-बॉल', en: 'cricket bat & ball', e: '🏏', w: 100, s: 0.12, kw: ['बैट', 'क्रिकेट', 'bat', 'cricket'], draw: c => { c.save(); c.rotate(-0.25); F(c, R(-12, -72, 24, 70, 8), '#e8c88a', 3); F(c, R(-4, -100, 8, 30, 3), '#37474f', 2); c.restore(); F(c, E(34, -12, 11, 11), '#c62828', 2); line(c, 26, -16, 42, -8, '#fff', 0.6); } });
  add('dholak', { cat: 'outdoor', hi: 'ढोलक', en: 'dholak (drum)', e: '🥁', w: 150, s: 0.07, kw: ['ढोल', 'ढोलक', 'drum'], draw: c => {
    F(c, B([[-60, -70], [-70, -40, -60, -10], [60, -10], [70, -40, 60, -70]]), '#b5452e', 6); [-60, 60].forEach(x => S(c, E(x, -40, 10, 30), '#f2e7cf'));
    for (let i = 0; i < 7; i++) { line(c, -56 + i * 18, -68, -44 + i * 18, -12, '#f5e1c0', 0.8); line(c, -44 + i * 18, -68, -56 + i * 18, -12, '#f5e1c0', 0.8); } } });
  add('bansuri', { cat: 'outdoor', hi: 'बाँसुरी', en: 'flute', e: '🪈', w: 150, s: 0.04, kw: ['बांसुरी', 'बाँसुरी', 'flute'], draw: c => { c.save(); c.translate(0, -30); c.rotate(-0.15); F(c, R(-70, -6, 140, 12, 6), '#d7a95a', 2); for (let i = 0; i < 6; i++) S(c, E(-30 + i * 14, 0, 2.5, 2.5), INK, 0); [-56, 56].forEach(x => S(c, R(x, -6, 6, 12), '#c62828', 0.6)); c.restore(); } });
  add('doodh_can', { cat: 'outdoor', hi: 'दूध की टंकी', en: 'milk can', e: '🥛', w: 70, s: 0.1, kw: ['दूध', 'milk', 'दूधवाला'], draw: c => { F(c, B([[-30, -60], [-14, -80], [14, -80], [30, -60], [30, -4], [-30, -4]]), STEEL, 5); F(c, R(-16, -96, 32, 16, 4), STEEL_D, 2); tube(c, [[-14, -86], [-30, -92], [-34, -74]], STEEL_D, 3); HL(c, -14, -36, 4, 16, 0, 0.5); line(c, -30, -50, 30, -50, STEEL_D, 0.8); } });
  add('cylinder', { cat: 'outdoor', hi: 'गैस सिलेंडर', en: 'gas cylinder', e: '🧯', w: 70, s: 0.12, kw: ['सिलेंडर', 'cylinder'], draw: c => { F(c, R(-30, -80, 60, 76, 18), '#d32f2f', 6); F(c, R(-14, -96, 28, 16, 3), '#9e9e9e', 2); F(c, R(-32, -10, 64, 8, 2), '#b71c1c', 1.5); HL(c, -14, -46, 4, 20, 0, 0.35); } });
  add('mukut', { cat: 'outdoor', hi: 'मुकुट (राजा)', en: 'crown', e: '👑', w: 120, s: 0.05, kw: ['मुकुट', 'ताज', 'crown'], draw: c => {
    F(c, P([[-50, -6], [-56, -76], [-28, -40], [0, -90], [28, -40], [56, -76], [50, -6]]), '#f5c542', 6); F(c, R(-52, -20, 104, 16, 2), '#e0a91a', 2); [[-56, -78], [0, -92], [56, -78]].forEach(([x, y]) => S(c, E(x, y, 6, 6), '#e53935')); [-26, 0, 26].forEach((x, i) => S(c, E(x, -12, 5, 5), ['#1e88e5', '#43a047', '#1e88e5'][i], 0.6)); } });
  add('streetlight', { cat: 'outdoor', hi: 'बिजली का खंभा', en: 'street light', e: '💡', w: 80, s: 0.5, kw: ['खंभा', 'street light', 'lamp post'], draw: c => { F(c, R(-6, -94, 12, 94), '#607d8b', 2); tube(c, [[0, -94], [30, -96]], '#607d8b', 5); F(c, B([[18, -96], [42, -96], [38, -88], [22, -88]]), '#455a64', 1.5); glow(c, 30, -84, 40, '255,240,170', 0.45); S(c, E(30, -88, 8, 3), '#fff59d', 0.6); } });
  add('tohfa', { cat: 'outdoor', hi: 'तोहफ़ा / गिफ़्ट', en: 'gift box', e: '🎁', w: 100, s: 0.06, kw: ['तोहफा', 'तोहफ़ा', 'उपहार', 'gift', 'present'], draw: c => { F(c, R(-40, -70, 80, 68, 3), '#8e24aa', 6); F(c, R(-46, -82, 92, 14, 3), '#ab47bc', 3); F(c, R(-7, -82, 14, 80), '#ffca28', 1.5); [-1, 1].forEach(s => S(c, B([[0, -82], [s * 30, -104, s * 34, -86], [s * 20, -80, 0, -82]]), '#ffca28')); } });
  add('puja_thali', { cat: 'outdoor', hi: 'पूजा की थाली', en: 'puja plate', e: '🪔', w: 160, s: 0.06, anim: 'flame', kw: ['पूजा की थाली', 'आरती की थाली', 'puja thali', 'aarti thali'], draw: c => {
    S(c, E(0, -22, 74, 22), '#c9971a'); S(c, E(0, -26, 74, 20), '#f5c542'); S(c, E(0, -26, 60, 15), '#f7d36a', 0.6); mini(c, 'diya', -24, -28, 22); S(c, E(26, -30, 14, 6), '#e53935', 0.6); for (let i = 0; i < 6; i++) S(c, E(14 + i * 4, -34 + (i % 2) * 3, 3, 3), '#ff8f00', 0); S(c, E(-8, -18, 8, 3), '#ffffff', 0.4); } });
  add('ghanta', { cat: 'outdoor', hi: 'घंटी (मंदिर)', en: 'temple bell', e: '🔔', w: 80, s: 0.1, anim: 'sway', shadow: false, kw: ['घंटा', 'घंटी', 'bell'], draw: c => { line(c, 0, -100, 0, -76, INK, 1.4); F(c, B([[-8, -78], [8, -78], [22, -60, 26, -24], [34, -14], [-34, -14], [-26, -24], [-22, -60, -8, -78]]), '#d4a017', 6); S(c, E(0, -10, 6, 6), '#8f6510'); HL(c, -10, -50, 3, 14, 0.2, 0.45); } });

  // ---------- categories, lookup, drawing ----------
  // Each item is drawn in prop-local coordinates, with the origin at the foot.
  function object(key,cat,hi,en,w,draw,s=.14) { add(key,{cat,hi,en,w,s,draw}); }
  object('leakyPot','utensil','दरार वाला घड़ा','cracked water pot',110,(c,t)=>{
    c.fillStyle='#4bbadb88';c.beginPath();c.ellipse(39,0,31,6,0,0,PI*2);c.fill();
    const g=c.createRadialGradient(-21,-65,1,0,-43,54);
    ['#ffbe79','#e77c40','#b65027','#79351d','#512316'].forEach((v,i)=>g.addColorStop(i/4,v));
    c.save();c.beginPath();c.moveTo(-16,-88);c.bezierCurveTo(-14,-76,-48,-79,-48,-44);c.bezierCurveTo(-48,14,48,14,48,-44);c.bezierCurveTo(48,-79,14,-76,16,-88);c.closePath();c.fillStyle=g;c.fill();c.clip();
    c.strokeStyle='#ffd097';c.lineWidth=1.8;
    for(const y of [-65,-53,-27]){c.beginPath();c.moveTo(-50,y);c.quadraticCurveTo(0,y+13,50,y);c.stroke()}
    for(let i=-5;i<=5;i++){c.fillStyle='#ffd18b';c.beginPath();c.arc(i*8,-53-i*i*.16,1.8,0,PI*2);c.fill()}
    HL(c,-30,-40,4,12,.18,.18);c.restore();
    c.fillStyle='#9b4224';c.fillRect(-17,-94,34,10);
    for(const [r,y,color] of [[23,-92,'#79331e'],[23,-95,'#f3954e'],[18,-95,'#502012']]){
      c.fillStyle=color;c.beginPath();c.ellipse(0,y,r,4.8,0,0,PI*2);c.fill()
    }
    LW=.24;
    tube(c,[[25,-74],[17,-57],[31,-48],[23,-34],[36,-21]],'#552820',2);
    const p=t*1.55%1;
    c.fillStyle='#4fd8ff';c.beginPath();c.ellipse(34+12*p,-21+20*p*p,2.6,4,-.34,0,2*PI);c.fill();
    c.strokeStyle='#c8f5ff';c.lineWidth=1.3;c.beginPath();c.ellipse(46,0,2+15*p,1+3*p,0,0,2*PI);c.stroke();
  });
  object('genda','outdoor','गेंदे की क्यारी','marigolds',174,(c,t)=>{
    LW=.23;
    for(let i=0;i<9;i++){
      const x=(i-4)*17,y=-51-33*hash(i+7),dx=5*sin(t*2+i);
      tube(c,[[x,0],[x+dx,y]],'#3f7826',3);
      for(let j=0;j<4;j++)leaf(c,x,y*.21-j*9,19,j%2?-.52:3.72,j%2?'#80af27':'#408221');
      c.save();c.translate(x+dx,y);
      for(let k=0;k<13;k++){c.rotate(2.4);c.fillStyle=k%3===0?"#e56607":k>9?'#ffc51a':i%2?'#ff8611':'#ffc005';c.beginPath();c.arc(k>9?3:8,0,6,0,2*PI);c.fill()}
      c.fillStyle='#cf5a07';c.beginPath();c.arc(0,0,4,0,PI*2);c.fill();c.restore();
    }
  });
  const brass='#ebb144', steel='#c6d9e2', wood='#9b5730';
  for(const bloom of [false,true])object(bloom?'bloomPot':'seedPot','outdoor',bloom?'फूल वाला गमला':'खाली गमला',bloom?'flower pot':'empty clay pot',bloom?60:120,c=>{
    c.save();if(!bloom)c.scale(2,2);
    const glaze=(...colors)=>{
      const g=c.createLinearGradient(-26,0,26,0);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
    };
    S(c,E(2,-2,23,3),'#54250f55',0);
    S(c,g=>{g.moveTo(-26,-41);g.lineTo(-19,-3);g.quadraticCurveTo(0,2,19,-3);g.lineTo(26,-41);g.closePath()},
      glaze('#9a4023','#ed8852','#e16936','#ac4224','#71261b'),.42);
    S(c,R(-29,-47,58,10,3),glaze('#b94e29','#ffbb7e','#fa9259','#a03d24'),.42);
    S(c,E(0,-46,28,4.4),'#ffb077',.25);
    S(c,E(0,-46,25,3.2),glaze('#662e1c','#2a160f','#774027'),0);
    S(c,g=>{g.moveTo(-23,-26);g.quadraticCurveTo(0,-21,23,-26);g.lineTo(22,-21);g.quadraticCurveTo(0,-16,-22,-21);g.closePath()},
      glaze('#af661d','#ffef99','#ffba48','#9f571e'),.21);
    if(bloom){
      c.translate(0,-46);c.rotate(.038*sin(T*2.8));c.translate(0,46);
      S(c,R(-1.8,-84,3.6,39,1),'#478330',.38);
      leaf(c,0,-56,29,-2.63,'#3b9b38',.35);leaf(c,0,-63,25,-.52,'#8ccb39',.4);
      c.translate(0,-84);
      for(let i=0;i<10;i++){
        c.rotate(PI/5);
        const petal=c.createLinearGradient(0,-17,0,-3);
        petal.addColorStop(0,'#ffafbc');petal.addColorStop(.38,'#ff4776');petal.addColorStop(1,'#b61246');
        S(c,E(0,-10,4.5,7.4),petal,.24);
      }
      const core=c.createRadialGradient(-2,-2,1,0,0,6);
      core.addColorStop(0,'#fff7a7');core.addColorStop(1,'#e98114');
      S(c,E(0,0,6,6),core,.3);
    }
    c.restore();
  },bloom?.25:.125);
  object('gada','legend','गदा','mace',58,c=>{
    F(c,R(-5,-83,10,82,4),brass);F(c,E(0,-68,26,24),brass);F(c,E(0,-68,12,24),'#ffdb65');F(c,E(0,-94,6,5),brass);
    for(const y of [-45,-37,-8])F(c,R(-9,y,18,5,2),'#c87521');
  },.28);
  object('trishul','legend','त्रिशूल','trident',56,c=>{
    F(c,R(-3,-84,6,84),brass);
    F(c,P([[-27,-94],[-14,-80],[-21,-80],[-15,-65],[15,-65],[21,-80],[14,-80],[27,-94],[26,-74],[19,-58],[-19,-58],[-26,-74]]),brass);
    F(c,P([[0,-100],[8,-81],[0,-74],[-8,-81]]),brass);
    F(c,P([[0,-51],[24,-56],[19,-42],[0,-46]]),'#ed4921');
  },.46);
  object('dhanush','legend','धनुष','bow',58,c=>{
    F(c,B([[-22,-98],[45,-76,45,-24,-22,-2],[26,-35,26,-65,-22,-98]]),wood);
    F(c,R(-23,-98,1.6,96),'#ffedbe',0); F(c,R(13,-60,10,20,3),brass);
  },.35);
  object('baan','legend','बाण','arrow',27,c=>{
    F(c,R(-2,-86,4,83),wood);F(c,P([[0,-100],[-12,-76],[0,-81],[12,-76]]),steel);
    for(const d of [-1,1])F(c,P([[0,-24],[d*9,-14],[d*9,-2],[0,-9]]),'#bb4743');
  },.27);
  object('chakra','legend','सुदर्शन चक्र','discus',100,c=>{
    c.translate(0,-50);
    for(let i=0;i<16;i++){c.rotate(PI/8);S(c,P([[-7,-38],[8,-49],[7,-35]]),brass,.7)}
    F(c,E(0,0,39,39),brass);F(c,E(0,0,29,29),'#de8128');
    for(let i=0;i<8;i++){c.rotate(PI/4);S(c,R(-2,-31,4,25),brass,.4)}
    F(c,E(0,0,10,10),'#da3140');
  },.21);
  object('lotus_flower','legend','कमल','lotus',130,c=>{
    F(c,R(-3,-58,6,58),'#4f8139');F(c,E(20,-21,22,8,-.4),'#6aab3e');
    for(let i=-3;i<=3;i++){c.save();c.translate(0,-36);c.rotate(i*.42);F(c,E(0,-31,13,31),i%2?'#ed72a1':'#ffc5da');c.restore()}
    F(c,E(0,-40,17,6),brass);
  });
  object('damru','legend','डमरू','hourglass drum',94,c=>{
    F(c,P([[-38,-94],[38,-94],[-36,-6],[36,-6]]),'#c45930');
    for(const y of [-94,-7])F(c,E(0,y,40,6),'#fce8bd');
    F(c,R(-12,-55,24,10,3),brass);for(const d of [-1,1]){S(c,R(d<0?-38:0,-50,38,2),brass,.7);F(c,E(d*39,-49,6,6),'#ab2630')}
  });
  object('kalash','legend','कलश','ritual pot',82,c=>{
    F(c,E(0,-71,19,26),wood);
    for(const d of [-1,1])F(c,E(d*18,-64,25,9,d*.49),'#499447');
    F(c,E(0,-28,37,28),brass);F(c,R(-26,-59,52,10,4),'#fae791');F(c,R(-36,-31,72,8,3),'#bf362a');
  });
  object('scroll','legend','फरमान','royal scroll',92,c=>{
    F(c,R(-36,-93,72,85),'#f3d58e');for(const y of [-98,-13])F(c,R(-44,y,88,12,6),'#c99656');
    for(let i=0;i<5;i++)S(c,R(-26,-76+9*i,45+(i%2)*9,2),'#94603d',0);
    F(c,E(14,-26,10,10),'#b32230');
  });
  object('shield','legend','ढाल','shield',100,c=>{
    F(c,E(0,-50,48,48),brass);F(c,E(0,-50,40,40),'#5a3641');
    for(const x of [-15,15])for(const y of [-65,-35])F(c,E(x,y,9,9),brass);
  },.25);
  object('torch_flame','legend','मशाल','flaming torch',50,(c,t)=>{
    F(c,R(-5,-64,10,63,4),wood);F(c,P([[-17,-61],[17,-61],[8,-45],[-8,-45]]),steel);
    F(c,B([[-15,-61],[-26,-77,4,-84,6+6*sin(t*5),-100],[12,-87,28,-66,14,-61]]),'#fc6d1d');
    S(c,E(1,-69,9,12),'#ffe168',0);
  },.28);
  object('key_old','legend','चाबी','key',54,c=>{
    F(c,R(-5,-66,10,65),brass);F(c,E(0,-76,23,23),brass);F(c,E(0,-76,11,11),'#864827');
    for(const y of [-11,-25])F(c,R(4,y,17,7),brass);
  },.09);
  object('cherry','fruit','चेरी','cherry',106,c=>{
    for(const d of [-1,1]){S(c,P([[0,-97],[d*27,-27],[d*22,-25]]),'#487932',.8);F(c,E(d*23,-27,25,26),'#cf2447');S(c,E(d*23-7,-36,6,4),'#ffa8a9',0)}
    F(c,E(21,-86,23,8,.4),'#67a636');
  },.07);
  object('kiwi','fruit','कीवी','kiwi',90,c=>{
    for(const [r,col] of [[41,'#9a6438'],[36,'#96c83e'],[14,'#f2f3ad']])F(c,E(0,-50,r,r*1.17),col);
    for(let i=0;i<16;i++)S(c,E(22*cos(i*PI/8),-50+27*sin(i*PI/8),1.7,3,i*PI/8),'#222126',0);
  },.07);
  object('mushroom','veg','मशरूम','mushroom',127,c=>{
    F(c,E(0,-32,23,32),'#fcf0db');F(c,B([[-61,-44],[-59,-119,59,-119,61,-44]]),'#c6865b');F(c,E(0,-46,61,11),'#efd2a9');
  },.08);
  object('beetroot','veg','चुकंदर','beetroot',84,c=>{
    for(const d of [-1,0,1])F(c,E(d*13,-77,9,21,d*.6),'#408831');
    F(c,P([[-10,-23],[14,-23],[4,-1]]),'#971849');F(c,E(0,-39,36,29),'#ad1956');S(c,E(-14,-50,10,5,-.5),'#ee6b8c',0);
  },.08);
  object('fork','utensil','काँटा','fork',33,c=>{
    F(c,R(-4,-71,8,70,4),steel);F(c,R(-14,-77,28,14,5),steel);
    for(let i=-1;i<=1;i++)F(c,R(i*11-2,-99,4,25,2),steel);
  },.11);
  object('strainer','utensil','छलनी','strainer',152,c=>{
    F(c,R(-5,-64,10,64,4),wood);F(c,E(0,-68,73,31),steel);F(c,E(0,-68,64,24),'#95a6af');
    for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++)if(i*i+4*j*j<24)S(c,E(i*12,-68+j*8,2,2),'#334155',0);
  });
  const CATS = { legend: '🪷 पौराणिक और रहस्य', fruit: '🍎 फल', veg: '🥕 सब्ज़ी', utensil: '🍲 बर्तन', home: '🏠 घर का सामान', study: '📚 पढ़ाई / दफ़्तर', outdoor: '🌳 गाँव / बाहर' };
  const ANIMS = { '': 'अपने-आप', none: '— स्थिर', bob: '↕️ ऊपर-नीचे', sway: '🍃 झूलना', shake: '📳 हिलना', spin: '🌀 घूमना (पंखा)' };
  const keys = () => Object.keys(LIB);
  const byCat = cat => keys().filter(k => LIB[k].cat === cat);
  function box(key) { const d = LIB[key] || { w: 100 }; return { w: d.w / 100, h: (d.top || 100) / 100 }; }
  // draw a prop: (x, y) = bottom-centre in px, h = height in px. opt: {flip, alpha, rot (deg), t, anim ('' auto | none | bob | sway | shake | spin), ink (px), lw (units), shadow, col, text, seed, H}
  function draw(ctx, key, x, y, h, opt = {}) {
    const d = LIB[key]; if (!d || !(h > 0)) return false;
    const k = h / 100, H = opt.H || (ctx.canvas && ctx.canvas.height) || 1080;
    const lw0 = LW, t0 = T;
    LW = opt.lw != null ? opt.lw : clamp((opt.ink != null ? opt.ink : H * 0.0042) / k, 0.5, 3.6); T = (opt.t || 0) + (opt.seed || 0) * 0.37;
    const anim = opt.anim == null || opt.anim === '' || opt.anim === 'auto' ? (d.anim || '') : opt.anim;
    let rot = (opt.rot || 0) * PI / 180, dy = 0;
    if (anim === 'sway') rot += sin(T * 1.6) * 0.035;
    if (anim === 'shake') rot += sin(T * 38) * 0.03;
    if (anim === 'bob') dy = -Math.abs(sin(T * 2.2)) * 5;
    ctx.save(); ctx.globalAlpha *= opt.alpha ?? 1; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(opt.flip ? -k : k, k);
    if (opt.shadow !== false && d.shadow !== false) { ctx.fillStyle = 'rgba(40,25,10,0.22)'; ctx.beginPath(); ctx.ellipse(0, 0, d.w * 0.44, Math.max(3, d.w * 0.06), 0, 0, 2 * PI); ctx.fill(); }
    ctx.translate(0, dy);
    if (anim === 'spin' && !/pankha/.test(key)) { ctx.translate(0, -50); ctx.rotate(T * 3); ctx.translate(0, 50); }
    try { d.draw(ctx, T, opt); } finally { ctx.restore(); LW = lw0; T = t0; }
    return true;
  }

  // ---------- words → props (Hindi + English), for AI auto-props ----------
  const norm = s => String(s || '').toLowerCase().replace(/\u093c/g, '').replace(/[।,.!?;:"'()\[\]{}\-–—]/g, ' ');
  let KW = null;
  function kwIndex() {
    if (KW) return KW; KW = [];
    keys().forEach(k => { const d = LIB[k], words = new Set([...(d.kw || []), d.en, d.hi.split(' (')[0]]); words.forEach(w => { w = norm(w).trim(); if (w.length > 1) KW.push([w, k]); }); });
    KW.sort((a, b) => b[0].length - a[0].length); return KW;
  }
  // returns prop keys mentioned in a text, in order of first mention (no duplicates)
  function find(textIn, max = 6) {
    const s = ' ' + norm(textIn).replace(/\s+/g, ' ') + ' ', hits = [];
    kwIndex().forEach(([w, k]) => { const i = w.includes(' ') ? s.indexOf(' ' + w + ' ') >= 0 ? s.indexOf(' ' + w) : s.indexOf(w) : s.indexOf(' ' + w + ' ');
      if (i >= 0 && !hits.some(h => h.k === k)) hits.push({ k, i }); });
    // a specific item beats its generic group (e.g. "आम का पेड़" → mango tree, not mango + tree)
    const out = hits.sort((a, b) => a.i - b.i).map(h => h.k).filter((k, _, arr) => !(k === 'ped' && arr.includes('aam_ped')) && !(k === 'aam' && arr.includes('aam_ped')) && !(k === 'nariyal' && arr.includes('nariyal_ped')) && !(k === 'sabzi_tokri' && arr.some(x => LIB[x].cat === 'veg' && x !== 'sabzi_tokri')) && !(k === 'phal_tokri' && arr.some(x => LIB[x].cat === 'fruit' && x !== 'phal_tokri')));
    return out.slice(0, max);
  }
  const SLOTS = [0.24, 0.76, 0.38, 0.62, 0.5];
  function layer(key, o = {}) {
    const d = LIB[key], r = o.ratio === '9:16' ? 0.6 : o.ratio === '1:1' ? 0.78 : 1;
    return { id: o.id || ('p' + Math.random().toString(36).slice(2, 9)), kind: 'prop', prop: key, name: (d.e ? d.e + ' ' : '') + d.hi, start: o.start || 0, dur: o.dur || 8, action: 'none', anim: '', flip: !!o.flip, rot: 0,
      fadeIn: 0, fadeOut: 0, locked: false, hidden: false, keys: [{ t: 0, x: o.x ?? 0.5, y: o.y ?? 0.95, s: +(d.s * r * (o.scale || 1)).toFixed(3) }] };
  }
  // prop layers for a scene text: placed at the sides so characters stay visible. o: {uid, dur, ratio, max}
  function autoLayers(textIn, o = {}) {
    return find(textIn, o.max || 3).map((k, i) => layer(k, { id: o.uid ? o.uid() : undefined, dur: o.dur, ratio: o.ratio, x: SLOTS[i % SLOTS.length], y: 0.95, flip: SLOTS[i % SLOTS.length] > 0.5, scale: LIB[k].s < 0.08 ? 1.9 : LIB[k].s < 0.12 ? 1.4 : 1 }));
  }
  // list for AI prompts: "आम, केला, …"
  const words = (cat) => (cat ? byCat(cat) : keys()).map(k => LIB[k].hi.split(' (')[0]).join(', ');

  const API = { LIB, CATS, ANIMS, keys, byCat, box, draw, find, autoLayers, layer, words, INK, shade };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SVSProps = API;
})(this);
