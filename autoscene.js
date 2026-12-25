// Smart Video Studio – 🤖 auto-cast & auto-props: words in a scene (Hindi + English) → animals, props and place.
// "खेत में भैंस चर रही थी, रामू ने मटके से पानी पिया" → 🐃 भैंस on stage + 🏺 मटका prop + 🌾 खेत background.
// Pure logic, browser (window.SVSAuto) + Node (tests, server). Used by the editor (स्क्रिप्ट से सीन) and the क्विक स्टूडियो.
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;
  const PU = () => NODE ? require('./puppet.js') : root.SVSPuppet, PR = () => NODE ? require('./props.js') : root.SVSProps;
  const OLD = [[/(?:^|[^\u0900-\u097F])(?:कुत्त|डॉगी)|\bdogs?\b|\bpupp(?:y|ies)\b/i, 'kutta'], [/(?:^|[^\u0900-\u097F])बिल्ली|\bcats?\b|\bkittens?\b/i, 'billi'], [/(?:^|[^\u0900-\u097F])(?:गाय|गैया|बछड़)|\bcows?\b|\bcalf\b/i, 'gaay']];
  const KIND_OF = { kutta: 'dog', billi: 'cat', gaay: 'cow', bhediya: 'lomdi' };
  const label = k => { const p = PU().PRESETS[k]; return p ? String(p.label).replace(/^[^\u0900-\u097Fa-z]+/i, '').replace(/\s*\(.*\)$/, '').trim() : k; };
  function sceneText(s) {
    s = s || {}; return [s.background, s.location, s.narration, ...(s.dialogues || []).map(d => d && d.text), s.image_prompt, ...(Array.isArray(s.props) ? s.props : [])].filter(Boolean).join(' । ');
  }
  // animal preset keys mentioned in the text (first mention first)
  function animals(text) {
    const s = String(text || ''), hits = [];
    [...(PU().EXTRA_WORDS || []), ...OLD].forEach(([re, k]) => { const m = re.exec(s); if (m && !hits.some(h => h.k === k)) hits.push({ k, i: m.index }); });
    return hits.sort((a, b) => a.i - b.i).map(h => h.k);
  }
  // Adds animals and props named in a scene. sc: editor scene, s: script scene. o: {uid, ratio, castId(name), cast, charLayer(castId, name, x), maxAnimals, maxProps}
  function decorate(sc, s, o = {}) {
    const text = sceneText(s), P = PU(), added = { animals: [], props: [] };
    const onStage = sc.layers.filter(L => L.kind === 'char').map(L => (o.cast || []).find(c => c.id === L.castId)).filter(Boolean);
    const kinds = new Set(onStage.map(c => c.rig && c.rig.kind));
    const slots = [0.18, 0.82, 0.32, 0.68];
    animals(text).slice(0, o.maxAnimals ?? 2).forEach(k => {
      const kind = KIND_OF[k] || k; if (kinds.has(kind) || !o.castId || !o.charLayer) return;
      const known = (o.cast || []).find(c => c.rig && c.rig.kind === kind && (kind !== 'lomdi' || (k === 'bhediya') === (c.rig.preset === 'bhediya'))), nm = known ? known.name : label(k);
      const cid = known ? known.id : o.castId(nm), L = o.charLayer(cid, nm, slots[added.animals.length % slots.length]);
      L.flip = L.keys[0].x > 0.5; if (L.keys) L.keys = L.keys.map(q => ({ ...q, y: 0.96 })); sc.layers.push(L); kinds.add(kind); added.animals.push(k);
    });
    if (PR()) { const used = new Set(sc.layers.filter(L => L.kind === 'prop').map(L => L.prop));
      const L = PR().autoLayers(text, { uid: o.uid, dur: sc.dur, ratio: o.ratio, max: o.maxProps ?? 3 }).filter(l => !used.has(l.prop));
      sc.layers.splice(1, 0, ...L); added.props = L.map(l => l.prop); }
    return added;
  }
  // background key for a place (uses bg.js / bgdesi.js / bgmore.js word maps)
  function place(text, style) { const BG = NODE ? require('./bg.js') : root.SVSBg; if (!BG) return 'village'; return style === 'desi2d' && BG.pickDesi ? BG.pickDesi(text) : BG.pick(text); }
  // short Hindi word lists for AI prompts
  function promptLists() { const P = PU(), animalsTxt = Object.keys(P.KINDS).filter(k => k !== 'human' && k !== 'ghost').map(k => String(P.KINDS[k]).replace(/^[^\u0900-\u097F]+/, '')).join(', ');
    return { animals: animalsTxt, props: PR() ? PR().words() : '' }; }
  const A = { sceneText, animals, decorate, place, promptLists, label };
  if (NODE) module.exports = A; else root.SVSAuto = A;
})(this);
