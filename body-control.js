// Smart Video Studio – 🦴 शरीर के अंगों का नियंत्रण : page logic for body-control.html
// हरी स्क्रीन वाली तस्वीर → पात्र अलग → जोड़ (pivot) सेट → अंग कटें → हर अंग का कोण/खिसकाव + कीफ़्रेम + प्रीसेट → सीन → वीडियो
(function () {
  const B = window.SVSBodyParts, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const BGS = [['story-yard.jpg', '🏡 आँगन और आम का पेड़'], ['village-courtyard-day.webp', '🏠 गाँव का आँगन (दिन)'], ['village-neem.webp', '🌳 नीम का पेड़'], ['premium-village-lane.webp', '🌾 खेत की पगडंडी'], ['village-market-haat.webp', '🛒 हाट बाज़ार'], ['village-kitchen.webp', '🍲 रसोई'], ['village-school-classroom.webp', '🏫 कक्षा'], ['village-sunrise.webp', '🌅 सुबह']];
  const imgCache = {};
  const loadImg = src => imgCache[src] || (imgCache[src] = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('तस्वीर नहीं खुली: ' + src)); i.src = src; }));
  const say = (m) => { const s = $('#bc-status'); if (s) s.textContent = m; };

  // scene renderer lives in bodyparts.js (same code for the page, tests and the MP4 render)
  const renderScene = B.renderScene, camAt = B.camAt;

  // ---------------- state ----------------
  const st = { sheet: null, keyed: null, boxes: [], box: null, crop: null, joints: null, face: null, legMode: 'split', facing: 1, rig: null, keys: {}, part: 'larmR', preset: 'talk', t: 0, dur: 6, playing: false, showMap: false,
    scene: null, sceneRigs: {}, sceneBg: null, savedRigs: [] };

  async function rigsFromSpecs(specs) {
    const out = {};
    for (const sp of specs) { const img = await loadImg(sp.src || sp.sheet); out[sp.id] = B.rigFromSpec(img, sp); }
    return out;
  }

  // ---------------- step 1: sheet ----------------
  async function openSheet(img, label) {
    st.sheet = img;
    const d = B.imageData(img); st.keyed = B.key(d.data, img.width, img.height, { lo: +$('#bc-key').value, hi: +$('#bc-key').value + 50 });
    st.boxes = B.findChars(st.keyed, img.width, img.height);
    const wrap = $('#bc-chars'); wrap.innerHTML = '';
    st.boxes.forEach((bx, i) => {
      const k = B.cropKeyed(img, bx, keyOpt()), c = document.createElement('canvas'); c.width = k.w; c.height = k.h;
      const x = c.getContext('2d'), id = x.createImageData(k.w, k.h); id.data.set(k.rgba); x.putImageData(id, 0, 0);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'bc-thumb'; b.title = 'पात्र ' + (i + 1); b.appendChild(c);
      b.onclick = () => pickChar(i); wrap.appendChild(b);
    });
    say(`${label || 'तस्वीर'}: ${st.boxes.length} पात्र मिले। जिस पात्र को चलाना है उस पर टैप करें।`);
    if (st.boxes.length) pickChar(0);
  }
  const keyOpt = () => ({ lo: +$('#bc-key').value, hi: +$('#bc-key').value + 50 });
  function pickChar(i, preset) {
    st.box = st.boxes[i]; $$('.bc-thumb').forEach((b, j) => b.classList.toggle('on', j === i));
    st.crop = B.cropKeyed(st.sheet, st.box, keyOpt());
    st.joints = Object.assign(B.guessJoints(st.crop.rgba, st.crop.w, st.crop.h), preset?.joints || {});
    const J = st.joints, hh = (J.neck[1] - J.headTop[1]);
    st.face = preset?.face ? JSON.parse(JSON.stringify(preset.face)) : { eyes: [[J.neck[0] - hh * 0.12, J.headTop[1] + hh * 0.5, hh * 0.07, hh * 0.07], [J.neck[0] + hh * 0.14, J.headTop[1] + hh * 0.5, hh * 0.07, hh * 0.07]], mouth: [J.neck[0] + hh * 0.05, J.headTop[1] + hh * 0.82, hh * 0.15], skin: sampleSkin(J) };
    if (preset) { st.legMode = preset.legMode || 'split'; st.facing = preset.facing || 1; $('#bc-leg').value = st.legMode; $('#bc-face').value = String(st.facing); }
    st.rig = null; drawJoints(); buildRig();
  }
  function sampleSkin(J) { // colour just below the eyes, between eye line and mouth
    const { rgba, w } = st.crop, x = Math.round(J.neck[0]), y = Math.round(lerp(J.headTop[1], J.neck[1], 0.62)), o = (y * w + x) * 4;
    const h = v => v.toString(16).padStart(2, '0'); return '#' + h(rgba[o]) + h(rgba[o + 1]) + h(rgba[o + 2]);
  }

  // ---------------- step 2: joints (drag on phone + desktop) ----------------
  const jc = () => $('#bc-joints');
  function handles() {
    const H = Object.entries(st.joints).map(([k, v]) => ({ k, v, col: k.endsWith('L') ? '#38bdf8' : k.endsWith('R') ? '#f472b6' : '#facc15' }));
    st.face.eyes.forEach((e, i) => H.push({ k: 'eye' + i, v: e, col: '#a3e635' })); H.push({ k: 'mouth', v: st.face.mouth, col: '#fb7185' });
    return H;
  }
  function drawJoints() {
    const c = jc(), { w, h, rgba } = st.crop; c.width = w; c.height = h; const x = c.getContext('2d');
    x.clearRect(0, 0, w, h); const id = x.createImageData(w, h); id.data.set(rgba); x.putImageData(id, 0, 0);
    if (st.showMap && st.rig) { x.globalAlpha = 0.55; x.drawImage(B.partMap(st.rig), 0, 0); x.globalAlpha = 1; }
    const J = st.joints, r = Math.max(5, h / 90); x.lineWidth = r * 0.45; x.strokeStyle = '#ffffffcc';
    for (const [a, b] of [['headTop', 'neck'], ['neck', 'shoulderL'], ['neck', 'shoulderR'], ['shoulderL', 'elbowL'], ['elbowL', 'wristL'], ['wristL', 'handL'], ['shoulderR', 'elbowR'], ['elbowR', 'wristR'], ['wristR', 'handR'], ['hipL', 'kneeL'], ['kneeL', 'ankleL'], ['hipR', 'kneeR'], ['kneeR', 'ankleR'], ['hipL', 'hipR']]) { x.beginPath(); x.moveTo(...J[a]); x.lineTo(...J[b]); x.stroke(); }
    for (const hd of handles()) { x.beginPath(); x.arc(hd.v[0], hd.v[1], r, 0, 7); x.fillStyle = hd.col; x.fill(); x.lineWidth = 2; x.strokeStyle = '#111'; x.stroke(); }
  }
  let drag = null;
  function toCrop(ev) { const c = jc(), r = c.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * c.width, (ev.clientY - r.top) / r.height * c.height]; }
  function bindJointDrag() {
    const c = jc();
    c.addEventListener('pointerdown', ev => {
      if (!st.crop) return; const p = toCrop(ev), lim = st.crop.h / 25; let best = null, bd = lim;
      for (const hd of handles()) { const d = Math.hypot(hd.v[0] - p[0], hd.v[1] - p[1]); if (d < bd) { bd = d; best = hd; } }
      if (best) { drag = best; c.setPointerCapture(ev.pointerId); ev.preventDefault(); $('#bc-jname').textContent = B.JOINT_LABEL[best.k] || (best.k === 'mouth' ? 'मुँह' : 'आँख'); }
    });
    c.addEventListener('pointermove', ev => { if (!drag) return; const p = toCrop(ev); drag.v[0] = Math.round(p[0]); drag.v[1] = Math.round(p[1]); drawJoints(); ev.preventDefault(); });
    const up = () => { if (drag) { drag = null; buildRig(); } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  function buildRig() {
    if (!st.crop) return;
    const t0 = performance.now();
    st.rig = B.buildRig(st.crop.rgba, st.crop.w, st.crop.h, st.joints, { legMode: st.legMode, face: st.face, facing: st.facing });
    drawJoints(); fillPartChips(); say(`✂️ ${Object.keys(st.rig.parts).length} अंग कटे (${Math.round(performance.now() - t0)} ms)। अब नीचे हर अंग को घुमाएँ या प्रीसेट चलाएँ।`);
  }

  // ---------------- step 3: per-part control ----------------
  function fillPartChips() {
    const wrap = $('#bc-parts'); wrap.innerHTML = '';
    const ids = [...Object.keys(st.rig.parts), 'mouth'];
    if (!ids.includes(st.part)) st.part = ids[0];
    for (const id of ids) { const b = document.createElement('button'); b.type = 'button'; b.textContent = id === 'mouth' ? '👄 मुँह' : B.PART_LABEL[id]; b.className = id === st.part ? 'on' : ''; b.onclick = () => { st.part = id; fillPartChips(); syncSliders(); }; wrap.appendChild(b); }
    syncSliders();
  }
  function keyAt(id, t) { return (st.keys[id] || []).find(k => Math.abs(k.t - t) < 0.051); }
  function syncSliders() {
    const v = B.sampleKeys(st.keys, st.t), p = st.part === 'mouth' ? { rot: v.mouth } : (v.p[st.part] || { rot: 0, dx: 0, dy: 0 });
    $('#bc-rot').value = st.part === 'mouth' ? Math.round((p.rot || 0) * 100) : Math.round(p.rot || 0); $('#bc-dx').value = Math.round(p.dx || 0); $('#bc-dy').value = Math.round(p.dy || 0);
    $('#bc-rot-o').textContent = st.part === 'mouth' ? $('#bc-rot').value + '%' : $('#bc-rot').value + '°'; $('#bc-dx-o').textContent = $('#bc-dx').value; $('#bc-dy-o').textContent = $('#bc-dy').value;
    $('#bc-dx').disabled = $('#bc-dy').disabled = st.part === 'mouth';
    listKeys();
  }
  function setKeyFromSliders() {
    const rot = st.part === 'mouth' ? +$('#bc-rot').value / 100 : +$('#bc-rot').value;
    const arr = st.keys[st.part] || (st.keys[st.part] = []); let k = keyAt(st.part, st.t);
    if (!k) { k = { t: +st.t.toFixed(2) }; arr.push(k); arr.sort((a, b) => a.t - b.t); }
    k.rot = rot; k.dx = +$('#bc-dx').value; k.dy = +$('#bc-dy').value; syncSliders();
  }
  function listKeys() {
    const ul = $('#bc-keys'), rows = [];
    for (const id in st.keys) for (const k of st.keys[id]) rows.push(`<button type="button" data-k="${id}|${k.t}">${k.t.toFixed(2)}s · ${id === 'mouth' ? 'मुँह' : B.PART_LABEL[id]} ${id === 'mouth' ? Math.round(k.rot * 100) + '%' : Math.round(k.rot) + '°'}</button>`);
    ul.innerHTML = rows.length ? rows.join('') : '<small>अभी कोई कीफ़्रेम नहीं। स्लाइडर हिलाते ही चुने समय पर कीफ़्रेम बनता है।</small>';
    $$('#bc-keys [data-k]').forEach(b => b.onclick = () => { const [id, t] = b.dataset.k.split('|'); st.part = id; st.t = +t; $('#bc-time').value = st.t; fillPartChips(); });
  }
  function preview() {
    const c = $('#bc-preview'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
    const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#bfe3ff'); g.addColorStop(0.7, '#f3e2c0'); g.addColorStop(1, '#d9b98a'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    if (!st.rig) return;
    const ch = { track: [{ t0: -1, t1: 1e9, act: st.preset }], keys: st.keys, facing: st.facing, seed: 1, x: 0.5 };
    const { pose } = B.poseAt(st.rig, ch, st.t);
    const walkX = st.preset === 'walk' ? ((st.t * 0.12) % 1.2) - 0.1 : 0.5;
    B.draw(x, st.rig, pose, { x: (st.preset === 'walk' ? (st.facing > 0 ? walkX : 1 - walkX) : 0.5) * c.width, y: c.height * 0.95, height: c.height * 0.88, facing: st.facing });
    $('#bc-time-o').textContent = st.t.toFixed(2) + ' / ' + st.dur + ' सेकंड';
  }
  let last = 0;
  function loop(now) {
    if (st.playing) { const dt = Math.min(0.1, (now - last) / 1000); st.t = (st.t + dt) % st.dur; $('#bc-time').value = st.t; }
    last = now; if (!exporting) { preview(); if (st.scenePlaying) sceneTick(now); } requestAnimationFrame(loop);
  }

  // ---------------- step 4: scene + video ----------------
  let sceneT = 0, sceneLast = 0;
  function sceneTick(now) { const dt = Math.min(0.1, (now - sceneLast) / 1000); sceneLast = now; sceneT = (sceneT + dt) % st.scene.dur; drawScene(sceneT); }
  function drawScene(t) { const c = $('#bc-scene'); renderScene(c.getContext('2d'), st.scene, st.sceneRigs, st.sceneBg, t); $('#bc-scene-t').textContent = t.toFixed(1) + ' / ' + st.scene.dur + ' सेकंड'; }
  async function loadSample() {
    say('नमूना सीन लोड हो रहा है…');
    const [specs, scene] = await Promise.all([fetch('assets/user-chars/rigs.json').then(r => r.json()), fetch('assets/user-chars/sample-scene.json?v=feet2').then(r => r.json())]);
    st.savedRigs = specs; st.scene = scene; st.sceneRigs = await rigsFromSpecs(specs); st.sceneBg = await loadImg(scene.bg);
    $('#bc-bg').value = scene.bg; drawScene(0); renderCastList(); say('✅ 15 सेकंड का नमूना तैयार: 3 पात्र, बोलना + हाथ के इशारे, चलना, सिर हिलाना, पलक, हल्का कैमरा।');
    return true;
  }
  function renderCastList() {
    const ul = $('#bc-cast'); if (!st.scene) return;
    ul.innerHTML = st.scene.chars.map((c, i) => `<div class="bc-castrow"><b>${(st.sceneRigs[c.rig] || {}).name || c.rig}</b>
      <label>जगह <input type="range" min="0" max="1" step="0.01" value="${c.x}" data-cx="${i}"></label>
      <label>दिशा <select data-cf="${i}"><option value="1" ${c.facing > 0 ? 'selected' : ''}>→ दाएँ</option><option value="-1" ${c.facing < 0 ? 'selected' : ''}>← बाएँ</option></select></label>
      <label>हरकत <select data-ca="${i}">${Object.entries(B.PRESETS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}<option value="__track" selected>📜 नमूने की टाइमलाइन</option></select></label>
      <button type="button" data-cdel="${i}">हटाएँ</button></div>`).join('');
    $$('[data-cx]').forEach(n => n.oninput = () => { const c = st.scene.chars[+n.dataset.cx]; c.x = +n.value; (c.track || []).forEach(s => { if (s.from != null) s.to = c.x; }); drawScene(sceneT); });
    $$('[data-cf]').forEach(n => n.onchange = () => { st.scene.chars[+n.dataset.cf].facing = +n.value; drawScene(sceneT); });
    $$('[data-ca]').forEach(n => n.onchange = () => { const c = st.scene.chars[+n.dataset.ca]; if (n.value !== '__track') c.track = [{ t0: -1, t1: 1e9, act: n.value }]; drawScene(sceneT); });
    $$('[data-cdel]').forEach(n => n.onclick = () => { st.scene.chars.splice(+n.dataset.cdel, 1); renderCastList(); drawScene(sceneT); });
  }
  function addCurrentToScene() {
    if (!st.rig) return say('पहले ऊपर किसी पात्र के अंग काटें।');
    if (!st.scene) st.scene = { name: 'मेरा सीन', w: 1280, h: 720, fps: 25, dur: 15, bg: $('#bc-bg').value, camera: [{ t: 0, z: 1, x: 0.5, y: 0.55 }, { t: 15, z: 1.08, x: 0.5, y: 0.55 }], chars: [] };
    if (st.scene.chars.length >= 4) return say('एक सीन में अभी 4 पात्र तक।');
    const id = 'my' + Date.now(); st.rig.name = 'मेरा पात्र ' + (st.scene.chars.length + 1); st.sceneRigs[id] = st.rig;
    st.scene.chars.push({ rig: id, x: 0.25 + 0.25 * st.scene.chars.length, y: 0.96, height: 0.72, facing: st.facing, seed: st.scene.chars.length + 4, keys: JSON.parse(JSON.stringify(st.keys)), track: [{ t0: -1, t1: 1e9, act: st.preset }] });
    loadImg($('#bc-bg').value).then(b => { st.sceneBg = b; renderCastList(); drawScene(sceneT); }); say('पात्र सीन में जुड़ गया। नीचे जगह, दिशा और हरकत बदलें।');
  }
  let exporting = false;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function checkedMp4(blob, dur, w, h) {
    // MediaRecorder can report support yet return no packets. Never download
    // those files, or a time-stretched clip caused by slow mesh rendering.
    if (!blob || blob.size < 1024 || !blob.type.includes('mp4')) return Promise.reject(Error('MP4 खाली है।'));
    return new Promise((resolve, reject) => {
      const v = document.createElement('video'), url = URL.createObjectURL(blob);
      let timer;
      const finish = err => { clearTimeout(timer); v.onloadeddata = v.onerror = null; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); err ? reject(err) : resolve(blob); };
      timer = setTimeout(() => finish(Error('MP4 पढ़ने में देर हुई।')), 10000);
      v.muted = true; v.preload = 'auto';
      v.onerror = () => finish(Error('MP4 पढ़ने योग्य नहीं है।'));
      v.onloadeddata = () => finish(v.videoWidth !== w || v.videoHeight !== h || !Number.isFinite(v.duration) || Math.abs(v.duration - dur) > 0.5 ? Error('MP4 का आकार या समय सही नहीं है।') : null);
      v.src = url;
    });
  }
  async function recordMp4(c, draw, fps, n, dur) {
    if (!c.captureStream || !window.MediaRecorder?.isTypeSupported('video/mp4')) throw Error('इस ब्राउज़र में MP4 रिकॉर्डिंग नहीं है।');
    const mime = ['video/mp4;codecs="avc1.42E01F"', 'video/mp4'].find(m => MediaRecorder.isTypeSupported(m));
    if (!mime) throw Error('MP4 रिकॉर्डिंग उपलब्ध नहीं है।');
    let stream, rec, failure, chunks = [];
    try {
      draw(0);
      stream = c.captureStream(fps);
      rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3800000 });
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      const done = new Promise(resolve => { rec.onstop = resolve; rec.onerror = e => { failure = e.error || Error('रिकॉर्डर बंद हुआ।'); resolve(); }; });
      rec.start(1000);
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        if (failure) throw failure;
        if (document.hidden || performance.now() - t0 > (i + 1) * 1000 / fps + 1000) throw Error('MP4 का समय पीछे रह गया।');
        draw(i / fps);
        const ms = t0 + (i + 1) * 1000 / fps - performance.now();
        await wait(Math.max(0, ms));
        if (i % fps === 0) say(`🎬 बिना आवाज़ MP4 असली समय में रिकॉर्ड हो रहा है ${Math.round(i / n * 100)}% (टैब सामने खुला रखें)`);
      }
      rec.stop(); let stopTimer;
      try { await Promise.race([done, new Promise((_, reject) => { stopTimer = setTimeout(() => reject(Error('रिकॉर्डिंग पूरी नहीं हुई।')), 5000); })]); }
      finally { clearTimeout(stopTimer); }
      if (failure) throw failure;
      return await checkedMp4(new Blob(chunks, { type: 'video/mp4' }), dur, c.width, c.height);
    } finally {
      if (rec?.state === 'recording') try { rec.stop(); } catch (_) {}
      stream?.getTracks().forEach(t => t.stop());
    }
  }
  async function exportVideo(preferMp4) {
    if (exporting) return say('वीडियो पहले से बन रहा है — थोड़ा रुकें।');
    exporting = true;
    const buttons = ['#bc-export', '#bc-export-mp4', '#bc-sample', '#bc-scene-play'].map($).filter(Boolean);
    buttons.forEach(b => b.disabled = true);
    try {
      if (!st.scene) await loadSample();
      const scene = JSON.parse(JSON.stringify(st.scene)), rigs = { ...st.sceneRigs }, bg = st.sceneBg;
      st.scenePlaying = false; st.playing = false;
      const c = $('#bc-scene'), fps = scene.fps || 25, n = Math.round(scene.dur * fps);
      const draw = t => { renderScene(c.getContext('2d'), scene, rigs, bg, t); $('#bc-scene-t').textContent = t.toFixed(1) + ' / ' + scene.dur + ' सेकंड'; };
      let blob, ext = 'webm', fallback = '';
      if (preferMp4) {
        try { blob = await recordMp4(c, draw, fps, n, scene.dur); ext = 'mp4'; }
        catch (_) { fallback = 'MP4 में सही समय या फ़ाइल नहीं मिली। '; say(fallback + 'सटीक WebM बना रहे हैं…'); }
      }
      if (!blob) {
        if (!window.SVS3DExport?.exportClip) throw Error('सटीक वीडियो इंजन नहीं खुला। पेज फिर खोलें।');
        const r = await window.SVS3DExport.exportClip({canvas:c, duration:scene.dur, fps, render:draw, progress:(_, p)=>say(fallback + `🎬 बिना आवाज़ सटीक WebM ${Math.round(p*100)}% (टैब खुला रखें)`)});
        if (!r.blob || r.blob.size < 1024 || r.frames !== n || r.duration !== scene.dur) throw Error('सभी वीडियो फ़्रेम नहीं बने। खाली फ़ाइल डाउनलोड नहीं हुई।');
        blob = r.blob;
      }
      const a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = 'sharir-ang-video.' + ext; a.click();
      say(fallback + `✅ बिना आवाज़ का वीडियो तैयार: ${scene.dur} सेकंड · ${ext.toUpperCase()} · ${(blob.size / 1e6).toFixed(2)} MB। डाउनलोड शुरू हो गया।`);
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } finally {
      buttons.forEach(b => b.disabled = false); exporting = false;
    }
  }

  // ---------------- wire up ----------------
  function init() {
    $('#bc-bg').innerHTML = BGS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
    $('#bc-preset').innerHTML = Object.entries(B.PRESETS).map(([k, v]) => `<option value="${k}" ${k === st.preset ? 'selected' : ''}>${v}</option>`).join('');
    bindJointDrag();
    $('#bc-file').onchange = e => { const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f); loadImg(u).then(img => openSheet(img, f.name)).catch(err => say(err.message)); };
    $$('[data-sheet]').forEach(b => b.onclick = async () => {
      const src = b.dataset.sheet, img = await loadImg(src); await openSheet(img, b.textContent);
      const specs = st.savedRigs.length ? st.savedRigs : (st.savedRigs = await fetch('assets/user-chars/rigs.json').then(r => r.json()));
      const sp = specs.find(s => s.sheet === src); if (sp) { const i = st.boxes.findIndex(bx => Math.abs(bx.x - sp.box.x) < 12); if (i >= 0) pickChar(i, sp); }
    });
    $('#bc-key').oninput = () => { $('#bc-key-o').textContent = $('#bc-key').value; };
    $('#bc-key').onchange = () => st.sheet && openSheet(st.sheet);
    $('#bc-leg').onchange = () => { st.legMode = $('#bc-leg').value; buildRig(); };
    $('#bc-face').onchange = () => { st.facing = +$('#bc-face').value; buildRig(); };
    $('#bc-map').onchange = () => { st.showMap = $('#bc-map').checked; drawJoints(); };
    $('#bc-auto').onclick = () => { st.joints = B.guessJoints(st.crop.rgba, st.crop.w, st.crop.h); buildRig(); };
    $('#bc-preset').onchange = () => { st.preset = $('#bc-preset').value; };
    for (const id of ['rot', 'dx', 'dy']) $('#bc-' + id).oninput = () => setKeyFromSliders();
    $('#bc-time').oninput = () => { st.t = +$('#bc-time').value; st.playing = false; $('#bc-play').textContent = '▶ चलाएँ'; syncSliders(); };
    $('#bc-play').onclick = () => { st.playing = !st.playing; $('#bc-play').textContent = st.playing ? '⏸ रोकें' : '▶ चलाएँ'; };
    $('#bc-delkey').onclick = () => { const arr = st.keys[st.part] || []; const k = keyAt(st.part, st.t); if (k) arr.splice(arr.indexOf(k), 1); syncSliders(); };
    $('#bc-clear').onclick = () => { st.keys = {}; syncSliders(); };
    $('#bc-add').onclick = addCurrentToScene;
    $('#bc-sample').onclick = () => loadSample().catch(e => say(e.message));
    $('#bc-scene-play').onclick = () => { if (!st.scene) return loadSample().then(() => { st.scenePlaying = true; sceneLast = performance.now(); }); st.scenePlaying = !st.scenePlaying; sceneLast = performance.now(); };
    $('#bc-bg').onchange = () => loadImg($('#bc-bg').value).then(b => { st.sceneBg = b; if (st.scene) { st.scene.bg = $('#bc-bg').value; drawScene(sceneT); } });
    $('#bc-export').onclick = () => exportVideo(false).catch(e => say('वीडियो नहीं बना: ' + e.message));
    $('#bc-export-mp4').onclick = () => exportVideo(true).catch(e => say('वीडियो नहीं बना: ' + e.message));
    requestAnimationFrame(loop);
    if (!/render=1/.test(location.search)) $('[data-sheet]').click();
  }
  // used by render-kit/body-sample.cjs (headless Chromium → MP4 with ffmpeg); same drawing as the page
  window.SVSBodyControl = { renderScene, camAt, loadSample, state: st,
    frame: (t, type = 'image/jpeg', q = 0.94) => { drawScene(t); return $('#bc-scene').toDataURL(type, q); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
