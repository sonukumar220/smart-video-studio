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
  const EXPR = { neutral: 'सामान्य', happy: '😊 खुश', sad: '😢 दुखी', angry: '😠 गुस्सा', scared: '😨 डरा', surprised: '😲 हैरान',
    thinking: '🤔 सोचते हुए', laugh: '😂 ठहाका', cry: '😭 रोना', shy: '😳 शर्माना', confused: '😕 उलझन', smirk: '😏 चालाक मुस्कान', sleepy: '😴 नींद', proud: '😎 गर्व' };
  // B3 emotion presets: each extra mood is drawn from one of the 6 base faces + small changes (eyes, brows, head tilt) + an overlay (tears, blush, bubbles …)
  // look: eyes sideways (-1..1) · lid: max eye openness · brow: [raise(-)/lower(+), inner tilt] added to the base brows · tilt: head roll · bob: laugh shake · smile: mouth corner shift · fx: overlay
  const MOODS = {
    thinking: { base: 'neutral', look: -0.9, lid: 0.8, brow: [-0.35, -0.25], tilt: -0.07, fx: 'think' },
    laugh: { base: 'happy', lid: 0.35, brow: [-0.3, 0.1], tilt: 0.06, bob: 1, open: 0.45, fx: 'joy' },
    cry: { base: 'sad', lid: 0.55, brow: [0.1, -0.35], tilt: 0.05, open: 0.2, fx: 'tears' },
    shy: { base: 'happy', look: -0.6, lid: 0.7, tilt: 0.1, fx: 'blush' },
    confused: { base: 'neutral', look: 0.4, brow: [-0.45, -0.5], tilt: -0.1, smile: -0.04, fx: 'question' },
    smirk: { base: 'happy', look: 0.3, lid: 0.65, brow: [0.15, 0.25], tilt: -0.04, smile: 0.04 },
    sleepy: { base: 'neutral', lid: 0.22, brow: [0.25, 0], tilt: 0.12, fx: 'zzz' },
    proud: { base: 'happy', lid: 0.7, brow: [-0.2, 0], tilt: -0.09 },
  };
  // micro-expressions: tiny eye darts, brow flicks while talking and small head nods — alive but subtle. Deterministic (same frame in preview, WebM, MP4).
  function microAt(t, seed, talking) {
    const per = 1.6 + hash(seed * 1.7) * 1.4, k = Math.floor((t + hash(seed) * per) / per), ph = ((t + hash(seed) * per) % per) / per;
    const look = (hash(k * 5.3 + seed) - 0.5) * 0.7 * (hash(k * 2.1 + seed) < 0.55 ? 1 : 0);
    let brow = 0, nod = 0;
    if (talking) { const bk = Math.floor(t / 1.9), bp = t - bk * 1.9; if (hash(bk * 3.7 + seed) < 0.6 && bp < 0.45) brow = -0.35 * sin(bp / 0.45 * PI); nod = 0.025 * sin(t * 4.1 + seed); }
    return { look: ph < 0.06 ? look * ph / 0.06 : look, brow, nod };
  }
  const ACTIONS = { dance:'नृत्य', bow:'प्रणाम', nod:'सिर हिलाना', think:'सोचना', cheer:'जश्न', cry:'रोना', laugh:'हँसना', sneak:'दबे पाँव', stop:'रुकने का इशारा', explain:'समझाना', idle: '😮‍💨 खड़ा (साँस)', walk: '🚶 चलना', run: '🏃 दौड़ना', sit: '🪑 बैठना', talk: '🗣️ बोलना (हाथ हिलाकर)', wave: '👋 हाथ हिलाना',
    point: '👉 इशारा', namaste: '🙏 नमस्ते', scared: '😱 डरकर काँपना', jump: '🤸 कूदना', none: '— स्थिर' };
  const VISEMES = 'ABCDEFGHX';
  const HAIRSTYLES = { short: 'छोटे बाल', side: 'माँग वाले', spiky: 'खड़े (बच्चा)', bald: 'गंजा (किनारे बाल)', braid: 'चोटी', bun: 'जूड़ा', twotails: 'दो चोटी', long: 'खुले लंबे', none: 'कोई नहीं' };
  const OUTFITS = { kurta_dhoti: 'कुर्ता-धोती', kurta_pajama: 'कुर्ता-पजामा', shirt_pant: 'शर्ट-पैंट', school: 'स्कूल ड्रेस', vest_lungi: 'बनियान-लुंगी', saree: 'साड़ी', frock: 'फ़्रॉक', salwar: 'सलवार-कुर्ता' };
  const KINDS = { human: '🧑 इंसान', ghost: '👻 भूत (चादर)', dog: '🐕 कुत्ता', cat: '🐈 बिल्ली', cow: '🐄 गाय' };
  const BODIES = { man: 'आदमी', woman: 'औरत', child: 'बच्चा', elder: 'बुज़ुर्ग' };
  // more animals are registered by animals.js (goat, elephant, lion, birds, fish, snake …): { draw(c, sp, o, action, lt), box: [w, h], shadow, voice, words }
  const EXTRA = {}, EXTRA_WORDS = [];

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
    desi_dada: { label: '👴 दादा (देसी 2D)', style: 'desi2d', kind: 'human', body: 'elder', skin: '#d39a6a', hair: { style: 'bald', color: HAIR[4] }, outfit: { style: 'kurta_dhoti', top: '#3fae5c', bottom: '#f6f2e6', accent: '#2a7d40' }, acc: { mustache: 'white', gamchha: '#d7322f', gamchhaStyle: 'shoulder' } },
    desi_dadi: { label: '👵 दादी (देसी 2D)', style: 'desi2d', kind: 'human', body: 'elder', fem: true, skin: '#dba57a', hair: { style: 'bun', color: HAIR[3] }, outfit: { style: 'saree', top: '#3d5cc0', bottom: '#3d5cc0', accent: '#8a4a26' }, acc: { bindi: true, earrings: true, gajra: false } },
    desi_ladka: { label: '🧑 जवान लड़का (देसी 2D)', style: 'desi2d', kind: 'human', body: 'man', skin: '#e2a877', hair: { style: 'short', color: HAIR[0] }, outfit: { style: 'kurta_pajama', top: '#eaa41c', bottom: '#f3eee0', accent: '#b9770e' }, acc: { gamchha: '#25a36f', gamchhaStyle: 'neck' } },
    desi_bahu: { label: '👩 बहू (देसी 2D)', style: 'desi2d', kind: 'human', body: 'woman', fem: true, skin: '#e7b48a', hair: { style: 'braid', color: HAIR[0] }, outfit: { style: 'saree', top: '#c8215f', bottom: '#c8215f', accent: '#f3b61f' }, acc: { bindi: true, earrings: true, nosering: true } },
    desi_bachcha: { label: '👦 बच्चा (देसी 2D)', style: 'desi2d', kind: 'human', body: 'child', skin: '#e3aa7a', hair: { style: 'spiky', color: HAIR[0] }, outfit: { style: 'school', top: '#ffffff', bottom: '#33489e', accent: '#d63031' }, acc: { bag: true } },
    desi_sabziwala: { label: '🥬 सब्ज़ीवाला (देसी 2D)', style: 'desi2d', kind: 'human', body: 'man', belly: true, skin: '#c98b5a', hair: { style: 'short', color: HAIR[1] }, outfit: { style: 'kurta_pajama', top: '#8fd0ec', bottom: '#efe6d0', accent: '#3b8fb5' }, acc: { mustache: 'thick', turban: '#f2b632', gamchha: '#c62828', gamchhaStyle: 'shoulder' } },
    bhoot: { label: '👻 भूत (चादर)', kind: 'ghost', size: 0.72, skin: '#f4f6ff', outfit: { top: '#f4f6ff' } },
    kutta: { label: '🐕 कुत्ता (शेरू)', kind: 'dog', size: 0.85, skin: '#b5783f', outfit: { accent: '#5d3a1a' } },
    billi: { label: '🐈 बिल्ली', kind: 'cat', size: 0.9, skin: '#9e9e9e', outfit: { accent: '#616161' } },
    gaay: { label: '🐄 गाय', kind: 'cow', skin: '#fbf7ef', outfit: { accent: '#5d4037' } },
  };
  function fromPreset(key, over) { const p = JSON.parse(JSON.stringify(PRESETS[key] || PRESETS.kisan)); delete p.label; p.preset = key; return normalize(Object.assign(p, over || {})); }
  function normalize(s) {
    s = s || {}; const d = PRESETS.kisan;
    return { kind: s.kind || 'human', preset: s.preset || '', body: s.body || 'man', fem: !!s.fem, belly: !!s.belly, horror: !!s.horror,
      skin: s.skin || d.skin, hair: { ...d.hair, ...(s.hair || {}) }, outfit: { ...d.outfit, ...(s.outfit || {}) },
      acc: { ...(s.acc || {}) }, ...(Number.isInteger(s.gaonInk)?{gaonInk:s.gaonInk}:{}), style: STYLES[s.style] ? s.style : '', eye: s.eye || '#2b1a10', face: s.face || '', size: s.size || 1, wide: s.wide || 1, head: s.head || 1, waist: s.waist || 1, parts: { ...(s.parts || {}) }, voice: s.voice || null };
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
    else if (EXTRA_WORDS.some(([re, k]) => re.test(s) && (key = k))) { /* animal from animals.js */ }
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
    if (EXTRA[sp.kind] && EXTRA[sp.kind].voice) Object.assign(v, EXTRA[sp.kind].voice);
    return v;
  }

  // ---------- body geometry (v2: realistic proportions — adult ≈ 6.5 heads, child ≈ 4.5 heads) ----------
  function geo(sp) {
    const child = sp.body === 'child', fem = sp.fem, elder = sp.body === 'elder';
    const g = child
      ? { hw: 8.6, hh: 10.4, headY: -88.5, neck: -78, shY: -74, shX: 8.4, hipY: -42, hipX: 4.6, thigh: 20.5, shin: 18.5, ua: 15, fa: 13.2,
          rA: [2.5, 1.95, 1.55], rL: [3.8, 2.8, 2.1], torsoW: 16, waist: 0.9, hand: 1, foot: 6.2 }
      : { hw: 6.1, hh: 8.0, headY: -91.4, neck: -83.8, shY: -79.5, shX: fem ? 7.2 : 8.4, hipY: -50, hipX: fem ? 4.6 : 4.4, thigh: 24.5, shin: 23, ua: 17.5, fa: 14.6,
          rA: fem ? [1.9, 1.45, 1.1] : [2.35, 1.8, 1.35], rL: fem ? [3.6, 2.4, 1.65] : [3.8, 2.7, 1.85], torsoW: fem ? 14 : 16.5, waist: fem ? 0.74 : 0.9, hand: fem ? 0.88 : 1, foot: fem ? 5.6 : 6.4 };
    if (sp._flat) Object.assign(g, child // Style A: TV-cartoon proportions — big head (adult ≈ 5 heads, child ≈ 3.8)
      ? { hw: 10.4, hh: 12.3, headY: -86.8, neck: -73.6, shY: -70, shX: 8.8, hipY: -40, hipX: 4.8, thigh: 19, shin: 18.2, ua: 14.2, fa: 12.4, rA: [2.6, 2.05, 1.65], rL: [4.0, 3.0, 2.2], torsoW: 17, waist: 0.95, hand: 1.2, foot: 6.6 }
      : { hw: 8.2, hh: 10.1, headY: -88.6, neck: -78.2, shY: -74, shX: fem ? 7.6 : 8.9, hipY: -44.5, hipX: fem ? 4.7 : 4.6, thigh: 21.8, shin: 20.6, ua: 15.6, fa: 13.2,
          rA: fem ? [2.05, 1.6, 1.25] : [2.5, 1.95, 1.5], rL: fem ? [3.7, 2.6, 1.8] : [4.0, 2.9, 2.0], torsoW: fem ? 15 : 17.5, waist: fem ? 0.8 : 0.93, hand: fem ? 1.05 : 1.18, foot: fem ? 6 : 6.8 });
    const hs = sp.head || 1; g.hw *= hs; g.hh *= hs; g.waist *= (sp.waist || 1);
    g.mul = (child ? 0.72 : fem ? 0.95 : elder ? 0.95 : 1) * (sp.size || 1);
    g.wide = sp.wide || 1; g.child = child; g.fem = fem; g.elder = elder;
    g.hr = g.hh; // legacy name (used by long hair & older callers)
    return g;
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
      case 'dance': {
        const a=sin(lt*5),b=cos(lt*5);
        P.front=true; P.handsOpen=true; P.lean=.13*a; P.head=-.16*a;
        P.arm.f=[1.83+.73*a,.44+.3*b]; P.arm.b=[-1.83+.73*a,-.44-.3*b];
        P.leg.f=[.3+.18*b,-.6*Math.max(0,a)];P.leg.b=[-.3+.18*b,-.6*Math.max(0,-a)];break;
      }
      case 'bow': P.lean=.16+.33*(1-cos(lt*2)); P.head=.23; P.namaste=true;P.front=true;break;
      case 'nod': P.head=.18*sin(lt*5);break;
      case 'think': P.arm.f=[.5,2.5];P.head=.12+.05*sin(lt*2);break;
      case 'cheer': P.arm.f=[2.4+.21*sin(lt*7),.34];P.arm.b=[-2.4-.21*sin(lt*7),-.34];P.front=true;P.handsOpen=true;P.lift=3*Math.max(0,sin(lt*7));break;
      case 'cry': P.arm.f=[.92,2.18];P.head=.23+.04*sin(lt*9);P.lean=.14;break;
      case 'laugh': P.head=-.17+.08*sin(lt*10);P.lean=-.07+.05*sin(lt*10);P.arm.f=[.43,1.77];break;
      case 'sneak': P.lean=.31;P.head=-.2;P.arm.f=[.7,1.07];P.arm.b=[.52,.8];P.leg.f=[.38+.27*sin(lt*4),-.75];P.leg.b=[.38-.27*sin(lt*4),-.75];break;
      case 'stop': P.arm.f=[1.24,.74];P.head=-.09;P.handsOpen=true;break;
      case 'explain': P.front=true;P.arm.f=[.69,1.08+.42*sin(lt*4)];P.arm.b=[-.69,-1.08+.42*cos(lt*4)];P.head=.09*sin(lt*3);P.handsOpen=true;break;
      case 'walk': case 'run': {
        const run = action === 'run', f = run ? 1.55 : 0.95, A = run ? 0.62 : 0.3, ph = lt * f * 2 * PI;
        const leg = p => [A * sin(p), -(run ? 1.15 : 0.5) * Math.max(0, cos(p)) - 0.06];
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
  let G25 = false; // soft 2.5D gradient fills (animals, ghost)
  let FLAT = false; // Style A 'देसी 2D': flat fills + one hard cel-shade tone + bold dark ink outlines
  const INK = '#24150e';
  const STYLES = { volume:'3D कार्टून', '25d': '2.5D (सॉफ़्ट शेडिंग)', desi2d: 'देसी 2D (TV कार्टून)' };
  function blob(c, x, y, rx, ry, col, ol, olc, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, 2 * PI);
    if (FLAT && typeof col === 'string' && col[0] === '#' && col.length === 7 && Math.max(rx, ry) > 1.2) { c.fillStyle = col; c.fill(); c.save(); c.clip(); c.fillStyle = shade(col, -0.16); c.beginPath(); c.ellipse(x - rx * 0.12, y + ry * 0.62, rx * 1.1, ry * 0.62, rot || 0, 0, 2 * PI); c.fill(); c.restore(); c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, 2 * PI); if (ol) { c.lineWidth = ol; c.strokeStyle = olc; c.stroke(); } return; }
    if (G25 && typeof col === 'string' && col[0] === '#' && col.length === 7 && Math.max(rx, ry) > 1.2) { const r = Math.max(rx, ry), gr = c.createRadialGradient(x - rx * 0.3, y - ry * 0.45, r * 0.1, x, y, r * 1.15); gr.addColorStop(0, shade(col, 0.18)); gr.addColorStop(0.6, col); gr.addColorStop(1, shade(col, -0.25)); c.fillStyle = gr; } else c.fillStyle = col; c.fill(); if (ol) { c.lineWidth = ol; c.strokeStyle = olc; c.stroke(); } }
  function fillPath(c, pts, col, ol, olc, close = true) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) c.quadraticCurveTo(p[0], p[1], p[2], p[3]); else c.lineTo(p[0], p[1]); } if (close) c.closePath(); if (col) { c.fillStyle = col; c.fill(); } if (ol) { c.lineWidth = ol; c.strokeStyle = olc; c.lineJoin = 'round'; c.stroke(); } }
  const chain = (S, a, l1, l2) => { const E = [S[0] + l1 * sin(a[0]), S[1] + l1 * cos(a[0])]; return [S, E, [E[0] + l2 * sin(a[0] + a[1]), E[1] + l2 * cos(a[0] + a[1])]]; };

  // ================= v2 "2.5D" drawing: soft gradients, thin coloured outlines, detailed faces & hands =================
  const mix = (a, b, t) => { if (!/^#[0-9a-f]{6}$/i.test(String(a)) || !/^#[0-9a-f]{6}$/i.test(String(b))) return a; const p = h => { const n = parseInt(String(h).slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }; const A = p(a), B = p(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const rgba = (hex, a) => { const n = parseInt(String(hex).slice(1, 7), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const lineOf = col => FLAT ? INK : shade(col, -0.55);
  // capsule (tapered limb) path A→B with radii ra, rb
  function capPath(c, A, B, ra, rb) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-3, nx = -dy / L, ny = dx / L, an = Math.atan2(dy, dx);
    c.moveTo(A[0] + nx * ra, A[1] + ny * ra); c.lineTo(B[0] + nx * rb, B[1] + ny * rb);
    c.arc(B[0], B[1], rb, an + PI / 2, an - PI / 2, true); c.lineTo(A[0] - nx * ra, A[1] - ny * ra);
    c.arc(A[0], A[1], ra, an - PI / 2, an + PI / 2, true); c.closePath();
  }
  // shaded limb chain: segs [[A,B,ra,rb],...] — outline pass first, then gradient fill pass → one clean silhouette
  function limbs(c, segs, col, OL, olc) {
    c.fillStyle = olc || lineOf(col);
    segs.forEach(([A, B, ra, rb]) => { c.beginPath(); capPath(c, A, B, ra + OL, rb + OL); c.fill(); });
    if (FLAT) { // flat fill, then one hard shade band along the back edge (clipped to the limb)
      c.fillStyle = col; segs.forEach(([A, B, ra, rb]) => { c.beginPath(); capPath(c, A, B, ra, rb); c.fill(); });
      const sc = shade(col, -0.17); segs.forEach(([A, B, ra, rb]) => { const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-3; let nx = -dy / L, ny = dx / L; if (nx > 0) { nx = -nx; ny = -ny; }
        c.save(); c.beginPath(); capPath(c, A, B, ra, rb); c.clip(); c.fillStyle = sc; c.beginPath(); const k = 1.15; capPath(c, [A[0] + nx * ra * k, A[1] + ny * ra * k], [B[0] + nx * rb * k, B[1] + ny * rb * k], ra * 0.62, rb * 0.62); c.fill(); c.restore(); });
      return;
    }
    segs.forEach(([A, B, ra, rb]) => {
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-3;
      let nx = -dy / L, ny = dx / L; if (nx < 0) { nx = -nx; ny = -ny; } const r = Math.max(ra, rb);
      const gr = c.createLinearGradient(mx - nx * r, my - ny * r, mx + nx * r, my + ny * r);
      gr.addColorStop(0, shade(col, -0.24)); gr.addColorStop(0.45, col); gr.addColorStop(0.8, shade(col, 0.1)); gr.addColorStop(1, shade(col, -0.04));
      c.fillStyle = gr; c.beginPath(); capPath(c, A, B, ra, rb); c.fill();
    });
  }
  // fill a path with outline outside (stroke 2×OL then fill)
  function shape(c, build, fill, OL, olc) { c.beginPath(); build(c); if (OL) { c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = OL * 2; c.strokeStyle = olc; c.stroke(); } c.fillStyle = fill; c.fill(); }
  function hgrad(c, x0, x1, col, k = 1) { if (FLAT) { const g = c.createLinearGradient(x0, 0, x1, 0), d = shade(col, -0.16 * Math.max(0.6, k)); g.addColorStop(0, d); g.addColorStop(0.2, d); g.addColorStop(0.2001, col); g.addColorStop(1, col); return g; } const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, shade(col, -0.22 * k)); g.addColorStop(0.5, col); g.addColorStop(0.82, shade(col, 0.1 * k)); g.addColorStop(1, shade(col, -0.02)); return g; }
  function vgrad(c, y0, y1, a, b) { if (FLAT) { const g = c.createLinearGradient(0, y0, 0, y1), m1 = mix(a, b, 0.3), m2 = mix(a, b, 0.85); g.addColorStop(0, m1); g.addColorStop(0.74, m1); g.addColorStop(0.7401, m2); g.addColorStop(1, m2); return g; } const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function bez(c, pts) { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 6) c.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]); else if (p.length === 4) c.quadraticCurveTo(p[0], p[1], p[2], p[3]); else c.lineTo(p[0], p[1]); } c.closePath(); }
  function dotsAlong(c, A, B, n, r, col) { c.fillStyle = col; for (let i = 0; i <= n; i++) { const t = i / n; c.beginPath(); c.arc(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, r, 0, 2 * PI); c.fill(); } }
  function motifBand(c, x0, x1, y, h, col, motif) { // border band with small diamonds
    c.fillStyle = col; c.fillRect(x0, y - h, x1 - x0, h);
    c.fillStyle = motif; const step = h * 1.25; for (let x = x0 + step / 2; x < x1; x += step) { c.beginPath(); c.moveTo(x, y - h * 0.82); c.lineTo(x + h * 0.3, y - h * 0.5); c.lineTo(x, y - h * 0.18); c.lineTo(x - h * 0.3, y - h * 0.5); c.closePath(); c.fill(); }
    c.fillStyle = shade(col, -0.3); c.fillRect(x0, y - h, x1 - x0, h * 0.12); c.fillRect(x0, y - h * 0.12, x1 - x0, h * 0.12);
  }

  // ---------- hand with fingers ----------
  function drawHand(c, W, E, sp, g, open, OL, olc, hold) {
    const skin = sp.skin, k = g.hand * (g.child ? 1.05 : 1), dx = W[0] - E[0], dy = W[1] - E[1], L = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx);
    c.save(); c.translate(W[0] + dx / L * 0.3, W[1] + dy / L * 0.3); c.rotate(an - PI / 2); c.scale(k, k);
    // local: +y = along forearm (fingers point +y), +x = thumb side (front)
    const segs = [], fl = open ? [2.3, 2.6, 2.45, 2.0] : [1.3, 1.45, 1.4, 1.2], spread = open ? 0.13 : 0.03;
    for (let i = 0; i < 4; i++) { const x = 1.05 - i * 0.68, a = (i - 1.5) * -spread, b = [x + Math.sin(a) * fl[i], 2.05 + Math.cos(a) * fl[i]];
      if (!open) segs.push([[x, 2.0], [x * 0.95, 2.0 + fl[i]], 0.47, 0.42]); else segs.push([[x, 2.0], b, 0.46, 0.38]); }
    const thumb = open ? [[1.35, 0.9], [2.55, 2.25], 0.52, 0.42] : [[1.25, 0.9], [1.7, 2.2], 0.55, 0.45];
    c.fillStyle = olc; const pal = cc => { cc.ellipse(0.05, 1.15, 1.62, 1.55, 0, 0, 2 * PI); };
    [thumb, ...segs].forEach(([A, B, ra, rb]) => { c.beginPath(); capPath(c, A, B, ra + OL / k, rb + OL / k); c.fill(); });
    c.beginPath(); c.ellipse(0.05, 1.15, 1.62 + OL / k, 1.55 + OL / k, 0, 0, 2 * PI); c.fill();
    const gr = c.createLinearGradient(-1.8, 0, 1.8, 0); gr.addColorStop(0, shade(skin, -0.2)); gr.addColorStop(0.6, skin); gr.addColorStop(1, shade(skin, 0.08));
    c.fillStyle = FLAT ? skin : gr; segs.forEach(([A, B, ra, rb]) => { c.beginPath(); capPath(c, A, B, ra, rb); c.fill(); });
    c.beginPath(); pal(c); c.fill(); c.beginPath(); capPath(c, ...thumb); c.fill();
    c.strokeStyle = rgba(lineOf(skin), 0.5); c.lineWidth = 0.16; for (let i = 1; i < 4; i++) { const x = 1.05 - i * 0.68 + 0.34; c.beginPath(); c.moveTo(x, 2.1); c.lineTo(x, 2.1 + (open ? 1.6 : 0.9)); c.stroke(); }
    if (sp.fem && sp.acc && (sp.acc.bangles !== false) && !g.child) { c.strokeStyle = sp.outfit.accent || '#e53935'; c.lineWidth = 0.42; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(0, -0.4 - i * 0.5, 1.55, 0.42, 0, 0, 2 * PI); c.stroke(); } }
    c.restore();
  }

  // ---------- held props (flat 2D / 2.5D humans) ----------
  // grips: {R:'doodh_can', L:'lotus_flower'} — R is the near (front) arm, L the far arm; 'f'/'b' also accepted.
  // Each entry: g = grip point as a fraction of the prop's height from its bottom, m = how it is held
  // (hang: hangs from the fist by its handle · up: axis through the fist, perpendicular to the forearm,
  // moves rigidly with the wrist · carry: held at its middle), h = height in rig units (adult ≈ 100 tall).
  const HOLD = {
    doodh_can: { g: .95, m: 'hang', h: 24 }, balti: { g: .99, m: 'hang', h: 19 }, lalten: { g: .99, m: 'hang', h: 17 }, jhola: { g: .96, m: 'hang', h: 17 },
    lota: { g: .84, m: 'hang', h: 13 }, tiffin: { g: .97, m: 'hang', h: 14 }, ketli: { g: .9, m: 'hang', h: 12 }, basta: { g: .95, m: 'hang', h: 16 }, ghanta: { g: .97, m: 'hang', h: 9 },
    lathi: { g: .5, m: 'up', h: 56 }, chhata: { g: .08, m: 'up', h: 38 }, torch_flame: { g: .2, m: 'up', h: 22 }, kulhadi: { g: .15, m: 'up', h: 26 },
    lotus_flower: { g: .06, m: 'up', h: 13 }, genda: { g: .1, m: 'up', h: 13 }, gada: { g: .12, m: 'up', h: 30 }, trishul: { g: .3, m: 'up', h: 44 }, bansuri: { g: .5, m: 'up', h: 18 },
    chammach: { g: .15, m: 'up', h: 8 }, karchhi: { g: .15, m: 'up', h: 12 }, pencil: { g: .25, m: 'up', h: 7 }, chitthi: { g: .35, m: 'up', h: 9 }, mobile: { g: .4, m: 'up', h: 7 },
    chai_cup: { g: .5, m: 'carry', h: 7 }, kulhad: { g: .5, m: 'carry', h: 6 }, gilas: { g: .45, m: 'carry', h: 8 }, botal: { g: .45, m: 'carry', h: 13 }, mug: { g: .5, m: 'carry', h: 8 },
    aam: { g: .45, m: 'carry', h: 6 }, seb: { g: .45, m: 'carry', h: 6 }, kela: { g: .45, m: 'carry', h: 8 }, gend: { g: .5, m: 'carry', h: 6 }, tohfa: { g: .5, m: 'carry', h: 12 },
    kitab: { g: .5, m: 'carry', h: 10 }, paise: { g: .5, m: 'carry', h: 6 }, kalash: { g: .45, m: 'carry', h: 12 }, matka: { g: .55, m: 'carry', h: 16 }, diya: { g: .4, m: 'carry', h: 5 }
  };
  // Names used by the 3D/volume grips (Motion.items) → the flat 2D prop library.
  const HOLD_ALIAS = { flower: 'lotus_flower', cup: 'chai_cup', torch: 'torch_flame', staff: 'lathi', spoon: 'chammach', ball: 'gend', mic: 'mobile' };
  const PROPLIB = () => (typeof module !== 'undefined' && module.exports ? require('./props.js') : root.SVSProps);
  function holdInfo(item) {
    if (!item) return null;
    const key = HOLD_ALIAS[item] || item, L = PROPLIB();
    if (!L || !L.LIB || !L.LIB[key]) return null;
    return Object.assign({ key, g: .5, m: 'carry', h: 10 }, HOLD[key]);
  }
  // Re-pose an arm that holds something. reach (0–1) stretches the arm forward to pick up,
  // put down or hand over. Returns {f, b} hold infos.
  function holdPose(P, grips, reach, action, lt) {
    const out = {};
    const walk = action === 'walk' || action === 'run';
    for (const [side, k] of [['R', 'f'], ['L', 'b'], ['f', 'f'], ['b', 'b']]) {
      const info = holdInfo(grips && grips[side]);
      if (!info || out[k]) continue;
      out[k] = info;
      const d = k === 'f' ? 1 : -1, cur = P.arm[k];
      let arm;
      if (info.m === 'hang') arm = walk ? [cur[0] * .45 + d * .04, .22] : [d * .1 + .05 * sin(lt * 1.7), .22 + .03 * sin(lt * 2.1)];
      else if (info.m === 'up') arm = [d * .22 + (walk ? .05 * cur[0] : 0), 1.2 + .06 * sin(lt * 1.9)];
      else arm = [d * .3 + (walk ? .04 * cur[0] : 0), 1.38 + .05 * sin(lt * 2.3)];
      if (k === 'b') arm = [Math.abs(arm[0]) * .9, arm[1]]; // far arm reaches forward too, partly hidden by the body
      const r = clampN((reach && (reach[side] ?? reach[k])) || 0, 0, 1);
      if (r > 0) arm = [arm[0] + (1.18 - arm[0]) * r, arm[1] + (.28 - arm[1]) * r];
      P.arm[k] = arm;
    }
    // A free arm can still reach (to receive an object).
    for (const [side, k] of [['R', 'f'], ['L', 'b']]) {
      const r = clampN((reach && reach[side]) || 0, 0, 1);
      if (out[k] || !(r > 0)) continue;
      const cur = P.arm[k]; P.arm[k] = [cur[0] + (1.18 - cur[0]) * r, cur[1] + (.28 - cur[1]) * r]; if (r > .5) P.handsOpen = true;
    }
    return out;
  }
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  // Draw the prop at the fist, then the fist over it so the fingers wrap the handle.
  function drawHeld(c, W, E, sp, g, info, OL, olc, lt) {
    const k = g.hand * (g.child ? 1.05 : 1), dx = W[0] - E[0], dy = W[1] - E[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const F = [W[0] + ux * (0.3 + 2.05 * k), W[1] + uy * (0.3 + 2.05 * k)];
    let rot;
    if (info.m === 'up') { let px = uy, py = -ux; if (py > 0) { px = -px; py = -py; } rot = Math.atan2(px, -py); }
    else if (info.m === 'hang') rot = clampN(-ux * .25, -.3, .3) + .04 * sin(lt * 2.4);
    else rot = clampN((Math.atan2(dy, dx) - PI / 2) * .15, -.25, .25);
    const lib = PROPLIB(), h = info.h * (g.child ? .8 : 1);
    c.save(); c.translate(F[0], F[1]); c.rotate(rot);
    lib.draw(c, info.key, 0, info.g * h, h, { lw: clampN(OL * 1.7 / (h / 100), .4, 9), shadow: false, t: lt, anim: 'none', H: 1080 });
    c.restore();
    drawFist(c, W, E, sp, g, OL, olc, info.m);
  }
  function drawFist(c, W, E, sp, g, OL, olc, mode) {
    const skin = sp.skin, k = g.hand * (g.child ? 1.05 : 1), dx = W[0] - E[0], dy = W[1] - E[1], L = Math.hypot(dx, dy) || 1;
    c.save(); c.translate(W[0] + dx / L * 0.3, W[1] + dy / L * 0.3); c.rotate(Math.atan2(dy, dx) - PI / 2); c.scale(k, k);
    // local: +y along the forearm. Four curled finger rolls stacked across the handle, thumb wrapped over them.
    const rolls = [-1.05, -0.36, 0.33, 1.0].map((x, i) => [[x, 1.55], [x * 0.96, 2.55 - (i === 3 ? 0.2 : 0)], 0.5, 0.5]);
    const thumb = [[1.45, 0.75], [0.55, 2.25], 0.52, 0.44];
    c.fillStyle = olc;
    c.beginPath(); c.ellipse(0, 1.2, 1.55 + OL / k, 1.45 + OL / k, 0, 0, 2 * PI); c.fill();
    [...rolls, thumb].forEach(([A, B, ra, rb]) => { c.beginPath(); capPath(c, A, B, ra + OL / k, rb + OL / k); c.fill(); });
    c.fillStyle = skin; c.beginPath(); c.ellipse(0, 1.2, 1.55, 1.45, 0, 0, 2 * PI); c.fill();
    rolls.forEach(([A, B, ra, rb]) => { c.beginPath(); capPath(c, A, B, ra, rb); c.fill(); });
    c.strokeStyle = rgba(lineOf(skin), 0.6); c.lineWidth = 0.17; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const x = (-1.05 + 0.69 * i + 0.345); c.beginPath(); c.moveTo(x, 1.75); c.lineTo(x, 2.85); c.stroke(); }
    c.fillStyle = olc; c.beginPath(); capPath(c, ...thumb.slice(0, 2), thumb[2] + OL / k, thumb[3] + OL / k); c.fill();
    c.fillStyle = FLAT ? skin : shade(skin, 0.06); c.beginPath(); capPath(c, ...thumb); c.fill();
    if (sp.fem && sp.acc && (sp.acc.bangles !== false) && !g.child) { c.strokeStyle = sp.outfit.accent || '#e53935'; c.lineWidth = 0.42; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(0, -0.4 - i * 0.5, 1.55, 0.42, 0, 0, 2 * PI); c.stroke(); } }
    c.restore();
  }

  // ---------- face (3/4 view, facing +x) ----------
  const FACES = { oval: [1, 1, 0.62], round: [1.06, 0.96, 0.8], square: [1.02, 1, 0.92], long: [0.95, 1.08, 0.6], heart: [1.02, 1, 0.45] };
  function headPath(c, hw, hh, sp, jaw) { // jaw: extra chin drop for lip-sync (px in head units); 0 = old shape
    const [fw, fh, jw] = FACES[sp.face] || FACES[sp.body === 'child' ? 'round' : 'oval'], w = hw * fw, h = hh * fh, J = jaw || 0;
    c.moveTo(-w * 0.98, -h * 0.1);
    c.bezierCurveTo(-w * 1.02, -h * 0.85, -w * 0.45, -h * 1.03, w * 0.08, -h * 1.0);
    c.bezierCurveTo(w * 0.72, -h * 0.97, w * 1.03, -h * 0.58, w * 1.0, -h * 0.12);
    c.bezierCurveTo(w * 0.99, h * 0.25, w * (0.78 + jw * 0.18), h * 0.55 + J * 0.4, w * (0.4 + jw * 0.3), h * 0.82 + J);
    c.bezierCurveTo(w * 0.32, h * 0.96 + J, w * 0.22, h * 1.02 + J, w * 0.1, h * 1.01 + J);
    c.bezierCurveTo(-w * (0.1 + jw * 0.2), h * 1.0 + J, -w * (0.45 + jw * 0.25), h * 0.82 + J, -w * 0.78, h * 0.5 + J * 0.3);
    c.bezierCurveTo(-w * 0.92, h * 0.3, -w * 0.98, h * 0.12, -w * 0.98, -h * 0.1); c.closePath();
  }
  function hairCols(sp) { const hc = FLAT ? mix(sp.hair.color, '#ffffff', 0.1) : sp.hair.color; return { hc, lt: shade(hc, 0.22), dk: shade(hc, -0.35), line: FLAT ? INK : shade(hc, -0.5) }; }

  function drawBackHair(c, sp, g, o) { // behind head (bun, braid start, long hair back, twotails)
    const hw = g.hw, hh = g.hh, st = sp.hair.style, H = hairCols(sp), OL = o.OL;
    if (st === 'bun') { shape(c, cc => cc.ellipse(-hw * 0.95, -hh * 0.35, hw * 0.48, hh * 0.38, -0.3, 0, 2 * PI), vgrad(c, -hh * 0.8, 0, H.lt, H.dk), OL, H.line);
      c.strokeStyle = rgba(H.lt, 0.6); c.lineWidth = OL * 0.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(-hw * 0.95, -hh * 0.35, hw * (0.15 + i * 0.1), hh * (0.12 + i * 0.08), -0.3, -1, 2); c.stroke(); }
      if (sp.acc.gajra !== false && sp.fem) for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.55; c.fillStyle = '#fffdf0'; c.beginPath(); c.arc(-hw * 0.95 + Math.cos(a) * hw * 0.5, -hh * 0.35 + Math.sin(a) * hh * 0.4, hw * 0.07, 0, 2 * PI); c.fill(); } }
    if (st === 'twotails') [-1, 1].forEach(s => { const x = s * hw * 0.9; shape(c, cc => { cc.moveTo(x, hh * 0.1); cc.bezierCurveTo(x + s * hw * 0.45, hh * 0.4, x + s * hw * 0.35, hh * 1.3, x + s * hw * 0.1, hh * 1.5); cc.bezierCurveTo(x - s * hw * 0.1, hh * 1.1, x - s * hw * 0.15, hh * 0.5, x, hh * 0.1); }, vgrad(c, 0, hh * 1.5, H.hc, H.dk), OL, H.line);
      shape(c, cc => cc.ellipse(x, hh * 0.12, hw * 0.13, hw * 0.13, 0, 0, 2 * PI), sp.outfit.accent || '#e53935', OL * 0.6, olOf(sp.outfit.accent || '#e53935')); });
  }
  const olOf = col => FLAT ? INK : shade(col, -0.5);
  function drawHairFront(c, sp, g, o) {
    const hw = g.hw, hh = g.hh, st = sp.hair.style, H = hairCols(sp), OL = o.OL;
    if (st === 'none') return;
    const grad = FLAT ? hgrad(c, -hw * 1.15, hw * 1.15, H.hc) : vgrad(c, -hh * 1.15, hh * 0.2, H.lt, H.dk);
    const sheen = () => { if (FLAT) return; c.save(); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = hh * 0.09; c.lineCap = 'round'; c.beginPath(); c.arc(hw * 0.05, -hh * 0.05, hh * 0.86, PI * 1.15, PI * 1.55); c.stroke(); c.restore(); };
    const strands = (n, y0) => { c.save(); c.strokeStyle = rgba(H.line, 0.35); c.lineWidth = OL * 0.45; for (let i = 0; i < n; i++) { const x = -hw * 0.8 + i * hw * 1.6 / n; c.beginPath(); c.moveTo(x, -hh * 0.98); c.quadraticCurveTo(x + hw * 0.25, -hh * 0.75, x + hw * 0.12, y0); c.stroke(); } c.restore(); };
    if (st === 'bald') {
      shape(c, cc => { cc.moveTo(-hw * 0.98, -hh * 0.35); cc.bezierCurveTo(-hw * 1.08, -hh * 0.1, -hw * 1.0, hh * 0.3, -hw * 0.72, hh * 0.38); cc.lineTo(-hw * 0.8, hh * 0.18); cc.quadraticCurveTo(-hw * 0.9, -hh * 0.1, -hw * 0.98, -hh * 0.35); }, grad, OL * 0.7, H.line);
      shape(c, cc => { cc.moveTo(hw * 0.92, -hh * 0.3); cc.quadraticCurveTo(hw * 1.02, -hh * 0.05, hw * 0.9, hh * 0.08); cc.lineTo(hw * 0.82, -hh * 0.2); cc.closePath(); }, grad, OL * 0.5, H.line);
      c.save(); c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.ellipse(hw * 0.05, -hh * 0.78, hw * 0.38, hh * 0.12, -0.15, 0, 2 * PI); c.fill(); c.restore(); return;
    }
    if (st === 'spiky') {
      shape(c, cc => { cc.moveTo(-hw * 1.0, hh * 0.15); cc.lineTo(-hw * 1.08, -hh * 0.5);
        const n = 7; for (let i = 0; i <= n; i++) { const a = PI * 1.05 + i / n * PI * 0.92, r = (i % 2 ? 1.1 : 1.32); cc.lineTo(Math.cos(a) * hw * r * 1.02, Math.sin(a) * hh * r * 0.98 - hh * 0.05); }
        cc.lineTo(hw * 1.02, -hh * 0.3); cc.lineTo(hw * 0.86, -hh * 0.42); cc.quadraticCurveTo(hw * 0.5, -hh * 0.5, hw * 0.35, -hh * 0.62); cc.lineTo(hw * 0.15, -hh * 0.45); cc.lineTo(-hw * 0.05, -hh * 0.6); cc.lineTo(-hw * 0.3, -hh * 0.42);
        cc.quadraticCurveTo(-hw * 0.55, -hh * 0.2, -hw * 0.6, hh * 0.1); cc.lineTo(-hw * 0.72, hh * 0.22); cc.closePath(); }, grad, OL, H.line);
      sheen(); return;
    }
    const femStyle = st === 'braid' || st === 'bun' || st === 'twotails' || st === 'long';
    if (femStyle) { // centre parting, hair framing the face, covering ears partly
      shape(c, cc => { cc.moveTo(-hw * 1.04, hh * 0.45); cc.bezierCurveTo(-hw * 1.16, -hh * 0.6, -hw * 0.6, -hh * 1.16, hw * 0.12, -hh * 1.1);
        cc.bezierCurveTo(hw * 0.86, -hh * 1.06, hw * 1.14, -hh * 0.55, hw * 1.04, -hh * 0.05); cc.quadraticCurveTo(hw * 1.0, hh * 0.15, hw * 0.94, hh * 0.25);
        cc.bezierCurveTo(hw * 0.9, -hh * 0.25, hw * 0.65, -hh * 0.62, hw * 0.14, -hh * 0.72); // front side swept
        cc.bezierCurveTo(-hw * 0.2, -hh * 0.62, -hw * 0.42, -hh * 0.3, -hw * 0.5, hh * 0.05); cc.quadraticCurveTo(-hw * 0.62, hh * 0.35, -hw * 0.82, hh * 0.55); cc.closePath(); }, grad, OL, H.line);
      c.save(); c.strokeStyle = rgba(H.line, 0.35); c.lineWidth = OL * 0.45; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(hw * 0.12, -hh * 1.05); c.quadraticCurveTo(-hw * (0.2 + i * 0.18), -hh * (0.9 - i * 0.05), -hw * (0.55 + i * 0.09), hh * (0.05 + i * 0.1)); c.stroke(); }
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(hw * 0.14, -hh * 1.04); c.quadraticCurveTo(hw * (0.5 + i * 0.15), -hh * (0.95 - i * 0.05), hw * (0.82 + i * 0.05), -hh * (0.3 - i * 0.15)); c.stroke(); } c.restore();
      sheen();
      if ((st === 'braid' || st === 'bun') && !g.child && sp.acc.sindoor !== false) { c.strokeStyle = '#c62828'; c.lineWidth = OL * 1.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(hw * 0.12, -hh * 1.08); c.lineTo(hw * 0.14, -hh * 0.8); c.stroke(); }
      return;
    }
    // short / side (men)
    const part = st === 'side' ? -hw * 0.25 : hw * 0.1;
    shape(c, cc => { cc.moveTo(-hw * 1.02, hh * 0.12); cc.bezierCurveTo(-hw * 1.14, -hh * 0.7, -hw * 0.55, -hh * 1.2, hw * 0.15, -hh * 1.14);
      cc.bezierCurveTo(hw * 0.85, -hh * 1.08, hw * 1.12, -hh * 0.62, hw * 1.03, -hh * 0.22); cc.lineTo(hw * 0.95, -hh * 0.3);
      cc.bezierCurveTo(hw * 0.78, -hh * 0.62, hw * 0.4, -hh * 0.72, part + hw * 0.1, -hh * 0.66); cc.bezierCurveTo(-hw * 0.2, -hh * 0.62, -hw * 0.45, -hh * 0.45, -hw * 0.55, -hh * 0.15);
      cc.lineTo(-hw * 0.6, hh * 0.18); cc.lineTo(-hw * 0.74, hh * 0.22); cc.closePath(); }, grad, OL, H.line);
    strands(6, -hh * 0.55);
    if (st === 'side') { c.save(); c.strokeStyle = rgba(H.lt, 0.7); c.lineWidth = OL * 0.7; c.beginPath(); c.moveTo(part, -hh * 1.1); c.quadraticCurveTo(part + hw * 0.35, -hh * 0.95, part + hw * 0.1, -hh * 0.66); c.stroke(); c.restore(); }
    sheen();
  }

  function drawEye(c, x, y, ew, eh, s, sp, o, isFront) {
    const ex = o.expr, open = clamp(o.blink, 0, 1), outer = s; // s=+1 outer side is +x
    let up = 1.25 * open, lo = 0.9, inDrop = 0, outDrop = 0;
    if (ex === 'happy') { lo = 0.42; up *= 0.85; }
    if (ex === 'surprised' || ex === 'scared') up *= 1.3;
    if (ex === 'angry') { inDrop = 0.55 * open; up *= 0.8; }
    if (ex === 'sad') { outDrop = 0.45 * open; }
    if (sp.horror) up *= 1.1;
    const xi = x - outer * ew, xo = x + outer * ew; // inner / outer corners
    const yi = y + eh * 0.08, yo = y - eh * 0.06 + (ex === 'sad' ? eh * 0.12 : 0);
    const upper = cc => { cc.moveTo(xi, yi); cc.bezierCurveTo(x - outer * ew * 0.5, y - eh * up + eh * inDrop * 1.2, x + outer * ew * 0.55, y - eh * up * 0.98 + eh * outDrop, xo, yo); };
    const lower = cc => { cc.bezierCurveTo(x + outer * ew * 0.5, y + eh * lo, x - outer * ew * 0.5, y + eh * lo * 0.95, xi, yi); };
    if (open < 0.12) { // closed lid
      c.strokeStyle = '#2a1812'; c.lineWidth = o.OL * 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(xi, yi); c.quadraticCurveTo(x, y + eh * 0.45, xo, yo); c.stroke();
      if (sp.fem) { c.lineWidth = o.OL * 0.8; for (let i = 0; i < 3; i++) { const tx = x + outer * ew * (0.35 + i * 0.25), ty = y + eh * (0.3 - i * 0.1); c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + outer * ew * 0.15, ty + eh * 0.35); c.stroke(); } }
      return;
    }
    c.save(); c.beginPath(); upper(c); lower(c); c.closePath();
    c.fillStyle = sp.horror ? '#f4e6e6' : '#fbf8f3'; c.fill(); c.clip();
    const ir = eh * (g_child(sp) ? 1.02 : 0.92) * (ex === 'scared' ? 0.8 : 1), look = ew * 0.12 * (isFront ? 1 : 0.8) + (o.look || 0) * ew * 0.25, iy = y + eh * 0.06;
    const ic = sp.horror ? '#b00000' : sp.eye;
    const ig = c.createRadialGradient(x + look, iy - ir * 0.2, ir * 0.1, x + look, iy, ir); ig.addColorStop(0, shade(ic, 0.45)); ig.addColorStop(0.6, ic); ig.addColorStop(1, shade(ic, -0.55));
    c.fillStyle = ig; c.beginPath(); c.arc(x + look, iy, ir, 0, 2 * PI); c.fill();
    c.fillStyle = '#0b0605'; c.beginPath(); c.arc(x + look, iy, ir * (ex === 'scared' ? 0.32 : 0.46), 0, 2 * PI); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + look + ir * 0.35, iy - ir * 0.38, ir * 0.27, 0, 2 * PI); c.fill();
    c.globalAlpha *= 0.75; c.beginPath(); c.arc(x + look - ir * 0.32, iy + ir * 0.34, ir * 0.12, 0, 2 * PI); c.fill(); c.globalAlpha /= 0.75;
    const sh = c.createLinearGradient(0, y - eh * 1.3, 0, y + eh * 0.1); sh.addColorStop(0, 'rgba(60,30,20,0.45)'); sh.addColorStop(1, 'rgba(60,30,20,0)'); c.fillStyle = sh; c.fillRect(x - ew * 1.5, y - eh * 2, ew * 3, eh * 2.1);
    c.restore();
    // lash line + crease + lower lid
    c.strokeStyle = '#24140e'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = o.OL * (sp.fem ? 1.9 : 1.5); c.beginPath(); upper(c); c.stroke();
    if (sp.fem && !sp.horror) { c.lineWidth = o.OL * 0.85; for (let i = 0; i < 3; i++) { const t = 0.62 + i * 0.17, tx = x + outer * ew * (t * 2 - 1) * 0.98, ty = y - eh * up * (1 - t) * 0.95 - eh * 0.05; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + outer * ew * 0.18, ty - eh * 0.25, tx + outer * ew * 0.32, ty - eh * 0.28); c.stroke(); } }
    c.strokeStyle = rgba(lineOf(sp.skin), 0.45); c.lineWidth = o.OL * 0.6; c.beginPath(); c.moveTo(xi + outer * ew * 0.2, y - eh * up * 0.9 - eh * 0.35); c.quadraticCurveTo(x, y - eh * up - eh * 0.62 + eh * inDrop, xo - outer * ew * 0.1, yo - eh * 0.4); c.stroke();
    c.strokeStyle = rgba(lineOf(sp.skin), 0.5); c.lineWidth = o.OL * 0.55; c.beginPath(); c.moveTo(xo, yo); lower(c); c.stroke();
  }
  const g_child = sp => sp.body === 'child';

  function drawHead2(c, sp, g, o) {
    if (FLAT) return drawHeadA(c, sp, g, o);
    const hw = g.hw, hh = g.hh, OL = o.OL, skin = sp.skin, ex = o.expr, child = g.child, ox = hw * 0.16, olc = lineOf(skin);
    drawBackHair(c, sp, g, o);
    // head base
    c.beginPath(); headPath(c, hw, hh, sp, o.jaw * hh); c.lineWidth = OL * 2; c.strokeStyle = olc; c.lineJoin = 'round'; c.stroke();
    const fg = c.createRadialGradient(hw * 0.35, -hh * 0.3, hw * 0.15, hw * 0.1, 0, hw * 1.45);
    fg.addColorStop(0, shade(skin, 0.12)); fg.addColorStop(0.55, skin); fg.addColorStop(1, shade(skin, -0.2)); c.fillStyle = fg; c.fill();
    c.save(); c.clip();
    const bs = c.createLinearGradient(-hw, 0, -hw * 0.25, 0); bs.addColorStop(0, rgba(shade(skin, -0.5), 0.3)); bs.addColorStop(1, rgba(shade(skin, -0.5), 0)); c.fillStyle = bs; c.fillRect(-hw * 1.2, -hh * 1.2, hw, hh * 2.4);
    if (sp.horror) { c.fillStyle = 'rgba(70,110,80,0.22)'; c.fillRect(-hw * 1.2, -hh * 1.2, hw * 2.4, hh * 2.4); }
    // cheek blush
    const bl = sp.fem || child ? 0.28 : 0.12; if (!sp.horror) [[ox + hw * 0.52, 1], [ox - hw * 0.48, 0.6]].forEach(([x, a]) => { const r = c.createRadialGradient(x, hh * 0.32, 0, x, hh * 0.32, hw * 0.34); r.addColorStop(0, `rgba(240,90,90,${bl * a})`); r.addColorStop(1, 'rgba(240,90,90,0)'); c.fillStyle = r; c.fillRect(x - hw * 0.4, hh * 0, hw * 0.8, hh * 0.7); });
    if (sp.horror) { [[ox + hw * 0.36], [ox - hw * 0.42]].forEach(([x]) => { const r = c.createRadialGradient(x, -hh * 0.02, 0, x, -hh * 0.02, hw * 0.35); r.addColorStop(0, 'rgba(40,10,30,0.55)'); r.addColorStop(1, 'rgba(40,10,30,0)'); c.fillStyle = r; c.fillRect(x - hw * 0.4, -hh * 0.4, hw * 0.8, hh * 0.8); }); }
    c.restore();
    // ear (back side)
    const exx = -hw * 0.62, eyy = hh * 0.06;
    shape(c, cc => cc.ellipse(exx, eyy, hw * 0.16, hh * 0.19, -0.15, 0, 2 * PI), hgrad(c, exx - hw * 0.16, exx + hw * 0.16, shade(skin, -0.04)), OL * 0.8, olc);
    c.strokeStyle = rgba(olc, 0.55); c.lineWidth = OL * 0.6; c.beginPath(); c.arc(exx + hw * 0.02, eyy, hw * 0.08, -1.8, 1.4); c.stroke();
    if (sp.acc.earrings) { shape(c, cc => { cc.moveTo(exx, eyy + hh * 0.18); cc.lineTo(exx - hw * 0.1, eyy + hh * 0.38); cc.quadraticCurveTo(exx, eyy + hh * 0.48, exx + hw * 0.1, eyy + hh * 0.38); cc.closePath(); }, vgrad(c, eyy + hh * 0.18, eyy + hh * 0.48, '#ffe082', '#c79100'), OL * 0.4, '#8d6e00'); }
    // elder wrinkles
    if (g.elder) { c.strokeStyle = rgba(olc, 0.35); c.lineWidth = OL * 0.5; [0, 1].forEach(i => { c.beginPath(); c.moveTo(ox - hw * 0.4, -hh * (0.62 - i * 0.12)); c.quadraticCurveTo(ox, -hh * (0.68 - i * 0.12), ox + hw * 0.45, -hh * (0.6 - i * 0.12)); c.stroke(); });
      c.beginPath(); c.moveTo(ox + hw * 0.32, hh * 0.3); c.quadraticCurveTo(ox + hw * 0.42, hh * 0.52, ox + hw * 0.36, hh * 0.7); c.stroke(); }
    // eyes
    const ew = hw * (child ? 0.25 : 0.235), eh = ew * (child ? 0.84 : 0.64), eyeY = child ? hh * 0.06 : -hh * 0.02;
    const eF = [ox + hw * 0.47, 1, 1], eB = [ox - hw * 0.35, 0.84, -1];
    [eB, eF].forEach(([x, sc, s]) => drawEye(c, x, eyeY, ew * sc, eh * (sc > 0.9 ? 1 : 0.97), s, sp, o, s > 0));
    // brows
    const bsx = addBrow({ neutral: [0, 0], happy: [-0.25, 0.1], sad: [0.1, -0.55], angry: [0.25, 0.75], scared: [-0.55, -0.45], surprised: [-0.7, 0] }[ex], o);
    const bc = sp.horror ? '#111' : (sp.hair.style === 'bald' || sp.hair.color === HAIR[4] || sp.hair.color === HAIR[3]) ? shade(sp.hair.color, -0.15) : shade(sp.hair.color, -0.1);
    [eB, eF].forEach(([x, sc, s]) => { const by = eyeY - eh * 2.1 + bsx[0] * eh, w = ew * sc * 1.25, th = eh * (sp.fem || child ? 0.6 : 0.85), inn = x - s * w * 0.85, out = x + s * w;
      shape(c, cc => { cc.moveTo(inn, by + bsx[1] * eh * 0.8 + th * 0.4); cc.quadraticCurveTo(x, by - th * 1.1 - bsx[1] * eh * 0.1, out, by + th * 0.3 - bsx[1] * eh * 0.3); cc.quadraticCurveTo(x, by - th * 0.2 - bsx[1] * eh * 0.1, inn, by + bsx[1] * eh * 0.8 - th * 0.5); cc.closePath(); }, bc, 0); });
    // glasses
    if (sp.acc.glasses) { c.strokeStyle = '#3e2723'; c.lineWidth = OL * 0.9; [eB, eF].forEach(([x, sc]) => { c.beginPath(); c.ellipse(x, eyeY, ew * sc * 1.55, eh * 2.1, 0, 0, 2 * PI); c.fillStyle = 'rgba(200,230,255,0.15)'; c.fill(); c.stroke(); });
      c.beginPath(); c.moveTo(eB[0] + ew * 0.84 * 1.55, eyeY); c.quadraticCurveTo(ox + hw * 0.02, eyeY - eh * 0.6, eF[0] - ew * 1.55, eyeY); c.stroke();
      c.beginPath(); c.moveTo(eB[0] - ew * 0.84 * 1.55, eyeY); c.lineTo(exx + hw * 0.1, eyeY - eh * 0.2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = OL * 0.5; [eB, eF].forEach(([x, sc]) => { c.beginPath(); c.arc(x, eyeY, ew * sc * 1.1, -2.6, -1.9); c.stroke(); }); }
    // nose (3/4): bridge shadow + tip highlight + nostril
    const nx = ox + hw * 0.2, ny = hh * (child ? 0.34 : 0.3);
    c.save(); c.strokeStyle = rgba(shade(skin, -0.45), 0.45); c.lineWidth = OL * 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(ox + hw * 0.02, eyeY + eh * 0.4); c.quadraticCurveTo(ox + hw * 0.08, ny - hh * 0.12, nx - hw * 0.07, ny - hh * 0.02); c.stroke();
    const nsh = c.createRadialGradient(nx - hw * 0.05, ny + hh * 0.05, 0, nx - hw * 0.05, ny + hh * 0.05, hw * 0.2); nsh.addColorStop(0, rgba(shade(skin, -0.45), 0.35)); nsh.addColorStop(1, rgba(shade(skin, -0.45), 0)); c.fillStyle = nsh; c.fillRect(nx - hw * 0.3, ny - hh * 0.15, hw * 0.5, hh * 0.35);
    c.strokeStyle = shade(skin, -0.42); c.lineWidth = OL * 0.85; c.beginPath(); c.moveTo(nx + hw * 0.1, ny - hh * 0.06); c.quadraticCurveTo(nx + hw * 0.16, ny + hh * 0.07, nx + hw * 0.02, ny + hh * 0.08); c.quadraticCurveTo(nx - hw * 0.06, ny + hh * 0.1, nx - hw * 0.12, ny + hh * 0.05); c.stroke();
    c.fillStyle = rgba(shade(skin, -0.6), 0.7); c.beginPath(); c.ellipse(nx - hw * 0.02, ny + hh * 0.06, hw * 0.045, hh * 0.022, 0.2, 0, 2 * PI); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(nx + hw * 0.06, ny - hh * 0.02, hw * 0.05, hh * 0.03, 0, 0, 2 * PI); c.fill(); c.restore();
    if (sp.acc.nosering) { c.strokeStyle = '#f9a825'; c.lineWidth = OL * 0.6; c.beginPath(); c.arc(nx + hw * 0.04, ny + hh * 0.12, hw * 0.065, -0.9, 3.4); c.stroke(); }
    // mouth
    const mus = sp.acc.mustache;
    drawMouth2(c, sp, g, o, ox + hw * 0.12, hh * (child ? 0.62 : mus && mus !== 'thin' ? 0.62 : 0.6) + o.jaw * hh * 0.45);
    headTop(c, sp, g, o, ox, eyeY, eh);
    moodFx(c, sp, g, o, ox, eyeY, eh);
  }

  // ================= Style A "देसी 2D" face: flat skin + one cel tone, big white-sclera eyes, simple nose & mouth =================
  function drawEyeA(c, x, y, ew, eh, s, sp, o) {
    const ex = o.expr, open = clamp(o.blink, 0, 1), OL = o.OL;
    let H = eh, W = ew; if (ex === 'surprised' || ex === 'scared') { H *= 1.12; W *= 1.06; }
    if (open < 0.18) { c.strokeStyle = INK; c.lineWidth = OL * 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - W * 1.05, y + H * 0.05); c.quadraticCurveTo(x, y + H * 0.5, x + W * 1.05, y + H * 0.05); c.stroke();
      if (sp.fem && !sp.horror) { c.lineWidth = OL * 0.9; c.beginPath(); c.moveTo(x + s * W * 0.95, y + H * 0.1); c.lineTo(x + s * W * 1.35, y - H * 0.12); c.stroke(); } return; }
    const h2 = H * (0.25 + 0.75 * open);
    const lid = { angry: [[-1, -0.02], [1, -0.72]], sad: [[-1, -0.78], [1, -0.12]] }[ex];
    c.save(); c.beginPath(); c.ellipse(x, y, W, h2, 0, 0, 2 * PI); c.fillStyle = sp.horror ? '#f4e2e2' : '#ffffff'; c.fill(); c.clip();
    c.fillStyle = 'rgba(120,150,190,0.18)'; c.beginPath(); c.ellipse(x, y - h2 * 0.9, W * 1.2, h2 * 0.5, 0, 0, 2 * PI); c.fill(); // soft lid shadow on the white
    const pr = W * (ex === 'scared' ? 0.36 : ex === 'surprised' ? 0.42 : 0.52), px = x + W * (s > 0 ? 0.28 : 0.36) + (o.look || 0) * W * 0.3, py = y + H * 0.1;
    c.fillStyle = sp.horror ? '#9b0000' : (sp.eye && sp.eye !== '#2b1a10' ? sp.eye : '#2a170e'); c.beginPath(); c.ellipse(px, py, pr, pr * 1.14, 0, 0, 2 * PI); c.fill();
    c.fillStyle = '#0d0705'; c.beginPath(); c.ellipse(px + pr * 0.05, py + pr * 0.05, pr * 0.55, pr * 0.62, 0, 0, 2 * PI); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px + pr * 0.32, py - pr * 0.42, pr * 0.3, 0, 2 * PI); c.fill(); c.beginPath(); c.arc(px - pr * 0.32, py + pr * 0.4, pr * 0.12, 0, 2 * PI); c.fill();
    const sk = sp.skin;
    if (lid) { c.fillStyle = sk; c.beginPath(); const yi = y + H * lid[0][1] * 1, yo = y + H * lid[1][1]; c.moveTo(x - s * W * 1.3, yi); c.lineTo(x + s * W * 1.3, yo); c.lineTo(x + s * W * 1.3, y - H * 2); c.lineTo(x - s * W * 1.3, y - H * 2); c.closePath(); c.fill(); }
    if (ex === 'happy') { c.fillStyle = sk; c.beginPath(); c.ellipse(x, y + H * 1.28, W * 1.4, H * 0.72, 0, 0, 2 * PI); c.fill(); }
    c.restore();
    c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = OL * 0.85; c.beginPath(); c.ellipse(x, y, W, h2, 0, 0, 2 * PI); c.stroke();
    c.lineWidth = OL * (sp.fem ? 1.7 : 1.4); c.beginPath(); c.ellipse(x, y, W, h2, 0, PI * 1.06, PI * 1.94); c.stroke(); // upper lash line
    if (lid) { c.lineWidth = OL * 1.4; c.save(); c.beginPath(); c.ellipse(x, y, W * 1.05, h2 * 1.05, 0, 0, 2 * PI); c.clip(); c.beginPath(); c.moveTo(x - s * W * 1.3, y + H * lid[0][1]); c.lineTo(x + s * W * 1.3, y + H * lid[1][1]); c.stroke(); c.restore(); }
    if (ex === 'happy') { c.lineWidth = OL * 0.9; c.save(); c.beginPath(); c.ellipse(x, y, W * 1.05, h2 * 1.05, 0, 0, 2 * PI); c.clip(); c.beginPath(); c.ellipse(x, y + H * 1.28, W * 1.4, H * 0.72, 0, PI, 2 * PI); c.stroke(); c.restore(); }
    if (sp.fem && !sp.horror) { c.lineWidth = OL * 0.95; [[0.82, 0], [0.96, 0.32]].forEach(([a, b]) => { const tx = x + s * W * a, ty = y - h2 * (0.62 - b); c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + s * W * 0.38, ty - h2 * 0.28); c.stroke(); }); }
    if (g_elder(sp)) { c.strokeStyle = rgba(INK, 0.5); c.lineWidth = OL * 0.55; c.beginPath(); c.moveTo(x - W * 0.6, y + h2 * 1.25); c.quadraticCurveTo(x, y + h2 * 1.5, x + W * 0.7, y + h2 * 1.2); c.stroke(); }
  }
  const g_elder = sp => sp.body === 'elder';
  function drawMouthA(c, sp, g, o, mx, my) {
    const hw = g.hw, OL = o.OL, ex = o.expr;
    let [op, w, rnd] = MOUTH[o.vis] || MOUTH.X;
    if (o.vis === 'X' && o.open) { op = o.open; w = 0.5; } else if (o.vis === 'X') { if (ex === 'surprised') { op = 0.34; w = 0.26; rnd = 1; } if (ex === 'scared') { op = 0.2; w = 0.36; } if (ex === 'happy') { op = 0.2; w = 0.5; } if (ex === 'angry') { op = 0.08; w = 0.42; } }
    if (sp.horror && o.vis === 'X') { op = 0.12; w = 0.46; }
    const smile = ({ happy: 0.17, sad: -0.13, angry: -0.07, scared: -0.05, surprised: 0, neutral: 0.05 }[ex] ?? 0.05) + (o.smile || 0);
    const W = hw * w * 0.9, Hh = hw * op * 0.78, sy = smile * hw, L0 = [mx - W / 2, my - sy], R0 = [mx + W / 2, my - sy];
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (op < 0.03) {
      c.strokeStyle = INK; c.lineWidth = OL * 1.1; c.beginPath(); c.moveTo(L0[0], L0[1]); c.quadraticCurveTo(mx, my + sy * 0.9, R0[0], R0[1]); c.stroke();
      c.strokeStyle = sp.fem && !g.child ? mix(sp.skin, '#b0283c', 0.55) : rgba(INK, 0.45); c.lineWidth = OL * (sp.fem && !g.child ? 1.1 : 0.6); c.beginPath(); c.moveTo(mx - W * 0.18, my + hw * 0.1 + sy * 0.2); c.quadraticCurveTo(mx, my + hw * 0.14 + sy * 0.2, mx + W * 0.18, my + hw * 0.1 + sy * 0.2); c.stroke();
      if (ex === 'happy') { c.strokeStyle = INK; c.lineWidth = OL * 0.7; [L0, R0].forEach(([x, y], i) => { c.beginPath(); c.moveTo(x - (i ? 1 : -1) * hw * 0.02, y + hw * 0.03); c.lineTo(x + (i ? 1 : -1) * hw * 0.04, y - hw * 0.04); c.stroke(); }); }
      return;
    }
    const top = my - Hh * 0.3, bot = my + Hh * 0.9;
    const path = cc => { if (rnd > 0) { cc.ellipse(mx, my + Hh * 0.25, W / 2, Hh * 0.6 + hw * 0.03, 0, 0, 2 * PI); return; }
      cc.moveTo(L0[0], L0[1] + sy * 0.3); cc.quadraticCurveTo(mx, top - Hh * 0.25 + sy * 0.3, R0[0], R0[1] + sy * 0.3); cc.quadraticCurveTo(mx + W * 0.1, bot + Hh * 0.35 + sy * 0.8, L0[0], L0[1] + sy * 0.3); cc.closePath(); };
    c.beginPath(); path(c); c.fillStyle = '#6a1616'; c.fill(); c.save(); c.clip();
    const v = o.vis; if (v !== 'F' && v !== 'E') { c.fillStyle = '#ffffff'; c.fillRect(mx - W, my - hw, W * 2, hw - Hh * 0.05 + Math.min(Hh * 0.3, hw * 0.075)); }
    c.fillStyle = '#e0606a'; c.beginPath(); c.ellipse(mx + W * 0.08, bot + Hh * 0.12, W * 0.32, Hh * 0.38, 0, 0, 2 * PI); c.fill(); c.restore();
    c.beginPath(); path(c); c.strokeStyle = INK; c.lineWidth = OL * 1.0; c.stroke();
  }
  function drawHeadA(c, sp, g, o) {
    const hw = g.hw, hh = g.hh, OL = o.OL, skin = sp.skin, ex = o.expr, child = g.child, ox = hw * 0.14;
    drawBackHair(c, sp, g, o);
    c.beginPath(); headPath(c, hw, hh, sp, o.jaw * hh); c.lineWidth = OL * 2; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = skin; c.fill();
    c.save(); c.clip(); c.fillStyle = shade(skin, -0.13);
    c.beginPath(); c.ellipse(-hw * 1.3, hh * 0.1, hw * 0.66, hh * 1.35, 0, 0, 2 * PI); c.fill(); // back-side cel shade
    if (sp.horror) { c.fillStyle = 'rgba(70,110,80,0.25)'; c.fillRect(-hw * 1.2, -hh * 1.2, hw * 2.4, hh * 2.4); [ox + hw * 0.46, ox - hw * 0.17].forEach(x => { c.fillStyle = 'rgba(40,10,30,0.35)'; c.beginPath(); c.ellipse(x, -hh * 0.04, hw * 0.3, hw * 0.34, 0, 0, 2 * PI); c.fill(); }); }
    else if (sp.fem || child) { c.fillStyle = 'rgba(236,105,105,0.3)'; c.beginPath(); c.ellipse(ox + hw * 0.62, hh * 0.34, hw * 0.16, hh * 0.075, 0, 0, 2 * PI); c.fill(); c.beginPath(); c.ellipse(ox - hw * 0.3, hh * 0.32, hw * 0.1, hh * 0.06, 0, 0, 2 * PI); c.fill(); }
    c.restore();
    const exx = -hw * 0.6, eyy = hh * 0.1;
    shape(c, cc => cc.ellipse(exx, eyy, hw * 0.2, hh * 0.23, -0.12, 0, 2 * PI), skin, OL, INK);
    c.strokeStyle = INK; c.lineWidth = OL * 0.7; c.lineCap = 'round'; c.beginPath(); c.arc(exx + hw * 0.02, eyy, hw * 0.09, -1.8, 1.4); c.stroke();
    if (sp.acc.earrings) { shape(c, cc => { cc.moveTo(exx, eyy + hh * 0.2); cc.lineTo(exx - hw * 0.1, eyy + hh * 0.4); cc.quadraticCurveTo(exx, eyy + hh * 0.5, exx + hw * 0.1, eyy + hh * 0.4); cc.closePath(); }, '#f5c400', OL * 0.5, INK); }
    if (g.elder) { c.strokeStyle = rgba(INK, 0.55); c.lineWidth = OL * 0.55; [0, 1].forEach(i => { c.beginPath(); c.moveTo(ox - hw * 0.25, -hh * (0.6 - i * 0.11)); c.quadraticCurveTo(ox + hw * 0.15, -hh * (0.66 - i * 0.11), ox + hw * 0.55, -hh * (0.58 - i * 0.11)); c.stroke(); });
      c.beginPath(); c.moveTo(ox + hw * 0.52, hh * 0.3); c.quadraticCurveTo(ox + hw * 0.62, hh * 0.5, ox + hw * 0.55, hh * 0.68); c.stroke(); }
    const ew = hw * (child ? 0.2 : 0.18), eh = hw * (child ? 0.27 : 0.25), eyeY = child ? hh * 0.05 : -hh * 0.04;
    const eF = [ox + hw * 0.47, 1, 1], eB = [ox - hw * 0.16, 0.84, -1];
    [eB, eF].forEach(([x, sc, s]) => drawEyeA(c, x, eyeY, ew * sc, eh * (sc < 1 ? 0.97 : 1), s, sp, o));
    // brows (thick tapered strokes)
    const bsx = addBrow({ neutral: [0, 0], happy: [-0.2, 0.15], sad: [0.15, -0.6], angry: [0.35, 0.8], scared: [-0.5, -0.5], surprised: [-0.65, 0] }[ex], o);
    const white = sp.hair.color === HAIR[4] || sp.hair.color === HAIR[3] || sp.acc.mustache === 'white', bc = sp.horror ? '#111' : white ? '#e6e4df' : '#1d120c';
    [eB, eF].forEach(([x, sc, s]) => { const by = eyeY - eh * 1.42 + bsx[0] * eh * 0.45, w = ew * sc * 1.2, th = eh * (sp.fem || child ? 0.2 : white ? 0.36 : 0.3), inn = x - s * w, out = x + s * w * 1.05, ti = bsx[1] * eh * 0.4;
      shape(c, cc => { cc.moveTo(inn, by + ti + th * 0.5); cc.quadraticCurveTo(x, by - th * 1.3 - ti * 0.2, out, by + th * 0.4 - ti * 0.4); cc.quadraticCurveTo(x, by - th * 0.15 - ti * 0.2, inn, by + ti - th * 0.4); cc.closePath(); }, bc, white ? OL * 0.45 : 0, INK); });
    if (sp.acc.glasses) { c.strokeStyle = '#2b1a12'; c.lineWidth = OL * 1.0; [eB, eF].forEach(([x, sc]) => { c.beginPath(); c.ellipse(x, eyeY, ew * sc * 1.45, eh * 1.25, 0, 0, 2 * PI); c.fillStyle = 'rgba(210,235,255,0.18)'; c.fill(); c.stroke(); });
      c.beginPath(); c.moveTo(eB[0] + ew * 0.84 * 1.45, eyeY - eh * 0.2); c.quadraticCurveTo(ox + hw * 0.16, eyeY - eh * 0.55, eF[0] - ew * 1.45, eyeY - eh * 0.2); c.stroke();
      c.beginPath(); c.moveTo(eB[0] - ew * 0.84 * 1.45, eyeY - eh * 0.1); c.lineTo(exx + hw * 0.12, eyeY - eh * 0.15); c.stroke(); }
    // nose: one clean hook line + nostril
    const nx = ox + hw * 0.3, ny = hh * (child ? 0.3 : 0.27);
    c.save(); c.strokeStyle = INK; c.lineWidth = OL * 0.95; c.lineCap = 'round'; c.beginPath(); c.moveTo(nx - hw * 0.02, ny - hh * 0.17); c.quadraticCurveTo(nx + hw * (child ? 0.15 : 0.22), ny + hh * 0.02, nx + hw * 0.06, ny + hh * 0.095); c.quadraticCurveTo(nx - hw * 0.03, ny + hh * 0.12, nx - hw * 0.1, ny + hh * 0.07); c.stroke();
    c.fillStyle = rgba(INK, 0.7); c.beginPath(); c.ellipse(nx + hw * 0.0, ny + hh * 0.065, hw * 0.035, hh * 0.018, 0.2, 0, 2 * PI); c.fill(); c.restore();
    if (sp.acc.nosering) { c.strokeStyle = '#e0a800'; c.lineWidth = OL * 0.7; c.beginPath(); c.arc(nx + hw * 0.06, ny + hh * 0.13, hw * 0.07, -0.9, 3.4); c.stroke(); }
    drawMouthA(c, sp, g, o, ox + hw * 0.16, hh * 0.6 + o.jaw * hh * 0.45);
    headTop(c, sp, g, o, ox, eyeY, eh);
    moodFx(c, sp, g, o, ox, eyeY, eh);
  }

  function headTop(c, sp, g, o, ox, eyeY, eh) { // beard, mustache, forehead marks, front hair, headwear (shared by both styles)
    const hw = g.hw, hh = g.hh, OL = o.OL, mus = sp.acc.mustache, mk = FLAT ? 2.35 : 3.0;
    // beard / mustache
    const H = hairCols(sp), fcol = mus === 'white' || sp.hair.color === HAIR[4] || sp.hair.color === HAIR[3] ? '#ecebe8' : sp.hair.style === 'bald' ? '#2b1d14' : H.hc;
    if (sp.acc.beard) { shape(c, cc => { headPath(cc, hw * 1.0, hh * 1.0, sp); }, 'rgba(0,0,0,0)', 0); c.save(); c.beginPath(); headPath(c, hw * 1.02, hh * 1.02, sp); c.clip();
      shape(c, cc => { cc.moveTo(-hw * 0.7, hh * 0.05); cc.quadraticCurveTo(-hw * 0.5, hh * 0.5, ox, hh * 0.52); cc.quadraticCurveTo(ox + hw * 0.55, hh * 0.5, hw * 1.0, hh * 0.1); cc.lineTo(hw * 1.1, hh * 1.4); cc.lineTo(-hw * 1.1, hh * 1.4); cc.closePath(); }, vgrad(c, 0, hh * 1.2, shade(fcol, 0.1), shade(fcol, -0.2)), 0);
      c.strokeStyle = rgba(shade(fcol, -0.4), 0.4); c.lineWidth = OL * 0.4; for (let i = 0; i < 9; i++) { const x = -hw * 0.6 + i * hw * 0.18; c.beginPath(); c.moveTo(x, hh * 0.55); c.lineTo(x + hw * 0.05, hh * 0.95); c.stroke(); } c.restore();
      (FLAT ? drawMouthA : drawMouth2)(c, sp, g, o, ox + hw * 0.12, hh * 0.62); }
    if (mus) { const th = (mus === 'thin' ? 0.5 : 1) * (FLAT ? 1.5 : 1), mx = ox + hw * 0.12, my = hh * 0.5;
      [-1, 1].forEach(s => shape(c, cc => { cc.moveTo(mx, my - hh * 0.02); cc.quadraticCurveTo(mx + s * hw * 0.25, my - hh * 0.09 * th, mx + s * hw * (mus === 'thick' || mus === 'white' ? 0.5 : 0.4) * (FLAT ? 1.22 : 1), my + hh * (mus === 'thick' ? 0.08 : 0.03)); cc.quadraticCurveTo(mx + s * hw * 0.3, my + hh * 0.06 * th, mx, my + hh * 0.05 * th); cc.closePath(); }, vgrad(c, my - hh * 0.1, my + hh * 0.08, shade(fcol, 0.15), shade(fcol, -0.15)), OL * 0.4, shade(fcol, -0.5))); }
    // forehead marks
    if (sp.acc.bindi) shape(c, cc => cc.arc(ox + hw * 0.04, eyeY - eh * mk, hw * 0.07, 0, 2 * PI), '#c62828', OL * 0.3, '#7f0000');
    if (sp.acc.tilak) { c.fillStyle = '#ff8f00'; c.beginPath(); c.ellipse(ox + hw * 0.04, eyeY - eh * (mk + 0.6), hw * 0.06, hh * 0.16, 0, 0, 2 * PI); c.fill(); c.fillStyle = '#c62828'; c.beginPath(); c.arc(ox + hw * 0.04, eyeY - eh * (mk - 0.1), hw * 0.05, 0, 2 * PI); c.fill(); }
    // hair over forehead (hidden under a turban)
    if (!sp.acc.turban) drawHairFront(c, sp, g, o);
    // headwear
    if (sp.acc.turban) { const tc = typeof sp.acc.turban === 'string' ? sp.acc.turban : '#e67e22';
      shape(c, cc => { cc.moveTo(-hw * 1.08, -hh * 0.18); cc.bezierCurveTo(-hw * 1.3, -hh * 1.35, hw * 0.1, -hh * 1.6, hw * 0.55, -hh * 1.42); cc.bezierCurveTo(hw * 1.2, -hh * 1.25, hw * 1.22, -hh * 0.6, hw * 1.06, -hh * 0.3); cc.quadraticCurveTo(hw * 0.2, -hh * 0.62, -hw * 1.08, -hh * 0.18); }, vgrad(c, -hh * 1.5, -hh * 0.2, shade(tc, 0.18), shade(tc, -0.2)), OL, lineOf(tc));
      c.save(); c.strokeStyle = rgba(shade(tc, -0.4), 0.7); c.lineWidth = OL * 0.7; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-hw * 1.02, -hh * (0.35 + i * 0.22)); c.quadraticCurveTo(hw * 0.1, -hh * (0.85 + i * 0.18), hw * 1.06, -hh * (0.45 + i * 0.22)); c.stroke(); }
      c.strokeStyle = rgba(shade(tc, 0.4), 0.6); c.lineWidth = OL * 0.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-hw * 0.9, -hh * (0.5 + i * 0.22)); c.quadraticCurveTo(hw * 0.1, -hh * (0.95 + i * 0.18), hw * 0.95, -hh * (0.58 + i * 0.22)); c.stroke(); } c.restore();
      shape(c, cc => { cc.moveTo(-hw * 0.95, -hh * 0.75); cc.quadraticCurveTo(-hw * 1.45, -hh * 0.95, -hw * 1.35, -hh * 0.45); cc.quadraticCurveTo(-hw * 1.2, -hh * 0.2, -hw * 0.98, -hh * 0.3); cc.closePath(); }, vgrad(c, -hh, -hh * 0.2, shade(tc, 0.05), shade(tc, -0.25)), OL, lineOf(tc)); }
    if (sp.acc.cap) shape(c, cc => { cc.moveTo(-hw * 0.95, -hh * 0.6); cc.lineTo(-hw * 0.7, -hh * 1.25); cc.quadraticCurveTo(hw * 0.1, -hh * 1.05, hw * 0.85, -hh * 1.2); cc.lineTo(hw * 0.98, -hh * 0.55); cc.quadraticCurveTo(0, -hh * 0.75, -hw * 0.95, -hh * 0.6); }, vgrad(c, -hh * 1.25, -hh * 0.55, '#ffffff', '#d9d9d9'), OL, '#777');
    if (o.expr === 'scared' && !sp.horror) shape(c, cc => { cc.moveTo(hw * 0.95, -hh * 0.6); cc.quadraticCurveTo(hw * 1.1, -hh * 0.35, hw * 0.95, -hh * 0.3); cc.quadraticCurveTo(hw * 0.82, -hh * 0.38, hw * 0.95, -hh * 0.6); }, '#b3e5fc', OL * 0.4, '#4fc3f7');
    }

  function drawMouth2(c, sp, g, o, mx, my) {
    const hw = g.hw, OL = o.OL, ex = o.expr, skin = sp.skin;
    let [op, w, rnd] = MOUTH[o.vis] || MOUTH.X;
    if (o.vis === 'X' && o.open) { op = o.open * 0.9; w = 0.52; } else if (o.vis === 'X') { if (ex === 'surprised') { op = 0.32; w = 0.26; rnd = 1; } if (ex === 'scared') { op = 0.18; w = 0.4; } if (ex === 'happy') { op = 0.12; w = 0.55; } }
    if (sp.horror && o.vis === 'X') { op = 0.1; w = 0.5; }
    const smile = ({ happy: 0.16, sad: -0.12, angry: -0.08, scared: -0.04, surprised: 0, neutral: 0.04 }[ex] ?? 0.04) + (o.smile || 0);
    const W = hw * w * 0.95, Hh = hw * op * 0.62, sy = smile * hw, lip = mix(skin, sp.fem && !g.child ? '#b8324a' : '#a8504a', sp.fem && !g.child ? 0.62 : 0.4), lineC = shade(lip, -0.45);
    const L0 = [mx - W / 2, my - sy], R0 = [mx + W / 2, my - sy];
    if (op < 0.03) { // closed: upper lip, lower lip, line
      shape(c, cc => { cc.moveTo(L0[0], L0[1]); cc.quadraticCurveTo(mx - W * 0.2, my - hw * 0.07, mx, my - hw * 0.045); cc.quadraticCurveTo(mx + W * 0.2, my - hw * 0.08, R0[0], R0[1]); cc.quadraticCurveTo(mx, my + sy * 0.9, L0[0], L0[1]); }, shade(lip, -0.08), 0);
      shape(c, cc => { cc.moveTo(L0[0] + W * 0.08, L0[1] + hw * 0.01); cc.quadraticCurveTo(mx, my + sy * 0.9 + hw * 0.16, R0[0] - W * 0.08, R0[1] + hw * 0.01); cc.quadraticCurveTo(mx, my + sy * 0.9, L0[0] + W * 0.08, L0[1] + hw * 0.01); }, lip, 0);
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.ellipse(mx + W * 0.05, my + sy * 0.6 + hw * 0.075, W * 0.16, hw * 0.022, 0, 0, 2 * PI); c.fill();
      c.strokeStyle = lineC; c.lineWidth = OL * (o.vis === 'A' ? 1.2 : 0.9); c.lineCap = 'round'; c.beginPath(); c.moveTo(L0[0], L0[1]); c.quadraticCurveTo(mx, my + sy * 0.9, R0[0], R0[1]); c.stroke();
      if (ex === 'happy') { c.lineWidth = OL * 0.6; [L0, R0].forEach(([x, y], i) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (i ? 1 : -1) * hw * 0.05, y - hw * 0.05); c.stroke(); }); }
      return;
    }
    const top = my - Hh * 0.35, bot = my + Hh * 0.85;
    const path = cc => { cc.moveTo(L0[0], L0[1] + sy * 0.3);
      if (rnd > 0) cc.ellipse(mx, my + Hh * 0.22, W / 2, Hh * 0.62 + hw * 0.02, 0, PI, 3 * PI);
      else { cc.quadraticCurveTo(mx, top - Hh * 0.3 + sy * 0.3, R0[0], R0[1] + sy * 0.3); cc.quadraticCurveTo(mx, bot + Hh * 0.35 + sy * 0.8, L0[0], L0[1] + sy * 0.3); }
      cc.closePath(); };
    // lips ring
    c.beginPath(); path(c); c.lineJoin = 'round'; c.lineWidth = hw * 0.11; c.strokeStyle = lip; c.stroke();
    c.lineWidth = hw * 0.11 + OL * 1.2; c.globalCompositeOperation = 'destination-over'; c.strokeStyle = lineC; c.stroke(); c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#4a0f12'; c.fill(); c.save(); c.beginPath(); path(c); c.clip();
    const v = o.vis;
    if (v !== 'F' && v !== 'E') { c.fillStyle = '#fbfaf6'; c.fillRect(mx - W, my - hw, W * 2, hw - Hh * 0.05 + Math.min(Hh * 0.28, hw * 0.07)); if (v === 'B' || v === 'G') { c.fillRect(mx - W, my + Hh * 0.3, W * 2, hw); } }
    if (v === 'D' || v === 'C' || v === 'H') { c.fillStyle = '#d9666a'; c.beginPath(); c.ellipse(mx + W * 0.05, v === 'H' ? top + Hh * 0.5 : bot + Hh * 0.05, W * 0.3, Hh * 0.35, 0, 0, 2 * PI); c.fill(); }
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = hw * 0.025; c.beginPath(); c.moveTo(mx - W * 0.1, bot + Hh * 0.35 + hw * 0.04); c.lineTo(mx + W * 0.15, bot + Hh * 0.35 + hw * 0.04); c.stroke();
  }

  // ---------- human body (v2) ----------
  function drawHuman(c, sp, g, P, o) {
    const OL = o.OL, skin = sp.skin, sOL = lineOf(skin), of = sp.outfit, st = of.style, w = g.wide;
    const top = of.top, bot = of.bottom || top, acc = of.accent || shade(top, -0.3), gold = '#e8b923';
    const hips = { f: [g.hipX * w, g.hipY], b: [-g.hipX * w * 0.85, g.hipY] }, shs = { f: [g.shX * w * 0.86, g.shY + 1.6], b: [-g.shX * w * 0.74, g.shY + 1.6] };
    const L = {}; ['f', 'b'].forEach(k => { L[k] = chain(hips[k], P.leg[k], g.thigh, g.shin); });
    if (sp.horror) P.feetBack = true;
    const low = Math.max(L.f[2][1], L.b[2][1]), ground = -g.foot * 0.32 - low;
    const lift = (P.lift || 0) + (sp.horror ? 6 + 2.5 * sin(o.t * 2) : 0);
    c.save(); c.translate(P.dx || 0, ground - lift);
    if (P.sit) { // wooden stool
      const sy = g.hipY + 3.5, sw = g.hipX * 3.6, wood = '#8d5a2b';
      [-1, 1].forEach(s => limbs(c, [[[s * sw * 0.8, sy + 2], [s * sw * 0.86, -ground + lift - 0.5], 0.9, 0.8]], shade(wood, -0.1), OL, lineOf(wood)));
      shape(c, cc => cc.rect(-sw, sy, sw * 2, 3), vgrad(c, sy, sy + 3, shade(wood, 0.15), shade(wood, -0.2)), OL, lineOf(wood));
    }
    const lean = (fn) => { c.save(); c.translate(0, g.hipY); c.rotate(P.lean); c.translate(0, -g.hipY); fn(); c.restore(); };
    if (sp.acc.stick && !(P.hold && P.hold.f) && (P.gesture || P.arm.f[0] > 1)) { const t2 = P.arm.f; P.arm.f = [0.12, 0.2]; P.arm.b = [-t2[0], t2[1]]; } // keep the walking stick on the ground, gesture with the other hand
    const A = {}; ['f', 'b'].forEach(k => { A[k] = chain(shs[k], P.arm[k], g.ua, g.fa); });
    if (P.namaste) { const T = [g.shX * 0.35, g.shY + (g.hipY - g.shY) * 0.36]; A.f = chain(shs.f, ik(shs.f, [T[0] + 0.4, T[1]], g.ua, g.fa, 1), g.ua, g.fa); A.b = chain(shs.b, ik(shs.b, [T[0] - 0.4, T[1]], g.ua, g.fa, -1), g.ua, g.fa); }
    const [ra0, ra1, ra2] = g.rA, [rl0, rl1, rl2] = g.rL;
    const sleeve = { kurta_dhoti: 'full', kurta_pajama: 'full', shirt_pant: 'full', salwar: 'elbow', school: 'half', frock: 'puff', saree: 'half', vest_lungi: 'none' }[st] || 'full';
    let lateHeld = null;
    const drawArm = (k, back) => lean(() => {
      const [S, E, Hd] = A[k], dk = back ? -0.1 : 0;
      limbs(c, [[S, E, ra0, ra1], [E, Hd, ra1, ra2]], shade(skin, dk), OL, sOL);
      const scol = shade(st === 'saree' ? acc : top, dk), sl = lineOf(scol);
      if (sleeve === 'full') { const M = [E[0] + (Hd[0] - E[0]) * 0.86, E[1] + (Hd[1] - E[1]) * 0.86]; limbs(c, [[S, E, ra0 * 1.14, ra1 * 1.14], [E, M, ra1 * 1.14, ra2 * 1.3]], scol, OL, sl);
        c.strokeStyle = rgba(sl, 0.4); c.lineWidth = OL * 0.6; c.beginPath(); c.moveTo(E[0] - 1, E[1] - 1.5); c.quadraticCurveTo(E[0] + 0.6, E[1], E[0] - 0.4, E[1] + 1.6); c.stroke();
        if (st !== 'shirt_pant') dotsAlong(c, [M[0] - 1.2, M[1]], [M[0] + 1.2, M[1]], 3, 0.28, gold); }
      else if (sleeve === 'elbow') { const M = [S[0] + (E[0] - S[0]) * 1.05, S[1] + (E[1] - S[1]) * 1.05]; limbs(c, [[S, M, ra0 * 1.25, ra1 * 1.3]], scol, OL, sl); }
      else if (sleeve === 'half') { const M = [S[0] + (E[0] - S[0]) * 0.48, S[1] + (E[1] - S[1]) * 0.48]; limbs(c, [[S, M, ra0 * 1.22, ra0 * 1.12]], scol, OL, sl); if (st === 'saree') dotsAlong(c, [M[0] - 1.3, M[1]], [M[0] + 1.3, M[1]], 3, 0.25, gold); }
      else if (sleeve === 'puff') { const M = [S[0] + (E[0] - S[0]) * 0.35, S[1] + (E[1] - S[1]) * 0.35]; shape(c, cc => cc.ellipse((S[0] + M[0]) / 2, (S[1] + M[1]) / 2, ra0 * 1.6, ra0 * 1.35, 0, 0, 2 * PI), hgrad(c, S[0] - 3, S[0] + 3, scol), OL, sl); }
      if (P.hold && P.hold[k] && !P.namaste) {
        // A prop in the far hand would vanish behind the torso: draw the forearm, fist and prop later, over the body.
        if (back && k === 'b' && !P.front) { lateHeld = { Hd, E, info: P.hold[k], dk }; return; }
        drawHeld(c, Hd, E, sp, g, P.hold[k], OL, sOL, o.t); return; }
      drawHand(c, Hd, E, sp, g, P.handsOpen || P.namaste, OL, sOL);
      if (k === 'f' && sp.acc.stick && !P.namaste) { limbs(c, [[[Hd[0] + 1, Hd[1] - 7], [Hd[0] + 4.5, -ground + lift + 0.3], 0.75, 0.65]], '#7a5230', OL, '#3e2a18'); drawHand(c, Hd, E, sp, g, false, OL, sOL); }
      if (k === 'b' && sp.acc.book && !P.namaste && !P.front && P.arm.b[0] < 1) { c.save(); c.translate(Hd[0], Hd[1]); c.rotate(-0.25); shape(c, cc => cc.rect(-3.2, -5.5, 6.4, 8.5), vgrad(c, -5.5, 3, '#d32f2f', '#8e1b1b'), OL, '#4a0e0e'); c.fillStyle = '#fff8e1'; c.fillRect(-2.6, -5.2, 0.9, 7.8); c.restore(); drawHand(c, Hd, E, sp, g, false, OL, sOL); }
    });
    // legs
    const legCol = { kurta_pajama: bot, shirt_pant: bot, salwar: bot }[st];
    const drawLeg = (k, back) => {
      const [Hp, K, An] = L[k], dk = back ? -0.1 : 0;
      if (legCol) { const lc = shade(legCol, dk); limbs(c, [[Hp, K, rl0 * (st === 'salwar' ? 1.25 : 1.12), rl1 * (st === 'salwar' ? 1.3 : 1.12)], [K, An, rl1 * (st === 'salwar' ? 1.3 : 1.12), rl2 * (st === 'salwar' ? 1.0 : 1.15)]], lc, OL, lineOf(lc));
        if (st === 'salwar') dotsAlong(c, [An[0] - 1.6, An[1] - 0.6], [An[0] + 1.6, An[1] - 0.6], 4, 0.25, gold); }
      else limbs(c, [[Hp, K, rl0, rl1], [K, An, rl1, rl2]], shade(skin, dk), OL, sOL);
      if (st === 'school') { const lc = shade(bot, dk); const M = [Hp[0] + (K[0] - Hp[0]) * 0.62, Hp[1] + (K[1] - Hp[1]) * 0.62]; limbs(c, [[Hp, M, rl0 * 1.3, rl1 * 1.45]], lc, OL, lineOf(lc));
        const S2 = [K[0] + (An[0] - K[0]) * 0.62, K[1] + (An[1] - K[1]) * 0.62]; limbs(c, [[S2, An, rl2 * 1.2, rl2 * 1.15]], shade('#f5f5f5', dk), OL, '#888'); }
      // foot
      const dir = P.feetBack ? -1 : 1, shoe = st === 'shirt_pant' || st === 'school', fl = g.foot, fx = An[0] + dir * fl * 0.42, fy = An[1] + fl * 0.2;
      if (shoe) shape(c, cc => { cc.moveTo(An[0] - dir * fl * 0.25, An[1] - 0.6); cc.quadraticCurveTo(fx + dir * fl * 0.55, fy - fl * 0.42, fx + dir * fl * 0.6, fy + fl * 0.12); cc.lineTo(An[0] - dir * fl * 0.3, fy + fl * 0.14); cc.closePath(); }, vgrad(c, fy - fl * 0.4, fy + fl * 0.12, shade('#2b2b2b', 0.25 + dk), '#111'), OL, '#000');
      else { shape(c, cc => cc.ellipse(fx + dir * fl * 0.05, fy + fl * 0.1, fl * 0.68, fl * 0.12, 0, 0, 2 * PI), st === 'saree' || st === 'frock' ? '#8e2430' : '#6d4c41', OL * 0.6, '#2a1a12');
        shape(c, cc => { cc.moveTo(An[0] - dir * fl * 0.25, An[1] - 0.4); cc.quadraticCurveTo(fx + dir * fl * 0.6, fy - fl * 0.35, fx + dir * fl * 0.58, fy + fl * 0.02); cc.lineTo(An[0] - dir * fl * 0.32, fy + fl * 0.04); cc.closePath(); }, vgrad(c, fy - fl * 0.4, fy, shade(skin, dk), shade(skin, -0.12 + dk)), OL * 0.8, sOL);
        c.strokeStyle = st === 'saree' || st === 'frock' ? '#8e2430' : '#5d4037'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(fx - dir * fl * 0.15, fy - fl * 0.18); c.lineTo(fx + dir * fl * 0.25, fy - fl * 0.05); c.stroke();
        if (sp.fem && !g.child) { c.strokeStyle = '#cfd8dc'; c.lineWidth = 0.45; c.beginPath(); c.ellipse(An[0], An[1] - 0.2, rl2 * 1.15, 0.45, 0, 0, 2 * PI); c.stroke(); } }
    };
    const headTf = fn => lean(() => { c.save(); c.translate(0, g.neck); c.rotate(P.head + (o.tilt || 0)); c.translate(0, g.headY - g.neck); fn(); c.restore(); });
    // ---- back layer ----
    if (sp.hair.style === 'long' || sp.hair.style === 'braid') headTf(() => { const hw = g.hw, hh = g.hh, H = hairCols(sp);
      if (sp.hair.style === 'long') shape(c, cc => { cc.moveTo(-hw * 1.02, -hh * 0.4); cc.bezierCurveTo(-hw * 1.5 + sin(o.t * 1.7) * 0.4, hh * 1.4, -hw * 1.3, hh * 3.2, -hw * 0.6, hh * 3.5); cc.lineTo(hw * 0.9, hh * 3.2); cc.bezierCurveTo(hw * 1.2, hh * 1.8, hw * 1.15, hh * 0.4, hw * 1.0, -hh * 0.3); cc.bezierCurveTo(hw * 0.5, -hh * 1.2, -hw * 0.6, -hh * 1.2, -hw * 1.02, -hh * 0.4); }, vgrad(c, -hh, hh * 3.5, H.hc, H.dk), OL, H.line);
      else { for (let i = 0; i < 7; i++) shape(c, cc => cc.ellipse(-hw * 0.85 - i * 0.12, hh * (0.55 + i * 0.5), hw * 0.26, hh * 0.3, 0.35 * (i % 2 ? 1 : -1), 0, 2 * PI), vgrad(c, hh * (0.3 + i * 0.5), hh * (0.85 + i * 0.5), H.lt, H.dk), OL * 0.8, H.line);
        shape(c, cc => cc.ellipse(-hw * 0.85 - 0.84, hh * 3.98, hw * 0.13, hh * 0.18, 0, 0, 2 * PI), '#e53935', OL * 0.5, lineOf('#e53935')); } });
    if (st === 'saree') lean(() => { const x = shs.b[0]; shape(c, cc => { cc.moveTo(x + 1, g.shY - 1.5); cc.bezierCurveTo(x - 6 - sin(o.t * 2) * 1.2, g.shY + 12, x - 7, g.hipY + 4, x - 5.5, g.hipY + 14); cc.lineTo(x + 1.5, g.hipY + 12); cc.bezierCurveTo(x + 0.5, g.hipY, x + 2.5, g.shY + 8, x + 3.5, g.shY + 2); cc.closePath(); }, hgrad(c, x - 8, x + 3, shade(top, -0.08)), OL, lineOf(top));
      c.save(); c.strokeStyle = acc; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 5.5, g.hipY + 14); c.lineTo(x + 1.5, g.hipY + 12); c.stroke(); c.restore(); });
    if (!P.front) drawArm('b', true);
    drawLeg('b', true); drawLeg('f', false);
    // ---- lower garments ----
    const xs = [L.f[1][0], L.b[1][0], L.f[2][0], L.b[2][0]], x0 = Math.min(...xs), x1 = Math.max(...xs), tw = g.torsoW * w * 0.5;
    if (st === 'saree') {
      const yb = P.sit ? Math.max(L.f[1][1], L.b[1][1]) + 16 : low - 0.6, top0 = g.hipY - 5, wd = tw * 1.02, xl = Math.min(x0, -wd) - 3.5, xr = Math.max(x1, wd) + 3.5;
      shape(c, cc => { cc.moveTo(-wd, top0); cc.lineTo(wd, top0); cc.bezierCurveTo(wd + 2.5, top0 + 10, xr, yb - 18, xr, yb); cc.quadraticCurveTo((xl + xr) / 2, yb + 1.2, xl, yb); cc.bezierCurveTo(xl, yb - 18, -wd - 2, top0 + 10, -wd, top0); }, hgrad(c, xl, xr, bot), OL, lineOf(bot));
      c.save(); c.beginPath(); c.moveTo(-wd, top0); c.lineTo(wd, top0); c.lineTo(xr, yb); c.quadraticCurveTo((xl + xr) / 2, yb + 1.2, xl, yb); c.closePath(); c.clip();
      // pleats
      c.strokeStyle = rgba(shade(bot, -0.4), 0.45); c.lineWidth = 0.45; const pc = (x0 + x1) / 2 + 1.5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(1.5 + i * 0.9, top0 + 4); c.quadraticCurveTo(pc + i * 1.6, (top0 + yb) / 2, pc + i * 2.4, yb); c.stroke(); }
      c.fillStyle = rgba(shade(bot, 0.5), FLAT ? 0 : 0.25); if (!FLAT) for (let y = top0 + 6; y < yb - 6; y += 4.5) for (let x = xl + (y % 9 ? 2 : 4); x < xr; x += 4.5) { c.beginPath(); c.arc(x, y, 0.32, 0, 2 * PI); c.fill(); }
      motifBand(c, xl - 2, xr + 2, yb + 0.6, 3.2, acc, gold); c.restore();
    } else if (st === 'frock') {
      const yb = g.hipY + g.thigh * 0.78, wd = tw * 0.95, xl = Math.min(x0, -wd) - 5, xr = Math.max(x1, wd) + 5;
      shape(c, cc => { cc.moveTo(-wd, g.hipY - 6); cc.lineTo(wd, g.hipY - 6); cc.quadraticCurveTo(xr - 1, yb - 8, xr, yb); for (let i = 0; i <= 6; i++) { const x = xr - (xr - xl) * i / 6; cc.quadraticCurveTo(x + (xr - xl) / 12, yb + 1.6, x, yb); } cc.quadraticCurveTo(xl + 1, yb - 8, -wd, g.hipY - 6); }, hgrad(c, xl, xr, bot), OL, lineOf(bot));
      c.strokeStyle = rgba(shade(bot, -0.4), 0.4); c.lineWidth = 0.5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 2.5, g.hipY - 4); c.lineTo(i * 4.2, yb - 1); c.stroke(); }
      c.fillStyle = acc; c.fillRect(xl + 0.5, yb - 2.6, xr - xl - 1, 1.6);
    } else if (st === 'vest_lungi' && P.sit) {
      ['b', 'f'].forEach(k => { const [Hp, K, An] = L[k], M = [K[0] + (An[0] - K[0]) * 0.45, K[1] + (An[1] - K[1]) * 0.45]; limbs(c, [[Hp, K, rl0 * 1.6, rl1 * 1.8], [K, M, rl1 * 1.8, rl2 * 2.1]], shade(bot, k === 'b' ? -0.08 : 0), OL, lineOf(bot)); });
      shape(c, cc => cc.ellipse(0, g.hipY, tw * 1.0, 4, 0, 0, 2 * PI), hgrad(c, -tw, tw, bot), OL, lineOf(bot));
    } else if (st === 'vest_lungi') {
      const yb = P.sit ? g.hipY + 12 : g.hipY + g.thigh + g.shin * 0.6, wd = tw * 1.0, xl = x0 - 3.5, xr = x1 + 3.5;
      shape(c, cc => { cc.moveTo(-wd, g.hipY - 3); cc.lineTo(wd, g.hipY - 3); cc.lineTo(xr, yb); cc.lineTo(xl, yb); cc.closePath(); }, hgrad(c, xl, xr, bot), OL, lineOf(bot));
      c.save(); c.beginPath(); c.moveTo(-wd, g.hipY - 3); c.lineTo(wd, g.hipY - 3); c.lineTo(xr, yb); c.lineTo(xl, yb); c.closePath(); c.clip();
      c.strokeStyle = rgba(acc, 0.7); c.lineWidth = 0.7; for (let y = g.hipY; y < yb; y += 3.2) { c.beginPath(); c.moveTo(xl - 3, y); c.lineTo(xr + 3, y); c.stroke(); } for (let x = xl - 3; x < xr + 3; x += 3.2) { c.beginPath(); c.moveTo(x, g.hipY - 3); c.lineTo(x + 1.5, yb); c.stroke(); } c.restore();
    } else if (st === 'kurta_dhoti') { // dhoti wraps each leg to mid-shin + centre pleats
      const dcol = bot;
      ['b', 'f'].forEach(k => { const [Hp, K, An] = L[k], M = [K[0] + (An[0] - K[0]) * 0.6, K[1] + (An[1] - K[1]) * 0.6]; limbs(c, [[Hp, K, rl0 * 1.55, rl1 * 1.7], [K, M, rl1 * 1.7, rl2 * 1.9]], shade(dcol, k === 'b' ? -0.08 : 0), OL, lineOf(dcol));
        c.strokeStyle = rgba(shade(dcol, -0.45), 0.4); c.lineWidth = 0.5; c.beginPath(); c.moveTo(K[0] - 1.5, K[1] - 4); c.quadraticCurveTo(K[0] + 1.8, K[1], M[0] - 1, M[1] - 1); c.stroke(); });
      const kx = (L.f[1][0] + L.b[1][0]) / 2, ky = (L.f[1][1] + L.b[1][1]) / 2;
      shape(c, cc => { cc.moveTo(-2.5, g.hipY - 2); cc.lineTo(2.5, g.hipY - 2); cc.lineTo(kx + 2.2, ky + 4); cc.lineTo(kx - 2.2, ky + 4); cc.closePath(); }, hgrad(c, kx - 3, kx + 3, dcol), OL * 0.8, lineOf(dcol));
      c.strokeStyle = rgba(shade(dcol, -0.45), 0.45); c.lineWidth = 0.4; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 1.2, g.hipY); c.lineTo(kx + i * 1.4, ky + 3.5); c.stroke(); }
      if (acc) { c.strokeStyle = acc; c.lineWidth = 0.8; c.beginPath(); c.moveTo(kx - 2.2, ky + 3.6); c.lineTo(kx + 2.2, ky + 3.6); c.stroke(); }
    }
    // ---- neck + torso ----
    lean(() => {
      const nT = [g.hw * 0.12, g.neck - 3], nB = [0, g.shY + 2.5], nr = g.hw * (g.child ? 0.42 : g.fem ? 0.34 : 0.4);
      limbs(c, [[nT, nB, nr, nr * 1.1]], skin, OL, sOL);
      c.save(); c.beginPath(); capPath(c, nT, nB, nr, nr * 1.1); c.clip(); if (FLAT) { c.fillStyle = shade(skin, -0.2); c.beginPath(); c.ellipse(nr * 0.3, g.neck - 1.5, nr * 1.6, 2.6, 0.15, 0, 2 * PI); c.fill(); } else { const ns = c.createLinearGradient(0, g.neck - 2, 0, g.neck + 3); ns.addColorStop(0, 'rgba(80,40,20,0.4)'); ns.addColorStop(1, 'rgba(80,40,20,0)'); c.fillStyle = ns; c.fillRect(-nr * 1.3, g.neck - 3, nr * 2.8, 6); } c.restore();
      let hem = { kurta_dhoti: g.hipY + 15, kurta_pajama: g.hipY + 16, salwar: g.hipY + 19, saree: g.hipY - 3, frock: g.hipY - 3, school: g.hipY + 1.5, shirt_pant: g.hipY + 2, vest_lungi: g.hipY + 1 }[st] ?? g.hipY + 2;
      if (P.sit && hem > g.hipY + 5) hem = g.hipY + 6;
      const br = 1 + P.breathe * 0.012, wy = g.shY + (g.hipY - g.shY) * 0.62, ww = tw * g.waist * (sp.belly ? 1.35 : 1), hw2 = tw * (g.fem ? 1.0 : 0.92), sw = tw * 1.04;
      const flare = hem > g.hipY + 8 ? 1.5 : 0;
      const torso = cc => { cc.moveTo(-sw * 0.85, g.shY - 0.5); cc.quadraticCurveTo(0, g.shY - 2.2, sw * 0.9, g.shY - 0.5); cc.quadraticCurveTo(sw * 1.08, g.shY + 1.5, sw, g.shY + 6);
        cc.bezierCurveTo(sw * 0.98, wy - 6, ww + (sp.belly ? 2 : 0), wy - 2, ww, wy); cc.bezierCurveTo(ww + 0.5, wy + 4, hw2 + flare, hem - 6, hw2 + flare * 1.5, hem);
        cc.quadraticCurveTo(0, hem + 1.2, -hw2 - flare * 1.5, hem); cc.bezierCurveTo(-hw2 - flare, hem - 6, -ww * 0.95 - 0.5, wy + 4, -ww * 0.95, wy); cc.bezierCurveTo(-ww * 0.95, wy - 2, -sw * 0.92, wy - 6, -sw * 0.9, g.shY + 6); cc.quadraticCurveTo(-sw * 1.02, g.shY + 1.5, -sw * 0.85, g.shY - 0.5); cc.closePath(); };
      c.save(); c.translate(0, g.shY); c.scale(1, br); c.translate(0, -g.shY);
      if (st === 'saree') {
        shape(c, torso, hgrad(c, -sw, sw, skin), OL, sOL); // midriff skin
        const by = g.shY + (wy - g.shY) * 0.62; // blouse bottom
        shape(c, cc => { cc.moveTo(-sw * 0.85, g.shY - 0.5); cc.quadraticCurveTo(0, g.shY - 2.2, sw * 0.9, g.shY - 0.5); cc.quadraticCurveTo(sw * 1.08, g.shY + 1.5, sw, g.shY + 6); cc.lineTo(sw * 0.94, by); cc.quadraticCurveTo(0, by + 1.2, -sw * 0.88, by); cc.lineTo(-sw * 0.9, g.shY + 6); cc.quadraticCurveTo(-sw * 1.02, g.shY + 1.5, -sw * 0.85, g.shY - 0.5); }, hgrad(c, -sw, sw, acc), OL, lineOf(acc));
        c.strokeStyle = gold; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-sw * 0.88, by - 0.4); c.quadraticCurveTo(0, by + 0.8, sw * 0.94, by - 0.4); c.stroke();
        // pallu: from front-left shoulder across chest down to the right hip
        const pal = cc => { cc.moveTo(-sw * 0.95, g.shY - 1); cc.quadraticCurveTo(-sw * 0.3, g.shY - 2.4, sw * 0.05, g.shY - 1.2); cc.bezierCurveTo(sw * 0.6, wy - 6, sw * 1.05, wy, sw * 1.12, hem + 2); cc.lineTo(sw * 0.3, hem + 2.5); cc.bezierCurveTo(-sw * 0.1, wy, -sw * 0.75, g.shY + 9, -sw * 1.02, g.shY + 5); cc.closePath(); };
        shape(c, pal, hgrad(c, -sw, sw * 1.1, top), OL, lineOf(top));
        c.save(); c.beginPath(); pal(c); c.clip();
        c.strokeStyle = rgba(shade(top, -0.4), 0.4); c.lineWidth = 0.45; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-sw * 0.6 + i * 1.6, g.shY + 1); c.bezierCurveTo(sw * 0.2 + i * 1.4, wy - 7, sw * 0.6 + i, wy, sw * 0.5 + i * 1.6, hem + 2); c.stroke(); }
        c.fillStyle = rgba(shade(top, 0.5), 0.3); if (!FLAT) for (let y = g.shY + 3; y < hem; y += 3.6) for (let x = -sw; x < sw * 1.2; x += 3.6) { c.beginPath(); c.arc(x + (y % 7.2 ? 0 : 1.8), y, 0.3, 0, 2 * PI); c.fill(); }
        c.restore();
        c.save(); c.lineCap = 'round'; c.strokeStyle = acc; c.lineWidth = 1.7; c.beginPath(); c.moveTo(sw * 0.05, g.shY - 1.2); c.bezierCurveTo(sw * 0.6, wy - 6, sw * 1.05, wy, sw * 1.12, hem + 2); c.stroke();
        c.setLineDash([0.4, 0.9]); c.strokeStyle = gold; c.lineWidth = 0.55; c.stroke(); c.setLineDash([]); c.restore();
      } else {
        const tcol = st === 'vest_lungi' ? '#fafafa' : top;
        if (st === 'vest_lungi') shape(c, torso, hgrad(c, -sw, sw, skin), OL, sOL);
        const body = st === 'vest_lungi' ? cc => { cc.moveTo(-sw * 0.55, g.shY - 0.8); cc.quadraticCurveTo(-sw * 0.2, g.shY + 6, 0, g.shY + 7); cc.quadraticCurveTo(sw * 0.25, g.shY + 6, sw * 0.6, g.shY - 0.8); cc.lineTo(sw * 0.82, g.shY + 0.5); cc.quadraticCurveTo(sw * 0.7, g.shY + 4, sw * 0.98, g.shY + 7);
          cc.bezierCurveTo(sw * 0.98, wy - 6, ww, wy - 2, ww, wy); cc.lineTo(hw2, hem); cc.quadraticCurveTo(0, hem + 1, -hw2, hem); cc.lineTo(-ww * 0.95, wy); cc.bezierCurveTo(-ww * 0.95, wy - 2, -sw * 0.9, wy - 6, -sw * 0.9, g.shY + 7); cc.quadraticCurveTo(-sw * 0.7, g.shY + 4, -sw * 0.78, g.shY + 0.5); cc.closePath(); } : torso;
        shape(c, body, hgrad(c, -sw, sw, tcol), OL, lineOf(tcol));
        c.save(); c.beginPath(); body(c); c.clip();
        // folds
        c.strokeStyle = rgba(shade(tcol, -0.45), 0.35); c.lineWidth = 0.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-sw * 0.5, wy - 2); c.quadraticCurveTo(-sw * 0.2, wy + 1, -sw * 0.45, wy + 5); c.stroke();
        c.beginPath(); c.moveTo(sw * 0.55, g.shY + 7); c.quadraticCurveTo(sw * 0.4, wy - 4, sw * 0.62, wy); c.stroke();
        if (hem > g.hipY + 8) { c.beginPath(); c.moveTo(-hw2 * 0.6, hem - 7); c.lineTo(-hw2 * 0.75, hem); c.moveTo(hw2 * 0.5, hem - 8); c.lineTo(hw2 * 0.7, hem); c.stroke(); }
        if (st === 'kurta_dhoti' || st === 'kurta_pajama' || st === 'salwar') { // embroidered placket + collar + hem border
          const px = sw * 0.12; c.strokeStyle = shade(tcol, -0.35); c.lineWidth = 0.55; c.beginPath(); c.moveTo(px, g.shY - 1); c.lineTo(px, g.shY + 13); c.stroke();
          c.strokeStyle = acc; c.lineWidth = 0.9; c.beginPath(); c.moveTo(px - 1.6, g.shY - 1.2); c.lineTo(px - 1.6, g.shY + 13); c.moveTo(px + 1.6, g.shY - 1.2); c.lineTo(px + 1.6, g.shY + 13); c.stroke();
          if (!FLAT) for (let y = g.shY + 0.5; y < g.shY + 13; y += 1.6) { c.fillStyle = gold; c.beginPath(); c.arc(px - 1.6, y, 0.3, 0, 2 * PI); c.arc(px + 1.6, y + 0.8, 0.3, 0, 2 * PI); c.fill(); }
          [3, 7, 11].forEach(y => shape(c, cc => cc.arc(px, g.shY + y, 0.55, 0, 2 * PI), gold, 0.15, '#8d6e00'));
          if (hem > g.hipY + 8) { c.strokeStyle = acc; c.lineWidth = 1.0; c.beginPath(); c.moveTo(-hw2 - 3, hem - 1); c.quadraticCurveTo(0, hem + 0.2, hw2 + 3, hem - 1); c.stroke(); c.setLineDash([0.35, 0.8]); c.strokeStyle = gold; c.lineWidth = 0.5; c.stroke(); c.setLineDash([]); }
        }
        if (st === 'shirt_pant') { [5, 10, 15, 20].forEach(y => shape(c, cc => cc.arc(sw * 0.1, g.shY + y, 0.42, 0, 2 * PI), '#fff', 0.15, '#999')); c.strokeStyle = rgba(shade(tcol, -0.4), 0.5); c.lineWidth = 0.45; c.beginPath(); c.moveTo(sw * 0.1 - 0.9, g.shY + 3); c.lineTo(sw * 0.1 - 0.9, hem); c.stroke();
          shape(c, cc => cc.rect(-sw * 0.55, g.shY + 5, sw * 0.38, sw * 0.32), hgrad(c, -sw * 0.55, -sw * 0.17, shade(tcol, -0.05)), 0.3, lineOf(tcol)); }
        c.restore();
        if (st === 'shirt_pant' || st === 'school') { // collar
          [-1, 1].forEach(s => shape(c, cc => { cc.moveTo(sw * 0.1, g.shY + 2.5); cc.lineTo(sw * 0.1 + s * sw * 0.5, g.shY - 1); cc.lineTo(sw * 0.1 + s * sw * 0.42, g.shY + 3.2); cc.closePath(); }, shade(tcol, 0.05), OL * 0.6, lineOf(tcol)));
          if (st === 'shirt_pant') shape(c, cc => cc.rect(-hw2 - 0.4, hem - 2.2, hw2 * 2 + 0.8, 2.2), '#3e2723', 0.3, '#1b0f0a');
        }
        if (st === 'school') { shape(c, cc => { cc.moveTo(sw * 0.1 - 1, g.shY + 1.8); cc.lineTo(sw * 0.1 + 1, g.shY + 1.8); cc.lineTo(sw * 0.1 + 1.6, g.shY + 13); cc.lineTo(sw * 0.1, g.shY + 15); cc.lineTo(sw * 0.1 - 1.6, g.shY + 13); cc.closePath(); }, vgrad(c, g.shY, g.shY + 15, shade(acc, 0.1), shade(acc, -0.2)), OL * 0.6, lineOf(acc));
          if (sp.acc.bag) { c.save(); c.lineCap = 'round'; c.strokeStyle = '#3e2723'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-sw * 0.6, g.shY); c.lineTo(sw * 0.85, hem - 2); c.stroke(); c.strokeStyle = '#6d4c41'; c.lineWidth = 1.0; c.stroke(); c.restore(); } }
        if (st === 'frock') { c.fillStyle = acc; c.fillRect(-ww - 0.5, hem - 1.4, ww * 2 + 1, 1.4); dotsAlong(c, [-sw * 0.4, g.shY + 0.5], [sw * 0.5, g.shY + 0.5], 6, 0.35, '#fff'); }
        if (st === 'vest_lungi') { c.strokeStyle = rgba('#000000', 0.15); c.lineWidth = 0.4; for (let x = -sw * 0.8; x < sw; x += 1.2) { c.beginPath(); c.moveTo(x, g.shY + 7); c.lineTo(x, hem); c.stroke(); } }
      }
      c.restore();
      if (st === 'salwar' || sp.acc.shawl) { const dc = sp.acc.shawl || acc; shape(c, cc => { cc.moveTo(-sw * 1.0, g.shY - 0.5); cc.quadraticCurveTo(0, g.shY + 6, sw * 1.0, g.shY - 0.5); cc.lineTo(sw * 1.05, g.shY + 3); cc.quadraticCurveTo(0, g.shY + 10, -sw * 1.05, g.shY + 3); cc.closePath(); }, hgrad(c, -sw, sw, dc), OL, lineOf(dc));
        c.setLineDash([0.4, 0.9]); c.strokeStyle = gold; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-sw * 1.05, g.shY + 3); c.quadraticCurveTo(0, g.shY + 10, sw * 1.05, g.shY + 3); c.stroke(); c.setLineDash([]); }
      if (sp.acc.gamchha) { // गमछा: 'neck' = round the neck, both ends in front · 'shoulder' = over the front shoulder
        const gc = typeof sp.acc.gamchha === 'string' ? sp.acc.gamchha : '#d32f2f', gl = lineOf(gc), mode = sp.acc.gamchhaStyle || 'shoulder', sx = sw, gy = g.shY;
        const stripe = (build, y0, y1) => { c.save(); c.beginPath(); build(c); c.clip(); c.fillStyle = rgba(shade(gc, 0.45), 0.85); for (let y = y1 - 3.2; y < y1 + 1; y += 1.4) c.fillRect(-sx * 2, y, sx * 4, 0.45); c.fillStyle = shade(gc, -0.16); c.fillRect(-sx * 2, y0 - 2, sx * 0.0001, 1); c.restore(); };
        if (mode === 'neck') {
          const back = cc => { cc.moveTo(-sx * 0.32, gy - 1.8); cc.bezierCurveTo(-sx * 0.42, gy + 6, -sx * 0.3, wy - 2, -sx * 0.22, wy + 3); cc.lineTo(-sx * 0.02, wy + 2.4); cc.bezierCurveTo(-sx * 0.06, wy - 3, -sx * 0.06, gy + 6, sx * 0.02, gy); cc.closePath(); };
          shape(c, back, shade(gc, -0.14), OL, gl); stripe(back, gy, wy + 3);
          shape(c, cc => { cc.moveTo(-sx * 0.55, gy - 1.2); cc.quadraticCurveTo(sx * 0.05, gy + 3.6, sx * 0.62, gy - 1.4); cc.lineTo(sx * 0.55, gy - 3.6); cc.quadraticCurveTo(sx * 0.05, gy + 0.6, -sx * 0.48, gy - 3.4); cc.closePath(); }, hgrad(c, -sx * 0.6, sx * 0.6, gc), OL, gl);
          const front = cc => { cc.moveTo(sx * 0.22, gy - 0.5); cc.bezierCurveTo(sx * 0.5, gy + 7, sx * 0.36, wy - 1, sx * 0.46, wy + 5); cc.lineTo(sx * 0.82, wy + 4.2); cc.bezierCurveTo(sx * 0.72, wy - 2, sx * 0.78, gy + 6, sx * 0.58, gy - 1.2); cc.closePath(); };
          shape(c, front, hgrad(c, sx * 0.2, sx * 0.85, gc), OL, gl); stripe(front, gy, wy + 5);
          c.strokeStyle = gl; c.lineWidth = 0.35; for (let i = 0; i < 6; i++) { const x = sx * (0.48 + i * 0.065); c.beginPath(); c.moveTo(x, wy + 4.9 - i * 0.14); c.lineTo(x + 0.15, wy + 6.2 - i * 0.14); c.stroke(); }
        } else {
          const drape = cc => { cc.moveTo(sx * 0.32, gy - 1.6); cc.quadraticCurveTo(sx * 0.9, gy - 3.2, sx * 1.08, gy + 1.2); cc.bezierCurveTo(sx * 1.0, gy + 9, sx * 0.86, wy, sx * 0.9, wy + 7); cc.lineTo(sx * 0.42, wy + 6.4); cc.bezierCurveTo(sx * 0.46, wy - 1, sx * 0.62, gy + 8, sx * 0.32, gy - 1.6); cc.closePath(); };
          shape(c, drape, hgrad(c, sx * 0.3, sx * 1.1, gc), OL, gl); stripe(drape, gy, wy + 7);
          c.strokeStyle = gl; c.lineWidth = 0.35; for (let i = 0; i < 7; i++) { const x = sx * (0.44 + i * 0.068); c.beginPath(); c.moveTo(x, wy + 6.6 + i * 0.08); c.lineTo(x + 0.15, wy + 7.9 + i * 0.08); c.stroke(); }
          c.strokeStyle = rgba(gl, 0.5); c.lineWidth = 0.4; c.beginPath(); c.moveTo(sx * 0.7, gy + 1); c.quadraticCurveTo(sx * 0.66, gy + 10, sx * 0.7, wy + 5); c.stroke();
        }
      }
    });
    // ---- head ----
    headTf(() => {
      drawHead2(c, sp, g, o);
      const hw=g.hw,hh=g.hh,OL=o.OL;
    if (sp.acc.crown) {
      const gold=sp.acc.crown==='silver'?'#cddbea':'#ffcb4b';
      shape(c,q=>{q.moveTo(-hw,-hh*.48);q.lineTo(-hw*1.03,-hh*1.39);q.lineTo(-hw*.46,-hh*.99);
        q.lineTo(0,-hh*1.78);q.lineTo(hw*.5,-hh*.99);q.lineTo(hw*1.06,-hh*1.39);q.lineTo(hw,-hh*.48);
        q.quadraticCurveTo(0,-hh*.82,-hw,-hh*.48);q.closePath()},gold,OL*.85,'#803f26');
      for(let i=-2;i<=2;i++) {
        c.fillStyle=i===0?'#be214a':'#086c76';c.beginPath();
        c.ellipse(hw*i*.4,-hh*(i===0?1.03:.8),hw*(i===0 ? .15:.08),hh*(i===0 ? .28:.09),0,0,PI*2);c.fill();
      }
    }
    });
    if (P.front) drawArm('b', false);
    if (lateHeld) lean(() => { const { Hd, E, info, dk } = lateHeld, M = [E[0] + (Hd[0] - E[0]) * 0.35, E[1] + (Hd[1] - E[1]) * 0.35];
      limbs(c, [[M, Hd, ra1 * 0.92, ra2]], shade(skin, dk), OL, sOL); drawHeld(c, Hd, E, sp, g, info, OL, sOL, o.t); });
    drawArm('f', false);
    if (o.skel) { // 🦴 skeleton mode: bones + joints over the character (builder preview)
      const bone = (pts, col) => { c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1.5; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
        c.strokeStyle = col; c.lineWidth = 0.8; c.stroke(); pts.forEach(p => { c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0], p[1], 0.95, 0, 2 * PI); c.fill(); c.strokeStyle = col; c.lineWidth = 0.45; c.stroke(); }); c.restore(); };
      ['b', 'f'].forEach(k => bone(L[k], k === 'f' ? '#00e5ff' : '#ff4081'));
      lean(() => { bone([hips.b, [0, g.hipY], hips.f], '#ffeb3b'); bone([[0, g.hipY], [0, g.shY], [g.hw * 0.12, g.neck - 3]], '#ffeb3b'); bone([shs.b, [0, g.shY], shs.f], '#ffeb3b'); ['b', 'f'].forEach(k => bone(A[k], k === 'f' ? '#00e5ff' : '#ff4081')); });
      headTf(() => { c.save(); c.strokeStyle = 'rgba(255,235,59,0.9)'; c.lineWidth = 0.7; c.setLineDash([1.2, 0.9]); c.beginPath(); c.ellipse(0, 0, g.hw, g.hh, 0, 0, 2 * PI); c.stroke(); c.setLineDash([]); c.restore(); bone([[0, 0], [g.hw * 0.9, 0]], '#ffeb3b'); });
    }
    c.restore();
  }

  // ---------- ghost (sheet) ----------
  function drawGhost(c, sp, o, lt) { // friendly sheet ghost, soft glow + translucent gradient + cute face
    const fl = 8 + sin(lt * 2.2) * 4, OL = o.OL, col = sp.skin || '#f4f6ff'; c.save(); c.translate(0, -fl);
    const gr = c.createRadialGradient(0, -50, 5, 0, -50, 80); gr.addColorStop(0, 'rgba(190,225,255,0.45)'); gr.addColorStop(1, 'rgba(190,225,255,0)'); c.fillStyle = gr; c.fillRect(-90, -140, 180, 180);
    const pts = [[-24, -40], [-26, -95, 0, -98], [26, -95, 24, -40]];
    for (let i = 0; i <= 6; i++) { const x = 24 - i * 8, y = (i % 2 ? -4 : 2) + sin(lt * 4 + i) * 2.5; pts.push([x - 4, y + (i % 2 ? 3 : -3), x, y]); }
    const body = cc => { cc.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) cc.quadraticCurveTo(p[0], p[1], p[2], p[3]); else cc.lineTo(p[0], p[1]); } cc.closePath(); };
    const bg = c.createRadialGradient(-8, -78, 4, 0, -50, 60); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, col); bg.addColorStop(1, 'rgba(170,190,230,0.85)');
    c.globalAlpha *= 0.94; shape(c, body, bg, OL * 0.8, 'rgba(92,107,128,0.8)');
    [-1, 1].forEach(s => { const a = s > 0 ? 0.4 + sin(lt * 5) * 0.3 : -0.4; shape(c, cc => { cc.moveTo(s * 22, -62); cc.quadraticCurveTo(s * (36 + 5 * cos(a)), -62 + 14 * sin(a), s * 30, -44); cc.lineTo(s * 21, -48); cc.closePath(); }, bg, OL * 0.8, 'rgba(92,107,128,0.8)'); });
    c.globalAlpha /= 0.94;
    const bl = Math.max(0.12, o.blink), ex = o.expr;
    [-1, 1].forEach(s => { const x = 4 + s * 9, y = -70; c.fillStyle = '#1b1530'; c.beginPath(); c.ellipse(x, y, 4.6, 6.4 * bl * (ex === 'scared' || ex === 'surprised' ? 1.2 : 1), 0, 0, 2 * PI); c.fill();
      if (bl > 0.3) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 1.5, y - 2.2, 1.6, 0, 2 * PI); c.fill(); c.beginPath(); c.arc(x - 1.4, y + 2, 0.7, 0, 2 * PI); c.fill(); } });
    [-1, 1].forEach(s => { const r = c.createRadialGradient(4 + s * 15, -60, 0, 4 + s * 15, -60, 6); r.addColorStop(0, 'rgba(255,120,150,0.45)'); r.addColorStop(1, 'rgba(255,120,150,0)'); c.fillStyle = r; c.fillRect(4 + s * 15 - 6, -66, 12, 12); });
    const [op, w] = MOUTH[o.vis] || MOUTH.X;
    if (op < 0.05 && o.vis !== 'X' || (o.vis === 'X' && ex !== 'scared' && ex !== 'surprised')) { c.strokeStyle = '#1b1530'; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(-1, -56); c.quadraticCurveTo(4, ex === 'sad' ? -58 : -52, 9, -56); c.stroke(); }
    else { shape(c, cc => cc.ellipse(4, -54, 2.5 + w * 4, 1.5 + op * 9, 0, 0, 2 * PI), '#3a0f24', 0.5, '#1b1530'); c.fillStyle = '#e57373'; c.beginPath(); c.ellipse(4, -52 + op * 4, 1.8 + w * 2, 1 + op * 3, 0, 0, 2 * PI); c.fill(); }
    c.restore();
  }

  // ---------- animals (side view) ----------
  function drawAnimal(c, sp, P, o, action, lt) {
    const OL = o.OL, olc = o.olc, col = sp.skin, dk = sp.outfit?.accent || shade(col, -0.35), kind = sp.kind;
    const S = kind === 'cow' ? { bx: 26, by: -50, brx: 30, bry: 15, leg: 43, lw: 7, hx: 34, hy: -68, hr: 10 } : kind === 'cat' ? { bx: 0, by: -16, brx: 12, bry: 6.5, leg: 10, lw: 3.6, hx: 13, hy: -27, hr: 7 } : { bx: 0, by: -24, brx: 16, bry: 8.5, leg: 15, lw: 5, hx: 18, hy: -38, hr: 8.5 };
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

  // ---------- B3: moods, micro-expressions, jaw ----------
  function addBrow(b, o) { b = b || [0, 0]; const m = o.brow; return m ? [b[0] + m[0], b[1] + m[1]] : b; }
  function applyMood(o, st, lt, seed) {
    const M = MOODS[o.expr]; o.mood = M ? o.expr : ''; o.tilt = 0; o.smile = 0; o.open = 0; o.brow = null;
    if (M) { o.expr = M.base; if (M.look) o.look += M.look; if (M.lid != null) o.blink = Math.min(o.blink, M.lid); if (M.brow) o.brow = M.brow.slice(); o.tilt = M.tilt || 0; o.smile = M.smile || 0; o.open = M.open || 0;
      if (M.bob) o.tilt += 0.05 * sin(lt * 14); if (o.mood === 'cry') o.tilt += 0.02 * sin(lt * 9); if (o.mood === 'sleepy') o.tilt += 0.05 * sin(lt * 0.8); }
    if (st.micro !== false) { const m = microAt(lt, seed, !!st.talking); o.look += M && M.look ? m.look * 0.3 : m.look; if (m.brow) o.brow = addBrow(o.brow, { brow: [m.brow, 0] }); o.tilt += m.nod; }
    o.jaw = st.jaw === false ? 0 : (MOUTH[o.vis] || MOUTH.X)[0] * 0.075; // chin drops with the open mouth (jaw lip-sync)
  }
  function moodFx(c, sp, g, o, ox, eyeY, eh) {
    const fx = (MOODS[o.mood] || {}).fx; if (!fx || sp.horror) return;
    const hw = g.hw, hh = g.hh, OL = o.OL, t = o.t || 0, ln = FLAT ? INK : '#3a2418';
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    if (fx === 'tears' || fx === 'joy') { const n = fx === 'joy' ? 1 : 2, ex = [ox + hw * 0.47, ox - hw * 0.2];
      for (let i = 0; i < n; i++) { const x = ex[i], y0 = eyeY + eh * 0.9, a0 = c.globalAlpha; c.fillStyle = 'rgba(120,200,255,0.85)'; c.strokeStyle = 'rgba(40,120,200,0.9)'; c.lineWidth = OL * 0.4;
        c.beginPath(); c.moveTo(x - hw * 0.05, y0); c.quadraticCurveTo(x - hw * 0.08, y0 + hh * 0.35, x, y0 + hh * 0.45); c.quadraticCurveTo(x + hw * 0.08, y0 + hh * 0.35, x + hw * 0.05, y0); c.closePath(); c.fill(); c.stroke();
        const d = (t * (0.9 + i * 0.3)) % 1, dy = y0 + hh * (0.45 + d * 0.5); c.globalAlpha = a0 * (1 - d); c.beginPath(); c.ellipse(x, dy, hw * 0.045, hh * 0.06, 0, 0, 2 * PI); c.fill(); c.globalAlpha = a0; } }
    if (fx === 'blush') [[ox + hw * 0.6, 1], [ox - hw * 0.3, 0.7]].forEach(([x, a]) => { c.fillStyle = `rgba(240,80,100,${0.45 * a})`; c.beginPath(); c.ellipse(x, hh * 0.3, hw * 0.2, hh * 0.09, 0, 0, 2 * PI); c.fill();
      c.strokeStyle = `rgba(200,40,70,${0.6 * a})`; c.lineWidth = OL * 0.5; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * hw * 0.08 - hw * 0.03, hh * 0.34); c.lineTo(x + k * hw * 0.08 + hw * 0.03, hh * 0.26); c.stroke(); } });
    if (fx === 'think') { const b = 0.06 * sin(t * 2.5); c.fillStyle = 'rgba(255,255,255,0.92)'; c.strokeStyle = ln; c.lineWidth = OL * 0.7;
      [[0.85, -1.05, 0.07], [1.05, -1.35, 0.11], [1.35, -1.75 + b, 0.22]].forEach(([x, y, r]) => { c.beginPath(); c.arc(hw * x, hh * y, hw * r, 0, 2 * PI); c.fill(); c.stroke(); });
      c.fillStyle = ln; [-1, 0, 1].forEach(k => { c.beginPath(); c.arc(hw * (1.35 + k * 0.09), hh * (-1.75 + b), hw * 0.025, 0, 2 * PI); c.fill(); }); }
    if (fx === 'question') { const x = hw * 1.05, y = -hh * 1.25 + 0.04 * hh * sin(t * 3); c.strokeStyle = '#ff9800'; c.lineWidth = OL * 2.2; c.beginPath(); c.arc(x, y, hw * 0.16, PI * 1.05, PI * 2.45); c.quadraticCurveTo(x, y + hh * 0.15, x, y + hh * 0.26); c.stroke();
      c.fillStyle = '#ff9800'; c.beginPath(); c.arc(x, y + hh * 0.4, hw * 0.05, 0, 2 * PI); c.fill(); }
    if (fx === 'zzz') { const a0 = c.globalAlpha; c.strokeStyle = '#5c6bc0'; c.lineWidth = OL * 1.6; [0, 1, 2].forEach(i => { const ph = (t * 0.5 + i / 3) % 1, s = hw * (0.1 + ph * 0.12), x = hw * (0.9 + ph * 0.6), y = -hh * (0.9 + ph * 1.1); c.globalAlpha = a0 * Math.min(1, (1 - ph) * 1.6);
      c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y - s); c.lineTo(x - s, y + s); c.lineTo(x + s, y + s); c.stroke(); }); }
    c.restore();
  }
  // B3 dialogue tags: "(हँसते हुए) …", "[गुस्से में] …", "*रोते हुए*", or an emoji in the line pick the face for that line
  const TAGS = [[/हँस|हंस|ठहाक|laugh|😂|🤣/i, 'laugh'], [/रोत|रोन|रोई|सिसक|cry|crying|😭/i, 'cry'], [/सोच|think|🤔/i, 'thinking'], [/शर्म|शरमा|shy|😳|☺️/i, 'shy'], [/उलझ|confus|😕|🤨/i, 'confused'],
    [/चालाक|शरारत|smirk|😏/i, 'smirk'], [/नींद|उबास|sleepy|yawn|😴|🥱/i, 'sleepy'], [/गर्व|घमंड|proud|😎/i, 'proud'], [/गुस्स|क्रोध|चिल्ला|angry|😠|😡/i, 'angry'], [/डर|घबरा|काँप|कांप|scared|afraid|😨|😱/i, 'scared'],
    [/हैरा|चौंक|आश्चर्य|surpris|😲|😮/i, 'surprised'], [/उदास|दुख|दुःख|sad|😢|😞/i, 'sad'], [/खुश|मुस्कुरा|मुस्करा|happy|smil|😊|😄|😀/i, 'happy']];
  const TAG_RE = /^\s*(?:\(([^)]{1,30})\)|\[([^\]]{1,30})\]|\*([^*]{1,30})\*)\s*/;
  function tagExpr(text) { // → { expr, text (tag removed) }; expr '' when no tag
    let s = String(text || ''), m = TAG_RE.exec(s), tag = '';
    if (m) { tag = m[1] || m[2] || m[3]; s = s.slice(m[0].length); }
    const hit = txt => (TAGS.find(([re]) => re.test(txt)) || [0, ''])[1];
    let expr = tag ? hit(tag) : '';
    if (!expr) { const em = s.match(/\p{Extended_Pictographic}/u); if (em) expr = hit(em[0]); }
    return { expr, text: tag && expr ? s : String(text || '') };
  }

  // ---------- public: draw a character ----------
  // st: {x, y, h (px, layer height), flip, alpha, action, lt (local time), expr, vis (viseme letter or null), talking, seed}
 function dice20(i){let z=Math.imul(i+419,2654435761);return n=>{z^=z<<13;z^=z>>>17;z^=z<<5;return (z>>>0)%n}}
 function paint20(c,spec,st){
  const id=spec.acc.cast20,j=id%20,series=Math.floor(id/20),f=(j+series*3+Math.floor(series/4)*2)%2===1,rnd=dice20(id+3999);
  const Path2D=typeof module!=='undefined'&&module.exports?require('@napi-rs/canvas').Path2D:root.Path2D;
  const pick=a=>a[rnd(a.length)],t=st.lt||0,kid=j===9,old=j===15;
  const ink='#382332',gold='#ffcd54',white='#fff6de';
  const skin=pick(['#f7b476','#ee9a5f','#cc754a','#b96542','#ffd29d','#de8655','#a95a3f','#ecaa76']);
  const hair=old?pick(['#e6ddd4','#aeafb5','#fff0da']):pick(['#251c30','#39212c','#3f2526','#492c2d','#191b2d','#663227']);
  const palette=['#ce364b','#17817d','#633e9a','#2868a7','#e57624','#b42e66','#3a858f','#466047','#b65229','#3e4693','#712359','#148f68','#eaa42c','#09779d'];
  const main=({5:'#c5945b',6:'#f5f9ff',9:pick(['#3865aa','#316051','#b84646']),11:'#fff6da',12:'#d3eef3',16:'#51854a',17:'#24619f'})[j]||pick(palette);
  let trim=pick(palette);if(trim===main)trim=gold;
  const leg=pick(['#373449','#414e65','#6e4841','#2d3944','#fbebce','#50405e']);
  const faceW=(kid?39:32)+rnd(9),faceH=(kid?41:35)+rnd(6),jaw=.55+rnd(42)/100;
  const W=(kid?25:old?33:f?26:30)+rnd(11),hip=kid?179:158+rnd(17),neck=kid?102:88+rnd(7);
  const eyeW=6+rnd(4),eyeH=(kid?8:5)+rnd(4),space=12+rnd(5),iris=pick(['#4c2921','#2a3942','#65372a','#3b2637']);
  const cut=rnd(7),bang=rnd(4),glass=[4,12].includes(j)||rnd(9)===0;
  const must=!f&&!kid&&(old||rnd(3)!==0),beard=must&&rnd(4)===0;
  const skirt=f&&[0,1,2,3,4,8,14,15,18].includes(j);
  const long=[0,1,2,3,8,14,15].includes(j);
  const hat=[0,2,5,11,13,14,16,19].includes(j);
  const talk=st.talking,act=st.action||'idle',move=act==='walk'||act==='run',path=st.placement;
  const flip=!!st.flip!==(st.yaw<0),scale=st.h/268;
  const blink=P.blinkAt(t,st.seed||id+3),m=st.mouth||P.KIT.MOUTH[st.vis||P.procViseme(t,id+1)]||P.KIT.MOUTH.X;
  const angry=st.expr==='angry',sad=st.expr==='sad',happy=st.expr==='happy',surprise=st.expr==='surprised';
  const dark=(v,n=.74)=>'#'+v.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*n).toString(16).padStart(2,'0')).join('');
  function shade(col,x,y,w){const g=c.createLinearGradient(x,y,x+w,y);g.addColorStop(0,dark(col,.75));g.addColorStop(.45,col);g.addColorStop(.82,col);g.addColorStop(1,dark(col,.84));return g}
  function finish(fill,line=ink,width=1.6){if(fill){c.fillStyle=fill;c.fill()}if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke()}}
  function oval(x,y,w,h,fill,line=null,lw=1.5){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);finish(fill,line,lw)}
  function shape(d,fill,line=ink,lw=1.6){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke(p)}}
  const line=(d,col=ink,w=1.5)=>shape(d,null,col,w);
  function bone(x,y,a,b,w,col){const d='M'+x+' '+y+'L'+a+' '+b;line(d,ink,w+2.9);line(d,col,w)}
  c.save();c.translate(st.x,st.y);c.scale(flip?-scale:scale,scale);c.translate(0,-260);
  c.globalAlpha*=st.alpha??1;c.lineJoin='round';c.lineCap='round';
  if(!st.noShadow)oval(0,260,46,5,'#3420313b');
  let side=0,dx=0,reach=0,raise=0,osc=0;
  if(move){
   const n=path?Math.max(2,Math.round(path.total/8)):2;
   const p=path?n*path.at/path.total:1+(t*(act==='run'?4.4:2.6)%2);
   const i=Math.floor(p+.5),lim=x=>path?Math.max(0,Math.min(n,x)):x;
   const u=(p-lim(i-.5))/(lim(i+.5)-lim(i-.5)),z=u*u*(3-2*u);
   const step=path?path.total*268/(105*n):23;
   side=i%2;dx=(i-p)*step;reach=(lim(i-1)*(1-z)+lim(i+1)*z-p)*step;
   raise=(act==='run'?21:12)*Math.sin(Math.PI*u)**2;osc=(side?1:-1)*(reach-dx)/27;
  }
  const shoulder=neck+13,bob=move?raise*.12:0,base=hip-bob;
  for(const b of [1,0]){
   const sign=b?1:-1,free=b===side,px=sign*(W*.44)+(free?reach:dx),py=250-(free?raise:0);
   const x=sign*W*.39,y=base-3;
   const len=(250-hip+4)*.51,s=Math.hypot(px-x,py-y),bend=Math.sqrt(Math.max(0,len*len-s*s/4));
   const kx=(px+x)/2+bend*.68,ky=(py+y)/2;
   const color=b?dark(leg,.84):leg;
   bone(x,y,kx,ky,20,color);bone(kx,ky,px,py,17,color);
   line('M'+(px-7)+' '+(py-6)+'l14 -1',dark(color,.7),2);
   c.save();c.translate(px,py);shape('M-9 -2Q-1 1 7 -3L17 2Q22 4 19 9Q4 11 -10 9Z',j===10?'#fff4dc':'#4b2c29');
   line('M-9 6Q4 8 19 6','#bf8454',2);line('M6 0l-3 3M10 1l-2 3',white,1.2);c.restore();
  }
  c.save();c.translate(0,-bob);
  const backHair=f&&cut!==3||!f&&cut===5;
  if(backHair)oval(-10,77,faceW*.92,cut===1?54:40,shade(hair,-43,0,68),ink);
  if(f&&cut===3)oval(-27,36,20,23,hair,ink);
  if(j===7||j===9||j===13)shape('M-24 '+neck+'q-29 -2 -26 27l2 39q8 10 25 4Z',trim);
  const shirt=shade(main,-W,0,W*2);
  function arm(b){
   const d=b?1:-1,x=d*(W-4),y=shoulder;
   const wave=b&&act==='wave',say=b&&(talk||act==='explain'||act==='talk')&&!move;
   const angle=move?d*.13+(b?1:-1)*osc*.48:d*(wave?.98:say?.48+.13*Math.sin(t*4.4):.21);
   const lower=move?angle+.31:wave?2.95+.38*Math.sin(7*t):say?1.92+.37*Math.sin(t*4.5)+.14*m[0]:d*.05;
   const len=kid?27:33,ex=x+len*Math.sin(angle),ey=y+len*Math.cos(angle),wx=ex+len*Math.sin(lower),wy=ey+len*Math.cos(lower);
   bone(ex,ey,wx,wy,12,skin);bone(x,y,ex,ey,16,main);
   line('M'+(ex-6*Math.cos(angle))+' '+(ey+6*Math.sin(angle))+'l'+(12*Math.cos(angle))+' '+(-12*Math.sin(angle)),trim,3);
   c.save();c.translate(wx,wy);c.rotate(-lower);oval(0,5,7.5,10,skin,ink);oval(-5,3,4,6,skin);
   line('M-6 1q-6 5 -2 9M-2 9l0 5M2 10l0 4',dark(skin,.62),1);
   if(f||j===2)line('M-6 -4h12',gold,3);c.restore()
  }
  arm(1);
  if(skirt){
   shape('M-25 '+(hip-14)+'Q-31 188 -41 236Q-3 246 41 236L25 '+(hip-14)+'Z',shade(trim,-41,0,82));
   for(let z=-2;z<3;z++)line('M'+z*9+' '+hip+'L'+z*14+' 234',dark(trim),1.5);
   line('M-39 231Q0 240 39 231',gold,4)
  }
  const hem=hip+(long?22:5),bottom=W*(long?1.14:.91);
  shape('M-12 '+(neck-3)+'Q-'+(W+4)+' '+neck+' -'+W+' '+(neck+24)+'L-'+bottom+' '+hem+'Q0 '+(hem+6)+' '+bottom+' '+hem+'L'+W+' '+(neck+20)+'Q'+W+' '+neck+' 11 '+(neck-3)+'Z',shirt);
  shape('M-11 '+(neck-18)+'v17q10 14 23 0v-17Z',dark(skin,.9));
  if(!skirt){
   shape('M-12 '+(neck-4)+'l12 10 -9 9 -9 -13Z M12 '+(neck-4)+'l-12 10 9 9 9 -13Z',j===2?gold:white);
   line('M0 '+(neck+7)+'V'+(hem-4),dark(main),1);
   for(let y=neck+20;y<hip-5;y+=13)oval(3,y,2,2,gold,ink,.75)
  }
  if(j===5||j===16||j===2||j===14){line('M-'+(W-2)+' '+(hip-7)+'h'+(W*2-4),ink,9);shape('M-7 '+(hip-12)+'h14v10h-14Z',gold)}
  if(skirt||j===0||j===3||j===18){
   shape('M-'+(W-6)+' '+(neck+1)+'Q-5 '+(hip-19)+' '+(W-1)+' '+(hip-11)+'l1 17Q-20 '+(hip-4)+' -'+(W+1)+' '+(neck+14)+'Z',trim);
   line('M-'+(W-7)+' '+(neck+8)+'Q-5 '+(hip-14)+' '+(W-2)+' '+(hip-6),gold,2.5)
  }
  if(j===6){line('M-15 '+neck+'q-15 41 9 37q24 -4 20 -37',ink,3);oval(-6,neck+36,5,5,'#c4dcf0',ink)}
  if([4,5,6,7,9,10,12,16,17,19].includes(j)){shape('M9 '+(neck+26)+'h16v13l-8 4 -8 -4Z',dark(main,.88));line('M11 '+(neck+30)+'h12',trim,3)}
  if(j===17)for(let y=neck+17;y<hip;y+=13)line('M-'+(W-3)+' '+y+'h'+(W*2-6),white,4);
  arm(0);
  // Head pivot stays on the neck, so only the jaw and brows accent speech.
  c.translate(0,neck-7);c.rotate((sad?.105:angry?-.08:0)+(talk?.037*Math.sin(t*4.8):.011*Math.sin(t*2.3+id)));
  c.translate(1,-faceH+3);c.scale(faceW/36,faceH/38);
  if(f&&cut===1){for(let z=0;z<6;z++)oval(-33+3*Math.sin(z*2),31+z*10,7-z*.54,8,hair,ink);oval(-34,85,6,4,trim,ink)}
  for(const sign of [-1,1]){
   oval(sign*34,4,7,10,skin,ink);line('M'+(sign*36)+' 2q'+(-sign*4)+' -3 0 6',dark(skin),1.5)
  }
  shape('M-34 0Q-40 -37 -2 -38Q37 -38 34 4Q'+(32*jaw+6)+' 37 4 38Q-'+(32*jaw+4)+' 37 -34 0Z',shade(skin,-35,0,70));
  if(f){oval(-34,15,4,5,gold,ink);oval(34,15,4,5,gold,ink)}
  if(beard)shape('M-31 9Q-23 25 2 23Q25 23 32 8Q31 39 4 44Q-26 41 -31 9Z',hair);
  oval(-19,12,6,2.6,'rgba(189,44,41,.20)');oval(24,12,5,2.4,'rgba(189,44,41,.20)');
  const gaze=Math.sin(t*1.6+id)*1.2+1.2;
  for(const d of [-1,1]){
   const x=3+d*space,y=0,op=Math.max(.02,blink)*(surprise?1.19:angry?.75:1);
   if(op>.2){
    oval(x,y,eyeW+1,eyeH*op,white,ink,1.3);
    oval(x+gaze,y,eyeW*.63,eyeH*op*.93,iris);oval(x+gaze,y,eyeW*.43,eyeH*op*.72,'#211926');
    oval(x+gaze-1.7,y-2*op,1.7,1.7*op,'white')
   }else line('M'+(x-eyeW)+' 0q'+eyeW+' 5 '+(eyeW*2)+' 0',ink,2);
   const yb=-eyeH-4-(surprise?4:0)-(talk?.85*Math.sin(t*4.1):0),tilt=angry?-5:sad?5:1;
   line('M'+(x-d*eyeW)+' '+yb+'q'+(d*eyeW)+' -4 '+(2*d*eyeW)+' '+tilt,hair===white?ink:dark(hair,.8),f?2:3);
   if(glass)oval(x,1,eyeW+4,eyeH+4,'#82d6ff24',ink,1.9)
  }
  if(glass)line('M'+(3-space+eyeW+4)+' 0Q3 -3 '+(3+space-eyeW-4)+' 0',ink,2);
  line('M5 3l3 7q-2 2 -6 1',dark(skin,.65),1.3);
  if(f&&!kid&&j!==10)oval(3,-11,2,2,'#c81e33');
  const gap=talk?Math.max(0,m[0]):0,mw=gap>.05?7+m[1]*6-4*(m[2]||0):happy?10:8;
  c.save();c.translate(4,21);
  if(gap>.05){
   const mh=1+gap*10;
   oval(0,1,mw,mh,'#541c27',ink,1.1);c.clip();
   if(m[2]<.6){c.fillStyle=white;c.fillRect(-mw,-mh,2*mw,mh*.65+1)}
   oval(0,mh+1,mw*.73,mh*.54,'#ed7774')
  }else line('M-'+mw+' 0Q0 '+(angry||sad?-5:happy?8:4)+' '+mw+' 0',f?'#9c2832':ink,2);
  c.restore();
  if(must)shape('M4 14Q-3 11 -9 16L-15 14Q-10 23 4 17Q18 22 22 13L17 15Q10 10 4 14Z',hair,ink,.9);
  if(!old||cut!==0){
   const fringe=['M-35 0Q-38 -26 -28 -31Q-14 -46 11 -39Q37 -36 35 -1L26 -23Q4 -13 -15 -17L-12 -24Q-26 -22 -30 5Z','M-33 5Q-48 -30 -20 -36Q13 -53 30 -29L36 -4Q27 -8 20 -25Q-1 -9 -26 -13Z','M-34 0Q-44 -34 -10 -38L2 -45L0 -38Q32 -40 35 -5Q21 -24 6 -19L-4 -14L-4 -21Q-28 -20 -34 0Z','M-34 0Q-42 -39 -2 -40Q36 -40 34 0L26 -17Q8 -17 1 -29Q-11 -15 -28 -17Z'][bang];
   shape(fringe,shade(hair,-32,0,63));
   if(cut===2||cut===6)for(let q=0;q<8;q++)oval(-29+q*8,-24-8*Math.sin(q*.45),8,8,hair);
   line('M-24 -26Q-14 -34 0 -34','#ffffff35',2.5)
  }
  if(j===0){shape('M-36 -13Q-49 -39 -14 -42Q17 -51 35 -32L35 -17Q12 -23 -36 -13Z',trim);line('M-36 -17Q-7 -38 29 -34M-30 -37Q-11 -23 27 -20',gold,2.4)}
  if(j===2||j===14){shape('M-29 -20L-34 -45L-13 -35L0 -54L14 -35L33 -46L29 -20Z',j===2?gold:trim);oval(0,-33,5,8,'#d52954',ink);line('M-27 -25H27',white,2)}
  if([5,13,16,19].includes(j)){shape('M-36 -19Q-36 -45 0 -45Q32 -45 34 -19Z',j===19?gold:main);shape('M-36 -23L34 -23L45 -16Q32 -11 -36 -17Z',j===19?'#ef9524':dark(main));oval(0,-30,5,5,gold,ink)}
  if(j===11){shape('M-25 -19L-27 -36C-55 -47 -22 -62 -12 -49Q0 -65 14 -49C40 -60 47 -31 26 -34L25 -19Z',white);line('M-24 -26H25','#bca594',2)}
  if(j===18||j===10)shape('M-36 -23Q-6 -18 34 -23L33 -15Q-7 -11 -36 -16Z',trim);
  c.restore();c.restore()
 }

  function draw(ctx, spec, st) {
    if(Number.isInteger(spec?.acc?.cast20)&&spec.acc.cast20>=0&&spec.acc.cast20<2000)return paint20(ctx,spec,st);
    if(spec?.acc?.premium3dId){
      const H=typeof module!=='undefined'&&module.exports?require('./premium-human-rig.js'):root.SVSPremiumHuman;
      if(!H)throw Error('3D human renderer missing');
      const lt=st.lt||0,seed=st.seed||1;
      // Keep the idle blink centred on the existing cue. The lid closes
      // faster than it reopens. Explicit and dialogue keys take precedence.
      let blink=st.blink??(st.micro===false||st.eyeAct===false?1:blinkAt(lt,seed));
      if(st.humanMotion&&st.blink==null&&st.micro!==false&&st.eyeAct!==false&&st.joints?.blink==null){
        const per=2.8+hash(seed)*2;
        const dt=lt+hash(seed+1)*per-.07;
        const d=dt-Math.round(dt/per)*per;
        const v=Math.min(1,Math.max(0,(Math.abs(d)-.016)/(d<0 ? .079 : .132)));
        blink=v*v*(3-2*v);
      }
      const mouth=st.mouth??KIT.MOUTH[st.vis||(st.talking?procViseme(lt,seed):'X')];
      H.draw(ctx,+spec.acc.premium3dId,{...st,blink,mouth});
      return;
    }
    const sp0 = spec.kind ? spec : normalize(spec), sty = st.style === 'volume' ? 'volume' : (sp0.style && STYLES[sp0.style]) ? sp0.style : (STYLES[st.style] ? st.style : '25d');
    FLAT = sty === 'desi2d'; const sp = Object.assign({}, sp0, { _flat: FLAT }), g = sp.kind === 'human' ? geo(sp) : { mul: sp.size || 1 };
    const k = st.h / 100 * g.mul;
    ctx.save(); ctx.globalAlpha = st.alpha ?? 1; ctx.translate(st.x, st.y); ctx.scale(st.flip ? -k : k, k);
    if (st.rot) ctx.rotate(st.rot);
    const lt = st.lt || 0, seed = st.seed || 1;
    const o = { OL: sp.kind === 'human' ? (FLAT ? 0.6 : 0.42) : 1.0, olc: sp.horror ? '#1a1a1a' : '#3a2418', expr: st.expr || 'neutral', blink: st.blink != null ? st.blink : blinkAt(lt, seed), t: lt, look: st.look || 0, skel: !!st.skeleton };
    o.vis = st.vis || (st.talking ? procViseme(lt, seed) : 'X');
    if (st.action === 'scared' && o.expr === 'neutral') o.expr = 'scared';
    if (o.expr==='neutral' && st.action==='cry') o.expr='sad';
    if (o.expr==='neutral' && ['dance','cheer','laugh'].includes(st.action)) o.expr='happy';
    applyMood(o, st, lt, seed);
    if (sty === 'volume') {
      ctx.restore();
      const volume = typeof module !== 'undefined' && module.exports ? require('./volume.js') : root.SVSVolume;
      return volume.draw(ctx, sp, st, o, sp.kind==='human' ? pose(sp,st.action || 'idle',lt,g) : null,
        st.mouth || MOUTH[o.vis] || MOUTH.X, box(sp));
    }
    // soft ground shadow
    const XA = EXTRA[sp.kind], xsw = XA ? (XA.shadow || 18) : 0, xsx = XA ? (XA.shadowX || 0) : 0;
    if (XA && XA.noShadow) st = Object.assign({}, st, { noShadow: true });
    if (!st.noShadow && XA && FLAT) { ctx.fillStyle = 'rgba(40,25,10,0.28)'; ctx.beginPath(); ctx.ellipse(xsx, 0, xsw, xsw * 0.16, 0, 0, 2 * PI); ctx.fill(); }
    else if (!st.noShadow && XA) { ctx.save(); ctx.translate(xsx, 0); ctx.scale(1, 0.16); const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, xsw); sg.addColorStop(0, 'rgba(0,0,0,0.32)'); sg.addColorStop(0.6, 'rgba(0,0,0,0.16)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, xsw, 0, 2 * PI); ctx.fill(); ctx.restore(); }
    else if (!st.noShadow && FLAT) { const sw = sp.kind === 'cow' ? 40 : sp.kind === 'human' ? 15 : 17; ctx.fillStyle = 'rgba(40,25,10,0.28)'; ctx.beginPath(); ctx.ellipse(sp.kind === 'cow' ? 8 : 0, 0, sw, sw * 0.16, 0, 0, 2 * PI); ctx.fill(); }
    else if (!st.noShadow) { const sw = sp.kind === 'cow' ? 42 : sp.kind === 'human' ? 16 : 18, sx = sp.kind === 'cow' ? 8 : 0; ctx.save(); ctx.translate(sx, 0); ctx.scale(1, 0.16); const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, sw); sg.addColorStop(0, 'rgba(0,0,0,0.32)'); sg.addColorStop(0.6, 'rgba(0,0,0,0.16)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, sw, 0, 2 * PI); ctx.fill(); ctx.restore(); }
    G25 = sp.kind !== 'human' && !FLAT; if (G25) { o.OL = 0.75; o.olc = sp.kind === 'ghost' ? '#5c6b80' : shade(sp.skin, -0.6); }
    if (FLAT && sp.kind !== 'human') { o.OL = 1.05; o.olc = sp.kind === 'ghost' ? '#3d4a63' : INK; }
    if (sp.kind === 'ghost') drawGhost(ctx, sp, o, lt);
    else if (sp.kind === 'human') {
      const P = pose(sp, st.action || 'idle', lt, g);
      if (st.grips || st.gripReach) { P.hold = holdPose(P, st.grips, st.gripReach, st.action || 'idle', lt); if (P.hold.f || P.hold.b) P.namaste = false; }
      drawHuman(ctx, sp, g, P, o);
    }
    else if (XA) XA.draw(ctx, sp, o, st.action || 'idle', lt);
    else drawAnimal(ctx, sp, { breathe: sin(lt * 2) }, o, st.action || 'idle', lt);
    ctx.restore();
  }
  // bounding box of a character relative to its layer height (for hit test / selection): w,h fractions
  function box(spec) {
    if(spec.atlas)return {w:.48,h:1};
    const sp = spec.kind ? spec : normalize(spec), m = sp.kind === 'human' ? geo(sp).mul : sp.size || 1;
    const dim = { human: [0.5, 1.05], ghost: [0.7, 1.1], dog: [0.62, 0.5], cat: [0.45, 0.36], cow: [1.05, 0.9] }[sp.kind] || (EXTRA[sp.kind] && EXTRA[sp.kind].box) || [0.5, 1];
    return { w: dim[0] * m, h: dim[1] * m };
  }

  // camera framing for builder thumbnails/preview: fit a body part into a W×H box → {x, y, h} for draw()
  // view: 'full' | 'head' | 'torso' | 'legs' | 'feet'
  function frame(spec, view, W, H, style) {
    const sp0 = spec.kind ? spec : normalize(spec), sty = style === 'volume' ? 'volume' : (sp0.style && STYLES[sp0.style]) ? sp0.style : (STYLES[style] ? style : '25d');
    if (sp0.kind !== 'human') { const b = box(sp0), m = sp0.size || 1, hh = Math.min(H * 0.86 / Math.max(b.h, 0.3), W * 0.86 / Math.max(b.w, 0.3)); return { x: W / 2, y: H * 0.93, h: hh }; }
    const g = geo(Object.assign({}, sp0, { _flat: sty === 'desi2d' })), m = g.mul;
    const V = { head: [g.headY - g.hh * 0.2, g.hh * 3.3, g.hw * 0.1, 0.9], torso: [(g.shY + g.hipY) / 2 + 4, 64, 0, 1], legs: [g.hipY / 2 + 2, -g.hipY + 14, 0, 1], feet: [-5, 24, 1.5, 1.3], full: [-50, 112, 0, 0.55] }[view] || [-50, 112, 0, 0.55];
    const kk = Math.min(H * 0.9 / V[1], W * 0.9 / (V[1] * V[3])); // px per rig unit
    return { x: W / 2 - V[2] * kk, y: H / 2 - V[0] * kk, h: kk * 100 / m };
  }

  // internals shared with animals.js (same ink, cel shading and mouth shapes as the rest of the cast)
  const KIT = { blob, limb, fillPath, shape, shade, mix, rgba, MOUTH, INK, hash, clamp, get FLAT() { return FLAT; }, get G25() { return G25; } };
  function registerAnimal(kind, def) { EXTRA[kind] = def; KINDS[kind] = def.label; if (def.preset) PRESETS[kind] = Object.assign({ label: def.label, kind }, def.preset); (def.words || []).forEach(re => EXTRA_WORDS.push([re, def.presetKey || kind])); }
  function animalsIn(text) { const s = String(text || ''), out = []; EXTRA_WORDS.forEach(([re, k]) => { const m = re.exec(s); if (m && !out.some(x => x.k === k)) out.push({ k, i: m.index }); }); return out.sort((a, b) => a.i - b.i).map(x => x.k); }
  const P = { HOLD, HOLD_ALIAS, holdInfo, holdPose, MOODS, microAt, tagExpr, TAGS, KIT, EXTRA, EXTRA_WORDS, registerAnimal, animalsIn, STYLES, draw, box, frame, normalize, fromPreset, autoSpec, defaultVoice, visemeAt, procViseme, blinkAt, ik, pose, PRESETS, SKIN, HAIR, EXPR, ACTIONS, VISEMES, HAIRSTYLES, OUTFITS, KINDS, BODIES, shade, strHash };
  if (typeof module !== 'undefined' && module.exports) { module.exports = P; require('./animals.js'); } else root.SVSPuppet = P;
})(this);
