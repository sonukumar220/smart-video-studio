// Smart Video Studio – ⚡ क्विक पपेट स्टूडियो: एक लाइन आइडिया → Gemini स्क्रिप्ट → अपने-आप कास्ट → सीन/कैमरा/भाव → प्रीव्यू, WebM, MP4 रेंडर फ़ाइल।
// Pure parts (prompts, script→doc, render job) live in core.js and are node-tested.
const Quick = (() => {
  const C = SVSCore, R = SVSRender, PU = SVSPuppet, S = SVSStore, TT = SVSTTS, LS = SVSLip, REPO = 'sonukumar220/smart-video-studio';
  const $id = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = () => STORE;
  const OK = 'svs_quick_opts_v1';
  let opts = { style: 'volume', seconds: 15, ratio: '9:16', quality: '720', model: 'gemini' };
  try { Object.assign(opts, JSON.parse(localStorage.getItem(OK) || '{}')); } catch (e) {}
  let busy = false, cur = null, curDoc = null, play = null;

  function build() {
    const el = $id('page-quick'); if (el.dataset.done) return; el.dataset.done = 1;
    const rd = AI.ready();
    const models = [['gemini', '✨ Gemini', 'मुफ़्त फ़्री टियर (सुझाया)', rd.gemini]].concat(rd.groq ? [['groq', '⚡ Groq', 'मुफ़्त बैकअप (आपकी key)', true]] : []);
    const pills = (name, list, val) => list.map(([v, l]) => `<label class="pill"><input type="radio" name="${name}" value="${v}" ${String(v) === String(val) ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('');
    el.innerHTML = `<div class="q-head"><a href="#home" class="back2">← डैशबोर्ड</a><h2>⚡ क्विक पपेट स्टूडियो</h2><a href="#f/quick" class="more">कैसे चलाएँ?</a></div>
    <div class="q-grid">
      <form id="q-form" class="q-left" novalidate>
        <h3><label for="q-idea">✍️ अपने वीडियो का आइडिया लिखें</label></h3>
        <textarea id="q-idea" rows="4" maxlength="2000" placeholder="जैसे: छोटू की गाय खेत में भाग गई और दादा जी के साथ उसे ढूँढने की मज़ेदार कहानी — बच्चों के लिए सीख के साथ"></textarea>
        <button type="button" id="q-left-local">लिखे संवाद से सीन बनाएँ · बिना AI →</button>
        <div class="q-count"><span id="q-n">0</span>/2000 · हिंदी या English, दोनों चलेगा</div>
        <fieldset><legend>🤖 AI मॉडल (स्क्रिप्ट कौन लिखेगा)</legend><div class="pills">${models.map(([v, l, d]) => `<label class="pill"><input type="radio" name="q-model" value="${v}" ${opts.model === v ? 'checked' : ''}><span>${l}<small>${d}</small></span></label>`).join('')}</div>
          ${rd.gemini ? '' : '<p class="warnline">⚠️ पहले <a href="#settings">⚙️ सेटिंग</a> में मुफ़्त Gemini key डालें — 2 मिनट का काम।</p>'}</fieldset>
        <fieldset><legend>🎨 स्टाइल</legend><div class="q-styles">${Object.entries(C.QSTYLES).map(([k, s]) => `<label class="sty"><input type="radio" name="q-style" value="${k}" ${opts.style === k ? 'checked' : ''}><img src="${k==='volume'?'':'assets/prev/'}${k}.jpg" alt="" width="160" height="90" loading="lazy"><span>${s.icon} ${esc(s.label)}</span></label>`).join('')}</div></fieldset>
        <fieldset><legend>⏱️ लंबाई</legend><div class="pills">${pills('q-sec', C.DURATIONS, opts.seconds)}</div></fieldset>
        <fieldset><legend>📐 आकार</legend><div class="pills">${pills('q-ratio', C.RATIOS, opts.ratio)}</div></fieldset>
        <fieldset><legend>🎞️ क्वालिटी</legend><div class="pills">${pills('q-q', [['480', '480p'], ['720', '720p'], ['1080', '1080p'], ['4k', '4K']], opts.quality)}</div>
          <p class="hint" id="q-qhint"></p></fieldset>
        <div class="q-go"><button id="q-gen" class="primary" type="submit" disabled>🎬 वीडियो बनाएँ</button><p id="q-status" class="hint" role="status" aria-live="polite"></p></div>
      </form>
      <section class="q-right" aria-label="आपके वीडियो">
        <div id="q-brief"><b>फ़्रेम का नमूना</b><canvas aria-label="पात्र और वीडियो अनुपात का नमूना"></canvas><output></output></div>
        <div id="q-player" class="q-player" hidden></div>
        <h3>🎞️ आपके वीडियो</h3><div id="q-list"></div>
      </section>
    </div>`;
    const f = $id('q-form');
    const sync = () => { const v = $id('q-idea').value.trim(); $id('q-n').textContent = $id('q-idea').value.length; $id('q-gen').disabled = busy || v.length < 4; };
    $id('q-left-local').onclick=()=>{
      readOpts();const text=$id('q-idea').value.trim();
      if(text&&$id('work-text').value&&$id('work-text').value!==text&&!confirm('संवाद बॉक्स में यह कहानी डालें?'))return;
      if(text)$id('work-text').value=text;
      $id('work-size').value=opts.ratio;location.hash='workbench/story';
    };
    $id('q-idea').oninput = sync;
    f.addEventListener('change', () => { readOpts(); hintQ(); });
    f.onsubmit = e => { e.preventDefault(); generate(); };
    hintQ(); sync();
  }
  function readOpts() {
    const v = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
    opts = { style: v('q-style') || 'volume', seconds: +(v('q-sec') || 30), ratio: v('q-ratio') || '9:16', quality: v('q-q') || '720', model: v('q-model') || 'gemini' };
    localStorage.setItem(OK, JSON.stringify(opts));
  }
  function hintQ() {
    const [w, h] = C.dims(opts.quality, opts.ratio), p = C.plan(opts.seconds);
    const card=$id('q-brief'),screen=card.querySelector('canvas');
    screen.width=opts.ratio==='9:16'?225:opts.ratio==='1:1'?380:576;
    screen.height=opts.ratio==='9:16'?400:opts.ratio==='1:1'?380:324;
    const ctx=screen.getContext('2d'),W=screen.width,H=screen.height;
    const [place,index]=({horror:['ruins',85],bhakti:['sunGate',76],kids:['forest',2],volume:['audience',83],illus:['peaks',92]})[opts.style]||['village',5];
    SVSBg.draw(ctx,place,W,H,.65);
    PU.draw(ctx,SVSCollection.human(index*40+2).rig,{x:W/2,y:H*.93,h:H*.7,lt:.4,action:'idle',style:opts.style==='volume'?'volume':opts.style==='25d'?'25d':'desi2d'});
    card.querySelector('output').value=opts.ratio+' · '+w+' × '+h+' · '+opts.seconds+' सेकंड';
    $id('q-qhint').textContent = `फ़ोन में WebM: ${w}×${h}${opts.quality === '4k' ? ' (भारी — पुराने फ़ोन पर 1080p चुनें)' : ''} · सर्वर MP4: ${opts.quality === '4k' ? '4K' : '1080p'} · लगभग ${p.scenes} सीन${p.parts > 1 ? `, ${p.parts} हिस्सों में लिखा जाएगा` : ''}`;
  }
  function setStatus(t) { const s = $id('q-status'); if (s) s.innerHTML = t; }

  // ---------- generate: script → project → doc ----------
  async function generate() {
    if (busy) return; readOpts();
    const idea = $id('q-idea').value.trim(); if (idea.length < 4) return;
    if (!AI.ready().gemini && !AI.ready().groq) { setStatus('⚠️ पहले <a href="#settings">⚙️ सेटिंग</a> में मुफ़्त Gemini key डालें।'); return; }
    busy = true; $id('q-gen').disabled = true; $id('q-gen').textContent = '⏳ बन रहा है…';
    const o = { ...opts, idea }, onWait = (s, e) => setStatus(`⏳ मुफ़्त सीमा/त्रुटि (${esc(e?.message || '')}) — ${s} सेकंड बाद फिर कोशिश…`), pref = { prefer: o.model };
    try {
      const p = C.plan(o.seconds); let raw;
      if (p.parts === 1) { setStatus('✍️ 1/3 स्क्रिप्ट लिखी जा रही है…'); raw = await AI.json(C.quickPrompt(o), onWait, pref); }
      else {
        setStatus('📋 कहानी का ढाँचा बन रहा है…');
        const out = await AI.json(C.outlinePrompt(o), onWait, pref); if (!out.parts?.length) throw new Error('ढाँचा नहीं बना');
        out.parts = out.parts.slice(0, p.parts); raw = { title: out.title, characters: out.characters, parts: [] }; let last = '';
        for (let i = 0; i < out.parts.length; i++) {
          setStatus(`✍️ हिस्सा ${i + 1}/${out.parts.length} लिखा जा रहा है…`);
          const r = await AI.json(C.partPrompt(o, out, i, last), onWait, pref);
          raw.parts.push({ title: out.parts[i].title, summary: out.parts[i].summary, scenes: r.scenes || [] });
          const ls = (r.scenes || []).slice(-1)[0]; last = ls ? (ls.narration || '') + ' ' + (ls.dialogues || []).map(d => d.text).join(' ') : '';
        }
      }
      setStatus('🎭 2/3 कास्ट और सीन सज रहे हैं…');
      const script = C.normalizeScript(raw, o), proj = C.scriptToProject(script, o, Date.now());
      proj.title = '⚡ ' + proj.title; putP(proj);
      const doc = C.buildDoc(script, o, { PU, R, uid: S.uid, AUTO: window.SVSAuto || null });
      await S.saveDoc(proj.id, doc); await S.snapshot(proj.id, doc, 'क्विक स्टूडियो');
      const v = store().add({ title: script.title, style: o.style, seconds: Math.round(C.docLength(doc)), ratio: o.ratio, quality: o.quality, projectId: proj.id, idea, scenes: doc.scenes.length });
      setStatus(`✅ 3/3 तैयार: ${doc.scenes.length} सीन, ~${Math.round(C.docLength(doc))} सेकंड। ▶ प्रीव्यू देखें।`);
      drawList(); await open(v.id, true);
      if ((C.QSTYLES[o.style] || {}).illus) illustrate(v, doc);
    } catch (e) { setStatus('❌ ' + esc(e.message || e) + ' — फिर "वीडियो बनाएँ" दबाएँ। key/सीमा की दिक़्क़त हो तो <a href="#settings">⚙️ सेटिंग</a> देखें।'); }
    finally { busy = false; const b = $id('q-gen'); if (b) { b.textContent = '🎬 वीडियो बनाएँ'; b.disabled = $id('q-idea').value.trim().length < 4; } }
  }
  // 🖼️ AI इलस्ट्रेशन: free Pollinations picture behind each scene (slow: ~45 s each without key), up to 12 scenes
  async function illustrate(v, doc) {
    const [w, h] = v.ratio === '9:16' ? [720, 1280] : v.ratio === '1:1' ? [1024, 1024] : [1280, 720];
    const list = doc.scenes.slice(0, 12);
    for (let i = 0; i < list.length; i++) {
      const sc = list[i], L = sc.layers.find(l => l.kind === 'bg'); if (!L || L.assetId) continue;
      try {
        setStatus(`🖼️ AI चित्र ${i + 1}/${list.length} बन रहा है (मुफ़्त, धीमा — पेज खुला रखें)…`);
        const blob = await IMG.request({ prompt: (sc.prompt || sc.location) + ', ' + IMG.STYLES.desi2d + ', no text, no people', width: w, height: h, label: sc.name });
        const id = await S.addAsset(await crop(blob), { name: 'AI चित्र: ' + sc.name, kind: 'image' });
        const d2 = await S.loadDoc(v.projectId) || doc, L2 = d2.scenes.find(s => s.id === sc.id)?.layers.find(l => l.kind === 'bg');
        if (L2) { L2.assetId = id; L2.kenburns = true; L2.illus = true; await S.saveDoc(v.projectId, d2); if (cur === v.id) curDoc = d2; }
      } catch (e) { setStatus('⚠️ चित्र नहीं बना (' + esc(e.message) + ') — बाकी सीन पेंटेड बैकग्राउंड से चलेंगे।'); return; }
    }
    setStatus('✅ AI चित्र लग गए।');
  }
  async function crop(blob) { // free images can carry a small mark at the bottom — trim 5%
    try { const bm = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = bm.width; c.height = Math.round(bm.height * 0.95); c.getContext('2d').drawImage(bm, 0, 0);
      return await new Promise(r => c.toBlob(b => r(b || blob), 'image/jpeg', 0.92)); } catch (e) { return blob; }
  }

  // ---------- history list ----------
  function drawList() {
    const l = store().videos(), el = $id('q-list'); if (!el) return;
    el.innerHTML = l.length ? l.map(v => `<div class="q-item ${cur === v.id ? 'on' : ''}"><img src="${v.style==='volume'?'':'assets/prev/'}${C.QSTYLES[v.style] ? v.style : 'desi2d'}.jpg" alt="" width="96" height="54" loading="lazy">
      <div><b>${esc(v.title)}</b><small>${esc((C.QSTYLES[v.style] || {}).label || '')} · ~${v.seconds} सेकंड · ${esc(v.ratio)} · ${new Date(v.created).toLocaleDateString('hi-IN')}</small>
      <div class="row"><button data-qa="play" data-id="${v.id}" aria-label="${esc(v.title)} चलाएँ">▶</button><button data-qa="dl" data-id="${v.id}" aria-label="डाउनलोड">⬇️</button><a href="#p/${esc(v.projectId)}/editor" aria-label="एडिटर में खोलें">✏️</a><button data-qa="del" data-id="${v.id}" aria-label="ट्रैश में भेजें">🗑️</button></div></div></div>`).join('')
      : '<p class="hint">अभी कोई वीडियो नहीं। बाईं ओर आइडिया लिखकर "वीडियो बनाएँ" दबाएँ — वीडियो इसी फ़ोन में सेव रहेंगे।</p>';
    el.querySelectorAll('[data-qa]').forEach(b => b.onclick = async () => {
      const id = b.dataset.id;
      if (b.dataset.qa === 'play') { await open(id, true); }
      if (b.dataset.qa === 'dl') { await open(id, false); const x = $id('q-player').querySelector('[data-x=webm]'); x && x.focus(); $id('q-player').scrollIntoView({ block: 'start' }); }
      if (b.dataset.qa === 'del' && confirm('यह वीडियो ट्रैश में भेजें? (प्रोजेक्ट 📁 में बना रहेगा)')) { if (cur === id) closePlayer(); store().trashVideo(id); drawList(); }
    });
  }

  // ---------- player ----------
  function closePlayer() { stopPlay(); cur = null; curDoc = null; const p = $id('q-player'); if (p) { p.hidden = true; p.innerHTML = ''; } }
  async function open(id, autoplay) {
    const v = store().get(id); if (!v) return;
    stopPlay(); cur = id;
    curDoc = await S.loadDoc(v.projectId);
    const el = $id('q-player'); el.hidden = false;
    if (!curDoc) { el.innerHTML = `<p class="hint">इस वीडियो का डेटा इस ब्राउज़र में नहीं मिला (शायद ब्राउज़र डेटा मिटा)।</p>`; return; }
    const [pw, ph] = v.ratio === '9:16' ? [360, 640] : v.ratio === '1:1' ? [540, 540] : [640, 360];
    const voiced = curDoc.scenes.some(s => (s.lines || []).some(l => l.audioId));
    el.innerHTML = `<div class="q-ph"><b>${esc(v.title)}</b><button class="icon" data-x="close" aria-label="प्लेयर बंद करें">✕</button></div>
      <div class="q-stage r${v.ratio.replace(':', '')}"><canvas width="${pw}" height="${ph}" aria-label="वीडियो प्रीव्यू"></canvas></div>
      <div class="q-ctl"><button data-x="play" class="primary-s" aria-label="चलाएँ/रोकें">▶</button><input type="range" data-x="seek" min="0" max="${C.docLength(curDoc).toFixed(1)}" step="0.1" value="0" aria-label="समय"><span data-x="time">0 / ${Math.round(C.docLength(curDoc))}s</span></div>
      <div class="q-acts">
        <label class="chk"><input type="checkbox" data-x="voice" ${voiced ? 'checked' : ''}> 🎙️ हिंदी आवाज़ ${voiced ? '(बनी हुई ✓)' : '(बनाकर जोड़ें, धीमा)'}</label>
        <button data-x="webm">⬇️ WebM (${esc(v.quality === '4k' ? '4K' : v.quality + 'p')})</button>
        <button data-x="job">☁️ MP4 रेंडर फ़ाइल</button>
        <a class="btn-ghost sm" href="#p/${esc(v.projectId)}/editor">✏️ एडिटर में खोलें</a>
      </div><div data-x="out" class="hint" role="status" aria-live="polite"></div>`;
    const cv = el.querySelector('canvas'), x = cv.getContext('2d'), q = k => el.querySelector(`[data-x=${k}]`);
    const starts = []; let acc = 0; curDoc.scenes.forEach(s => { starts.push(acc); acc += R.sceneLength(s); });
    const total = acc, opt = drawOpt(curDoc);
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    let T = 0;
    const paint = () => { R.drawFrame(x, curDoc.scenes, starts, Math.min(T, total - 0.001), opt, mk); q('seek').value = T.toFixed(1); q('time').textContent = `${Math.floor(T)} / ${Math.round(total)}s`; };
    play = { on: false, raf: 0, srcs: [], actx: null,
      start: async () => { if (T >= total - 0.05) T = 0; play.on = true; q('play').textContent = '⏸'; play.srcs = await startAudio(curDoc, starts, T); const t0 = performance.now() / 1000 - T;
        const tick = () => { if (!play.on) return; T = performance.now() / 1000 - t0; if (T >= total) { T = total; paint(); return play.stop(); } paint(); play.raf = requestAnimationFrame(tick); }; tick(); },
      stop: () => { play.on = false; cancelAnimationFrame(play.raf); play.srcs.forEach(s => { try { s.stop(); } catch (e) {} }); play.srcs = []; const b = q('play'); if (b) b.textContent = '▶'; } };
    q('play').onclick = () => play.on ? play.stop() : play.start();
    q('seek').oninput = () => { const was = play.on; play.stop(); T = +q('seek').value; paint(); if (was) play.start(); };
    q('close').onclick = () => { closePlayer(); drawList(); };
    q('webm').onclick = () => exportWebM(v, q('out'), q('webm'), q('voice').checked);
    q('job').onclick = () => makeJob(v, q('out'), q('voice').checked);
    T = Math.min(1.2, total); paint(); drawList();
    if (autoplay && !matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => play && cur === id && play.start(), 200);
    el.scrollIntoView({ block: 'nearest' });
  }
  function stopPlay() { if (play) play.stop(); play = null; }
  function drawOpt(doc) {
    const castOf = L => doc.cast.find(c => c.id === L.castId);
    return { getImg: L => S.img(L.kind === 'char' ? castOf(L)?.assetId : L.assetId), getName: L => castOf(L)?.name || L.name, getSpec: L => { const c = castOf(L); return c && !c.useImage ? c.rig : null; }, charStyle: doc.charStyle || '', look: doc.look || '' };
  }
  let actx = null;
  const ac = () => { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; };
  async function startAudio(doc, starts, from, dest, when) {
    const a = ac(), out = [], t0 = (when || a.currentTime) + 0.05;
    for (let i = 0; i < doc.scenes.length; i++) for (const l of doc.scenes[i].lines || []) {
      if (!l.audioId) continue; const at = starts[i] + (l.start || 0); const buf = await S.audio(l.audioId, a).catch(() => null); if (!buf || at + buf.duration < from) continue;
      const s = a.createBufferSource(); s.buffer = buf; s.connect(dest || a.destination); s.start(t0 + Math.max(0, at - from), Math.max(0, from - at)); out.push(s);
    }
    return out;
  }
  // 🎙️ voice every line (Smart Awaaz → Edge backup), lay lines out, lip-sync, fit scene lengths
  async function voiceAll(v, out) {
    const doc = curDoc, eng = AI.get().ttsEngine || 'smart';
    if (eng === 'upload') throw new Error('सेटिंग में सिर्फ़ अपनी MP3 चुना है — आवाज़ सर्वर पर नहीं भेजी गई। एडिटर में MP3 डालें या सेटिंग में Smart Awaaz/Edge चुनें।');
    const topt = { engine: eng, workerUrl: (AI.get().ttsUrl || '').trim() };
    const all = doc.scenes.flatMap(s => (s.lines || []).map(l => [s, l])); let n = 0;
    for (const [sc, l] of all) {
      n++; if (l.audioId) continue; if (!TT.clean(l.text)) continue;
      out.textContent = `🎙️ आवाज़ ${n}/${all.length} बन रही है…`;
      const c = l.castId && doc.cast.find(x => x.id === l.castId), voice = (c && (c.voice || c.rig?.voice)) || doc.narratorVoice || TT.NARRATOR;
      const r = await TT.synth(l.text, voice, Object.assign({}, topt, { expr: l.expr }));
      const id = await S.addAsset(r.blob, { name: (l.speaker || 'आवाज़') + ': ' + l.text.slice(0, 24), kind: 'audio' }), buf = await S.audio(id, ac());
      l.audioId = id; l.audioDur = +buf.duration.toFixed(3); l.words = r.words || []; l.voiceSrc = 'tts'; l.voiceKey = JSON.stringify([TT.clean(l.text), TT.normVoice(voice), l.expr||'', topt.engine === 'edge' ? 'e' : '']);
      try { l.lip = LS.fromAudioBuffer(buf); l.lipDetail = LS.detail(buf, id); } catch (e) { l.lip = null; }
    }
    doc.scenes.forEach(sc => TT.applyLineTiming(sc, { fit: true, LS }));
    await S.saveDoc(v.projectId, doc); store().update(v.id, { seconds: Math.round(C.docLength(doc)) });
  }

  async function exportWebM(v, out, btn, withVoice) {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { out.textContent = 'इस ब्राउज़र में वीडियो रिकॉर्डिंग नहीं है — Android पर Chrome इस्तेमाल करें, या ☁️ MP4 रेंडर फ़ाइल बनाएँ।'; return; }
    stopPlay(); btn.disabled = true;
    try {
      if (withVoice) await voiceAll(v, out);
      const doc = curDoc, [W, H] = C.dims(v.quality, v.ratio), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      out.textContent = '⏳ तस्वीरें तैयार हो रही हैं…';
      const ids = new Set(); doc.cast.forEach(cc => cc.assetId && ids.add(cc.assetId)); doc.scenes.forEach(s => s.layers.forEach(L => L.assetId && ids.add(L.assetId)));
      await Promise.all([...ids].map(id => S.imgAsync(id)));
      const a = ac(), dest = a.createMediaStreamDestination();
      const stream = new MediaStream([...c.captureStream(30).getVideoTracks(), ...(withVoice && doc.scenes.some(sc=>sc.lines?.some(l=>l.audioId))?dest.stream.getAudioTracks():[])]);
      const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) || '';
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: W * H > 4e6 ? 40e6 : W * H > 1.5e6 ? 12e6 : W * H > 6e5 ? 5e6 : 2.5e6 }), chunks = [];
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      const starts = []; let acc = 0; doc.scenes.forEach(s => { starts.push(acc); acc += R.sceneLength(s); }); const total = acc;
      const t0 = a.currentTime + 0.5, srcs = withVoice ? await startAudio(doc, starts, 0, dest, t0 - 0.05) : [], opt = drawOpt(doc);
      const mk = (w, h) => { const cc = document.createElement('canvas'); cc.width = w; cc.height = h; return cc; };
      rec.start(1000);
      await new Promise(res => { const tick = () => { const T = a.currentTime - t0; if (T >= total) return res(); R.drawFrame(x, doc.scenes, starts, Math.max(0, T), opt, mk); out.textContent = `🎬 रिकॉर्डिंग ${Math.floor(Math.max(0, T))}/${Math.ceil(total)} सेकंड — स्क्रीन चालू रखें`; setTimeout(tick, 1000 / 30); }; tick(); });
      await new Promise(r => { rec.onstop = r; rec.stop(); }); srcs.forEach(s => { try { s.stop(); } catch (e) {} });
      stream.getTracks().forEach(track=>track.stop());
      if(!chunks.length)throw Error('रिकॉर्डिंग खाली रही। कम क्वालिटी पर फिर कोशिश करें।');
      const ext = mime.includes('mp4') ? 'mp4' : 'webm', blob = new Blob(chunks, { type: mime || 'video/webm' }), u = URL.createObjectURL(blob), l = document.createElement('a');
      l.href = u; l.download = `${v.title}-${v.quality}.${ext}`; l.click();
      out.innerHTML = `✅ बन गया: ${(blob.size / 1048576).toFixed(1)} MB ${ext.toUpperCase()} (${W}×${H})। डाउनलोड न हुआ हो तो <a href="${u}" download="video.${ext}">यहाँ दबाएँ</a>।`;
    } catch (e) { out.textContent = '❌ ' + (e.message || e) + ' — आवाज़ की दिक़्क़त हो तो बिना आवाज़ के आज़माएँ या ⚙️ सेटिंग में आवाज़ इंजन बदलें।'; }
    finally { btn.disabled = false; }
  }
  const b64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
  async function makeJob(v, out, tts) {
    const assets = {}; const ids = new Set(); const doc = JSON.parse(JSON.stringify(curDoc)); if (!tts) doc.scenes.forEach(s => { (s.lines || []).forEach(l => delete l.audioId); if (s.voice) delete s.voice.assetId; }); doc.cast.forEach(c => { if (c.assetId) ids.add(c.assetId); if (c.rig?.atlas) ids.add(c.rig.atlas); }); doc.scenes.forEach(s => { s.layers.forEach(L => L.assetId && ids.add(L.assetId)); (s.lines || []).forEach(l => l.audioId && ids.add(l.audioId)); if (s.music?.assetId) ids.add(s.music.assetId); if (s.voice?.assetId) ids.add(s.voice.assetId); });
    for (const id of ids) { const a = await S.getAsset(id); if (a) assets[id] = { type: a.blob.type || a.type, name: a.name, data: await b64(a.blob) }; }
    const job = C.toRenderJob(doc, { quality: v.quality, title: v.title, tts, assets, ttsEngine: AI.get().ttsEngine === 'edge' ? 'edge' : 'smart' }), name = C.jobName(v.title, v.quality);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(job)], { type: 'application/json' })); a.download = name; a.click();
    out.innerHTML = `⚠️ GitHub अपलोड वाला MP4 रास्ता repo मालिक/सहयोगी के लिए है और अपलोड की गई फ़ाइल सार्वजनिक हो सकती है — निजी फ़ोटो/रिकॉर्डिंग हो तो PC पर render-kit चलाएँ।<br>✅ रेंडर फ़ाइल <b>${esc(name)}</b> डाउनलोड हुई। अब: <a href="https://github.com/${REPO}/upload/main/render-jobs" target="_blank" rel="noopener">GitHub पर render-jobs में अपलोड करें ↗</a> → <b>Commit changes</b> → कुछ मिनट बाद <a href="https://github.com/${REPO}/releases" target="_blank" rel="noopener">Releases ↗</a> में MP4 (${job.settings.res === '4k' ? '4K' : '1080p'}, ${tts ? 'आवाज़ सहित' : 'बिना आवाज़'})।`;
  }

  function show(style) {
    build(); if (AI.ready().gemini || AI.ready().groq) document.querySelectorAll('#q-form .warnline').forEach(w => w.remove());
    const pre = JSON.parse(sessionStorage.getItem('svs_quick_prefill') || 'null'); sessionStorage.removeItem('svs_quick_prefill');
    const st = style || (pre && pre.style);
    if (st) { const r = document.querySelector(`input[name="q-style"][value="${st}"]`); if (r) { r.checked = true; readOpts(); hintQ(); } }
    if (pre && pre.idea) { $id('q-idea').value = pre.idea; $id('q-idea').dispatchEvent(new Event('input')); }
    drawList();
    if (st || pre) $id('q-idea').focus();
  }
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#quick')) stopPlay(); });
  return { show, open, drawList };
})();
