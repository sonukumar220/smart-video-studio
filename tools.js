// Smart Video Studio – 🧰 टूल: 🖼️ इमेज, 🎙️ आवाज़, 📖 कहानी लेखक, 🔎 SEO लेखक, 🖌️ थंबनेल मेकर
const Tools = (() => {
  const C = SVSCore, PU = SVSPuppet, BG = SVSBg, TT = SVSTTS;
  const $id = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dl = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const copy = async (t, b) => { try { await navigator.clipboard.writeText(t); } catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } if (b) { const o = b.textContent; b.textContent = '✅ कॉपी'; setTimeout(() => b.textContent = o, 1200); } };
  const keyWarn = () => AI.ready().gemini || AI.ready().groq ? '' : '<p class="warnline">⚠️ यह टूल मुफ़्त Gemini key से चलता है — <a href="#settings">⚙️ सेटिंग</a> में डालें।</p>';
  const head = (t, d, f) => `<div class="q-head"><a href="#home" class="back2">← डैशबोर्ड</a><h2>${t}</h2><a class="more" href="#f/${f}">गाइड</a></div><p class="hint">${d}</p>`;
  const onWait = out => (s, e) => out.innerHTML = `⏳ मुफ़्त सीमा/त्रुटि (${esc(e?.message || '')}) — ${s} सेकंड बाद फिर कोशिश…`;

  const T = {
    // 🖼️ इमेज
    image(el) {
      el.innerHTML = head('🖼️ AI इमेज बनाएँ', 'मुफ़्त Pollinations से चित्र — बिना key लगभग 45 सेकंड में 1 (⚙️ सेटिंग में अपनी key हो तो तेज़)।', 'image') + `
        <label>चित्र का विवरण<textarea id="ti-p" rows="3" placeholder="जैसे: गाँव का आँगन, तुलसी का चौरा, सुबह की धूप, मिट्टी का घर"></textarea></label>
        <div class="grid2"><label>स्टाइल<select id="ti-s"><option value="desi2d">देसी 2D (TV कार्टून)</option><option value="kids">बच्चों की किताब</option><option value="horror">हॉरर / रात</option><option value="village">रंगीन गाँव</option></select></label>
        <label>आकार<select id="ti-r"><option value="16:9">16:9</option><option value="9:16">9:16</option><option value="1:1">1:1</option></select></label></div>
        <button id="ti-go" class="primary">🎨 बनाएँ</button><p id="ti-o" class="hint" role="status" aria-live="polite"></p><div id="ti-res" class="ti-res"></div>`;
      IMG.onStatus = s => { const o = $id('ti-o'); if (o && s) o.textContent = s; };
      $id('ti-go').onclick = async () => {
        const p = $id('ti-p').value.trim(); if (!p) return $id('ti-p').focus();
        const r = $id('ti-r').value, [w, h] = r === '9:16' ? [720, 1280] : r === '1:1' ? [1024, 1024] : [1280, 720];
        $id('ti-go').disabled = true; $id('ti-o').textContent = '⏳ बन रहा है…';
        try { const blob = await IMG.request({ prompt: p + ', ' + IMG.STYLES[$id('ti-s').value] + ', no text, no watermark', width: w, height: h, label: p.slice(0, 20) });
          const u = URL.createObjectURL(blob), fig = document.createElement('figure');
          fig.innerHTML = `<img src="${u}" alt="${esc(p)}"><figcaption>${esc(p)} <button>⬇️ डाउनलोड</button></figcaption>`; fig.querySelector('button').onclick = () => dl('svs-image.jpg', blob);
          $id('ti-res').prepend(fig); $id('ti-o').textContent = '✅ बन गया।';
        } catch (e) { $id('ti-o').textContent = '❌ ' + e.message + ' — थोड़ी देर बाद फिर दबाएँ।'; }
        $id('ti-go').disabled = false;
      };
    },
    // 🎙️ आवाज़
    voice(el) {
      el.innerHTML = head('🎙️ आवाज़ बनाएँ', 'हिंदी टेक्स्ट से आवाज़ — 🟣 Smart Awaaz (smartawaaz.me), बैकअप Edge-TTS। MP3/WAV डाउनलोड करें।', 'voice') + `
        <label>टेक्स्ट<textarea id="tv-t" rows="5" maxlength="5000" placeholder="एक गाँव में रामू नाम का किसान रहता था…"></textarea></label>
        <div class="grid2"><label>आवाज़<select id="tv-v">${Object.entries(TT.PRESETS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join('')}${TT.GEMINI.filter((g, i) => i % 3 === 0).map(([id, nm, g, mood]) => `<option value="g:${id}">⭐ ${esc(nm)} (${g === 'F' ? 'महिला' : 'पुरुष'}, ${esc(mood)})</option>`).join('')}</select></label>
        <label>रफ़्तार<select id="tv-r"><option value="-15%">धीमी</option><option value="+0%" selected>सामान्य</option><option value="+15%">तेज़</option></select></label></div>
        <button id="tv-go" class="primary">🔈 आवाज़ बनाएँ</button><p id="tv-o" class="hint" role="status" aria-live="polite"></p><div id="tv-res"></div>`;
      $id('tv-go').onclick = async () => {
        const t = $id('tv-t').value.trim(); if (!t) return $id('tv-t').focus();
        const v = $id('tv-v').value, voice = v.startsWith('g:') ? { name: v.slice(2), engine: 'gemini' } : { ...TT.PRESETS[v] };
        if (!v.startsWith('g:')) voice.rate = $id('tv-r').value;
        const eng = AI.get().ttsEngine || 'smart';
        $id('tv-go').disabled = true; $id('tv-o').textContent = '⏳ आवाज़ बन रही है…';
        try { const r = await TT.synth(t, voice, { engine: eng === 'upload' ? 'smart' : eng, workerUrl: (AI.get().ttsUrl || '').trim() });
          const u = URL.createObjectURL(r.blob), ext = r.type.includes('wav') ? 'wav' : 'mp3';
          $id('tv-res').innerHTML = `<div class="card"><audio controls src="${u}"></audio><div class="row"><a class="btn-ghost sm" href="${u}" download="svs-awaaz.${ext}">⬇️ ${ext.toUpperCase()} डाउनलोड</a></div></div>`;
          $id('tv-o').textContent = `✅ ${r.dur.toFixed(1)} सेकंड (${r.engine === 'smart' ? '🟣 Smart Awaaz' : '🔷 Edge-TTS'})`;
        } catch (e) { $id('tv-o').innerHTML = '❌ ' + esc(e.message) + ' — इंटरनेट जाँचें, सामान्य आवाज़ चुनें या <a href="#settings">⚙️ सेटिंग</a> में इंजन बदलें।'; }
        $id('tv-go').disabled = false;
      };
    },
    // 📖 कहानी लेखक
    story(el) {
      el.innerHTML = head('📖 कहानी लेखक', 'एक आइडिया से मौलिक हिंदी कहानी — संवाद और सीख के साथ।', 'story') + keyWarn() + `
        <label>आइडिया<textarea id="ts-i" rows="3" placeholder="जैसे: एक आलसी बिल्ली जिसने मेहनत करना सीखा"></textarea></label>
        <div class="grid2"><label>प्रकार<select id="ts-k"><option>बच्चों की नैतिक कहानी</option><option>पारिवारिक भावुक कहानी</option><option>मज़ेदार गाँव की कहानी</option><option>रहस्य / हल्की डरावनी कहानी</option><option>भक्ति / लोक कथा</option></select></label>
        <label>लंबाई<select id="ts-w"><option value="250">छोटी (~250 शब्द)</option><option value="500" selected>मध्यम (~500)</option><option value="1000">लंबी (~1000)</option></select></label></div>
        <button id="ts-go" class="primary">✍️ कहानी लिखें</button><p id="ts-o" class="hint" role="status" aria-live="polite"></p><div id="ts-res"></div>`;
      $id('ts-go').onclick = async () => {
        const idea = $id('ts-i').value.trim(); if (!idea) return $id('ts-i').focus();
        $id('ts-go').disabled = true; $id('ts-o').textContent = '⏳ लिखी जा रही है…';
        try { const r = await AI.json(C.storyPrompt({ idea, kind: $id('ts-k').value, words: +$id('ts-w').value }), onWait($id('ts-o')));
          const txt = `${r.title || ''}\n\n${r.story || ''}\n\nसीख: ${r.moral || ''}`;
          $id('ts-res').innerHTML = `<article class="card story"><h3>${esc(r.title)}</h3>${String(r.story || '').split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}<p><b>सीख:</b> ${esc(r.moral)}</p>
            <div class="row"><button data-c>📋 कॉपी</button><button data-d>⬇️ .txt</button><button data-v class="primary-s">⚡ इससे वीडियो बनाएँ</button></div></article>`;
          const a = $id('ts-res'); a.querySelector('[data-c]').onclick = e => copy(txt, e.target); a.querySelector('[data-d]').onclick = () => dl((r.title || 'kahani') + '.txt', new Blob([txt], { type: 'text/plain;charset=utf-8' }));
          a.querySelector('[data-v]').onclick = () => { sessionStorage.setItem('svs_quick_prefill', JSON.stringify({ idea: (r.title || '') + ': ' + String(r.story || '').slice(0, 1700) })); go('quick'); };
          $id('ts-o').textContent = '✅ तैयार';
        } catch (e) { $id('ts-o').textContent = '❌ ' + e.message; }
        $id('ts-go').disabled = false;
      };
    },
    // 🔎 SEO लेखक
    seo(el) {
      const projs = load().slice(0, 20);
      el.innerHTML = head('🔎 YouTube SEO लेखक', 'शीर्षक, विवरण, टैग और हैशटैग — Gemini से, हिंदी में। ईमानदार SEO: कोई झूठा क्लिकबेट नहीं।', 'seo') + keyWarn() + `
        ${projs.length ? `<label>प्रोजेक्ट से भरें (वैकल्पिक)<select id="to-p"><option value="">— चुनें —</option>${projs.map(p => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select></label>` : ''}
        <label>वीडियो का विषय / कहानी<textarea id="to-t" rows="4" placeholder="जैसे: लालची कुत्ता — बच्चों की नैतिक कार्टून कहानी, अंत में सीख: लालच बुरी बला है"></textarea></label>
        <div class="grid2"><label>भाषा<select id="to-l"><option>हिंदी</option><option>हिंग्लिश (रोमन हिंदी)</option><option>हिंदी + English</option></select></label>
        <label>प्रकार<select id="to-k"><option>हिंदी कार्टून कहानी</option><option>बच्चों की कहानी</option><option>हॉरर / रहस्य कहानी</option><option>भक्ति कथा</option><option>पढ़ाई / GK वीडियो</option><option>Shorts</option></select></label></div>
        <button id="to-go" class="primary">🔎 SEO लिखें</button><p id="to-o" class="hint" role="status" aria-live="polite"></p><div id="to-res"></div>`;
      const ps = $id('to-p'); if (ps) ps.onchange = () => { const p = load().find(x => x.id === ps.value); if (!p) return; const sc = (p.script?.parts || []).flatMap(x => x.scenes || []).slice(0, 4).map(s => s.narration || '').join(' '); $id('to-t').value = `${p.title}. ${p.idea || ''} ${sc}`.slice(0, 2500); };
      $id('to-go').onclick = async () => {
        const topic = $id('to-t').value.trim(); if (!topic) return $id('to-t').focus();
        $id('to-go').disabled = true; $id('to-o').textContent = '⏳ लिख रहा है…';
        try { const r = await AI.json(C.seoPrompt({ topic, lang: $id('to-l').value, kind: $id('to-k').value }), onWait($id('to-o')));
          const tags = (r.tags || []).join(', '), hs = (r.hashtags || []).join(' ');
          $id('to-res').innerHTML = `<div class="card"><h3>🏷️ शीर्षक</h3>${(r.titles || []).map(t => `<div class="seo-row"><span>${esc(t)} <small>(${[...String(t)].length})</small></span><button data-cp="${esc(t)}">📋</button></div>`).join('')}</div>
            <div class="card"><h3>📝 विवरण <button data-cp="${esc((r.description || '') + '\n\n' + hs)}">📋 कॉपी</button></h3><p class="pre">${esc(r.description)}</p></div>
            <div class="card"><h3>#️⃣ टैग <button data-cp="${esc(tags)}">📋 कॉपी</button></h3><div class="tagz">${(r.tags || []).map(t => `<span>${esc(t)}</span>`).join('')}</div><p class="hint">${tags.length} अक्षर (YouTube सीमा 500)</p></div>
            <div class="card"><h3>हैशटैग <button data-cp="${esc(hs)}">📋</button></h3><p>${esc(hs)}</p></div>`;
          $id('to-res').querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copy(b.dataset.cp, b));
          $id('to-o').textContent = '✅ तैयार — 📋 से कॉपी करके YouTube Studio में डालें।';
        } catch (e) { $id('to-o').textContent = '❌ ' + e.message; }
        $id('to-go').disabled = false;
      };
    },
    // 🖌️ थंबनेल मेकर
    thumb(el) {
      const chars = Object.entries(PU.PRESETS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join('');
      const exprs = [['happy', '😀 खुश'], ['surprised', '😲 हैरान'], ['scared', '😨 डरा'], ['angry', '😠 गुस्सा'], ['sad', '😢 उदास'], ['neutral', '😐 सामान्य']].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
      el.innerHTML = head('🖌️ थंबनेल मेकर', 'हमारे अपने कैरेक्टर और बैकग्राउंड से 1280×720 थंबनेल।', 'thumb') + `
        <div class="th-grid"><div class="th-pv"><canvas id="th-c" width="1280" height="720" aria-label="थंबनेल प्रीव्यू"></canvas></div>
        <div class="th-f">
          <label>शीर्षक<input id="th-t" maxlength="40" value="लालची कुत्ता!"></label>
          <label>छोटी लाइन<input id="th-s" maxlength="50" value="बच्चों की मज़ेदार कहानी"></label>
          <div class="grid2"><label>बैकग्राउंड<select id="th-b">${Object.entries(BG.KINDS).map(([k, l]) => `<option value="${k}" ${k === 'desi_street' ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <label>स्टाइल<select id="th-st"><option value="desi2d">देसी 2D</option><option value="25d">2.5D</option></select></label>
          <label>कैरेक्टर 1<select id="th-c1">${chars}</select></label><label>भाव<select id="th-e1">${exprs}</select></label>
          <label>कैरेक्टर 2<select id="th-c2"><option value="">— कोई नहीं —</option>${chars}</select></label><label>भाव<select id="th-e2">${exprs}</select></label>
          <label>अक्षर का रंग<input id="th-col" type="color" value="#ffe14d"></label><label>पट्टी का रंग<input id="th-bar" type="color" value="#d7263d"></label></div>
          <button id="th-dl" class="primary">⬇️ PNG डाउनलोड</button></div></div>`;
      $id('th-c1').value = 'desi_bachcha'; $id('th-c2').value = 'kutta'; $id('th-e2').value = 'surprised';
      const draw = () => {
        const cv = $id('th-c'), x = cv.getContext('2d'), W = 1280, H = 720, sty = $id('th-st').value;
        x.clearRect(0, 0, W, H); BG.draw(x, $id('th-b').value, W, H, 1.5, {});
        x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(0, 0, W, H);
        const put = (k, e, cx, h, flip) => { if (!k) return; const sp = PU.fromPreset(k); PU.draw(x, sp, { x: cx, y: H * 0.98, h, flip, action: e === 'scared' ? 'scared' : 'idle', lt: 0.5, expr: e, talking: e === 'happy' || e === 'surprised', vis: e === 'surprised' ? 'D' : 'C', seed: 3, style: sty }); };
        put($id('th-c1').value, $id('th-e1').value, W * 0.74, H * 0.95, true); put($id('th-c2').value, $id('th-e2').value, W * 0.42, H * 0.72, false);
        const fam = '"Noto Sans Devanagari","Mangal","Nirmala UI",sans-serif', t = $id('th-t').value, s = $id('th-s').value;
        let fs = 128; x.font = `900 ${fs}px ${fam}`; while (x.measureText(t).width > W * 0.6 && fs > 50) { fs -= 6; x.font = `900 ${fs}px ${fam}`; }
        x.lineJoin = 'round'; x.textBaseline = 'top'; x.lineWidth = fs * 0.16; x.strokeStyle = '#111'; x.strokeText(t, 48, 60); x.fillStyle = $id('th-col').value; x.fillText(t, 48, 60);
        if (s) { x.font = `800 46px ${fam}`; const w = x.measureText(s).width + 40; x.fillStyle = $id('th-bar').value; x.beginPath(); x.roundRect ? x.roundRect(40, 80 + fs, w, 70, 16) : x.rect(40, 80 + fs, w, 70); x.fill(); x.fillStyle = '#fff'; x.fillText(s, 60, 90 + fs); }
      };
      el.querySelectorAll('.th-f input, .th-f select').forEach(i => i.oninput = draw);
      $id('th-dl').onclick = () => $id('th-c').toBlob(b => dl('svs-thumbnail.png', b), 'image/png');
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); draw();
    },
  };
  function show(k) { const el = $id('page-tool'); (T[k] || T.image)(el); const titles = { image: '🖼️ इमेज', voice: '🎙️ आवाज़', story: '📖 कहानी लेखक', seo: '🔎 SEO लेखक', thumb: '🖌️ थंबनेल' }; $id('title').textContent = titles[k] || '🧰 टूल'; }
  return { show };
})();
