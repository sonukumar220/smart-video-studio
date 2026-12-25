// Smart Video Studio – "देसी 2D" painted-look vector backgrounds (Style A). Our own art, drawn in code → crisp at 4K.
// Flat shapes + soft painted light/shadow + thin dark ink outlines, to match the देसी 2D characters.
// Registers extra scenes into SVSBg (bg.js): desi_street, desi_kitchen, desi_aangan, desi_khet, desi_mandir, desi_school, desi_night.
(function (root) {
  const BG = typeof module !== 'undefined' && module.exports ? require('./bg.js') : root.SVSBg;
  const { DW, DH } = BG, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const INK = '#3a2416';
  const sh = (hex, f) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); return '#' + [m(r), m(g), m(b)].map(v => v.toString(16).padStart(2, '0')).join(''); };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const rg = (c, x, y, r0, r1, a, b) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  // ink shape: fill + thin outline
  function S(c, build, fill, lw = 3, col = INK) { c.beginPath(); build(c); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
  const R = (x, y, w, h) => c => c.rect(x, y, w, h);
  const E = (x, y, rx, ry, rot = 0) => c => c.ellipse(x, y, rx, ry, rot, 0, 2 * PI);
  const poly = pts => c => { c.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => c.lineTo(p[0], p[1])); c.closePath(); };
  // painted texture: soft blotches + speckles (deterministic)
  function texture(c, x, y, w, h, col, seed, n = 40, a = 0.09) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = 0; i < n; i++) { const px = x + hash(i * 3.1 + seed) * w, py = y + hash(i * 7.3 + seed) * h, r = (0.04 + hash(i + seed * 2) * 0.12) * Math.min(w, h) + 10;
      c.fillStyle = rg(c, px, py, 0, r, rgba(hash(i * 5 + seed) > 0.5 ? sh(col, -0.25) : sh(col, 0.22), a), rgba(col, 0)); c.fillRect(px - r, py - r, r * 2, r * 2); }
    c.fillStyle = rgba(sh(col, -0.35), 0.18); for (let i = 0; i < n * 3; i++) { c.beginPath(); c.arc(x + hash(i * 1.7 + seed) * w, y + hash(i * 2.9 + seed) * h, 1 + hash(i) * 2.2, 0, 2 * PI); c.fill(); }
    c.restore();
  }
  function wall(c, x, y, w, h, col, seed = 1, o = {}) { // plaster/mud wall with light, stains, dado band and cracks
    c.fillStyle = lg(c, 0, y, 0, y + h, [sh(col, 0.08), col, sh(col, -0.1)]); c.fillRect(x, y, w, h);
    texture(c, x, y, w, h, col, seed, 46, 0.12);
    if (o.dado !== false) { const dh = o.dado || h * 0.16; c.fillStyle = lg(c, 0, y + h - dh, 0, y + h, [sh(col, -0.2), sh(col, -0.3)]); c.fillRect(x, y + h - dh, w, dh); c.fillStyle = rgba(sh(col, 0.3), 0.6); c.fillRect(x, y + h - dh - 4, w, 5); }
    c.strokeStyle = rgba(sh(col, -0.45), 0.45); c.lineWidth = 2.2; for (let i = 0; i < 4; i++) { const cx = x + hash(i * 9 + seed) * w, cy = y + hash(i * 4 + seed) * h * 0.6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + 14, cy + 22); c.lineTo(cx + 8, cy + 44); c.moveTo(cx + 14, cy + 22); c.lineTo(cx + 30, cy + 30); c.stroke(); }
    if (o.top !== false) { c.fillStyle = lg(c, 0, y, 0, y + 90, ['rgba(40,20,10,0.35)', 'rgba(40,20,10,0)']); c.fillRect(x, y, w, 90); }
  }
  function floor(c, y, col, seed = 2, y1 = DH) { c.fillStyle = lg(c, 0, y, 0, y1, [sh(col, -0.12), col, sh(col, 0.06)]); c.fillRect(-400, y, DW + 800, y1 - y); texture(c, -400, y, DW + 800, y1 - y, col, seed, 50, 0.1);
    c.fillStyle = lg(c, 0, y, 0, y + 40, ['rgba(30,15,5,0.35)', 'rgba(30,15,5,0)']); c.fillRect(-400, y, DW + 800, 40); }
  function plankDoor(c, x, y, w, h, col = '#8a5a32', open = 0) {
    S(c, R(x - 16, y - 16, w + 32, h + 16), sh(col, -0.25), 3); // frame
    const pw = w / 2; [0, 1].forEach(k => { const dx = x + k * pw; S(c, R(dx, y, pw, h), lg(c, dx, 0, dx + pw, 0, [sh(col, -0.08), col, sh(col, 0.08)]), 3);
      c.strokeStyle = rgba(sh(col, -0.45), 0.7); c.lineWidth = 2.5; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(dx + i * pw / 4, y + 4); c.lineTo(dx + i * pw / 4, y + h - 4); c.stroke(); }
      [0.18, 0.5, 0.82].forEach(f => S(c, R(dx + 6, y + h * f - 7, pw - 12, 14), sh(col, -0.18), 2));
      S(c, E(dx + (k ? 16 : pw - 16), y + h * 0.5, 9, 9), null, 3.5, '#4a3a2a'); });
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x - 16, y + h, w + 32, 10);
  }
  function barWindow(c, x, y, w, h, frame = '#7a4b2a', glow = null) {
    S(c, R(x - 12, y - 12, w + 24, h + 24), sh(frame, -0.1), 3);
    c.fillStyle = glow ? rg(c, x + w / 2, y + h / 2, 5, w, glow, sh(glow.slice(0, 7), -0.3)) : lg(c, 0, y, 0, y + h, ['#2a1d16', '#3d2b20']); c.fillRect(x, y, w, h);
    for (let i = 1; i < 5; i++) S(c, R(x + i * w / 5 - 4, y, 8, h), '#5d5d5d', 1.5);
    S(c, R(x - 20, y + h + 10, w + 40, 14), sh(frame, 0.05), 3);
    S(c, R(x, y, w, h), null, 3);
  }
  function curtain(c, x, y, w, h, col) { S(c, cc => { cc.moveTo(x, y); cc.lineTo(x + w, y); for (let i = 0; i <= 6; i++) { const px = x + w - i * w / 6; cc.quadraticCurveTo(px + w / 12, y + h + (i % 2 ? 10 : -6), px, y + h); } cc.closePath(); }, lg(c, x, 0, x + w, 0, [sh(col, -0.15), col, sh(col, -0.1), col, sh(col, -0.15)]), 3);
    c.strokeStyle = rgba(sh(col, -0.4), 0.6); c.lineWidth = 2.5; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x + i * w / 6, y + 6); c.quadraticCurveTo(x + i * w / 6 + 6, y + h / 2, x + i * w / 6, y + h - 6); c.stroke(); }
    S(c, R(x - 20, y - 8, w + 40, 10), '#5d4037', 2); }
  function pot(c, x, y, r, kind = 'steel') { // matka / ghada standing on y (bottom)
    const cols = { steel: ['#f4f6f8', '#b8c0c8', '#7d8790'], clay: ['#d98a56', '#b5602f', '#7e3d1b'], brass: ['#ffe27a', '#d9a520', '#8f6510'], black: ['#6a6a6a', '#3a3a3a', '#1e1e1e'] }[kind];
    const cy = y - r * 0.95;
    S(c, cc => { cc.moveTo(x - r * 0.38, cy - r * 0.85); cc.bezierCurveTo(x - r * 1.1, cy - r * 0.6, x - r * 1.15, cy + r * 0.85, x - r * 0.35, cy + r * 0.95); cc.lineTo(x + r * 0.35, cy + r * 0.95); cc.bezierCurveTo(x + r * 1.15, cy + r * 0.85, x + r * 1.1, cy - r * 0.6, x + r * 0.38, cy - r * 0.85); cc.closePath(); },
      lg(c, x - r, 0, x + r, 0, [cols[1], cols[0], cols[1], cols[2]]), 3);
    S(c, R(x - r * 0.4, cy - r * 1.12, r * 0.8, r * 0.3), lg(c, x - r * 0.4, 0, x + r * 0.4, 0, [cols[1], cols[0], cols[2]]), 3);
    S(c, E(x, cy - r * 1.12, r * 0.5, r * 0.1), cols[2], 3);
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x - r * 0.42, cy - r * 0.15, r * 0.12, r * 0.38, 0.2, 0, 2 * PI); c.fill();
    if (kind === 'clay') { c.strokeStyle = rgba('#f5e1c0', 0.7); c.lineWidth = 3; c.beginPath(); c.ellipse(x, cy - r * 0.2, r * 0.92, r * 0.18, 0, 0.1, PI - 0.1); c.stroke(); }
    else { c.strokeStyle = rgba(cols[2], 0.6); c.lineWidth = 2; c.beginPath(); c.ellipse(x, cy - r * 0.35, r * 0.85, r * 0.14, 0, 0.2, PI - 0.2); c.stroke(); }
  }
  function shelf(c, x, y, w, h, n = 3, items = true, seed = 3) { // wooden rack, y = floor
    const wood = '#8a5a32', top = y - h;
    [0, 1].forEach(k => S(c, R(x + k * (w - 18), top, 18, h), lg(c, 0, 0, 18, 0, [sh(wood, -0.1), wood]), 3));
    for (let i = 0; i < n; i++) { const sy = top + 30 + i * (h - 50) / (n - 1 || 1); S(c, R(x - 8, sy, w + 16, 16), lg(c, 0, sy, 0, sy + 16, [sh(wood, 0.12), sh(wood, -0.15)]), 3);
      c.fillStyle = 'rgba(20,10,0,0.25)'; c.fillRect(x + 18, sy + 16, w - 36, 12);
      if (!items || i === n - 1) continue; const kinds = ['steel', 'steel', 'brass', 'clay'];
      let px = x + 50; while (px < x + w - 40) { const r = 26 + hash(px + seed) * 14, k = kinds[Math.floor(hash(px * 3 + seed + i) * 4)];
        if (hash(px * 7 + i) < 0.3) { S(c, E(px, sy - 6, r * 0.9, 8), '#c7ced6', 2.5); S(c, R(px - r * 0.55, sy - 30, r * 1.1, 24), lg(c, px - r, 0, px + r, 0, ['#9aa3ab', '#eef1f4', '#8a939b']), 3); }
        else pot(c, px, sy, r * (i === 0 ? 0.9 : 1), k); px += r * 2.3; } }
  }
  function wheel(c, x, y, r) { S(c, E(x, y, r, r), null, r * 0.16, '#2b2b2b'); c.strokeStyle = '#3d3d3d'; c.lineWidth = 3; for (let i = 0; i < 14; i++) { const a = i * PI / 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * r * 0.92, y + sin(a) * r * 0.92); c.stroke(); } S(c, E(x, y, r * 0.12, r * 0.12), '#6d6d6d', 3); S(c, E(x, y, r * 1.08, r * 1.08), null, 3); }
  function veg(c, x, y, w, kind, seed) { // pile of vegetables, base y
    const cfg = { aloo: ['#c9a063', '#a77f45', 20, 16], pyaz: ['#9c3d5f', '#7b2846', 18, 18], tamatar: ['#e5392f', '#b3231c', 17, 16], gobhi: ['#8cc56b', '#5e9a42', 34, 30], baingan: ['#5b2c6f', '#3f1c4f', 16, 26] }[kind];
    const rows = kind === 'gobhi' ? 2 : 4; for (let r = 0; r < rows; r++) { const n = Math.max(1, Math.floor((w - r * 40) / (cfg[2] * 1.8))); for (let i = 0; i < n; i++) { const px = x + r * 20 + i * (w - r * 40) / n + cfg[2], py = y - r * cfg[3] * 1.1 - cfg[3] * 0.8 + hash(i * 3 + r + seed) * 6;
      S(c, E(px, py, cfg[2], cfg[3], hash(i + r * 9 + seed) - 0.5), lg(c, px - cfg[2], py - cfg[3], px + cfg[2], py + cfg[3], [sh(cfg[0], 0.2), cfg[0], cfg[1]]), 2.2);
      if (kind === 'pyaz') { c.strokeStyle = '#d7b98a'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, py - cfg[3]); c.lineTo(px + 4, py - cfg[3] - 8); c.stroke(); }
      if (kind === 'tamatar') { c.fillStyle = '#2e7d32'; c.beginPath(); c.arc(px, py - cfg[3] * 0.8, 4, 0, 2 * PI); c.fill(); }
      if (kind === 'gobhi') { c.strokeStyle = rgba('#3d6e2a', 0.8); c.lineWidth = 2; c.beginPath(); c.moveTo(px - cfg[2] * 0.6, py); c.quadraticCurveTo(px, py - cfg[3] * 0.9, px + cfg[2] * 0.6, py); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(px - cfg[2] * 0.35, py - cfg[3] * 0.35, cfg[2] * 0.18, 0, 2 * PI); c.fill(); } }
  }
  function thela(c, x, y, s = 1) { // vegetable hand-cart; y = ground
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(30,15,5,0.25)'; c.beginPath(); c.ellipse(260, 0, 330, 22, 0, 0, 2 * PI); c.fill();
    S(c, poly([[-40, -170], [-120, -150], [-118, -140], [-40, -158]]), '#6d4426', 3); // handle
    S(c, R(30, -170, 20, 120), '#5d3a1e', 3); S(c, R(470, -170, 20, 120), '#5d3a1e', 3);
    wheel(c, 120, -92, 92); wheel(c, 400, -92, 92);
    S(c, R(-40, -205, 580, 46), lg(c, 0, -205, 0, -159, ['#b27a48', '#8a5a32']), 3); c.strokeStyle = rgba('#4a2c14', 0.6); c.lineWidth = 2.5; for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(-40 + i * 83, -203); c.lineTo(-40 + i * 83, -161); c.stroke(); }
    veg(c, -30, -205, 150, 'aloo', 1); veg(c, 120, -205, 150, 'pyaz', 2); veg(c, 280, -205, 110, 'tamatar', 3); veg(c, 400, -205, 120, 'gobhi', 4);
    // steel bowl + weighing scale
    S(c, cc => { cc.moveTo(330, -300); cc.quadraticCurveTo(360, -250, 400, -248); cc.quadraticCurveTo(440, -250, 470, -300); cc.closePath(); }, lg(c, 330, 0, 470, 0, ['#9aa3ab', '#f3f5f7', '#87909a']), 3);
    S(c, E(400, -300, 70, 12), '#dfe4e8', 3);
    S(c, R(470, -330, 70, 30), '#4b6cb7', 3); S(c, R(478, -326, 54, 14), '#cfe3ff', 2); S(c, E(505, -334, 34, 6), '#c0c7ce', 2.5);
    c.restore();
  }
  function plant(c, x, y, s = 1, kind = 'leaf') { c.save(); c.translate(x, y); c.scale(s, s);
    S(c, poly([[-36, 0], [-44, -60], [44, -60], [36, 0]]), lg(c, -44, 0, 44, 0, ['#9c4f24', '#c46a35', '#8a431d']), 3); S(c, R(-50, -72, 100, 14), '#b35c2c', 3);
    const leaf = (a, l, col) => { c.save(); c.translate(0, -70); c.rotate(a); S(c, cc => { cc.moveTo(0, 0); cc.quadraticCurveTo(l * 0.3, -l * 0.5, 0, -l); cc.quadraticCurveTo(-l * 0.3, -l * 0.5, 0, 0); }, col, 2.2); c.strokeStyle = rgba('#1b4d1b', 0.6); c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -l * 0.9); c.stroke(); c.restore(); };
    const n = kind === 'tulsi' ? 14 : 9; for (let i = 0; i < n; i++) leaf((i - (n - 1) / 2) * (kind === 'tulsi' ? 0.22 : 0.3), (kind === 'tulsi' ? 60 : 95) + hash(i + x) * 40, i % 2 ? '#3f9a3f' : '#2f7d32');
    c.restore(); }
  function tree(c, x, y, s, t, cols = ['#2f7d32', '#3c9440', '#4caf50'], trunk = '#6d4426') { c.save(); c.translate(x, y); c.scale(s, s);
    S(c, poly([[-22, 0], [-14, -200], [-60, -280], [-44, -286], [0, -230], [48, -292], [62, -282], [14, -200], [22, 0]]), lg(c, -22, 0, 22, 0, [sh(trunk, -0.2), trunk, sh(trunk, 0.1)]), 3);
    const sw = sin(t * 0.8 + x) * 3; for (let i = 0; i < 12; i++) { const a = hash(i + x) * 2 * PI, r = 40 + hash(i * 3 + x) * 80; S(c, E(cos(a) * r * 1.4 + sw, -330 + sin(a) * r * 0.55, 62 + hash(i * 7 + x) * 30, 54 + hash(i * 5) * 24), cols[i % cols.length], 3); }
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,255,220,0.12)'; c.beginPath(); c.ellipse((hash(i * 11 + x) - 0.3) * 150 + sw, -380 + hash(i * 5 + x) * 60, 34, 24, 0, 0, 2 * PI); c.fill(); }
    c.restore(); }
  function sky(c, y1, top, bot, sun) { c.fillStyle = lg(c, 0, 0, 0, y1, [top, bot]); c.fillRect(-400, 0, DW + 800, DH); if (sun) { c.fillStyle = rg(c, sun[0], sun[1], 10, 260, 'rgba(255,240,170,0.7)', 'rgba(255,240,170,0)'); c.fillRect(sun[0] - 260, sun[1] - 260, 520, 520); S(c, E(sun[0], sun[1], 58, 58), '#ffe680', 0); } }
  function cloud(c, x, y, s) { S(c, cc => { [[0, 0, 40], [38, -16, 48], [82, 0, 40], [-32, 8, 30], [116, 10, 28]].forEach(([dx, dy, r], i) => { cc.moveTo(x + (dx + r) * s, y + dy * s); cc.arc(x + dx * s, y + dy * s, r * s, 0, 2 * PI); }); }, '#ffffff', 0); c.fillStyle = 'rgba(160,190,220,0.35)'; c.fillRect(x - 60 * s, y + 18 * s, 200 * s, 14 * s); }
  function light(c, x, y, r, col = 'rgba(255,220,150,0.25)') { c.fillStyle = rg(c, x, y, 0, r, col, 'rgba(255,220,150,0)'); c.fillRect(x - r, y - r, r * 2, r * 2); }
  function vignette(c, a = 0.35) { const g = c.createRadialGradient(DW / 2, DH * 0.55, DH * 0.35, DW / 2, DH * 0.55, DH * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(20,10,0,${a})`); c.fillStyle = g; c.fillRect(-400, 0, DW + 800, DH); }
  function hut(c, x, y, s, wallc = '#d9a46a', roof = '#9b6a35', glow) { c.save(); c.translate(x, y); c.scale(s, s);
    wall(c, 0, -190, 300, 190, wallc, x, { dado: 30, top: false }); S(c, R(0, -190, 300, 190), null, 3);
    S(c, poly([[-50, -170], [150, -330], [350, -170]]), lg(c, 0, -330, 0, -170, [sh(roof, 0.15), roof, sh(roof, -0.2)]), 3);
    c.strokeStyle = rgba(sh(roof, -0.45), 0.7); c.lineWidth = 3; for (let i = 0; i < 11; i++) { c.beginPath(); c.moveTo(150, -326); c.lineTo(-50 + i * 40, -172); c.stroke(); }
    S(c, R(110, -130, 70, 130), glow ? '#ffcc66' : '#5a3a22', 3); if (glow) light(c, 145, -60, 160, 'rgba(255,190,90,0.35)');
    barWindow(c, 210, -140, 54, 50, '#6d4426', glow ? 'rgba(255,200,100,1)' : null); c.restore(); }
  function stars(c, n, t) { for (let i = 0; i < n; i++) { const tw = 0.5 + 0.5 * sin(t * (1 + hash(i) * 3) + i); c.fillStyle = `rgba(255,255,235,${0.35 + 0.6 * tw})`; c.beginPath(); c.arc(hash(i * 3) * (DW + 400) - 200, hash(i * 7) * 480, 1.2 + hash(i + 1) * 2.4, 0, 2 * PI); c.fill(); } }
  function grassTufts(c, y0, y1, col, seed, n = 60) { c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = hash(i + seed) * (DW + 400) - 200, y = y0 + hash(i * 3 + seed) * (y1 - y0), h = 12 + hash(i * 5 + seed) * 18; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y - h); c.moveTo(x, y); c.lineTo(x + 1, y - h * 1.1); c.moveTo(x, y); c.lineTo(x + 7, y - h * 0.8); c.stroke(); } }
  function chabutra(c, x, y, w, h, col = '#cbb592') { S(c, R(x, y - h, w, h), lg(c, 0, y - h, 0, y, [sh(col, 0.12), sh(col, -0.12)]), 3); S(c, R(x - 8, y - h - 10, w + 16, 12), sh(col, 0.2), 3); texture(c, x, y - h, w, h, col, x, 12, 0.12); }

  // ---------------- scenes ----------------
  const SC = {};
  SC.desi_street = t => [ // village lane: house front, shelf of matke, door, curtain, sabzi thela
    { d: 0, draw: c => { sky(c, 300, '#8fd0f5', '#d9f1ff'); cloud(c, ((300 + t * 8) % (DW + 400)) - 200, 80, 0.8); } },
    { d: 0.3, draw: c => {
      wall(c, -400, 40, DW + 800, 700, '#e8c99a', 11, { dado: 110 });
      S(c, R(-400, 20, DW + 800, 40), '#a8743f', 3); for (let i = 0; i < 30; i++) S(c, R(-400 + i * 90, 56, 22, 30), '#8a5a32', 2.5); // roof beam + rafters
      plankDoor(c, 1290, 270, 250, 470, '#8f5c33');
      barWindow(c, 560, 140, 190, 170, '#7a4b2a'); curtain(c, 120, 90, 150, 230, '#c0392b');
      shelf(c, 820, 740, 330, 330, 3, true, 5);
      S(c, R(250, 360, 60, 26), '#a8743f', 3); pot(c, 280, 360, 26, 'clay'); // wall niche + diya pot
      S(c, R(-400, 735, DW + 800, 14), '#b9935f', 2);
      plant(c, 1640, 740, 1.1); plant(c, 60, 740, 0.9, 'tulsi');
      light(c, 1500, 160, 700, 'rgba(255,230,170,0.18)');
    } },
    { d: 0.45, draw: c => { floor(c, 740, '#d9b483', 7); c.strokeStyle = rgba('#a07a48', 0.5); c.lineWidth = 6; c.beginPath(); c.moveTo(-400, 900); c.quadraticCurveTo(DW / 2, 860, DW + 400, 910); c.stroke(); grassTufts(c, 760, 800, '#6b8f3a', 3, 18); } },
    { d: 0.55, draw: c => { thela(c, 40, 905, 0.92); } },
    { d: 0.6, draw: c => vignette(c, 0.28) },
  ];
  SC.desi_kitchen = t => [ // rasoi: mud wall, chulha with fire, shelf with steel utensils, matke on stand
    { d: 0.2, draw: c => {
      wall(c, -400, 0, DW + 800, 760, '#d9a66e', 21, { dado: 120 });
      S(c, R(-400, 0, DW + 800, 46), '#7a4b2a', 3);
      barWindow(c, 900, 150, 200, 180, '#6d4426', 'rgba(255,236,180,1)');
      c.fillStyle = lg(c, 900, 330, 1200, 760, ['rgba(255,240,190,0.28)', 'rgba(255,240,190,0)']); c.beginPath(); c.moveTo(900, 330); c.lineTo(1100, 330); c.lineTo(1400, 760); c.lineTo(1050, 760); c.closePath(); c.fill();
      shelf(c, 120, 640, 560, 420, 3, true, 9);
      c.fillStyle = rgba('#3a2416', 0.25); c.fillRect(140, 640, 520, 120);
      S(c, R(1240, 600, 300, 18), '#7a4b2a', 3); [1290, 1390, 1490].forEach(x => { pot(c, x, 600, 44, 'clay'); }); // matke on a ledge
      [0, 1, 2].forEach(i => S(c, R(1250 + i * 120, 618, 16, 140), '#6d4426', 3));
    } },
    { d: 0.35, draw: c => { floor(c, 760, '#b98552', 8);
      // chulha (clay stove) with fire
      S(c, cc => { cc.moveTo(420, 900); cc.lineTo(430, 790); cc.quadraticCurveTo(560, 760, 690, 790); cc.lineTo(700, 900); cc.closePath(); }, lg(c, 420, 0, 700, 0, ['#8e5530', '#b8743f', '#8e5530']), 3);
      S(c, cc => { cc.moveTo(500, 900); cc.lineTo(510, 840); cc.quadraticCurveTo(560, 815, 610, 840); cc.lineTo(620, 900); cc.closePath(); }, '#2a1208', 3);
      const f = 1 + 0.12 * sin(t * 11) * sin(t * 5); light(c, 560, 870, 260 * f, 'rgba(255,150,40,0.35)');
      S(c, cc => { cc.moveTo(525, 900); cc.quadraticCurveTo(535, 850 - 14 * f, 560, 830 - 20 * f); cc.quadraticCurveTo(585, 852 - 12 * f, 595, 900); cc.closePath(); }, '#ff9a1f', 0); S(c, cc => { cc.moveTo(540, 900); cc.quadraticCurveTo(552, 870 - 8 * f, 562, 858 - 10 * f); cc.quadraticCurveTo(575, 875, 582, 900); cc.closePath(); }, '#ffe25a', 0);
      S(c, E(560, 778, 120, 18), '#3b3b3b', 3); S(c, cc => { cc.moveTo(450, 778); cc.quadraticCurveTo(560, 830, 670, 778); cc.closePath(); }, '#2d2d2d', 3); // tawa/kadhai
      // grain sack + brass lota
      S(c, cc => { cc.moveTo(1500, 940); cc.bezierCurveTo(1440, 880, 1470, 780, 1520, 760); cc.lineTo(1640, 760); cc.bezierCurveTo(1690, 790, 1700, 880, 1650, 940); cc.closePath(); }, lg(c, 1450, 0, 1700, 0, ['#c9b07a', '#e6d3a3', '#b39a65']), 3);
      pot(c, 300, 940, 30, 'brass'); } },
    { d: 0.5, draw: c => vignette(c, 0.32) },
  ];
  SC.desi_aangan = t => [ // courtyard: house walls, veranda pillars, tulsi chaura, charpai, hand-pump, clothesline
    { d: 0, draw: c => { sky(c, 260, '#86c9f2', '#d6efff'); cloud(c, ((900 + t * 9) % (DW + 400)) - 200, 70, 0.7); } },
    { d: 0.25, draw: c => {
      wall(c, -400, 120, DW + 800, 560, '#efd7b0', 31, { dado: 90 });
      S(c, R(-400, 100, DW + 800, 40), '#a33b2b', 3); // painted cornice
      for (let i = 0; i < 6; i++) { const x = 40 + i * 330; S(c, R(x, 230, 34, 450), lg(c, x, 0, x + 34, 0, ['#d8c3a0', '#fff3dc', '#cbb391']), 3); S(c, R(x - 10, 220, 54, 18), '#c9b28a', 3); }
      plankDoor(c, 700, 360, 200, 320, '#94603a'); barWindow(c, 1150, 330, 150, 130, '#7a4b2a'); barWindow(c, 250, 330, 150, 130, '#7a4b2a');
      c.strokeStyle = '#5a4a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-100, 260); c.quadraticCurveTo(500, 300, 1100, 262); c.stroke(); // clothesline
      [[120, '#e64a8b'], [360, '#3f8fd8'], [620, '#f2b632'], [860, '#7cb342']].forEach(([x, col]) => S(c, cc => { cc.moveTo(x, 280); cc.lineTo(x + 140, 282); cc.lineTo(x + 130, 420); cc.lineTo(x + 6, 416); cc.closePath(); }, col, 3));
    } },
    { d: 0.4, draw: c => { floor(c, 680, '#d7b68a', 12);
      chabutra(c, 1180, 860, 170, 110, '#e1c59a'); plant(c, 1265, 750, 1.05, 'tulsi'); S(c, cc => { cc.moveTo(1200, 790); cc.lineTo(1330, 790); }, null, 0);
      // hand pump
      S(c, R(1540, 700, 34, 160), '#3f5a6b', 3); S(c, cc => { cc.moveTo(1574, 735); cc.lineTo(1640, 760); cc.lineTo(1636, 770); cc.lineTo(1574, 750); cc.closePath(); }, '#3f5a6b', 3); S(c, cc => { cc.moveTo(1540, 712); cc.lineTo(1440, 670); cc.lineTo(1436, 682); cc.lineTo(1540, 728); cc.closePath(); }, '#2f4655', 3);
      S(c, R(1490, 860, 140, 22), '#9e9e9e', 3); pot(c, 1610, 860, 26, 'brass');
      // charpai
      c.save(); c.translate(160, 900); S(c, R(0, -70, 380, 18), '#8a5a32', 3); [8, 352].forEach(x => S(c, R(x, -60, 20, 60), '#6d4426', 3)); c.strokeStyle = '#e8dcc2'; c.lineWidth = 3; for (let i = 1; i < 16; i++) { c.beginPath(); c.moveTo(i * 24, -70); c.lineTo(i * 24 - 14, -52); c.stroke(); } c.restore(); } },
    { d: 0.5, draw: c => vignette(c, 0.22) },
  ];
  SC.desi_khet = t => [ // path between fields: mustard + wheat, trees, hut, scarecrow
    { d: 0, draw: c => { sky(c, 520, '#6ec0f5', '#e8f7ff', [1450, 140]); [[150, 110, 1], [800, 70, 0.7], [1200, 180, 0.6]].forEach(([x, y, s], i) => cloud(c, ((x + t * (7 + i * 3)) % (DW + 400)) - 200, y, s)); } },
    { d: 0.12, draw: c => { c.fillStyle = '#9fc98a'; c.beginPath(); c.moveTo(-400, 560); for (let x = -400; x <= DW + 400; x += 30) c.lineTo(x, 520 - 30 * sin(x / 230) - 14 * sin(x / 90)); c.lineTo(DW + 400, 600); c.lineTo(-400, 600); c.fill();
      for (let i = 0; i < 12; i++) tree(c, -250 + i * 190, 560, 0.35 + hash(i) * 0.12, t, ['#5d9a4c', '#6fae5a']); } },
    { d: 0.3, draw: c => {
      c.fillStyle = lg(c, 0, 560, 0, DH, ['#e8cf3a', '#f4d742', '#d9b92a']); c.beginPath(); c.moveTo(-400, 560); c.lineTo(820, 560); c.lineTo(480, DH); c.lineTo(-400, DH); c.fill(); // mustard (left)
      c.fillStyle = '#a5c94a'; for (let i = 0; i < 260; i++) { const y = 570 + hash(i * 3) * 420, x = -400 + hash(i * 7) * (1300 - (y - 560) * 0.8); c.fillRect(x, y, 3, 12 + (y - 560) * 0.03); }
      c.fillStyle = '#ffe34a'; for (let i = 0; i < 420; i++) { const y = 565 + hash(i * 5 + 1) * 430, x = -400 + hash(i * 11 + 2) * (1250 - (y - 560) * 0.8), r = 2 + (y - 560) * 0.012; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); }
      c.fillStyle = lg(c, 0, 560, 0, DH, ['#7fb34a', '#6aa03a', '#4f8a2b']); c.beginPath(); c.moveTo(960, 560); c.lineTo(DW + 400, 560); c.lineTo(DW + 400, DH); c.lineTo(1300, DH); c.fill(); // wheat (right)
      c.strokeStyle = rgba('#3f6e22', 0.7); c.lineWidth = 3; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(980 + i * 40, 560); c.lineTo(1320 + i * 120, DH); c.stroke(); }
      c.fillStyle = lg(c, 0, 560, 0, DH, ['#d9b886', '#c9a06a']); c.beginPath(); c.moveTo(820, 560); c.lineTo(960, 560); c.lineTo(1300, DH); c.lineTo(480, DH); c.fill(); // dirt path
      texture(c, 480, 560, 820, 440, '#c9a06a', 5, 20, 0.12);
      hut(c, 1420, 560, 0.55, '#d9a46a', '#9b6a35');
      // scarecrow
      c.save(); c.translate(250, 700); S(c, R(-5, -150, 10, 170), '#6d4426', 3); S(c, R(-70, -120, 140, 10), '#6d4426', 3); S(c, poly([[-40, -122], [40, -122], [32, -40], [-32, -40]]), '#c0392b', 3); S(c, E(0, -160, 26, 28), '#f0e0b0', 3); S(c, poly([[-40, -172], [40, -172], [0, -215]]), '#8d6e3f', 3); c.restore();
      [-40, 0, 40].forEach((dx, i) => { const x = 1700 + dx; }); } },
    { d: 0.7, draw: c => { tree(c, 1650, 940, 1.15, t); grassTufts(c, 930, 1000, '#4f7a2a', 9, 40); } },
  ];
  SC.desi_mandir = t => [ // village temple with shikhara, flags, bell, peepal tree with threads, diyas
    { d: 0, draw: c => sky(c, 640, '#ffb766', '#fff1d6', [1500, 180]) },
    { d: 0.15, draw: c => { tree(c, 220, 700, 1.25, t, ['#2f7d32', '#3a8f3c', '#46a046']); c.strokeStyle = '#d32f2f'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(220, 560 + i * 10, 26, 6, 0, 0, 2 * PI); c.stroke(); } } },
    { d: 0.3, draw: c => {
      floor(c, 700, '#e4cfa6', 15);
      const x = 600; for (let i = 0; i < 4; i++) S(c, R(x - 120 + i * 24, 680 + i * 26, 800 - i * 48, 26), i % 2 ? '#efe0c2' : '#e2cfa8', 2.5);
      S(c, R(x, 380, 560, 300), lg(c, x, 0, x + 560, 0, ['#f0dfc0', '#fff6e4', '#e8d3ad']), 3);
      S(c, cc => { cc.moveTo(x + 210, 680); cc.lineTo(x + 210, 520); cc.quadraticCurveTo(x + 280, 450, x + 350, 520); cc.lineTo(x + 350, 680); cc.closePath(); }, '#3a2416', 3); light(c, x + 280, 600, 120, 'rgba(255,190,80,0.45)');
      S(c, E(x + 280, 620, 22, 30), '#ff7a1a', 2); S(c, E(x + 280, 600, 10, 10), '#ffd54f', 0); // idol glow (abstract)
      for (let i = 0; i < 4; i++) S(c, R(x + 30 + i * 150, 400, 36, 280), lg(c, 0, 0, 1, 0, ['#e8d3ad', '#e8d3ad']), 3);
      S(c, cc => { cc.moveTo(x + 110, 380); cc.bezierCurveTo(x + 140, 220, x + 230, 110, x + 280, 70); cc.bezierCurveTo(x + 330, 110, x + 420, 220, x + 450, 380); cc.closePath(); }, lg(c, x + 110, 0, x + 450, 0, ['#e9a14a', '#ffcf7a', '#de8d33']), 3);
      c.strokeStyle = rgba('#a35f1c', 0.7); c.lineWidth = 3; for (let i = 1; i < 7; i++) { const y = 380 - i * 44, w = 170 - i * 22; c.beginPath(); c.moveTo(x + 280 - w, y); c.lineTo(x + 280 + w, y); c.stroke(); }
      S(c, E(x + 280, 66, 16, 16), '#ffc107', 3); S(c, R(x + 278, 6, 4, 60), '#6d4426', 0); S(c, poly([[x + 282, 8], [x + 350 + sin(t * 3) * 8, 26], [x + 282, 44]]), '#ff6d00', 2.5);
      for (let i = 0; i < 9; i++) S(c, E(x + 40 + i * 60, 396, 9, 9), ['#ff9800', '#ffeb3b', '#f44336'][i % 3], 1.5); // genda garland
      S(c, R(x + 268, 450, 4, 40), '#6d4426', 0); S(c, cc => { cc.moveTo(x + 256, 510); cc.quadraticCurveTo(x + 270, 480, x + 284, 510); cc.closePath(); }, '#d4a017', 2.5); // bell
    } },
    { d: 0.6, draw: c => { for (let i = 0; i < 6; i++) { const x = 220 + i * 280; S(c, E(x, 950, 24, 9), '#9c4f24', 2); const f = 1 + 0.15 * sin(t * 12 + i); light(c, x, 925, 70 * f, 'rgba(255,180,60,0.4)'); S(c, E(x, 930, 6, 13 * f), '#ffb300', 0); } } },
  ];
  SC.desi_school = t => [ // village classroom: blackboard with क ख ग, teacher desk, charts, window, tat-patti
    { d: 0.15, draw: c => {
      wall(c, -400, 0, DW + 800, 760, '#f1e3b8', 41, { dado: 150 });
      c.fillStyle = '#7fb07f'; c.fillRect(-400, 610, DW + 800, 150); texture(c, -400, 610, DW + 800, 150, '#7fb07f', 3, 18, 0.1);
      S(c, R(470, 140, 760, 360), '#24493a', 4); S(c, R(460, 130, 780, 380), null, 10, '#8a5a32'); texture(c, 470, 140, 760, 360, '#24493a', 4, 16, 0.12);
      c.fillStyle = 'rgba(245,245,235,0.92)'; c.font = '700 92px "Noto Sans Devanagari", sans-serif'; c.textBaseline = 'middle'; c.fillText('क  ख  ग  घ', 560, 260); c.font = '700 64px "Noto Sans Devanagari", sans-serif'; c.fillText('२ + ३ = ५', 600, 400); c.textBaseline = 'alphabetic';
      S(c, R(500, 506, 120, 12), '#eee', 1.5);
      barWindow(c, 1420, 170, 200, 220, '#2f6b8f', 'rgba(210,240,255,1)'); barWindow(c, 80, 170, 200, 220, '#2f6b8f', 'rgba(210,240,255,1)');
      S(c, R(1330, 450, 90, 120), '#fff8e1', 3); S(c, E(1375, 495, 28, 28), '#4caf50', 2); S(c, R(320, 450, 110, 80), '#ffe0b2', 3); c.fillStyle = '#c0392b'; c.font = '700 40px "Noto Sans Devanagari", sans-serif'; c.fillText('अ आ', 334, 505);
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = '700 34px "Noto Sans Devanagari", sans-serif'; c.fillText('सरकारी प्राथमिक विद्यालय', 640, 110);
    } },
    { d: 0.3, draw: c => { floor(c, 760, '#c9a06a', 16);
      S(c, R(1250, 640, 340, 30), '#8a5a32', 3); [1265, 1560].forEach(x => S(c, R(x, 670, 18, 150), '#6d4426', 3)); // teacher desk
      S(c, R(1300, 600, 90, 40), '#c62828', 2.5); S(c, R(1400, 612, 70, 28), '#1565c0', 2.5); pot(c, 1520, 640, 22, 'steel');
      [[-100, '#b23a3a'], [500, '#2f6fb3'], [1100, '#b23a3a']].forEach(([x, col]) => { S(c, R(x, 900, 520, 40), col, 3); c.strokeStyle = rgba('#ffffff', 0.4); c.lineWidth = 3; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(x + i * 52, 902); c.lineTo(x + i * 52, 938); c.stroke(); } }); } },
    { d: 0.5, draw: c => vignette(c, 0.2) },
  ];
  SC.desi_night = t => [ // village at night: moon, stars, huts with lamp-lit windows, lantern, fireflies
    { d: 0, draw: c => { sky(c, 640, '#0b1838', '#2c3f78'); stars(c, 160, t); c.fillStyle = rg(c, 1450, 150, 40, 300, 'rgba(240,240,200,0.35)', 'rgba(240,240,200,0)'); c.fillRect(1150, -150, 600, 600); S(c, E(1450, 150, 62, 62), '#f6f1cc', 0); S(c, E(1430, 135, 12, 12), 'rgba(0,0,0,0.08)', 0); } },
    { d: 0.12, draw: c => { c.fillStyle = '#1b2a4a'; c.beginPath(); c.moveTo(-400, 640); for (let x = -400; x <= DW + 400; x += 30) c.lineTo(x, 560 - 40 * sin(x / 260) - 16 * sin(x / 80)); c.lineTo(DW + 400, 640); c.fill(); for (let i = 0; i < 9; i++) tree(c, -200 + i * 260, 620, 0.45, t, ['#13233a', '#182b45'], '#0e1726'); } },
    { d: 0.3, draw: c => { floor(c, 700, '#3a3550', 19);
      hut(c, 80, 720, 1.0, '#6b5a6e', '#3e3046', true); hut(c, 1180, 720, 1.05, '#625574', '#3a2e48', true); tree(c, 860, 720, 1.0, t, ['#14273a', '#1a3048', '#1f3852'], '#0d1520');
      c.fillStyle = 'rgba(10,15,40,0.35)'; c.fillRect(-400, 0, DW + 800, DH); // night tint over everything except lights
      [[255, 655], [1365, 655]].forEach(([x, y]) => light(c, x, y, 230, 'rgba(255,190,90,0.28)'));
      S(c, R(680, 560, 8, 160), '#4a3a2a', 0); light(c, 684, 560, 160 * (0.9 + 0.1 * sin(t * 9)), 'rgba(255,200,100,0.45)'); S(c, R(670, 540, 28, 34), '#ffcf6a', 2.5, '#2a1a10'); } },
    { d: 0.7, draw: c => { for (let i = 0; i < 18; i++) { const x = (hash(i) * DW + sin(t * 0.6 + i) * 60), y = 650 + hash(i * 3) * 300 + cos(t * 0.8 + i) * 30, a = 0.4 + 0.6 * Math.max(0, sin(t * 3 + i * 2)); c.fillStyle = `rgba(220,255,120,${a})`; c.beginPath(); c.arc(x, y, 3.5, 0, 2 * PI); c.fill(); c.fillStyle = `rgba(220,255,120,${a * 0.25})`; c.beginPath(); c.arc(x, y, 12, 0, 2 * PI); c.fill(); } vignette(c, 0.45); } },
  ];
  const NAMES = { desi_street: '🥬 देसी: गली + सब्ज़ी ठेला', desi_kitchen: '🍲 देसी: रसोई (चूल्हा, मटके)', desi_aangan: '🏡 देसी: आँगन', desi_khet: '🌾 देसी: खेतों का रास्ता',
    desi_mandir: '🛕 देसी: गाँव का मंदिर', desi_school: '🏫 देसी: गाँव का स्कूल', desi_night: '🌙 देसी: रात का गाँव' };
  Object.assign(BG.SCENES, SC); Object.assign(BG.KINDS, NAMES);
  BG.DESI = Object.keys(SC);
  BG.desiKit = { S, R, E, poly, texture, wall, floor, plankDoor, barWindow, curtain, pot, shelf, wheel, veg, thela, plant, tree, sky, cloud, light, vignette, hut, stars, grassTufts, chabutra, sh, rgba, lg, rg, INK, hash };
  // pick(): देसी versions when the project style is देसी 2D
  BG.pickDesi = text => { const k = BG.pick(text), s = String(text || '');
    if (/सब्ज़ी|सब्जी|ठेला|गली|बाज़ार|बाजार/i.test(s)) return 'desi_street';
    return { village: 'desi_street', teashop: 'desi_street', night: 'desi_night', haunted: 'desi_night', forest: 'desi_khet', forest_night: 'desi_night', school: 'desi_school', home: /आँगन|आंगन/.test(s) ? 'desi_aangan' : 'desi_kitchen', temple: 'desi_mandir', road: 'desi_khet' }[k] || 'desi_street'; };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC;
})(this);
