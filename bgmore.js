// Smart Video Studio – 🏞️ more देसी 2D backgrounds (our own art, drawn in code → crisp at 4K), registered into SVSBg.
// School, bazaar, temple, ghat, jungle, fields (day/night), city road, railway station, hospital, police station, palace,
// mountains, beach, living room, bedroom, courtyard, shop, office, park, desert, snow, rain, wedding pandal, school ground.
// Design space 1778×1000 (16:9), x from −400 to 2178 for camera pans; 9:16 crops the centre. Uses props.js for objects.
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;
  const BG = NODE ? require('./bg.js') : root.SVSBg;
  if (NODE) require('./bgdesi.js');
  const PR = NODE ? require('./props.js') : root.SVSProps;
  const K = BG.desiKit, { S, R, E, poly, texture, wall, floor, plankDoor, barWindow, curtain, shelf, tree, cloud, light, vignette, stars, grassTufts, sh, rgba, lg, rg, hash } = K;
  const { DW, DH } = BG, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const X0 = -400, XW = DW + 800;
  // a prop from the library, drawn with the background's ink weight
  const pr = (c, key, x, y, h, t, o = {}) => PR && PR.draw(c, key, x, y, h, Object.assign({ lw: 3 / (h / 100), t, shadow: true }, o));
  const night = () => BG.TOD === 'night', eve = () => BG.TOD === 'evening';
  function skyT(c, t, y1, day = ['#6ec0f5', '#e3f4ff'], sun = [1460, 150], o = {}) {
    const sun0 = sun; sun = sun || [1460, 150];
    if (night()) { c.fillStyle = lg(c, 0, 0, 0, y1, ['#08122e', '#1f2f66']); c.fillRect(X0, 0, XW, DH); stars(c, 150, t); c.fillStyle = rg(c, sun[0], sun[1], 30, 260, 'rgba(240,240,200,0.3)', 'rgba(240,240,200,0)'); c.fillRect(sun[0] - 260, sun[1] - 260, 520, 520); S(c, E(sun[0], sun[1], 54, 54), '#f6f1cc', 0); S(c, E(sun[0] - 16, sun[1] - 10, 10, 10), 'rgba(0,0,0,0.07)', 0); return; }
    if (eve()) { c.fillStyle = lg(c, 0, 0, 0, y1, ['#5b4b9a', '#f08a5a', '#ffd58a']); c.fillRect(X0, 0, XW, DH); c.fillStyle = rg(c, sun[0], y1 - 60, 20, 320, 'rgba(255,200,120,0.75)', 'rgba(255,200,120,0)'); c.fillRect(sun[0] - 320, y1 - 380, 640, 640); S(c, E(sun[0], y1 - 70, 66, 66), '#ffcf6a', 0); return; }
    c.fillStyle = lg(c, 0, 0, 0, y1, day); c.fillRect(X0, 0, XW, DH);
    if (sun0) { c.fillStyle = rg(c, sun[0], sun[1], 10, 260, 'rgba(255,240,170,0.7)', 'rgba(255,240,170,0)'); c.fillRect(sun[0] - 260, sun[1] - 260, 520, 520); S(c, E(sun[0], sun[1], 54, 54), '#ffe36a', 0); }
    if (o.clouds !== false) [[180, 110, 0.9], [760, 70, 0.65], [1180, 170, 0.55]].forEach(([x, y, s], i) => cloud(c, ((x + t * (7 + i * 3)) % (DW + 400)) - 200, y, s));
  }
  function hills(c, y, amp, col, seed, ol = 0) { c.beginPath(); c.moveTo(X0, DH); for (let x = X0; x <= X0 + XW; x += 24) c.lineTo(x, y - amp * (0.55 * sin(x / 230 + seed) + 0.3 * sin(x / 97 + seed * 2) + 0.15 * sin(x / 41 + seed * 3))); c.lineTo(X0 + XW, DH); c.closePath(); c.fillStyle = col; c.fill(); if (ol) { c.lineWidth = ol; c.strokeStyle = K.INK; c.stroke(); } }
  function ground(c, y, col, seed, grass) { c.fillStyle = lg(c, 0, y, 0, DH, [sh(col, 0.06), col, sh(col, -0.1)]); c.fillRect(X0, y, XW, DH - y); texture(c, X0, y, XW, DH - y, col, seed, 40, 0.1); if (grass) grassTufts(c, y + 10, DH, grass, seed, 70); }
  function building(c, x, y, w, h, col, o = {}) { // y = ground
    S(c, R(x, y - h, w, h), lg(c, x, 0, x + w, 0, [sh(col, 0.06), col, sh(col, -0.12)]), 3); S(c, R(x - 8, y - h - 12, w + 16, 14), sh(col, -0.2), 3);
    const cols = o.cols || Math.max(2, Math.floor(w / 70)), rows = o.rows || Math.max(2, Math.floor((h - 120) / 80));
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const wx = x + 20 + k * (w - 40) / cols, wy = y - h + 30 + r * 80, ww = (w - 40) / cols - 18; const lit = night() || eve() ? hash(r * 7 + k + x) > 0.35 : false;
      S(c, R(wx, wy, ww, 48), lit ? '#ffd77a' : '#9fd3ef', 2.2); if (!lit) S(c, R(wx + 4, wy + 4, ww * 0.3, 40), 'rgba(255,255,255,0.35)', 0); }
    if (o.shop) { S(c, R(x + 10, y - 110, w - 20, 110), '#5d4037', 2.5); S(c, poly([[x, y - 112], [x + w, y - 112], [x + w - 10, y - 150], [x + 10, y - 150]]), o.shop, 3); for (let i = 0; i < 6; i++) S(c, poly([[x + i * w / 6, y - 112], [x + (i + 0.5) * w / 6, y - 112], [x + (i + 0.25) * w / 6, y - 96]]), i % 2 ? '#fff' : o.shop, 1.5);
      if (o.sign) { S(c, R(x + 20, y - h + h * 0.62 - 50, w - 40, 46), '#fff8e1', 2.5); txt(c, o.sign, x + w / 2, y - h + h * 0.62 - 27, 30, '#b71c1c'); } }
  }
  function txt(c, s, x, y, size, col = K.INK) { c.save(); c.fillStyle = col; c.font = `700 ${size}px "Noto Sans Devanagari", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); c.restore(); }
  function sign(c, x, y, w, h, bg, fg, s, size) { S(c, R(x, y, w, h), bg, 3); S(c, R(x + 6, y + 6, w - 12, h - 12), null, 1.5); txt(c, s, x + w / 2, y + h / 2 + 2, size, fg); }
  function tiles(c, y, a, b, n = 18) { c.fillStyle = a; c.fillRect(X0, y, XW, DH - y); const rows = 7; for (let r = 0; r < rows; r++) { const y0 = y + (DH - y) * (r / rows) ** 1.4, y1 = y + (DH - y) * ((r + 1) / rows) ** 1.4; for (let i = -n; i < n * 2; i++) { if ((i + r) % 2) continue; const x0 = DW / 2 + (i - n / 2) * 140 * (0.6 + r * 0.12), w = 140 * (0.6 + r * 0.12); c.fillStyle = b; c.fillRect(x0, y0, w, y1 - y0); } }
    c.fillStyle = lg(c, 0, y, 0, y + 50, ['rgba(30,15,5,0.3)', 'rgba(30,15,5,0)']); c.fillRect(X0, y, XW, 50); }
  function pillar(c, x, y0, y1, w, col) { S(c, R(x - w / 2, y0, w, y1 - y0), lg(c, x - w / 2, 0, x + w / 2, 0, [sh(col, -0.15), sh(col, 0.15), col, sh(col, -0.2)]), 3); S(c, R(x - w / 2 - 10, y0 - 16, w + 20, 18), sh(col, -0.05), 3); S(c, R(x - w / 2 - 10, y1 - 16, w + 20, 18), sh(col, -0.05), 3); }
  function rain(c, t, n = 160, a = 0.55) { c.strokeStyle = `rgba(210,225,255,${a})`; c.lineWidth = 2.2; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = (hash(i) * (XW) + X0 + t * 120) % (XW) + X0, y = ((hash(i * 3) * DH + t * 900 * (0.8 + hash(i * 5) * 0.4)) % (DH + 60)) - 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 34); c.stroke(); } }
  function snow(c, t, n = 140) { c.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < n; i++) { const x = ((hash(i) * XW + sin(t * 0.8 + i) * 30) % XW) + X0, y = ((hash(i * 3) * DH + t * 60 * (0.6 + hash(i * 7))) % (DH + 20)) - 10, r = 2 + hash(i * 11) * 4; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); } }
  function bulbs(c, t, x0, x1, y, sag, n, cols = ['#ffd23f', '#ff6b6b', '#6be0ff', '#9cff6b']) { c.strokeStyle = '#3a2416'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); c.stroke();
    for (let i = 1; i < n; i++) { const tt = i / n, x = x0 + (x1 - x0) * tt, yy = y + sag * 2 * 2 * tt * (1 - tt) + 8, on = (Math.floor(t * 3) + i) % 3 !== 0; if (on) light(c, x, yy, 34, rgba(cols[i % cols.length], 0.35)); S(c, E(x, yy, 7, 9), on ? cols[i % cols.length] : sh(cols[i % cols.length], -0.4), 1.5); } }
  function pine(c, x, y, s, col = '#2f6b3a', snowy) { S(c, R(x - 8 * s, y - 40 * s, 16 * s, 40 * s), '#6d4426', 2.5); for (let i = 0; i < 3; i++) { const yy = y - 30 * s - i * 50 * s, w = (90 - i * 22) * s; S(c, poly([[x - w, yy], [x, yy - 90 * s], [x + w, yy]]), col, 3); if (snowy) S(c, poly([[x - w * 0.5, yy - 45 * s], [x, yy - 90 * s], [x + w * 0.5, yy - 45 * s], [x + w * 0.2, yy - 38 * s], [x, yy - 46 * s], [x - w * 0.2, yy - 38 * s]]), '#ffffff', 2); } }
  function water(c, y, t, col = '#4aa3df', y1 = DH) { c.fillStyle = lg(c, 0, y, 0, y1, [sh(col, 0.15), col, sh(col, -0.2)]); c.fillRect(X0, y, XW, y1 - y); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 40; i++) { const yy = y + 10 + hash(i * 3) * (y1 - y - 20), x = ((hash(i) * XW + t * 30 * (0.5 + hash(i * 5))) % XW) + X0, w = 30 + hash(i * 7) * 60; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + w / 2, yy - 6, x + w, yy); c.stroke(); } }
  function fanCeil(c, x, y, t) { S(c, R(x - 4, 0, 8, y), '#6d4c41', 2); c.save(); c.translate(x, y); c.scale(1, 0.22); for (let i = 0; i < 3; i++) { c.save(); c.rotate(t * 7 + i * 2 * PI / 3); S(c, E(70, 0, 66, 16), '#a1887f', 2.5); c.restore(); } c.restore(); S(c, E(x, y, 22, 9), '#6d4c41', 2.5); }
  function sofa(c, x, y, w, col) { S(c, R(x, y - 150, w, 80, 24), sh(col, -0.08), 3); S(c, R(x - 10, y - 90, w + 20, 60, 14), col, 3); [x - 24, x + w - 16].forEach(ax => S(c, R(ax, y - 120, 40, 96, 18), sh(col, 0.05), 3)); [x + w * 0.25, x + w * 0.62].forEach(px => S(c, R(px, y - 138, w * 0.2, 56, 14), sh(col, 0.25), 2.5)); [x + 10, x + w - 26].forEach(lx => S(c, R(lx, y - 30, 16, 30), '#5d4037', 2)); }
  function frame(c, x, y, w, h, inner) { S(c, R(x, y, w, h), '#8a5a32', 3); S(c, R(x + 10, y + 10, w - 20, h - 20), inner || '#cfe8f5', 2); }
  function marigold(c, x0, x1, y, sag, n = 16) { for (let i = 0; i <= n; i++) { const tt = i / n, x = x0 + (x1 - x0) * tt, yy = y + sag * 4 * tt * (1 - tt); S(c, E(x, yy, 12, 12), i % 2 ? '#ff9800' : '#ffc107', 1.5); } }

  const SC = {};
  // 1 classroom (city school)
  SC.b_classroom = t => [
    { d: 0.15, draw: c => { wall(c, X0, 0, XW, 720, '#f4e7c9', 51, { dado: 140 }); c.fillStyle = '#9fc7a8'; c.fillRect(X0, 580, XW, 140); texture(c, X0, 580, XW, 140, '#9fc7a8', 4, 18, 0.1);
      S(c, R(420, 120, 900, 380), '#23463a', 4); S(c, R(408, 108, 924, 404), null, 12, '#8a5a32'); texture(c, 420, 120, 900, 380, '#23463a', 7, 16, 0.12);
      c.fillStyle = 'rgba(245,245,235,0.92)'; c.font = '700 70px "Noto Sans Devanagari", sans-serif'; c.textBaseline = 'middle'; c.fillText('A B C   अ आ इ', 480, 210); c.font = '700 58px "Noto Sans Devanagari", sans-serif'; c.fillText('५ × २ = १०', 500, 320); c.fillText('भूगोल', 980, 410); c.textBaseline = 'alphabetic';
      S(c, R(440, 500, 140, 12), '#eee', 1.5); txt(c, 'कक्षा 6 — आदर्श विद्यालय', 870, 70, 34, '#5d4037');
      barWindow(c, 1460, 160, 220, 240, '#3f6c8f', 'rgba(210,240,255,1)'); barWindow(c, 60, 160, 220, 240, '#3f6c8f', 'rgba(210,240,255,1)');
      S(c, R(1500, 430, 150, 110), '#fff8e1', 3); S(c, E(1575, 485, 34, 34), '#4caf50', 2); S(c, R(-300, 440, 200, 140), '#ffe0b2', 3); txt(c, 'स्वच्छ भारत', -200, 510, 28, '#c62828');
      fanCeil(c, 300, 70, t); fanCeil(c, 1480, 70, t + 1); pr(c, 'ghadi', 1700, 250, 90, t, { shadow: false }); } },
    { d: 0.3, draw: c => { floor(c, 720, '#c4a273', 17); pr(c, 'mez', 1250, 790, 150, t); pr(c, 'kitab', 1200, 668, 40, t, { shadow: false }); pr(c, 'globe', 1320, 670, 70, t, { shadow: false }); pr(c, 'kursi', 1440, 790, 150, t, { flip: true }); } },
    { d: 0.55, draw: c => { [[-260, 900], [260, 900], [780, 900], [1300, 900], [1820, 900]].forEach(([x, y]) => { S(c, R(x, y - 90, 380, 26), '#a0683a', 3); S(c, R(x + 16, y - 64, 14, 70), '#5d4037', 2.5); S(c, R(x + 350, y - 64, 14, 70), '#5d4037', 2.5); S(c, R(x - 10, y - 30, 400, 18), '#8a5a32', 3); pr(c, 'kitab', x + 120, y - 90, 34, t, { shadow: false }); pr(c, 'basta', x + 280, y - 90, 50, t, { shadow: false }); }); } },
    { d: 0.6, draw: c => vignette(c, 0.2) },
  ];
  // 2 bazaar
  SC.b_bazaar = t => [
    { d: 0, draw: c => skyT(c, t, 420, ['#7cc8f5', '#e8f6ff'], [1500, 130]) },
    { d: 0.15, draw: c => { [[-380, 260, 380, '#e8b98a'], [-100, 300, 430, '#f2d0a0'], [240, 240, 360, '#d7a8a8'], [1250, 280, 410, '#c9d7a8'], [1560, 300, 360, '#e8b98a'], [1880, 260, 420, '#f2d0a0']].forEach(([x, w, h, col]) => building(c, x, 640, w, h, col)); } },
    { d: 0.35, draw: c => { ground(c, 640, '#d6b88a', 21);
      const stall = (x, w, col, items, label) => { S(c, R(x, 470, w, 220), '#8a5a32', 3); S(c, poly([[x - 30, 470], [x + w + 30, 470], [x + w, 380], [x, 380]]), col, 3); for (let i = 0; i < 7; i++) S(c, poly([[x - 30 + i * (w + 60) / 7, 470], [x - 30 + (i + 0.5) * (w + 60) / 7, 470], [x - 30 + (i + 0.25) * (w + 60) / 7, 500]]), i % 2 ? '#fff' : col, 1.5);
        S(c, R(x - 10, 600, w + 20, 30), '#b27a48', 3); S(c, R(x, 630, w, 80), '#8a5a32', 3); items.forEach((k, i) => pr(c, k, x + (i + 0.5) * w / items.length, 600, 70, t, { shadow: false })); sign(c, x + w / 2 - 110, 330, 220, 50, '#fff8e1', '#b71c1c', label, 28); [x + 4, x + w - 18].forEach(px => S(c, R(px, 380, 14, 330), '#6d4426', 2)); };
      stall(-300, 420, '#d32f2f', ['kela', 'aam', 'seb', 'angoor'], 'फल'); stall(220, 440, '#2e7d32', ['gobhi', 'tamatar', 'baingan', 'kaddu'], 'सब्ज़ी'); stall(760, 420, '#1565c0', ['matka', 'lota', 'balti'], 'बर्तन'); stall(1280, 440, '#f57c00', ['bora', 'sikke', 'tokri'], 'किराना'); stall(1820, 380, '#8e24aa', ['jhola', 'chhata'], 'कपड़े');
      bulbs(c, t, -300, 2100, 360, 20, 40); } },
    { d: 0.6, draw: c => { c.fillStyle = rgba('#a5835a', 0.5); c.fillRect(X0, 860, XW, 8); pr(c, 'thela', 1450, 980, 230, t); pr(c, 'sabzi_tokri', 120, 975, 120, t); pr(c, 'bora', 340, 975, 110, t); } },
    { d: 0.7, draw: c => vignette(c, 0.18) },
  ];
  // 3 temple
  SC.b_temple = t => [
    { d: 0, draw: c => skyT(c, t, 600, ['#ffb770', '#fff1d8'], [1520, 170], { clouds: false }) },
    { d: 0.12, draw: c => { hills(c, 600, 50, '#d8b88a', 3); tree(c, 160, 680, 1.1, t); tree(c, 1640, 680, 1.0, t); } },
    { d: 0.3, draw: c => { ground(c, 660, '#e6d2ad', 31); const x = 560;
      for (let i = 0; i < 6; i++) S(c, R(x - 160 + i * 26, 620 + i * 26, 980 - i * 52, 26), i % 2 ? '#efe0c2' : '#e2cfa8', 2.5);
      S(c, R(x, 330, 660, 300), lg(c, x, 0, x + 660, 0, ['#f0dcb8', '#fff3de', '#e6cfa6']), 3);
      [x + 30, x + 180, x + 480, x + 630].forEach(px => pillar(c, px, 360, 628, 34, '#ead6b0'));
      S(c, c2 => { c2.moveTo(x + 250, 628); c2.lineTo(x + 250, 470); c2.quadraticCurveTo(x + 330, 390, x + 410, 470); c2.lineTo(x + 410, 628); c2.closePath(); }, '#3a2416', 3); light(c, x + 330, 560, 150, 'rgba(255,190,80,0.5)'); S(c, E(x + 330, 580, 26, 34), '#ff7a1a', 2); S(c, E(x + 330, 556, 12, 12), '#ffd54f', 0);
      S(c, c2 => { c2.moveTo(x + 120, 330); c2.bezierCurveTo(x + 160, 170, x + 270, 70, x + 330, 30); c2.bezierCurveTo(x + 390, 70, x + 500, 170, x + 540, 330); c2.closePath(); }, lg(c, x + 120, 0, x + 540, 0, ['#e9a14a', '#ffcf7a', '#de8d33']), 3);
      c.strokeStyle = rgba('#a35f1c', 0.7); c.lineWidth = 3; for (let i = 1; i < 7; i++) { const y = 330 - i * 44, w = 205 - i * 27; c.beginPath(); c.moveTo(x + 330 - w, y); c.lineTo(x + 330 + w, y); c.stroke(); }
      S(c, E(x + 330, 26, 16, 16), '#ffc107', 3); S(c, poly([[x + 332, -40], [x + 400 + sin(t * 3) * 8, -22], [x + 332, -4]]), '#ff6d00', 2.5); S(c, R(x + 328, -44, 4, 70), '#6d4426', 0);
      marigold(c, x + 20, x + 640, 350, 18, 22); pr(c, 'ghanta', x + 300, 470, 60, t, { shadow: false }); pr(c, 'ghanta', x + 360, 470, 60, t + 0.5, { shadow: false }); } },
    { d: 0.6, draw: c => { [180, 420, 1360, 1600].forEach((x, i) => pr(c, 'diya', x, 950, 46, t + i)); pr(c, 'tulsi', 120, 960, 150, t); pr(c, 'puja_thali', 1180, 960, 70, t); } },
  ];
  // 4 river ghat
  SC.b_ghat = t => [
    { d: 0, draw: c => skyT(c, t, 520, ['#8fd0f5', '#fff0d8'], [1350, 200]) },
    { d: 0.1, draw: c => { hills(c, 470, 30, '#b8c9a0', 5); [[200, 360, 120], [480, 380, 90], [1500, 360, 130]].forEach(([x, y, w]) => { S(c, R(x, y, w, 470 - y), '#e8d2a8', 2.5); S(c, c2 => { c2.moveTo(x - 6, y); c2.quadraticCurveTo(x + w / 2, y - w * 0.9, x + w + 6, y); c2.closePath(); }, '#e0a050', 2.5); }); } },
    { d: 0.25, draw: c => { water(c, 470, t, '#4f9fd0', 760); pr(c, 'naav', 1180, 640, 120, t); pr(c, 'naav', 420, 560, 80, t + 2); } },
    { d: 0.45, draw: c => { for (let i = 0; i < 8; i++) { const y = 740 + i * 34; S(c, R(X0, y, XW, 34), i % 2 ? '#d9c4a0' : '#cdb48c', 2); } texture(c, X0, 740, XW, 260, '#d0b890', 9, 30, 0.1);
      S(c, R(1300, 560, 200, 190), '#e8d2a8', 3); S(c, c2 => { c2.moveTo(1290, 560); c2.quadraticCurveTo(1400, 430, 1510, 560); c2.closePath(); }, '#e0a050', 3); S(c, R(1370, 640, 60, 110), '#3a2416', 2.5);
      pr(c, 'chhata', 300, 790, 150, t, { col: '#f9a825' }); pr(c, 'lota', 760, 820, 46, t); pr(c, 'diya', 900, 830, 40, t); } },
    { d: 0.7, draw: c => vignette(c, 0.18) },
  ];
  // 5 jungle
  SC.b_jungle = t => [
    { d: 0, draw: c => skyT(c, t, 500, ['#9fd8c0', '#e6f7d8'], [1400, 120], { clouds: false }) },
    { d: 0.1, draw: c => { for (let i = 0; i < 12; i++) tree(c, -300 + i * 200, 640, 0.75, t, ['#5f9a6a', '#6aa874'], '#6a5a4a'); } },
    { d: 0.3, draw: c => { ground(c, 640, '#5f8f3a', 41, '#3f6e22'); for (let i = 0; i < 8; i++) tree(c, -250 + i * 330 + hash(i) * 60, 720, 1.4, t, ['#2a6e2e', '#358a38', '#2f7d32'], '#5a3a22');
      c.strokeStyle = '#3a6e22'; c.lineWidth = 6; for (let i = 0; i < 9; i++) { const x = -200 + i * 270; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 30 + sin(t + i) * 10, 200, x + 10, 330 + hash(i) * 120); c.stroke(); for (let k = 0; k < 5; k++) { S(c, E(x + 18 + sin(k) * 8, 70 + k * 60, 14, 7, 0.6), '#4f9a3a', 1.5); } } } },
    { d: 0.6, draw: c => { [-80, 380, 1200, 1700].forEach((x, i) => pr(c, 'jhadi', x, 960, 160, t + i)); pr(c, 'patthar', 900, 975, 90, t); pr(c, 'phool', 640, 970, 110, t); } },
    { d: 1, draw: c => { for (let i = 0; i < 6; i++) { const x = i < 3 ? -260 + i * 70 : 1820 + (i - 3) * 70; c.save(); c.translate(x, 1010); c.rotate((i < 3 ? 0.4 : -0.4) + sin(t + i) * 0.04); S(c, c2 => { c2.moveTo(0, 0); c2.quadraticCurveTo(-60, -200, 0, -360); c2.quadraticCurveTo(60, -200, 0, 0); }, i % 2 ? '#1f5e24' : '#27712c', 3); c.restore(); } } },
  ];
  // 6/7 farm field (day) and at night
  function khet(night0) { return t => { const n = night0 || night(); const old = BG.TOD; if (night0) BG.TOD = 'night'; const L = [
    { d: 0, draw: c => { skyT(c, t, 520, ['#6ec0f5', '#e8f7ff'], [1450, 140]); } },
    { d: 0.12, draw: c => { hills(c, 540, 40, n ? '#1e3a3a' : '#9fc98a', 2); for (let i = 0; i < 10; i++) tree(c, -250 + i * 240, 560, 0.4 + hash(i) * 0.1, t, n ? ['#173027', '#1c3a2e'] : ['#5d9a4c', '#6fae5a'], n ? '#1a1410' : '#6d4426'); } },
    { d: 0.3, draw: c => { const gcol = n ? '#2a4a26' : '#7cb342'; c.fillStyle = lg(c, 0, 560, 0, DH, [sh(gcol, 0.1), gcol, sh(gcol, -0.15)]); c.fillRect(X0, 560, XW, DH - 560);
      c.strokeStyle = n ? 'rgba(10,30,10,0.6)' : 'rgba(60,110,30,0.75)'; c.lineWidth = 5; for (let i = -14; i < 30; i++) { c.beginPath(); c.moveTo(DW / 2 + i * 40, 560); c.lineTo(DW / 2 + i * 150, DH); c.stroke(); }
      c.fillStyle = n ? '#4a3a2a' : '#c9a06a'; c.beginPath(); c.moveTo(820, 560); c.lineTo(920, 560); c.lineTo(1200, DH); c.lineTo(560, DH); c.fill();
      K.hut(c, 1380, 600, 0.6, n ? '#6b5a4e' : '#d9a46a', n ? '#3e3046' : '#9b6a35', n); pr(c, 'bhusa', 200, 640, 120, t); pr(c, 'handpump', 1700, 660, 120, t); pr(c, 'ped', -160, 700, 340, t); } },
    { d: 0.6, draw: c => { pr(c, 'charpai', 1500, 960, 150, t); pr(c, n ? 'lalten' : 'matka', 1650, 925, n ? 70 : 80, t, { shadow: false }); if (n) { pr(c, 'alaav', 300, 960, 110, t); for (let i = 0; i < 18; i++) { const x = hash(i) * DW + sin(t * 0.6 + i) * 60, y = 600 + hash(i * 3) * 320 + cos(t * 0.8 + i) * 30, a = 0.4 + 0.6 * Math.max(0, sin(t * 3 + i * 2)); c.fillStyle = `rgba(220,255,120,${a})`; c.beginPath(); c.arc(x, y, 4, 0, 2 * PI); c.fill(); } } } },
    { d: 0.7, draw: c => vignette(c, n ? 0.4 : 0.15) },
  ]; BG.TOD = old; return L.map(l => ({ d: l.d, draw: c => { const o2 = BG.TOD; if (night0) BG.TOD = 'night'; l.draw(c); BG.TOD = o2; } })); }; }
  SC.b_khet = khet(false); SC.b_khet_raat = khet(true);
  // 8 city road
  SC.b_city = t => [
    { d: 0, draw: c => skyT(c, t, 460, ['#8ccdf2', '#e9f6ff'], [1520, 120]) },
    { d: 0.15, draw: c => { [[-380, 300, 520, '#b0bec5'], [-60, 260, 380, '#ffccbc'], [220, 340, 600, '#cfd8dc'], [1200, 300, 480, '#d7ccc8'], [1520, 280, 560, '#b0bec5'], [1820, 320, 420, '#ffe0b2']].forEach(([x, w, h, col]) => building(c, x, 640, w, h, col)); } },
    { d: 0.3, draw: c => { [[-300, 'केमिस्ट', '#43a047'], [300, 'मिठाई भंडार', '#e53935'], [900, 'मोबाइल शॉप', '#1e88e5'], [1500, 'जनरल स्टोर', '#fb8c00']].forEach(([x, s, col]) => building(c, x, 650, 520, 300, '#f5ead6', { rows: 1, shop: col, sign: s }));
      S(c, R(X0, 650, XW, 40), '#bdbdbd', 2.5); } },
    { d: 0.45, draw: c => { c.fillStyle = '#4a4f55'; c.fillRect(X0, 690, XW, 310); for (let i = 0; i < 16; i++) S(c, R(X0 + i * 180, 830, 100, 12), '#f5f5f5', 0); for (let i = 0; i < 8; i++) S(c, R(700 + i * 50, 700, 30, 110), 'rgba(255,255,255,0.9)', 0);
      S(c, R(X0, 686, XW, 10), '#eceff1', 1.5); pr(c, 'streetlight', 60, 700, 380, t); pr(c, 'streetlight', 1700, 700, 380, t);
      S(c, R(1120, 420, 16, 280), '#37474f', 2.5); S(c, R(1096, 380, 64, 150, 10), '#263238', 3); ['#e53935', '#fdd835', '#43a047'].forEach((col, i) => S(c, E(1128, 410 + i * 46, 16, 16), (Math.floor(t / 3) % 3) === i ? col : sh(col, -0.6), 2)); } },
    { d: 0.6, draw: c => { pr(c, 'auto', 360, 900, 220, t); pr(c, 'cycle', 1400, 905, 150, t); } },
  ];
  // 9 railway station
  SC.b_station = t => [
    { d: 0, draw: c => skyT(c, t, 420, ['#90cff2', '#eef8ff'], [300, 120]) },
    { d: 0.15, draw: c => { hills(c, 470, 30, '#a9c79a', 9); for (let i = 0; i < 6; i++) tree(c, -200 + i * 420, 480, 0.4, t); } },
    { d: 0.3, draw: c => { // tracks + train coach
      c.fillStyle = '#8d8270'; c.fillRect(X0, 470, XW, 140); for (let i = 0; i < 60; i++) S(c, R(X0 + i * 46, 540, 26, 60), '#6d4c41', 0); [548, 590].forEach(y => S(c, R(X0, y, XW, 7), '#b0bec5', 1.5));
      const cx = ((t * 40) % 3000) - 1200 > 2000 ? -2000 : -300; for (let k = 0; k < 3; k++) { const x = cx + k * 760; S(c, R(x, 330, 740, 230, 18), '#1e5aa8', 3); S(c, R(x, 330, 740, 34, 14), '#173f78', 2); for (let w = 0; w < 7; w++) S(c, R(x + 30 + w * 100, 390, 70, 60, 6), '#bfe3f7', 2); S(c, R(x, 500, 740, 16), '#f2b632', 1.5); [x + 120, x + 620].forEach(wx => { S(c, E(wx, 565, 30, 30), '#333', 2.5); S(c, E(wx, 565, 10, 10), '#888', 1.5); }); } } },
    { d: 0.45, draw: c => { S(c, R(X0, 610, XW, 50), '#d7ccc8', 3); S(c, R(X0, 610, XW, 10), '#ffeb3b', 0); ground(c, 660, '#cfc6b8', 51);
      for (let i = 0; i < 6; i++) { const x = -260 + i * 420; S(c, R(x, 120, 22, 540), '#546e7a', 2.5); } S(c, poly([[X0, 130], [X0 + XW, 130], [X0 + XW, 90], [X0, 90]]), '#b71c1c', 3); for (let i = 0; i < 40; i++) S(c, poly([[X0 + i * 70, 130], [X0 + i * 70 + 35, 158], [X0 + i * 70 + 70, 130]]), '#c62828', 1.5);
      sign(c, 640, 190, 500, 90, '#ffd600', '#1a1a1a', 'रामपुर जंक्शन', 50); pr(c, 'ghadi', 1460, 270, 90, t, { shadow: false }); pr(c, 'bench', 360, 860, 150, t); pr(c, 'bench', 1360, 860, 150, t); pr(c, 'sandook', 1700, 900, 90, t); pr(c, 'botal', 1000, 860, 50, t); } },
  ];
  // 10 hospital
  SC.b_hospital = t => [
    { d: 0.15, draw: c => { wall(c, X0, 0, XW, 730, '#e3f1ef', 61, { dado: 150 }); c.fillStyle = '#b9dcd6'; c.fillRect(X0, 580, XW, 150);
      barWindow(c, 1300, 150, 260, 230, '#78909c', 'rgba(220,245,255,1)'); sign(c, 560, 90, 420, 80, '#ffffff', '#c62828', 'अस्पताल', 46); S(c, R(80, 200, 160, 120), '#fff', 3); S(c, R(140, 220, 40, 80), '#e53935', 0); S(c, R(120, 240, 80, 40), '#e53935', 0);
      pr(c, 'ghadi', 1050, 220, 90, t, { shadow: false }); S(c, R(-300, 120, 240, 520), '#cfd8dc', 3); txt(c, 'डॉक्टर', -180, 180, 30, '#37474f'); } },
    { d: 0.35, draw: c => { tiles(c, 730, '#e8eef0', '#d3dde0');
      // bed with drip
      const bx = 380; S(c, R(bx, 700, 34, 160), '#90a4ae', 2.5); S(c, R(bx + 560, 760, 34, 100), '#90a4ae', 2.5); S(c, R(bx, 740, 594, 50, 8), '#b0bec5', 3); S(c, R(bx + 20, 700, 560, 46, 16), '#ffffff', 3); S(c, R(bx + 200, 704, 380, 40, 12), '#81c7d4', 2.5); S(c, R(bx + 30, 690, 140, 40, 18), '#f5f5f5', 2.5);
      [bx + 40, bx + 540].forEach(wx => S(c, E(wx, 870, 16, 16), '#455a64', 2)); S(c, R(bx - 60, 380, 8, 500), '#90a4ae', 2); S(c, R(bx - 100, 380, 90, 8), '#90a4ae', 1.5); S(c, R(bx - 90, 390, 50, 80, 10), 'rgba(200,235,255,0.85)', 2.5); c.strokeStyle = '#90a4ae'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 65, 470); c.quadraticCurveTo(bx - 40, 640, bx + 90, 712); c.stroke();
      S(c, R(1240, 560, 300, 320, 10), '#eceff1', 3); for (let i = 0; i < 3; i++) S(c, R(1260, 580 + i * 100, 260, 86, 6), '#fafafa', 2); pr(c, 'botal', 1300, 560, 60, t, { shadow: false }); pr(c, 'gilas', 1400, 560, 40, t, { shadow: false }); curtain(c, 1650, 40, 300, 760, '#7ec8c0'); } },
    { d: 0.6, draw: c => vignette(c, 0.15) },
  ];
  // 11 police station
  SC.b_police = t => [
    { d: 0.15, draw: c => { wall(c, X0, 0, XW, 730, '#e8dcc0', 71, { dado: 160 }); c.fillStyle = '#7a8c6a'; c.fillRect(X0, 570, XW, 160);
      sign(c, 520, 70, 560, 90, '#0d47a1', '#ffffff', 'पुलिस थाना', 50); frame(c, 1300, 140, 220, 160, '#e8f5e9'); S(c, E(1410, 220, 50, 50), null, 3); txt(c, 'नक्शा', 1410, 220, 28, '#2e7d32');
      S(c, R(-320, 160, 480, 570), '#5a5a5a', 3); for (let i = 0; i < 9; i++) S(c, R(-300 + i * 52, 170, 14, 560), '#9e9e9e', 2); S(c, R(-320, 300, 480, 14), '#9e9e9e', 2); txt(c, 'हवालात', -80, 140, 30, '#3e2723');
      pr(c, 'ghadi', 1700, 230, 90, t, { shadow: false }); S(c, R(1640, 330, 10, 250), '#8d6e63', 2); S(c, poly([[1650, 330], [1760, 345], [1650, 360]]), '#ff9933', 2); S(c, poly([[1650, 360], [1760, 375], [1650, 390]]), '#ffffff', 2); S(c, poly([[1650, 390], [1760, 405], [1650, 420]]), '#138808', 2); } },
    { d: 0.35, draw: c => { floor(c, 730, '#b7a88a', 73); S(c, R(560, 640, 640, 40), '#6d4426', 3); S(c, R(580, 680, 600, 180), '#7a4a26', 3); for (let i = 0; i < 3; i++) S(c, R(620 + i * 190, 700, 160, 140, 4), '#8a5a32', 2);
      pr(c, 'kitab', 680, 640, 50, t, { shadow: false }); pr(c, 'akhbar', 880, 640, 50, t, { shadow: false }); pr(c, 'mobile', 1100, 640, 40, t, { shadow: false }); pr(c, 'lathi', 1260, 880, 220, t); pr(c, 'kursi', 1000, 900, 170, t, { flip: true }); pr(c, 'almari', 1500, 880, 280, t); } },
    { d: 0.6, draw: c => vignette(c, 0.22) },
  ];
  // 12 palace / raja darbar
  SC.b_mahal = t => [
    { d: 0.12, draw: c => { wall(c, X0, 0, XW, 760, '#f2dcb0', 81, { dado: 120 });
      for (let i = 0; i < 9; i++) { const x = -300 + i * 300; S(c, c2 => { c2.moveTo(x, 600); c2.lineTo(x, 260); c2.bezierCurveTo(x, 150, x + 220, 150, x + 220, 260); c2.lineTo(x + 220, 600); c2.closePath(); }, '#e3bd80', 3); S(c, c2 => { c2.moveTo(x + 30, 600); c2.lineTo(x + 30, 280); c2.bezierCurveTo(x + 30, 200, x + 190, 200, x + 190, 280); c2.lineTo(x + 190, 600); c2.closePath(); }, '#7a2e3a', 2.5); }
      for (let i = 0; i < 10; i++) pillar(c, -340 + i * 300, 200, 760, 46, '#f6e4bf'); marigold(c, -400, 2178, 120, 30, 60); curtain(c, 120, 60, 260, 500, '#b71c1c'); curtain(c, 1400, 60, 260, 500, '#b71c1c'); } },
    { d: 0.3, draw: c => { tiles(c, 760, '#e8d8b8', '#d4bf94'); S(c, poly([[760, 1000], [1020, 1000], [960, 760], [820, 760]]), '#c62828', 3); S(c, poly([[790, 1000], [990, 1000], [940, 760], [840, 760]]), null, 2);
      // throne
      const x = 890; for (let i = 0; i < 3; i++) S(c, R(x - 260 + i * 30, 700 - i * 24, 520 - i * 60, 24), '#d4a017', 2.5);
      S(c, c2 => { c2.moveTo(x - 150, 640); c2.lineTo(x - 150, 380); c2.quadraticCurveTo(x, 260, x + 150, 380); c2.lineTo(x + 150, 640); c2.closePath(); }, lg(c, x - 150, 0, x + 150, 0, ['#c9971a', '#ffd54f', '#c9971a']), 3); S(c, c2 => { c2.moveTo(x - 110, 640); c2.lineTo(x - 110, 410); c2.quadraticCurveTo(x, 320, x + 110, 410); c2.lineTo(x + 110, 640); c2.closePath(); }, '#b71c1c', 2.5);
      S(c, R(x - 190, 560, 380, 60, 14), '#c9971a', 3); S(c, R(x - 150, 540, 300, 40, 12), '#d32f2f', 2.5); [x - 200, x + 170].forEach(ax => S(c, R(ax, 500, 30, 130, 12), '#ffd54f', 3)); S(c, E(x, 330, 26, 26), '#e53935', 2.5);
      pr(c, 'mukut', x, 520, 50, t, { shadow: false }); } },
    { d: 0.6, draw: c => { [[160, 1], [1620, -1]].forEach(([x]) => { S(c, R(x - 10, 560, 20, 400), '#8d6e63', 2.5); S(c, E(x, 560, 90, 22), '#f9a825', 3); }); } },
    { d: 0.7, draw: c => vignette(c, 0.25) },
  ];
  // 13 mountains
  SC.b_pahad = t => [
    { d: 0, draw: c => skyT(c, t, 560, ['#7fc4f2', '#e8f6ff'], [1500, 130]) },
    { d: 0.08, draw: c => { [[200, 520, 180], [700, 560, 240], [1250, 540, 200], [1750, 520, 260]].forEach(([x, w, h]) => { S(c, poly([[x - w, 620], [x, 620 - h - 200], [x + w, 620]]), night() ? '#3a4a6a' : '#8a9ab8', 3); S(c, poly([[x - w * 0.28, 620 - h * 0.55 - 110], [x, 620 - h - 200], [x + w * 0.28, 620 - h * 0.55 - 110], [x + w * 0.12, 620 - h * 0.6 - 90], [x, 620 - h * 0.55 - 120], [x - w * 0.12, 620 - h * 0.6 - 90]]), '#ffffff', 2.5); }); } },
    { d: 0.2, draw: c => { hills(c, 640, 70, night() ? '#1f3a2e' : '#5f9a5a', 4, 3); for (let i = 0; i < 9; i++) pine(c, -260 + i * 280 + hash(i) * 80, 680 + hash(i * 3) * 40, 0.8); } },
    { d: 0.4, draw: c => { ground(c, 720, '#6fa34a', 91, '#3f6e22'); water(c, 760, t, '#58aee0', 840); c.fillStyle = '#c9a06a'; c.beginPath(); c.moveTo(1100, 720); c.quadraticCurveTo(1300, 860, 1500, DH); c.lineTo(1700, DH); c.quadraticCurveTo(1440, 850, 1160, 720); c.fill(); pr(c, 'patthar', 300, 960, 120, t); pr(c, 'patthar', 1700, 950, 80, t); } },
    { d: 0.8, draw: c => { pine(c, -120, 1000, 1.6); pine(c, 1900, 1000, 1.4); } },
  ];
  // 14 beach
  SC.b_beach = t => [
    { d: 0, draw: c => skyT(c, t, 520, ['#5fbdf0', '#e6f7ff'], [1300, 140]) },
    { d: 0.15, draw: c => { water(c, 520, t, '#2b8fd0', 760); pr(c, 'naav', 600, 600, 70, t); } },
    { d: 0.35, draw: c => { c.fillStyle = lg(c, 0, 740, 0, DH, ['#f4dca0', '#e8c784']); c.beginPath(); c.moveTo(X0, 760); for (let x = X0; x <= X0 + XW; x += 30) c.lineTo(x, 750 + sin(x / 90 + t * 1.5) * 8); c.lineTo(X0 + XW, DH); c.lineTo(X0, DH); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 6; c.beginPath(); for (let x = X0; x <= X0 + XW; x += 30) c.lineTo(x, 752 + sin(x / 90 + t * 1.5) * 8); c.stroke(); texture(c, X0, 770, XW, 230, '#ecd08e', 101, 30, 0.1);
      pr(c, 'nariyal_ped', -60, 900, 560, t); pr(c, 'nariyal_ped', 1720, 880, 500, t + 1); pr(c, 'chhata', 1300, 920, 200, t, { col: '#e53935' }); pr(c, 'gend', 560, 950, 50, t); [[900, 940], [1050, 960]].forEach(([x, y]) => { S(c, E(x, y, 16, 10), '#ff8a80', 2); }); } },
  ];
  // 15 living room
  SC.b_living = t => [
    { d: 0.15, draw: c => { wall(c, X0, 0, XW, 740, '#f3dfc0', 111, { dado: 90 }); barWindow(c, 160, 150, 300, 260, '#8a5a32', night() ? 'rgba(40,60,120,1)' : 'rgba(210,240,255,1)'); curtain(c, 120, 100, 120, 380, '#c0392b'); curtain(c, 400, 100, 120, 380, '#c0392b');
      frame(c, 760, 140, 180, 130, '#ffe0b2'); frame(c, 980, 120, 140, 170, '#c8e6c9'); pr(c, 'ghadi', 1350, 200, 100, t, { shadow: false }); fanCeil(c, 900, 60, t); } },
    { d: 0.35, draw: c => { floor(c, 740, '#c99a6a', 113); S(c, E(900, 900, 520, 70), '#b23a48', 3); S(c, E(900, 900, 440, 54), null, 2); sofa(c, 600, 870, 520, '#3f72af');
      S(c, R(1300, 640, 420, 140), '#6d4426', 3); pr(c, 'tv', 1510, 640, 170, t, { shadow: false }); pr(c, 'gamla', 1800, 880, 160, t); S(c, R(720, 880, 360, 24), '#8a5a32', 3); pr(c, 'chai_cup', 820, 880, 36, t, { shadow: false }); pr(c, 'akhbar', 980, 880, 40, t, { shadow: false }); pr(c, 'kursi', 300, 940, 180, t); } },
    { d: 0.6, draw: c => vignette(c, 0.18) },
  ];
  // 16 bedroom
  SC.b_bedroom = t => [
    { d: 0.15, draw: c => { wall(c, X0, 0, XW, 740, '#dfe7f5', 121, { dado: 80 }); barWindow(c, 1300, 150, 280, 260, '#5d6b8a', night() || true ? 'rgba(30,45,100,1)' : null); stars(c, 0, t); for (let i = 0; i < 12; i++) S(c, E(1310 + hash(i) * 260, 160 + hash(i * 3) * 240, 2.5, 2.5), '#fffbe0', 0); S(c, E(1520, 210, 26, 26), '#f6f1cc', 0);
      curtain(c, 1260, 100, 120, 380, '#7e57c2'); curtain(c, 1520, 100, 120, 380, '#7e57c2'); frame(c, 380, 160, 220, 150, '#ffe0b2'); } },
    { d: 0.35, draw: c => { floor(c, 740, '#a87d5a', 123); pr(c, 'palang', 560, 920, 300, t); S(c, R(140, 760, 160, 140), '#8a5a32', 3); pr(c, 'lalten', 220, 760, 80, t, { shadow: false }); pr(c, 'almari', 1700, 900, 320, t); pr(c, 'aaina', 1240, 900, 220, t); pr(c, 'chatai', 1000, 990, 90, t); } },
    { d: 0.6, draw: c => { c.fillStyle = 'rgba(20,25,70,0.2)'; c.fillRect(X0, 0, XW, DH); light(c, 220, 700, 260, 'rgba(255,200,100,0.25)'); vignette(c, 0.25); } },
  ];
  // 17 courtyard of a pucca house
  SC.b_aangan = t => [
    { d: 0, draw: c => skyT(c, t, 260, ['#86c9f2', '#d6efff'], [1500, 90]) },
    { d: 0.2, draw: c => { wall(c, X0, 140, XW, 560, '#f6e3c4', 131, { dado: 80 }); S(c, R(X0, 120, XW, 36), '#2e7d6a', 3); for (let i = 0; i < 7; i++) pillar(c, -300 + i * 380, 250, 700, 40, '#fff3dc');
      plankDoor(c, 760, 400, 220, 300, '#2e6b8a'); barWindow(c, 320, 360, 160, 140, '#2e6b8a'); barWindow(c, 1280, 360, 160, 140, '#2e6b8a'); marigold(c, 760, 980, 400, 14, 10);
      c.strokeStyle = '#5a4a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-300, 260); c.quadraticCurveTo(300, 300, 700, 262); c.stroke(); [[-200, '#e64a8b'], [40, '#3f8fd8'], [300, '#f2b632']].forEach(([x, col]) => S(c, poly([[x, 278], [x + 150, 280], [x + 140, 420], [x + 6, 416]]), col, 3)); } },
    { d: 0.4, draw: c => { tiles(c, 700, '#e9d7b8', '#d8c39c'); pr(c, 'rangoli', 870, 880, 70, t); pr(c, 'tulsi', 1300, 860, 200, t); pr(c, 'charpai', 220, 930, 170, t); pr(c, 'matka', 1640, 860, 90, t); pr(c, 'balti', 1540, 880, 70, t); } },
    { d: 0.6, draw: c => vignette(c, 0.18) },
  ];
  // 18 shop interior (kirana)
  SC.b_dukaan = t => [
    { d: 0.15, draw: c => { wall(c, X0, 0, XW, 760, '#f0d9a8', 141, { dado: 60 }); sign(c, 560, 30, 660, 90, '#c62828', '#fff8e1', 'शर्मा किराना स्टोर', 48);
      for (let s = 0; s < 3; s++) { const x = -320 + s * 900; for (let r = 0; r < 4; r++) { const y = 180 + r * 130; S(c, R(x, y + 100, 700, 18), '#8a5a32', 3); for (let i = 0; i < 9; i++) { const jx = x + 30 + i * 74, col = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#fb8c00'][(i + r + s) % 5]; S(c, R(jx, y + 30, 56, 70, 8), 'rgba(220,240,255,0.7)', 2.5); S(c, R(jx + 4, y + 54, 48, 44, 6), col, 0); S(c, R(jx + 6, y + 20, 44, 14, 3), '#5d4037', 2); } } } } },
    { d: 0.35, draw: c => { floor(c, 760, '#b58e62', 143); S(c, R(300, 640, 1180, 40), '#6d4426', 3); S(c, R(320, 680, 1140, 230), '#8a5a32', 3); for (let i = 0; i < 5; i++) S(c, R(340 + i * 226, 700, 200, 190, 6), '#9c6a3c', 2);
      // scale
      S(c, R(1050, 560, 12, 80), '#555', 2); S(c, R(960, 560, 190, 10), '#555', 2); [980, 1130].forEach(x => { c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 565); c.lineTo(x - 30, 610); c.moveTo(x, 565); c.lineTo(x + 30, 610); c.stroke(); S(c, E(x, 612, 40, 10), '#c9971a', 2.5); });
      pr(c, 'sikke', 760, 640, 40, t, { shadow: false }); pr(c, 'paise', 560, 640, 40, t, { shadow: false }); pr(c, 'bora', 120, 960, 150, t); pr(c, 'bora', 1680, 960, 160, t); pr(c, 'tokri', 1540, 980, 90, t); pr(c, 'gullak', 400, 640, 50, t, { shadow: false }); } },
    { d: 0.6, draw: c => vignette(c, 0.2) },
  ];
  // 19 office
  SC.b_office = t => [
    { d: 0.15, draw: c => { wall(c, X0, 0, XW, 740, '#e6ecef', 151, { dado: 60 }); S(c, R(1100, 120, 600, 340), '#ffffff', 3); S(c, R(1110, 130, 580, 320), lg(c, 0, 130, 0, 450, night() ? ['#0d1b3a', '#2a3f6a'] : ['#9fd3ef', '#e3f4ff']), 1.5);
      [[1130, 220, 80, 230], [1220, 180, 90, 270], [1330, 250, 70, 200], [1410, 200, 100, 250], [1520, 240, 70, 210], [1600, 190, 80, 260]].forEach(([x, y, w, h]) => { S(c, R(x, y, w, h), night() ? '#3a4a6a' : '#90a4ae', 1.5); for (let k = 0; k < 6; k++) S(c, R(x + 10, y + 12 + k * 34, w - 20, 16), night() ? '#ffd77a' : '#cfe8f5', 0); });
      S(c, R(1095, 115, 610, 350), null, 6); S(c, R(220, 140, 520, 300), '#ffffff', 3); txt(c, 'लक्ष्य: 100%', 480, 200, 40, '#1565c0'); c.strokeStyle = '#e53935'; c.lineWidth = 4; c.beginPath(); c.moveTo(260, 400); c.lineTo(380, 340); c.lineTo(480, 370); c.lineTo(640, 260); c.stroke(); pr(c, 'ghadi', 880, 200, 90, t, { shadow: false }); } },
    { d: 0.35, draw: c => { tiles(c, 740, '#d9dfe3', '#c9d1d6'); [[200, 0], [1100, 1]].forEach(([x, k]) => { S(c, R(x, 720, 560, 30), '#8d6e63', 3); S(c, R(x + 20, 750, 20, 150), '#5d4037', 2); S(c, R(x + 520, 750, 20, 150), '#5d4037', 2); pr(c, 'laptop', x + 200, 720, 110, t, { shadow: false }); pr(c, 'kitab', x + 420, 720, 50, t, { shadow: false }); pr(c, 'kursi', x + 280, 960, 170, t, { flip: !!k }); });
      pr(c, 'almari', 1750, 900, 300, t); pr(c, 'gamla', 60, 900, 170, t); } },
    { d: 0.6, draw: c => vignette(c, 0.15) },
  ];
  // 20 park
  SC.b_park = t => [
    { d: 0, draw: c => skyT(c, t, 520, ['#78c6f5', '#e8f7ff'], [1500, 130]) },
    { d: 0.12, draw: c => { hills(c, 560, 40, '#a5d68f', 6); for (let i = 0; i < 9; i++) tree(c, -250 + i * 280, 600, 0.55, t); } },
    { d: 0.3, draw: c => { ground(c, 600, '#79bf4a', 161, '#4f8a2b'); c.fillStyle = '#e0c9a0'; c.beginPath(); c.moveTo(780, 600); c.quadraticCurveTo(600, 800, 300, DH); c.lineTo(1500, DH); c.quadraticCurveTo(1100, 800, 980, 600); c.fill();
      // swing + slide
      const sx = 1350; [sx, sx + 260].forEach(x => S(c, poly([[x - 30, 760], [x, 470], [x + 30, 760], [x + 18, 760], [x, 520], [x - 18, 760]]), '#c62828', 2.5)); S(c, R(sx - 10, 460, 280, 20), '#c62828', 3);
      const sw = sin(t * 2) * 0.25; [sx + 70, sx + 190].forEach(x => { c.save(); c.translate(x, 480); c.rotate(sw); c.strokeStyle = '#555'; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-20, 220); c.moveTo(20, 0); c.lineTo(20, 220); c.stroke(); S(c, R(-30, 216, 60, 14), '#fdd835', 2); c.restore(); });
      S(c, poly([[100, 760], [160, 500], [190, 500], [130, 760]]), '#1e88e5', 3); S(c, poly([[190, 500], [440, 740], [400, 760], [170, 540]]), '#fdd835', 3); for (let i = 0; i < 6; i++) S(c, R(150 - i * 8, 540 + i * 36, 40, 8), '#1565c0', 1.5);
      pr(c, 'bench', 900, 760, 120, t); pr(c, 'phool', 640, 760, 90, t); pr(c, 'phool', 1100, 760, 90, t + 1); } },
    { d: 0.7, draw: c => { pr(c, 'jhadi', -60, 990, 180, t); pr(c, 'jhadi', 1860, 990, 180, t); pr(c, 'streetlight', 1700, 990, 420, t); } },
  ];
  // 21 desert
  SC.b_registan = t => [
    { d: 0, draw: c => skyT(c, t, 560, ['#f6c26b', '#fff2cf'], [1400, 170], { clouds: false }) },
    { d: 0.12, draw: c => { hills(c, 600, 60, '#e8b56a', 1, 3); } },
    { d: 0.3, draw: c => { hills(c, 720, 90, '#f0c27a', 4, 3); c.strokeStyle = rgba('#c98a3a', 0.6); c.lineWidth = 3; for (let i = 0; i < 10; i++) { const y = 760 + i * 24; c.beginPath(); c.moveTo(X0, y); for (let x = X0; x <= X0 + XW; x += 40) c.lineTo(x, y + sin(x / 120 + i) * 8); c.stroke(); }
      const cactus = (x, y, s) => { S(c, R(x - 18 * s, y - 200 * s, 36 * s, 200 * s, 18 * s), '#4f9a3a', 3); S(c, c2 => { c2.moveTo(x - 18 * s, y - 110 * s); c2.lineTo(x - 60 * s, y - 110 * s); c2.lineTo(x - 60 * s, y - 160 * s); }, null, 0); [[-1, 110, 160], [1, 80, 140]].forEach(([d, y0, y1]) => { S(c, R(x + d * 18 * s - (d < 0 ? 44 * s : 0), y - y0 * s, 44 * s, 22 * s, 10 * s), '#4f9a3a', 3); S(c, R(x + d * 62 * s - 11 * s, y - y1 * s, 22 * s, (y1 - y0 + 20) * s, 11 * s), '#4f9a3a', 3); }); };
      cactus(200, 860, 1.2); cactus(1500, 820, 0.9); pr(c, 'patthar', 900, 900, 70, t); } },
    { d: 0.6, draw: c => { c.fillStyle = rgba('#fff2cf', 0.12 + 0.05 * sin(t)); c.fillRect(X0, 600, XW, 200); vignette(c, 0.15); } },
  ];
  // 22 snow / winter
  SC.b_barf = t => [
    { d: 0, draw: c => skyT(c, t, 560, ['#b8d4ea', '#f2f8ff'], null, { clouds: false }) },
    { d: 0.12, draw: c => { [[300, 500, 260], [1000, 560, 300], [1650, 520, 240]].forEach(([x, w, h]) => S(c, poly([[x - w, 640], [x, 640 - h - 160], [x + w, 640]]), '#e8f1fa', 3)); for (let i = 0; i < 10; i++) pine(c, -260 + i * 250, 660, 0.6, '#3f6e5a', true); } },
    { d: 0.3, draw: c => { ground(c, 660, '#f4f8fc', 171); // cottage
      const x = 1200, y = 740; S(c, R(x, y - 200, 320, 200), '#a0522d', 3); for (let i = 0; i < 6; i++) S(c, R(x, y - 200 + i * 34, 320, 6), '#7a3e1c', 0); S(c, poly([[x - 40, y - 190], [x + 160, y - 330], [x + 360, y - 190]]), '#6d4c41', 3); S(c, poly([[x - 44, y - 192], [x + 160, y - 336], [x + 364, y - 192], [x + 330, y - 180], [x + 160, y - 300], [x - 10, y - 180]]), '#ffffff', 3);
      S(c, R(x + 230, y - 330, 40, 90), '#8d6e63', 3); for (let i = 0; i < 4; i++) { const p = (t * 0.4 + i / 4) % 1; c.fillStyle = `rgba(230,230,240,${0.6 - p * 0.6})`; c.beginPath(); c.arc(x + 250 + sin(t + i) * 10 + p * 40, y - 340 - p * 160, 16 + p * 30, 0, 2 * PI); c.fill(); }
      S(c, R(x + 40, y - 120, 80, 70), '#ffd77a', 3); S(c, R(x + 180, y - 130, 70, 130), '#5d4037', 3); pine(c, 300, 820, 1.2, '#2f6b4a', true); pine(c, 700, 780, 0.9, '#2f6b4a', true); } },
    { d: 0.8, draw: c => { snow(c, t, 150); } },
  ];
  // 23 rainy village
  SC.b_baarish = t => [
    { d: 0, draw: c => { c.fillStyle = lg(c, 0, 0, 0, 600, ['#4a5568', '#8a97a8']); c.fillRect(X0, 0, XW, DH); [[100, 80, 1.6], [700, 50, 1.9], [1300, 90, 1.7], [1900, 60, 1.5]].forEach(([x, y, s], i) => { c.save(); c.translate(((x + t * 10) % (XW)) + X0 + 200, y); c.scale(s, s); S(c, E(0, 0, 90, 40), '#5f6b7c', 0); S(c, E(70, -20, 70, 40), '#6b778a', 0); S(c, E(-60, 10, 60, 30), '#596577', 0); c.restore(); });
      if ((t % 6) > 5.85) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(X0, 0, XW, DH); c.strokeStyle = '#fffde0'; c.lineWidth = 5; c.beginPath(); c.moveTo(1300, 0); c.lineTo(1260, 120); c.lineTo(1300, 130); c.lineTo(1240, 300); c.stroke(); } } },
    { d: 0.15, draw: c => { hills(c, 560, 50, '#4f6e4a', 3); for (let i = 0; i < 9; i++) tree(c, -250 + i * 260, 590, 0.5, t, ['#2f5a33', '#376a3a'], '#4a3a2a'); } },
    { d: 0.3, draw: c => { ground(c, 620, '#6e8a4a', 181, '#3f5e2a'); K.hut(c, 80, 700, 1.0, '#b88c5a', '#6b4a2a'); K.hut(c, 1260, 700, 1.05, '#b08a5e', '#5e4224');
      c.fillStyle = '#7a6a4a'; c.beginPath(); c.moveTo(X0, 800); c.quadraticCurveTo(DW / 2, 760, X0 + XW, 810); c.lineTo(X0 + XW, 880); c.quadraticCurveTo(DW / 2, 830, X0, 880); c.fill();
      [[500, 860, 120], [1000, 900, 160], [1500, 850, 90]].forEach(([x, y, w], i) => { S(c, E(x, y, w, 18), 'rgba(140,170,200,0.75)', 2); const p = (t * 1.5 + i * 0.3) % 1; c.strokeStyle = `rgba(255,255,255,${0.8 - p})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x + (i - 1) * 30, y, 10 + p * 40, 3 + p * 8, 0, 0, 2 * PI); c.stroke(); });
      pr(c, 'chhata', 820, 760, 130, t, { col: '#1a237e' }); } },
    { d: 0.9, draw: c => { rain(c, t, 200); c.fillStyle = 'rgba(30,40,60,0.18)'; c.fillRect(X0, 0, XW, DH); } },
  ];
  // 24 wedding pandal
  SC.b_shaadi = t => [
    { d: 0.1, draw: c => { c.fillStyle = lg(c, 0, 0, 0, 760, ['#7a1f3a', '#b83256']); c.fillRect(X0, 0, XW, 760); for (let i = 0; i < 18; i++) { const x = X0 + i * 150; S(c, c2 => { c2.moveTo(x, 0); c2.quadraticCurveTo(x + 75, 120, x + 150, 0); }, i % 2 ? '#ffd54f' : '#ff8a65', 2); }
      for (let i = 0; i < 9; i++) S(c, R(X0 + 40 + i * 300, 0, 40, 760), i % 2 ? 'rgba(255,213,79,0.45)' : 'rgba(255,255,255,0.25)', 0); bulbs(c, t, -400, 900, 160, 40, 18); bulbs(c, t + 1, 900, 2178, 160, 40, 18); marigold(c, -400, 2178, 40, 40, 70); } },
    { d: 0.3, draw: c => { tiles(c, 760, '#f3e3c0', '#e8cf9e'); const x = 890; // mandap
      [x - 300, x + 300].forEach(px => { S(c, R(px - 20, 260, 40, 520), '#ffd54f', 3); marigold(c, px - 6, px + 6, 260, 0, 8); }); S(c, c2 => { c2.moveTo(x - 360, 270); c2.quadraticCurveTo(x, 120, x + 360, 270); c2.lineTo(x + 360, 300); c2.quadraticCurveTo(x, 160, x - 360, 300); c2.closePath(); }, '#e53935', 3); marigold(c, x - 330, x + 330, 300, 40, 24);
      S(c, R(x - 260, 700, 520, 80), '#c9971a', 3); S(c, R(x - 240, 680, 480, 24), '#ffd54f', 2.5); pr(c, 'alaav', x, 690, 90, t, { shadow: false }); pr(c, 'lota', x - 180, 690, 46, t, { shadow: false }); pr(c, 'puja_thali', x + 170, 690, 46, t, { shadow: false }); } },
    { d: 0.55, draw: c => { for (let i = 0; i < 4; i++) { pr(c, 'plastic_kursi', -200 + i * 150, 960, 160, t, { col: '#ef5350' }); pr(c, 'plastic_kursi', 1500 + i * 150, 960, 160, t, { col: '#ef5350', flip: true }); } pr(c, 'tohfa', 1300, 980, 70, t); pr(c, 'dholak', 420, 990, 70, t); } },
    { d: 0.7, draw: c => vignette(c, 0.22) },
  ];
  // 25 school building outside (ground, flag)
  SC.b_school_bahar = t => [
    { d: 0, draw: c => skyT(c, t, 420, ['#7cc8f5', '#e8f6ff'], [1520, 120]) },
    { d: 0.2, draw: c => { const x = 200, y = 640; S(c, R(x, y - 300, 1380, 300), '#f2d39a', 3); S(c, R(x - 20, y - 316, 1420, 24), '#c0392b', 3); for (let i = 0; i < 8; i++) { const wx = x + 60 + i * 165; if (i === 4) { S(c, R(wx, y - 190, 120, 190), '#7a4b2a', 3); continue; } barWindow(c, wx, y - 230, 110, 110, '#2f6b8f', 'rgba(210,240,255,1)'); }
      sign(c, x + 430, y - 296, 520, 70, '#1a5e20', '#ffffff', 'राजकीय विद्यालय', 40); for (let i = 0; i < 18; i++) S(c, R(-400 + i * 150, 560, 14, 80), '#9e9e9e', 2); S(c, R(-400, 580, 2600, 10), '#9e9e9e', 1.5); } },
    { d: 0.35, draw: c => { ground(c, 640, '#d9bc88', 191); const fx = 1660; S(c, R(fx - 6, 260, 12, 400), '#9e9e9e', 2.5); const wv = sin(t * 3) * 6; [['#ff9933', 0], ['#ffffff', 1], ['#138808', 2]].forEach(([col, i]) => S(c, poly([[fx + 6, 270 + i * 34], [fx + 180, 270 + i * 34 + wv], [fx + 180, 304 + i * 34 + wv], [fx + 6, 304 + i * 34]]), col, 2)); S(c, E(fx + 93, 321 + wv / 2, 12, 12), null, 2, '#1a237e');
      S(c, R(fx - 70, 630, 140, 30), '#bdbdbd', 3); pr(c, 'ped', 60, 700, 400, t); pr(c, 'handpump', 600, 760, 120, t); pr(c, 'basta', 900, 900, 60, t); pr(c, 'gend', 1200, 920, 40, t); } },
  ];


  // Original genre scenes. Shared browser/server paths, independent of outside image services.
  const G = {
    g_fort_gate: ['🏰 किले का मुख्य द्वार', 'royal', 'किला प्रवेश द्वार fort gate ramparts'],
    g_royal_garden: ['🌺 शाही बाग़ और फव्वारा', 'royal', 'राजसी शाही बगीचा बाग fountain royal garden'],
    g_treasury: ['💰 शाही ख़ज़ाना कक्ष', 'royal', 'खज़ाना खजाना राजकोष treasury treasure chamber'],
    g_moon_bridge: ['🌉 चाँदनी का सुनसान पुल', 'horror', 'सुनसान पुल रात moon bridge haunted'],
    g_haunted_hall: ['🕯️ पुरानी हवेली का गलियारा', 'horror', 'पुरानी हवेली गलियारा haunted corridor hall'],
    g_old_well: ['🪣 भूतिया पुराना कुआँ', 'horror', 'पुराना कुआं कुआँ भूतिया abandoned well'],
    g_mountain_shrine: ['🕉️ हिमालय का पहाड़ी तीर्थ', 'myth', 'पौराणिक तीर्थ पहाड़ी मंदिर mountain shrine'],
    g_sacred_river: ['🪷 पवित्र नदी का वन घाट', 'myth', 'पवित्र नदी तपस्या sacred river forest hermitage'],
    g_celestial_gate: ['✨ दिव्य लोक का द्वार', 'myth', 'दिव्य लोक स्वर्ग द्वार celestial portal heaven'],
    g_potter_workshop: ['🏺 कुम्हार की कार्यशाला', 'daily', 'कुम्हार मिट्टी pottery potter workshop'],
    g_festival_fair: ['🎡 त्योहार का रंगीन मेला', 'daily', 'मेला उत्सव त्योहार festival fair carnival'],
    g_science_lab: ['🔬 विज्ञान प्रयोगशाला', 'fantasy', 'वैज्ञानिक प्रयोगशाला science laboratory lab'],
    g_magic_forest: ['🍄 जादुई वन', 'fantasy', 'जादुई वन परीलोक magical forest fantasy'],
    g_space_station: ['🚀 अंतरिक्ष स्टेशन', 'fantasy', 'अंतरिक्ष स्पेस स्टेशन space station sci fi']
  };
  const arch = (c,x,y,w,h,col,trim) => {
    const shape=c2=>{c2.moveTo(x,y+h);c2.lineTo(x,y+w/2);c2.quadraticCurveTo(x,y+w*.04,x+w/2,y);c2.quadraticCurveTo(x+w,y+w*.04,x+w,y+w/2);c2.lineTo(x+w,y+h);c2.closePath()};
    S(c,shape,trim,4);
    c.save();c.translate(x+w*.08,y+w*.09);c.scale(.84,.92);
    S(c,c2=>{c2.moveTo(0,h);c2.lineTo(0,w/2);c2.quadraticCurveTo(0,w*.04,w/2,0);c2.quadraticCurveTo(w,w*.04,w,w/2);c2.lineTo(w,h);c2.closePath()},col,0);c.restore();
  };
  function flag(c,x,y,t,col){ S(c,R(x,y,8,160),'#554354',2);S(c,poly([[x+8,y+3],[x+112+sin(t*2)*12,y+29],[x+8,y+60]]),col,2); }
  function torch(c,x,y,t,col='#ffca58'){
    S(c,R(x-7,y+17,14,70),'#533824',3);light(c,x,y,95,rgba(col,.22+.06*sin(t*6+x)));
    S(c,c2=>{c2.moveTo(x-16,y+24);c2.quadraticCurveTo(x-30,y-8,x+sin(t*4+x)*9,y-42);c2.quadraticCurveTo(x+29,y-14,x+15,y+24);c2.closePath()},col,2);
    S(c,E(x,y+8,7,12),'#fff4b4',0);
  }
  function chamber(c,wallCol,floorCol,trim,t){
    c.fillStyle=lg(c,0,0,0,710,[sh(wallCol,-.2),wallCol,sh(wallCol,-.13)]);c.fillRect(X0,0,XW,DH);
    tiles(c,710,floorCol,sh(floorCol,-.16));
    for(let i=-1;i<6;i++){const x=i*375;pillar(c,x,96,718,55,trim); S(c,R(x-50,43,100,50),trim,3);}
    S(c,R(X0,696,XW,20),trim,3);
  }
  function fountain(c,x,y,t){
    S(c,E(x,y,260,84),'#d9d8cb',3);S(c,E(x,y-8,223,61),'#469fc1',3);
    S(c,R(x-18,y-150,36,136),'#d9d8cb',3);S(c,E(x,y-142,100,29),'#eae6d2',3);
    for(let i=0;i<11;i++){const a=i*2*Math.PI/11; const z=(t*.9+i*.14)%1, xx=x+cos(a)*z*160, yy=y-145-82*sin(Math.PI*z)+z*145;S(c,E(xx,yy,4,8),'#c6f9ff',0);}
  }
  SC.g_fort_gate=t=>[
    {d:0,draw:c=>skyT(c,t,560,['#80b0cf','#fee0a1'],[1350,130])},
    {d:.12,draw:c=>{hills(c,530,65,'#80968a',2);ground(c,660,'#c9ac79',201);}},
    {d:.35,draw:c=>{
      S(c,R(X0,310,XW,350),'#bc8852',4);texture(c,X0,310,XW,350,'#b07a48',78,55,.17);
      for(let x=X0;x<X0+XW;x+=138) S(c,R(x,262,78,54),'#c99559',3);
      for(const x of [245,1533]){S(c,R(x-108,180,216,482),'#ac7647',4);S(c,R(x-139,145,278,54),'#dbac67',4);for(let k=0;k<4;k++)S(c,R(x-135+k*76,95,45,60),'#d2a26a',3);flag(c,x,0,t,'#ae3247');}
      arch(c,615,300,548,370,'#3a281c','#e7c189');for(let x=690;x<1100;x+=90)S(c,R(x,500,3,155),'#b08353',0);
      S(c,R(610,655,558,20),'#8c653f',3);
    }},
    {d:.62,draw:c=>{const a=[[650,675],[1125,675],[1500,1000],[250,1000]];S(c,poly(a),'#e4c193',3);for(let j=0;j<6;j++){const y=690+j*j*10;S(c,R(320-j*10,y,1140+j*20,3),'#a99572',0);}pr(c,'patthar',380,950,58,t);}}
  ];
  SC.g_royal_garden=t=>[
    {d:0,draw:c=>skyT(c,t,460,['#79cde2','#f7e8b9'],[1490,125])},
    {d:.15,draw:c=>{hills(c,470,32,'#7caa77',6);for(const x of [70,410,1370,1710])tree(c,x,650,.72,t,['#426640','#70934f'],'#6d4b36');}},
    {d:.35,draw:c=>{ground(c,640,'#659b5a',33,'#406a38');S(c,poly([[735,640],[1043,640],[1320,1000],[458,1000]]),'#eac9a0',2); fountain(c,889,792,t);}},
    {d:.65,draw:c=>{for(let i=0;i<14;i++){const x=90+i*126;if(Math.abs(x-889)<310)continue; S(c,E(x,890,97,43),'#46734b',2);for(let j=0;j<5;j++){const xx=x-70+j*35,yy=847+8*sin(j);S(c,E(xx,yy,13,13),['#ffcb64','#f49baa','#f1e5b3'][j%3],1);}}}}
  ];
  SC.g_treasury=t=>[{d:0,draw:c=>{chamber(c,'#6d493a','#886b4b','#c39968',t);arch(c,630,137,518,565,'#332b23','#dbab61');for(const x of [300,1460])torch(c,x,385,t);
    for(const [x,y] of [[220,850],[520,918],[1380,853],[1620,932]]){S(c,R(x-100,y-115,200,115),'#80543b',3);S(c,E(x,y-116,100,45),'#a86941',3);S(c,R(x-99,y-90,198,15),'#d6ad4b',2);S(c,R(x-15,y-94,30,55),'#edc757',2);}
    for(let i=0;i<38;i++){const x=620+(i*93)%520,y=845+(i*37)%80;S(c,E(x,y,15,7),i%3?'#e3b148':'#ffe0a2',1);}
    for(let i=0;i<12;i++){const a=.34+.3*sin(t*3+i);light(c,665+(i*91)%460,820+(i*47)%115,20,'rgba(255,226,134,'+a+')');}
  }}];
  SC.g_moon_bridge=t=>[
    {d:0,draw:c=>{c.fillStyle=lg(c,0,0,0,720,['#070f28','#455371']);c.fillRect(X0,0,XW,DH);stars(c,80,t);S(c,E(1350,190,68,68),'#faedbd',0);}},
    {d:.16,draw:c=>{hills(c,565,85,'#253144',8);water(c,580,t,'#243b60',DH);}},
    {d:.38,draw:c=>{S(c,poly([[725,558],[1053,558],[1510,1000],[268,1000]]),'#716562',4);
      for(let i=0;i<9;i++){const f=i/8,y=558+f*f*440,w=165+f*455; S(c,R(889-w,y,w*2,8),'#3d3542',2);for(const sign of [-1,1]){const x=889+sign*w;S(c,R(x-9,y-84,18,85),'#554753',2);}}
      for(const sign of [-1,1]){S(c,poly([[889+sign*160,476],[889+sign*615,904],[889+sign*615,922],[889+sign*160,494]]),'#655662',2);}}},
    {d:.65,draw:c=>{for(let i=0;i<7;i++)S(c,E((i*310+sin(t*.35+i)*130)%2300-200,605+i*30,230,35),'#c7dfff14',0);}}
  ];
  SC.g_haunted_hall=t=>[{d:0,draw:c=>{
    chamber(c,'#403346','#64504d','#766270',t);
    const shape=c2=>{c2.moveTo(0,0);c2.lineTo(550,227);c2.lineTo(550,708);c2.lineTo(0,1000);c2.closePath();};
    S(c,shape,'#4b3b45',3);c.save();c.translate(DW,0);c.scale(-1,1);S(c,shape,'#4b3b45',3);c.restore();
    for(let i=0;i<3;i++){const x=115+i*145,y=195+i*90, w=140-i*24;arch(c,x,y,w,510-i*112,'#191725','#917d76');arch(c,DW-x-w,y,w,510-i*112,'#1a1927','#917d76');}
    arch(c,700,235,378,480,'#11121c','#a38b72');for(let i=0;i<6;i++)S(c,R(736+i*55,428,3,266),'#4c3a35',0);torch(c,605,410,t);torch(c,1173,410,t+.6);
    vignette(c,.46);
  }}];
  SC.g_old_well=t=>[
    {d:0,draw:c=>{c.fillStyle=lg(c,0,0,0,640,['#121a2b','#3c4867']);c.fillRect(X0,0,XW,DH);stars(c,70,t);S(c,E(1375,148,48,48),'#dbe4db',0);}},
    {d:.25,draw:c=>{hills(c,520,68,'#283740',12);ground(c,660,'#394637',83,'#303d33');for(const x of [55,420,1350,1700])tree(c,x,745,1,t,['#23392d','#304134'],'#302923');}},
    {d:.45,draw:c=>{
      S(c,E(889,863,300,64),'#0b1019',0);S(c,R(640,630,498,220),'#6b6b67',4);S(c,E(889,846,249,52),'#73736b',3);
      for(let j=0;j<5;j++){let y=650+j*40;S(c,R(645,y,488,4),'#3e4344',0);for(let x=658+(j%2)*50;x<1110;x+=101)S(c,R(x,y,4,40),'#424749',0);}
      S(c,E(889,635,260,66),'#888781',3);S(c,E(889,632,212,43),'#131926',3);
      S(c,R(663,373,28,260),'#6f5033',3);S(c,R(1086,373,28,260),'#6f5033',3);S(c,R(643,365,491,32),'#957149',3);
      const x=889+14*sin(t);S(c,R(x,391,5,250),'#c9ae72',1);S(c,E(x,639,38,11),'#141f2b',1);
    }},
    {d:.7,draw:c=>{for(let i=0;i<12;i++)S(c,E(i*171-90+sin(i+t*.25)*48,810+i*13,190,36),'#bce2ed18',0);vignette(c,.3);}}
  ];
  SC.g_mountain_shrine=t=>[
    {d:0,draw:c=>skyT(c,t,410,['#85b5e1','#f7dfb9'],[1399,105])},
    {d:.13,draw:c=>{for(const [x,w,h] of [[100,460,510],[650,380,345],[1150,430,575],[1700,410,410]]){S(c,poly([[x-w,650],[x,650-h],[x+w,650]]),'#7794a8',3);S(c,poly([[x,650-h],[x+w*.32,650-h*.67],[x+w*.07,650-h*.76],[x-w*.12,650-h*.69],[x-w*.29,650-h*.7]]),'#f2f7fa',2);}}},
    {d:.35,draw:c=>{ground(c,700,'#aab9b0',40);S(c,poly([[650,700],[1128,700],[1390,1000],[388,1000]]),'#b99f89',3);S(c,R(640,505,498,215),'#ddbb86',4);S(c,poly([[592,510],[889,275],[1186,510]]),'#ac583e',3);arch(c,800,563,178,155,'#563a31','#e5b46c');flag(c,889,234,t,'#e7814f');for(const x of [610,1168])torch(c,x,643,t);}},
    {d:.6,draw:c=>{for(let i=0;i<8;i++)S(c,E((i*320+t*8)%2400-300,731+i*15,220,43),'#fffff51b',0);}}
  ];
  SC.g_sacred_river=t=>[
    {d:0,draw:c=>skyT(c,t,480,['#e9a9a1','#fce3ae'],[1280,223])},
    {d:.18,draw:c=>{hills(c,520,36,'#749885',8);water(c,520,t,'#609ea4',DH);}},
    {d:.38,draw:c=>{S(c,poly([[X0,570],[380,570],[720,770],[1040,825],[X0,1000]]),'#bca773',3);for(const [x,y,s] of [[120,720,.9],[420,672,.72],[-160,870,1.1]])tree(c,x,y,s,t,['#52734e','#7a965a'],'#6b5339');for(let i=0;i<10;i++){const x=980+i*76,y=750+25*sin(i*2);S(c,E(x,y,35,13),'#537c62',2);for(let j=0;j<5;j++)S(c,E(x+j*5-12,y-8,8,14),'#f4a8bd',1);}}},
    {d:.6,draw:c=>{for(const x of [340,520,660]){S(c,E(x,860,52,14),'#9c6b39',2);torch(c,x,827,t+x);}}}
  ];
  SC.g_celestial_gate=t=>[
    {d:0,draw:c=>{c.fillStyle=lg(c,0,0,0,1000,['#7f83c0','#f0c2c5','#f8e4b7']);c.fillRect(X0,0,XW,DH);for(let i=0;i<25;i++)S(c,E(i*110-350,660+sin(i*3)*90,144,60),'#fff5dc99',0);}},
    {d:.2,draw:c=>{light(c,889,430,390,'rgba(255,250,196,.6)');S(c,E(889,440,310,310),'#d6c489',6);S(c,E(889,440,267,267),'#aabbe1',4);for(let i=0;i<10;i++){let a=i*Math.PI/5;S(c,E(889+288*cos(a),440+288*sin(a),18,30),'#fff2b0',2);}}},
    {d:.36,draw:c=>{for(const x of [330,1448])pillar(c,x,65,800,84,'#f1d8a0');for(let i=0;i<6;i++)S(c,R(480-i*28,720+i*35,818+i*56,35),i%2?'#dcc792':'#fff0c7',2);for(let i=0;i<25;i++)S(c,E((i*137+sin(t+i)*40)%1778,200+(i*173)%550,4,4),'#fff8d4',0);}}
  ];
  SC.g_potter_workshop=t=>[{d:0,draw:c=>{
    chamber(c,'#b78e64','#c5ab87','#966c46',t);barWindow(c,220,220,270,230,'#755337','#cbe6db');
    for(let y=310;y<680;y+=155){S(c,R(1170,y,510,18),'#714a2b',3);for(let i=0;i<5;i++)pr(c,'matka',1225+i*94,y,82+(i%3)*15,t,{shadow:false});}
    S(c,E(520,830,200,52),'#795a3f',4);S(c,R(500,692,40,138),'#795233',3);S(c,E(520,688,185,44),'#bd865b',4);S(c,E(520,677,92,30),'#754d37',2);
    pr(c,'matka',520,680,146,t,{shadow:false});for(const x of [960,1140,1510])pr(c,'matka',x,950,130,t);
  }}];
  SC.g_festival_fair=t=>[
    {d:0,draw:c=>skyT(c,t,500,['#705ca8','#f4a77b'],[1460,250])},
    {d:.15,draw:c=>{hills(c,570,32,'#8a8991',7); const x=1350,y=375,r=230;S(c,E(x,y,r,r),null,9,'#cda5cd');S(c,R(x-12,y,24,300),'#845d67',2);for(let i=0;i<12;i++){const a=t*.09+i*Math.PI/6; c.strokeStyle='#aa8caa';c.lineWidth=5;c.beginPath();c.moveTo(x,y);c.lineTo(x+r*cos(a),y+r*sin(a));c.stroke();S(c,R(x+r*cos(a)-25,y+r*sin(a),50,48,7),['#d84e61','#ffd65c','#6ac5c5'][i%3],2);}S(c,E(x,y,30,30),'#ffcb66',2);}},
    {d:.4,draw:c=>{ground(c,650,'#b89975',51);for(const [x,col] of [[70,'#b73755'],[450,'#4769a5'],[1080,'#2c9971']]){S(c,R(x,508,300,244),'#e9c892',3);S(c,R(x-20,485,340,60),col,3);S(c,R(x+22,610,256,24),'#946443',3);for(let j=0;j<6;j++)S(c,R(x+j*50,500,25,50),'#ffedd0',1);}bulbs(c,t,X0,X0+XW,94,70,38);}},
    {d:.6,draw:c=>{for(let i=0;i<12;i++){const x=50+i*153;S(c,E(x,913+8*sin(i),6,6),'#e6cdd1',0);}}}
  ];
  SC.g_science_lab=t=>[{d:0,draw:c=>{
    chamber(c,'#527c91','#9db7bc','#bed2d2',t);S(c,R(530,95,700,370),'#243b50',5);S(c,R(555,120,650,320),'#14303a',0);
    for(let i=0;i<7;i++){const x=590+i*90;S(c,R(x,400-30*(1+sin(i+t)),46,30*(1+sin(i+t))),'#6de0be',0);}
    for(const x of [290,1480]){S(c,R(x-190,700,380,55),'#e8e9da',3);S(c,R(x-150,755,300,200),'#748d98',3);for(let j=0;j<4;j++){const xx=x-125+j*82;S(c,R(xx-14,560,28,100,6), '#789ba9',2);S(c,E(xx,674,35,55),['#a9efd4','#efe08e','#c6b8ee'][j%3],2);S(c,E(xx+4,652,14,9),'#ffffff88',0);}}
  }}];
  SC.g_magic_forest=t=>[
    {d:0,draw:c=>{c.fillStyle=lg(c,0,0,0,1000,['#263a61','#658b9b','#9ec0a6']);c.fillRect(X0,0,XW,DH);light(c,889,360,300,'#fff9e05c');}},
    {d:.2,draw:c=>{hills(c,570,95,'#426a69',7);for(let x=-300;x<2400;x+=250)tree(c,x,680,.85,t,['#38595e','#4c8990'],'#565261');}},
    {d:.38,draw:c=>{ground(c,690,'#597c66',43);S(c,poly([[780,690],[998,690],[1250,1000],[520,1000]]),'#a8bea2',1);}},
    {d:.65,draw:c=>{for(let i=0;i<10;i++){const x=((i*197+20)%2100)-100;if(Math.abs(x-889)<190)continue;const y=875+65*sin(i*7);S(c,R(x-12,y-68,24,68),'#e6d5b1',2);S(c,E(x,y-70,55,27),['#d798b6','#88cbbd','#b3a6e1'][i%3],2);for(let j=0;j<4;j++)S(c,E(x-35+j*22,y-76,6,6),'#fff5df',0);}for(let i=0;i<32;i++){const x=(i*137+sin(i+t*.7)*40+1778)%1778,y=250+(i*89)%580;light(c,x,y,18,'#f6ecbb52');S(c,E(x,y,3,3),'#fff4bf',0);}}}
  ];
  SC.g_space_station=t=>[{d:0,draw:c=>{
    chamber(c,'#3f526a','#788795','#a2bbc8',t);S(c,R(445,100,888,495,38),'#acbec5',4);S(c,R(475,130,828,435,30),'#09162e',4);
    for(let i=0;i<90;i++){const x=490+(i*149)%800,y=142+(i*89)%403;S(c,E(x,y,2+i%3,2+i%3),'#d8e4ff',0);}
    S(c,E(1110,421,135,135),'#5b8bb8',3);S(c,E(1065,393,50,20),'#78b487',0);S(c,E(1155,475,62,28),'#99bba1',0);
    for(const x of [210,1568]){S(c,poly([[x-140,614],[x+140,614],[x+180,777],[x-180,777]]),'#9db0bc',3);S(c,R(x-120,632,240,95),'#1b3048',2);for(let j=0;j<6;j++)S(c,R(x-110+j*38,655,25,20),sin(t*4+j)>.2?'#85f6c6':'#657ea7',1);}
  }}];
  // The river crossing. Geometry is painted directly at output resolution.
  function riverBank(c,t,front){
    let seed=front?926:318;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const dot=(x,y,w,h,col,r=0)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,r,0,PI*2);c.fill();
    };
    const slab=(col,...points)=>{
      c.fillStyle=col;c.beginPath();c.moveTo(...points[0]);
      for(const p of points.slice(1))c.lineTo(...p);
      c.closePath();c.fill();
    };
    const twig=(col,w,...points)=>{
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...points[0]);
      for(const p of points.slice(1))c.lineTo(...p);
      c.stroke();
    };
    const grass=['#154e43','#246a43','#519442','#8ab53c','#c5d94c'];
    function crown(x,y,r){
      dot(x,y,r,.73*r,grass[0]);
      for(let i=0;i<30;i++){
        const a=i*2.4,k=Math.sqrt(rnd()),dx=k*cos(a),dy=.74*k*sin(a);
        const j=Math.min(3,Math.max(0,Math.floor(1.45+dx-2*dy+.76*rnd())));
        const u=x+dx*r,v=y+dy*r,z=r*(.17+.16*rnd());
        dot(u,v,z,z*.86,grass[j]);
        for(let l=0;l<5;l++)dot(u+(rnd()-.32)*z*1.5,v-z*rnd(),z*.36,z*.15,grass[j+1],rnd()-1);
      }
    }
    c.lineCap='round';c.lineJoin='round';
    if(!front){
      hills(c,315,87,'#87babe',8);
      hills(c,350,48,'#5e9c93',5);
      for(let i=0;i<112;i++){
        const x=X0+i*24,y=358+rnd()*24;
        dot(x,y,31,25+rnd()*42,i%2?'#3d8267':'#488758');
      }
      c.fillStyle=lg(c,0,380,0,435,['#87bb46','#c3cb55','#396848']);c.fillRect(X0,379,XW,70);
      for(const [x,h] of [[58,82],[460,110],[770,86],[1260,130],[1620,78],[1810,114]]){
        twig('#674839',h*.13,[x,393],[x+3,393-h]);
        crown(x,390-h,h*.58);
      }
      for(const [x,y,s] of [[184,398,.85],[560,390,.75],[1040,396,.56],[1104,398,.74],[1450,412,1.12],[1650,410,.66]]){
        c.save();c.translate(x,y);c.scale(s,s);
        dot(10,-2,118,9,'#53752e');
        slab('#ffe6ad',[-71,0],[-71,-72],[-12,-120],[43,-72],[43,0]);
        slab('#d69c68',[43,0],[43,-75],[103,-79],[103,-4]);
        slab('#98482a',[34,0],[34,-79],[44,-79],[44,0]);
        slab('#532f29',[-33,0],[-33,-57],[-4,-57],[-4,0]);
        slab('#733b26',[57,-23],[57,-54],[86,-54],[86,-23]);
        slab('#702d24',[-94,-64],[-13,-138],[120,-72],[48,-56],[-13,-113]);
        slab(lg(c,0,-135,0,-65,['#fcaa47','#e35d26','#973225']),[-15,-136],[68,-132],[123,-73],[49,-66]);
        for(let j=0;j<13;j++)twig('#ffb356',1.4,[-10+j*6,-133],[51+j*5.6,-70]);
        twig('#ffcf7b',4,[-94,-67],[-14,-137],[69,-133]);
        c.restore();
      }
      c.fillStyle=lg(c,0,428,0,678,['#277d83','#70ced2','#5abccd','#197f94']);
      c.fillRect(X0,428,XW,265);
      for(let i=0;i<430;i++){
        const x=X0+XW*rnd(),k=rnd(),y=430+200*k*k;
        dot(x+5*sin(x+t*1.8),y,1+rnd()*29,.3+rnd()*1.6,y<455?'#305c4d50':i%3?'#e6fffc8a':'#097c915e');
      }
      // Arched timber deck, slatted rail, submerged trestles and ripples.
      const deck=x=>463-47*sin((x-286)*PI/476);
      for(let i=0;i<=8;i++){
        const x=286+i*59.5,y=deck(x);
        dot(x,529,32,5,'#1c666d8a');
        dot(x+1,535+sin(t*2+i),26,1.4,'#b3edd8');
        twig('#583129',12,[x,y],[x,525]);twig('#ce8951',3,[x+4,y],[x+4,523]);
        if(i<8)twig('#6b3928',7,[x,509],[x+59.5,deck(x+59.5)]);
      }
      for(let i=0;i<32;i++){
        const x=286+i*14.875,y=deck(x);
        twig('#502b26',14,[x,y],[x+15,deck(x+15)]);
        twig(i%2?'#dc914d':'#ffc16f',7,[x,y-7],[x+14,deck(x+14)-7]);
        twig('#69392b',5,[x,y-45],[x+15,deck(x+15)-45]);
        if(!(i%2))twig('#733f2c',6,[x,y-48],[x,y-7]);
      }
      twig('#713722',7,[762,414],[762,463]);
      for(const [x,d] of [[286,-1],[762,1]]){
        c.save();c.translate(x,465);c.scale(d,1);
        dot(115,32,149,16,'#1a6b7088');
        slab('#816038',[-9,-15],[78,-48],[187,-42],[262,19],[190,34],[-16,15]);
        slab('#8ebe3b',[-16,-3],[77,-48],[185,-41],[266,8],[190,22],[3,9]);
        slab('#e8b773',[-5,-13],[84,-46],[110,-46],[24,-1],[-9,0]);
        for(let j=0;j<46;j++){
          const u=54+rnd()*143;
          dot(u,.108*u-9+rnd()*10,6+rnd()*10,4+rnd()*6,grass[j%5]);
        }
        c.restore();
      }
      for(const [x,y] of [[1160,137],[1213,108],[1264,142],[800,172],[767,148]])
        twig('#36556f',2.7,[x-12,y-4],[x-6,y-4],[x,y+1],[x+6,y-5],[x+12,y-6]);
      return;
    }
    const bank=x=>625+18*sin(x/132)+15*sin(x/248);
    for(let x=X0;x<X0+XW;x+=20){
      c.fillStyle='#549742';c.fillRect(x,bank(x),21,100);
      dot(x,bank(x),30,10,'#92bc47');
      for(let j=0;j<7;j++){
        const u=x+rnd()*29,v=bank(u)+14;
        twig(grass[j%5],2+rnd()*3,[u,v],[u+rnd()*20-10,v-12-rnd()*27]);
      }
    }
    c.fillStyle=lg(c,0,673,0,990,['#bf874f','#edbb77','#ffe1a2','#e2a868']);c.fillRect(X0,669,XW,350);
    for(let i=0;i<178;i++){
      const x=X0+rnd()*XW;
      dot(x,667+4*sin(x/42),12+18*rnd(),2+rnd()*6,i%2?'#78933b':'#b8aa4a');
    }
    for(let i=0;i<440;i++){
      const x=X0+rnd()*XW,y=674+rnd()*320;
      dot(x,y,1+rnd()*16,rnd()*2+.5,i%3?'#ffefb658':'#ad623854');
    }
    for(const [x,d] of [[146,1],[1690,-1]]){
      c.save();c.translate(x,0);c.scale(d,1);
      for(let j=0;j<55;j++)dot(78-390*rnd(),758+120*rnd(),rnd()*144,5+18*rnd(),'#59312b24',-.12);
      const bark=lg(c,-94,0,54,0,['#382a2b','#683d2a','#9c6032','#e1a250']);
      slab(bark,[-140,797],[-65,690],[-80,468],[-110,343],[-215,157],[-70,138],[-19,286],[123,155],[244,152],[10,369],[7,562],[31,689],[113,785],[-11,756]);
      for(let i=0;i<10;i++){
        const u=-59+i*7;
        twig(i%3?'#36172863':'#ffc47455',rnd()*6+2,[u*1.7,758+rnd()*24],[u+14,659],[u-12,453],[u-21,359-rnd()*48]);
      }
      twig('#724027',34,[-42,338],[176,203],[399,135]);
      twig('#a46132',10,[155,210],[340,122],[477,64]);
      for(const [u,v,r] of [[-173,85,225],[20,55,236],[218,86,154],[387,48,123],[525,30,90],[-111,799,115],[36,835,63]])crown(u,v,r);
      for(let j=0;j<62;j++){
        const u=rnd()*390-99,v=892+100*rnd();
        dot(u,v,16,40,grass[j%5],rnd()*2-1);
        if(j%4===0){
          for(let i=0;i<5;i++)dot(u+9*cos(1.257*i),v-38+9*sin(1.257*i),7,6,j%8?'#fff6dc':'#ff8860');
          dot(u,v-38,5,5,'#ffbc28');
        }
      }
      c.restore();
    }
  }
  SC.b_river_bridge=t=>[
    {d:0,draw:c=>skyT(c,t,384,['#268fce','#83d9f7','#fff5c7'],[1330,128])},
    {d:.32,draw:c=>riverBank(c,t,false)},
    {d:1,draw:c=>riverBank(c,t,true)}
  ];
  // Harvest path. Every stalk has a fixed seed and a wind phase in world space.
  function wheatLane(c,t,near){
    let seed=near?17:71;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const oval=(x,y,a,b,fill,angle=0)=>{
      c.fillStyle=fill;c.beginPath();c.ellipse(x,y,a,b,angle,0,2*PI);c.fill();
    };
    const line=(col,w,...pts)=>{
      c.beginPath();c.strokeStyle=col;c.lineWidth=w;
      pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
    };
    const patch=(col,...pts)=>{
      c.beginPath();c.fillStyle=col;
      pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
    };
    c.lineJoin=c.lineCap='round';
    if(!near){
      hills(c,347,116,'#a3b9ac',7);
      hills(c,374,82,'#75a394',12);
      hills(c,415,61,'#477f77',4);
      const sun=rg(c,480,264,18,396,'#fff7b693','#ffeaae00');
      c.fillStyle=sun;c.fillRect(80,0,800,430);
      for(let i=0;i<109;i++){
        const x=X0+i*24,y=416+sin(i*.32)*16;
        oval(x,y,26,22+42*rnd(),i%3?'#32705b':'#45815e');
        oval(x-7,y-18,19,16+19*rnd(),'#659848');
      }
      c.fillStyle=lg(c,0,420,0,650,['#cde455','#9bc33c','#3b8c38']);
      c.fillRect(X0,421,XW,272);
      for(let i=0;i<7;i++){
        const y=423+i*i*4;
        line(i%2?'#438136':'#ddec84',3+i,[X0,y],[780,y+5],[XW+X0,y-6]);
      }
      for(let i=-13;i<=13;i++){
        const x=812+i*56;
        patch('#fcee7d88',[x,432],[x+11,432],[x+157*i+68,634],[x+157*i,634]);
      }
      // A cluster of tiled farmhouses, with deep verandas and timber shutters.
      for(const [x,y,s] of [[288,437,.66],[378,443,.88],[585,429,.52],[1245,439,.72],[1355,457,1.14],[1545,452,.9]]){
        c.save();c.translate(x,y);c.scale(s,s);
        oval(24,1,119,8,'#5f8137');
        patch('#b86a42',[-85,-70],[63,-77],[76,0],[-85,0]);
        patch('#fff1be',[-85,-66],[15,-74],[15,-8],[-85,-8]);
        patch('#e7a85e',[15,-74],[47,-125],[100,-68],[100,-6],[15,-6]);
        patch('#843425',[-101,-60],[-48,-138],[52,-138],[114,-59],[99,-59],[47,-116],[20,-58]);
        patch(lg(c,0,-132,0,-62,['#ffb139','#e36324','#a43e1e']),[-103,-67],[-49,-139],[51,-139],[9,-65]);
        for(let j=0;j<17;j++)line('#ffab55',1.9,[-48+j*6,-137],[-100+j*6.7,-66]);
        line('#ffcf7c',4,[-105,-66],[-48,-140],[52,-140]);
        patch('#573f32',[-75,-52],[-43,-52],[-43,-7],[-75,-7]);
        patch('#80472b',[-19,-46],[2,-46],[2,-23],[-19,-23]);
        for(const u of [37,63])line('#71412d',14,[u,-45],[u,-27]);
        c.restore();
      }
      for(const [x,y,h] of [[137,442,215],[478,445,252],[547,433,187],[1176,442,180],[1558,452,221],[1607,447,152]]){
        const bend=h*.12*sin(x),u=x+bend,v=y-h;
        line('#70573b',h*.044,[x,y],[x+bend*.25,y-h*.55],[u,v]);
        line('#ae8656',h*.012,[x-3,y],[x+bend*.25-3,y-h*.55],[u-3,v]);
        for(let i=0;i<10;i++){
          const d=i%2?1:-1,w=d*h*(.25+.14*rnd()),lift=h*(.25-i*.03);
          c.fillStyle=['#235b40','#358242','#699c32'][i%3];c.beginPath();c.moveTo(u,v);
          c.quadraticCurveTo(u+w*.65,v-lift,u+w,v-lift*.43+h*.095);
          c.quadraticCurveTo(u+w*.55,v-lift*.49+h*.034,u,v);c.fill();
        }
      }
      for(let j=0;j<5;j++){
        const x=948+j*52-12*t,y=120+22*sin(2*j),v=7*sin(4*t+j);
        line('#38515c',2.6,[x-13,y+v],[x-6,y-3],[x,y+2],[x+6,y-3],[x+13,y+v]);
      }
      return;
    }
    // The distant trail bends down to the cross-path where the actor walks.
    c.fillStyle=lg(c,0,491,0,675,['#ffdd62','#edaa23','#b66625']);
    c.fillRect(X0,497,XW,211);
    for(let i=0;i<390;i++){
      const x=X0+rnd()*XW,y=495+152*rnd();
      oval(x,y,8+24*rnd(),2+rnd()*3,i%2?'#ffe76e94':'#9b49234e',-.05);
    }
    c.beginPath();c.moveTo(848,421);
    c.bezierCurveTo(672,459,1183,490,604,685);
    c.lineTo(1029,685);c.bezierCurveTo(1158,423,779,472,887,421);
    c.fillStyle=lg(c,0,420,0,685,['#ffecaa','#cd8342','#ffd686']);c.fill();
    c.fillStyle=lg(c,0,660,0,DH,['#c0813d','#f4bb68','#ffe2a0','#e1a34e']);c.fillRect(X0,664,XW,360);
    const blend=lg(c,0,637,0,704,['#ffd68600','#ffd686','#f3b86a00']);
    patch(blend,[591,704],[727,638],[1021,638],[1091,704]);
    for(let j=0;j<290;j++){
      const x=X0+rnd()*XW,y=673+rnd()*285;
      oval(x,y,2+22*rnd(),.5+1.7*rnd(),j%3?'#fff2bd70':'#a9552b69');
    }
    const ear=(x,y,h,i)=>{
      const d=h*(.19*sin(.021*x)+.125*sin(.01*x+t*2.6)),u=x+d,v=y-h;
      line(i%2?'#955d24':'#af8326',h*.028,[x,y],[x+d*.28,y-.55*h],[u,v]);
      const col=i%3?'#ffce49':'#ffe985';
      for(const side of [-1,1]){
        patch(i%2?'#8d982a':'#bea12d',[x,y],[x+h*.26*side,y-h*.47],[x+.04*h*side,y-h*.32]);
        for(let j=0;j<4;j++)oval(u+h*.046*side-j*d*.055,v+j*.061*h,h*.062,h*.026,col,1.02*side);
      }
      line('#ffe89a',h*.012,[u,v],[u+.09*d,v-.13*h]);
    };
    for(let i=0;i<270;i++){
      const x=X0+i*9.5,y=665+10*sin(x/57)+8*rnd();
      if(x>652&&x<1048)continue;
      oval(x,y-5,19,8,i%2?'#a2761f':'#b9901d');
      ear(x,y,36+rnd()*57,i);
    }
    for(let i=0;i<113;i++){
      const x=X0+i*23,y=1018+17*rnd();
      oval(x,1003,37,33+rnd()*36,i%2?'#72862b':'#4c751f');
      ear(x,y,75+rnd()*79,i);
      if(i%3===0){
        const v=y-110-rnd()*38;
        line('#437027',4,[x,y],[x-5,v]);
        for(let j=0;j<7;j++){
          const a=j*2*PI/7;oval(x-5+14*cos(a),v+14*sin(a),12,7,i%2?'#fff7d5':'#f46539',a);
        }
        oval(x-5,v,9,9,'#743820');oval(x-7,v-3,6,5,'#ffb934');
      }
    }
  }
  SC.b_wheat_lane=t=>[
    {d:0,draw:c=>skyT(c,t,415,['#55bce6','#ffd69a','#ffeabb'],[480,240])},
    {d:.27,draw:c=>wheatLane(c,t,false)},
    {d:1,draw:c=>wheatLane(c,t,true)}
  ];
  const NAMES = { b_wheat_lane:'खेतों के बीच गाँव की पगडंडी', b_river_bridge: 'गाँव की नदी पर लकड़ी का पुल', b_classroom: '🏫 स्कूल की कक्षा (शहर)', b_bazaar: '🛍️ बाज़ार', b_temple: '🛕 बड़ा मंदिर', b_ghat: '🌊 नदी का घाट', b_jungle: '🌴 घना जंगल', b_khet: '🌾 खेत (दिन)', b_khet_raat: '🌙 खेत (रात)',
    b_city: '🏙️ शहर की सड़क', b_station: '🚉 रेलवे स्टेशन', b_hospital: '🏥 अस्पताल', b_police: '👮 पुलिस थाना', b_mahal: '👑 राजा का महल', b_pahad: '🏔️ पहाड़', b_beach: '🏖️ समुद्र तट',
    b_living: '🛋️ घर: बैठक (लिविंग रूम)', b_bedroom: '🛏️ घर: बेडरूम', b_aangan: '🏡 पक्के घर का आँगन', b_dukaan: '🏪 किराना दुकान (अंदर)', b_office: '💼 दफ़्तर', b_park: '🌳 पार्क', b_registan: '🏜️ रेगिस्तान',
    b_barf: '❄️ बर्फ़ / सर्दी', b_baarish: '🌧️ बारिश वाला गाँव', b_shaadi: '💐 शादी का पंडाल', b_school_bahar: '🏫 स्कूल का मैदान' };
  Object.assign(BG.SCENES, SC); Object.assign(BG.KINDS, NAMES, Object.fromEntries(Object.entries(G).map(([k,v])=>[k,v[0]]))); BG.MORE = Object.keys(SC); BG.NIGHT_OK.push('b_khet_raat', 'b_bedroom');
  BG.OUTDOOR = ['village', 'teashop', 'night', 'forest', 'forest_night', 'temple', 'road', 'haunted', 'desi_street', 'desi_khet', 'desi_mandir', 'desi_night', 'desi_aangan', 'b_bazaar', 'b_temple', 'b_ghat', 'b_jungle', 'b_khet', 'b_city', 'b_station', 'b_pahad', 'b_beach', 'b_aangan', 'b_park', 'b_registan', 'b_barf', 'b_school_bahar'];
  // categories for the picker
  BG.CATS = { gaon: '🌾 गाँव', ghar: '🏠 घर के अंदर', shahar: '🏙️ शहर / जगहें', prakriti: '🌳 प्रकृति', dharm: '🛕 मंदिर / महल / शादी', raat: '🌙 रात / डरावना' };
  BG.CAT_OF = { village: 'gaon', teashop: 'gaon', road: 'gaon', desi_street: 'gaon', desi_khet: 'gaon', desi_aangan: 'gaon', b_khet: 'gaon', b_baarish: 'gaon', b_aangan: 'gaon', b_bazaar: 'gaon',
    home: 'ghar', desi_kitchen: 'ghar', b_living: 'ghar', b_bedroom: 'ghar', school: 'shahar', desi_school: 'gaon', b_classroom: 'shahar', b_school_bahar: 'shahar', b_city: 'shahar', b_station: 'shahar', b_hospital: 'shahar', b_police: 'shahar', b_dukaan: 'shahar', b_office: 'shahar', b_park: 'shahar',
    b_wheat_lane:'gaon', b_river_bridge:'prakriti', forest: 'prakriti', b_jungle: 'prakriti', b_ghat: 'prakriti', b_pahad: 'prakriti', b_beach: 'prakriti', b_registan: 'prakriti', b_barf: 'prakriti',
    temple: 'dharm', desi_mandir: 'dharm', b_temple: 'dharm', b_mahal: 'dharm', b_shaadi: 'dharm', night: 'raat', haunted: 'raat', forest_night: 'raat', desi_night: 'raat', b_khet_raat: 'raat' };
  // words → background (Hindi + English). Checked before the older pick() so specific places win.
  const M = (hi, en) => new RegExp('(?:^|[^\\u0900-\\u097F])(?:' + hi + ')' + (en ? '|\\b(?:' + en + ')s?\\b' : ''), 'i');
  const MAP = [
    [M('रेलवे|स्टेशन|ट्रेन|रेलगाड़ी|प्लेटफ़ॉर्म|प्लेटफार्म', 'station|railway|train'), 'b_station'], [M('अस्पताल|हॉस्पिटल|दवाखाना', 'hospital|clinic'), 'b_hospital'], [M('पुलिस|थाना|थाने', 'police'), 'b_police'],
    [M('महल|दरबार|राजमहल|राजा का|रानी का', 'palace|throne'), 'b_mahal'], [M('पहाड़|पर्वत|हिमालय', 'mountain|hill'), 'b_pahad'], [M('समुद्र|सागर तट|समुंदर', 'beach|sea|ocean'), 'b_beach'],
    [M('घाट|नदी|गंगा|तालाब|झील', 'river|ghat|lake|pond'), 'b_ghat'], [M('रेगिस्तान|मरुस्थल', 'desert'), 'b_registan'], [M('बर्फ़|बर्फ|सर्दी|ठंड', 'snow|winter'), 'b_barf'], [M('बारिश|बरसात|वर्षा', 'rain|monsoon|storm'), 'b_baarish'],
    [M('शादी|बारात|विवाह|मंडप|पंडाल', 'wedding|marriage'), 'b_shaadi'], [M('पार्क|बगीचा|झूला', 'park|garden|playground'), 'b_park'], [M('दफ़्तर|दफ्तर|ऑफिस|ऑफ़िस', 'office'), 'b_office'],
    [M('बेडरूम|सोने का कमरा|बिस्तर', 'bedroom'), 'b_bedroom'], [M('बैठक|ड्राइंग रूम|लिविंग|सोफ़ा|सोफा', 'living room|drawing room'), 'b_living'], [M('किराना|दुकान के अंदर', 'grocery'), 'b_dukaan'],
    [M('बाज़ार|बाजार|मंडी|हाट|मेला', 'market|bazaar|fair'), 'b_bazaar'], [M('शहर|ट्रैफ़िक|ट्रैफिक', 'city|town|traffic'), 'b_city'], [M('मैदान|स्कूल के बाहर|प्रार्थना सभा', 'school ground|assembly'), 'b_school_bahar'],
    [M('जंगल', 'jungle|forest'), 'b_jungle'], [M('खेत|फसल|खलिहान', 'field|farm|crop'), 'b_khet'],
  ];
  const old = BG.pick;
  BG.pickMore = text => { const s = String(text || ''), nt = /रात|अँधेर|अंधेर|night|dark/i.test(s); for (const [re, k] of MAP) if (re.test(s)) { if (k === 'b_khet' && nt) return 'b_khet_raat'; if (k === 'b_jungle' && nt) return 'forest_night'; return k; } return null; };
  BG.pick = text => (/भूत|हवेली|डरावन|haunt|horror|श्मशान|कब्र|चुड़ैल|खंडहर/i.test(String(text || '')) ? old(text) : BG.pickMore(text) || old(text));
  if (BG.pickDesi) { const od = BG.pickDesi; BG.pickDesi = text => { const s = String(text || ''); if (/सब्ज़ी|सब्जी|ठेला|गली/i.test(s)) return 'desi_street'; if (/भूत|हवेली|डरावन|haunt|horror|श्मशान|कब्र|चुड़ैल|खंडहर/i.test(s)) return od(text); const m = BG.pickMore(text); return m || od(text); }; }
  BG.CATS.story='🎭 विशेष दृश्य';
  for (const k of Object.keys(BG.worlds || {})) BG.CAT_OF[k]='story';
  const special=text=>[[/सूर्य द्वार|sun gate/i,'sunGate'],[/राजसभा|दीवान|शाही दरबार/i,'audience'],[/बावड़ी|बावड़ी|stepwell/i,'ruins'],[/हिमशिखर|हिमालय|himalaya/i,'peaks'],[/समुद्र तल|जललोक|underwater/i,'ocean'],[/कमल सरोवर|lotus pond/i,'lotus'],[/स्वर्ग|देवलोक|heaven/i,'heavens'],[/आश्रम|hermitage/i,'hermitage'],[/किला|किले|fortress/i,'fort'],[/कब्रिस्तान|graveyard/i,'tomb'],[/गुफा|cave/i,'cavern'],[/पुस्तकालय|लाइब्रेरी|library/i,'library'],[/रंगमंच|theatre/i,'stage']].find(([re])=>re.test(text))?.[1];
  for(const f of ['pick','pickDesi','pickMore']) if(BG[f]){
    const oldPick=BG[f]; BG[f]=text=>special(text)||oldPick(text);
  }
  Object.assign(BG.CATS,{royal:'👑 शाही किले व महल',horror:'👻 हॉरर दृश्य',myth:'🕉️ पौराणिक लोक',daily:'🎡 लोककथा व उत्सव',fantasy:'✨ कल्पना व विज्ञान'});
  BG.GENRE_TERMS = {b_wheat_lane:'खेत गेहूँ पगडंडी फसल खेतों village wheat lane harvest',b_river_bridge:'गाँव नदी पुल लकड़ी wooden river bridge'};
  for(const [k,[label,cat,terms]] of Object.entries(G)){BG.CAT_OF[k]=cat;BG.GENRE_TERMS[k]=terms;}
  BG.OUTDOOR.push('b_wheat_lane','b_river_bridge','g_fort_gate','g_royal_garden','g_moon_bridge','g_old_well','g_mountain_shrine','g_sacred_river','g_festival_fair','g_magic_forest');
  BG.NIGHT_OK.push('g_moon_bridge','g_haunted_hall','g_old_well','g_space_station');
  const genrePick = text => [
    [/खेतों के बीच गाँव की पगडंडी|गेहू[ँं] की पगडंडी|खेत की पगडंडी|wheat lane/i,'b_wheat_lane'],
    [/लकड़ी (?:का )?पुल|नदी (?:पर |का )?पुल|wooden (?:foot)?bridge|river bridge/i,'b_river_bridge'],
    [/ख़?ज़ाना कक्ष|खजाना कक्ष|राजकोष|treasury/i,'g_treasury'],
    [/किले का (मुख्य )?द्वार|fort gate/i,'g_fort_gate'],
    [/शाही बाग़|शाही बाग|royal garden/i,'g_royal_garden'],
    [/हवेली का गलियारा|haunted corridor/i,'g_haunted_hall'],
    [/सुनसान पुल|चाँदनी का पुल|moon bridge/i,'g_moon_bridge'],
    [/पुरान[ाे] कुआ[ँं]|पुराने कुए[ँं]|भूतिया कुआ[ँं]|abandoned well/i,'g_old_well'],
    [/पहाड़ी तीर्थ|mountain shrine/i,'g_mountain_shrine'],
    [/पवित्र नदी का वन घाट|sacred river/i,'g_sacred_river'],
    [/दिव्य लोक का द्वार|celestial portal/i,'g_celestial_gate'],
    [/कुम्हार की कार्यशाला|potter workshop/i,'g_potter_workshop'],
    [/त्योहार का मेला|festival fair/i,'g_festival_fair'],
    [/विज्ञान प्रयोगशाला|science lab/i,'g_science_lab'],
    [/जादुई वन|magical forest/i,'g_magic_forest'],
    [/अंतरिक्ष स्टेशन|space station/i,'g_space_station']
  ].find(([re])=>re.test(String(text||'')))?.[1];
  for(const f of ['pick','pickDesi','pickMore']) if(BG[f]) { const prev=BG[f]; BG[f]=text=>genrePick(text)||prev(text); }
  if (NODE) module.exports = SC;
})(this);
