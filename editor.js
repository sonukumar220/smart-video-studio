// Smart Video Studio – Step 3: Scene Editor (🎬 एडिटर टैब). Uses render.js, timeline.js, store.js, ai.js (IMG)
const Editor = (() => {
  const R = SVSRender, S = SVSStore, TL = SVSTimeline;
  let pid = null, doc = null, si = 0, t = 0, sel = null, root = null, cv = null, ctx = null, tl = null;
  let playing = false, playMode = 'scene', speed = 1, autoKey = false, hist = new S.History(), saveTimer = null, lastSnap = 0;
  let actx = null, sources = [], playStartWall = 0, playStartT = 0, projOffset = 0;
  const SPEEDS = [0.5, 1, 1.5, 2];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const q = s => root.querySelector(s);
  const scene = () => doc && doc.scenes[si];
  const layer = id => scene()?.layers.find(l => l.id === id);
  const isV = () => doc.ratio === '9:16';
  const ACTIONS = [['idle', '😮‍💨 साँस (खड़ा)'], ['walk', '🚶 चलना'], ['run', '🏃 दौड़ना'], ['sit', '🪑 बैठना'], ['talk', '🗣️ बोलना'], ['jump', '🤸 कूदना'], ['shiver', '😨 काँपना'], ['none', '— कुछ नहीं']];

  // ---------- doc building ----------
  function charLayer(castId, name, x, i) {
    return { id: S.uid(), kind: 'char', castId, name, start: 0, dur: 0, action: 'idle', flip: false, fadeIn: 0, fadeOut: 0, locked: false, hidden: false,
      keys: [{ t: 0, x, y: 0.95, s: isV() ? 0.38 : 0.55 }] };
  }
  function textLayer(text, dur) {
    return { id: S.uid(), kind: 'text', name: 'सबटाइटल', text, start: 0, dur, action: 'none', fadeIn: 0, fadeOut: 0, keys: [{ t: 0, x: 0.5, y: 0.88, s: isV() ? 0.032 : 0.05 }] };
  }
  function bgLayer(proc, dur, prompt) { return { id: S.uid(), kind: 'bg', name: 'बैकग्राउंड', proc, prompt: prompt || '', start: 0, dur, locked: true, kenburns: false, keys: [] }; }
  function newScene(o = {}) {
    const dur = o.dur || 8;
    const sc = { id: S.uid(), name: o.name || 'सीन', dur, text: o.text || '', location: o.location || '', prompt: o.prompt || '', style: o.style || 'village',
      fx: o.fx || { dark: false, vignette: false, flicker: false, fog: false }, voice: null, music: null, layers: [bgLayer(o.proc || 'village', dur, o.prompt)] };
    return sc;
  }
  function fitLayers(sc) { sc.layers.forEach(L => { if (!L.dur || L.start + L.dur > sc.dur) { L.start = Math.min(L.start, sc.dur - 0.2); L.dur = sc.dur - L.start; } }); }

  function buildFromScript(p) {
    const d = { v: 1, ratio: p.ratio || '16:9', cast: [], media: [], scenes: [], styleDefault: p.type === 'cartoon' ? 'village' : 'kids' };
    doc = d;
    (p.script?.characters || []).forEach(c => d.cast.push({ id: S.uid(), name: c.name, look: c.look || '', assetId: null }));
    const all = (p.script?.parts || []).flatMap(x => x.scenes || []);
    all.forEach((s, i) => {
      const loc = s.background || '', proc = R.procFor(loc + ' ' + (s.emotion || '') + ' ' + (s.image_prompt || ''));
      const horror = proc === 'haunted' || /डर|horror/i.test(s.emotion || '');
      const sc = newScene({ name: 'सीन ' + (s.no || i + 1), dur: R.clamp(+s.duration_sec || 8, 2, 180), location: loc, prompt: s.image_prompt || loc,
        text: [s.narration, ...(s.dialogues || []).map(x => x.speaker + ': ' + x.text)].filter(Boolean).join('\n'), proc,
        style: horror ? 'horror' : d.styleDefault, fx: { dark: horror, vignette: horror, flicker: false, fog: horror } });
      const names = s.characters || [], speakers = new Set((s.dialogues || []).map(x => x.speaker));
      names.forEach((n, k) => {
        let c = d.cast.find(c => c.name === n); if (!c) { c = { id: S.uid(), name: n, look: '', assetId: null }; d.cast.push(c); }
        const L = charLayer(c.id, n, (k + 1) / (names.length + 1)); L.action = speakers.has(n) ? 'talk' : 'idle'; if (k >= names.length / 2) L.flip = true;
        sc.layers.push(L);
      });
      const sub = s.dialogues?.[0] ? s.dialogues[0].text : (s.narration || '');
      if (sub) sc.layers.push(textLayer(sub.slice(0, 110), sc.dur));
      fitLayers(sc); d.scenes.push(sc);
    });
    if (!d.scenes.length) d.scenes.push(template('village'));
    return d;
  }

  const TEMPLATES = {
    village: { name: '🌞 गाँव का दिन', proc: 'village', style: 'village', prompt: 'Indian village in daytime, mud huts, big neem tree, small tea stall with sign, dirt road, blue sky, wide shot, no people',
      fx: {}, text: 'एक सुबह गाँव में…' },
    haunted: { name: '🏚️ भूतिया हवेली (रात)', proc: 'haunted', style: 'horror', prompt: 'old abandoned haunted haveli mansion at night, full moon, dead tree, fog, glowing windows, wide shot, no people',
      fx: { dark: false, vignette: true, flicker: true, fog: true }, text: 'उस रात हवेली से अजीब आवाज़ें आ रही थीं…' },
    school: { name: '🏫 स्कूल की कक्षा', proc: 'school', style: 'kids', prompt: 'Indian village school classroom, green chalkboard with Hindi letters, wooden benches, windows with sunlight, wide shot, no people',
      fx: {}, text: 'मास्टर जी ने कक्षा में प्रवेश किया।' },
  };
  function template(k) {
    const T = TEMPLATES[k], sc = newScene({ name: T.name.replace(/^\S+\s/, ''), dur: 8, proc: T.proc, prompt: T.prompt, style: T.style, fx: { dark: false, vignette: false, flicker: false, fog: false, ...T.fx } });
    sc.layers.push(textLayer(T.text, 8)); fitLayers(sc); return sc;
  }

  // ---------- history / save ----------
  function before() { hist.push(JSON.stringify(doc)); }
  function changed(noTl) { draw(); if (!noTl) tl.render(); drawProps(); drawTabs(); scheduleSave(); }
  function scheduleSave() {
    clearTimeout(saveTimer);
    q('.ed-saved').textContent = '…';
    saveTimer = setTimeout(async () => {
      await S.saveDoc(pid, doc);
      if (Date.now() - lastSnap > 120000) { lastSnap = Date.now(); await S.snapshot(pid, doc, 'ऑटो'); }
      q('.ed-saved').textContent = '✓ सेव';
    }, 700);
  }
  function undo() { const s = hist.undo(JSON.stringify(doc)); if (s) { doc = JSON.parse(s); si = Math.min(si, doc.scenes.length - 1); changed(); } }
  function redo() { const s = hist.redo(JSON.stringify(doc)); if (s) { doc = JSON.parse(s); si = Math.min(si, doc.scenes.length - 1); changed(); } }

  // ---------- drawing ----------
  function castOf(L) { return L.castId ? doc.cast.find(c => c.id === L.castId) : null; }
  function getImg(L) { if (L.kind === 'char') { const c = castOf(L); return S.img(c?.assetId || L.assetId); } return S.img(L.assetId); }
  const getName = L => castOf(L)?.name || L.name;
  function draw() {
    if (!ctx || !scene()) return;
    R.drawScene(ctx, scene(), t, { getImg, getName, selected: playing ? null : sel });
    q('.ed-time').textContent = t.toFixed(1) + ' / ' + R.sceneLength(scene()).toFixed(1) + 's';
    tl && tl.setPlayhead(t);
  }
  function seek(nt) { t = R.clamp(nt, 0, R.sceneLength(scene())); if (playing) restartAudio(); draw(); drawProps(); }

  // ---------- UI ----------
  function mount(el) {
    root = el;
    el.innerHTML = `<div class="ed">
      <div class="ed-top">
        <button data-a="fs" title="पूरी स्क्रीन">⛶</button><button data-p="scene">⚙️ सीन</button><button data-p="history">🕘 हिस्ट्री</button>
        <button data-a="save">💾 सेव</button><span class="ed-saved"></span><button data-p="frames">🎞️ सीन सूची</button><button data-p="download" class="hot">⬇️ डाउनलोड</button>
      </div>
      <div class="ed-stage"><canvas></canvas><div class="ed-q"></div></div>
      <div class="ed-bar">
        <button data-a="prev">⏮</button><button data-a="play" class="big">▶</button><button data-a="playall" title="पूरा प्रोजेक्ट चलाएँ">🎬</button><button data-a="next">⏭</button>
        <button data-a="speed">1x</button><button data-a="zout">🔍−</button><button data-a="zin">🔍+</button><button data-a="reset">↺</button><span class="ed-time"></span>
      </div>
      <div class="ed-bar">
        <button data-a="dup" title="डुप्लिकेट">⧉</button><button data-a="cut" title="प्लेहेड पर काटें">✂️</button><button data-p="media" title="जोड़ें">➕</button>
        <button data-a="undo">↶</button><button data-a="redo">↷</button><button data-a="smaller">➖</button><button data-a="bigger">➕</button>
        <button data-a="autokey" title="ऑटो कीफ़्रेम">🔑</button><button data-a="del" title="हटाएँ">🗑️</button>
      </div>
      <div class="ed-props"></div>
      <div class="ed-scenes"></div>
      <div class="ed-tl"></div>
      <div class="ed-panel" hidden></div>
      <div class="ed-tools">
        <button data-p="help">📘<small>मदद</small></button><button data-p="cast">🧑<small>कैरेक्टर</small></button><button data-p="media">🖼️<small>मीडिया</small></button>
        <button data-p="templates">🧩<small>टेम्पलेट</small></button><button data-p="imagegen">✨<small>इमेज AI</small></button><button data-p="audio">🎵<small>ऑडियो</small></button>
        <button data-p="fx">👻<small>इफ़ेक्ट</small></button><button data-a="addtext">🔤<small>टेक्स्ट</small></button><button data-p="videogen">🎥<small>वीडियो AI</small></button>
      </div></div>`;
    cv = q('canvas'); ctx = cv.getContext('2d');
    tl = TL.create(q('.ed-tl'), { scene, time: () => t, seek, select: (id, fromTl) => { sel = id; draw(); drawProps(); if (!fromTl) tl.render(); }, selected: () => sel, before, changed: () => changed(), live: draw });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a));
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => panel(b.dataset.p));
    bindCanvas();
    S.onLoaded = () => draw();
    IMG.onStatus = s => { const e = root && q('.ed-q'); if (e) { e.textContent = s; e.hidden = !s; } };
  }

  async function open(projectId, el) {
    stop();
    if (!root || !el.contains(root.querySelector('.ed'))) mount(el);
    pid = projectId; si = 0; t = 0; sel = null; hist.clear();
    const p = getP(pid);
    doc = await S.loadDoc(pid);
    if (!doc) { doc = buildFromScript(p); await S.saveDoc(pid, doc); await S.snapshot(pid, doc, 'शुरुआत'); }
    doc.ratio = p.ratio || doc.ratio;
    cv.width = isV() ? 540 : 960; cv.height = isV() ? 960 : 540;
    root.querySelector('.ed').classList.toggle('vert', isV());
    q('.ed-saved').textContent = '✓ सेव';
    q('.ed-panel').hidden = true;
    changed(); 
  }

  function drawTabs() {
    const el = q('.ed-scenes');
    el.innerHTML = doc.scenes.map((s, i) => `<button class="${i === si ? 'on' : ''}" data-i="${i}">${i + 1}. ${esc(s.name).slice(0, 14)}</button>`).join('') + '<button data-add>＋</button>';
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => goScene(+b.dataset.i));
    el.querySelector('[data-add]').onclick = () => { before(); doc.scenes.splice(si + 1, 0, newScene({ name: 'नया सीन', proc: 'village' })); goScene(si + 1); changed(); };
    const on = el.querySelector('.on'); on && on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function goScene(i) { si = R.clamp(i, 0, doc.scenes.length - 1); t = 0; sel = null; if (playing && playMode === 'scene') stop(); draw(); tl.render(); drawTabs(); drawProps(); }

  function drawProps() {
    const el = q('.ed-props'), L = sel && layer(sel);
    if (!L) { el.innerHTML = `<span class="hint">कैनवास पर किसी कैरेक्टर/टेक्स्ट को छूकर चुनें · खींचें = जगह, दो उँगली = छोटा/बड़ा${autoKey ? ' · 🔑 ऑटो-कीफ़्रेम चालू' : ''}</span>`; return; }
    const st = R.interpKeys(L.keys, t - L.start);
    el.innerHTML = `<b>${esc(getName(L))}</b>
      ${L.kind === 'text' ? `<textarea data-f="text" rows="2">${esc(L.text)}</textarea><input type="color" data-f="color" value="${L.color || '#ffffff'}">` : ''}
      ${L.kind === 'char' || L.kind === 'img' ? `<select data-f="action">${ACTIONS.map(([k, v]) => `<option value="${k}" ${L.action === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button data-x="flip">↔️ पलटें</button><button data-x="walk">🚶‍♂️ चलकर पार</button>` : ''}
      ${L.kind === 'bg' ? `<button data-x="genbg">✨ AI बैकग्राउंड</button><label class="chk"><input type="checkbox" data-f="kenburns" ${L.kenburns ? 'checked' : ''}> धीमा ज़ूम</label>` : ''}
      ${L.kind !== 'bg' ? `<button data-x="up">⬆️ आगे</button><button data-x="down">⬇️ पीछे</button><button data-x="key">🔑 कीफ़्रेम (${(L.keys || []).length})</button><button data-x="clearkeys">✖ कीफ़्रेम</button>` : ''}
      <label class="chk"><input type="checkbox" data-f="fadeIn" ${L.fadeIn ? 'checked' : ''}> फ़ेड इन</label><label class="chk"><input type="checkbox" data-f="fadeOut" ${L.fadeOut ? 'checked' : ''}> फ़ेड आउट</label>
      <span class="hint">शुरू ${L.start}s · ${L.dur}s${L.kind !== 'bg' ? ` · x ${st.x.toFixed(2)} y ${st.y.toFixed(2)} आकार ${st.s.toFixed(2)}` : ''}</span>`;
    el.querySelectorAll('[data-f]').forEach(f => f.onchange = () => {
      before(); const k = f.dataset.f;
      if (f.type === 'checkbox') L[k] = (k === 'fadeIn' || k === 'fadeOut') ? (f.checked ? 0.6 : 0) : f.checked; else L[k] = f.value;
      changed();
    });
    el.querySelectorAll('[data-x]').forEach(b => b.onclick = () => propAct(b.dataset.x, L));
  }
  function propAct(x, L) {
    const sc = scene(), i = sc.layers.indexOf(L);
    if (x === 'genbg') return genBg(sc);
    before();
    if (x === 'flip') L.flip = !L.flip;
    if (x === 'up' && i < sc.layers.length - 1) [sc.layers[i], sc.layers[i + 1]] = [sc.layers[i + 1], sc.layers[i]];
    if (x === 'down' && i > 1) [sc.layers[i], sc.layers[i - 1]] = [sc.layers[i - 1], sc.layers[i]];
    if (x === 'key') L.keys = R.setKey(L.keys, R.clamp(t - L.start, 0, L.dur), R.interpKeys(L.keys, t - L.start));
    if (x === 'clearkeys') L.keys = [{ t: 0, ...R.interpKeys(L.keys, t - L.start) }];
    if (x === 'walk') { // walk across the whole clip, facing the direction of travel
      const k = R.interpKeys(L.keys, 0), ltr = k.x <= 0.5;
      L.keys = [{ t: 0, x: ltr ? -0.1 : 1.1, y: k.y, s: k.s }, { t: L.dur, x: ltr ? 1.1 : -0.1, y: k.y, s: k.s }];
      L.action = 'walk'; L.flip = !ltr;
    }
    changed();
  }

  function act(a) {
    const sc = scene(), L = sel && layer(sel);
    switch (a) {
      case 'play': return playing ? stop() : play('scene');
      case 'playall': return playing ? stop() : play('project');
      case 'prev': return goScene(si - 1);
      case 'next': return goScene(si + 1);
      case 'speed': speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; q('[data-a=speed]').textContent = speed + 'x'; if (playing) restartAudio(); return;
      case 'zin': return tl.zoom(1.4);
      case 'zout': return tl.zoom(1 / 1.4);
      case 'reset': return seek(0);
      case 'undo': return undo();
      case 'redo': return redo();
      case 'fs': root.querySelector('.ed').classList.toggle('fs'); document.body.classList.toggle('ed-lock'); return;
      case 'autokey': autoKey = !autoKey; q('[data-a=autokey]').classList.toggle('on', autoKey); return drawProps();
      case 'save': (async () => { await S.saveDoc(pid, doc); await S.snapshot(pid, doc, 'हाथ से सेव'); lastSnap = Date.now(); q('.ed-saved').textContent = '✓ सेव (वर्ज़न बना)'; })(); return;
      case 'addtext': before(); { const T = textLayer('यहाँ लिखें', sc.dur - t); T.start = +t.toFixed(2); sc.layers.push(T); sel = T.id; } return changed();
    }
    if (!L) return alert('पहले कोई चीज़ चुनें (कैनवास या टाइमलाइन पर छूकर)');
    if (a === 'dup' && L.kind === 'bg') return alert('बैकग्राउंड डुप्लिकेट नहीं होता — सीन डुप्लिकेट करें (⚙️ सीन)');
    const parts = a === 'cut' ? TL.splitClip(L, t, S.uid) : null;
    if (a === 'cut' && !parts) return alert('प्लेहेड को क्लिप के बीच में रखें');
    before();
    if (a === 'dup') { const c = JSON.parse(JSON.stringify(L)); c.id = S.uid(); c.keys = (c.keys || []).map(k => ({ ...k, x: k.x + 0.05 })); sc.layers.splice(sc.layers.indexOf(L) + 1, 0, c); sel = c.id; }
    if (a === 'cut') { sc.layers.splice(sc.layers.indexOf(L), 1, ...parts); sel = parts[1].id; }
    if (a === 'smaller' || a === 'bigger') scaleSel(L, a === 'bigger' ? 1.1 : 0.9);
    if (a === 'del') { if (L.kind === 'bg' && sc.layers.filter(l => l.kind === 'bg').length < 2) { L.assetId = null; } else sc.layers.splice(sc.layers.indexOf(L), 1); sel = null; }
    changed();
  }
  function scaleSel(L, f) {
    const lt = R.clamp(t - L.start, 0, L.dur);
    if (autoKey) { const k = R.interpKeys(L.keys, lt); L.keys = R.setKey(L.keys, lt, { ...k, s: R.clamp(k.s * f, 0.01, 3) }); }
    else L.keys = (L.keys || []).map(k => ({ ...k, s: R.clamp(k.s * f, 0.01, 3) }));
  }

  // ---------- canvas touch: drag, pinch, wheel ----------
  function bindCanvas() {
    const pts = new Map(); let drag = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
    cv.onpointerdown = e => {
      if (playing) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, pos(e));
      if (pts.size === 1) {
        const p = pos(e), L = R.hitTest(ctx, scene(), t, p.x, p.y, getImg);
        sel = L ? L.id : null; drawProps(); tl.render(); draw();
        if (L) drag = { L, p0: p, keys0: JSON.parse(JSON.stringify(L.keys)), k0: R.interpKeys(L.keys, t - L.start), started: false };
      } else if (pts.size === 2 && drag) { const [a, b] = [...pts.values()]; drag.d0 = Math.hypot(a.x - b.x, a.y - b.y); drag.s0 = R.interpKeys(drag.L.keys, t - drag.L.start).s; drag.keys0 = JSON.parse(JSON.stringify(drag.L.keys)); }
    };
    cv.onpointermove = e => {
      if (!pts.has(e.pointerId) || !drag) return; pts.set(e.pointerId, pos(e));
      const L = drag.L, lt = R.clamp(t - L.start, 0, L.dur);
      if (!drag.started) { before(); drag.started = true; }
      if (pts.size >= 2 && drag.d0) {
        const [a, b] = [...pts.values()], f = Math.hypot(a.x - b.x, a.y - b.y) / drag.d0;
        if (autoKey) L.keys = R.setKey(drag.keys0, lt, { ...R.interpKeys(drag.keys0, lt), s: R.clamp(drag.s0 * f, 0.01, 3) });
        else L.keys = drag.keys0.map(k => ({ ...k, s: R.clamp(k.s * f, 0.01, 3) }));
      } else {
        const p = pos(e), dx = (p.x - drag.p0.x) / cv.width, dy = (p.y - drag.p0.y) / cv.height;
        if (autoKey) L.keys = R.setKey(drag.keys0, lt, { x: drag.k0.x + dx, y: drag.k0.y + dy, s: drag.k0.s });
        else L.keys = drag.keys0.map(k => ({ ...k, x: k.x + dx, y: k.y + dy }));
      }
      draw();
    };
    const up = e => { pts.delete(e.pointerId); if (!pts.size) { if (drag?.started) changed(); drag = null; } else if (drag) { drag.p0 = [...pts.values()][0]; drag.keys0 = JSON.parse(JSON.stringify(drag.L.keys)); drag.k0 = R.interpKeys(drag.L.keys, t - drag.L.start); drag.d0 = 0; } };
    cv.onpointerup = up; cv.onpointercancel = up;
    cv.onwheel = e => { const L = sel && layer(sel); if (!L || L.kind === 'bg') return; e.preventDefault(); before(); scaleSel(L, e.deltaY < 0 ? 1.06 : 0.94); changed(); };
  }

  // ---------- playback with WebAudio ----------
  function ac() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
  function stopAudio() { sources.forEach(s => { try { s.stop(); } catch (e) {} }); sources = []; }
  async function startSceneAudio(sc, offset, dest, rate = speed, when) {
    const a = ac(), out = [];
    for (const tr of [sc.voice, sc.music]) {
      if (!tr?.assetId) continue;
      const buf = await S.audio(tr.assetId, a); if (!buf) continue;
      const off = offset - (tr.offset || 0); if (off >= buf.duration && !tr.loop) continue;
      const src = a.createBufferSource(), g = a.createGain(); src.buffer = buf; src.loop = !!tr.loop; src.playbackRate.value = rate; g.gain.value = tr.vol ?? 1;
      src.connect(g); g.connect(dest || a.destination);
      const startAt = (when || a.currentTime) + Math.max(0, -off) / rate;
      src.start(startAt, Math.max(0, off) % buf.duration);
      src.stop((when || a.currentTime) + Math.max(0.05, R.sceneLength(sc) - offset) / rate); // never spill into the next scene
      out.push(src);
    }
    return out;
  }
  async function restartAudio() { stopAudio(); playStartWall = performance.now(); playStartT = t; sources = await startSceneAudio(scene(), t); }
  async function play(mode) {
    playMode = mode; playing = true; ac();
    if (t >= R.sceneLength(scene()) - 0.05) t = 0;
    q('[data-a=play]').textContent = '⏸'; q('[data-a=playall]').classList.toggle('on', mode === 'project');
    await restartAudio();
    const loop = () => {
      if (!playing) return;
      t = playStartT + (performance.now() - playStartWall) / 1000 * speed;
      const D = R.sceneLength(scene());
      if (t >= D) {
        if (playMode === 'project' && si < doc.scenes.length - 1) { si++; t = 0; drawTabs(); tl.render(); restartAudio(); }
        else { t = D; draw(); return stop(); }
      }
      draw(); requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  function stop() { playing = false; stopAudio(); if (root) { q('[data-a=play]').textContent = '▶'; q('[data-a=playall]').classList.remove('on'); draw(); drawProps(); } }

  // ---------- AI images ----------
  function stylePrompt(sc) { return IMG.STYLES[sc?.style || doc.styleDefault || 'village'] || IMG.STYLES.village; }
  async function genBg(sc) {
    const sid = sc.id, prompt = `${sc.prompt || sc.location || sc.name}, background scene, wide shot, no text, no people, ${stylePrompt(sc)}`;
    const [w, h] = isV() ? [720, 1280] : [1280, 720];
    try {
      const blob = await cropBottom(await IMG.request({ prompt, width: w, height: h, label: sc.name }));
      const id = await S.addAsset(blob, { name: sc.name + ' बैकग्राउंड', kind: 'image' });
      const s2 = doc.scenes.find(x => x.id === sid); if (!s2) return;
      before(); const bg = s2.layers.find(l => l.kind === 'bg'); if (bg) bg.assetId = id; else s2.layers.unshift({ ...bgLayer('village', s2.dur), assetId: id });
      doc.media.push({ id: S.uid(), assetId: id, kind: 'image', name: s2.name + ' BG' }); changed();
    } catch (e) { alert('❌ ' + e.message); }
  }
  async function cropBottom(blob, f = 0.05) { // free images carry a small logo at the bottom-right
    const bmp = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = bmp.width; c.height = Math.round(bmp.height * (1 - f));
    c.getContext('2d').drawImage(bmp, 0, 0); return new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
  }
  async function cutout(blob, thr = 55) {
    const bmp = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    const x = c.getContext('2d'); x.drawImage(bmp, 0, 0); const im = x.getImageData(0, 0, c.width, c.height);
    const box = R.colorKey(im.data, c.width, c.height, thr, Math.max(6, thr / 6)); x.putImageData(im, 0, 0);
    if (!box) return blob;
    const pad = 4, o = document.createElement('canvas'); o.width = box.w + pad * 2; o.height = box.h + pad * 2;
    o.getContext('2d').drawImage(c, box.x - pad, box.y - pad, o.width, o.height, 0, 0, o.width, o.height);
    return new Promise(r => o.toBlob(r, 'image/png'));
  }
  async function genChar(cid, extra) {
    const c = doc.cast.find(x => x.id === cid); if (!c) return;
    const prompt = `${c.look || c.name}, ${extra || ''} single cartoon character, full body, standing, front view, ${stylePrompt(scene())}, isolated on plain solid bright green background, no shadow, no text, no frame`;
    try {
      const blob = await IMG.request({ prompt, width: 512, height: 768, label: c.name });
      const rawId = await S.addAsset(blob, { name: c.name + ' (मूल)', kind: 'image' });
      const png = await cutout(blob);
      const id = await S.addAsset(png, { name: c.name, kind: 'image' });
      before(); c.assetId = id; c.rawId = rawId; c.versions = [...(c.versions || []), id].slice(-6); changed(); if (!q('.ed-panel').hidden && curPanel === 'cast') panel('cast', true);
    } catch (e) { alert('❌ ' + e.message); }
  }

  // ---------- panels ----------
  let curPanel = null;
  function panel(name, keep) {
    const el = q('.ed-panel');
    if (!keep && curPanel === name && !el.hidden) { el.hidden = true; curPanel = null; return; }
    curPanel = name; el.hidden = false;
    const sc = scene(), close = '<button class="ed-x">✕</button>';
    const P = {
      help: () => `<h4>📘 एडिटर कैसे चलाएँ</h4><ol class="hint">
        <li>स्क्रिप्ट बनने के बाद यहाँ हर सीन अपने-आप बन जाता है (जगह, कैरेक्टर, सबटाइटल)।</li>
        <li>🧑 कैरेक्टर → "AI से बनाएँ" दबाएँ: सफ़ेद बैकग्राउंड पर तस्वीर बनेगी और बैकग्राउंड अपने-आप हटकर कटआउट बनेगा।</li>
        <li>हर सीन में ⚙️ सीन → "AI बैकग्राउंड" या ✨ इमेज AI → "सभी सीन के बैकग्राउंड"।</li>
        <li>कैनवास पर कैरेक्टर को खींचें, दो उँगली से छोटा-बड़ा करें। 🔑 चालू करके अलग-अलग समय पर खींचें तो कीफ़्रेम बनते हैं — कैरेक्टर चलता है।</li>
        <li>"🚶‍♂️ चलकर पार" = एक टैप में कैरेक्टर स्क्रीन के आर-पार चलेगा।</li>
        <li>टाइमलाइन में क्लिप खींचें (कब आए), किनारे खींचें (कितनी देर), 🔒 से ट्रैक लॉक।</li>
        <li>🎵 ऑडियो में smartawaaz.me की MP3 और म्यूज़िक डालें। ▶ सीन, 🎬 पूरा प्रोजेक्ट।</li>
        <li>⬇️ डाउनलोड = WebM वीडियो (720p) फ़ोन में ही बनता है। MP4 सर्वर रेंडर अगले स्टेप में।</li></ol>
        <p class="hint">मुफ़्त इमेज: 45 सेकंड में 1 (Pollinations)। ⚙️ सेटिंग में अपनी Pollinations key डालें तो तेज़।</p>`,
      cast: () => `<h4>🧑 कैरेक्टर लाइब्रेरी</h4><p class="hint">स्क्रिप्ट के कैरेक्टर। AI से बनाएँ या फ़ोन से फ़ोटो डालें (सादे हरे/सफ़ेद बैकग्राउंड वाली)। किनारे कटे-फटे लगें तो "कटाई" स्लाइडर बदलकर फिर काटें।</p>` +
        doc.cast.map(c => `<div class="ed-cast" data-c="${c.id}"><div class="thumb">${c.assetId ? '<img data-asset="' + c.assetId + '">' : '🧍'}</div>
          <div><b>${esc(c.name)}</b><textarea data-look rows="2" placeholder="रूप-रंग (अंग्रेज़ी बेहतर): e.g. old Indian farmer, white dhoti, turban">${esc(c.look)}</textarea>
          <button data-gen>✨ AI से बनाएँ</button><label class="up">📷 फ़ोटो<input type="file" accept="image/*" data-upc hidden></label><button data-add>➕ सीन में डालें</button>${c.rawId ? `<div class="recut">✂️ कटाई <input type="range" min="20" max="130" value="${c.thr || 55}" data-thr> <button data-recut>फिर काटें</button></div>` : ''}
          ${(c.versions || []).length > 1 ? '<div class="vers">' + c.versions.map(v => `<img data-asset="${v}" data-ver="${v}">`).join('') + '</div>' : ''}</div></div>`).join('') +
        `<button data-newc>➕ नया कैरेक्टर</button> <button data-allc>✨ सभी कैरेक्टर AI से (कतार)</button>`,
      media: () => `<h4>🖼️ मीडिया</h4><label class="up big">📤 फ़ोन से इमेज / ऑडियो डालें<input type="file" accept="image/*,audio/*" multiple data-up hidden></label>
        <div class="ed-grid">${doc.media.map(m => `<div class="mi" data-m="${m.id}">${m.kind === 'image' ? `<img data-asset="${m.assetId}">` : '🎵'}<small>${esc(m.name).slice(0, 18)}</small>
          ${m.kind === 'image' ? '<button data-addimg>➕ सीन</button><button data-asbg>🏞️ BG</button><button data-key>✂️ BG हटाएँ</button>' : '<button data-voice>🗣️ आवाज़</button><button data-music>🎶 म्यूज़िक</button>'}</div>`).join('') || '<p class="hint">अभी कुछ नहीं</p>'}</div>`,
      templates: () => `<h4>🧩 टेम्पलेट</h4><p class="hint">तैयार सीन जोड़ें। बैकग्राउंड पहले सादा बनेगा; "AI बैकग्राउंड" दबाने पर असली तस्वीर।</p>` +
        Object.entries(TEMPLATES).map(([k, T]) => `<button class="tpl" data-t="${k}">${T.name}</button>`).join(''),
      imagegen: () => `<h4>✨ इमेज AI (मुफ़्त)</h4><label>प्रॉम्प्ट<textarea data-prompt rows="3">${esc(sc.prompt || '')}</textarea></label>
        <label>स्टाइल<select data-style>${[['village', 'भारतीय कार्टून गाँव'], ['horror', 'डरावना डार्क कार्टून'], ['kids', 'बच्चों की स्टोरीबुक']].map(([k, v]) => `<option value="${k}" ${sc.style === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <button data-g="bg">🏞️ इस सीन का बैकग्राउंड</button><button data-g="prop">🧸 चीज़/प्रॉप (कटआउट)</button><button data-g="all">📚 सभी सीन के बैकग्राउंड (कतार)</button>
        <p class="hint">मुफ़्त सर्वर पर 45 सेकंड में 1 इमेज — कतार अपने-आप चलती है, ऐप खुला रखें।</p>`,
      audio: () => { const tr = (k, lbl) => `<div class="ed-au"><b>${lbl}</b> ${sc[k]?.assetId ? esc(sc[k].name || '') : '<span class="hint">नहीं</span>'}
          <label class="up">📤 MP3 डालें<input type="file" accept="audio/*" data-au="${k}" hidden></label>
          ${sc[k]?.assetId ? `<label>आवाज़ <input type="range" min="0" max="1.5" step="0.05" value="${sc[k].vol ?? 1}" data-vol="${k}"></label>
          <label class="chk"><input type="checkbox" data-loop="${k}" ${sc[k].loop ? 'checked' : ''}> दोहराएँ</label><button data-rm="${k}">✖</button>` : ''}</div>`;
        return `<h4>🎵 ऑडियो — ${esc(sc.name)}</h4>${tr('voice', '🗣️ आवाज़ (smartawaaz.me)')}${tr('music', '🎶 बैकग्राउंड म्यूज़िक')}
          <button data-fit>⏱️ सीन की लंबाई = आवाज़ की लंबाई</button> <button data-musicall>🎶 यही म्यूज़िक सभी सीन में</button>
          <p class="hint">आवाज़ smartawaaz.me पर सीन का टेक्स्ट डालकर MP3 बनाएँ, फिर यहाँ डालें।</p><details><summary>इस सीन का टेक्स्ट</summary><p class="hint" style="white-space:pre-wrap">${esc(sc.text)}</p></details>`; },
      fx: () => `<h4>👻 इफ़ेक्ट (हॉरर मोड) — ${esc(sc.name)}</h4>` + [['dark', '🌑 अँधेरा'], ['vignette', '⚫ विनेट (किनारे काले)'], ['flicker', '💡 टिमटिमाती रोशनी'], ['fog', '🌫️ कोहरा']]
        .map(([k, v]) => `<label class="chk"><input type="checkbox" data-fx="${k}" ${sc.fx?.[k] ? 'checked' : ''}> ${v}</label>`).join('<br>') +
        `<br><button data-horror>👻 पूरा हॉरर मोड</button> <button data-fxall>सभी सीन में लगाएँ</button>`,
      videogen: () => `<h4>🎥 वीडियो AI</h4><p class="hint">AI से असली वीडियो क्लिप बनाना अगले स्टेप में आएगा (मुफ़्त सर्वर ढूँढ़ रहे हैं)। अभी के लिए: बैकग्राउंड पर "धीमा ज़ूम", कैरेक्टर के एक्शन (चलना, बोलना, कूदना) और कीफ़्रेम से हलचल बनाएँ।</p>`,
      scene: () => `<h4>⚙️ सीन सेटिंग</h4><label>नाम<input data-s="name" value="${esc(sc.name)}"></label>
        <label>लंबाई (सेकंड)<input type="number" min="1" max="600" step="0.5" data-s="dur" value="${sc.dur}"></label>
        <label>जगह<input data-s="location" value="${esc(sc.location)}"></label><label>बैकग्राउंड प्रॉम्प्ट (AI)<textarea data-s="prompt" rows="2">${esc(sc.prompt)}</textarea></label>
        <label>सीन का टेक्स्ट / डायलॉग<textarea data-s="text" rows="4">${esc(sc.text)}</textarea></label>
        <button data-g="bg">✨ AI बैकग्राउंड</button> <button data-sdup>⧉ सीन डुप्लिकेट</button> <button data-sl>◀ खिसकाएँ</button> <button data-sr>खिसकाएँ ▶</button> <button data-sdel>🗑️ सीन हटाएँ</button>
        <button data-rebuild>♻️ स्क्रिप्ट से सारे सीन फिर बनाएँ</button>`,
      frames: () => `<h4>🎞️ सीन सूची (${doc.scenes.length})</h4><div class="ed-grid">` + doc.scenes.map((s, i) => `<div class="mi fr" data-i="${i}"><canvas width="160" height="${isV() ? 284 : 90}"></canvas><small>${i + 1}. ${esc(s.name)} · ${s.dur}s</small></div>`).join('') + '</div>',
      history: () => `<h4>🕘 हिस्ट्री</h4><button data-a2="undo">↶ अनडू</button> <button data-a2="redo">↷ रीडू</button><p class="hint">सेव किए वर्ज़न (हर 2 मिनट ऑटो + 💾 दबाने पर):</p><div data-vers>लोड…</div>`,
      download: () => `<h4>⬇️ डाउनलोड</h4><p><b>WebM वीडियो, 720p</b> — फ़ोन/ब्राउज़र में ही बनता है, असली समय जितना लगता है (${Math.round(R.projectLength(doc))} सेकंड)। स्क्रीन चालू रखें, ऐप बंद न करें।</p>
        <label>कौन से सीन<select data-range><option value="all">सभी सीन</option><option value="one">सिर्फ़ यह सीन</option></select></label>
        <button class="primary" data-export>🎬 WebM बनाएँ (720p)</button><div class="hint" data-prog></div>
        <p class="hint">MP4 (YouTube के लिए सबसे सही) सर्वर रेंडर अगले स्टेप में आएगा। WebM भी YouTube पर अपलोड हो जाता है।</p>
        <button data-json>⬇️ एडिटर प्रोजेक्ट (.json)</button>`,
    };
    el.innerHTML = close + P[name]();
    el.querySelector('.ed-x').onclick = () => { el.hidden = true; curPanel = null; };
    el.querySelectorAll('img[data-asset]').forEach(async im => { const a = await S.getAsset(im.dataset.asset); if (a) im.src = URL.createObjectURL(a.blob); });
    bindPanel(name, el, sc);
  }

  function bindPanel(name, el, sc) {
    const on = (sel, ev, f) => el.querySelectorAll(sel).forEach(n => n[ev] = e => f(n, e));
    const addMedia = async (file) => { const kind = file.type.startsWith('audio') ? 'audio' : 'image'; const id = await S.addAsset(file, { name: file.name, kind }); doc.media.push({ id: S.uid(), assetId: id, kind, name: file.name }); return id; };
    const addImgLayer = (assetId, name) => { before(); const L = charLayer(null, name || 'इमेज', 0.5); L.kind = 'img'; L.castId = null; L.assetId = assetId; L.action = 'none'; L.start = +t.toFixed(2); L.dur = sc.dur - L.start; sc.layers.push(L); sel = L.id; changed(); };
    // cast
    on('[data-look]', 'onchange', (n) => { before(); doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c).look = n.value; scheduleSave(); });
    on('[data-gen]', 'onclick', (n) => { genChar(n.closest('[data-c]').dataset.c); n.textContent = '⏳ कतार में…'; });
    on('[data-upc]', 'onchange', async (n) => { const f = n.files[0]; if (!f) return; const rawId = await S.addAsset(f, { name: f.name }); const png = await cutout(f); const id = await S.addAsset(png, { name: f.name }); before(); const c = doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c); c.assetId = id; c.rawId = rawId; c.versions = [...(c.versions || []), id]; changed(); panel('cast', true); });
    on('[data-add]', 'onclick', (n) => { const c = doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c); before(); const L = charLayer(c.id, c.name, 0.5); L.start = +t.toFixed(2); L.dur = sc.dur - L.start; sc.layers.push(L); sel = L.id; changed(); });
    on('[data-recut]', 'onclick', async (n) => { const box = n.closest('[data-c]'), c = doc.cast.find(c => c.id === box.dataset.c), thr = +box.querySelector('[data-thr]').value;
      const a = await S.getAsset(c.rawId); if (!a) return; const png = await cutout(a.blob, thr), id = await S.addAsset(png, { name: c.name });
      before(); c.thr = thr; c.assetId = id; c.versions = [...(c.versions || []), id].slice(-6); changed(); panel('cast', true); });
    on('[data-ver]', 'onclick', (n) => { before(); doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c).assetId = n.dataset.ver; changed(); panel('cast', true); });
    on('[data-newc]', 'onclick', () => { const nm = prompt('कैरेक्टर का नाम'); if (!nm) return; before(); doc.cast.push({ id: S.uid(), name: nm, look: '', assetId: null }); changed(); panel('cast', true); });
    on('[data-allc]', 'onclick', (n) => { doc.cast.filter(c => !c.assetId).forEach(c => genChar(c.id)); n.textContent = '⏳ कतार में ' + IMG.pending; });
    // media
    on('[data-up]', 'onchange', async (n) => { for (const f of n.files) await addMedia(f); changed(); panel('media', true); });
    const mOf = n => doc.media.find(m => m.id === n.closest('[data-m]').dataset.m);
    on('[data-addimg]', 'onclick', n => { const m = mOf(n); addImgLayer(m.assetId, m.name); });
    on('[data-asbg]', 'onclick', n => { before(); const bg = sc.layers.find(l => l.kind === 'bg'); bg.assetId = mOf(n).assetId; changed(); });
    on('[data-key]', 'onclick', async n => { const m = mOf(n), a = await S.getAsset(m.assetId); const png = await cutout(a.blob); const id = await S.addAsset(png, { name: m.name + ' कटआउट' }); doc.media.push({ id: S.uid(), assetId: id, kind: 'image', name: m.name + ' ✂️' }); changed(); panel('media', true); });
    on('[data-voice]', 'onclick', n => { before(); const m = mOf(n); sc.voice = { assetId: m.assetId, name: m.name, vol: 1 }; changed(); alert('✓ इस सीन की आवाज़ लगा दी'); });
    on('[data-music]', 'onclick', n => { before(); const m = mOf(n); sc.music = { assetId: m.assetId, name: m.name, vol: 0.3, loop: true }; changed(); alert('✓ म्यूज़िक लगा दिया'); });
    // templates
    on('[data-t]', 'onclick', n => { before(); doc.scenes.splice(si + 1, 0, template(n.dataset.t)); goScene(si + 1); changed(); });
    // image gen
    on('[data-style]', 'onchange', n => { before(); sc.style = n.value; scheduleSave(); });
    on('[data-prompt]', 'onchange', n => { before(); sc.prompt = n.value; scheduleSave(); });
    on('[data-g]', 'onclick', async n => {
      const g = n.dataset.g; n.textContent = '⏳ कतार में…';
      if (g === 'bg') genBg(sc);
      if (g === 'all') doc.scenes.filter(s => !s.layers.find(l => l.kind === 'bg')?.assetId).forEach(s => genBg(s));
      if (g === 'prop') {
        const p = el.querySelector('[data-prompt]')?.value || ''; if (!p) return alert('प्रॉम्प्ट लिखें');
        try { const blob = await IMG.request({ prompt: `${p}, single object, ${stylePrompt(sc)}, isolated on plain solid bright green background, no shadow, no text`, width: 512, height: 512, label: 'प्रॉप' });
          const png = await cutout(blob), id = await S.addAsset(png, { name: p.slice(0, 30) }); doc.media.push({ id: S.uid(), assetId: id, kind: 'image', name: p.slice(0, 30) }); addImgLayer(id, p.slice(0, 20));
        } catch (e) { alert('❌ ' + e.message); }
      }
    });
    // audio
    on('[data-au]', 'onchange', async n => { const f = n.files[0]; if (!f) return; const id = await addMedia(f); before(); const k = n.dataset.au; sc[k] = { assetId: id, name: f.name, vol: k === 'music' ? 0.3 : 1, loop: k === 'music' }; changed(); panel('audio', true); });
    on('[data-vol]', 'onchange', n => { before(); sc[n.dataset.vol].vol = +n.value; scheduleSave(); });
    on('[data-loop]', 'onchange', n => { before(); sc[n.dataset.loop].loop = n.checked; scheduleSave(); });
    on('[data-rm]', 'onclick', n => { before(); sc[n.dataset.rm] = null; changed(); panel('audio', true); });
    on('[data-fit]', 'onclick', async () => { if (!sc.voice) return alert('पहले आवाज़ डालें'); const b = await S.audio(sc.voice.assetId, ac()); before(); const old = sc.dur; sc.dur = +(b.duration + 0.5).toFixed(1); sc.layers.forEach(L => { if (L.start + L.dur >= old - 0.05) L.dur = sc.dur - L.start; }); fitLayers(sc); changed(); panel('audio', true); });
    on('[data-musicall]', 'onclick', () => { if (!sc.music) return alert('पहले म्यूज़िक डालें'); before(); doc.scenes.forEach(s => s.music = { ...sc.music }); changed(); alert('✓ सभी सीन में म्यूज़िक'); });
    // fx
    on('[data-fx]', 'onchange', n => { before(); sc.fx = { ...(sc.fx || {}), [n.dataset.fx]: n.checked }; changed(); });
    on('[data-horror]', 'onclick', () => { before(); sc.fx = { dark: true, vignette: true, flicker: true, fog: true }; sc.style = 'horror'; changed(); panel('fx', true); });
    on('[data-fxall]', 'onclick', () => { before(); doc.scenes.forEach(s => s.fx = { ...sc.fx }); changed(); });
    // scene settings
    on('[data-s]', 'onchange', n => { before(); const k = n.dataset.s; if (k === 'dur') { const old = sc.dur; sc.dur = Math.max(1, +n.value || 1); sc.layers.forEach(L => { if (L.start + L.dur >= old - 0.05) L.dur = sc.dur - L.start; }); fitLayers(sc); } else sc[k] = n.value; changed(); });
    on('[data-sdup]', 'onclick', () => { before(); const c = JSON.parse(JSON.stringify(sc)); c.id = S.uid(); c.name += ' (कॉपी)'; c.layers.forEach(l => l.id = S.uid()); doc.scenes.splice(si + 1, 0, c); goScene(si + 1); changed(); });
    on('[data-sl]', 'onclick', () => { if (si < 1) return; before(); [doc.scenes[si - 1], doc.scenes[si]] = [doc.scenes[si], doc.scenes[si - 1]]; si--; changed(); });
    on('[data-sr]', 'onclick', () => { if (si >= doc.scenes.length - 1) return; before(); [doc.scenes[si + 1], doc.scenes[si]] = [doc.scenes[si], doc.scenes[si + 1]]; si++; changed(); });
    on('[data-sdel]', 'onclick', () => { if (doc.scenes.length < 2) return alert('कम से कम एक सीन चाहिए'); if (!confirm('यह सीन हटाएँ?')) return; before(); doc.scenes.splice(si, 1); goScene(si - 1 < 0 ? 0 : si - 1); changed(); el.hidden = true; });
    on('[data-rebuild]', 'onclick', async () => { if (!confirm('एडिटर के सारे बदलाव हटकर स्क्रिप्ट से नए सीन बनेंगे (कैरेक्टर की तस्वीरें रहेंगी)। आगे बढ़ें?')) return; before(); const old = doc.cast; buildFromScript(getP(pid)); doc.cast.forEach(c => { const o = old.find(x => x.name === c.name); if (o) { c.id = o.id; c.assetId = o.assetId; c.versions = o.versions; } }); relinkCast(old); si = 0; changed(); el.hidden = true; });
    // frames
    if (name === 'frames') el.querySelectorAll('.fr').forEach(fr => { const i = +fr.dataset.i, c = fr.querySelector('canvas'); R.drawScene(c.getContext('2d'), doc.scenes[i], Math.min(1, doc.scenes[i].dur / 2), { getImg, getName }); fr.onclick = () => { goScene(i); el.hidden = true; }; });
    // history
    on('[data-a2]', 'onclick', n => act(n.dataset.a2));
    if (name === 'history') S.versions(pid).then(vs => { const box = el.querySelector('[data-vers]'); box.innerHTML = vs.map((v, i) => `<div class="ver"><span>${new Date(v.at).toLocaleString('hi-IN')} · ${esc(v.label)} · ${v.doc.scenes.length} सीन</span> <button data-vi="${i}">वापस लाएँ</button></div>`).join('') || 'अभी कोई वर्ज़न नहीं';
      box.querySelectorAll('[data-vi]').forEach(b => b.onclick = () => { if (!confirm('यह वर्ज़न वापस लाएँ? (अनडू से लौट सकते हैं)')) return; before(); doc = JSON.parse(JSON.stringify(vs[+b.dataset.vi].doc)); si = 0; changed(); }); });
    // download
    on('[data-export]', 'onclick', n => exportWebM(el.querySelector('[data-range]').value, el.querySelector('[data-prog]'), n));
    on('[data-json]', 'onclick', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(doc)], { type: 'application/json' })); a.download = (getP(pid)?.title || 'project') + '-editor.json'; a.click(); });
  }
  function relinkCast(old) { // keep char layers pointing to existing cast ids by name
    doc.scenes.forEach(s => s.layers.forEach(L => { if (L.kind === 'char') { const c = doc.cast.find(c => c.name === L.name); if (c) L.castId = c.id; } }));
  }

  // ---------- export WebM (canvas.captureStream + MediaRecorder + WebAudio mix) ----------
  async function exportWebM(range, prog, btn) {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return alert('इस ब्राउज़र में वीडियो रिकॉर्डिंग नहीं है। Android पर Chrome इस्तेमाल करें।');
    stop();
    const scenes = range === 'one' ? [scene()] : doc.scenes;
    const W = isV() ? 720 : 1280, H = isV() ? 1280 : 720;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    btn.disabled = true; prog.textContent = '⏳ तस्वीरें व आवाज़ तैयार हो रही है…';
    const a = ac();
    // preload everything
    const ids = new Set(); doc.cast.forEach(cc => cc.assetId && ids.add(cc.assetId));
    scenes.forEach(s => s.layers.forEach(L => L.assetId && ids.add(L.assetId)));
    await Promise.all([...ids].map(id => S.imgAsync(id)));
    for (const s of scenes) for (const tr of [s.voice, s.music]) if (tr?.assetId) await S.audio(tr.assetId, a);
    const dest = a.createMediaStreamDestination();
    const stream = new MediaStream([...c.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    const mime = types.find(tp => MediaRecorder.isTypeSupported(tp)) || '';
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 }), chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const total = scenes.reduce((s, sc) => s + R.sceneLength(sc), 0);
    const starts = []; let acc = 0; scenes.forEach(sc => { starts.push(acc); acc += R.sceneLength(sc); });
    const t0 = a.currentTime + 0.3; let srcs = [];
    for (let i = 0; i < scenes.length; i++) srcs.push(...await startSceneAudio(scenes[i], 0, dest, 1, t0 + starts[i]));
    // also monitor on speakers quietly? keep silent to avoid echo; audio goes only to the file
    rec.start(1000);
    await new Promise(res => {
      const tick = () => {
        const T = a.currentTime - t0;
        if (T >= total) return res();
        let i = 0; while (i < scenes.length - 1 && T >= starts[i + 1]) i++;
        R.drawScene(x, scenes[i], Math.max(0, T - starts[i]), { getImg, getName });
        prog.textContent = `🎬 रिकॉर्डिंग ${Math.floor(Math.max(0, T))}/${Math.ceil(total)} सेकंड (सीन ${i + 1}/${scenes.length}) — स्क्रीन चालू रखें`;
        setTimeout(tick, 1000 / 30);
      };
      tick();
    });
    await new Promise(r => { rec.onstop = r; rec.stop(); });
    srcs.forEach(s => { try { s.stop(); } catch (e) {} });
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: mime || 'video/webm' }), u = URL.createObjectURL(blob), l = document.createElement('a');
    l.href = u; l.download = `${getP(pid)?.title || 'video'}-720p.${ext}`; l.click();
    prog.innerHTML = `✅ बन गया: ${(blob.size / 1048576).toFixed(1)} MB ${ext.toUpperCase()} (720p)। डाउनलोड न हुआ हो तो <a href="${u}" download="video-720p.${ext}">यहाँ दबाएँ</a>`;
    btn.disabled = false;
  }

  return { open, stop, buildFromScript: p => buildFromScript(p), get doc() { return doc; } };
})();
