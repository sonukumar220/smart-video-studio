// Smart Video Studio – vector puppet characters (our own, drawn in code → crisp at any resolution incl. 4K).
// Modular rig: head, hair, eyes (blink), brows, mouth visemes (Rhubarb A–H + X), neck, torso, arms (upper/lower),
// hands, legs (thigh/shin), feet + clothes & accessories. Works in browser canvas and in Node (@napi-rs/canvas).
// Units: feet at y=0, an adult is ~100 units tall, +x = the way the character faces (flip mirrors it).
(function (root) {
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const strHash = s => { let h = 7; for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; };
  const shade = (hex, f) => { // f<0 darker, f>0 lighter
    const n = parseInt(String(hex || '#888').slice(1).padEnd(6, '0').slice(0, 6), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const m = v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
    return '#' + [m(r), m(g), m(b)].map(v => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('');
  };

  const SKIN = ['#f6d5b1', '#eebf94', '#e0a878', '#cf9160', '#b97a4b', '#9c6038', '#7a4626'];
  const HAIR = ['#1b1210', '#3b2416', '#6b4423', '#9a9a9a', '#e8e8e8', '#7b1d12'];
  const EXPR = { neutral: 'सामान्य', happy: '😊 खुश', sad: '😢 दुखी', angry: '😠 गुस्सा', scared: '😨 डरा', surprised: '😲 हैरान' };
  const ACTIONS = { idle: '😮‍💨 खड़ा (साँस)', walk: '🚶 चलना', run: '🏃 दौड़ना', sit: '🪑 बैठना', talk: '🗣️ बोलना (हाथ हिलाकर)', wave: '👋 हाथ हिलाना',
    point: '👉 इशारा', namaste: '🙏 नमस्ते', scared: '😱 डरकर काँपना', jump: '🤸 कूदना', none: '— स्थिर' };
  const VISEMES = 'ABCDEFGHX';
  const HAIRSTYLES = { short: 'छोटे बाल', side: 'माँग वाले', spiky: 'खड़े (बच्चा)', bald: 'गंजा (किनारे बाल)', braid: 'चोटी', bun: 'जूड़ा', twotails: 'दो चोटी', long: 'खुले लंबे', none: 'कोई नहीं' };
  const OUTFITS = { kurta_dhoti: 'कुर्ता-धोती', kurta_pajama: 'कुर्ता-पजामा', shirt_pant: 'शर्ट-पैंट', school: 'स्कूल ड्रेस', vest_lungi: 'बनियान-लुंगी', saree: 'साड़ी', frock: 'फ़्रॉक', salwar: 'सलवार-कुर्ता' };
  const KINDS = { human: '🧑 इंसान', ghost: '👻 भूत (चादर)', dog: '🐕 कुत्ता', cat: '🐈 बिल्ली', cow: '🐄 गाय' };
  const BODIES = { man: 'आदमी', woman: 'औरत', child: 'बच्चा', elder: 'बुज़ुर्ग' };

  // ---------- presets (all original designs) ----------
  const PRESETS = {
    kisan: { label: '👳 किसान (कुर्ता-धोती)', kind: 'human', body: 'man', skin: SKIN[4], hair: { style: 'short', color: HAIR[0] }, outfit: { style: 'kurta_dhoti', top: '#f4f1e6', bottom: '#fbfaf3', accent: '#c0392b' }, acc: { turban: '#e67e22', mustache: 'thick' } },
    dada: { label: '👴 दादा जी', kind: 'human', body: 'elder', skin: SKIN[3], hair: { style: 'bald', color: HAIR[4] }, outfit: { style: 'kurta_dhoti', top: '#fffdf5', bottom: '#fffdf5', accent: '#8d6e63' }, acc: { glasses: true, mustache: 'white', stick: true, tilak: true } },
    dadi: { label: '👵 दादी माँ', kind: 'human', body: 'elder', fem: true, skin: SKIN[3], hair: { style: 'bun', color: HAIR[4] }, outfit: { style: 'saree', top: '#f5f0e1', bottom: '#f5f0e1', accent: '#8e44ad' }, acc: { glasses: true, bindi: true, stick: true } },
    mahila: { label: '👩 गाँव की महिला (साड़ी)', kind: 'human', body: 'woman', fem: true, skin: SKIN[3], hair: { style: 'braid', color: HAIR[0] }, outfit: { style: 'saree', top: '#e91e63', bottom: '#e91e63', accent: '#ffc107' }, acc: { bindi: true, earrings: true, nosering: true } },
    ladka: { label: '👦 बच्चा (स्कूल)', kind: 'human', body: 'child', skin: SKIN[2], hair: { style: 'spiky', color: HAIR[0] }, outfit: { style: 'school', top: '#ffffff', bottom: '#1e3a8a', accent: '#c62828' }, acc: { bag: true } },
    ladki: { label: '👧 बच्ची (फ़्रॉक)', kind: 'human', body: 'child', fem: true, skin: SKIN[2], hair: { style: 'twotails', color: HAIR[0] }, outfit: { style: 'frock', top: '#ff7043', bottom: '#ff7043', accent: '#ffeb3b' }, acc: { bindi: true } },
    masterji: { label: '👨‍🏫 मास्टर जी', kind: 'human', body: 'man', skin: SKIN[3], hair: { style: 'side', color: HAIR[0] }, outfit: { style: 'shirt_pant', top: '#90caf9', bottom: '#5d4037', accent: '#3e2723' }, acc: { glasses: true, mustache: 'thin', book: true } },
    dukandar: { label: '🧔 दुकानदार / लाला', kind: 'human', body: 'man', belly: true, skin: SKIN[2], hair: { style: 'bald', color: HAIR[1] }, outfit: { style: 'vest_lungi', top: '#ffffff', bottom: '#2e7d32', accent: '#1b5e20' }, acc: { mustache: 'thick', cap: true, tilak: true } },
    chudail: { label: '🧟‍♀️ चुड़ैल (उल्टे पैर)', kind: 'human', body: 'woman', fem: true, horror: true, skin: '#c8d6c0', hair: { style: 'long', color: '#0b0b0b' }, outfit: { style: 'saree', top: '#e8e6df', bottom: '#e8e6df', accent: '#7a0000' }, acc: {} },
    bhoot: { label: '👻 भूत (चादर)', kind: 'ghost', skin: '#f4f6ff', outfit: { top: '#f4f6ff' } },
    kutta: { label: '🐕 कुत्ता (शेरू)', kind: 'dog', size: 0.85, skin: '#b5783f', outfit: { accent: '#5d3a1a' } },
    billi: { label: '🐈 बिल्ली', kind: 'cat', size: 0.9, skin: '#9e9e9e', outfit: { accent: '#616161' } },
    gaay: { label: '🐄 गाय', kind: 'cow', skin: '#fbf7ef', outfit: { accent: '#5d4037' } },
  };
  function fromPreset(key, over) { const p = JSON.parse(JSON.stringify(PRESETS[key] || PRESETS.kisan)); delete p.label; p.preset = key; return normalize(Object.assign(p, over || {})); }
  function normalize(s) {
    s = s || {}; const d = PRESETS.kisan;
    return { kind: s.kind || 'human', preset: s.preset || '', body: s.body || 'man', fem: !!s.fem, belly: !!s.belly, horror: !!s.horror,
      skin: s.skin || d.skin, hair: { ...d.hair, ...(s.hair || {}) }, outfit: { ...d.outfit, ...(s.outfit || {}) },
      acc: { ...(s.acc || {}) }, eye: s.eye || '#2b1a10', size: s.size || 1, wide: s.wide || 1, head: s.head || 1, voice: s.voice || null };
  }

  // Auto design from a cast name + look text (Hindi/English words). Colours vary by name so cast members differ.
  function autoSpec(name, look) {
    const s = (name || '') + ' ' + (look || ''), h = strHash(name || look || 'x');
    const has = re => re.test(s);
    let key = 'kisan';
    if (has(/चुड़ैल|चुडैल|डायन|chudail|witch/i)) key = 'chudail';
    else if (has(/भूत|प्रेत|आत्मा|ghost|spirit|पिशाच/i)) key = 'bhoot';
    else if (has(/कुत्त|शेरू|मोती|डॉगी|dog|puppy/i)) key = 'kutta';
    else if (has(/बिल्ली|मिनी|cat|kitten/i)) key = 'billi';
    else if (has(/गाय|गैया|बछ|cow|calf/i)) key = 'gaay';
    else if (has(/दादी|नानी|बुढ़िया|बूढ़ी|grandma|old woman/i)) key = 'dadi';
    else if (has(/दादा|नाना|बाबा|बूढ़ा|बुज़ुर्ग|बुजुर्ग|grandpa|old man|elder/i)) key = 'dada';
    else if (has(/मास्टर|शिक्षक|टीचर|गुरु ?जी|प्रिंसिपल|teacher|master/i)) key = 'masterji';
    else if (has(/दुकान|हलवाई|सेठ|लाला|व्यापारी|बनिया|shop|merchant/i)) key = 'dukandar';
    else if (has(/लड़की|बिटिया|बेटी|गुड़िया|छोटी|girl|daughter/i)) key = 'ladki';
    else if (has(/बच्च|लड़का|बेटा|छोटू|मुन्ना|पप्पू|चिंटू|गोलू|बबलू|boy|son|kid|child/i)) key = 'ladka';
    else if (has(/माँ|मां|औरत|महिला|पत्नी|बहू|रानी|दीदी|चाची|काकी|मौसी|बुआ|ताई|woman|mother|wife|lady|queen/i)
      || /^(सीता|गीता|राधा|लक्ष्मी|सरिता|सुनीता|कमला|शांति|पार्वती|मीना|रीना|पूजा|प्रिया|अनीता|सावित्री|गंगा|कविता|ममता|उषा|आशा|निर्मला|रेखा|सुमन)/.test((name || '').trim())) key = 'mahila';
    const sp = fromPreset(key);
    if (sp.kind === 'human' && !sp.horror) { // vary by name
      sp.skin = SKIN[[1, 2, 3, 4, 5][h % 5]];
      const tops = ['#f4f1e6', '#ffe082', '#90caf9', '#a5d6a7', '#ffab91', '#ce93d8', '#80deea', '#fff59d'];
      if (key === 'kisan') { sp.outfit.top = tops[h % tops.length]; sp.acc.turban = ['#e67e22', '#c0392b', '#f1c40f', '#ffffff', '#16a085'][h % 5]; if (h % 3 === 0) sp.acc.turban = null; }
      if (key === 'mahila') { const c = ['#e91e63', '#3f51b5', '#009688', '#ff5722', '#9c27b0', '#4caf50'][h % 6]; sp.outfit.top = sp.outfit.bottom = c; sp.outfit.accent = ['#ffc107', '#ffeb3b', '#ff9800'][h % 3]; }
      if (key === 'ladka') sp.outfit.top = ['#ffffff', '#ffeb3b', '#81d4fa'][h % 3];
      if (key === 'ladki') sp.outfit.top = sp.outfit.bottom = ['#ff7043', '#ec407a', '#7e57c2', '#26a69a'][h % 4];
      if (/पगड़ी|turban|साफ़ा|साफा/i.test(s)) sp.acc.turban = sp.acc.turban || '#e67e22';
      if (/चश्म|glasses/i.test(s)) sp.acc.glasses = true;
      if (/मूँछ|मूंछ|mustache/i.test(s)) sp.acc.mustache = sp.acc.mustache || 'thick';
      if (/दाढ़ी|beard/i.test(s)) sp.acc.beard = true;
      if (/लाठी|छड़ी|stick/i.test(s)) sp.acc.stick = true;
    }
    if (key === 'kutta') sp.skin = ['#b5783f', '#f5deb3', '#3e2723', '#e0e0e0'][h % 4];
    if (key === 'billi') sp.skin = ['#9e9e9e', '#ff9800', '#212121', '#f5f5f5'][h % 4];
    sp.voice = defaultVoice(sp);
    return sp;
  }
  // Edge-TTS Hindi voice per character (server render). pitch/rate tweak makes kids/elders/ghosts sound different.
  function defaultVoice(sp) {
    const fem = sp.fem || sp.kind === 'cat';
    const v = { name: fem ? 'hi-IN-SwaraNeural' : 'hi-IN-MadhurNeural', pitch: '+0Hz', rate: '+0%' };
    if (sp.body === 'child') { v.pitch = '+45Hz'; v.rate = '+8%'; if (!fem) v.name = 'hi-IN-SwaraNeural'; }
    if (sp.body === 'elder') { v.pitch = '-12Hz'; v.rate = '-10%'; }
    if (sp.horror || sp.kind === 'ghost') { v.pitch = '-30Hz'; v.rate = '-15%'; }
    if (sp.kind === 'dog' || sp.kind === 'cow') { v.pitch = '-20Hz'; }
    return v;
  }

  // ---------- body geometry ----------
  function geo(sp) {
    const child = sp.body === 'child', fem = sp.fem;
    const g = child
      ? { hr: 16.5, headY: -82, neck: -66, shY: -62, shX: 9.5, hipY: -36, hipX: 5, thigh: 17.5, shin: 16, ua: 13.5, fa: 12.5, armW: 6, legW: 7, torsoW: 22, hand: 3.6, foot: 5.5 }
      : { hr: 12.5, headY: -91, neck: -79, shY: -75, shX: fem ? 10.5 : 12, hipY: -44, hipX: 6, thigh: 22, shin: 20.5, ua: 17, fa: 15, armW: fem ? 5.6 : 6.4, legW: fem ? 6.8 : 7.6, torsoW: fem ? 22 : 26, hand: 3.6, foot: 6.5 };
    g.hr *= sp.head || 1; g.mul = (child ? 0.72 : fem ? 0.95 : sp.body === 'elder' ? 0.94 : 1) * (sp.size || 1);
    g.wide = sp.wide || 1; return g;
  }

  // two-bone IK: from joint S reach target T, bend = ±1. returns [a1, a2] (angles from straight-down, +x positive)
  function ik(S, T, l1, l2, bend) {
    const dx = T[0] - S[0], dy = T[1] - S[1], d = clamp(Math.hypot(dx, dy), 0.01, (l1 + l2) * 0.999);
    const th = Math.atan2(dx, dy), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const a1 = th + bend * al, E = [S[0] + l1 * sin(a1), S[1] + l1 * cos(a1)];
    const a2 = Math.atan2(T[0] - E[0], T[1] - E[1]) - a1; return [a1, a2];
  }

  // ---------- poses / actions (real limb animation) ----------
  function pose(sp, action, lt, g) {
    const P = { lean: 0, head: 0, dx: 0, lift: 0, arm: { b: [-0.1, 0.15], f: [0.1, 0.15] }, leg: { b: [-0.03, 0], f: [0.03, 0] }, breathe: 0, gesture: 0, sit: false, handsOpen: false };
    const breathe = sin(lt * 2 * PI / 3) * 0.5; P.breathe = breathe;
    if (sp.body === 'elder') P.lean = 0.1;
    switch (action) {
      case 'walk': case 'run': {
        const run = action === 'run', f = run ? 1.55 : 0.95, A = run ? 0.75 : 0.42, ph = lt * f * 2 * PI;
        const leg = p => [A * sin(p), -(run ? 1.35 : 0.85) * Math.max(0, cos(p)) - 0.08];
        P.leg.f = leg(ph); P.leg.b = leg(ph + PI);
        P.arm.f = [-A * 0.9 * sin(ph), run ? 1.6 : 0.35]; P.arm.b = [A * 0.9 * sin(ph), run ? 1.6 : 0.35];
        P.lean += run ? 0.16 : 0.04; P.head = run ? -0.08 : sin(ph * 2) * 0.02; break;
      }
      case 'sit': P.sit = true; P.leg.f = [1.45, -1.45]; P.leg.b = [1.38, -1.38]; P.arm.f = [0.55, -0.4]; P.arm.b = [0.45, -0.35]; P.head = sin(lt * 1.3) * 0.03; break;
      case 'talk': {
        const a = sin(lt * 4.1), b = sin(lt * 2.3 + 1);
        P.arm.f = [0.35 + 0.18 * b, 1.35 + 0.35 * a]; P.arm.b = [-0.15 + 0.06 * a, 0.25]; P.head = 0.05 * sin(lt * 3.3); P.gesture = 1; P.handsOpen = true; break;
      }
      case 'wave': P.arm.f = [PI - 0.55, 0.5 + 0.45 * sin(lt * 9)]; P.handsOpen = true; P.head = 0.05; break;
      case 'point': P.arm.f = [PI / 2 - 0.08, 0.05]; P.head = -0.05; break;
      case 'scared': {
        const sh = sin(lt * 60) * 0.03; P.dx = sin(lt * 55) * 0.6;
        P.arm.f = [1.9 + sh, 1.9]; P.arm.b = [-1.9 - sh, -1.9]; P.front = true; P.leg.f = [0.25, -0.5]; P.leg.b = [-0.25, -0.5]; P.head = -0.06 + sh; P.handsOpen = true; break;
      }
      case 'jump': { const p = (lt % 1.2) / 1.2, up = sin(PI * clamp((p - 0.15) * 1.6, 0, 1)); P.lift = up * 26; const crouch = p < 0.15 ? sin(p / 0.15 * PI) : 0;
        P.leg.f = [0.25 * crouch + 0.15 * up, -0.6 * crouch - 0.5 * up]; P.leg.b = [-0.25 * crouch + 0.1 * up, -0.6 * crouch - 0.6 * up]; P.arm.f = [up * 2.6, 0.3]; P.arm.b = [-up * 2.6, -0.3]; break; }
      case 'namaste': P.namaste = true; P.front = true; P.head = 0.08 * Math.max(0, sin(lt * 1.6)); P.lean += 0.04 * Math.max(0, sin(lt * 1.6)); break;
      case 'none': break;
      default: P.arm.f = [0.1 + 0.03 * breathe, 0.15]; P.arm.b = [-0.1 - 0.03 * breathe, 0.15]; P.head = 0.02 * sin(lt * 0.9);
    }
    return P;
  }

  // ---------- visemes ----------
  // Rhubarb mouth shapes: A closed (M,B,P) · B slightly open, teeth (K,S,T) · C open (EH) · D wide (AA) · E round (AO) · F pucker (OO,W) · G F/V · H L · X rest
  const MOUTH = { X: [0.0, 0.46, 0], A: [0.0, 0.4, 0], B: [0.16, 0.5, 0], C: [0.34, 0.54, 0], D: [0.58, 0.6, 0], E: [0.4, 0.38, 0.5], F: [0.22, 0.24, 1], G: [0.14, 0.46, 0], H: [0.4, 0.48, 0] };
  function visemeAt(cues, t) { // cues: [[t, 'A'], …] sorted
    if (!cues || !cues.length || t < cues[0][0]) return 'X';
    let lo = 0, hi = cues.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cues[m][0] <= t) lo = m; else hi = m - 1; }
    return cues[lo][1];
  }
  function procViseme(t, seed) { // talking without audio: pseudo-random syllables ~7/s
    const k = Math.floor(t * 7.5), r = hash(k * 3.1 + seed);
    if (hash(k * 0.37 + seed * 2) < 0.12) return 'A';
    return 'BCDCEBFHCD'[Math.floor(r * 10)];
  }
  function blinkAt(t, seed) { // eyelid openness 0..1
    const per = 2.8 + hash(seed) * 2, ph = (t + hash(seed + 1) * per) % per;
    if (ph < 0.14) return Math.abs(ph - 0.07) / 0.07; return 1;
  }

  // ---------- drawing helpers ----------
  function limb(c, A, B, w, col, ol, olc) { c.lineCap = 'round'; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.strokeStyle = olc; c.lineWidth = w + ol * 2; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  function seg2(c, A, B, C, w, col, ol, olc) { c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.strokeStyle = olc; c.lineWidth = w + ol * 2; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  function blob(c, x, y, rx, ry, col, ol, olc, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, 2 * PI); c.fillStyle = col; c.fill(); if (ol) { c.lineWidth = ol; c.strokeStyle = olc; c.stroke(); } }
  function fillPath(c, pts, col, ol, olc, close = true) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) c.quadraticCurveTo(p[0], p[1], p[2], p[3]); else c.lineTo(p[0], p[1]); } if (close) c.closePath(); if (col) { c.fillStyle = col; c.fill(); } if (ol) { c.lineWidth = ol; c.strokeStyle = olc; c.lineJoin = 'round'; c.stroke(); } }
  const chain = (S, a, l1, l2) => { const E = [S[0] + l1 * sin(a[0]), S[1] + l1 * cos(a[0])]; return [S, E, [E[0] + l2 * sin(a[0] + a[1]), E[1] + l2 * cos(a[0] + a[1])]]; };

  // ---------- head ----------
  function drawHead(c, sp, g, o) {
    const hr = g.hr, cx = 0, cy = 0, ox = hr * 0.17, OL = o.OL, olc = o.olc, skin = sp.skin, hc = sp.hair.color, ex = o.expr;
    const st = sp.hair.style;
    // back hair layers
    if (st === 'braid') { for (let i = 0; i < 5; i++) blob(c, -hr * 0.75 - i * 0.3, hr * (0.6 + i * 0.42), hr * 0.24, hr * 0.26, hc, OL * 0.8, olc); blob(c, -hr * 0.95, hr * 2.7, hr * 0.12, hr * 0.12, '#e53935', 0); }
    if (st === 'bun') blob(c, -hr * 0.82, -hr * 0.55, hr * 0.42, hr * 0.4, hc, OL, olc);
    if (st === 'twotails') { [-1, 1].forEach(s => { blob(c, s * hr * 1.0, hr * 0.55, hr * 0.22, hr * 0.5, hc, OL, olc, s * 0.25); blob(c, s * hr * 0.92, hr * 0.05, hr * 0.12, hr * 0.12, sp.outfit.accent || '#e53935', OL * 0.6, olc); }); }
    // ears
    [-1, 1].forEach(s => { blob(c, s * hr * 0.92 + ox * 0.3, hr * 0.05, hr * 0.17, hr * 0.25, skin, OL, olc); if (sp.acc.earrings) blob(c, s * hr * 0.92 + ox * 0.3, hr * 0.38, hr * 0.08, hr * 0.08, '#ffc107', OL * 0.5, olc); });
    // face
    const fg = c.createLinearGradient(0, -hr, 0, hr); fg.addColorStop(0, shade(skin, 0.06)); fg.addColorStop(1, shade(skin, -0.06));
    c.beginPath(); c.ellipse(cx, cy, hr * 0.93, hr * 1.04, 0, 0, 2 * PI); c.fillStyle = fg; c.fill(); c.lineWidth = OL; c.strokeStyle = olc; c.stroke();
    if (sp.horror) { c.fillStyle = 'rgba(60,90,60,0.18)'; c.beginPath(); c.ellipse(ox, hr * 0.15, hr * 0.7, hr * 0.5, 0, 0, 2 * PI); c.fill(); }
    // cheeks
    if ((sp.fem || sp.body === 'child' || ex === 'happy') && !sp.horror) { c.fillStyle = 'rgba(255,105,120,0.28)'; [-1, 1].forEach(s => { c.beginPath(); c.ellipse(ox + s * hr * 0.5, hr * 0.32, hr * 0.17, hr * 0.11, 0, 0, 2 * PI); c.fill(); }); }
    // front hair
    if (st === 'short' || st === 'side' || st === 'braid' || st === 'bun' || st === 'twotails' || st === 'long') {
      const part = st === 'side' ? hr * 0.35 : 0;
      fillPath(c, [[-hr * 0.95, hr * 0.05], [-hr * 1.02, -hr * 1.05, part - hr * 0.1, -hr * 1.1], [hr * 1.1, -hr * 0.95, hr * 0.94, hr * 0.0], [hr * 0.85, -hr * 0.45], [part + hr * 0.2, -hr * 0.62, part - hr * 0.15, -hr * 0.6], [-hr * 0.6, -hr * 0.55, -hr * 0.82, -hr * 0.1]], hc, OL, olc);
      if (st === 'long' && sp.horror) fillPath(c, [[-hr * 0.9, -hr * 0.5], [-hr * 0.2, hr * 0.2, -hr * 0.55, hr * 1.4], [-hr * 0.1, -hr * 0.3, hr * 0.1, -hr * 0.6]], hc, 0);
      if (st === 'side') { c.strokeStyle = shade(hc, 0.25); c.lineWidth = OL * 0.6; c.beginPath(); c.moveTo(part - hr * 0.05, -hr * 1.0); c.quadraticCurveTo(part + hr * 0.2, -hr * 0.8, part - hr * 0.1, -hr * 0.62); c.stroke(); }
      if (st === 'braid' || st === 'bun' || st === 'twotails') { c.strokeStyle = '#d32f2f'; c.lineWidth = OL * 0.8; c.beginPath(); c.moveTo(0, -hr * 1.03); c.lineTo(hr * 0.05, -hr * 0.62); c.stroke(); } // sindoor/parting line
    } else if (st === 'spiky') {
      const pts = [[-hr * 0.96, hr * 0.05], [-hr * 1.05, -hr * 0.6]];
      for (let i = 0; i <= 6; i++) { const a = PI * 1.08 + i / 6 * PI * 0.84, r = i % 2 ? hr * 1.12 : hr * 1.3; pts.push([cos(a) * r, sin(a) * r * 0.98 - hr * 0.02]); }
      pts.push([hr * 1.0, -hr * 0.55], [hr * 0.95, hr * 0.0], [hr * 0.82, -hr * 0.42], [hr * 0.55, -hr * 0.62], [hr * 0.35, -hr * 0.45], [hr * 0.1, -hr * 0.66], [-hr * 0.15, -hr * 0.48], [-hr * 0.4, -hr * 0.68], [-hr * 0.62, -hr * 0.45], [-hr * 0.85, -hr * 0.5]);
      fillPath(c, pts, hc, OL, olc);
    } else if (st === 'bald') {
      [-1, 1].forEach(s => fillPath(c, [[s * hr * 0.93, -hr * 0.35], [s * hr * 1.08, hr * 0.0, s * hr * 0.9, hr * 0.35], [s * hr * 0.78, hr * 0.05]], hc, OL * 0.7, olc));
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = OL; c.beginPath(); c.arc(-hr * 0.2, -hr * 0.45, hr * 0.35, PI * 1.2, PI * 1.6); c.stroke();
    }
    // brows
    const bs = { neutral: [0, 0], happy: [-0.08, 0.1], sad: [0.12, -0.28], angry: [-0.05, 0.38], scared: [-0.22, -0.3], surprised: [-0.3, 0] }[ex] || [0, 0];
    const eyeY = -hr * 0.04, eyeDX = hr * 0.36;
    c.strokeStyle = sp.horror ? '#111' : (st === 'bald' || sp.hair.color === HAIR[4] ? shade(hc, -0.2) : hc); c.lineCap = 'round'; c.lineWidth = hr * 0.11;
    [-1, 1].forEach(s => { const x0 = ox + s * eyeDX, y = eyeY - hr * 0.36 + bs[0] * hr; c.beginPath(); c.moveTo(x0 - s * hr * 0.16, y + bs[1] * hr * 0.5); c.quadraticCurveTo(x0, y - hr * 0.06, x0 + s * hr * 0.2, y - bs[1] * hr * 0.2); c.stroke(); });
    // eyes
    const wide = ex === 'scared' || ex === 'surprised' ? 1.25 : ex === 'happy' ? 0.85 : 1;
    const open = o.blink * (ex === 'angry' ? 0.75 : 1);
    [-1, 1].forEach(s => {
      const x = ox + s * eyeDX, ew = hr * 0.19 * (s > 0 ? 1.06 : 0.94), eh = hr * 0.25 * wide;
      if (open < 0.15 || (ex === 'happy' && o.blink > 0.5 && false)) { c.strokeStyle = olc; c.lineWidth = OL * 1.2; c.beginPath(); c.moveTo(x - ew, eyeY); c.quadraticCurveTo(x, eyeY + eh * 0.5, x + ew, eyeY); c.stroke(); return; }
      blob(c, x, eyeY, ew, eh * open, sp.horror ? '#fff2f2' : '#ffffff', OL * 0.8, olc);
      c.save(); c.beginPath(); c.ellipse(x, eyeY, ew, eh * open, 0, 0, 2 * PI); c.clip();
      const pr = hr * (ex === 'scared' ? 0.08 : 0.115), look = hr * 0.05 + (o.look || 0) * hr * 0.06;
      blob(c, x + look, eyeY + hr * 0.02, pr * 1.1, pr * 1.25, sp.horror ? '#c00000' : sp.eye, 0);
      blob(c, x + look, eyeY + hr * 0.02, pr * 0.55, pr * 0.62, '#000', 0);
      blob(c, x + look + pr * 0.4, eyeY - pr * 0.45, pr * 0.32, pr * 0.32, '#fff', 0);
      if (ex === 'happy') { c.fillStyle = skin; c.beginPath(); c.ellipse(x, eyeY + eh * 1.05, ew * 1.4, eh * 0.65, 0, 0, 2 * PI); c.fill(); }
      if (ex === 'angry') { c.fillStyle = skin; c.beginPath(); c.moveTo(x - ew * 1.3, eyeY - eh * 1.3); c.lineTo(x + ew * 1.3, eyeY - eh * 1.3); c.lineTo(x + s * -ew * 1.3, eyeY - eh * 0.2); c.closePath(); c.fill(); }
      c.restore();
    });
    if (sp.acc.glasses) { c.strokeStyle = '#3e2723'; c.lineWidth = OL * 0.9; [-1, 1].forEach(s => { c.beginPath(); c.arc(ox + s * eyeDX, eyeY, hr * 0.27, 0, 2 * PI); c.stroke(); }); c.beginPath(); c.moveTo(ox - eyeDX + hr * 0.27, eyeY); c.quadraticCurveTo(ox, eyeY - hr * 0.1, ox + eyeDX - hr * 0.27, eyeY); c.stroke();
      c.fillStyle = 'rgba(200,230,255,0.18)'; [-1, 1].forEach(s => { c.beginPath(); c.arc(ox + s * eyeDX, eyeY, hr * 0.27, 0, 2 * PI); c.fill(); }); }
    // nose
    c.strokeStyle = shade(skin, -0.35); c.lineWidth = OL * 0.9; c.beginPath(); c.moveTo(ox + hr * 0.08, hr * 0.06); c.quadraticCurveTo(ox + hr * 0.24, hr * 0.26, ox + hr * 0.04, hr * 0.3); c.stroke();
    if (sp.acc.nosering) { c.strokeStyle = '#ffc107'; c.lineWidth = OL * 0.6; c.beginPath(); c.arc(ox + hr * 0.16, hr * 0.33, hr * 0.08, -0.5, 3.6); c.stroke(); }
    // mouth
    drawMouth(c, sp, g, o, ox, hr * (sp.acc.mustache && sp.acc.mustache !== 'thin' ? 0.7 : 0.6));
    // mustache / beard
    const mus = sp.acc.mustache;
    if (sp.acc.beard) fillPath(c, [[ox - hr * 0.72, hr * 0.15], [ox - hr * 0.6, hr * 1.25, ox, hr * 1.3], [ox + hr * 0.6, hr * 1.25, ox + hr * 0.75, hr * 0.15], [ox + hr * 0.5, hr * 0.75, ox, hr * 0.85], [ox - hr * 0.5, hr * 0.75, ox - hr * 0.72, hr * 0.15]], hc === HAIR[4] ? '#eeeeee' : hc, OL * 0.6, olc);
    if (mus) {
      const mc = mus === 'white' ? '#f2f2f2' : hc === HAIR[4] ? '#e0e0e0' : (sp.hair.style === 'bald' ? '#2b1d14' : hc), th = mus === 'thin' ? 0.45 : 1;
      [-1, 1].forEach(s => fillPath(c, [[ox, hr * 0.37], [ox + s * hr * 0.3, hr * (0.3 - 0.02 * th), ox + s * hr * 0.55, hr * 0.47], [ox + s * hr * (mus === 'thick' ? 0.72 : 0.6), hr * (mus === 'thick' ? 0.32 : 0.5)], [ox + s * hr * 0.4, hr * (0.42 + 0.14 * th), ox, hr * (0.4 + 0.08 * th)]], mc, OL * 0.6, olc));
    }
    // forehead marks
    if (sp.acc.bindi) blob(c, ox, -hr * 0.42, hr * 0.08, hr * 0.08, '#d50000', 0);
    if (sp.acc.tilak) { c.fillStyle = '#ff6d00'; c.fillRect(ox - hr * 0.05, -hr * 0.68, hr * 0.1, hr * 0.32); blob(c, ox, -hr * 0.4, hr * 0.06, hr * 0.06, '#d50000', 0); }
    // headwear
    if (sp.acc.turban) {
      const tc = sp.acc.turban, d2 = shade(tc, -0.25);
      fillPath(c, [[-hr * 1.04, -hr * 0.25], [-hr * 1.25, -hr * 1.35, 0, -hr * 1.42], [hr * 1.3, -hr * 1.38, hr * 1.04, -hr * 0.25], [0, -hr * 0.55, -hr * 1.04, -hr * 0.25]], tc, OL, olc);
      c.strokeStyle = d2; c.lineWidth = OL * 0.8; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-hr * 0.95, -hr * (0.45 + i * 0.28)); c.quadraticCurveTo(0, -hr * (0.95 + i * 0.22), hr * 0.98, -hr * (0.35 + i * 0.3)); c.stroke(); }
      fillPath(c, [[-hr * 0.9, -hr * 0.6], [-hr * 1.6, hr * 0.2, -hr * 1.35, hr * 0.9], [-hr * 1.05, hr * 0.3, -hr * 0.8, -hr * 0.2]], tc, OL, olc); // tail
    }
    if (sp.acc.cap) fillPath(c, [[-hr * 0.85, -hr * 0.62], [-hr * 0.7, -hr * 1.25], [hr * 0.75, -hr * 1.2], [hr * 0.88, -hr * 0.6], [0, -hr * 0.72, -hr * 0.85, -hr * 0.62]], '#fafafa', OL, olc);
    if (o.expr === 'scared' && !sp.horror) blob(c, ox + hr * 0.8, -hr * 0.55, hr * 0.09, hr * 0.15, '#b3e5fc', OL * 0.5, '#4fc3f7');
  }

  function drawMouth(c, sp, g, o, mx, my) {
    const hr = g.hr, OL = o.OL, olc = o.olc, ex = o.expr;
    let [op, w, rnd] = MOUTH[o.vis] || MOUTH.X;
    if (o.vis === 'X') { if (ex === 'surprised') { op = 0.3; w = 0.26; rnd = 1; } if (ex === 'scared') { op = 0.16; w = 0.38; } if (ex === 'angry') { op = 0.07; w = 0.42; } }
    if (sp.kind === 'human' && sp.horror && o.vis === 'X') { op = 0.08; w = 0.5; }
    const smile = { happy: 0.16, sad: -0.13, angry: -0.07, scared: -0.05, surprised: 0, neutral: 0.05 }[ex] ?? 0.05;
    const W = hr * w, Hh = hr * op, sy = smile * hr;
    if (op < 0.03) { c.strokeStyle = shade(sp.skin, -0.55); c.lineWidth = OL * (o.vis === 'A' ? 1.5 : 1.1); c.lineCap = 'round'; c.beginPath(); c.moveTo(mx - W / 2, my - sy); c.quadraticCurveTo(mx, my + sy * 1.4, mx + W / 2, my - sy); c.stroke(); return; }
    const top = my - Hh * 0.3, bot = my + Hh * 0.75;
    const path = () => { c.beginPath(); c.moveTo(mx - W / 2, my - sy * 0.7);
      if (rnd > 0) c.ellipse(mx, my + Hh * 0.2, W / 2, Hh * 0.6 + hr * 0.02, 0, PI, 3 * PI);
      else { c.quadraticCurveTo(mx, top - Hh * 0.35 + sy * 0.3, mx + W / 2, my - sy * 0.7); c.quadraticCurveTo(mx, bot + Hh * 0.35 + sy * 0.8, mx - W / 2, my - sy * 0.7); }
      c.closePath(); };
    path(); c.fillStyle = '#5b1414'; c.fill(); c.save(); path(); c.clip();
    const v = o.vis;
    if (v === 'B') { c.fillStyle = '#fbfbfb'; c.fillRect(mx - W, my - hr, W * 2, hr * 2); c.strokeStyle = '#bdbdbd'; c.lineWidth = OL * 0.5; c.beginPath(); c.moveTo(mx - W / 2, my + Hh * 0.18); c.lineTo(mx + W / 2, my + Hh * 0.18); c.stroke(); }
    else if (v === 'G') { c.fillStyle = '#fbfbfb'; c.fillRect(mx - W, my - hr, W * 2, hr + Hh * 0.25); }
    else if (v !== 'F' && v !== 'E') { c.fillStyle = '#fbfbfb'; c.fillRect(mx - W, my - hr, W * 2, hr - Hh * 0.05 + Math.min(Hh * 0.2, hr * 0.1)); }
    if (v === 'D' || v === 'C' || v === 'H') blob(c, mx + (v === 'H' ? 0 : W * 0.05), v === 'H' ? top + Hh * 0.45 : bot + Hh * 0.1, W * 0.3, Hh * 0.3, '#e57373', 0);
    c.restore(); path(); c.lineWidth = OL; c.strokeStyle = olc; c.stroke();
  }

  // ---------- human body ----------
  function drawHuman(c, sp, g, P, o) {
    const OL = o.OL, olc = o.olc, skin = sp.skin, of = sp.outfit, st = of.style, w = g.wide;
    const top = of.top, bot = of.bottom || top, acc = of.accent || shade(top, -0.3);
    const hips = { f: [g.hipX * w, g.hipY], b: [-g.hipX * w, g.hipY] }, shs = { f: [g.shX * w, g.shY], b: [-g.shX * w, g.shY] };
    // legs
    const L = {}; ['f', 'b'].forEach(k => { L[k] = chain(hips[k], P.leg[k], g.thigh, g.shin); });
    if (sp.horror && sp.kind === 'human') P.feetBack = true; // chudail: feet turned backwards
    // ground contact (lowest ankle touches y = -foot/2)
    let low = Math.max(L.f[2][1], L.b[2][1]); const ground = -g.foot * 0.45 - low;
    const lift = (P.lift || 0) + (sp.horror ? 6 + 2.5 * sin(o.t * 2) : 0);
    c.save(); c.translate(P.dx || 0, ground - lift);
    if (P.sit) { // stool / charpai seat under hips
      const sy = g.hipY + 4; c.fillStyle = '#8d5a2b'; c.strokeStyle = olc; c.lineWidth = OL;
      c.beginPath(); c.rect(-g.hipX * 3.2, sy, g.hipX * 6.4, 4); c.fill(); c.stroke();
      [-1, 1].forEach(s => { c.beginPath(); c.rect(s * g.hipX * 2.6 - 1.5, sy + 4, 3, -ground - sy - 4 + lift); c.fill(); c.stroke(); });
    }
    c.save(); c.translate(0, g.hipY); c.rotate(P.lean); c.translate(0, -g.hipY);
    // compute arms (IK overrides for namaste / hold stick)
    const A = {};
    ['f', 'b'].forEach(k => { A[k] = chain(shs[k], P.arm[k], g.ua, g.fa); });
    if (P.namaste) { const T = [g.hand * 0.2, g.shY + 11]; A.f = chain(shs.f, ik(shs.f, [T[0] + 0.5, T[1]], g.ua, g.fa, 1), g.ua, g.fa); A.b = chain(shs.b, ik(shs.b, [T[0] - 0.5, T[1]], g.ua, g.fa, -1), g.ua, g.fa); }
    c.restore();
    const legC = st === 'saree' ? skin : st === 'frock' || st === 'school' ? skin : bot;
    const sleeveC = st === 'vest_lungi' ? skin : top;
    const drawArm = k => {
      const [S, E, H] = A[k]; c.save(); c.translate(0, g.hipY); c.rotate(P.lean); c.translate(0, -g.hipY);
      const half = st === 'school' || st === 'frock' || (st === 'saree');
      if (half) { const M = [S[0] + (E[0] - S[0]) * 0.6, S[1] + (E[1] - S[1]) * 0.6]; seg2(c, M, E, H, g.armW * 0.9, skin, OL, olc); limb(c, S, M, g.armW * 1.15, st === 'saree' ? acc : top, OL, olc); }
      else seg2(c, S, E, H, g.armW, sleeveC, OL, olc);
      if (!half && st !== 'vest_lungi') { const dx = H[0] - E[0], dy = H[1] - E[1], l = Math.hypot(dx, dy); limb(c, [H[0] - dx / l * 2.2, H[1] - dy / l * 2.2], [H[0] - dx / l * 1.4, H[1] - dy / l * 1.4], g.armW * 1.05, shade(sleeveC, -0.12), OL * 0.5, olc); }
      blob(c, H[0], H[1], g.hand * (P.handsOpen ? 1.12 : 1), g.hand * (P.handsOpen ? 1.12 : 1), skin, OL, olc);
      if (k === 'f' && sp.acc.stick && !P.namaste) { c.strokeStyle = '#6d4c41'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(H[0] + 1, H[1] - 6); c.lineTo(H[0] + 5, -ground + lift + 0.5); c.stroke(); blob(c, H[0], H[1], g.hand, g.hand, skin, OL, olc); }
      if (k === 'b' && sp.acc.book && !P.namaste) { c.save(); c.translate(H[0], H[1]); c.rotate(-0.2); c.fillStyle = '#c62828'; c.fillRect(-4, -6, 8, 10); c.strokeStyle = olc; c.lineWidth = OL; c.strokeRect(-4, -6, 8, 10); c.fillStyle = '#fff'; c.fillRect(-3, -5, 1, 8); c.restore(); blob(c, H[0], H[1], g.hand, g.hand, skin, OL, olc); }
      c.restore();
    };
    const drawLeg = k => {
      const [Hp, K, An] = L[k];
      if (st === 'kurta_dhoti') { seg2(c, Hp, K, An, g.legW, skin, OL, olc); const M = [K[0] + (An[0] - K[0]) * 0.55, K[1] + (An[1] - K[1]) * 0.55]; seg2(c, Hp, K, M, g.legW * 1.7, bot, OL, olc); }
      else if (st === 'vest_lungi') { seg2(c, Hp, K, An, g.legW, skin, OL, olc); }
      else if (st === 'school') { seg2(c, Hp, K, An, g.legW * 0.92, skin, OL, olc); limb(c, Hp, [Hp[0] + (K[0] - Hp[0]) * 0.65, Hp[1] + (K[1] - Hp[1]) * 0.65], g.legW * 1.4, bot, OL, olc); limb(c, [K[0] + (An[0] - K[0]) * 0.7, K[1] + (An[1] - K[1]) * 0.7], An, g.legW * 0.95, '#fafafa', OL, olc); }
      else if (st === 'frock' || st === 'saree') seg2(c, Hp, K, An, g.legW * 0.9, skin, OL, olc);
      else seg2(c, Hp, K, An, g.legW * (st === 'salwar' ? 1.25 : 1), legC, OL, olc);
      // foot
      const dir = P.feetBack ? -1 : 1, shoe = st === 'shirt_pant' || st === 'school' ? '#222' : st === 'saree' || st === 'frock' ? '#b71c1c' : '#6d4c41';
      const fx = An[0] + dir * g.foot * 0.45, fy = An[1] + g.foot * 0.22;
      blob(c, fx, fy, g.foot * 0.85, g.foot * 0.42, P.sit ? shoe : shoe, OL, olc);
      if (st !== 'shirt_pant' && st !== 'school') blob(c, fx + dir * g.foot * 0.35, fy - g.foot * 0.08, g.foot * 0.38, g.foot * 0.26, skin, OL * 0.6, olc);
    };
    // back layer: back arm (except saree pallu behind), back leg
    // saree pallu hanging behind back shoulder
    if (st === 'saree') { c.save(); c.translate(0, g.hipY); c.rotate(P.lean); c.translate(0, -g.hipY); fillPath(c, [[shs.b[0], shs.b[1] - 2], [shs.b[0] - 9 - sin(o.t * 2) * 1.5, g.shY + 22, shs.b[0] - 7, g.hipY + 12], [shs.b[0] + 1, g.hipY + 8], [shs.b[0] + 3, g.shY + 6]], top, OL, olc); c.restore(); }
    if (!P.front) drawArm('b'); drawLeg('b'); drawLeg('f');
    // lower garments that cover both legs
    const lowY = Math.max(L.f[2][1], L.b[2][1]);
    if (st === 'saree' || st === 'frock' || st === 'vest_lungi' || st === 'kurta_dhoti') {
      const xs = [L.f[1][0], L.b[1][0], L.f[2][0], L.b[2][0]], x0 = Math.min(...xs), x1 = Math.max(...xs);
      if (st === 'saree') {
        const yb = P.sit ? Math.max(L.f[1][1], L.b[1][1]) + 14 : lowY - 1.5, top0 = g.hipY - 4, wd = g.torsoW * 0.5 * w;
        fillPath(c, [[-wd, top0], [wd, top0], [x1 + 5, yb], [x0 - 5, yb]], bot, OL, olc);
        c.fillStyle = acc; c.beginPath(); c.moveTo(x0 - 5, yb); c.lineTo(x1 + 5, yb); c.lineTo(x1 + 4.6, yb - 3.2); c.lineTo(x0 - 4.6, yb - 3.2); c.closePath(); c.fill();
        c.strokeStyle = shade(bot, -0.2); c.lineWidth = OL * 0.7; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 3, top0 + 2); c.lineTo(i * 4 + (x0 + x1) * 0.15, yb - 4); c.stroke(); }
      } else if (st === 'frock') {
        const yb = g.hipY + g.thigh * 0.85, wd = g.torsoW * 0.5 * w; fillPath(c, [[-wd * 0.9, g.hipY - 6], [wd * 0.9, g.hipY - 6], [Math.max(x1, wd) + 6, yb], [Math.min(x0, -wd) - 6, yb]], bot, OL, olc);
        c.fillStyle = acc; c.fillRect(Math.min(x0, -wd) - 5.5, yb - 2.5, (Math.max(x1, wd) - Math.min(x0, -wd)) + 11, 2.5);
      } else if (st === 'vest_lungi') {
        const yb = (P.sit ? g.hipY + 10 : g.hipY + g.thigh + g.shin * 0.55), wd = g.torsoW * 0.52 * w; fillPath(c, [[-wd, g.hipY - 3], [wd, g.hipY - 3], [x1 + 4, yb], [x0 - 4, yb]], bot, OL, olc);
        c.strokeStyle = acc; c.lineWidth = 1; for (let y = g.hipY; y < yb; y += 4.5) { c.beginPath(); c.moveTo(-wd - 2, y); c.lineTo(wd + 2, y); c.stroke(); } for (let x = -wd; x < wd + 3; x += 4.5) { c.beginPath(); c.moveTo(x, g.hipY - 2); c.lineTo(x + (x0 + x1) * 0.1, yb - 1); c.stroke(); }
      } else { // dhoti centre pleat
        fillPath(c, [[-4, g.hipY - 2], [4, g.hipY - 2], [(L.f[1][0] + L.b[1][0]) / 2 + 3, (L.f[1][1] + L.b[1][1]) / 2 + 3], [(L.f[1][0] + L.b[1][0]) / 2 - 3, (L.f[1][1] + L.b[1][1]) / 2 + 3]], bot, OL * 0.8, olc);
      }
    }
    // torso (leaning)
    c.save(); c.translate(0, g.hipY); c.rotate(P.lean); c.translate(0, -g.hipY);
    if (sp.hair.style === 'long') { const hr = g.hr; c.save(); c.translate(0, g.neck); c.rotate(P.head); c.translate(0, g.headY - g.neck);
      fillPath(c, [[-hr * 1.02, -hr * 0.3], [-hr * 1.35 + sin(o.t * 1.7) * 0.8, hr * 3.1], [hr * 1.3, hr * 3.1], [hr * 1.02, -hr * 0.3], [0, -hr * 1.35, -hr * 1.02, -hr * 0.3]], sp.hair.color, OL, olc); c.restore(); }
    const tw = g.torsoW * w * 0.5, br = 1 + P.breathe * 0.012, nY = g.neck;
    limb(c, [0, nY - 4], [0, g.shY + 3], g.hr * 0.42, skin, OL, olc); // neck
    let hem = st === 'kurta_dhoti' || st === 'kurta_pajama' ? g.hipY + 14 : st === 'salwar' ? g.hipY + 18 : st === 'saree' || st === 'frock' ? g.hipY - 2 : g.hipY + 2;
    if (P.sit && hem > g.hipY + 4) hem = g.hipY + 6;
    const bw = sp.belly ? tw * 1.25 : tw;
    c.save(); c.translate(0, g.shY); c.scale(1, br); c.translate(0, -g.shY);
    const torso = [[-tw, g.shY], [0, g.shY - 3, tw, g.shY], [bw + 1, (g.shY + hem) / 2 + 3, tw * 1.02 + 2, hem], [0, hem + 1.5, -tw * 1.02 - 2, hem], [-bw - 1, (g.shY + hem) / 2 + 3, -tw, g.shY]];
    if (st === 'saree') { // blouse + pallu across chest
      fillPath(c, torso, skin, OL, olc);
      fillPath(c, [[-tw, g.shY], [tw, g.shY], [tw, g.shY + 13], [-tw, g.shY + 13]], acc, OL, olc);
      fillPath(c, [[-tw - 1, g.shY - 1], [-tw * 0.2, g.shY - 2], [tw * 1.05, hem - 6], [tw * 1.05, hem + 1], [-tw * 0.1, hem + 1], [-tw - 1, g.shY + 6]], top, OL, olc);
      c.strokeStyle = acc; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-tw * 0.2, g.shY - 1); c.lineTo(tw * 1.05, hem - 5); c.stroke();
    } else {
      fillPath(c, torso, top, OL, olc);
      c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.07)'; c.fillRect(tw * 0.35, g.shY - 5, tw, hem - g.shY + 8); c.restore();
      if (st === 'kurta_dhoti' || st === 'kurta_pajama' || st === 'salwar') { c.strokeStyle = shade(top, -0.3); c.lineWidth = OL * 0.8; c.beginPath(); c.moveTo(0, g.shY - 1); c.lineTo(0, g.shY + 14); c.stroke(); [3, 7, 11].forEach(y => blob(c, 1.2, g.shY + y, 0.9, 0.9, acc, 0)); }
      if (st === 'shirt_pant') { c.fillStyle = shade(top, -0.15); c.beginPath(); c.moveTo(-4, g.shY - 1); c.lineTo(0, g.shY + 5); c.lineTo(4, g.shY - 1); c.fill(); c.fillStyle = acc; c.fillRect(-tw - 1.5, hem - 3, tw * 2 + 3, 3); [5, 11, 17, 23].forEach(y => blob(c, 0.6, g.shY + y, 0.7, 0.7, '#fff', 0.3, olc)); }
      if (st === 'school') { fillPath(c, [[-1.6, g.shY + 1], [1.6, g.shY + 1], [2.2, g.shY + 14], [0, g.shY + 17], [-2.2, g.shY + 14]], acc, OL * 0.6, olc); if (sp.acc.bag) { c.strokeStyle = '#4e342e'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-tw * 0.6, g.shY); c.lineTo(tw * 0.8, hem - 2); c.stroke(); } }
      if (st === 'vest_lungi') { fillPath(c, [[-tw * 0.45, g.shY - 1], [0, g.shY + 9, tw * 0.45, g.shY - 1]], skin, 0, olc, false); c.strokeStyle = olc; c.lineWidth = OL * 0.6; c.beginPath(); c.moveTo(-tw * 0.45, g.shY - 1); c.quadraticCurveTo(0, g.shY + 9, tw * 0.45, g.shY - 1); c.stroke(); }
      if (st === 'frock') { c.fillStyle = acc; c.fillRect(-tw - 1, hem - 3, tw * 2 + 2, 2.5); }
    }
    c.restore();
    if (sp.acc.shawl) fillPath(c, [[-tw - 1, g.shY - 1], [tw + 1, g.shY - 1], [tw + 2, g.shY + 10], [-tw - 2, g.shY + 10]], sp.acc.shawl, OL, olc);
    // head
    c.save(); c.translate(0, g.neck); c.rotate(P.head); c.translate(0, g.headY - g.neck);
    drawHead(c, sp, g, o); c.restore();
    c.restore();
    if (P.front) drawArm('b');
    drawArm('f');
    c.restore();
  }

  // ---------- ghost (sheet) ----------
  function drawGhost(c, sp, o, lt) {
    const fl = 8 + sin(lt * 2.2) * 4, OL = o.OL; c.save(); c.translate(0, -fl);
    const gr = c.createRadialGradient(0, -50, 5, 0, -50, 75); gr.addColorStop(0, 'rgba(190,220,255,0.35)'); gr.addColorStop(1, 'rgba(190,220,255,0)'); c.fillStyle = gr; c.fillRect(-80, -130, 160, 160);
    const pts = [[-24, -40], [-26, -95, 0, -98], [26, -95, 24, -40]];
    for (let i = 0; i <= 6; i++) { const x = 24 - i * 8, y = (i % 2 ? -4 : 2) + sin(lt * 4 + i) * 2.5; pts.push([x, y]); }
    fillPath(c, pts, sp.skin || '#f4f6ff', OL, '#5c6b80');
    [-1, 1].forEach(s => { const a = s > 0 ? 0.4 + sin(lt * 5) * 0.3 : -0.4; fillPath(c, [[s * 22, -62], [s * (36 + 5 * cos(a)), -62 + 14 * sin(a), s * 30, -44], [s * 21, -48]], sp.skin || '#f4f6ff', OL, '#5c6b80'); });
    const bl = o.blink; [-1, 1].forEach(s => blob(c, 3 + s * 8, -70, 4.2, 6.5 * Math.max(0.15, bl), '#111', 0));
    const [op, w] = MOUTH[o.vis] || MOUTH.X; blob(c, 4, -55, 3 + w * 4, 2 + op * 14 + (o.vis === 'X' ? 2 : 0), '#111', 0);
    c.restore();
  }

  // ---------- animals (side view) ----------
  function drawAnimal(c, sp, P, o, action, lt) {
    const OL = o.OL, olc = o.olc, col = sp.skin, dk = sp.outfit?.accent || shade(col, -0.35), kind = sp.kind;
    const S = kind === 'cow' ? { bx: 26, by: -50, brx: 30, bry: 15, leg: 30, lw: 7, hx: 34, hy: -68, hr: 10 } : kind === 'cat' ? { bx: 0, by: -16, brx: 12, bry: 6.5, leg: 10, lw: 3.6, hx: 13, hy: -27, hr: 7 } : { bx: 0, by: -24, brx: 16, bry: 8.5, leg: 15, lw: 5, hx: 18, hy: -38, hr: 8.5 };
    if (kind === 'cow') { S.bx = 0; S.hx = 32; }
    const moving = action === 'walk' || action === 'run', f = action === 'run' ? 2.4 : 1.4, A = moving ? (action === 'run' ? 0.7 : 0.38) : 0, ph = lt * f * 2 * PI;
    const sitting = action === 'sit', bob = moving ? -Math.abs(sin(ph)) * (action === 'run' ? 3 : 1.2) : 0, jump = action === 'jump' ? Math.max(0, sin((lt % 1.2) / 1.2 * PI)) * 18 : 0;
    c.save(); c.translate(0, bob - jump);
    const legs = [[-S.brx * 0.7, 0], [S.brx * 0.65, PI], [-S.brx * 0.55, PI + 0.4], [S.brx * 0.8, 0.4]];
    const legDraw = (i, back) => { const [lx, p0] = legs[i]; const a = A * sin(ph + p0), top = [S.bx + lx, S.by + S.bry * 0.4];
      let end = [top[0] + S.leg * sin(a), top[1] + S.leg * cos(a)]; if (sitting && lx < 0) end = [top[0] + S.leg * 0.8, top[1] + S.leg * 0.3];
      limb(c, top, end, S.lw, back ? shade(col, -0.12) : col, OL, olc); blob(c, end[0] + 1, end[1], S.lw * 0.65, S.lw * 0.45, kind === 'cow' ? '#3e2723' : shade(col, -0.2), OL * 0.6, olc); };
    // tail
    const wag = sin(lt * (kind === 'dog' ? 9 : 2.5)) * (kind === 'dog' ? 0.5 : 0.25);
    c.strokeStyle = olc; c.lineCap = 'round'; c.lineWidth = (kind === 'cow' ? 2.4 : S.lw * 0.7) + OL * 2;
    const tx = S.bx - S.brx * 0.95, ty = S.by - S.bry * 0.2, tail = kind === 'cat' ? [tx - 10, ty - 14 - 4 * wag, tx - 4, ty - 22] : kind === 'cow' ? [tx - 4, ty + 12, tx - 3 + wag * 4, ty + 24] : [tx - 8, ty - 6 - wag * 6, tx - 12, ty - 14 + wag * 4];
    c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tail[0], tail[1], tail[2], tail[3]); c.stroke(); c.strokeStyle = col; c.lineWidth -= OL * 2; c.stroke();
    if (kind === 'cow') blob(c, tail[2], tail[3] + 2, 2, 3.5, '#3e2723', 0);
    legDraw(2, true); legDraw(3, true); legDraw(0); legDraw(1);
    // body
    const sitTilt = sitting ? -0.25 : 0; c.save(); c.translate(S.bx, S.by); c.rotate(sitTilt);
    blob(c, 0, 0, S.brx, S.bry * (1 + P.breathe * 0.02), col, OL, olc);
    if (kind === 'cow') { c.save(); c.beginPath(); c.ellipse(0, 0, S.brx, S.bry, 0, 0, 2 * PI); c.clip(); [[-12, -6, 8, 6], [8, 2, 9, 7], [-2, 10, 6, 4]].forEach(([x, y, a, b]) => blob(c, x, y, a, b, '#4e342e', 0)); c.restore(); blob(c, 4, S.bry * 0.9, 6, 3.5, '#f8bbd0', OL * 0.6, olc); }
    if (kind === 'dog' || kind === 'cat') blob(c, 2, 2, S.brx * 0.55, S.bry * 0.45, shade(col, 0.25), 0);
    c.restore();
    // head
    const hb = action === 'talk' ? sin(lt * 6) * 0.06 : 0; c.save(); c.translate(S.hx, S.hy + (sitting ? 4 : 0)); c.rotate(hb);
    if (kind === 'cow') { [-1, 1].forEach(s => { c.strokeStyle = olc; c.lineWidth = 4 + OL; c.beginPath(); c.moveTo(-2 + s * 3, -S.hr * 0.8); c.quadraticCurveTo(s * 10, -S.hr * 1.6, s * 8 + 2, -S.hr * 1.9); c.stroke(); c.strokeStyle = '#efe6d0'; c.lineWidth = 4 - OL; c.stroke(); });
      blob(c, -S.hr * 0.9, -S.hr * 0.3, S.hr * 0.55, S.hr * 0.25, col, OL, olc, -0.4); }
    if (kind === 'dog') blob(c, -S.hr * 0.55, -S.hr * 0.1, S.hr * 0.38, S.hr * 0.78, dk, OL, olc, 0.35);
    if (kind === 'cat') [-1, 1].forEach(s => fillPath(c, [[s * S.hr * 0.3 - S.hr * 0.4, -S.hr * 0.6], [s * S.hr * 0.45 - S.hr * 0.2, -S.hr * 1.45], [s * S.hr * 0.55 + S.hr * 0.1, -S.hr * 0.55]], col, OL, olc));
    blob(c, 0, 0, S.hr, S.hr * (kind === 'cow' ? 1.1 : 0.92), col, OL, olc);
    // snout + jaw (mouth opening from viseme)
    const [op] = MOUTH[o.vis] || MOUTH.X, jaw = op * S.hr * 0.9;
    const sx = S.hr * (kind === 'cat' ? 0.75 : 0.95), sy = S.hr * 0.3;
    blob(c, sx * 0.9, sy + S.hr * 0.25 + jaw * 0.8, S.hr * 0.45, S.hr * 0.22, kind === 'cow' ? '#f8bbd0' : shade(col, 0.15), OL, olc);
    if (jaw > 0.3) blob(c, sx * 0.95, sy + S.hr * 0.2 + jaw * 0.4, S.hr * 0.35, jaw * 0.45, '#5b1414', 0);
    blob(c, sx * 0.85, sy, S.hr * (kind === 'cow' ? 0.62 : 0.55), S.hr * (kind === 'cow' ? 0.48 : 0.36), kind === 'cow' ? '#f8bbd0' : shade(col, 0.15), OL, olc);
    blob(c, sx * 1.25, sy - S.hr * 0.12, S.hr * 0.16, S.hr * 0.12, kind === 'cow' ? '#8d6e63' : '#1b1b1b', 0);
    if (kind === 'cat') { c.strokeStyle = '#333'; c.lineWidth = 0.6; [-1, 0, 1].forEach(i => { c.beginPath(); c.moveTo(sx * 1.0, sy + i * 1.2); c.lineTo(sx * 1.9, sy + i * 2.6 - 0.5); c.stroke(); }); }
    const bl = o.blink, ey = -S.hr * 0.25, exx = S.hr * 0.25;
    if (bl < 0.2) { c.strokeStyle = olc; c.lineWidth = OL; c.beginPath(); c.moveTo(exx - 2, ey); c.lineTo(exx + 2, ey); c.stroke(); }
    else { blob(c, exx, ey, S.hr * 0.2, S.hr * 0.24 * bl, '#fff', OL * 0.6, olc); blob(c, exx + S.hr * 0.06, ey, S.hr * 0.11, S.hr * 0.14 * bl, kind === 'cat' ? '#7cb342' : '#2b1a10', 0); blob(c, exx + S.hr * 0.06, ey, S.hr * 0.05, S.hr * 0.12 * bl, '#000', 0); }
    if (kind === 'cow') { c.fillStyle = '#ffc107'; c.strokeStyle = olc; c.lineWidth = OL; c.beginPath(); c.arc(-S.hr * 0.1, S.hr * 1.45, 3, 0, 2 * PI); c.fill(); c.stroke(); c.strokeStyle = '#c62828'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-S.hr * 0.7, S.hr * 0.7); c.quadraticCurveTo(-S.hr * 0.1, S.hr * 1.4, S.hr * 0.4, S.hr * 0.75); c.stroke(); }
    c.restore(); c.restore();
  }

  // ---------- public: draw a character ----------
  // st: {x, y, h (px, layer height), flip, alpha, action, lt (local time), expr, vis (viseme letter or null), talking, seed}
  function draw(ctx, spec, st) {
    const sp = spec.kind ? spec : normalize(spec), g = sp.kind === 'human' ? geo(sp) : { mul: sp.size || 1 };
    const k = st.h / 100 * g.mul;
    ctx.save(); ctx.globalAlpha = st.alpha ?? 1; ctx.translate(st.x, st.y); ctx.scale(st.flip ? -k : k, k);
    if (st.rot) ctx.rotate(st.rot);
    const lt = st.lt || 0, seed = st.seed || 1;
    const o = { OL: 1.25, olc: sp.horror ? '#1a1a1a' : '#3a2418', expr: st.expr || 'neutral', blink: blinkAt(lt, seed), t: lt, look: st.look || 0 };
    o.vis = st.vis || (st.talking ? procViseme(lt, seed) : 'X');
    if (st.action === 'scared' && o.expr === 'neutral') o.expr = 'scared';
    // soft ground shadow
    if (!st.noShadow) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(sp.kind === 'cow' ? 8 : 0, 0, sp.kind === 'cow' ? 40 : sp.kind === 'human' ? 17 : 18, 3.2, 0, 0, 2 * PI); ctx.fill(); }
    if (sp.kind === 'ghost') drawGhost(ctx, sp, o, lt);
    else if (sp.kind === 'human') drawHuman(ctx, sp, g, pose(sp, st.action || 'idle', lt, g), o);
    else drawAnimal(ctx, sp, { breathe: sin(lt * 2) }, o, st.action || 'idle', lt);
    ctx.restore();
  }
  // bounding box of a character relative to its layer height (for hit test / selection): w,h fractions
  function box(spec) {
    const sp = spec.kind ? spec : normalize(spec), m = sp.kind === 'human' ? geo(sp).mul : sp.size || 1;
    const dim = { human: [0.5, 1.05], ghost: [0.7, 1.1], dog: [0.62, 0.5], cat: [0.45, 0.36], cow: [1.05, 0.9] }[sp.kind] || [0.5, 1];
    return { w: dim[0] * m, h: dim[1] * m };
  }

  const P = { draw, box, normalize, fromPreset, autoSpec, defaultVoice, visemeAt, procViseme, blinkAt, ik, pose, PRESETS, SKIN, HAIR, EXPR, ACTIONS, VISEMES, HAIRSTYLES, OUTFITS, KINDS, BODIES, shade, strHash };
  if (typeof module !== 'undefined' && module.exports) module.exports = P; else root.SVSPuppet = P;
})(this);
