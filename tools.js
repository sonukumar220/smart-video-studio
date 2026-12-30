// Smart Video Studio – 🧰 टूल: 🖼️ इमेज, 🎙️ आवाज़, 📖 कहानी लेखक, 🔎 SEO लेखक, 🖌️ थंबनेल मेकर
const Tools = (() => {
  const C = SVSCore, PU = SVSPuppet, BG = SVSBg, TT = SVSTTS;
  const $id = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dl = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const copy = async (t, b) => { try { await navigator.clipboard.writeText(t); } catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } if (b) { const o = b.textContent; b.textContent = '✅ कॉपी'; setTimeout(() => b.textContent = o, 1200); } };
  const keyWarn = () => '<p class="hint">🪙 AI सर्वर से चलेगा (रोज़ 10 मुफ़्त क्रेडिट; हर AI कॉल = 1) या <a href="#settings">⚙️ सेटिंग</a> में अपनी Gemini/Groq key डालें। टेक्स्ट AI प्रदाता को जाता है।</p>';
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
    // 🖼️ 4K इमेज स्टूडियो — अपनी Gemini key (इमेज मॉडल अपने-आप) या मुफ़्त Pollinations → 4K में बड़ी → प्रोजेक्ट में इस्तेमाल
    img4k(el) {
      const K = SVSImg4K, S = SVSStore, ls = localStorage;
      const hasKey = !!(AI.get().gem || '').trim();
      el.innerHTML = head('🖼️ 4K इमेज बनाएँ', 'असली जैसी (फ़ोटो-रियल) मौलिक इमेज — फिर वेबसाइट उसमें हलचल, 3D गहराई और लिप-सिंक डालती है। इमेज 3840×2160 (या 2160×3840) में बड़ी की जाती है।', 'photo') + `
        <p class="hint">${hasKey ? '✅ आपकी Gemini key से इमेज मॉडल अपने-आप चुना जाएगा; न चले तो मुफ़्त Pollinations।' : 'ℹ️ अभी मुफ़्त Pollinations से बनेगी (धीमा, लगभग 45 सेकंड में 1)। <a href="#settings">⚙️ सेटिंग</a> में अपनी Gemini key डालें तो Gemini इमेज मॉडल भी आज़माया जाएगा।'}</p>
        <label>क्या बनाना है (हिंदी या English)<textarea id="t4-p" rows="3" placeholder="जैसे: 60 साल के एक किसान दादा जी, सफ़ेद मूँछ, पगड़ी, खेत में खड़े, शाम की धूप"></textarea></label>
        <div class="grid2"><label>किस काम के लिए<select id="t4-k">${Object.entries(K.KINDS).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</select></label>
        <label>स्टाइल<select id="t4-s">${Object.entries(K.STYLES).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</select></label>
        <label>आकार<select id="t4-r"><option value="16:9">16:9 (3840×2160)</option><option value="9:16">9:16 (2160×3840)</option></select></label>
        <label>इंजन<select id="t4-e"><option value="auto">अपने-आप (Gemini → Pollinations)</option><option value="gem">सिर्फ़ Gemini (आपकी key)</option><option value="pol">सिर्फ़ Pollinations (मुफ़्त)</option></select></label></div>
        <div class="row"><button id="t4-go" class="primary">🎨 4K इमेज बनाएँ</button>
        <label class="up">📤 अपनी फ़ोटो डालें<input id="t4-up" type="file" accept="image/*" hidden></label>
        <label class="chk"><input id="t4-big" type="checkbox" checked> अपनी फ़ोटो को भी 4K में बड़ा करें</label></div>
        <p id="t4-o" class="hint" role="status" aria-live="polite"></p>
        <div class="box"><b>किस प्रोजेक्ट में इस्तेमाल करें</b> <select id="t4-proj"></select>
        <p class="hint">"🏞️ बैकग्राउंड" = चुने प्रोजेक्ट के पहले सीन के पीछे · "📸 फ़ोटो किरदार" = बोलता हुआ फ़ोटो किरदार (साँस, पलक, सिर घुमाना, 3D गहराई, लिप-सिंक)।</p></div>
        <div id="t4-res" class="ti-res"></div>`;
      const o = $id('t4-o'), say = h => { o.innerHTML = h; };
      IMG.onStatus = s => { if (s && $id('t4-o')) say(esc(s)); };
      const projs = () => { try { return JSON.parse(ls.getItem('svs_projects_v1') || '[]'); } catch (e) { return []; } };
      const pre = JSON.parse(sessionStorage.getItem('svs_img4k_prefill') || 'null'); sessionStorage.removeItem('svs_img4k_prefill');
      if (pre) { if (pre.prompt) $id('t4-p').value = pre.prompt; if (pre.ratio && K.TARGET[pre.ratio]) $id('t4-r').value = pre.ratio; }
      $id('t4-proj').innerHTML = '<option value="new">➕ नया फ़ोटो-वीडियो प्रोजेक्ट</option>' + projs().map(p => `<option value="${esc(p.id)}" ${pre && pre.pid === p.id ? 'selected' : ''}>${esc(p.title)} (${esc(p.ratio || '')})</option>`).join('');
      if (!pre || !pre.pid) { const l = projs(); if (l[0]) $id('t4-proj').value = l[0].id; }
      const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      const toJpeg = c => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('इमेज सेव नहीं हुई (मेमोरी कम?)')), 'image/jpeg', 0.92));
      async function finish(blob, meta) { // any image → 4K canvas → IndexedDB + library card
        const [W, H] = K.TARGET[meta.ratio]; let bm = await createImageBitmap(blob);
        if (meta.src === 'pollinations') { const c = mk(bm.width, Math.round(bm.height * 0.95)); c.getContext('2d').drawImage(bm, 0, 0); bm = c; } // free images can carry a mark at the bottom
        const big = meta.big === false ? null : K.upscale(bm, W, H, mk);
        const out = big ? await toJpeg(big) : blob;
        const id = await S.addAsset(out, { name: (meta.src === 'upload' ? 'आपकी फ़ोटो' : K.LABEL) + ': ' + (meta.prompt || '').slice(0, 40), kind: 'image' });
        const it = K.libAdd(ls, { assetId: id, prompt: meta.prompt || '', style: meta.style || '', kind: meta.kind || 'char', ratio: meta.ratio, src: meta.src, model: meta.model || '', w: big ? W : bm.width, h: big ? H : bm.height, at: Date.now() });
        drawLib(); return it;
      }
      async function toEnglish(t) {
        if (!K.hasHindi(t) || !(AI.ready().gemini || AI.ready().groq)) return t;
        try { const j = await Promise.race([AI.json(`Rewrite this Hindi image request as one short, vivid English image prompt (max 60 words). Keep every detail; do not add real or famous people. Reply as JSON {"en":"..."}.\n${t}`), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 25000))]); return (j && j.en) || t; } catch (e) { return t; }
      }
      let models = null;
      $id('t4-go').onclick = async () => {
        const text = $id('t4-p').value.trim(); if (!text) return $id('t4-p').focus();
        const style = $id('t4-s').value, kind = $id('t4-k').value, ratio = $id('t4-r').value, eng = $id('t4-e').value, key = (AI.get().gem || '').trim();
        const b = $id('t4-go'); b.disabled = true;
        try {
          say('✍️ प्रॉम्प्ट तैयार हो रहा है…'); const en = await toEnglish(text), prompt = K.buildPrompt(en, style, kind);
          let blob = null, src = '', model = '', why = '';
          if (eng !== 'pol' && key) {
            try { if (!models) { say('🔎 आपकी key के इमेज मॉडल खोजे जा रहे हैं…'); models = await K.geminiImageModels(key); } } catch (e) { why = e.message; models = []; }
            for (const m of (models || []).slice(0, 4)) {
              say(`🎨 Gemini (${esc(m.name)}) से बन रही है…`);
              try { blob = await K.geminiImage(key, m, prompt, ratio); src = 'gemini'; model = m.name; break; }
              catch (e) { why = e.status === 429 ? 'Gemini की मुफ़्त सीमा पूरी' : e.status === 403 || e.status === 400 ? 'यह मॉडल आपकी key पर नहीं चलता' : e.message; console.warn(e, e.body); }
            }
            if (!blob && !(models || []).length && !why) why = 'आपकी key पर कोई इमेज मॉडल नहीं मिला';
          } else if (eng === 'gem') why = 'पहले ⚙️ सेटिंग में Gemini key डालें';
          if (!blob && eng !== 'gem') {
            say(`${why ? '⚠️ ' + esc(why) + ' — ' : ''}🆓 Pollinations से बन रही है…`);
            const [w, h] = ratio === '9:16' ? [1080, 1920] : [1920, 1080];
            blob = await IMG.request({ prompt, width: w, height: h, label: text.slice(0, 20) }); src = 'pollinations';
          }
          if (!blob) throw new Error(why || 'इमेज नहीं बनी');
          say('🔍 4K में बड़ी की जा रही है (step-wise + हल्का शार्पन)…');
          await finish(blob, { prompt: text, style, kind, ratio, src, model });
          say(`✅ बन गई — ${src === 'gemini' ? 'Gemini · ' + esc(model) : 'Pollinations'} · ${esc(K.LABEL)}। नीचे "इस्तेमाल करें" दबाएँ।`);
        } catch (e) { say('❌ ' + esc(e.message || e) + ' — थोड़ी देर बाद फिर दबाएँ।'); }
        b.disabled = false;
      };
      $id('t4-up').onchange = async e => {
        const f = e.target.files[0]; if (!f) return; say('⏳ फ़ोटो तैयार हो रही है…');
        try { const bm = await createImageBitmap(f), ratio = bm.width >= bm.height ? '16:9' : '9:16';
          await finish(f, { prompt: f.name, ratio, src: 'upload', big: $id('t4-big').checked, kind: 'char' }); say('✅ आपकी फ़ोटो जुड़ गई।');
        } catch (er) { say('❌ ' + esc(er.message)); }
        e.target.value = '';
      };
      function use(it, as) {
        let pid = $id('t4-proj').value;
        if (pid === 'new' || !projs().some(p => p.id === pid)) {
          const p = { id: Date.now().toString(36), title: '📸 ' + (it.prompt || 'फ़ोटो वीडियो').slice(0, 40), type: 'other', minutes: 1, ratio: it.ratio || '16:9', idea: it.prompt || '', audience: 'परिवार', status: 'ड्राफ़्ट', created: new Date().toISOString(), script: null, step: 'editor' };
          putP(p); pid = p.id;
        }
        K.setPending(sessionStorage, { pid, assetId: it.assetId, as, name: (it.prompt || 'फ़ोटो किरदार').slice(0, 24), ratio: it.ratio });
        location.hash = `#p/${pid}/editor`;
      }
      async function drawLib() {
        const l = K.lib(ls), box = $id('t4-res'); if (!box) return;
        box.innerHTML = l.length ? '<h3>🗂️ आपकी 4K इमेज</h3>' + l.map((it, i) => `<figure data-i="${i}"><img alt="${esc(it.prompt)}" loading="lazy"><figcaption><span>${esc((it.prompt || '').slice(0, 60))}<br><small>${it.src === 'upload' ? 'आपकी फ़ोटो' : esc(K.LABEL)} · ${it.w}×${it.h}${it.model ? ' · ' + esc(it.model) : it.src === 'pollinations' ? ' · Pollinations' : ''}</small></span>
          <span class="row"><button data-u="bg">🏞️ बैकग्राउंड</button>${globalThis.SVSPhoto ? '<button data-u="photo">📸 फ़ोटो किरदार</button>' : ''}<button data-dl>⬇️</button><button data-rm aria-label="हटाएँ">🗑️</button></span></figcaption></figure>`).join('') : '<p class="hint">अभी कोई 4K इमेज नहीं।</p>';
        box.querySelectorAll('figure').forEach(async fig => {
          const it = l[+fig.dataset.i], a = await S.getAsset(it.assetId); if (!a) { fig.remove(); return; }
          const u = URL.createObjectURL(a.blob); fig.querySelector('img').src = u;
          fig.querySelectorAll('[data-u]').forEach(b => b.onclick = () => use(it, b.dataset.u));
          fig.querySelector('[data-dl]').onclick = () => dl(`svs-4k-${it.w}x${it.h}.jpg`, a.blob);
          fig.querySelector('[data-rm]').onclick = () => { if (confirm('यह इमेज सूची से हटाएँ?')) { K.libDel(ls, it.assetId); drawLib(); } };
        });
      }
      drawLib();
    },
    // 🎙️ आवाज़
    voice(el) {
      el.innerHTML = head('🎙️ आवाज़ बनाएँ', 'हिंदी टेक्स्ट से आवाज़ — 🟣 Smart Awaaz (smartawaaz.me), बैकअप Edge-TTS। MP3/WAV डाउनलोड करें।', 'voice') + `
        <label>टेक्स्ट<textarea id="tv-t" rows="5" maxlength="5000" placeholder="एक गाँव में रामू नाम का किसान रहता था…"></textarea></label>
        <div class="grid2"><label>आवाज़<select id="tv-v">${Object.entries(TT.PRESETS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join('')}${TT.GEMINI.filter((g, i) => i % 3 === 0).map(([id, nm, g, mood]) => `<option value="g:${id}">⭐ ${esc(nm)} (${g === 'F' ? 'महिला' : 'पुरुष'}, ${esc(mood)})</option>`).join('')}</select></label>
        <label>रफ़्तार (सिर्फ़ सामान्य आवाज़)<select id="tv-r"><option value="-15%">धीमी</option><option value="+0%" selected>सामान्य</option><option value="+15%">तेज़</option></select></label></div>
        <button id="tv-go" class="primary">🔈 आवाज़ बनाएँ</button><p id="tv-o" class="hint" role="status" aria-live="polite"></p><div id="tv-res"></div>`;
      $id('tv-go').onclick = async () => {
        const t = $id('tv-t').value.trim(); if (!t) return $id('tv-t').focus();
        const v = $id('tv-v').value, voice = v.startsWith('g:') ? { name: v.slice(2), engine: 'gemini' } : { ...TT.PRESETS[v] };
        if (!v.startsWith('g:')) voice.rate = $id('tv-r').value;
        const eng = AI.get().ttsEngine || 'smart';
        if (eng === 'upload') { $id('tv-o').innerHTML = '📤 आपने सेटिंग में सिर्फ़ अपनी MP3 चुना है, इसलिए टेक्स्ट किसी सर्वर पर नहीं भेजा गया। आवाज़ बनाने के लिए <a href="#settings">⚙️ सेटिंग</a> में Smart Awaaz/Edge चुनें।'; return; }
        $id('tv-go').disabled = true; $id('tv-o').textContent = '⏳ आवाज़ बन रही है…';
        try { const r = await TT.synth(t, voice, { engine: eng, workerUrl: (AI.get().ttsUrl || '').trim() });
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
          if (!r || !String(r.story || '').trim()) throw new Error('AI से कहानी नहीं मिली — फिर कोशिश करें');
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
          const arr = v => Array.isArray(v) ? v.map(String) : String(v || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean);
          r.titles = arr(r.titles); r.tags = arr(r.tags); r.hashtags = arr(r.hashtags);
          if (!r.titles.length && !String(r.description || '').trim()) throw new Error('AI से SEO नहीं मिला — फिर कोशिश करें');
          while (r.tags.join(', ').length > 500 && r.tags.length) r.tags.pop();
          const tags = r.tags.join(', '), hs = r.hashtags.join(' ');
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
        let fs = 128; x.font = `900 ${fs}px ${fam}`; while (x.measureText(t).width > W * 0.6 && fs > 24) { fs -= 6; x.font = `900 ${fs}px ${fam}`; }
        x.lineJoin = 'round'; x.textBaseline = 'top'; x.lineWidth = fs * 0.16; x.strokeStyle = '#111'; x.strokeText(t, 48, 60); x.fillStyle = $id('th-col').value; x.fillText(t, 48, 60);
        if (s) { let ss = 46; x.font = `800 ${ss}px ${fam}`; while (x.measureText(s).width > W * 0.62 && ss > 20) { ss -= 4; x.font = `800 ${ss}px ${fam}`; } const w = Math.min(W - 80, x.measureText(s).width + 40); x.fillStyle = $id('th-bar').value; x.beginPath(); x.roundRect ? x.roundRect(40, 80 + fs, w, 70, 16) : x.rect(40, 80 + fs, w, 70); x.fill(); x.fillStyle = '#fff'; x.fillText(s, 60, 90 + fs); }
      };
      el.querySelectorAll('.th-f input, .th-f select').forEach(i => i.oninput = draw);
      $id('th-dl').onclick = () => $id('th-c').toBlob(b => dl('svs-thumbnail.png', b), 'image/png');
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); draw();
    },
  };
  function show(k) { const el = $id('page-tool'); (T[k] || T.image)(el); const titles = { img4k: '🖼️ 4K इमेज', image: '🖼️ इमेज', voice: '🎙️ आवाज़', story: '📖 कहानी लेखक', seo: '🔎 SEO लेखक', thumb: '🖌️ थंबनेल' }; $id('title').textContent = titles[k] || '🧰 टूल'; }
  return { show };
})();
