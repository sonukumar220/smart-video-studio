// Smart Video Studio – vector backgrounds (our own art, drawn in code → crisp at 4K). Layered with parallax:
// sky (fixed) → far → mid → near → foreground. Design space 1778×1000 units (16:9); 9:16 crops the centre.
(function (root) {
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const DW = 1778, DH = 1000;
  const KINDS = { village: '🌞 गाँव (दिन)', teashop: '☕ चाय की दुकान', haunted: '🏚️ भूतिया हवेली (रात)', night: '🌙 गाँव (रात)', forest: '🌳 जंगल (दिन)', forest_night: '🌲 जंगल (रात)',
    school: '🏫 स्कूल की कक्षा', home: '🏠 घर के अंदर', temple: '🛕 मंदिर', road: '🛣️ गाँव की सड़क' };

  // ---- primitives (units) ----
  const P = {
    grad(c, y0, y1, stops) { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; },
    rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); },
    circ(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fillStyle = col; c.fill(); },
    ell(c, x, y, rx, ry, col) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 2 * PI); c.fillStyle = col; c.fill(); },
    poly(c, pts, col, stroke, lw) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); if (col) { c.fillStyle = col; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; c.lineJoin = 'round'; c.stroke(); } },
    line(c, x0, y0, x1, y1, col, lw) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); },
    hills(c, y, amp, col, seed, x0 = -300, x1 = DW + 300) { c.beginPath(); c.moveTo(x0, DH); for (let x = x0; x <= x1; x += 20) c.lineTo(x, y - amp * (0.55 * sin(x / 210 + seed) + 0.3 * sin(x / 97 + seed * 2) + 0.15 * sin(x / 41 + seed * 3))); c.lineTo(x1, DH); c.closePath(); c.fillStyle = col; c.fill(); },
    cloud(c, x, y, s, col) { [[0, 0, 40], [38, -14, 46], [80, 0, 38], [42, 12, 36], [-30, 8, 28], [112, 10, 26]].forEach(([dx, dy, r]) => P.circ(c, x + dx * s, y + dy * s, r * s, col)); },
    tree(c, x, y, s, t, o = {}) { // neem/peepal style
      const tr = o.trunk || '#6d4c41', lf = o.leaf || ['#2e7d32', '#388e3c', '#43a047'], sw = sin(t * 0.8 + x) * 3 * s;
      P.poly(c, [[x - 16 * s, y], [x - 10 * s, y - 150 * s], [x - 40 * s, y - 210 * s], [x - 30 * s, y - 215 * s], [x, y - 175 * s], [x + 34 * s, y - 220 * s], [x + 42 * s, y - 212 * s], [x + 10 * s, y - 150 * s], [x + 16 * s, y]], tr);
      for (let i = 0; i < 14; i++) { const a = hash(i + x) * 2 * PI, r = (40 + hash(i * 3 + x) * 70) * s; P.circ(c, x + cos(a) * r * 1.3 + sw, y - 250 * s + sin(a) * r * 0.6, (48 + hash(i * 7 + x) * 30) * s, lf[i % lf.length]); }
      if (o.shade !== false) for (let i = 0; i < 6; i++) P.circ(c, x + (hash(i * 11 + x) - 0.5) * 160 * s + sw, y - 280 * s + hash(i * 5 + x) * 40 * s, 22 * s, 'rgba(255,255,255,0.08)');
    },
    palm(c, x, y, s, t) { c.strokeStyle = '#8d6e63'; c.lineWidth = 16 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30 * s, y - 160 * s, x + 10 * s, y - 300 * s); c.stroke();
      for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.45 + sin(t + i) * 0.04, tx = x + 10 * s, ty = y - 300 * s; c.strokeStyle = i % 2 ? '#2e7d32' : '#388e3c'; c.lineWidth = 14 * s; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + cos(a) * 80 * s, ty + sin(a) * 80 * s - 20 * s, tx + cos(a) * 140 * s, ty + sin(a) * 140 * s + 50 * s); c.stroke(); } },
    bush(c, x, y, s, col) { [[0, 0, 30], [28, -8, 26], [-26, -4, 24], [8, -22, 24]].forEach(([dx, dy, r]) => P.circ(c, x + dx * s, y + dy * s, r * s, col)); },
    grass(c, y, col, seed, n = 90) { c.strokeStyle = col; c.lineWidth = 3; for (let i = 0; i < n; i++) { const x = hash(i + seed) * (DW + 600) - 300, h = 10 + hash(i * 3 + seed) * 18, yy = y + hash(i * 7 + seed) * (DH - y); c.beginPath(); c.moveTo(x, yy); c.lineTo(x - 5, yy - h); c.moveTo(x, yy); c.lineTo(x + 4, yy - h * 0.8); c.stroke(); } },
    hut(c, x, y, s, wall = '#d7a86e', roof = '#8d5a2b') {
      P.rect(c, x, y - 170 * s, 260 * s, 170 * s, wall); P.rect(c, x, y - 40 * s, 260 * s, 40 * s, 'rgba(0,0,0,0.08)');
      for (let i = 0; i < 6; i++) P.rect(c, x + (20 + i * 40) * s, y - 160 * s + hash(i) * 50 * s, 12 * s, 6 * s, 'rgba(120,70,30,0.25)');
      P.poly(c, [[x - 40 * s, y - 160 * s], [x + 130 * s, y - 290 * s], [x + 300 * s, y - 160 * s]], roof);
      c.strokeStyle = 'rgba(60,30,10,0.35)'; c.lineWidth = 4 * s; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(x + 130 * s, y - 288 * s); c.lineTo(x - 40 * s + i * 42 * s, y - 160 * s); c.stroke(); }
      P.rect(c, x + 100 * s, y - 120 * s, 64 * s, 120 * s, '#4e342e'); P.rect(c, x + 104 * s, y - 116 * s, 56 * s, 116 * s, '#6d4c41');
      P.rect(c, x + 196 * s, y - 120 * s, 40 * s, 40 * s, '#3e2723'); P.line(c, x + 216 * s, y - 120 * s, x + 216 * s, y - 80 * s, '#8d6e63', 3 * s);
    },
    house(c, x, y, s, wall = '#f3e5ab', trim = '#c0392b') { // pucca house
      P.rect(c, x, y - 220 * s, 300 * s, 220 * s, wall); P.rect(c, x - 10 * s, y - 232 * s, 320 * s, 16 * s, trim);
      P.rect(c, x + 120 * s, y - 130 * s, 60 * s, 130 * s, '#5d4037');
      [[40, -170], [220, -170]].forEach(([dx, dy]) => { P.rect(c, x + dx * s, y + dy * s, 44 * s, 54 * s, '#4fc3f7'); P.line(c, x + (dx + 22) * s, y + dy * s, x + (dx + 22) * s, y + (dy + 54) * s, '#37474f', 3 * s); c.strokeStyle = '#37474f'; c.lineWidth = 4 * s; c.strokeRect(x + dx * s, y + dy * s, 44 * s, 54 * s); });
    },
    fence(c, y, x0, x1, col) { for (let x = x0; x < x1; x += 46) { P.rect(c, x, y - 70, 12, 70, col); } P.rect(c, x0, y - 55, x1 - x0, 8, col); P.rect(c, x0, y - 25, x1 - x0, 8, col); },
    well(c, x, y, s) { P.ell(c, x, y - 60 * s, 70 * s, 18 * s, '#9e9e9e'); P.rect(c, x - 70 * s, y - 60 * s, 140 * s, 60 * s, '#9e9e9e'); P.ell(c, x, y - 60 * s, 56 * s, 12 * s, '#263238');
      for (let i = 0; i < 4; i++) P.rect(c, x - 70 * s + i * 36 * s, y - 50 * s, 30 * s, 14 * s, 'rgba(0,0,0,0.1)'); P.rect(c, x - 64 * s, y - 160 * s, 8 * s, 100 * s, '#6d4c41'); P.rect(c, x + 56 * s, y - 160 * s, 8 * s, 100 * s, '#6d4c41'); P.rect(c, x - 70 * s, y - 166 * s, 140 * s, 10 * s, '#5d4037'); },
    charpai(c, x, y, s) { P.rect(c, x, y - 60 * s, 220 * s, 16 * s, '#8d5a2b'); for (let i = 0; i < 4; i++) P.rect(c, x + [4, 200, 20, 186][i] * s, y - 50 * s, 12 * s, 50 * s, '#6d4c41'); c.strokeStyle = '#d7ccc8'; c.lineWidth = 2 * s; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(x + i * 22 * s, y - 60 * s); c.lineTo(x + i * 22 * s - 10 * s, y - 44 * s); c.stroke(); } },
    sign(c, x, y, w, h, bg, fg, txt, fs) { P.rect(c, x, y, w, h, bg); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 4; c.strokeRect(x, y, w, h); c.fillStyle = fg; c.font = `700 ${fs}px "Noto Sans Devanagari", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x + w / 2, y + h / 2 + fs * 0.05); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; },
    lamp(c, x, y, t, s = 1) { const f = 0.85 + 0.15 * sin(t * 13 + x) * sin(t * 7); const g = c.createRadialGradient(x, y, 2, x, y, 120 * s * f); g.addColorStop(0, 'rgba(255,200,80,0.55)'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.fillRect(x - 130 * s, y - 130 * s, 260 * s, 260 * s); P.ell(c, x, y, 8 * s, 14 * s * f, '#ffca28'); P.ell(c, x, y + 4 * s, 4 * s, 7 * s * f, '#fff8e1'); },
    stars(c, n, t, seed = 1) { for (let i = 0; i < n; i++) { const tw = 0.5 + 0.5 * sin(t * (1 + hash(i) * 3) + i); c.fillStyle = `rgba(255,255,240,${0.35 + 0.6 * tw})`; const r = 1 + hash(i + seed) * 2.2; c.beginPath(); c.arc(hash(i * 3 + seed) * (DW + 400) - 200, hash(i * 7 + seed) * 520, r, 0, 2 * PI); c.fill(); } },
    moon(c, x, y, r) { const g = c.createRadialGradient(x, y, r * 0.5, x, y, r * 3.2); g.addColorStop(0, 'rgba(240,240,210,0.35)'); g.addColorStop(1, 'rgba(240,240,210,0)'); c.fillStyle = g; c.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4); P.circ(c, x, y, r, '#f4f1d0'); P.circ(c, x - r * 0.3, y - r * 0.2, r * 0.18, 'rgba(0,0,0,0.07)'); P.circ(c, x + r * 0.25, y + r * 0.3, r * 0.12, 'rgba(0,0,0,0.07)'); },
    sun(c, x, y, r, t) { const g = c.createRadialGradient(x, y, r * 0.8, x, y, r * 3); g.addColorStop(0, 'rgba(255,236,130,0.6)'); g.addColorStop(1, 'rgba(255,236,130,0)'); c.fillStyle = g; c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); P.circ(c, x, y, r, '#ffe066'); },
    deadTree(c, x, y, s, col) { c.strokeStyle = col; c.lineCap = 'round'; const br = (x0, y0, a, l, w, d) => { if (d > 5 || l < 8) return; const x1 = x0 + cos(a) * l, y1 = y0 + sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); br(x1, y1, a - 0.45 - hash(d + x0) * 0.3, l * 0.72, w * 0.68, d + 1); br(x1, y1, a + 0.4 + hash(d * 2 + y0) * 0.3, l * 0.68, w * 0.66, d + 1); }; br(x, y, -PI / 2, 120 * s, 22 * s, 0); },
    bat(c, x, y, s, t) { const f = sin(t * 18) * 0.6; c.fillStyle = '#05030a'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 20 * s, y - 18 * s * f - 6 * s, x - 36 * s, y - 4 * s); c.quadraticCurveTo(x - 20 * s, y + 2 * s, x, y + 6 * s); c.quadraticCurveTo(x + 20 * s, y + 2 * s, x + 36 * s, y - 4 * s); c.quadraticCurveTo(x + 20 * s, y - 18 * s * f - 6 * s, x, y); c.fill(); },
    window(c, x, y, w, h, frame, glass) { P.rect(c, x, y, w, h, glass); c.strokeStyle = frame; c.lineWidth = 10; c.strokeRect(x, y, w, h); P.line(c, x + w / 2, y, x + w / 2, y + h, frame, 6); P.line(c, x, y + h / 2, x + w, y + h / 2, frame, 6); },
  };

  // ---- scenes: list of layers {d: parallax depth 0..1, draw(c,t)} ----
  const SCENES = {
    village: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 640, ['#5fb8ff', '#a7dcff', '#e6f7ff'])); P.sun(c, 1500, 150, 62, t); [[200, 150, 1.1], [900, 90, 0.8], [1300, 230, 0.7]].forEach(([x, y, s], i) => P.cloud(c, ((x + t * (8 + i * 3)) % (DW + 400)) - 200, y, s, 'rgba(255,255,255,0.92)')); } },
      { d: 0.15, draw: c => { P.hills(c, 560, 70, '#9ccc9c', 1); P.hills(c, 610, 45, '#7cb87c', 4); } },
      { d: 0.35, draw: c => { P.rect(c, -400, 640, DW + 800, 400, P.grad(c, 640, DH, ['#9ccc65', '#7cb342'])); P.palm(c, 60, 660, 0.9, t); P.hut(c, 120, 690, 1.0); P.tree(c, 760, 690, 1.05, t); P.house(c, 1050, 690, 0.95); P.palm(c, 1560, 670, 0.8, t); P.bush(c, 1000, 690, 1.2, '#558b2f'); } },
      { d: 0.6, draw: c => { c.fillStyle = '#d7b98a'; c.beginPath(); c.moveTo(-400, 860); c.quadraticCurveTo(DW / 2, 780, DW + 400, 860); c.lineTo(DW + 400, 930); c.quadraticCurveTo(DW / 2, 850, -400, 930); c.fill(); P.well(c, 560, 770, 0.8); P.fence(c, 770, 1300, 1720, '#a1887f'); } },
      { d: 1, draw: c => { P.grass(c, 900, '#558b2f', 3, 120); P.bush(c, -40, 1000, 1.6, '#4c8a2c'); P.bush(c, 1830, 1000, 1.8, '#4c8a2c'); } },
    ],
    teashop: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 640, ['#79c3ff', '#cdeeff'])); P.cloud(c, ((300 + t * 10) % (DW + 400)) - 200, 120, 1, '#ffffffe6'); } },
      { d: 0.2, draw: c => { P.tree(c, 120, 650, 1.2, t); P.house(c, 1400, 650, 0.9, '#ffe0b2', '#6d4c41'); } },
      { d: 0.45, draw: c => {
        P.rect(c, -400, 640, DW + 800, 400, P.grad(c, 640, DH, ['#cfa36a', '#b58550']));
        // stall
        const x = 420, y = 700; P.rect(c, x, y - 330, 820, 330, '#ffcc80'); P.rect(c, x, y - 330, 820, 18, '#e65100');
        P.poly(c, [[x - 50, y - 330], [x + 870, y - 330], [x + 820, y - 410], [x, y - 410]], '#d32f2f'); for (let i = 0; i < 9; i++) P.poly(c, [[x - 50 + i * 102, y - 330], [x + i * 102, y - 330], [x - 25 + i * 102, y - 300]], i % 2 ? '#fff' : '#d32f2f');
        P.sign(c, x + 160, y - 470, 500, 80, '#fff8e1', '#b71c1c', 'चाय की दुकान ☕', 52);
        P.rect(c, x + 40, y - 280, 740, 14, '#8d6e63'); for (let i = 0; i < 8; i++) { P.rect(c, x + 70 + i * 90, y - 330 + 10, 40, 40, ['#ffeb3b', '#ff7043', '#81c784', '#4fc3f7'][i % 4]); }
        for (let i = 0; i < 7; i++) P.rect(c, x + 60 + i * 100, y - 260, 50, 70, ['#ef9a9a', '#ce93d8', '#ffe082'][i % 3]);
        P.rect(c, x + 20, y - 170, 780, 170, '#8d5a2b'); P.rect(c, x + 20, y - 170, 780, 18, '#6d4c41');
        // stove + kettle with steam
        P.rect(c, x + 560, y - 210, 110, 40, '#424242'); P.ell(c, x + 615, y - 245, 50, 38, '#b0bec5'); P.rect(c, x + 600, y - 300, 30, 30, '#90a4ae');
        for (let i = 0; i < 3; i++) { const yy = y - 310 - ((t * 40 + i * 30) % 90); c.fillStyle = `rgba(255,255,255,${0.5 - ((t * 40 + i * 30) % 90) / 200})`; c.beginPath(); c.arc(x + 615 + sin(t * 3 + i) * 10, yy, 14 + i * 3, 0, 2 * PI); c.fill(); }
        for (let i = 0; i < 4; i++) { P.rect(c, x + 100 + i * 50, y - 196, 22, 26, '#fff3e0'); P.rect(c, x + 103 + i * 50, y - 192, 16, 12, '#a1622c'); }
      } },
      { d: 0.7, draw: c => { P.charpai(c, 80, 900, 1.1); P.charpai(c, 1380, 910, 1.15); } },
      { d: 1, draw: c => { P.grass(c, 940, '#8d6e63', 9, 40); } },
    ],
    haunted: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 760, ['#06040f', '#1a1030', '#3a2550'])); P.stars(c, 90, t); P.moon(c, 1420, 170, 80); P.cloud(c, ((1100 + t * 14) % (DW + 400)) - 200, 200, 1.2, 'rgba(40,30,60,0.85)'); } },
      { d: 0.12, draw: c => { P.hills(c, 650, 60, '#120b1e', 7); } },
      { d: 0.3, draw: c => { // haveli
        const x = 520, y = 720; P.rect(c, x, y - 360, 740, 360, '#231a2e'); P.rect(c, x - 20, y - 380, 780, 26, '#2e2340');
        for (let i = 0; i < 5; i++) { const wx = x + 50 + i * 140; c.fillStyle = i === 1 || i === 3 ? `rgba(240,180,70,${0.75 + 0.25 * sin(t * 9 + i) * sin(t * 4)})` : '#0d0915'; c.beginPath(); c.moveTo(wx, y - 220); c.lineTo(wx, y - 300); c.arc(wx + 40, y - 300, 40, PI, 0); c.lineTo(wx + 80, y - 220); c.fill(); }
        P.poly(c, [[x + 280, y], [x + 280, y - 150], [x + 370, y - 210], [x + 460, y - 150], [x + 460, y]], '#0b0710');
        for (let i = 0; i < 3; i++) { P.rect(c, x + 120 + i * 260, y - 460, 60, 90, '#231a2e'); P.poly(c, [[x + 110 + i * 260, y - 460], [x + 150 + i * 260, y - 520], [x + 190 + i * 260, y - 460]], '#2e2340'); }
        P.poly(c, [[x + 80, y - 140], [x + 180, y - 130], [x + 150, y - 40]], 'rgba(0,0,0,0.35)'); // crack shadow
      } },
      { d: 0.55, draw: c => { P.rect(c, -400, 720, DW + 800, 300, P.grad(c, 720, DH, ['#170f20', '#0a0610'])); P.deadTree(c, 220, 760, 1.6, '#0c0812'); P.deadTree(c, 1560, 760, 1.3, '#0c0812');
        for (let i = 0; i < 4; i++) P.bat(c, ((200 + i * 380 + t * (60 + i * 20)) % (DW + 300)) - 150, 260 + sin(t * 2 + i) * 40 + i * 30, 1.1, t + i); } },
      { d: 1, draw: c => { for (let i = 0; i < 18; i++) P.rect(c, -200 + i * 120, 920 - hash(i) * 60, 14, 90 + hash(i) * 60, '#05030a'); P.rect(c, -300, 900, DW + 600, 12, '#05030a'); } },
    ],
    night: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 700, ['#07102e', '#16245a', '#2b3c78'])); P.stars(c, 140, t, 3); P.moon(c, 300, 160, 60); } },
      { d: 0.15, draw: c => { P.hills(c, 600, 60, '#0e1a33', 2); } },
      { d: 0.35, draw: c => { P.rect(c, -400, 660, DW + 800, 400, P.grad(c, 660, DH, ['#1b2f24', '#0f1d16'])); P.hut(c, 220, 700, 1, '#4e3a2a', '#2e1f14'); P.tree(c, 860, 700, 1, t, { trunk: '#1d140f', leaf: ['#0f2416', '#132d1c', '#183522'], shade: false }); P.house(c, 1180, 700, 0.95, '#3d3a52', '#241e30');
        c.fillStyle = 'rgba(255,200,90,0.8)'; c.fillRect(1218, 538, 42, 52); P.lamp(c, 440, 640, t, 1); } },
      { d: 1, draw: c => { P.grass(c, 900, '#0b1610', 5, 110); } },
    ],
    forest: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 600, ['#8fd3ff', '#e3f6d0'])); } },
      { d: 0.15, draw: c => { for (let i = 0; i < 10; i++) P.tree(c, -200 + i * 230, 660, 0.9, t, { leaf: ['#7fb685', '#8cc492'], trunk: '#8d7a6b', shade: false }); } },
      { d: 0.4, draw: c => { P.rect(c, -400, 660, DW + 800, 400, P.grad(c, 660, DH, ['#7cb342', '#558b2f'])); for (let i = 0; i < 7; i++) P.tree(c, -100 + i * 320 + hash(i) * 80, 720, 1.25, t); } },
      { d: 0.7, draw: c => { c.fillStyle = '#c8a96e'; c.beginPath(); c.moveTo(700, DH); c.quadraticCurveTo(880, 820, 860, 700); c.lineTo(920, 700); c.quadraticCurveTo(980, 820, 1150, DH); c.fill(); for (let i = 0; i < 6; i++) P.bush(c, hash(i + 4) * DW, 840 + hash(i) * 60, 1.4, i % 2 ? '#33691e' : '#43a047'); } },
      { d: 1, draw: c => { P.grass(c, 880, '#33691e', 8, 140); } },
    ],
    forest_night: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 700, ['#030a14', '#0b1d2e', '#123040'])); P.stars(c, 70, t, 9); P.moon(c, 1350, 140, 50); } },
      { d: 0.15, draw: c => { for (let i = 0; i < 10; i++) P.tree(c, -200 + i * 230, 660, 0.9, t, { leaf: ['#0a1a1c', '#0c2022'], trunk: '#0a1214', shade: false }); } },
      { d: 0.4, draw: c => { P.rect(c, -400, 660, DW + 800, 400, P.grad(c, 660, DH, ['#0c1d14', '#06110b'])); for (let i = 0; i < 7; i++) P.tree(c, -100 + i * 320 + hash(i) * 80, 720, 1.25, t, { leaf: ['#0f2a1a', '#123220', '#0b2416'], trunk: '#160e0a', shade: false });
        for (let i = 0; i < 16; i++) { const a = 0.4 + 0.6 * sin(t * 2 + i * 1.7); P.circ(c, hash(i * 9) * DW + sin(t * 0.7 + i) * 20, 500 + hash(i * 4) * 380, 3.5, `rgba(200,255,120,${a})`); } } },
      { d: 1, draw: c => { P.grass(c, 880, '#04100a', 8, 140); } },
    ],
    school: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, '#f3e3c3'); P.rect(c, -400, 0, DW + 800, 60, '#e6cfa5'); P.window(c, -120, 220, 220, 260, '#795548', '#bfe7ff'); P.window(c, 1640, 220, 220, 260, '#795548', '#bfe7ff'); } },
      { d: 0.25, draw: c => {
        P.rect(c, 330, 150, 1120, 470, '#6d4c41'); P.rect(c, 350, 170, 1080, 430, '#1f4d3a'); P.rect(c, 360, 590, 1060, 14, '#8d6e63');
        c.fillStyle = 'rgba(255,255,255,0.92)'; c.font = '700 74px "Noto Sans Devanagari", sans-serif'; c.fillText('क  ख  ग  घ', 420, 290); c.font = '700 64px "Noto Sans Devanagari", sans-serif'; c.fillText('२ + ३ = ५', 420, 420); c.fillText('आज का पाठ', 900, 300);
        c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 4; c.beginPath(); c.arc(1180, 450, 70, 0, 2 * PI); c.stroke();
        P.rect(c, 120, 520, 170, 240, '#8d6e63'); P.sign(c, 1500, 80, 200, 70, '#fff', '#1a237e', 'कक्षा 5', 40);
        c.fillStyle = '#fff'; c.beginPath(); c.arc(1600, 300, 46, 0, 2 * PI); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 6; c.stroke(); P.line(c, 1600, 300, 1600, 270, '#333', 5); P.line(c, 1600, 300, 1600 + 22 * cos(t * 0.5), 300 + 22 * sin(t * 0.5), '#c62828', 4);
      } },
      { d: 0.5, draw: c => { P.rect(c, -400, 700, DW + 800, 300, P.grad(c, 700, DH, ['#c79a68', '#a97c4c'])); for (let i = 0; i < 12; i++) P.line(c, -400 + i * 220, 700, -600 + i * 260, DH, 'rgba(0,0,0,0.08)', 3); P.rect(c, 760, 640, 260, 100, '#8d5a2b'); P.rect(c, 760, 640, 260, 16, '#6d4c41'); } },
      { d: 1, draw: c => { [80, 640, 1200].forEach(x => { P.rect(c, x, 860, 420, 40, '#8d5a2b'); P.rect(c, x + 20, 900, 20, 100, '#5d4037'); P.rect(c, x + 380, 900, 20, 100, '#5d4037'); P.rect(c, x, 830, 420, 14, '#a1887f'); }); } },
    ],
    home: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 720, ['#ffe9c4', '#f6d6a0'])); for (let i = 0; i < 14; i++) P.rect(c, -400 + i * 180, 0, 6, 720, 'rgba(150,100,40,0.08)'); P.rect(c, -400, 300, DW + 800, 14, '#d7a86e'); } },
      { d: 0.25, draw: c => {
        P.window(c, 160, 170, 300, 260, '#8d5a2b', '#9fd8ff'); P.tree(c, 310, 440, 0.4, t); c.save(); c.beginPath(); c.rect(160, 170, 300, 260); c.clip(); P.cloud(c, 200 + (t * 6) % 200, 230, 0.5, '#fff'); c.restore(); P.window(c, 160, 170, 300, 260, '#8d5a2b', 'rgba(0,0,0,0)');
        P.rect(c, 140, 160, 30, 290, '#e57373'); P.rect(c, 450, 160, 30, 290, '#e57373');
        // shelf with utensils
        P.rect(c, 640, 250, 520, 16, '#8d5a2b'); P.rect(c, 640, 400, 520, 16, '#8d5a2b');
        for (let i = 0; i < 6; i++) { P.ell(c, 690 + i * 85, 228, 30, 24, ['#b0bec5', '#ffb74d', '#90a4ae'][i % 3]); P.rect(c, 670 + i * 85, 340, 40, 60, ['#ffcc80', '#ef9a9a', '#c5e1a5'][i % 3]); }
        P.rect(c, 1300, 140, 160, 200, '#fff8e1'); c.strokeStyle = '#ffb300'; c.lineWidth = 10; c.strokeRect(1300, 140, 160, 200); P.circ(c, 1380, 220, 46, '#ff7043'); P.rect(c, 1360, 260, 40, 60, '#ffcc80'); // framed picture
        P.lamp(c, 1520, 520, t, 0.6); P.rect(c, 1500, 530, 40, 14, '#bf360c');
        P.rect(c, -200, 0, 300, 720, '#5d4037'); P.rect(c, -180, 20, 260, 700, '#795548');
      } },
      { d: 0.55, draw: c => { P.rect(c, -400, 720, DW + 800, 300, P.grad(c, 720, DH, ['#d9a066', '#b97a4b'])); c.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 10; i++) c.fillRect(-400 + i * 260, 720, 120, 300);
        P.rect(c, 1100, 860, 420, 120, '#c62828'); P.rect(c, 1110, 870, 400, 100, '#e53935'); for (let i = 0; i < 8; i++) P.rect(c, 1120 + i * 50, 880, 26, 80, '#ffb300'); } },
      { d: 1, draw: c => { P.charpai(c, 60, 1000, 1.4); P.circ(c, 1700, 940, 60, '#8d6e63'); P.bush(c, 1700, 880, 1, '#2e7d32'); } },
    ],
    temple: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 640, ['#ffb74d', '#ffe0b2', '#fff3e0'])); P.sun(c, 1500, 200, 70, t); } },
      { d: 0.2, draw: c => { P.hills(c, 600, 70, '#c5a880', 3); P.tree(c, 160, 680, 1.1, t); P.tree(c, 1620, 680, 1.0, t); } },
      { d: 0.4, draw: c => {
        const x = 620; P.rect(c, -400, 660, DW + 800, 400, P.grad(c, 660, DH, ['#e8d4b0', '#cdb38b']));
        for (let i = 0; i < 5; i++) P.rect(c, x - 100 + i * 20, 640 + i * 22, 740 - i * 40, 22, i % 2 ? '#e0c9a6' : '#d5bb94');
        P.rect(c, x, 360, 540, 290, '#f5e6c8'); P.rect(c, x + 200, 450, 140, 200, '#5d4037'); P.ell(c, x + 270, 450, 70, 40, '#5d4037');
        for (let i = 0; i < 4; i++) P.rect(c, x + 30 + i * 150, 380, 40, 270, '#ecd9b6');
        P.poly(c, [[x + 120, 360], [x + 270, 80], [x + 420, 360]], '#f0d9a8'); for (let i = 0; i < 6; i++) P.line(c, x + 140 + i * 6, 340 - i * 45, x + 400 - i * 6, 340 - i * 45, '#d9b97f', 6);
        P.circ(c, x + 270, 74, 18, '#ffc107'); P.line(c, x + 270, 56, x + 270, 0, '#8d6e63', 4); P.poly(c, [[x + 272, 4], [x + 340 + sin(t * 3) * 8, 22], [x + 272, 40]], '#ff6d00');
        for (let i = 0; i < 9; i++) P.circ(c, x + 40 + i * 58, 392 + sin(i) * 3, 8, ['#ff9800', '#ffeb3b', '#f44336'][i % 3]);
        P.line(c, x + 260, 450, x + 260, 500, '#8d6e63', 3); P.ell(c, x + 260, 512, 14, 16, '#ffc107');
      } },
      { d: 1, draw: c => { for (let i = 0; i < 6; i++) { const x = 200 + i * 290; P.ell(c, x, 950, 22, 9, '#8d4b2a'); P.lamp(c, x, 932, t + i, 0.45); } } },
    ],
    road: t => [
      { d: 0, draw: c => { P.rect(c, -400, 0, DW + 800, DH, P.grad(c, 0, 600, ['#64b5f6', '#d6efff'])); P.cloud(c, ((200 + t * 9) % (DW + 400)) - 200, 140, 1.1, '#ffffffe6'); P.cloud(c, ((1100 + t * 12) % (DW + 400)) - 200, 90, 0.7, '#ffffffd0'); } },
      { d: 0.15, draw: c => { P.hills(c, 560, 60, '#a5d6a7', 6); } },
      { d: 0.35, draw: c => { P.rect(c, -400, 600, DW + 800, 420, P.grad(c, 600, DH, ['#aed581', '#8bc34a'])); for (let i = 0; i < 9; i++) P.tree(c, -300 + i * 300, 640, 0.6, t); for (let i = 0; i < 7; i++) { const x = -200 + i * 330; P.rect(c, x, 360, 12, 280, '#795548'); P.rect(c, x - 30, 380, 72, 8, '#5d4037'); } c.strokeStyle = '#37474f'; c.lineWidth = 2; for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i < 7; i++) { const x = -200 + i * 330; if (!i) c.moveTo(x - 24 + k * 60, 384); else c.quadraticCurveTo(x - 165, 420, x - 24 + k * 60, 384); } c.stroke(); } } },
      { d: 0.6, draw: c => { c.fillStyle = '#546e7a'; c.beginPath(); c.moveTo(-400, 760); c.lineTo(DW + 400, 760); c.lineTo(DW + 400, 920); c.lineTo(-400, 920); c.fill(); P.rect(c, -400, 756, DW + 800, 8, '#eceff1'); P.rect(c, -400, 916, DW + 800, 8, '#eceff1'); for (let i = 0; i < 16; i++) P.rect(c, -400 + i * 160, 834, 90, 10, '#fff59d');
        P.sign(c, 1320, 560, 300, 90, '#2e7d32', '#fff', 'रामपुर 2 कि.मी.', 40); P.rect(c, 1460, 650, 14, 110, '#9e9e9e'); } },
      { d: 1, draw: c => { P.rect(c, -400, 920, DW + 800, 100, '#a5a575'); P.grass(c, 930, '#689f38', 4, 80); } },
    ],
  };
  const ALIAS = { day: 'village', village: 'village', kids: 'village' };

  // Original sets use the same 1778 x 1000 coordinate space as the core scenes.
  const worlds = {
    lotus:'कमल सरोवर', heavens:'स्वर्ग सभा', hermitage:'ऋषि का आश्रम', fort:'किले का द्वार',
    tomb:'पुराना कब्रिस्तान', cavern:'रहस्यमयी गुफा', library:'पुस्तकालय', stage:'रंगमंच'
  };
  function paintWorld(c,kind,t) {
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const oval=(x,y,w,h,col,r=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fill()};
    const poly=(col,...p)=>{c.fillStyle=col;c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()};
    const grad=(y,h,...colors)=>{const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
    const night=kind==='tomb'||kind==='cavern', gold='#eeba58';
    const sky=night?['#10142d','#414873','#a1bebe']:kind==='heavens'?['#664788','#ea92a4','#ffe3a8']:['#569cc7','#9be2e0','#ffedc1'];
    rect(-400,-200,2600,1300,grad(0,660,...sky));
    oval(1230,202,85,85,night?'#deeaff':'#fff4cd');
    for(let i=0;i<60;i++) {
      const x=(i*193+t*4)%2600-400, y=65+((i*127)%275);
      if(night) oval(x,y,2,2,'#fff'); else if(i<14) oval(x,y,155,23,'#fff5');
    }
    for(let j=0;j<3;j++) {
      const pts=[[-450,810]];
      for(let i=-4;i<23;i++)pts.push([i*112,448+82*j+65*Math.sin(i*.88+j)+36*Math.cos(i*2.1+j)]);
      poly((night?['#424469','#353856','#21243e']:['#83b6b8','#549997','#377e74'])[j],...pts,[2500,810]);
    }
    rect(-400,703,2600,400,grad(700,360,...(night?['#464562','#18182e']:['#babe72','#577433'])));
    function tree(x,y,s) {
      c.save();c.translate(x,y);c.scale(s,s);
      const bark=night?'#16172b':'#68432e';
      poly(bark,[-90,5],[-28,-65],[-19,-352],[-140,-510],[-17,-421],[65,-604],[19,-389],[170,-470],[25,-321],[46,-53],[90,5]);
      if(!night) for(let i=0;i<11;i++) oval(135*Math.sin(i*2.5),-455+73*Math.cos(i*1.7),112,105,['#225a49','#377e44','#609845','#89ad43'][i%4]);
      c.restore();
    }
    if(kind==='lotus'){
      rect(-400,640,2600,375,grad(640,360,'#a3dad1','#277487','#124257'));
      for(let i=0;i<100;i++)oval((193*i)%2200-200+10*Math.sin(i+t),652+i*3.4,15+i%53,2,'#fffcde77');
      for(let i=0;i<18;i++){
        const x=(i*333)%1900,y=720+(i*137)%268+4*Math.sin(t+i);
        oval(x,y,62,15,'#28644c');oval(x,y-5,60,11,'#73ad57');
        for(let j=-2;j<=2;j++)oval(x+j*12,y-22,10,26,j%2?'#ec83ae':'#ffd3df',j*.47);
        oval(x,y-12,10,4,gold);
      }
      tree(50,790,1.25);tree(1710,760,.95);
    }
    if(kind==='hermitage'){
      tree(220,745,1.2);tree(1260,710,.9);tree(1620,760,1.3);
      rect(351,423,600,310,'#d59b5c');rect(375,423,480,306,'#f2c887');
      rect(525,498,143,235,'#432820');rect(725,515,90,96,'#563326');
      poly('#77432a',[215,466],[589,193],[1080,466]);
      for(let i=0;i<80;i++)poly(i%2?'#d8953a':'#edb75f',[589,177],[240+i*10,443],[258+i*10,452+13*Math.sin(i)]);
      for(let i=0;i<3;i++)rect(450-i*26,729+i*19,320+i*52,18,'#a56744');
      for(let i=0;i<12;i++)rect(1140+i*55,596,12,155,'#875632');
      rect(1120,637,680,14,'#a57347');rect(1120,690,680,14,'#a57347');
    }
    if(kind==='fort'){
      rect(-400,362,2600,425,'#a5533c');
      for(let i=-6;i<33;i++)rect(i*73,300,48,66,'#ab5842');
      for(let i=0;i<13;i++)rect(-300,370+i*32,2400,2,'#783a3166');
      for(const x of [325,1453]){
        rect(x-185,231,370,560,grad(231,560,'#df9063','#94432e'));
        oval(x,226,184,132,'#b15339');rect(x-204,215,408,38,'#ffb974');
        for(let j=-1;j<=1;j++){rect(x+j*98-16,330,32,100,'#45282c');oval(x+j*98,330,16,26,'#45282c')}
        rect(x,0,7,112,'#5a3434');poly('#ff722f',[x,4],[x+160,31+10*Math.sin(t*3)],[x,68]);
      }
      for(const [r,col] of [[290,'#efa56e'],[248,'#612f29'],[220,'#231828']]){
        oval(889,544,r,r,col);rect(889-r,544,2*r,245,col);
      }
      poly('#deab7a',[665,785],[1113,785],[1500,1000],[278,1000]);
    }
    if(kind==='heavens'||kind==='library'||kind==='stage'){
      if(kind!=='heavens')rect(-400,-100,2600,900,grad(0,800,'#21172c','#78412b'));
      rect(-400,730,2600,360,grad(730,300,...(kind==='heavens'?['#fff5cc','#d8a7a9']:['#be7850','#60302d'])));
      for(let i=-6;i<8;i++)poly('#402a362b',[889+i*176,730],[893+i*176,730],[896+i*347,1020],[888+i*347,1020]);
      for(let i=0;i<6;i++)rect(-400,736+i*i*11,2600,3,'#ffffff42');
      if(kind==='library'){
        for(let shelf=0;shelf<5;shelf++){
          for(let i=0;i<105;i++){
            const h=60+(i*31+shelf*17)%54,x=i*23-290,y=164+shelf*135;
            rect(x,y-h,21,h,['#387c7d','#aa433e','#bc8342','#517197','#59825a'][(i*7+shelf)%5]);
            rect(x+2,y-h+11,17,4,gold);rect(x+3,y-10,15,2,gold);
          }
          rect(-320,164+shelf*135,2530,17,'#ba7143');
        }
        for(let i=-1;i<=6;i++)rect(i*350,0,25,740,'#693920');
      } else if(kind==='heavens'){
        for(let i=0;i<34;i++)oval((i*233+t*5)%2400-280,602+45*Math.sin(i),150,68,'#fff6edbf');
        for(const x of [55,387,1391,1723]){
          rect(x-58,0,116,712,'#f7e6bf');rect(x-29,0,31,696,'#fffbe8');
          for(const y of [67,102,628,680,707])rect(x-86,y,172,24,gold);
        }
        for(let i=0;i<5;i++)rect(560+i*30,744-i*20,658-i*60,20,i%2?gold:'#fff6d3');
      } else {
        for(const x of [400,1378])poly('#fff6c526',[x-60,0],[x+60,0],[x+410,850],[x-410,850]);
        for(let j=0;j<2;j++)for(let i=0;i<10;i++){
          const x=j?1790-i*37:i*37-12;
          oval(x,317-i*34,65,562,i%2?'#891139':'#b42142');
        }
        for(let i=0;i<10;i++)oval(i*200,0,176,108,'#940f32');
      }
    }
    if(kind==='tomb'){
      tree(120,800,1.48);tree(1550,761,1.19);
      for(let i=0;i<11;i++){
        const x=176*i+20,y=698+68*Math.cos(i*2);
        c.save();c.translate(x,y);c.rotate(.14*Math.sin(i));oval(0,-90,51,49,'#5e6078');rect(-51,-90,102,110,'#5e6078');
        for(let k=0;k<3;k++)rect(-29,-83+16*k,58,4,'#323349');c.restore();
      }
      for(let i=0;i<12;i++)oval(i*175+80*Math.sin(t*.3+i),748+i*11,324,42,'#d4ebff13');
    }
    if(kind==='cavern'){
      for(let i=-3;i<24;i++){
        const x=i*94,h=209+108*Math.sin(i*5)+Math.abs(i-9)*27;
        poly('#29213f',[x-131,-10],[x+89,-10],[x,h]);
        poly('#18132b',[x-93,-10],[x,-10],[x,h-22]);
        if(Math.abs(i-9)>4){
          poly('#3b5678',[x-71,947],[x+15,575+131*Math.sin(i)],[x+91,950]);
          poly('#569bad',[x+15,575+131*Math.sin(i)],[x+32,920],[x-58,947]);
        }
      }
      oval(880,820,530,80,'#53dcc628');
    }
  }
  const sets={audience:'दीवान • शाही दरबार',sunGate:'सूर्य द्वार',ruins:'सूनी बावड़ी',peaks:'हिमालय • हिमशिखर',ocean:'जललोक • समुद्र तल'};
  Object.assign(worlds,sets);
  function panorama(c,key,t){
    const royal=key==='audience',dark=key==='ruins',water=key==='ocean',ice=key==='peaks';
    const [sky,haze,land,floor,trim]={
      audience:['#54243e','#ffa872','#933348','#43162d','#ffce76'],
      sunGate:['#633a97','#ffd599','#bb6c74','#7a486e','#ffe29b'],
      ruins:['#0b112a','#568998','#243249','#131528','#729797'],
      peaks:['#2462a1','#ffe5ce','#737ba2','#b8d8ee','#f9faff'],
      ocean:['#31bfc6','#116295','#123f64','#12384b','#67dfd2']
    }[key];
    const rect=(...a)=>P.rect(c,...a),circle=(...a)=>P.circ(c,...a),poly=(p,col)=>P.poly(c,p,col);
    rect(-500,-50,2800,1150,P.grad(c,0,810,[sky,haze]));
    if(water){
      for(let i=0;i<14;i++){
        const x=i*187+24*sin(t+i);
        poly([[x,-10],[x+72,-10],[x-200,800],[x-470,800]],'#c3ffff13');
      }
      for(let i=0;i<40;i++){
        const x=(i*719+45*t)%2200-200,y=190+310*hash(i)+12*sin(i+2*t);
        P.ell(c,x,y,16,6,'#09405b99');poly([[x-10,y],[x-26,y-9],[x-26,y+9]],'#09405b99');
        c.beginPath();c.arc(i*137%1800,900-(i*49+t*32)%940,3+i%11,0,2*PI);c.strokeStyle='#d9ffff66';c.stroke();
      }
    }else{
      const x=ice?1120:889;
      for(let r=260;r>100;r-=12)circle(x,284,r,'#fffeda09');
      circle(x,284,98,dark?'#bcf2ef':'#fff0be');
      if(!royal&&!ice&&!dark)for(let i=0;i<32;i++){
        const a=i*PI/16+t*.05;
        poly([[889,284],[889+920*cos(a),284+920*sin(a)],[889+920*cos(a+.056),284+920*sin(a+.056)]],'#fffdcd33');
      }
    }
    for(let j=0;j<3;j++)for(let i=-2;i<9;i++){
      const x=i*330+j*107,y=535+94*j-hash(i+j*41)*(ice?410:170);
      poly([[x-368,900],[x,y],[x+380,900]],j===0?haze:j===1?land:floor);
      poly([[x,y],[x+380,900],[x+108,900]],'#12153533');
      if(ice)poly([[x,y],[x+110,y+(900-y)*.29],[x+31,y+68],[x-3,y+87],[x-42,y+54],[x-89,y+(900-y)*.25]],trim);
    }
    rect(-400,738,2600,400,P.grad(c,738,1020,[land,floor]));
    if(ice||water){
      for(const side of [-1,1])for(let i=0;i<13;i++){
        const x=889+side*(275+i*54),y=760+16*sin(i),h=(i+4)*(12+hash(i)*24);
        if(ice){
          for(let n=0;n<4;n++)poly([[x,y-h+n*h*.16],[x-34-n*11,y-h*.51+n*h*.16],[x+34+n*11,y-h*.51+n*h*.16]],n%2?'#224261':'#38607e');
        }else for(let j=-2;j<=2;j++){
          const end=x+25*j+10*sin(i+t),col=i%3?trim:'#f89976';
          P.line(c,x,y,end,y-h*.52,14,col);P.line(c,end,y-h*.52,end+7*j,y-h*.71+5*j*j,12,col);
        }
      }
      for(let i=0;i<55;i++)P.ell(c,hash(i)*1900,750+hash(i+34)*280,4+i%23,3+i%8,'#ffffff21');
      return;
    }
    for(let i=-6;i<=6;i++){
      const x=889+i*188;
      poly([[889+i*74,738],[963+i*74,738],[x+188,1060],[x,1060]],i%2?'#ffffff10':'#120b3022');
    }
    for(let i=0;i<6;i++)rect(-300,739+i*i*9,2500,2,trim);
    if(dark){
      for(let i=0;i<9;i++){
        const y=518+24*i,w=56*i+48;
        for(const side of [-1,1]){
          const x=889+side*w;
          rect(side<0?x-1080:x,y,1080,26,land);rect(side<0?x-1080:x,y,1080,4,trim);
        }
      }
      for(let i=0;i<17;i++)P.ell(c,889+sin(i*43)*129,545+i*10,22+15*sin(i+t),2,'#97edfd66');
    }else{
      poly([[775,738],[1003,738],[1230,1060],[548,1060]],trim);
      poly([[790,738],[988,738],[1199,1060],[579,1060]],'#a31e42');
    }
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=889+side*(244+i*212),y=710+i*32,top=dark?220+hash(i+side)*240:-40;
      rect(x-51,top,102,y-top,P.grad(c,0,y,[land,floor]));
      for(let k=-2;k<=2;k++)rect(x+k*18,top,6,y-top,'#ffffff22');
      for(let k=0;k<4;k++)rect(x-71+6*k,y-12*k,142-12*k,11,k%2?land:trim);
      rect(x-63,top,126,14,trim);
      if(!dark){
        P.ell(c,x,0,194,155+28*i,trim);P.ell(c,x,-14,194,160+28*i,royal?'#891a39':land);
        P.line(c,x-80,0,x-80,282,3,trim);
        circle(x-80,282,19,trim);circle(x-80,282,10+2*sin(t*4+i),'#fff8dc');
      }
    }
    if(royal){
      circle(889,439,134,trim);circle(889,439,121,'#8c1d38');
      rect(768,439,242,186,'#8c1d38');
      for(let j=0;j<5;j++)rect(707-15*j,606+26*j,364+j*30,26,j%2?floor:trim);
      for(const x of [752,1026]){rect(x-16,506,32,114,trim);circle(x,500,26,trim)}
    }
  }
  for(const [key,label] of Object.entries(worlds)){
    KINDS[key]=label;
    SCENES[key]=t=>[{d:0,draw:c=>(sets[key]?panorama:paintWorld)(c,key,t)}];
  }
  // Frame and atmosphere are part of the stored background id, shared with the server.
  function atmosphere(c,mode,W,H,t) {
    if(!mode) return;
    c.save();
    if(mode>=5){
      c.scale(W/1778,H/1000);
      if(mode===5){
        for(let i=0;i<32;i++){
          const x=(i*373+t*31)%2600-400,y=478+hash(i)*530;
          const mist=c.createRadialGradient(x,y,0,x,y,383);
          mist.addColorStop(0,'#dfefff59');mist.addColorStop(1,'#dfefff00');
          P.circ(c,x,y,383,mist);
        }
      }else if(mode===7){
        for(let i=0;i<11;i++){
          const x=190*i+54*sin(t*.4+i);
          P.poly(c,[[x,0],[x+35,0],[x+620,1000],[x+260,1000]],'#ffdc7140');
        }
      }else{
        P.rect(c,0,0,1778,1000,mode===6?'#66151542':mode===8?'#170f506b':'#a46b3366');
        for(let i=0;i<145;i++){
          const x=(i*347+(mode===9?560*t:21*sin(t+i))+2000)%2000-90;
          const y=mode===6?1010-(i*237+t*116)%1020:hash(i)*1000;
          if(mode===9)P.line(c,x,y,x+80,y-6,2,'#ffe3b771');
          else P.circ(c,x,y,3+2*sin(i+t*3),mode===6?'#ffbd63':'#fffada');
        }
      }
      c.restore();return;
    }
    const veil=['','#18385736','#13245136','#ff937023','#10204969'][mode];
    c.fillStyle=veil; c.fillRect(0,0,W,H);
    c.scale(W/1778,H/1000);
    for(let i=0;i<(mode===1?240:89);i++){
      const x=((i*701+Math.sin(i+t)*34+1900-(mode===1?t*193:0))%1900+1900)%1900-60;
      const y=(i*269+t*[0,980,68,125,14][mode])%1100-50;
      c.fillStyle=['','#d4f1ff88','#ffffffe0','#ffa6ba','#fff09d'][mode];
      c.beginPath(); c.ellipse(x,y,mode===1?1.1:2+i%5,mode===1?22:mode===3?10:2+i%5,mode===1 ? .2 : t+i,0,Math.PI*2); c.fill();
    }
    c.restore();
  }
  // opt: {pan: -1..1 camera x, zoom: 1..}
  function draw(ctx, kind, W, H, t, opt = {}) {
    const [base,frame,air] = String(kind).split('~');
    kind=base;
    const crop=[0,-1,0,1][+frame] || 0;
    if (+frame>=1 && +frame<=3) opt={...opt,zoom:(opt.zoom||1)*1.26};
    const f = SCENES[ALIAS[kind] || kind] || SCENES.village, zoom = opt.zoom || 1;
    const k = Math.max(W / DW, H / DH) * zoom, ox = (W - DW * k) / 2, oy = (H - DH * k) / 2 + (zoom > 1 ? (H - DH * k) * 0.3 : 0);
    ctx.save(); ctx.translate(ox - crop * W * .115, oy); ctx.scale(k, k);
    B.TOD = opt.tod || ''; // time of day for scenes that draw their own sky (bgmore.js)
    for (const L of f(t || 0)) { ctx.save(); ctx.translate(-(opt.pan || 0) * L.d * 160, 0); L.draw(ctx); ctx.restore(); }
    if (opt.tod === 'evening') { ctx.fillStyle = 'rgba(255,110,40,0.16)'; ctx.fillRect(-400, 0, DW + 800, DH); }
    else if (opt.tod === 'night' && !(B.NIGHT_OK || []).includes(kind)) { ctx.fillStyle = 'rgba(10,18,60,0.42)'; ctx.fillRect(-400, 0, DW + 800, DH); }
    B.TOD = '';
    ctx.restore();
    if (+air>=1 && +air<=9) atmosphere(ctx,+air,W,H,t||0);
  }
  function pick(text) {
    const s = String(text || ''), night = /रात|अँधेर|अंधेर|night|dark/i.test(s);
    if (/भूत|हवेली|डरावन|haunt|horror|श्मशान|कब्र|चुड़ैल|खंडहर/i.test(s)) return 'haunted';
    if (/चाय|ढाबा|दुकान|बाज़ार|बाजार|tea|shop|market/i.test(s)) return 'teashop';
    if (/स्कूल|कक्षा|क्लास|पाठशाला|school|class/i.test(s)) return 'school';
    if (/मंदिर|पूजा|भगवान|temple|mandir/i.test(s)) return 'temple';
    if (/जंगल|(?:^|[^\u0900-\u097F])वन(?![\u0900-\u097F])|पेड़ों|forest|jungle/i.test(s)) return night ? 'forest_night' : 'forest';
    if (/सड़क|रास्त|road|highway|पुल/i.test(s)) return 'road';
    if (/घर के अंदर|कमरा|कमरे|रसोई|आँगन|आंगन|room|kitchen|inside|indoor/i.test(s)) return 'home';
    if (night) return 'night';
    return 'village';
  }
  const B = { worlds, draw, pick, KINDS, SCENES, P, DW, DH, TOD: '', NIGHT_OK: ['night', 'haunted', 'forest_night', 'desi_night'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = B; else root.SVSBg = B;
})(this);
