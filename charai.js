// Smart Video Studio – 🤖 AI character builder logic (pure functions, browser + Node tests).
// Gemini (user's own key, stored only in their browser) turns a Hindi/English description into
// builder parameters; we validate everything here so a bad AI answer can never break a character.
(function (root) {
  const PU = typeof module !== 'undefined' && module.exports ? require('./puppet.js') : root.SVSPuppet;
  const HEX = /^#[0-9a-f]{6}$/i;
  const NAMED = { 'लाल': '#c62828', red: '#c62828', 'हरा': '#2e7d32', green: '#2e7d32', 'नीला': '#1565c0', blue: '#1565c0', 'पीला': '#fbc02d', yellow: '#fbc02d',
    'सफ़ेद': '#f7f5ee', 'सफेद': '#f7f5ee', white: '#f7f5ee', 'काला': '#1b1210', black: '#1b1210', 'नारंगी': '#ef6c00', 'केसरिया': '#ef6c00', orange: '#ef6c00', saffron: '#ef6c00',
    'गुलाबी': '#e91e63', pink: '#e91e63', 'बैंगनी': '#7b1fa2', purple: '#7b1fa2', 'भूरा': '#6d4c41', brown: '#6d4c41', 'सुनहरा': '#e8b923', gold: '#e8b923', golden: '#e8b923',
    'स्लेटी': '#9e9e9e', grey: '#9e9e9e', gray: '#9e9e9e', 'आसमानी': '#81d4fa', 'क्रीम': '#fff3d6', cream: '#fff3d6', maroon: '#7b1d12', 'मैरून': '#7b1d12' };
  const SKINWORD = { 'very fair': 0, fair: 0, 'गोरा': 0, light: 1, wheat: 2, wheatish: 2, 'गेहुँआ': 2, 'गेहुआँ': 2, medium: 3, 'सांवला': 4, 'साँवला': 4, brown: 4, tan: 4, dark: 5, 'काला': 6, 'very dark': 6 };
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  function color(v, d) {
    if (typeof v !== 'string') return d; v = v.trim();
    if (HEX.test(v)) return v.toLowerCase(); if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v.slice(1).split('').map(x => x + x).join('').toLowerCase();
    const k = v.toLowerCase(); return NAMED[k] || NAMED[v] || d;
  }
  function skin(v, d) { if (typeof v === 'string' && HEX.test(v.trim())) return v.trim().toLowerCase(); const i = SKINWORD[String(v || '').toLowerCase().trim()]; return i == null ? d : PU.SKIN[i]; }
  const pitch = (v, d) => { const m = /^([+-]?\d{1,3})\s*hz$/i.exec(String(v || '').trim()); return m ? (m[1] >= 0 ? '+' : '') + Math.max(-60, Math.min(70, +m[1])) + 'Hz' : d; };
  const rate = (v, d) => { const m = /^([+-]?\d{1,3})\s*%$/.exec(String(v || '').trim()); return m ? (m[1] >= 0 ? '+' : '') + Math.max(-40, Math.min(40, +m[1])) + '%' : d; };

  const SCHEMA = `{"name":"नाम","kind":"${Object.keys(PU.KINDS).join('|')} (human = इंसान; बाकी जानवर/पक्षी: bakri बकरी, bhains भैंस, bail बैल, ghoda घोड़ा, gadha गधा, hathi हाथी, oont ऊँट, sher शेर, baagh बाघ, lomdi लोमड़ी, khargosh खरगोश, hiran हिरन, bhalu भालू, suar सूअर, bhed भेड़, chuha चूहा, bandar बंदर, murgi मुर्गी, murga मुर्गा, tota तोता, kauwa कौआ, chidiya चिड़िया, batakh बत्तख, mor मोर, machhli मछली, saanp साँप, mendhak मेंढक, kachhua कछुआ)","body":"man|woman|child|elder","fem":true/false,"face":"oval|round|square|long|heart",
"skin":"#hex (भारतीय त्वचा: #f6d5b1 गोरा … #7a4626 साँवला)","horror":false,"size":0.85-1.15 (लंबाई),"wide":0.8-1.35 (मोटापा/चौड़ाई),"belly":false,
"hair":{"style":"${Object.keys(PU.HAIRSTYLES).join('|')}","color":"#hex"},
"outfit":{"style":"${Object.keys(PU.OUTFITS).join('|')}","top":"#hex","bottom":"#hex","accent":"#hex (किनारी/बॉर्डर)"},
"acc":{"turban":"#hex या null","cap":false,"glasses":false,"beard":false,"mustache":"none|thin|thick|white","bindi":false,"tilak":false,"earrings":false,"nosering":false,"stick":false,"book":false,"bag":false,"shawl":"#hex या null"},
"voice":{"name":"hi-IN-MadhurNeural (पुरुष) | hi-IN-SwaraNeural (महिला/बच्चा)","pitch":"-60Hz…+70Hz (बच्चा +45Hz, बुज़ुर्ग -12Hz, भूत -30Hz)","rate":"-40%…+40%"}}`;

  function describePrompt(desc) {
    return `तुम एक हिंदी कार्टून स्टूडियो के कैरेक्टर डिज़ाइनर हो। नीचे के विवरण से एक मौलिक (original) भारतीय कार्टून कैरेक्टर के बिल्डर पैरामीटर बनाओ।
विवरण: """${String(desc || '').slice(0, 1500)}"""
नियम: रंग हमेशा #hex में; उम्र 50+ हो तो body "elder"; 14 से कम हो तो "child"; महिला हो तो fem true; कपड़े विवरण से मिलाओ (धोती→kurta_dhoti, पजामा→kurta_pajama, साड़ी→saree, सलवार→salwar, स्कूल→school, फ़्रॉक→frock, लुंगी→vest_lungi, शर्ट-पैंट→shirt_pant)। जो न लिखा हो वह गाँव के हिसाब से सुंदर चुनो।
सिर्फ़ यह JSON लौटाओ: ${SCHEMA}`;
  }
  function editPrompt(rig, name, instruction) {
    return `यह एक हिंदी कार्टून कैरेक्टर "${name || ''}" के बिल्डर पैरामीटर हैं:
${JSON.stringify(strip(rig))}
उपयोगकर्ता का निर्देश: """${String(instruction || '').slice(0, 600)}"""
सिर्फ़ वही बदलो जो निर्देश में माँगा है, बाकी वैसा ही रखो। पूरा अपडेटेड JSON इसी ढाँचे में लौटाओ (रंग #hex): ${SCHEMA}
साथ में "reply" फ़ील्ड में एक छोटी हिंदी लाइन लिखो कि क्या बदला।`;
  }
  function castPrompt(chars, idea) {
    const list = (chars || []).map(c => `- ${c.name}${c.gender ? ' (' + c.gender + ')' : ''}${c.age ? ', उम्र ' + c.age : ''}: ${c.look || ''} ${c.personality ? '— ' + c.personality : ''}`).join('\n');
    return `हिंदी कार्टून कहानी के लिए पूरी कास्ट डिज़ाइन करो (हर कैरेक्टर अलग दिखे — रंग, कपड़े, बाल अलग)।
${idea ? 'कहानी: """' + String(idea).slice(0, 1500) + '"""\n' : ''}${list ? 'कैरेक्टर:\n' + list + '\n' : 'कहानी पढ़कर 3–6 मुख्य कैरेक्टर खुद चुनो (नाम हिंदी में)।\n'}
सिर्फ़ यह JSON लौटाओ: {"cast":[${SCHEMA}]}`;
  }
  function strip(r) { const o = JSON.parse(JSON.stringify(r || {})); delete o.preset; return o; }

  // Validate an AI answer and merge it onto a base rig → always a valid, normalized rig.
  function applyAI(base, j) {
    j = j && typeof j === 'object' ? j : {};
    const b = PU.normalize(base || PU.fromPreset('kisan')), r = JSON.parse(JSON.stringify(b));
    r.kind = pick(j.kind, Object.keys(PU.KINDS), b.kind);
    if (r.kind !== b.kind && PU.EXTRA && PU.EXTRA[r.kind] && PU.PRESETS[r.kind]) { const ap = PU.PRESETS[r.kind]; b.skin = ap.skin; b.outfit = { ...ap.outfit }; b.size = 1; } // animal: start from its own colours
    r.body = pick(j.body, Object.keys(PU.BODIES), b.body);
    if (typeof j.fem === 'boolean') r.fem = j.fem; else if (j.body === 'woman') r.fem = true;
    if (r.body === 'woman') r.fem = true;
    if (typeof j.horror === 'boolean') r.horror = j.horror;
    if (typeof j.belly === 'boolean') r.belly = j.belly;
    r.face = pick(j.face, ['oval', 'round', 'square', 'long', 'heart'], b.face || '');
    r.skin = r.kind === 'human' ? skin(j.skin, b.skin) : color(j.skin, b.skin);
    r.size = num(j.size, 0.7, 1.3, b.size); r.wide = num(j.wide, 0.75, 1.4, b.wide);
    const h = j.hair || {}; r.hair = { style: pick(h.style, Object.keys(PU.HAIRSTYLES), b.hair.style), color: color(h.color, b.hair.color) };
    const o = j.outfit || {}; r.outfit = { style: pick(o.style, Object.keys(PU.OUTFITS), b.outfit.style), top: color(o.top, b.outfit.top), bottom: color(o.bottom, b.outfit.bottom || b.outfit.top), accent: color(o.accent, b.outfit.accent) };
    const a = j.acc || {}, acc = { ...b.acc };
    if ('turban' in a) acc.turban = a.turban ? color(a.turban, '#e67e22') : null;
    if ('shawl' in a) acc.shawl = a.shawl ? color(a.shawl, '#8d6e63') : null;
    ['cap', 'glasses', 'beard', 'bindi', 'tilak', 'earrings', 'nosering', 'stick', 'book', 'bag'].forEach(k => { if (typeof a[k] === 'boolean') acc[k] = a[k]; });
    if ('mustache' in a) acc.mustache = ['thin', 'thick', 'white'].includes(a.mustache) ? a.mustache : null;
    Object.keys(acc).forEach(k => { if (acc[k] == null || acc[k] === false) delete acc[k]; });
    r.acc = acc; r.preset = '';
    const n = PU.normalize(r), dv = PU.defaultVoice(n), v = j.voice || {};
    n.voice = { name: pick(v.name, ['hi-IN-MadhurNeural', 'hi-IN-SwaraNeural'], dv.name), pitch: pitch(v.pitch, dv.pitch), rate: rate(v.rate, dv.rate) };
    return n;
  }
  const C = { describePrompt, editPrompt, castPrompt, applyAI, color, skin, SCHEMA };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.SVSCharAI = C;
})(this);
