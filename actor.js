// Smart Video Studio – 🧑 Actor बिल्डर (कैरेक्टर स्टेप): category accordion + live thumbnail grids + big animated preview.
// Our own UI and code. Every thumbnail is drawn live by puppet.js on a small canvas, so what you tap is exactly what you get.
// Rig JSON stays backward compatible: new parts are optional fields (normalize() gives defaults).
(function (root) {
  const PU = root.SVSPuppet || (typeof require !== 'undefined' ? require('./puppet.js') : null);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- rig paths ----------
  function getP(r, path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), r); }
  function setP(r, path, v) {
    const ks = path.split('.'), last = ks.pop(); let o = r;
    ks.forEach(k => { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
    if (v === '' || v == null || v === false) delete o[last]; else o[last] = v;
    return r;
  }

  // ---------- colours ----------
  const EYE_COLS = ['#2b1a10', '#5d3a1a', '#8d6e3f', '#3f6b3a', '#3a6ea5', '#6b7b8c', '#111111'];
  const HAIR_COLS = ['#1b1210', '#3b2416', '#6b4423', '#a0522d', '#9a9a9a', '#e8e8e8', '#7b1d12', '#c8a26b'];
  const CLOTH_COLS = ['#f4f1e6', '#ffffff', '#c62828', '#e91e63', '#ff7043', '#ef6c00', '#fbc02d', '#2e7d32', '#3fae5c', '#00897b', '#1565c0', '#3d5cc0', '#81d4fa', '#7b1fa2', '#5d4037', '#212121', '#9e9e9e', '#7b1d12'];
  const SKIN_COLS = () => PU.SKIN.concat(['#c8d6c0']);
  const ACC_COLS = ['#e67e22', '#c0392b', '#f1c40f', '#ffffff', '#16a085', '#d32f2f', '#25a36f', '#3d5cc0', '#e8b923', '#7b1fa2'];

  // ---------- catalog: सिर / शरीर / कपड़े / जूते / सामान ----------
  // feature: { id, label, view, path, items: [[value, label]], colors: {path, list, label}, sliders: [[path, label, min, max, step]], toggles: [[path, label, onValue]], apply(r, v) }
  const D = (obj) => Object.entries(obj || {});
  function parts(name) { return (PU.PARTS && PU.PARTS[name]) || null; }
  const fromParts = (name, fallback) => D(parts(name) || fallback || {});
  function catalog(r) {
    if (r.kind !== 'human') return [
      { id: 'body', label: '🐾 रूप', feats: [
        { id: 'kind', label: 'प्रकार', view: 'full', items: D(PU.KINDS).filter(([k]) => k !== 'human'), path: 'kind', apply: (rr, v) => { const p = PU.PRESETS[v]; rr.kind = v; if (p) { rr.skin = p.skin; rr.outfit = { ...(p.outfit || {}) }; } rr.size = 1; } },
        { id: 'skin', label: 'रंग', colors: { path: 'skin', list: ['#b5783f', '#f5deb3', '#3e2723', '#9e9e9e', '#ff9800', '#212121', '#fbf7ef', '#f4f6ff', '#8d6e63', '#c62828'] } },
        { id: 'size', label: 'आकार', sliders: [['size', 'आकार', 0.6, 1.6, 0.02]] }] }];
    const fem = r.fem, child = r.body === 'child';
    const head = { id: 'head', label: '🙂 सिर', feats: [
      { id: 'face', label: 'चेहरा', view: 'head', path: 'face', items: [['', 'अपने-आप'], ['oval', 'अंडाकार'], ['round', 'गोल'], ['square', 'चौकोर'], ['long', 'लंबा'], ['heart', 'दिल जैसा']] },
      parts('eyes') && { id: 'eyes', label: '👁️ आँखें', view: 'head', path: 'parts.eyes', items: fromParts('eyes') },
      { id: 'pupil', label: '⚫ आँख की पुतली', view: 'head', colors: { path: 'eye', list: EYE_COLS, label: 'पुतली का रंग' }, items: parts('pupil') ? fromParts('pupil') : null, path: 'parts.pupil' },
      parts('lash') && { id: 'lash', label: 'पलक', view: 'head', path: 'parts.lash', items: fromParts('lash') },
      parts('brow') && { id: 'brow', label: 'भौंह', view: 'head', path: 'parts.brow', items: fromParts('brow') },
      parts('nose') && { id: 'nose', label: '👃 नाक', view: 'head', path: 'parts.nose', items: fromParts('nose') },
      parts('ear') && { id: 'ear', label: '👂 कान', view: 'head', path: 'parts.ear', items: fromParts('ear') },
      parts('lips') && { id: 'lips', label: '👄 होंठ / मुँह', view: 'head', path: 'parts.lips', items: fromParts('lips') },
      { id: 'hair', label: '💇 बाल', view: 'head', path: 'hair.style', items: D(PU.HAIRSTYLES), colors: { path: 'hair.color', list: HAIR_COLS, label: 'बालों का रंग' } },
      !fem && !child && { id: 'mustache', label: 'मूँछ', view: 'head', path: 'acc.mustache', items: [['', 'नहीं'], ...fromParts('mustache', { thin: 'पतली', thick: 'घनी', white: 'सफ़ेद' })] },
      !fem && !child && { id: 'beard', label: '🧔 दाढ़ी', view: 'head', path: 'acc.beard', items: [['', 'नहीं'], ...fromParts('beard', { true: 'पूरी दाढ़ी' }).map(([k, l]) => [k === 'true' ? true : k, l])] },
    ].filter(Boolean) };
    const body = { id: 'body', label: '🧍 शरीर', feats: [
      { id: 'type', label: 'शरीर', view: 'full', path: '_body', items: [['man', '👨 आदमी'], ['woman', '👩 औरत'], ['boy', '👦 लड़का'], ['girl', '👧 लड़की'], ['elder_m', '👴 बुज़ुर्ग'], ['elder_f', '👵 बुज़ुर्ग महिला']],
        get: rr => rr.body === 'child' ? (rr.fem ? 'girl' : 'boy') : rr.body === 'elder' ? (rr.fem ? 'elder_f' : 'elder_m') : rr.body === 'woman' || rr.fem ? 'woman' : 'man',
        apply: (rr, v) => { const m = { man: ['man', false], woman: ['woman', true], boy: ['child', false], girl: ['child', true], elder_m: ['elder', false], elder_f: ['elder', true] }[v]; rr.body = m[0]; rr.fem = m[1]; } },
      { id: 'skin', label: '🎨 त्वचा', view: 'head', colors: { path: 'skin', list: SKIN_COLS(), label: 'त्वचा का रंग' } },
      { id: 'shape', label: '📏 अनुपात', view: 'full', sliders: [['size', 'लंबाई', 0.7, 1.3, 0.02], ['wide', 'चौड़ाई / मोटापा', 0.75, 1.4, 0.02], ['waist', 'कमर (पतली ↔ मोटी)', 0.7, 1.5, 0.02], ['head', 'सिर का आकार', 0.8, 1.35, 0.02]],
        toggles: [['belly', '🫃 तोंद', true], ['horror', '👻 डरावना', true]] },
    ] };
    const clothes = parts('tops') ? [
      { id: 'top', label: '👕 ऊपर के कपड़े', feats: [
        { id: 'top', label: 'ऊपर', view: 'torso', path: 'outfit.topStyle', items: fromParts('tops'), get: rr => PU.outfitOf ? PU.outfitOf(rr).top : '', apply: (rr, v) => { const o = PU.outfitOf(rr); rr.outfit.topStyle = v; rr.outfit.bottomStyle = o.bottom || 'pajama'; delete rr.outfit.full; }, colors: { path: 'outfit.top', list: CLOTH_COLS, label: 'रंग' } },
        { id: 'jacket', label: '🧥 जैकेट / कोटी', view: 'torso', path: 'outfit.jacket', items: [['', 'नहीं'], ...fromParts('jackets')], colors: { path: 'outfit.jacketColor', list: CLOTH_COLS, label: 'जैकेट का रंग' } }] },
      { id: 'bottom', label: '👖 नीचे के कपड़े', feats: [
        { id: 'bottom', label: 'नीचे', view: 'legs', path: 'outfit.bottomStyle', items: fromParts('bottoms'), get: rr => PU.outfitOf(rr).bottom, apply: (rr, v) => { const o = PU.outfitOf(rr); rr.outfit.bottomStyle = v; rr.outfit.topStyle = o.top || 'kurta'; delete rr.outfit.full; }, colors: { path: 'outfit.bottom', list: CLOTH_COLS, label: 'रंग' } }] },
      { id: 'full', label: '🥻 पूरे कपड़े', feats: [
        { id: 'outfit', label: 'पूरी पोशाक', view: 'full', path: 'outfit.style', items: D(PU.OUTFITS), apply: (rr, v) => { rr.outfit.style = v; delete rr.outfit.topStyle; delete rr.outfit.bottomStyle; delete rr.outfit.full; } },
        { id: 'fullwear', label: 'पारंपरिक', view: 'full', path: 'outfit.full', items: fromParts('fulls'), get: rr => PU.outfitOf(rr).full || '', apply: (rr, v) => { rr.outfit.full = v; } },
        { id: 'dupatta', label: '🧣 दुपट्टा / पल्लू', view: 'torso', path: 'acc.dupatta', items: [['', 'नहीं'], ...fromParts('dupatta')], colors: { path: 'acc.dupattaColor', list: CLOTH_COLS, label: 'रंग' } },
        { id: 'cols', label: '🎨 रंग', view: 'full', colors: { path: 'outfit.top', list: CLOTH_COLS, label: 'ऊपर / मुख्य' }, colors2: { path: 'outfit.bottom', list: CLOTH_COLS, label: 'नीचे' }, colors3: { path: 'outfit.accent', list: CLOTH_COLS, label: 'किनारी / बॉर्डर' } }] },
    ] : [
      { id: 'full', label: '👕 कपड़े', feats: [
        { id: 'outfit', label: 'पोशाक', view: 'full', path: 'outfit.style', items: D(PU.OUTFITS) },
        { id: 'cols', label: '🎨 रंग', view: 'full', colors: { path: 'outfit.top', list: CLOTH_COLS, label: 'ऊपर / मुख्य' }, colors2: { path: 'outfit.bottom', list: CLOTH_COLS, label: 'नीचे' }, colors3: { path: 'outfit.accent', list: CLOTH_COLS, label: 'किनारी / बॉर्डर' } }] }];
    const shoes = parts('shoes') && { id: 'shoes', label: '👞 जूते', feats: [
      { id: 'shoes', label: 'जूते / चप्पल', view: 'feet', path: 'outfit.shoes', items: [['', 'अपने-आप'], ...fromParts('shoes')], colors: { path: 'outfit.shoeColor', list: ['#6d4c41', '#3e2723', '#212121', '#8e2430', '#e8b923', '#ffffff', '#1565c0'], label: 'रंग' } }] };
    const accF = [
      { id: 'headwear', label: '👳 पगड़ी / टोपी', view: 'head', path: '_headwear', items: [['', 'कुछ नहीं'], ['turban', '👳 पगड़ी'], ...fromParts('turbans').map(([k, l]) => ['turban:' + k, l]), ['cap', '🧢 टोपी'], ...fromParts('caps').map(([k, l]) => ['cap:' + k, l])],
        get: rr => rr.acc.turban ? (rr.acc.turbanStyle ? 'turban:' + rr.acc.turbanStyle : 'turban') : rr.acc.cap ? (typeof rr.acc.cap === 'string' ? 'cap:' + rr.acc.cap : 'cap') : '',
        apply: (rr, v) => { const tc = typeof rr.acc.turban === 'string' ? rr.acc.turban : '#e67e22'; delete rr.acc.turban; delete rr.acc.turbanStyle; delete rr.acc.cap; if (!v) return; const [k, s] = v.split(':'); if (k === 'turban') { rr.acc.turban = tc; if (s) rr.acc.turbanStyle = s; } else rr.acc.cap = s || true; },
        colors: { path: 'acc.turban', list: ACC_COLS, label: 'पगड़ी का रंग', onlyIf: rr => !!rr.acc.turban } },
      { id: 'glasses', label: '👓 चश्मा', view: 'head', path: 'acc.glasses', items: [['', 'नहीं'], ...fromParts('glasses', { true: 'चश्मा' }).map(([k, l]) => [k === 'true' ? true : k, l])] },
      parts('makeup') && { id: 'makeup', label: '💄 मेकअप', view: 'head', toggles: fromParts('makeup').map(([k, l]) => ['acc.' + k, l, true]), colors: { path: 'acc.lali', list: ['#c2185b', '#d32f2f', '#ad1457', '#8e2430', '#e57373'], label: 'लाली का रंग', onlyIf: rr => !!rr.acc.lali } },
      parts('wound') && { id: 'wound', label: '🩹 घाव / चोट', view: 'head', path: 'acc.wound', items: [['', 'नहीं'], ...fromParts('wound')] },
      { id: 'jewel', label: '💍 गहने', view: 'head', toggles: [['acc.bindi', '🔴 बिंदी', true], ['acc.tilak', '🟠 तिलक', true], ['acc.earrings', '💛 झुमके', true], ['acc.nosering', '💍 नथ', true], ...fromParts('jewelry').map(([k, l]) => ['acc.' + k, l, true])] },
      { id: 'extras', label: '🎒 हाथ / कंधे पर', view: 'full', toggles: [['acc.gamchha', '🧣 गमछा', '#d32f2f'], ['acc.shawl', '🧶 शॉल', '#8d6e63'], ['acc.stick', '🦯 लाठी', true], ['acc.book', '📕 किताब', true], ['acc.bag', '🎒 बस्ता', true]],
        extra: rr => rr.acc.gamchha ? 'gamchha' : '' },
    ].filter(Boolean);
    return [head, body, ...clothes, shoes, { id: 'acc', label: '💎 सामान / गहने', feats: accF }].filter(Boolean);
  }
  function featValue(f, r) { return f.get ? f.get(r) : f.path ? getP(r, f.path) : undefined; }
  function applyItem(f, r, v) { if (f.apply) f.apply(r, v); else setP(r, f.path, v); return r; }
  function sameVal(a, b) { return (a == null || a === '' || a === false ? '' : String(a)) === (b == null || b === '' || b === false ? '' : String(b)); }

  // items in use (for "✔️ इस्तेमाल हुई चीज़ें")
  function usedItems(r) {
    const out = [];
    catalog(r).forEach(cat => cat.feats.forEach(f => {
      if (f.items && f.path && f.path[0] !== '_' && f.id !== 'outfit' && f.id !== 'hair' && f.id !== 'top' && f.id !== 'bottom' && f.id !== 'kind') {
        const v = featValue(f, r); if (v != null && v !== '' && v !== false) { const it = f.items.find(([k]) => sameVal(k, v)); out.push({ cat: cat.id, feat: f.id, label: f.label + ': ' + (it ? it[1] : v), clear: rr => applyItem(f, rr, '') }); }
      }
      if (f.id === 'headwear') { const v = featValue(f, r); if (v) { const it = f.items.find(([k]) => k === v); out.push({ cat: cat.id, feat: f.id, label: it ? it[1] : v, clear: rr => applyItem(f, rr, '') }); } }
      (f.toggles || []).forEach(([p, l]) => { if (getP(r, p)) out.push({ cat: cat.id, feat: f.id, label: l, clear: rr => setP(rr, p, null) }); });
    }));
    return out;
  }

  // ---------- thumbnail drawing ----------
  function drawThumb(cv, rig, view, style, opt) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height;
    x.clearRect(0, 0, W, H); x.fillStyle = opt && opt.bg || '#eef6ff'; x.fillRect(0, 0, W, H);
    try { const f = PU.frame(rig, view || 'full', W, H, style); PU.draw(x, rig, { x: f.x, y: f.y, h: f.h, action: 'idle', lt: 0.4, seed: 2, noShadow: true, style, blink: 1, expr: (opt && opt.expr) || 'neutral' }); } catch (e) { x.fillStyle = '#c62828'; x.fillText('!', W / 2, H / 2); }
  }

  // ---------- the builder UI ----------
  // opts: { cast, style, changed(rig), rename(name), back(), saveLib(), title }
  function mount(host, opts) {
    const c = opts.cast; if (!c.rig) c.rig = PU.autoSpec(c.name, c.look);
    const A = PU.ACTIONS, actions = Object.keys(A).filter(k => k !== 'none'), exprs = Object.keys(PU.EXPR);
    const st = Object.assign({ cat: 'head', feat: 'hair', tab: 'add', ai: 0, ei: 0, talk: false, flip: false, skel: false, zoom: 'full' }, mount.last || {});
    const start = JSON.stringify(c.rig), undo = [], redo = [];
    let raf = 0, t0 = performance.now();
    const rig = () => PU.normalize(c.rig);
    const style = () => (typeof opts.style === 'function' ? opts.style() : opts.style) || '';
    function commit(f, label) { opts.before && opts.before(); undo.push(JSON.stringify(c.rig)); if (undo.length > 60) undo.shift(); redo.length = 0; const r = clone(PU.normalize(c.rig)); f(r); r.preset = ''; c.rig = r; opts.changed && opts.changed(r, label); renderBody(); }
    let dragBase = null; // live preview while a slider / colour picker moves; one undo step when it is let go
    function live(f) { if (dragBase == null) dragBase = JSON.stringify(c.rig); f(c.rig); }
    function liveEnd(f, label) { if (dragBase != null) { c.rig = JSON.parse(dragBase); dragBase = null; } commit(f, label); }
    function setRig(json) { opts.before && opts.before(); c.rig = JSON.parse(json); opts.changed && opts.changed(c.rig); renderBody(); }

    host.innerHTML = `<div class="act">
      <div class="act-top">
        <button data-k="back" title="सभी कैरेक्टर">←</button>
        <input class="act-name" value="${esc(c.name)}" aria-label="नाम">
        <button data-k="undo" title="पिछला (अनडू)">↶</button><button data-k="redo" title="अगला (रीडू)">↷</button>
        <button data-k="reset" title="शुरू वाला रूप">⟲ रीसेट</button><button data-k="rand" title="रैंडम रंग">🎲</button>
        <button data-k="save" class="primary">✅ सेव</button>
      </div>
      <div class="act-main">
        <div class="act-pv">
          <canvas width="420" height="500"></canvas>
          <div class="act-ctl">
            <button data-k="aprev" aria-label="पिछला एक्शन">◀</button><span class="act-al"></span><button data-k="anext" aria-label="अगला एक्शन">▶</button>
          </div>
          <div class="act-ctl act-tg">
            <button data-k="expr" title="भाव बदलें"></button>
            <button data-k="talk" title="बोलते हुए">🗣️ बोलना</button>
            <button data-k="flip" title="पलटें">↔️ पलटें</button>
            <button data-k="skel" title="स्केलेटन मोड">🦴 स्केलेटन</button>
            <button data-k="zoom" title="चेहरा / पूरा"></button>
          </div>
          <div class="actor-export">
            <label>एक्शन<select data-pick-action>${actions.map(k=>`<option value="${k}">${esc(A[k])}</option>`).join('')}</select></label>
            <label>3D कोण <output data-yaw-label>19°</output><input type="range" data-pick-angle min="-180" max="180" value="19"></label>
            <button data-cycle>360° देखें</button><button data-cutout>PNG ↓</button>
            ${opts.stage?'<button data-to-stage>स्टेज पर लगाएँ →</button>':''}
          </div>
          <p class="hint act-pvh">एनिमेशन प्रीव्यू · ◀ ▶ से एक्शन बदलें</p>
        </div>
        <div class="act-side">
          <div class="act-tabs"><button data-tab="add">➕ जोड़ें</button><button data-tab="used">✔️ इस्तेमाल हुई चीज़ें <b class="act-n"></b></button></div>
          <div class="act-body"></div>
        </div>
      </div></div>`;
    const q = s => host.querySelector(s), cv = q('.act-pv canvas'), cx = cv.getContext('2d');
    let spin=false,angle=19,force3d=false;
    const actorStyle=()=>force3d?'volume':style();
    q('[data-pick-action]').onchange=e=>{st.ai=actions.indexOf(e.target.value);syncCtl()};
    q('[data-pick-angle]').oninput=e=>{force3d=true;spin=false;angle=+e.target.value;syncCtl()};
    q('[data-cycle]').onclick=()=>{force3d=true;spin=!spin;syncCtl()};
    const state=()=>({yaw:angle,flip:st.flip,expr:exprs[st.ei],action:actions[st.ai],spin,useRig:actorStyle()==='volume'});
    if(opts.stage)q('[data-to-stage]').onclick=()=>opts.stage(state());
    q('[data-cutout]').onclick=()=>{
      const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=2048;
      PU.draw(canvas.getContext('2d'),c.rig,{...state(),x:768,y:1820,h:1480,lt:.35,noShadow:true,style:actorStyle()});
      canvas.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=c.name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)});
    };
    const syncCtl = () => {
      q('[data-pick-action]').value=actions[st.ai];
      q('[data-cycle]').textContent=spin?'घूमना रोकें':'360° देखें';
      q('[data-yaw-label]').value=angle+'°';
      q('.act-al').textContent = A[actions[st.ai]] || actions[st.ai];
      q('[data-k=expr]').textContent = (exprs[st.ei] === 'neutral' ? '🙂 ' : '') + 'भाव: ' + (PU.EXPR[exprs[st.ei]] || '');
      q('[data-k=talk]').classList.toggle('on', st.talk); q('[data-k=flip]').classList.toggle('on', st.flip); q('[data-k=skel]').classList.toggle('on', st.skel);
      q('[data-k=zoom]').textContent = st.zoom === 'head' ? '🧍 पूरा देखें' : '🔍 चेहरा देखें';
      host.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === st.tab));
      mount.last = { cat: st.cat, feat: st.feat, ai: st.ai, ei: st.ei, talk: st.talk, flip: st.flip, skel: st.skel, zoom: st.zoom };
    };
    function loop() {
      if (!cv.isConnected) { cancelAnimationFrame(raf); return; }
      if(!cv.getClientRects().length){raf=requestAnimationFrame(loop);return}
      const tt = (performance.now() - t0) / 1000, W = cv.width, H = cv.height, r = c.rig;
      cx.clearRect(0, 0, W, H);
      const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d6efff'); g.addColorStop(0.8, '#f4f9ff'); g.addColorStop(0.8, '#a5d6a7'); g.addColorStop(1, '#81c784'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      const head = st.zoom === 'head' && r.kind === 'human', f = PU.frame(r, head ? 'head' : 'full', W, H * (head ? 1 : 0.94), actorStyle());
      const act = actions[st.ai], walking = act === 'walk' || act === 'run';
      PU.draw(cx, r, { x: f.x, y: f.y + (head ? 0 : H * 0.03), h: f.h, action: act, lt: tt, expr: exprs[st.ei], talking: st.talk || act === 'talk', seed: 3, yaw:angle+(spin?tt*65:0), style: actorStyle(), flip: st.flip, skeleton: st.skel, noShadow: head });
      if (walking && !head) { cx.fillStyle = 'rgba(46,125,50,0.35)'; const off = (tt * (act === 'run' ? 160 : 70)) % 60; for (let x = -60; x < W + 60; x += 60) cx.fillRect(st.flip ? x + off : x - off, H * 0.86, 26, 4); }
      raf = requestAnimationFrame(loop);
    }

    // ----- body (accordion / used items) -----
    function renderBody() {
      const r = rig(), cats = catalog(r), body = q('.act-body');
      q('.act-n').textContent = usedItems(r).length || '';
      if (st.tab === 'used') {
        const u = usedItems(r);
        body.innerHTML = u.length ? `<div class="act-used">${u.map((x, i) => `<span class="chip"><button data-goto="${x.cat}/${x.feat}">${esc(x.label)}</button><button data-rm="${i}" title="हटाएँ">✖</button></span>`).join('')}</div><p class="hint">✖ = हटाएँ · नाम छूएँ = उस हिस्से पर जाएँ</p>` : '<p class="hint">अभी कोई अलग चीज़ नहीं लगी — ➕ जोड़ें से चुनें।</p>';
        body.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => commit(rr => u[+b.dataset.rm].clear(rr), 'हटाया'));
        body.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { const [ca, fe] = b.dataset.goto.split('/'); st.cat = ca; st.feat = fe; st.tab = 'add'; syncCtl(); renderBody(); });
        return;
      }
      if (!cats.some(ca => ca.id === st.cat)) st.cat = cats[0].id;
      body.innerHTML = cats.map(ca => { const open = ca.id === st.cat, fs = ca.feats;
        if (open && !fs.some(f => f.id === st.feat)) st.feat = fs[0].id;
        return `<div class="act-cat${open ? ' open' : ''}"><button class="act-ch" data-cat="${ca.id}">${ca.label}<span>${open ? '▾' : '▸'}</span></button>
          ${open ? `<div class="act-feats">${fs.map(f => `<button data-feat="${f.id}" class="${f.id === st.feat ? 'on' : ''}">${f.label}</button>`).join('')}</div><div class="act-fbody"></div>` : ''}</div>`; }).join('');
      body.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { st.cat = st.cat === b.dataset.cat ? '' : b.dataset.cat; const ca = cats.find(x => x.id === st.cat); if (ca) { st.feat = ca.feats[0].id; autoZoom(ca.feats[0]); } syncCtl(); renderBody(); });
      body.querySelectorAll('[data-feat]').forEach(b => b.onclick = () => { st.feat = b.dataset.feat; const f = cats.find(x => x.id === st.cat).feats.find(x => x.id === st.feat); autoZoom(f); syncCtl(); renderBody(); });
      const ca = cats.find(x => x.id === st.cat); if (ca) renderFeat(ca.feats.find(x => x.id === st.feat), body.querySelector('.act-fbody'), r);
    }
    function autoZoom(f) { if (!f) return; if (f.view === 'head' && rig().kind === 'human') st.zoom = 'head'; else if (f.view && f.view !== 'head') st.zoom = 'full'; }
    function swatches(spec, r, key) {
      if (!spec || (spec.onlyIf && !spec.onlyIf(r))) return '';
      const cur = String(getP(r, spec.path) || '').toLowerCase();
      return `<div class="act-sw"><span class="hint">${spec.label || 'रंग'}</span>${spec.list.map(col => `<button data-col="${key}" data-v="${col}" style="background:${col}" class="${cur === col.toLowerCase() ? 'on' : ''}" aria-label="${col}"></button>`).join('')}<input type="color" data-colin="${key}" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#888888'}"></div>`;
    }
    function renderFeat(f, el, r) {
      if (!f || !el) return;
      const cur = featValue(f, r), cs = { c1: f.colors, c2: f.colors2, c3: f.colors3 };
      let h = '';
      if (f.items) h += `<div class="act-grid">${f.items.map(([v, l], i) => `<button data-it="${i}" class="${sameVal(v, cur) ? 'on' : ''}"><canvas width="96" height="96"></canvas><small>${esc(l)}</small></button>`).join('')}</div>`;
      if (f.toggles) h += `<div class="act-grid">${f.toggles.map(([p, l], i) => `<button data-tg="${i}" class="${getP(r, p) ? 'on' : ''}"><canvas width="96" height="96"></canvas><small>${esc(l)}${getP(r, p) ? ' ✓' : ''}</small></button>`).join('')}</div>`;
      h += swatches(cs.c1, r, 'c1') + swatches(cs.c2, r, 'c2') + swatches(cs.c3, r, 'c3');
      if (f.id === 'extras' && r.acc.gamchha) h += `<div class="act-sw"><span class="hint">गमछा</span><button data-gs="shoulder" class="${r.acc.gamchhaStyle !== 'neck' ? 'on2' : ''}">कंधे पर</button><button data-gs="neck" class="${r.acc.gamchhaStyle === 'neck' ? 'on2' : ''}">गले में</button></div>` + swatches({ path: 'acc.gamchha', list: ACC_COLS, label: 'गमछे का रंग' }, r, 'gc');
      if (f.sliders) h += f.sliders.map(([p, l, a, b, s]) => `<label class="act-sl">${l} <input type="range" min="${a}" max="${b}" step="${s}" data-sl="${p}" value="${getP(r, p) || 1}"><button data-slr="${p}" title="सामान्य">↺</button></label>`).join('');
      el.innerHTML = h || '<p class="hint">इस हिस्से में अभी कुछ नहीं</p>';
      // thumbnails (drawn in small batches so the phone stays smooth)
      const jobs = [];
      el.querySelectorAll('[data-it]').forEach(b => { const v = f.items[+b.dataset.it][0]; jobs.push(() => drawThumb(b.querySelector('canvas'), applyItem(f, clone(r), v), f.view, style())); });
      el.querySelectorAll('[data-tg]').forEach(b => { const [p, , on] = f.toggles[+b.dataset.tg]; jobs.push(() => { const rr = clone(r); setP(rr, p, getP(rr, p) || on); if (p === 'horror') rr.horror = true; drawThumb(b.querySelector('canvas'), rr, f.view, style()); }); });
      const run = () => { const t = performance.now(); while (jobs.length && performance.now() - t < 24) jobs.shift()(); if (jobs.length && el.isConnected) setTimeout(run, 0); };
      run();
      el.querySelectorAll('[data-it]').forEach(b => b.onclick = () => commit(rr => applyItem(f, rr, f.items[+b.dataset.it][0]), f.label));
      el.querySelectorAll('[data-tg]').forEach(b => b.onclick = () => { const [p, , on] = f.toggles[+b.dataset.tg]; commit(rr => { const now = getP(rr, p); if (p === 'horror' || p === 'belly') rr[p] = !now; else setP(rr, p, now ? null : on); }, f.label); });
      el.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { const spec = b.dataset.col === 'gc' ? { path: 'acc.gamchha' } : cs[b.dataset.col]; commit(rr => setP(rr, spec.path, b.dataset.v), 'रंग'); });
      el.querySelectorAll('[data-colin]').forEach(n => { const spec = n.dataset.colin === 'gc' ? { path: 'acc.gamchha' } : cs[n.dataset.colin]; n.oninput = () => live(r2 => setP(r2, spec.path, n.value)); n.onchange = () => liveEnd(rr => setP(rr, spec.path, n.value), 'रंग'); });
      el.querySelectorAll('[data-gs]').forEach(b => b.onclick = () => commit(rr => { rr.acc.gamchhaStyle = b.dataset.gs; }, 'गमछा'));
      el.querySelectorAll('[data-sl]').forEach(n => { n.oninput = () => live(r2 => { r2[n.dataset.sl] = +n.value; }); n.onchange = () => { const v = +n.value; liveEnd(rr => { rr[n.dataset.sl] = v; }, 'अनुपात'); }; });
      el.querySelectorAll('[data-slr]').forEach(b => b.onclick = () => commit(rr => { rr[b.dataset.slr] = 1; }, 'अनुपात'));
    }

    // ----- toolbar -----
    host.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (k === 'back') return opts.back && opts.back();
      if (k === 'save') return opts.save && opts.save();
      if (k === 'undo') { if (!undo.length) return; redo.push(JSON.stringify(c.rig)); return setRig(undo.pop()); }
      if (k === 'redo') { if (!redo.length) return; undo.push(JSON.stringify(c.rig)); return setRig(redo.pop()); }
      if (k === 'reset') { if (JSON.stringify(c.rig) === start) return; undo.push(JSON.stringify(c.rig)); redo.length = 0; return setRig(start); }
      if (k === 'rand') return commit(rr => { const pk = l => l[Math.floor(Math.random() * l.length)]; if (rr.kind === 'human') { rr.skin = pk(PU.SKIN); rr.outfit.top = pk(CLOTH_COLS); rr.outfit.accent = pk(CLOTH_COLS); rr.outfit.bottom = pk(CLOTH_COLS); rr.hair.color = pk(HAIR_COLS.slice(0, 4)); } else rr.skin = pk(['#b5783f', '#f5deb3', '#3e2723', '#9e9e9e', '#ff9800', '#212121']); }, 'रैंडम');
      if (k === 'aprev') st.ai = (st.ai + actions.length - 1) % actions.length;
      if (k === 'anext') st.ai = (st.ai + 1) % actions.length;
      if (k === 'expr') st.ei = (st.ei + 1) % exprs.length;
      if (k === 'talk') st.talk = !st.talk;
      if (k === 'flip') st.flip = !st.flip;
      if (k === 'skel') st.skel = !st.skel;
      if (k === 'zoom') st.zoom = st.zoom === 'head' ? 'full' : 'head';
      t0 = performance.now(); syncCtl();
    });
    host.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { st.tab = b.dataset.tab; syncCtl(); renderBody(); });
    const nm = q('.act-name'); nm.onchange = () => { const v = nm.value.trim().slice(0, 40); if (v && opts.rename) opts.rename(v); };
    syncCtl(); renderBody(); loop();
    return { destroy() { cancelAnimationFrame(raf); host.innerHTML = ''; }, undoCount: () => undo.length, state: st };
  }

  const API = { mount, catalog, usedItems, applyItem, featValue, getP, setP, drawThumb, EYE_COLS, HAIR_COLS, CLOTH_COLS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SVSActor = API;
})(this);
