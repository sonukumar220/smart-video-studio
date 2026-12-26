// Smart Video Studio – our own preview scenes (drawn live in the browser, and saved as JPG by render-kit/make-previews.cjs).
// Every picture comes from our puppet.js characters and bg.js / bgdesi.js backgrounds — no outside art.
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;
  const R = NODE ? require('./render.js') : root.SVSRender, PU = NODE ? require('./puppet.js') : root.SVSPuppet;
  if (NODE) { require('./bg.js'); require('./bgdesi.js'); }
  let n = 0; const id = () => 'pv' + (++n);
  const mkCast = (pre, over) => ({ id: id(), name: pre, rig: PU.fromPreset(pre, over) });
  function ch(c, x, o = {}) { return { id: id(), kind: 'char', castId: c.id, name: c.name, start: 0, dur: 99, action: o.action || 'idle', expr: o.expr || 'neutral', flip: !!o.flip, keys: o.keys || [{ t: 0, x, y: o.y || 0.95, s: o.s || 0.62 }] }; }
  const bg = (proc, extra) => ({ id: id(), kind: 'bg', name: 'bg', proc, start: 0, dur: 99, keys: [], ...(extra || {}) });
  // key → { charStyle, cast, scene }
  function build() {
    const D = {};
    { const a = mkCast('desi_sabziwala'), b = mkCast('desi_bahu');
      D.desi2d = { charStyle: 'desi2d', cast: [a, b], scene: { dur: 99, fx: {}, layers: [bg('desi_street'), ch(a, 0.3, { expr: 'happy' }), ch(b, 0.7, { flip: true, expr: 'surprised' })], lines: [{ castId: a.id, start: 0.3, dur: 2.2 }, { castId: b.id, start: 2.8, dur: 2 }] } }; }
    { const a = mkCast('kisan'), b = mkCast('mahila');
      D['25d'] = { charStyle: '25d', cast: [a, b], scene: { dur: 99, fx: {}, layers: [bg('village'), ch(a, 0.32, { expr: 'happy' }), ch(b, 0.68, { flip: true })], lines: [{ castId: a.id, start: 0.3, dur: 2 }, { castId: b.id, start: 2.6, dur: 2 }] } }; }
    { const g = mkCast('bhoot'), k = mkCast('desi_bachcha');
      D.horror = { charStyle: 'desi2d', cast: [g, k], scene: { dur: 99, fx: { vignette: true, fog: true }, layers: [bg('desi_night'), ch(k, 0.3, { action: 'scared', expr: 'scared' }), ch(g, 0.7, { flip: true, s: 0.5, y: 0.82 })], lines: [{ castId: g.id, start: 0.5, dur: 2.5 }] } }; }
    { const a = mkCast('desi_dada'), b = mkCast('desi_bachcha');
      D.illus = { charStyle: 'desi2d', cast: [a, b], scene: { dur: 99, fx: {}, layers: [bg('desi_aangan', { assetId: 'illus', kenburns: true, illus: true }), ch(a, 0.3), ch(b, 0.68, { flip: true, expr: 'happy' })], lines: [{ castId: b.id, start: 0.4, dur: 2 }, { castId: a.id, start: 2.8, dur: 2 }] } }; }
    { const a = mkCast('desi_bachcha'), b = mkCast('ladki'), d = mkCast('kutta');
      D.kids = { charStyle: 'desi2d', cast: [a, b, d], scene: { dur: 99, fx: {}, layers: [bg('desi_school'), ch(a, 0.25, { expr: 'happy', action: 'wave' }), ch(d, 0.5, { s: 0.5 }), ch(b, 0.75, { flip: true, expr: 'happy' })], lines: [{ castId: b.id, start: 0.4, dur: 2 }] } }; }
    { const a = mkCast('desi_dadi'), b = mkCast('desi_dada');
      D.bhakti = { charStyle: 'desi2d', cast: [a, b], scene: { dur: 99, fx: {}, layers: [bg('desi_mandir'), ch(a, 0.33, { action: 'namaste' }), ch(b, 0.67, { flip: true, action: 'namaste', expr: 'happy' })], lines: [{ castId: b.id, start: 0.6, dur: 2.4 }] } }; }
    // landing tool cards
    { const c = ['desi_dada', 'desi_bahu', 'desi_bachcha', 'desi_sabziwala', 'gaay'].map(p => mkCast(p));
      D.chars = { charStyle: 'desi2d', cast: c, scene: { dur: 99, fx: {}, layers: [bg('desi_khet'), ...c.map((x, i) => ch(x, 0.12 + i * 0.19, { s: x.rig.kind === 'cow' ? 0.42 : 0.6, expr: i % 2 ? 'happy' : 'neutral', action: i === 2 ? 'wave' : 'idle' }))], lines: [] } }; }
    { D.bg = { charStyle: 'desi2d', cast: [], scene: { dur: 99, fx: {}, cam: { mode: 'panr', zoom: 1.15 }, layers: [bg('desi_khet')], lines: [] } }; }
    { const a = mkCast('desi_ladka');
      D.voice = { charStyle: 'desi2d', cast: [a], scene: { dur: 99, fx: {}, cam: { mode: 'speaker', zoom: 1.6 }, layers: [bg('desi_kitchen'), ch(a, 0.5, { expr: 'happy' })], lines: [{ castId: a.id, start: 0, dur: 99 }] } }; }
    { const a = mkCast('desi_bachcha'), b = mkCast('desi_dadi');
      D.edit = { charStyle: 'desi2d', cast: [a, b], scene: { dur: 99, fx: {}, layers: [bg('desi_aangan'), ch(a, 0.2, { action: 'walk', keys: [{ t: 0, x: 0.1, y: 0.95, s: 0.6 }, { t: 4, x: 0.45, y: 0.95, s: 0.6 }] }), ch(b, 0.75, { flip: true, expr: 'happy' })], lines: [{ castId: b.id, start: 4.2, dur: 2 }] } }; }
    { const a = mkCast('desi_bachcha'), b = mkCast('desi_bahu'), d = mkCast('desi_dada');
      D.hero = { charStyle: 'desi2d', cast: [a, b, d], scene: { dur: 99, fx: {}, cam: { mode: 'dialogue', zoom: 1.35 }, layers: [bg('desi_aangan'), ch(d, 0.22), ch(a, 0.5, { expr: 'happy', s: 0.55 }), ch(b, 0.78, { flip: true, expr: 'surprised' })], lines: [{ castId: a.id, start: 0.6, dur: 2.2 }, { castId: b.id, start: 3.4, dur: 2 }, { castId: d.id, start: 6.0, dur: 2 }] } }; }
    { const a = mkCast('desi_ladka');
      D.actions = { charStyle: 'desi2d', cast: [a], scene: { dur: 99, fx: {}, layers: [bg('desi_street'), ch(a, 0.5)], lines: [] }, cycle: ['walk', 'wave', 'namaste', 'jump', 'point', 'sit'] }; }
    { const a = mkCast('desi_bahu');
      D.expr = { charStyle: 'desi2d', cast: [a], scene: { dur: 99, fx: {}, cam: { mode: 'speaker', zoom: 1.7 }, layers: [bg('desi_kitchen'), ch(a, 0.5)], lines: [{ castId: a.id, start: 0, dur: 99 }] }, exprs: ['happy', 'surprised', 'sad', 'angry', 'scared', 'neutral'] }; }
    { const a = mkCast('desi_sabziwala'), c = mkCast('gaay'), k = mkCast('kutta');
      D.props = { charStyle: 'desi2d', cast: [a, c, k], scene: { dur: 99, fx: {}, layers: [bg('desi_khet'), ch(c, 0.72, { s: 0.45, flip: true }), ch(k, 0.48, { s: 0.42 }), ch(a, 0.22, { action: 'point' })], lines: [] } }; }
    D.volume=JSON.parse(JSON.stringify(D['25d']));
    D.volume.charStyle='volume';
    return D;
  }
  const SC = build();
  // draw one preview frame (t in seconds); loops scenes every `loop` seconds
  function draw(ctx, key, t, o = {}) {
    const d = SC[key] || SC.desi2d, loop = o.loop || 8, lt = t % loop, sc = d.scene;
    if (d.cycle) { const L = sc.layers[1]; L.action = d.cycle[Math.floor(t / 2.2) % d.cycle.length]; }
    if (d.exprs) { const L = sc.layers[1]; L.expr = d.exprs[Math.floor(t / 1.6) % d.exprs.length]; }
    const getSpec = L => (d.cast.find(c => c.id === L.castId) || {}).rig || null;
    R.drawScene(ctx, sc, sc.cam ? lt : t, { getImg: L => (L.assetId && o.images ? o.images[L.assetId] || null : null), getName: L => L.name, getSpec, charStyle: d.charStyle });
  }
  const P = { SC, draw, KEYS: Object.keys(SC) };
  if (NODE) module.exports = P; else root.SVSPreviews = P;
})(this);
