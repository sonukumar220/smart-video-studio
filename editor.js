// Smart Video Studio – Step 3: Scene Editor (🎬 एडिटर टैब). Uses render.js, timeline.js, store.js, ai.js (IMG)
const Editor = (() => {
  const R = SVSRender, S = SVSStore, TL = SVSTimeline, PU = SVSPuppet, LS = SVSLip, BGK = SVSBg, TT = SVSTTS, PR = globalThis.SVSProps;
  const ACT = globalThis.SVSActor; // 🧑 Actor बिल्डर (actor.js)
  const AUTO = globalThis.SVSAuto; // script words → animals / props / place (autoscene.js)
  const REPO = 'sonukumar220/smart-video-studio';
  let pid = null, doc = null, si = 0, t = 0, sel = null, root = null, cv = null, ctx = null, tl = null;
  let playing = false, playMode = 'scene', speed = 1, autoKey = false, hist = new S.History(), saveTimer = null, lastSnap = 0;
  let actx = null, sources = [], playStartWall = 0, playStartT = 0, projOffset = 0;
  const displaySeconds = value => +Number(value).toFixed(3);
  const SPEEDS = [0.5, 1, 1.5, 2];
  // 🔍 background search words (Hindi + Hinglish + English) by key fragment
  const BG_WORDS = { village: 'गाँव गांव gaon village dehat', teashop: 'चाय ढाबा tea dhaba shop', haunted: 'भूत हवेली डरावना horror ghost bhoot', night: 'रात अँधेरा अंधेरा night raat dark', forest: 'जंगल वन पेड़ jungle forest', jungle: 'जंगल वन पेड़ jungle forest',
    school: 'स्कूल कक्षा क्लास पढ़ाई school class padhai', classroom: 'स्कूल कक्षा क्लास school class', home: 'घर कमरा ghar room home', kitchen: 'रसोई खाना kitchen rasoi', temple: 'मंदिर पूजा भगवान mandir temple puja', mandir: 'मंदिर पूजा भगवान mandir temple puja',
    road: 'सड़क रास्ता road sadak', street: 'गली सड़क सब्ज़ी ठेला street gali', aangan: 'आँगन आंगन घर aangan courtyard', khet: 'खेत किसान फसल khet farm field kisan', bazaar: 'बाज़ार बाजार दुकान मंडी market bazar bazaar', ghat: 'नदी घाट पानी नाव river ghat nadi',
    city: 'शहर सड़क city shahar town', station: 'स्टेशन रेल ट्रेन station train rail', hospital: 'अस्पताल डॉक्टर hospital doctor', police: 'पुलिस थाना police thana', mahal: 'महल राजा रानी palace raja king', pahad: 'पहाड़ पर्वत mountain pahad hill',
    beach: 'समुद्र तट beach sea samundar', living: 'बैठक घर लिविंग living room ghar', bedroom: 'बेडरूम सोना कमरा bedroom', dukaan: 'दुकान किराना shop dukan kirana', office: 'दफ़्तर ऑफ़िस office daftar', park: 'पार्क बगीचा park garden',
    registan: 'रेगिस्तान रेत ऊँट desert registan', barf: 'बर्फ़ बर्फ सर्दी ठंड snow barf winter', baarish: 'बारिश बरसात rain barish monsoon', shaadi: 'शादी विवाह पंडाल wedding shaadi', raat: 'रात night raat' };
  const bgHay = (BG, k) => [k.replace(/_/g, ' '), BG.KINDS[k], BG.GENRE_TERMS?.[k]||'', ...Object.keys(BG_WORDS).filter(w => k.includes(w)).map(w => BG_WORDS[w])].join(' ').toLowerCase().split(/[\s(),:/+·-]+/).filter(Boolean);
  const bgMatch = (BG, k, q) => { const ws = bgHay(BG, k); return q.split(/\s+/).filter(Boolean).every(w => ws.some(x => x.startsWith(w))); };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const q = s => root.querySelector(s);
  const scene = () => doc && doc.scenes[si];
  const layer = id => scene()?.layers.find(l => l.id === id);
  const isV = () => doc.ratio === '9:16', isSq = () => doc.ratio === '1:1';
  const PROP_ACTIONS = [['none', '— कोई एक्शन नहीं'], ['jump', '🤸 उछलना'], ['shiver', '📳 काँपना'], ['walk', '↕️ हिलते हुए'], ['talk', '💓 धड़कना']];
  const TODS = [['', '☀️ दिन (जैसा है)'], ['evening', '🌇 शाम'], ['night', '🌙 रात']];
  let propSwap = null, propCat = 'all', propQ = '', bgCat = 'all', bgQ = '';
  const ACTIONS = [['idle', '😮‍💨 साँस (खड़ा)'], ['walk', '🚶 चलना'], ['run', '🏃 दौड़ना'], ['sit', '🪑 बैठना'], ['talk', '🗣️ बोलना'], ['jump', '🤸 कूदना'], ['shiver', '😨 काँपना'], ['none', '— कुछ नहीं']];
  const EMO = [[/डर|भय|horror|scared|डरावन/i, 'scared'], [/खुश|हँस|हंस|मज़ा|happy|joy/i, 'happy'], [/दुख|उदास|रो|sad/i, 'sad'], [/गुस्स|क्रोध|angry/i, 'angry'], [/हैरान|चौंक|आश्चर्य|surpris/i, 'surprised']];
  const emoOf = txt => (EMO.find(([re]) => re.test(txt || '')) || [0, 'neutral'])[1];
  // dialogue lines: estimated timing until real voice exists (Hindi ≈ 13 characters/second)
  function estimateLines(sc) {
    let t = 0.4; (sc.lines || []).forEach(l => { l.start = +t.toFixed(2); l.dur = +R.clamp((l.text || '').length / 13 + 0.4, 1.2, 15).toFixed(2); t += l.dur + 0.3; });
    return t + 0.4;
  }
  function newCast(name, look) { const rig = (!look && COL?.roleByName(name)?.rig) || PU.autoSpec(name, look); return { id: S.uid(), name, look: look || '', assetId: null, rig, voice: rig.voice }; }

  // Use the detailed cast when the script explicitly names one of the built-in roles.
  async function dressCast(cast,scenes){
    if(!Palace)return;
    const roles=new Map([['राजा','king'],['महाराजा','elder'],['महारानी','queen'],['रानी','queen'],['माँ','mother'],['गाँव की माँ','mother'],['बेटा','boy'],['आरव','boy'],['बेटी','girl'],['तारा','girl']]);
    await Promise.all(cast.map(async c=>{
      const k=roles.get(c.name);
      if(!k||c.assetId||c.look||c.rig?.atlas)return;
      try{
        const res=await fetch(Palace.file(k));if(!res.ok)return;
        const id=await S.addAsset(await res.blob(),{name:Palace.file(k)});
        if(!await S.imgAsync(id))return;
        c.assetId=id;c.rig=Palace.actor(k).rig;c.useImage=false;
        for(const sc of scenes)for(const l of sc.layers)if(l.castId===c.id&&l.kind==='char'){l.useRig=true;l.yaw=0}
      }catch{ /* Vector cast works offline. */ }
    }));
  }
  // ---------- doc building ----------
  function charLayer(castId, name, x, i) {
    return { id: S.uid(), kind: 'char', castId, name, start: 0, dur: 0, action: 'idle', flip: false, fadeIn: 0, fadeOut: 0, locked: false, hidden: false,
      keys: [{ t: 0, x, y: 0.95, s: isV() ? 0.36 : isSq() ? 0.52 : 0.6 }] };
  }
  function textLayer(text, dur) {
    return { id: S.uid(), kind: 'text', name: 'सबटाइटल', text, start: 0, dur, action: 'none', fadeIn: 0, fadeOut: 0, keys: [{ t: 0, x: 0.5, y: 0.88, s: isV() ? 0.032 : isSq() ? 0.04 : 0.05 }] };
  }
  function bgLayer(proc, dur, prompt) { return { id: S.uid(), kind: 'bg', name: 'बैकग्राउंड', proc, prompt: prompt || '', start: 0, dur, locked: true, kenburns: false, keys: [] }; }
  function newScene(o = {}) {
    const dur = o.dur || 8;
    const sc = { id: S.uid(), name: o.name || 'सीन', dur, text: o.text || '', location: o.location || '', prompt: o.prompt || '', style: o.style || 'village',
      fx: o.fx || { dark: false, vignette: false, flicker: false, fog: false }, voice: null, music: null, layers: [bgLayer(o.proc || 'village', dur, o.prompt)] };
    return sc;
  }
  function fitLayers(sc) { sc.layers.forEach(L => { if (!L.dur || L.start + L.dur > sc.dur) { L.start = Math.min(L.start, sc.dur - 0.2); L.dur = sc.dur - L.start; } }); }

  const camFromScript = c => R.camFromScript(c);
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function buildFromScript(p) {
    const d = { v: 1, ratio: p.ratio || '16:9', cast: [], media: [], scenes: [], styleDefault: p.type === 'cartoon' ? 'village' : 'kids', charStyle: p.charStyle || 'desi2d' };
    doc = d;
    if(p.seed && !p.script){
      const seed=p.seed;
      if(seed.kind==='story'&&p.idea?.trim()){
        const built=storyScenes(p.idea,seed.bg,true);
        if(built.scenes.length){Object.assign(d,built);return d}
      }
      const sc=newScene({name:'सीन 1',proc:seed.bg});
      sc.lines=[];d.scenes.push(sc);
      if(seed.kind==='actor'){
        const role=COL.human(seed.actorIndex),person=newCast(seed.name||role.name,'');
        person.rig=role.rig;person.voice=role.rig.voice;d.cast.push(person);
        const l=charLayer(person.id,person.name,.5);
        l.dur=sc.dur;l.keys[0].s=.67;sc.layers.push(l);
      }
      return d;
    }
    (p.script?.characters || []).forEach(c => d.cast.push(newCast(c.name, c.look)));
    const all = (p.script?.parts || []).flatMap(x => x.scenes || []);
    all.forEach((s, i) => {
      const loc = s.background || '', proc = R.procFor(loc + ' ' + (s.emotion || '') + ' ' + (s.image_prompt || ''), d.charStyle);
      const horror = proc === 'haunted' || /डर|horror/i.test(s.emotion || '');
      const sc = newScene({ name: 'सीन ' + (s.no || i + 1), dur: R.clamp(+s.duration_sec || 8, 2, 180), location: loc, prompt: s.image_prompt || loc,
        text: [s.narration, ...(s.dialogues || []).map(x => x.speaker + ': ' + x.text)].filter(Boolean).join('\n'), proc,
        style: horror ? 'horror' : d.styleDefault, fx: { dark: horror, vignette: horror, flicker: false, fog: horror } });
      sc.cam = camFromScript(s.camera);
      const names = [...(s.characters || [])]; (s.dialogues || []).forEach(x => { if (x.speaker && !names.includes(x.speaker) && !/कथावाचक|narrator|सूत्रधार/i.test(x.speaker)) names.push(x.speaker); });
      const expr = emoOf((s.emotion || '') + ' ' + (s.narration || ''));
      const castId = n => { let c = d.cast.find(c => c.name === n); if (!c) { c = newCast(n, ''); d.cast.push(c); } return c.id; };
      names.forEach((n, k) => {
        const L = charLayer(castId(n), n, (k + 1) / (names.length + 1)); L.action = 'idle'; L.expr = expr; if (k >= names.length / 2) L.flip = true;
        sc.layers.push(L);
      });
      if (AUTO) AUTO.decorate(sc, s, { uid: S.uid, ratio: d.ratio, castId, has: n => names.includes(n), cast: d.cast, charLayer: (cid, nm, x) => charLayer(cid, nm, x) }); // 🐾 animals + 🧺 props named in the scene
      sc.lines = [];
      if (s.narration) sc.lines.push({ id: S.uid(), castId: null, speaker: 'कथावाचक', text: s.narration });
      (s.dialogues || []).forEach(x => { if (x.text) sc.lines.push({ id: S.uid(), castId: names.includes(x.speaker) ? castId(x.speaker) : null, speaker: x.speaker || '', text: x.text }); });
      const need = estimateLines(sc); if (need > sc.dur) { sc.dur = +need.toFixed(1); sc.layers.forEach(L => L.dur = sc.dur); }
      fitLayers(sc); d.scenes.push(sc);
    });
    if (!d.scenes.length) d.scenes.push(p.emptyStage?{...newScene({name:'सीन 1'}),lines:[]}:template('village'));
    return d;
  }

  const TEMPLATES = {
    village: { name: '🌞 गाँव का दिन', proc: 'village', style: 'village', prompt: 'Indian village in daytime, mud huts, big neem tree, small tea stall with sign, dirt road, blue sky, wide shot, no people',
      fx: {}, text: 'एक सुबह गाँव में…' },
    haunted: { name: '🏚️ भूतिया हवेली (रात)', proc: 'haunted', style: 'horror', prompt: 'old abandoned haunted haveli mansion at night, full moon, dead tree, fog, glowing windows, wide shot, no people',
      fx: { dark: false, vignette: true, flicker: true, fog: true }, text: 'उस रात हवेली से अजीब आवाज़ें आ रही थीं…' },
    school: { name: '🏫 स्कूल की कक्षा', proc: 'school', style: 'kids', prompt: 'Indian village school classroom, green chalkboard with Hindi letters, wooden benches, windows with sunlight, wide shot, no people',
      fx: {}, text: 'मास्टर जी ने कक्षा में प्रवेश किया।' },
    teashop: { name: '☕ चाय की दुकान', proc: 'teashop', style: 'village', prompt: 'Indian village tea stall', fx: {}, text: 'चाय की दुकान पर सुबह-सुबह भीड़ थी।' },
    home: { name: '🏠 घर के अंदर', proc: 'home', style: 'village', prompt: 'inside a village home', fx: {}, text: 'घर में माँ खाना बना रही थी।' },
    temple: { name: '🛕 मंदिर', proc: 'temple', style: 'village', prompt: 'small Indian village temple at sunrise', fx: {}, text: 'मंदिर में घंटी बजी।' },
    road: { name: '🛣️ गाँव की सड़क', proc: 'road', style: 'village', prompt: 'village road', fx: {}, text: 'सड़क पर एक बैलगाड़ी जा रही थी।' },
    forest_night: { name: '🌲 रात का जंगल', proc: 'forest_night', style: 'horror', prompt: 'dark forest at night', fx: { vignette: true, fog: true }, text: 'जंगल में सन्नाटा था…' },
  };
  function template(k) {
    const T = TEMPLATES[k], sc = newScene({ name: T.name.replace(/^\S+\s/, ''), dur: 8, proc: T.proc, prompt: T.prompt, style: T.style, fx: { dark: false, vignette: false, flicker: false, fog: false, ...T.fx } });
    sc.lines = [{ id: S.uid(), castId: null, speaker: 'कथावाचक', text: T.text }]; estimateLines(sc); fitLayers(sc); return sc;
  }

  // ---------- history / save ----------
  function before() { hist.push(JSON.stringify(doc)); }
  function changed(noTl, immediate=false) { syncAspect(); if(curPanel==='layers')panel('layers',true); if(curPanel==='motion'&&q('.mv')&&q('[data-actor]')?.value!==sel)panel('motion',true); if (curPanel === 'director' && !q('.ed-panel').hidden) panel('director',true); draw(); if (!noTl) tl.render(); drawProps(); drawTabs(); scheduleSave(immediate); }
  let saveRevision=0;
  function scheduleSave(immediate=false) {
    clearTimeout(saveTimer);
    q('.ed-saved').textContent = '…';
    const owner=pid,project=doc,revision=++saveRevision;
    const current=()=>owner===pid&&project===doc&&revision===saveRevision;
    const persist=async () => {
      try{
        await S.saveDoc(owner,project);
        if(!current())return;
        saveTimer=null;
        if(Date.now()-lastSnap>120000){lastSnap=Date.now();await S.snapshot(pid,doc,'ऑटो');}
        if(current())q('.ed-saved').textContent='✓ सेव';
      }catch(err){
        if(current()){saveTimer=null;q('.ed-saved').textContent='⚠️ सेव नहीं हुआ — जगह जाँचें, JSON बैकअप डाउनलोड करें।';}
      }
    };
    if(immediate===true){saveTimer=null;void persist();}
    else saveTimer=setTimeout(persist,700);
  }
  function undo() { const s = hist.undo(JSON.stringify(doc)); if (s) { doc = JSON.parse(s); si = Math.min(si, doc.scenes.length - 1); changed(); if(curPanel==='motion'||curPanel==='scene')panel(curPanel,true); } }
  function redo() { const s = hist.redo(JSON.stringify(doc)); if (s) { doc = JSON.parse(s); si = Math.min(si, doc.scenes.length - 1); changed(); if(curPanel==='motion'||curPanel==='scene')panel(curPanel,true); } }

  // ---------- drawing ----------
  function castOf(L) { return L.castId ? doc.cast.find(c => c.id === L.castId) : null; }
  function getImg(L) { if (L.kind === 'char') { const c = castOf(L); return S.img(c?.assetId || L.assetId); } return S.img(L.assetId); }
  const getName = L => castOf(L)?.name || L.name;
  // vector (4K) character spec for a layer; AI photo only when the user chose it
  function getSpec(L) {
    const c = castOf(L); if (!c) return null;
    if (c.useImage && c.assetId) return null;
    if (!c.rig) { if (c.assetId && c.useImage !== false) return null; c.rig = PU.autoSpec(c.name, c.look); c.voice = c.voice || c.rig.voice; }
    return c.rig;
  }
  function draw() {
    if (!ctx || !scene()) return;
    const mode=q('[data-a="volume"]');
    if(mode && mode.dataset.style!==doc.charStyle){
      mode.dataset.style=doc.charStyle;
      mode.textContent=doc.charStyle==='volume'?'3D चालू':'3D लगाएँ';
      mode.setAttribute('aria-pressed',String(doc.charStyle==='volume'));
    }
    const o = { getImg, getName, getSpec, subtitles: doc.subtitles !== false, selected: playing ? null : sel, charStyle: doc.charStyle || '', look: doc.look || '' };
    if (playing && si > 0 && scene().trans?.type && scene().trans.type !== 'none' && t < (+scene().trans.dur || 0.6)) { // show the transition while playing
      const sl = doc.scenes.slice(si - 1, si + 1); R.drawFrame(ctx, sl, [0, R.sceneLength(sl[0])], R.sceneLength(sl[0]) + t, o, mkCanvas);
    } else R.drawScene(ctx, scene(), t, o);
    q('.ed-time').textContent = t.toFixed(1) + ' / ' + R.sceneLength(scene()).toFixed(1) + 's';
    tl && tl.setPlayhead(t);
    if(curPanel==='motion'&&!q('.ed-panel').hidden)q('.ed-panel').motionUpdate?.();
  }
  function seek(nt) { t = R.clamp(nt, 0, R.sceneLength(scene())); if (playing) restartAudio(); draw(); drawProps(); if (curPanel === 'director') panel('director',true); }

  // ---------- UI ----------
  function mount(el) {
    root = el;
    el.innerHTML = `<div class="ed">
      <div class="ed-top">
        <button data-a="fs" title="पूरी स्क्रीन">⛶</button><button data-a="volume">3D</button><button class="sv-open" data-p="collection">▦ लाइब्रेरी</button><button class="mv-button" data-p="motion">मूवमेंट</button><button data-p="director">🎬 निर्देशन</button><button data-p="scene">⚙️ सीन</button><button data-p="history">🕘 हिस्ट्री</button>
        <button data-a="save">💾 सेव</button><span class="ed-saved"></span><button data-p="frames">🎞️ सीन सूची</button><button data-p="download" class="hot">⬇️ डाउनलोड</button>
      </div>
      <div class="stage-dock" aria-label="स्टेज के टूल">
        <button data-shelf="actors">पात्र</button><button data-shelf="animals">जीव</button>
        <button data-shelf="places">बैकग्राउंड</button><button data-shelf="props">सामान</button>
        <button data-p="media">मेरी फ़ाइलें</button><button data-p="lines">संवाद</button>
        <button data-p="fx">इफ़ेक्ट</button><button data-p="director">कैमरा</button>
        <button data-layers>लेयर</button><button data-still>फ़्रेम PNG</button>
        <select data-aspect aria-label="वीडियो अनुपात"><option>16:9</option><option>9:16</option><option>1:1</option></select>
        <select aria-label="प्रीव्यू क्वालिटी" data-preview-size><option value="1">सामान्य</option><option value=".5">हल्का</option><option value="1.5">शार्प</option></select>
      </div>
      <div class="ed-stage"><canvas></canvas><div class="ed-q"></div></div>
      <div class="ed-bar">
        <button data-a="prev">⏮</button><button data-a="play" class="big">▶</button><button data-a="playall" title="पूरा प्रोजेक्ट चलाएँ">🎬</button><button data-a="next">⏭</button>
        <button data-a="speed">1x</button><button data-a="zout">🔍−</button><button data-a="zin">🔍+</button><button data-a="reset">↺</button><span class="ed-time"></span>
      </div>
 <div class="ed-bar ed-bar2">
        <button data-a="dup" title="डुप्लिकेट">⧉</button><button data-a="cut" title="प्लेहेड पर काटें">✂️</button><button data-p="media" title="जोड़ें">➕</button>
        <button data-a="undo">↶</button><button data-a="redo">↷</button><button data-a="smaller">➖</button><button data-a="bigger">➕</button>
        <button data-a="autokey" title="ऑटो कीफ़्रेम">🔑</button><button data-a="del" title="हटाएँ">🗑️</button>
      </div>
      <div class="ed-props"></div>
      <div class="ed-projectnav"></div><div class="ed-scenes"></div>
      <div class="ed-tl"></div>
      <div class="ed-panel" hidden></div>
      <div class="ed-tools">
        <button data-p="help">📘<small>मदद</small></button><button data-p="cast">🧑<small>कैरेक्टर</small></button><button data-p="lines">🗣️<small>डायलॉग</small></button><button data-p="media">🖼️<small>मीडिया</small></button><button data-p="props">🧺<small>➕ सामान</small></button><button data-p="bgpick">🏞️<small>बैकग्राउंड</small></button>
        <button data-p="templates">🧩<small>टेम्पलेट</small></button><button data-p="imagegen">✨<small>इमेज AI</small></button><button data-p="audio">🎵<small>ऑडियो</small></button>
        <button data-p="fx">👻<small>इफ़ेक्ट</small></button><button data-a="addtext">🔤<small>टेक्स्ट</small></button><button data-p="videogen">🎥<small>वीडियो AI</small></button>
      </div></div>`;
    cv = q('canvas'); ctx = cv.getContext('2d');
    tl = TL.create(q('.ed-tl'), { scene, time: () => t, seek, select: (id, fromTl) => { sel = id; if(curPanel==='motion'&&layer(id)?.kind==='char')panel('motion',true);draw(); drawProps(); if (curPanel === 'director') panel('director', true); if (!fromTl) tl.render(); }, selected: () => sel, before, changed: () => changed(), live: draw });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b.dataset.a));
    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => panel(b.dataset.p));
    el.querySelectorAll('[data-shelf]').forEach(b=>b.onclick=()=>{
      Object.assign(shelf,{type:b.dataset.shelf,group:'',page:0,query:'',stars:false});panel('collection',true);
    });
    q('[data-still]').onclick=e=>snapshot4k(e.currentTarget,false);
    q('[data-layers]').onclick=()=>panel('layers',true);
    q('[data-aspect]').onchange=e=>{stop();before();doc.ratio=e.target.value;changed()};
    q('[data-preview-size]').onchange=()=>{resizePreview();draw()};
    bindCanvas();
    S.onLoaded = () => draw();
    IMG.onStatus = s => { const e = root && q('.ed-q'); if (e) { e.textContent = s; e.hidden = !s; } };
  }

  function syncAspect(){
    const picker=q('[data-aspect]');
    if(picker.dataset.active===doc.ratio)return;
    picker.value=picker.dataset.active=doc.ratio;
    resizePreview();
    q('.ed').classList.toggle('vert',isV());q('.ed').classList.toggle('sq',isSq());
    const p=getP(pid);
    if(p&&p.ratio!==doc.ratio){
      putP({...p,ratio:doc.ratio});
      const meta=document.getElementById('d-meta');
      if(meta)meta.textContent=meta.textContent.replace(p.ratio,doc.ratio);
    }
  }
  function resizePreview(){
    const scale=+q('[data-preview-size]').value;
    cv.width=(isV()?540:isSq()?720:960)*scale;
    cv.height=(isV()?960:isSq()?720:540)*scale;
  }
  let mode = 'editor';
  async function open(projectId, el, m) {
    m = m || 'editor';
    if (root && el.contains(root.querySelector('.ed')) && pid === projectId && doc) { setMode(m); usePending(); return; }
    stop();
    if (!root || !el.contains(root.querySelector('.ed'))) mount(el);
    if(pid&&doc&&saveTimer){clearTimeout(saveTimer);saveTimer=null;await S.saveDoc(pid,doc)}
    pid = projectId; si = 0; t = 0; sel = null; hist.clear();
    const p = getP(pid);
    const saved = await S.loadDoc(projectId);
    if(pid!==projectId)return;
    doc=saved;
    if (!doc) { doc = buildFromScript(p);
      const active=doc;
      if(p.seed?.kind!=='actor'&&active.charStyle==='volume')await dressCast(active.cast,active.scenes);
      if(pid!==projectId||doc!==active)return;
      if(p.movieAuto&&p.script?.parts?.every(q=>q.scenes?.length)){
        active.subtitles=true
        active.expectedScenes=active.scenes.length
        const chapters=p.script.parts.flatMap((q,i)=>q.scenes.map(()=>i))
        active.cast.forEach((c,i)=>{
          const info=p.script.characters?.find(a=>a.name===c.name)
          const female=/महिला|लड़की/.test(info?.gender||'')||c.rig?.fem
          c.voice={...TT.PRESETS[female?'woman':'man'],pitch:((i%7)-3)*4+'Hz'}
        })
        active.scenes.forEach((s,i)=>{s.chapter=chapters[i];MovieTools.direct(s,i)})
        if(p.movieMusic)try{await film.music(active,true)}catch(err){active.musicPending=true}
        if(pid!==projectId||doc!==active)return
      }
      await S.saveDoc(pid, doc); await S.snapshot(pid, doc, 'शुरुआत'); }
    // Resolve the first scene's portrait sheets before its first paint.
    const opened=doc;
    const models=new Set((doc.cast||[]).map(c=>c.rig?.preset).filter(k=>['moti_v1','kesar_v1','tara_v1','sheru_v1'].includes(k)));
    if(models.size){
      try{await Promise.all([...models].map(k=>globalThis.SVSKesar.load(k)))}
      catch{
        if(pid===projectId&&doc===opened){
          doc=null;
          alert('3D मॉडल नहीं खुला। इंटरनेट जाँचकर प्रोजेक्ट दोबारा खोलें।');
          go('home');
        }
        return;
      }
      if(pid!==projectId||doc!==opened)return;
    }
    const premiumModels=new Set((doc.cast||[]).map(c=>+c.rig?.acc?.premium3dId).filter(n=>Number.isInteger(n)&&n>=1&&n<=2000));
    if(premiumModels.size){
      try{await Promise.all([...premiumModels].map(k=>globalThis.SVSPremiumHuman.load(k)))}
      catch{if(pid===projectId&&doc===opened){doc=null;alert('असली 3D मॉडल नहीं खुला। इंटरनेट जाँचें।');go('home')}return}
      if(pid!==projectId||doc!==opened)return;
    }
    const visible=new Set(doc.scenes[0]?.layers?.map(l=>l.castId));
    const portraits=new Set((doc.cast||[]).filter(c=>visible.has(c.id)&&c.rig?.atlas&&c.assetId).map(c=>c.assetId));
    await Promise.all([...portraits].slice(0,32).map(id=>S.imgAsync(id).catch(()=>null)));
    if(pid!==projectId||doc!==opened)return;
    doc.ratio = p.ratio || doc.ratio;
    resizePreview();
    root.querySelector('.ed').classList.toggle('vert', isV()); root.querySelector('.ed').classList.toggle('sq', isSq());
    q('.ed-saved').textContent = '✓ सेव';
    q('.ed-panel').hidden = true; curPanel = null;
    changed();
    setMode(m);
    usePending();
  }
  // 🖼️ 4K इमेज स्टूडियो → "इस्तेमाल करें" (sessionStorage hand-off): background of the current scene or a 📸 फ़ोटो किरदार
  function usePending() {
    const K = globalThis.SVSImg4K, p = K && K.takePending(sessionStorage, pid); if (!p || !doc) return;
    const sc = scene(); before();
    if (!doc.media.some(m => m.assetId === p.assetId)) doc.media.push({ id: S.uid(), assetId: p.assetId, kind: 'image', name: p.name || '4K इमेज' });
    if (p.as === 'photo' && globalThis.SVSPhoto) { addPhotoChar(p.assetId, p.name); return; }
    let b = sc.layers.find(l => l.kind === 'bg'); if (!b) { b = bgLayer('village', sc.dur); sc.layers.unshift(b); }
    b.assetId = p.assetId; b.illus = false; changed();
  }
  // 📸 फ़ोटो किरदार: a cast entry (so dialogue lines + voice + lip-sync work) and a 'photo' layer in the current scene
  let faceId = null;
  async function addPhotoChar(assetId, name, cast) {
    const PH = globalThis.SVSPhoto, sc = scene(); if (!PH || !assetId) return;
    const img = await S.imgAsync(assetId); const iw = img ? img.width : 16, ih = img ? img.height : 9;
    before();
    let c = cast; if (!c) { let nm = name || 'फ़ोटो किरदार', i = 2; while (doc.cast.some(x => x.name === nm)) nm = (name || 'फ़ोटो किरदार') + ' ' + i++;
      c = { id: S.uid(), name: nm, look: '', assetId, photo: true, useImage: true, voice: { name: 'hi-IN-MadhurNeural' } }; doc.cast.push(c); }
    const fr = (isV() ? 9 / 16 : isSq() ? 1 : 16 / 9), s0 = Math.max(1, +(fr / (iw / ih)).toFixed(3));
    const L = PH.layer(assetId, { id: S.uid(), castId: c.id, name: '📸 ' + c.name, start: +t.toFixed(2), dur: +(sc.dur - t).toFixed(2), iw, ih, s: s0, face: c.face, eyes: c.eyes, mouth: c.mouth });
    if (!c.face && img && window.FaceDetector) { try { const det = (await new FaceDetector({ fastMode: true, maxDetectedFaces: 1 }).detect(img))[0], f = PH.fromDetection(det, iw, ih); if (f) Object.assign(L, f); } catch (e) { console.warn('FaceDetector', e); } }
    const bi = sc.layers.findIndex(l => l.kind !== 'bg'); sc.layers.splice(bi < 0 ? sc.layers.length : bi, 0, L); // just above the background
    sel = L.id; faceId = L.id; changed(); panel('photoface', true);
  }
  // one editor, four views: 🧑 कैरेक्टर (cast), 🎬 एडिटर (editor), 🎙️ आवाज़ (voice), ⬇️ रेंडर (render)
  function startWorkspace(kind){
    if(kind==='actor'&&doc.cast.length){builderId=doc.cast[0].id;panel('builder',true)}
    if(kind==='stage'){premiumStart='3D पात्र';panel('premium',true)}
    if(kind==='story')panel('lines',true);
  }
  function setMode(m) {
    mode = m; stop(); const ed = root.querySelector('.ed'); ed.dataset.mode = m; ed.classList.remove('fs'); document.body.classList.remove('ed-lock');
    const P = { cast: 'cast', voice: 'lines', render: 'download' }[m];
    if (P) panel(P, true); else { q('.ed-panel').hidden = true; curPanel = null; }
    draw();
  }
  function drawTabs() {
    const el=q('.ed-scenes'),nav=q('.ed-projectnav'),n=doc.scenes.length,win=R.sceneWindow(n,si,24),info=R.timelineStarts(doc.scenes);
    nav.innerHTML=`<span>सीन ${si+1}/${n} · ${R.timecode(info.starts[si])} / ${R.timecode(info.total)}${info.total>R.MAX_PROJECT_SECONDS?' ⚠️ 5 घंटे से अधिक':''}</span><button data-window="-1" ${win.page===0?'disabled':''} aria-label="पिछले 24 सीन">‹</button><label>सीन <input type="number" data-scene-jump min="1" max="${n}" value="${si+1}" aria-label="सीन नंबर"></label><button data-jump-go>जाएँ</button><button data-window="1" ${win.page>=win.pages-1?'disabled':''} aria-label="अगले 24 सीन">›</button>`;
    const jump=()=>goScene(R.clamp(Math.floor(+nav.querySelector('[data-scene-jump]').value||1)-1,0,n-1));
    nav.querySelector('[data-jump-go]').onclick=jump;
    nav.querySelector('[data-scene-jump]').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();jump();}};
    nav.querySelectorAll('[data-window]').forEach(b=>b.onclick=()=>goScene(Math.max(0,win.first+(+b.dataset.window)*24)));
    el.innerHTML=doc.scenes.slice(win.first,win.last).map((sc,index)=>{const i=win.first+index;return `<button class="${i===si?'on':''}" data-i="${i}">${i+1}. ${esc(sc.name).slice(0,14)}</button>`;}).join('')+'<button data-add>＋</button>';
    el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>goScene(+b.dataset.i));
    el.querySelector('[data-add]').onclick=()=>{if(R.projectLength(doc)+8>R.MAX_PROJECT_SECONDS)return alert('5 घंटे की सीमा में पहले कोई सीन छोटा करें।');before();doc.scenes.splice(si+1,0,newScene({name:'नया सीन',proc:'village'}));goScene(si+1);changed();};
    const on=el.querySelector('.on');
    if(on&&el.scrollWidth>el.clientWidth)el.scrollLeft+=on.getBoundingClientRect().left-el.getBoundingClientRect().left-(el.clientWidth-on.offsetWidth)/2;
  }
  function goScene(i) { si = R.clamp(i, 0, doc.scenes.length - 1); t = 0; sel = null; if (playing && playMode === 'scene') stop(); draw(); tl.render(); drawTabs(); drawProps(); if (curPanel && ['layers','lines', 'audio', 'scene', 'fx', 'director','motion'].includes(curPanel) && !q('.ed-panel').hidden) panel(curPanel, true); }

  function pinOffset(l){
    return l.kind==='prop'&&l.follow&&R.followPos(scene(),l,t,1,1)?
      {dx:+l.follow.dx||0,dy:+l.follow.dy||0}:null;
  }
  // Use the recording clock, independent of an actor's mouth animation delay.
  function passWordPicker(lines,lo,hi) {
    const cues=[];
    for(const line of lines||[]){
      if(!line?.audioId||!Number.isFinite(line.start)||!Number.isFinite(line.dur) ||
         line.start+line.dur<lo||line.start>hi)continue;
      const saved=R.wordTrack(line);
      const rows=saved||(Array.isArray(line.lip)?R.estimateWords(line):[]);
      for(const row of rows){
        const at=+(line.start+row.t).toFixed(2);
        if(!Number.isFinite(at)||at<lo||at>hi||!row.w.trim())continue;
        const who=line.speaker?' · '+line.speaker:'';
        cues.push({at,label:row.w+' · '+at.toFixed(2)+' s'+who+(saved?'':' · अनुमान')});
      }
    }
    if(!cues.length)return '';
    cues.sort((a,b)=>a.at-b.at);
    return `<label style="display:block;min-width:0">संवाद का शब्द चुनें
      <select data-pass-word style="width:100%;max-width:100%;min-width:0;min-height:44px;text-overflow:ellipsis">
        <option value="">समय खुद भरें</option>
        ${cues.map(c=>`<option value="${c.at.toFixed(2)}">${esc(c.label)}</option>`).join('')}
      </select>
    </label>
    <small>शब्द की शुरुआत का समय नीचे आएगा। ज़रूरत हो तो बदलें।</small>`;
  }
  // Project the prop's anchor using the same camera as the scene preview.
  // A guide only: the user may intend to start or finish outside the shot.
  function passFraming(sc,l,at,w,h){
    if(!Number.isFinite(at)||!w||!h)return '';
    const cam=R.camAt(sc,at,w,h)||{z:1,tx:0,ty:0};
    const p=R.propState(sc,l,at,w,h);
    const x=p.x*cam.z+cam.tx,y=p.y*cam.z+cam.ty;
    if(x<0||x>w||y<0||y>h)
      return 'सामान की जगह फ़्रेम से बाहर है। समय या कैमरा बदलकर देखें।';
    const half=p.h*R.propBox(l).w*cam.z/2;
    if(x-half<0||x+half>w||y-p.h*cam.z<0)
      return 'सामान का कुछ हिस्सा कट सकता है। प्रीव्यू देखें।';
    return 'इस समय सामान की जगह फ़्रेम के अंदर है।';
  }
  function passControls(actors,l) {
    if(l.locked||l.hidden||l.dur<.42||!TL.passProp)return '';
    const others=actors.filter(a=>!a.hidden&&a.id!==l.follow?.layer);
    if(!others.length&&!l.follow)return '';
    const lo=Math.ceil((l.start+Math.max(.21,l.fadeIn||0))*100-1e-7)/100;
    const hi=Math.floor((l.start+l.dur-Math.max(.21,l.fadeOut||0))*100+1e-7)/100;
    if(hi<lo)return '';
    const at=t>=lo&&t<=hi?t:(lo+hi)/2;
    return `<details style="margin:6px 0">
      <summary style="padding:10px 0;cursor:pointer">बीच में सामान उठाएँ, दें या रखें</summary>
      ${passWordPicker(scene().lines,lo,hi)}
      <label>सीन में समय (सेकंड)
        <input type="number" data-pass-time min="${lo}" max="${hi}" step=".01" value="${at.toFixed(2)}" style="min-height:44px;width:100%;box-sizing:border-box">
      </label>
      <small data-pass-frame role="status">${passFraming(scene(),l,+at.toFixed(2),cv.width,cv.height)}</small>
      <label>इस समय से
        <select data-pass-to style="min-height:44px;width:100%">
          ${l.follow?'<option value="">यहीं रख दें</option>':''}
          ${others.map(a=>`<option value="${esc(a.id)}">${esc(getName(a))} के साथ</option>`).join('')}
        </select>
      </label>
      <small>दो क्लिप बनेंगी। बाद वाली में सामान की जगह अलग से बदल सकेंगे।</small>
      <button type="button" data-pass style="min-height:44px">समय पर लागू करें</button>
      <small data-pass-error role="status"></small>
    </details>`;
  }
  function trackChoices(actors){
    const seen=new Set();
    return actors.filter(a=>{
      const id=a.trackRoot||a.id;
      if(seen.has(id))return false;
      seen.add(id);
      return true;
    }).map(a=>a.trackRoot?{...a,id:a.trackRoot}:a);
  }
  function pinControls(sc,l){
    const actors=trackChoices(sc.layers.filter(a=>a.kind==='char'&&a.keys?.length&&
      ((a.trackRoot||a.id)===l.follow?.layer||(!a.hidden&&a.start<l.start+l.dur&&a.start+a.dur>l.start))));
    if(!actors.length&&!l.follow)return '';
    const locked=l.locked?'disabled':'';
    const missing=l.follow&&!actors.some(a=>a.id===l.follow.layer);
    return `<div style="flex:1 0 100%;min-width:0;max-width:100%;overflow-wrap:anywhere">
      <label>सामान किसके साथ चले?
        <select data-prop-follow style="width:100%;min-height:44px" ${locked}>
          <option value="">अपना रास्ता</option>
          ${missing?'<option disabled selected value="missing">पुराना पात्र उपलब्ध नहीं</option>':''}
          ${actors.map(a=>`<option value="${esc(a.id)}" ${a.id===l.follow?.layer?'selected':''}>${esc(getName(a))}</option>`).join('')}
        </select>
      </label>
      ${pinOffset(l)?`<div style="display:flex;gap:4px;flex-wrap:wrap">
        ${[['बाएँ','←',-1,0],['दाएँ','→',1,0],['ऊपर','↑',0,-1],['नीचे','↓',0,1]].map(([name,sym,x,y])=>
          `<button type="button" style="min-width:44px;min-height:44px" aria-label="सामान ${name}" data-shift-x="${x}" data-shift-y="${y}" ${locked}>${sym}</button>`).join('')}
      </div><small>खींचें या तीर दबाएँ। दूरी पूरी क्लिप में बदलेगी। पुरानी जगह लौटने के लिए “अपना रास्ता” चुनें।</small>`:
      '<small>पहले सामान को सही जगह रखें, फिर पात्र चुनें। सामान पात्र की चाल के साथ चलेगा।</small>'}
      ${passControls(actors,l)}
    </div>`;
  }
  function drawProps() {
    const el = q('.ed-props'), L = sel && layer(sel);
    if (!L) { el.innerHTML = `<span class="hint">कैनवास पर किसी कैरेक्टर/टेक्स्ट को छूकर चुनें · खींचें = जगह, दो उँगली = छोटा/बड़ा${autoKey ? ' · 🔑 ऑटो-कीफ़्रेम चालू' : ''}</span>`; return; }
    const st = R.interpKeys(L.keys, t - L.start);
    if(pinOffset(L))Object.assign(st,R.followPos(scene(),L,t,1,1));
    el.innerHTML = `<b>${esc(getName(L))}</b>
      ${L.kind==='char'&&L.trackRoot?'<small>कट के बाद भी कैमरा और साथ जुड़ा सामान इसी पात्र के साथ चलेंगे। दोनों हिस्से जुड़े रहें और हाथ में वही चीज़ हो, तो शब्द पर उसे उठाने का इशारा जारी रहेगा।</small>':''}
      ${L.kind === 'text' ? `<textarea data-f="text" rows="2">${esc(L.text)}</textarea><input type="color" data-f="color" value="${L.color || '#ffffff'}">` : ''}
      ${L.kind === 'char' && getSpec(L) ? `
        ${getSpec(L).kind==='human'?'<button data-x="motion">मूवमेंट</button>':''}
        ${getSpec(L).atlas?`<label><input type="checkbox" data-f="useRig" ${L.useRig?'checked':''}> 3D बॉडी</label>`:''}
        ${getSpec(L).atlas&&!L.useRig?`<label>चित्र की दिशा<select data-facing>${[0,45,90,135,180,-135,-90,-45].map(a=>`<option value="${a}" ${a===(L.angles?.filter(k=>k.t<=t-L.start).at(-1)?.yaw??L.yaw??0)?'selected':''}>${a}°</option>`).join('')}</select></label>
        <button data-x="facekey">◆ यहाँ दिशा लगाएँ</button><button data-x="faceall">पूरे सीन में लगाएँ</button>
        <label><input type="checkbox" data-f="spin" ${L.spin?'checked':''}> आठ दिशा चक्र</label><button data-x="flip">↔ पलटें</button>`:`
        ${doc.charStyle==='volume'||getSpec(L).style==='volume'?`<label>कोण ° <input type="number" min="-180" max="180" data-f="yaw" value="${Number.isFinite(+L.yaw)?+L.yaw:getSpec(L).kind==='human'?19:54}"></label>
        <label>अंत ° <input type="number" min="-180" max="180" data-f="yawTo" placeholder="स्थिर" value="${Number.isFinite(+L.yawTo)?+L.yawTo:''}" ${L.spin?'disabled':''}></label>
        <label><input type="checkbox" data-f="spin" ${L.spin?'checked':''}> 360° घूमे</label>`:''}
        <select data-f="action">${Object.entries(PU.ACTIONS).map(([k, v]) => `<option value="${k}" ${L.action === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <select data-f="expr">${Object.entries(PU.EXPR).map(([k, v]) => `<option value="${k}" ${(L.expr || 'neutral') === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button data-x="flip">↔️ पलटें</button><button data-x="walk">🚶‍♂️ चलकर पार</button><button data-x="build">🎨 बिल्डर</button>
        ${getSpec(L).kind==='human'&&PU.HOLD&&PR?`<label>✋ हाथ में<select data-holdside><option value="R">दायाँ (सामने)</option><option value="L">बायाँ (पीछे)</option></select><select data-holditem>${Object.keys(PU.HOLD).filter(k=>PR.LIB[k]).map(k=>`<option value="${k}" ${(L.grips?.R||'')===k?'selected':''}>${esc(PR.LIB[k].hi.split(' (')[0])}</option>`).join('')}</select></label>
        <button data-x="holdall">पूरे सीन पकड़े रहें</button><button data-x="holdat">◆ यहाँ उठाएँ</button><button data-x="dropat">◆ यहाँ रखें / दें</button><button data-x="holdclear">✖ दोनों हाथ खाली करें</button>`:''}`}` : ''}
      ${(L.kind === 'char' && !getSpec(L)) || L.kind === 'img' ? `<select data-f="action">${ACTIONS.map(([k, v]) => `<option value="${k}" ${L.action === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button data-x="flip">↔️ पलटें</button><button data-x="walk">🚶‍♂️ चलकर पार</button>` : ''}
      ${L.kind === 'photo' && globalThis.SVSPhoto ? `<button data-x="pface">🙂 चेहरा सेट करें</button><select data-pm="cam">${Object.entries(SVSPhoto.CAMS).map(([k, v]) => `<option value="${k}" ${(L.motion?.cam || 'orbit') === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <label>🌌 3D गहराई <input type="range" min="0" max="2" step="0.1" data-pm="depth" value="${L.motion?.depth ?? 1}"></label><label>🙂 सिर की हलचल <input type="range" min="0" max="2" step="0.1" data-pm="head" value="${L.motion?.head ?? 1}"></label>
        <label class="chk"><input type="checkbox" data-pm="breath" ${L.motion?.breath !== false ? 'checked' : ''}> साँस</label><label class="chk"><input type="checkbox" data-pm="blink" ${L.motion?.blink !== false ? 'checked' : ''}> पलक</label><button data-x="flip">↔️ पलटें</button>` : ''}
      ${L.kind === 'prop' ? `${pinControls(scene(),L)}<select data-f="anim">${Object.entries(PR ? PR.ANIMS : {}).map(([k, v]) => `<option value="${k}" ${(L.anim || '') === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <select data-f="action">${PROP_ACTIONS.map(([k, v]) => `<option value="${k}" ${(L.action || 'none') === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button data-x="flip">↔️ पलटें</button><button data-x="rotl">⟲</button><button data-x="rotr">⟳</button><button data-x="walk" ${pinOffset(L)?'disabled':''}>➡️ खिसकाकर पार</button><button data-x="swap">🔄 बदलें</button>` : ''}
      ${L.kind === 'bg' ? `<button data-x="bgpick">🏞️ बैकग्राउंड बदलें</button><select data-f="tod">${TODS.map(([k, v]) => `<option value="${k}" ${(L.tod || '') === k ? 'selected' : ''}>${v}</option>`).join('')}</select><select data-f="proc">${Object.entries(BGK.KINDS).map(([k, v]) => `<option value="${k}" ${L.proc === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <select data-f="cam"><option value="">🎥 कैमरा स्थिर</option><option value="lr" ${L.cam === 'lr' ? 'selected' : ''}>🎥 बाएँ → दाएँ</option><option value="rl" ${L.cam === 'rl' ? 'selected' : ''}>🎥 दाएँ → बाएँ</option></select>
        ${L.assetId ? '<button data-x="vecbg">🖌️ वेक्टर बैकग्राउंड (4K)</button>' : ''}<button data-x="genbg">✨ AI बैकग्राउंड</button><label class="chk"><input type="checkbox" data-f="kenburns" ${L.kenburns ? 'checked' : ''}> धीमा ज़ूम</label>` : ''}
      ${L.kind !== 'bg' ? `<button data-x="up">⬆️ आगे</button><button data-x="down">⬇️ पीछे</button><button data-x="key">🔑 कीफ़्रेम (${(L.keys || []).length})</button><button data-x="clearkeys">✖ कीफ़्रेम</button>` : ''}
      <label class="chk"><input type="checkbox" data-f="fadeIn" ${L.fadeIn ? 'checked' : ''}> फ़ेड इन</label><label class="chk"><input type="checkbox" data-f="fadeOut" ${L.fadeOut ? 'checked' : ''}> फ़ेड आउट</label>
      <span class="hint">शुरू ${displaySeconds(L.start)}s · ${displaySeconds(L.dur)}s${L.kind !== 'bg' ? ` · x ${st.x.toFixed(2)} y ${st.y.toFixed(2)} आकार ${st.s.toFixed(2)}` : ''}</span>`;
    const pass=el.querySelector('[data-pass]');
    if(pass){
      const clock=el.querySelector('[data-pass-time]'),words=el.querySelector('[data-pass-word]');
      const preview=()=>{
        el.querySelector('[data-pass-error]').textContent='';
        const valid=clock.validity.valid&&Number.isFinite(clock.valueAsNumber);
        el.querySelector('[data-pass-frame]').textContent=valid?
          passFraming(scene(),L,clock.valueAsNumber,cv.width,cv.height):'';
        if(playing||!valid)return;
        t=clock.valueAsNumber;
        draw();
      };
      clock.oninput=()=>{
        if(words)words.value='';
        preview();
      };
      if(words)words.onchange=()=>{
        if(!words.value)return clock.focus();
        clock.value=words.value;
        preview();
      };
    }
    if(pass)pass.onclick=()=>{
      const clock=el.querySelector('[data-pass-time]'),to=el.querySelector('[data-pass-to]').value;
      if(!clock.checkValidity()||!Number.isFinite(clock.valueAsNumber)){
        el.querySelector('[data-pass-error]').textContent=`समय ${clock.min} से ${clock.max} सेकंड के बीच चुनें।`;
        return;
      }
      const sc=scene(),index=sc.layers.indexOf(L);
      if(index<0||sel!==L.id)return;
      const parts=TL.passProp(sc,L,clock.valueAsNumber,to,S.uid);
      if(!parts){
        el.querySelector('[data-pass-error]').textContent='ऐसा समय चुनें जब पात्र और सामान दोनों दिखाई दें।';
        return;
      }
      if(playing)stop();
      before();
      sc.layers.splice(index,1,...parts);
      t=parts[1].start;sel=parts[1].id;
      changed();
    };
    const pin=el.querySelector('[data-prop-follow]');
    if(pin)pin.onchange=()=>{
      if(L.locked)return;
      const actor=pin.value&&R.trackAt(scene(),pin.value,R.clamp(t,L.start,L.start+L.dur));
      if(pin.value&&!actor)return drawProps();
      if(playing)stop();
      before();
      if(!actor)delete L.follow;
      else{
        const at=R.clamp(t,Math.max(L.start,actor.start),Math.min(L.start+L.dur,actor.start+actor.dur));
        const p=R.propState(scene(),L,at,1,1),k=R.interpKeys(actor.keys,at-actor.start);
        L.follow={layer:actor.trackRoot||actor.id,dx:p.x-k.x,dy:p.y-k.y};
        t=at;
      }
      changed();
    };
    el.querySelectorAll('[data-shift-x]').forEach(b=>b.onclick=()=>{
      const off=pinOffset(L);
      if(!off||L.locked)return;
      if(playing)stop();
      before();
      L.follow.dx=off.dx+(+b.dataset.shiftX)*.01;
      L.follow.dy=off.dy+(+b.dataset.shiftY)*.01;
      changed();
      el.querySelector('[data-shift-x="'+b.dataset.shiftX+'"][data-shift-y="'+b.dataset.shiftY+'"]')?.focus({preventScroll:true});
    });
    el.querySelectorAll('[data-f]').forEach(f => f.onchange = () => {
      before(); const k = f.dataset.f;
      if (k==='yaw'||k==='yawTo') {delete L.angles;if(f.value==='')delete L[k];else L[k]=R.clamp(+f.value,-180,180);}
      else if (f.type === 'checkbox') L[k] = (k === 'fadeIn' || k === 'fadeOut') ? (f.checked ? 0.6 : 0) : f.checked; else L[k] = f.value;
      if (k === 'proc' && L.assetId && confirm('AI तस्वीर हटाकर यह वेक्टर बैकग्राउंड लगाएँ?')) L.assetId = null;
      changed();
    });
    el.querySelectorAll('[data-x]').forEach(b => b.onclick = () => propAct(b.dataset.x, L));
    el.querySelectorAll('[data-pm]').forEach(f => f.onchange = () => { before(); const k = f.dataset.pm; L.motion = { ...(globalThis.SVSPhoto ? SVSPhoto.MOTION : {}), ...(L.motion || {}) }; L.motion[k] = f.type === 'checkbox' ? f.checked : f.type === 'range' ? +f.value : f.value; changed(); });
  }
  function propAct(x, L) {
    const sc = scene(), i = sc.layers.indexOf(L);
    if(x==='motion'){if(curPanel==='motion')curPanel=null;return panel('motion')}
    if(x==='facekey'||x==='faceall'){
      before();const yaw=+q('[data-facing]').value;L.spin=false;delete L.yawTo;
      if(x==='faceall'){L.yaw=yaw;delete L.angles;}
      else{
        const at=R.clamp(t-L.start,0,L.dur);
        L.angles=[...(L.angles||[]).filter(k=>Math.abs(k.t-at)>.01),{t:at,yaw}].sort((a,b)=>a.t-b.t);
      }
      return changed();
    }
    if (x === 'genbg') return genBg(sc);
    if (x === 'bgpick') return panel('bgpick', true);
    if (x === 'swap') { propSwap = L.id; return panel('props', true); }
    if (x === 'pface') { faceId = L.id; return panel('photoface', true); }
    if (x === 'rotl' || x === 'rotr') { before(); L.rot = ((L.rot || 0) + (x === 'rotl' ? -10 : 10)) % 360; return changed(); }
    if (x === 'build') { builderId = L.castId; return panel('builder', true); }
    if (x === 'vecbg') { before(); L.assetId = null; return changed(); }
    if (x === 'holdall' || x === 'holdat' || x === 'dropat' || x === 'holdclear') { // held props: fingers close around it, it follows the arm
      if(L.locked)return;
      before(); const side = q('[data-holdside]')?.value || 'R', item = q('[data-holditem]')?.value || '', at = R.clamp(t - L.start, 0, L.dur);
      if (x === 'holdclear') { delete L.grips; delete L.gripTrack; return changed(); }
      R.editGrip(L,side,at,x==='dropat'?'':item,x==='holdall'?'all':'key');
      return changed();
    }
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
    if(a==='volume'){
      before();
      if(doc.charStyle==='volume') doc.charStyle=doc.previousStyle||'desi2d';
      else {doc.previousStyle=doc.charStyle;doc.charStyle='volume';}
      changed();
      if(curPanel==='collection'||curPanel==='cast')panel(curPanel,true);
      return;
    }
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
    if(a==='cut'&&L.kind==='char'&&L.locked)return alert('पहले पात्र का लॉक खोलें।');
    const parts = a === 'cut' ? TL.splitClip(L, t, S.uid) : null;
    if (a === 'cut' && !parts) return alert('प्लेहेड को क्लिप के बीच में रखें');
    before();
    if (a === 'dup') { const c = JSON.parse(JSON.stringify(L)); c.id = S.uid(); if(c.kind==='char'){delete c.trackRoot;delete c.openEnd;} if(pinOffset(L))c.follow.dx=pinOffset(L).dx+.05; c.keys = (c.keys || []).map(k => ({ ...k, x: k.x + 0.05 })); sc.layers.splice(sc.layers.indexOf(L) + 1, 0, c); sel = c.id; }
    if (a === 'cut') { TL.applyCut(sc,L,parts); sel = parts[1].id; t=parts[1].start; }
    if (a === 'smaller' || a === 'bigger') scaleSel(L, a === 'bigger' ? 1.1 : 0.9);
    if(a==='del'&&L.kind==='char'&&L.trackRoot===L.id){
      const rest=sc.layers.filter(x=>x.kind==='char'&&x!==L&&x.trackRoot===L.id);
      if(rest.length){
        const id=rest[0].id;
        for(const x of rest)x.trackRoot=id;
        for(const x of sc.layers)if(x.kind==='char'&&x.speakingTarget===L.id)x.speakingTarget=id;
        for(const x of sc.layers)if(x.kind==='prop'&&x.follow?.layer===L.id)x.follow.layer=id;
        if(sc.cam?.target===L.id)sc.cam.target=id;
      }
    }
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
        const p = pos(e), L = R.hitTest(ctx, scene(), t, p.x, p.y, getImg, getSpec);
        sel = L ? L.id : null; if(curPanel==='motion'&&L?.kind==='char')panel('motion',true);drawProps(); tl.render(); draw();
        if (L) drag = { L, p0: p, pin:pinOffset(L), zoom:L.kind==='text'?1:(R.camAt(scene(),t,cv.width,cv.height)?.z||1), keys0: JSON.parse(JSON.stringify(L.keys)), k0: R.interpKeys(L.keys, t - L.start), started: false };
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
        const p = pos(e), dx = (p.x - drag.p0.x) / (cv.width*drag.zoom), dy = (p.y - drag.p0.y) / (cv.height*drag.zoom);
        if(drag.pin){
          L.follow.dx=drag.pin.dx+dx;L.follow.dy=drag.pin.dy+dy;
        }else if (autoKey) L.keys = R.setKey(drag.keys0, lt, { x: drag.k0.x + dx, y: drag.k0.y + dy, s: drag.k0.s });
        else L.keys = drag.keys0.map(k => ({ ...k, x: k.x + dx, y: k.y + dy }));
      }
      draw();
    };
    const up = e => { pts.delete(e.pointerId); if (!pts.size) { if (drag?.started) changed(); drag = null; } else if (drag) { drag.p0 = [...pts.values()][0]; drag.keys0 = JSON.parse(JSON.stringify(drag.L.keys)); drag.k0 = R.interpKeys(drag.L.keys, t - drag.L.start); drag.pin=pinOffset(drag.L); drag.d0 = 0; } };
    cv.onpointerup = up; cv.onpointercancel = up;
    cv.onwheel = e => { const L = sel && layer(sel); if (!L || L.kind === 'bg') return; e.preventDefault(); before(); scaleSel(L, e.deltaY < 0 ? 1.06 : 0.94); changed(); };
  }

  // ---------- playback with WebAudio ----------
  function ac() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
  let cancelReview=null;
  function stopAudio() { cancelReview?.(); sources.forEach(s => { try { s.stop(); } catch (e) {} }); sources = []; }
  async function startSceneAudio(sc, offset, dest, rate = speed, when) {
    const a = ac(), out = [];
    for (const tr of sceneTracks(sc)) {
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
  // scene voice + music + every dialogue line that has its own audio (🎙️ बनी या अपनी MP3)
  function sceneTracks(sc) { return [sc.voice, sc.music, ...(sc.lines || []).filter(l => l.audioId).map(l => ({ assetId: l.audioId, offset: l.start || 0, vol: l.vol ?? 1 }))]; }
  let audioGeneration=0;
  async function restartAudio() {
    const token=++audioGeneration;
    stopAudio();playStartT=t;
    const next=await startSceneAudio(scene(),t); playStartWall=performance.now();
    if(!playing||token!==audioGeneration){
      for(const src of next)try{src.stop()}catch{}
      return;
    }
    sources=next;
  }
  let playGeneration=0;
  async function play(mode,endAt=Infinity) {
    const generation=++playGeneration;
    playMode = mode; playing = true; ac();
    if (t >= R.sceneLength(scene()) - 0.05) t = 0;
    q('[data-a=play]').textContent = '⏸'; q('[data-a=playall]').classList.toggle('on', mode === 'project');
    await restartAudio();
    const loop = () => {
      if (!playing||generation!==playGeneration) return;
      t = playStartT + (performance.now() - playStartWall) / 1000 * speed;
      const D = Math.min(endAt,R.sceneLength(scene()));
      if (t >= D) {
        if (playMode === 'project' && si < doc.scenes.length - 1) { si++; t = 0; drawTabs(); tl.render(); restartAudio(); }
        else { t = D; draw(); return stop(); }
      }
      draw(); requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  function stop() { ++playGeneration; playing = false; stopAudio(); if (root) { q('[data-a=play]').textContent = '▶'; q('[data-a=playall]').classList.remove('on'); draw(); drawProps(); } }

  // ---------- AI images ----------
  function stylePrompt(sc) { return IMG.STYLES[sc?.style || doc.styleDefault || 'village'] || IMG.STYLES.village; }
  async function genBg(sc) {
    const sid = sc.id, prompt = `${sc.prompt || sc.location || sc.name}, background scene, wide shot, no text, no people, ${stylePrompt(sc)}`;
    const [w, h] = isV() ? [720, 1280] : isSq() ? [1024, 1024] : [1280, 720];
    try {
      const blob = await cropBottom(await IMG.request({ prompt, width: w, height: h, label: sc.name }));
      const id = await S.addAsset(blob, { name: sc.name + ' बैकग्राउंड', kind: 'image' });
      const s2 = doc.scenes.find(x => x.id === sid); if (!s2) return;
      before(); const bg = s2.layers.find(l => l.kind === 'bg'); if (bg) bg.assetId = id; else s2.layers.unshift({ ...bgLayer('village', s2.dur), assetId: id });
      doc.media.push({ id: S.uid(), assetId: id, kind: 'image', name: s2.name + ' BG' }); changed();
    } catch (e) { alert('❌ ' + e.message); }
  }
  function illusPrompt(list, full, castTxt) {
    return `You are an art director for an original Indian 2D TV-cartoon (flat colours, thick outlines, rural village). For each scene below write ONE English image prompt (max 60 words) describing ${full ? 'the full scene with the characters, their poses and expressions' : 'only the background location (no people)'}; include place, time of day, light and 3-5 concrete props. Do not copy any existing show or channel. Cast: ${castTxt || 'none'}.
Scenes:\n${list.map((s2, i) => `${i}. ${s2.name} | जगह: ${s2.location || ''} | ${String(s2.text || '').slice(0, 300)}`).join('\n')}
Reply JSON: {"scenes":[{"i":0,"prompt":"..."}]}`;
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
      before(); c.assetId = id; c.rawId = rawId; c.useImage = true; c.versions = [...(c.versions || []), id].slice(-6); changed(); if (!q('.ed-panel').hidden && curPanel === 'cast') panel('cast', true);
    } catch (e) { alert('❌ ' + e.message); }
  }

  // ---------- panels ----------
  let curPanel = null;
  // Direction tools share the project's undo stack and rendering pipeline.
  const curves = {linear:'एक जैसी गति', smooth:'धीमी शुरुआत और अंत', hold:'अगली की तक रोकें'};
  const options = (map, value) => Object.entries(map).map(([k,v]) =>
    `<option value="${esc(k)}" ${value === k ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const Motion=globalThis.SVSMotion;
  let part=2;
  function movable(sc){return sc.layers.filter(l=>l.kind==='char'&&getSpec(l)?.kind==='human')}
  function motionLayer(sc){const a=movable(sc);return a.find(l=>l.id===sel)||a.find(l=>R.isActive(l,t))||a[0]}
  // Keep fingers, props and lip sync independent from full-body presets.
  const gestures={
    'सामान्य':{turn:0,tilt:0,lean:0,sway:0,Rarm:8,Larm:8,Rreach:0,Lreach:0,
      Rbend:10,Lbend:10,Rhip:0,Lhip:0,Rknee:0,Lknee:0},
    'आशीर्वाद':{Rarm:30,Rreach:37,Rbend:115,tilt:-8},
    'शाही आदेश':{Lreach:80,Larm:28,turn:22,lean:6},
    'डर से पीछे':{lean:-18,tilt:13,Rreach:45,Lreach:52,Rbend:62,Lbend:55},
    'प्रणाम':{lean:32,tilt:-22},'वीर मुद्रा':{Rarm:84,Larm:42,Lbend:68,turn:-30},
    'नृत्य':{Larm:126,Rarm:82,Lhip:61,Lknee:92,turn:-32,tilt:10}
  };
  function applyGesture(L,time,name){
    L.useRig=true;
    for(const [key,value] of Object.entries({...gestures['सामान्य'],...gestures[name]}))
      Motion.set(L,key,time,value);
  }
  function jointGroups(L){
    if(getSpec(L)?.acc?.premium3dId){
      const hands=Motion.groups.slice(1).map((g,i)=>{
        if(i!==1&&i!==2)return g;
        const side=i===1?'R':'L';
        return [...g,...Object.entries({Thumb:'अंगूठा',Index:'तर्जनी',Middle:'मध्यमा',Ring:'अनामिका',Little:'छोटी उँगली'})
          .map(([digit,label])=>[side+'Adjust'+digit,label,-100,100])];
      });
      return [[...Motion.groups[0].flatMap(x=>x[0]==='gaze'&&L.humanMotion?[[x[0],'नज़र बाएँ / दाएँ',-100,100],['gazeY','नज़र नीचे / ऊपर',-100,100]]:[x]),['browLift','भौंहें उठाएँ',-2,3]],...hands];
    }
    const k=getSpec(L)?.preset;return k==='moti_v1'?Motion.hoofGroups:(k==='tara_v1'||k==='sheru_v1'||k==='kesar_v1')?Motion.pawGroups:k==='chiku_v1'?Motion.rabbitGroups:k==='golu_v1'?Motion.elephantGroups:Motion.groups}
  const glanceLabels={auto:'अपने आप',left:'बाएँ',right:'दाएँ',up:'ऊपर',down:'नीचे'};
  const faceLabels={happy:'खुशी',sad:'उदासी',angry:'गुस्सा',surprised:'हैरानी',thinking:'सोच',neutral:'सामान्य'};
  function glanceTargets(sc,L){
    return [...new Map(sc.layers.filter(o=>o.kind==='char'&&!o.hidden&&o.castId&&
      o.castId!==L.castId&&o.keys?.length&&o.start<L.start+L.dur&&o.start+o.dur>L.start)
      .map(o=>[o.castId,o])).values()];
  }
  function conversationTracks(sc,L){
    return trackChoices(sc.layers.filter(o=>o.kind==='char'&&o.castId&&o.castId!==L.castId&&
      o.keys?.length&&!o.hidden&&o.start<L.start+L.dur&&L.start<o.start+o.dur));
  }
  function conversationControls(sc,L){
    const tracks=conversationTracks(sc,L);
    if(!tracks.length&&!L.speakingTarget)return '';
    const missing=L.speakingTarget&&!tracks.some(a=>a.id===L.speakingTarget);
    const disabled=L.locked?'disabled':'';
    return `<label class="chk"><input type="checkbox" data-partner-look ${L.partnerLook?'checked':''} ${disabled}> बातचीत में साथी की ओर देखें</label>
      <label>बोलते समय किसे देखें?
        <select data-speaking-target style="width:100%;min-width:0;min-height:44px" ${disabled}>
          <option value="">अपने आप · एक साथी हो तो</option>
          ${missing?'<option selected disabled value="missing">चुना साथी उपलब्ध नहीं है</option>':''}
          ${tracks.map((o,i)=>`<option value="${i}" ${o.id===L.speakingTarget?'selected':''}>${i+1} · ${esc(getName(o))}</option>`).join('')}
        </select>
      </label>
      <small>साथी चुनते ही नज़र ट्रैकिंग चालू होगी। सुनते समय पात्र वक्ता को देखेगा। साथी बदलने पर पहले आँखें, फिर सिर मुड़ेगा। हाथ से तय दिशा को प्राथमिकता मिलेगी।</small>`;
  }
  function motionView(sc){
    const L=motionLayer(sc);
    if(!L)return '<h4>मूवमेंट</h4><p>पहले लाइब्रेरी से इंसान का पात्र चुनें।</p><button data-catalog>शाही पात्र देखें</button>';
    const premium=!!getSpec(L)?.acc?.premium3dId;
    const lipShapes={A:'बंद · म ब प',B:'हल्का खुला',H:'अ',C:'ई',D:'आ',E:'ओ',F:'ऊ',G:'दाँत · फ़ व',X:'आराम'};
    const groups=jointGroups(L),elephant=groups===Motion.elephantGroups;
    if(!groups[part])part=0;
    const group=groups[part].slice(),side=elephant?(part===2?'T':''):part===2?'R':part===3?'L':'';
    return `<div class="mv"><h4>मूवमेंट · ${esc(getName(L))}</h4>
    <div class="mv-head">
      <label>पात्र<select data-actor>${options(Object.fromEntries(movable(sc).map(l=>[l.id,getName(l)])),L.id)}</select></label>
      <label>एक्शन<select data-field="action">${options(PU.ACTIONS,L.action||'idle')}</select></label>
      <label>भाव<select data-field="expr">${options(PU.EXPR,L.expr||'neutral')}</select></label>
      <label class="chk"><input type="checkbox" data-expressive ${L.autoGesture?"checked":""}> संवाद पर अपने-आप इशारे</label><label class="chk"><input type="checkbox" data-listen-react ${L.listen!==false?'checked':''}> सुनते समय प्रतिक्रिया</label>
      ${(getSpec(L)?.body==='child'||(L.useRig&&getSpec(L)?.kind==='human'))?`<label class="chk"><input type="checkbox" data-step-sync ${(L.stepSync??(getSpec(L)?.body==='child'))?'checked':''}> दूरी से कदम मिलाएँ</label>
      ${['sheru_v1','tara_v1','moti_v1','kesar_v1'].includes(getSpec(L)?.preset)||getSpec(L)?.acc?.premium3dId?`<label>चलते समय कदम<select data-step-style style="min-height:44px">${options({classic:'पुरानी चाल',short:'छोटे',normal:'सामान्य',long:'लंबे'},L.stepStyle||'classic')}</select></label>
      ${getSpec(L)?.acc?.premium3dId&&L.humanMotion&&L.stepSync&&L.stepStyle?`<label>खाली हाथ का झूलना
        <select data-arm-swing style="min-height:44px" ${L.locked?'disabled':''}>${options({0:'बंद',50:'हल्का',100:'सामान्य',135:'ज़्यादा'},String(L.armSwing??100))}</select></label>
        <small>हाथ में सामान या अपनी तय मुद्रा हो तो वह बनी रहेगी।</small>
        <label class="chk" style="min-height:44px"><input type="checkbox" data-narrow-swing ${L.narrowSwing===true?'checked':''} ${L.locked?'disabled':''}> चलते समय उठे पैर को थोड़ा अंदर लाएँ</label>
        <small>सीधे चलते समय पैर शरीर के बीच की ओर आएगा। बगल के कदम और हाथ से तय पैर की मुद्रा बनी रहेगी।</small>`:''}
      <small>चलने के लिए दो जगह तय करें। छोटे, सामान्य या लंबे कदम चुनने पर दूरी से कदम मिलेंगे।</small>`:''}
      ${premium&&L.humanMotion?conversationControls(sc,L):''}
      ${premium&&L.humanMotion&&L.autoGesture&&L.eyeAct!==false?`<label class="chk" style="min-height:44px"><input type="checkbox" data-soft-word-faces ${L.softWordFaces===true?'checked':''} ${L.locked?'disabled':''}> शब्दों के बीच भाव धीरे बदलें</label>
      <small>रिकॉर्ड किए गए संवाद में शब्दों पर तय भाव धीरे मिलेंगे। होंठों का समय वही रहेगा।</small>`:''}
      ${(premium||groups===Motion.pawGroups||groups===Motion.hoofGroups||['boy','girl'].includes(getSpec(L)?.atlas))?`<label class="chk"><input type="checkbox" data-eye-act ${L.eyeAct!==false&&L.autoGesture?'checked':''}> भाव के साथ नज़र बदलें</label>
      <small>नज़र की अपनी सेटिंग को प्राथमिकता मिलेगी।</small>`:''}`:''}
      <label class="chk"><input type="checkbox" data-smooth-lip ${L.smoothLip!==false?'checked':''}> होंठों की सहज चाल</label>
      ${getSpec(L)?.acc?.premium3dId&&L.humanMotion?`<label class="chk"><input type="checkbox" data-speech-detail ${L.speechDetail?'checked':''} ${L.locked?'disabled':''}> बोलते समय दाँत दिखाएँ</label>`:''}
      <label>इशारों की तीव्रता<select data-intensity>${options({'0.55':'हल्की','1':'सामान्य','1.35':'ज़्यादा'},String(L.gestureGain??1))}</select></label>
      <button data-stage>सीन देखें ↑</button>
    </div>
    <div class="mv-body">
      <div class="mv-left">
        <canvas data-preview width="460" height="420" aria-label="पात्र का प्रीव्यू"></canvas>
        <div class="mv-actions"><button data-play>▶ चलाएँ</button><button data-mirror>↔ पलटें</button><button data-full>360° ${L.spin?'रोकें':'घुमाएँ'}</button></div>
        <label>समय <output data-clock></output><input data-clockbar type="range" min="0" max="${L.dur}" step=".01"></label>
        <label>पूरा शरीर घुमाएँ <output data-degree></output><input data-yaw type="range" min="-180" max="180" step="1" value="${Number.isFinite(+L.yaw)?+L.yaw:getSpec(L).atlas?0:19}"></label>
        <div class="mv-actions">${[-135,-90,-45,0,45,90,135,180].map(a=>`<button data-angle="${a}">${a}°</button>`).join('')}</div>
      </div>
      <div>
        <details class="sv-launch" data-poses><summary>तैयार 3D मुद्राएँ</summary>
          <p>चुने समय पर शरीर की मुद्रा लगाएँ। उँगलियाँ, आवाज़ और सामान अलग से बदल सकते हैं।</p>
          ${Object.keys(gestures).map(g=>`<button data-gesture="${g}">${g}</button>`).join('')}
        </details>
        <div class="mv-parts">${groups.map(([k],i)=>`<button data-part="${i}" aria-pressed="${i===part}">${k}</button>`).join('')}</div>
        ${side?`<label>${group[0]} में शुरुआती सामान<select data-grip="${side}" style="min-height:44px">${options(Motion.items,R.gripState(L,0).grips?.[side]||'')}</select></label>
        <div class="mv-actions">
          <label>इस समय से<select data-grip-choice style="min-height:44px">${options(Motion.items,R.gripState(L,t-L.start).grips?.[side]||'')}</select></label>
          <button type="button" data-grip-set style="min-height:44px">यहाँ बदलाव लगाएँ</button>
          <button type="button" data-grip-remove style="min-height:44px">यह निशान हटाएँ</button>
        </div>
        ${premium?`<label>वस्तु का रुख · ${side==='R'?'दायाँ हाथ':'बायाँ हाथ'}
          <select data-grip-mode="${side}" style="min-height:44px;max-width:100%">${options({auto:'वस्तु के अनुसार',hand:'हाथ के साथ घुमाएँ',level:'सीधा रखें',classic:'पुराना तरीका'},L.gripMode?.[side]||'classic')}</select>
        </label><p class="hint">यह चुनाव इस हाथ के पूरे सीन पर लागू होगा। ऑटो में कप, लाठी और मशाल सीधे रहते हैं। झुकाव अलग से बदल सकते हैं।</p>`:''}
        <p data-grip-now class="hint"></p>
        <div class="mv-actions">${(L.gripTrack||[]).filter(k=>k&&side in k&&k.t>=0&&k.t<=L.dur).map(k=>
          `<button type="button" style="min-height:44px" data-grip-seek="${Number(k.t)}">◆ ${Number(k.t).toFixed(2)}s · ${esc(Motion.items[k[side]]||'सामान')}</button>`).join('')}</div>
        ${elephant?'':'<div class="mv-actions"><button data-hold="rest">नीचे रखें</button><button data-hold="show">सामने पकड़ें</button><button data-hold="up">ऊपर उठाएँ</button><button type="button" data-present style="min-height:44px">सामान दिखाएँ और वापस लाएँ</button></div><div class="mv-actions"><label>समय<select data-present-time style="min-height:44px"><option value="1.4">1.4 सेकंड</option><option value="2.4" selected>2.4 सेकंड</option><option value="3.6">3.6 सेकंड</option></select></label></div>'}`:''}
        ${side&&(groups===Motion.pawGroups||groups===Motion.hoofGroups)?`<div class="mv-actions">
          <button type="button" style="min-height:44px" data-fingers="open">हथेली खोलें</button>
          <button type="button" style="min-height:44px" data-fingers="point">इशारा करें</button>
          <button type="button" style="min-height:44px" data-fingers="close">मुट्ठी बाँधें</button>
          <button type="button" style="min-height:44px" data-fingers="auto">उँगलियाँ ऑटो</button>
        </div><p class="hint">पहले तीन बटन इस समय की मुद्रा जोड़ते हैं। ऑटो इस हाथ की उँगलियों के सभी कीफ़्रेम हटाता है।</p>`:''}
        ${premium&&side?`<p class="hint">हर उँगली अलग बदलें। बाएँ खिसकाने से उँगली खुलेगी, दाएँ से मुड़ेगी। शून्य पर सामान्य पकड़ रहेगी।</p>
          <div class="mv-actions">
          <button type="button" data-digit="point" style="min-height:44px">तर्जनी से इशारा</button>
          <button type="button" data-digit="soft" style="min-height:44px">हल्की पकड़</button>
          <button type="button" data-digit="neutral" style="min-height:44px">सामान्य पकड़</button>
          </div><small>इस समय की मुद्रा बदलें। बाकी कीफ़्रेम सुरक्षित रहेंगे।</small>`:''}
        ${group.slice(1).map(([k,label,a,b])=>`<label class="mv-adjust">${label}<output data-val="${k}"></output>
          <input type="range" aria-label="${label}" data-joint="${k}" ${L.locked?'disabled':''} min="${a}" max="${b}" step="1"></label>`).join('')}
        <div class="mv-actions"><button data-reset>इस अंग को रीसेट करें</button><button data-clearframe>यह कीफ़्रेम हटाएँ</button></div>
        <div data-marks class="mv-actions"></div>
        <p class="hint">समय चुनकर स्लाइडर बदलें। हर बदलाव उसी समय पर सेव होगा। दायाँ और बायाँ पात्र के अपने हैं।</p>
      </div>
    </div>
    <div class="box"><b>लिप-सिंक</b><div class="mv-head">
      <label>आवाज़ का स्रोत<select data-field="lipMode">${options({auto:'अपने डायलॉग',voice:'सीन की आवाज़',test:'बोलने का अभ्यास',off:'बंद'},L.lipMode||'auto')}</select></label>
      <label>मुँह की हरकत <input data-field="lipPower" type="number" step=".1" min="0" max="1.6" value="${+L.lipPower|| (L.lipPower===0?0:1)}"></label>
      <label>देरी (मिलीसेकंड)<input type="number" min="-750" max="750" step="10" data-field="lipOffset" value="${+L.lipOffset||0}"></label>
      <label class="up">＋ अपनी आवाज़<input hidden type="file" data-sound accept="audio/*"></label>
      <button data-lines>डबिंग और डायलॉग</button></div>
      <label class="chk"><input type="checkbox" data-hindi-lip ${L.hindiLip!==false?'checked':''}> हिंदी स्वर के अनुसार होंठ मिलाएँ</label>
      <label class="chk"><input type="checkbox" data-fine-lip ${L.fineLip!==false?'checked':''}> आवाज़ की तीव्रता से होंठ मिलाएँ</label>
      <label class="chk"><input type="checkbox" data-align-closures ${L.alignClosures!==false?'checked':''}> प, ब, म और अंतिम फ़ का समय आवाज़ से मिलाएँ</label>
      <label class="chk"><input type="checkbox" data-soft-lips ${L.softLips!==false?'checked':''}> शब्द के साथ होंठ धीरे खोलें और बंद करें</label>
      <label class="chk"><input type="checkbox" data-steady-jaw ${L.steadyJaw===true?'checked':''}> बोलते समय जबड़े के झटके घटाएँ</label>
      <label class="chk"><input type="checkbox" data-clear-vowels ${L.clearVowels===true?'checked':''}> हल्के स्वरों पर होंठ थोड़ा और खोलें</label>
      <small>${L.smoothLip===false?'पहले “होंठों की सहज चाल” चालू करें।':L.joints?.jaw?.length?'जबड़े की अपनी सेटिंग को प्राथमिकता मिलेगी।':L.steadyJaw!==true?'हल्के स्वरों के लिए पहले जबड़े के झटके घटाने का विकल्प चालू करें।':L.clearVowels===true?'विराम के बाद स्वर की हल्की हरकत उभरेगी। समय तय होने पर ‘म’ से शुरू शब्दों में यह असर धीरे बढ़ेगा। हाथ से तय मुद्राएँ बनी रहेंगी।':'रिकॉर्ड किए गए संवाद के लिए। हाथ से तय की गई मुद्राएँ बनी रहेंगी।'}</small>
      <label>आवाज़ वाला संवाद<select data-wave-select style="width:100%;max-width:100%">
        <option value="">समय चुनें</option>
        ${(sc.lines||[]).map((l,i)=>l.castId===L.castId&&l.audioId?`<option value="${i}">${(+l.start).toFixed(2)}s · ${esc((l.text||'रिकॉर्डिंग').slice(0,35))}</option>`:'').join('')}
      </select></label>
      <canvas data-speech-wave width="660" height="104" style="display:block;width:100%;height:64px;object-fit:fill;cursor:crosshair;border-radius:8px;touch-action:pan-y" tabindex="0" role="slider" aria-label="संवाद में समय" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></canvas>
      <p class="hint" data-wave-tip></p>
      <div data-friction-box hidden>
        <p class="hint">नारंगी निशान पर फ़ बोलते समय निचले होंठ और दाँत की स्थिति जाँचें। ये अनुमान हैं।</p>
        <button type="button" data-friction style="min-height:44px;width:100%">अगले फ़ पर जाएँ</button>
      </div>
      <div data-closure-box hidden>
        <p class="hint" data-closure-note></p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" data-closure="-1" style="min-height:44px;flex:1">‹ पिछला निशान</button>
          <button type="button" data-closure="1" style="min-height:44px;flex:1">अगला निशान ›</button>
        </div>
      </div>
      <div data-word-box hidden>
        <div data-phrase-box hidden style="margin-block:8px">
          <button type="button" data-phrase-next style="width:100%;min-height:44px">विराम के बाद जाएँ</button>
          <p class="hint" data-phrase-info role="status"></p>
          <button type="button" data-phrase-apply style="width:100%;min-height:44px">विराम से शब्दों का समय मिलाएँ</button>
        </div>
        <label>शब्द का समय<select data-word-pick style="width:100%;min-height:44px"></select></label>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-block:6px">
          <button type="button" data-review-rate="1" style="min-height:44px;flex:auto">▶ शब्द सुनें</button>
          <button type="button" data-review-rate="0.5" style="min-height:44px;flex:auto">▶ आधी गति</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-block:6px">
          <button type="button" data-line-review="1" style="min-height:44px;flex:auto">▶ पूरा संवाद</button>
          <button type="button" data-line-review="0.5" style="min-height:44px;flex:auto">▶ संवाद 0.5×</button>
        </div>
        <div data-review-box hidden>
          <canvas data-word-review width="360" height="220" aria-label="शब्द के साथ चेहरे का प्रीव्यू" style="display:block;width:100%;max-width:360px;background:#213249;border-radius:10px"></canvas>
          <div class="hint" data-review-clock></div>
          <div data-line-tools hidden>
            <div class="hint" data-line-mouth></div>
            <input type="range" data-line-time aria-label="संवाद में समय" step="0.001" style="display:block;width:100%;min-height:44px;margin:0">
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              <button type="button" data-line-step="-40" style="min-height:44px;flex:auto">−40 ms</button>
              <button type="button" data-line-step="40" style="min-height:44px;flex:auto">+40 ms</button>
              <button type="button" data-line-jump style="min-height:44px;flex:auto">इस फ़्रेम पर जाएँ</button>
            </div>
            <small>स्लाइडर से रुककर चेहरा देखें। 25 fps पर 40 ms एक फ़्रेम है।</small>
            <div data-frame-replay hidden>
              <canvas data-lip-detail width="720" height="120" aria-label="रुके फ़्रेम के आसपास की आवाज़" style="display:block;width:100%;border-radius:8px"></canvas>
              <small>बीच की सफ़ेद रेखा पर मौजूदा फ़्रेम है। दोनों तरफ़ 360 ms की आवाज़ है। पीली पट्टी आपकी मुद्रा है।</small>
              <div data-seals hidden>
                <small data-seal-note></small>
                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  <button type="button" data-seek-seal="-1" style="min-height:44px;flex:auto">‹ पिछला अनुमान</button>
                  <button type="button" data-seek-seal="1" style="min-height:44px;flex:auto">अगला अनुमान ›</button>
                </div>
              </div>
              <div data-auto-box hidden><button type="button" data-auto-review style="width:100%;min-height:44px">▶ इसी हिस्से का ऑटो लिप-सिंक · 0.5×</button></div>
              <button type="button" data-audition style="width:100%;min-height:44px">▶ यहाँ से पहले और बाद में सुनें · 0.5×</button>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                <button type="button" data-key-seek="-1" style="min-height:44px;flex:auto">पिछली मुद्रा</button>
                <button type="button" data-key-seek="1" style="min-height:44px;flex:auto">अगली मुद्रा</button>
              </div>
            </div>
            <div data-frame-edit hidden>
              <label>इस समय होंठ की मुद्रा · 40 ms<select data-frame-shape style="display:block;width:100%;min-height:44px">
                ${Object.entries(lipShapes).map(([v,label])=>`<option value="${v}">${label}</option>`).join('')}
              </select></label>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                <button type="button" data-frame-set style="min-height:44px;flex:auto">मुद्रा लगाएँ</button>
                <button type="button" data-frame-clear style="min-height:44px;flex:auto">मुद्रा हटाएँ</button>
              </div>
              <div data-lip-shift-box hidden>
                <small>चुनी मुद्रा का समय बदलें · 40 ms</small>
                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  <button type="button" data-lip-shift="-40" style="flex:auto;min-height:44px">एक फ़्रेम पहले</button>
                  <button type="button" data-lip-shift="40" style="flex:auto;min-height:44px">एक फ़्रेम बाद</button>
                </div>
              </div>
              <small data-frame-status role="status"></small>
            </div>
          </div>
          <div role="status" data-review-note></div>
          <button type="button" data-review-stop disabled style="min-height:44px;width:100%">प्रीव्यू रोकें</button>
        </div>
        <small>एक शब्द सुनते समय दोनों ओर 120 मिलीसेकंड तक की आवाज़ भी सुनें। आधी गति पर आवाज़ भारी लगेगी। वीडियो की गति वही रहेगी।</small>
        <div class="mv-head" style="display:flex;flex-wrap:wrap;gap:6px">
          <button data-word-shift="-20" style="min-height:44px">20 ms पहले</button>
          <button data-word-shift="20" style="min-height:44px">20 ms बाद</button>
          <button data-word-place style="min-height:44px">यहाँ शुरू करें</button>
          <button type="button" data-word-end="-20" style="min-height:44px">अंत −20 ms</button>
          <button type="button" data-word-end="20" style="min-height:44px">अंत +20 ms</button>
          <button type="button" data-word-end="" style="min-height:44px">यहाँ खत्म करें</button>
          <button type="button" data-word-pauses style="min-height:44px">विराम से अंत मिलाएँ</button>
          <button data-word-reset style="min-height:44px">मूल समय लौटाएँ</button>
        </div>
        ${premium||groups===Motion.pawGroups||groups===Motion.hoofGroups?`<div>
          ${premium?['R','L'].map(side=>`<div data-prop-row="${side}" hidden>
            <label><span data-prop-title></span>
              <select data-prop-word="${side}" style="width:100%;min-height:44px">
                <option value="0">मूल हरकत</option><option value="1">हल्का उठाएँ</option><option value="2">ऊपर उठाएँ</option>
              </select>
            </label>
          </div>`).join(''):''}
          <p data-gesture-caption role="status">चुने हुए शब्द पर इशारा</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
          <button type="button" data-word-act="L" style="min-height:44px">बायाँ हाथ उठाएँ</button>
          <button type="button" data-word-act="R" style="min-height:44px">दायाँ हाथ उठाएँ</button>
          ${premium?'<button type="button" data-word-act="clearHand" style="min-height:44px">हाथ का इशारा हटाएँ</button></div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">':''}
          <button type="button" data-word-act="nod" style="min-height:44px">${premium?'हाँ में सिर हिलाएँ':'सिर हिलाएँ'}</button>
          ${premium?`<button type="button" data-word-act="shake" style="min-height:44px">ना में सिर हिलाएँ</button>
          <button type="button" data-word-act="bow" style="min-height:44px">सिर झुकाएँ</button>
          <button type="button" data-word-act="clearHead" style="min-height:44px">सिर का इशारा हटाएँ</button>`:
          '<button type="button" data-word-act="clear" style="min-height:44px">इशारा हटाएँ</button>'}
          </div><small>हाथ का इशारा खाली हाथ से खड़े होकर बोलते समय दिखेगा। आपकी तय मुद्रा पहले लागू होगी।</small></div>`:''}
        ${(premium&&L.humanMotion&&L.autoGesture||['sheru_v1','tara_v1','moti_v1','kesar_v1','deepu_v1'].includes(getSpec(L)?.preset)&&
            (L.useRig||sc.charStyle==='volume'||(!sc.charStyle&&doc.charStyle==='volume')))&&L.eyeAct!==false?`
          <div role="group" aria-label="शब्द पर चेहरे का भाव">
            <p data-face-caption role="status"></p>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:6px">
            ${Object.entries({...faceLabels,clear:'भाव हटाएँ'}).map(([id,name])=>`<button type="button" style="min-height:44px" data-word-face="${id}">${name}</button>`).join('')}
            </div>
            <div data-face-level hidden><label>भाव की तीव्रता
              <select data-face-amount style="display:block;width:100%;min-height:44px">
                <option value="25">हल्का · 25%</option><option value="50">मध्यम · 50%</option>
                <option value="75">गहरा · 75%</option><option value="100">पूरा · 100%</option>
              </select>
            </label>
            <label class="chk" style="min-height:44px"><input type="checkbox" data-face-hold> अगले भाव तक बनाए रखें</label>
            </div>
            <small>भाव चुनकर उसे अगले भाव या संवाद के अंत तक रख सकते हैं। बीच में भाव बदलने के लिए दूसरा शब्द चुनें।</small>
          </div>`:''}
        ${premium&&L.humanMotion&&L.eyeAct!==false?`<label>इस शब्द पर नज़र
          <select data-glance style="display:block;width:100%;min-height:44px">
            ${Object.entries(glanceLabels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}
            ${glanceTargets(sc,L).map((o,i)=>`<option value="partner-${i}">${esc(getName(o))} की ओर</option>`).join('')}
          </select></label>
          <div data-gaze-range hidden><label>नज़र कब तक रखें
            <select data-gaze-end style="display:block;width:100%;min-height:44px"></select>
          </label><small>बीच के विराम में भी नज़र बनी रहेगी। नया इशारा आते ही दिशा बदल जाएगी।</small></div>
          <small data-glance-note role="status"></small>
          ${L.joints?.gaze?.length||L.joints?.gazeY?.length||L.wordEyePriority===true?
            `<label class="chk" style="min-height:44px"><input type="checkbox" data-eye-priority ${L.wordEyePriority===true?'checked':''} ${L.locked?'disabled':''}> इस क्लिप में शब्द के इशारे को मैनुअल नज़र पर प्राथमिकता दें</label>`:''}`:''}
        ${premium&&L.eyeAct!==false?`<button type="button" data-blink-word style="width:100%;min-height:44px">शब्द के अंत पर पलक झपकाएँ</button>`:''}
        <p class="hint" data-word-note role="status"></p>
      </div>
      <label>होंठ की मुद्रा कितनी देर रखें
        <select data-lip-hold style="min-height:44px;width:100%">
          ${[40,80,120,160,200,240].map(ms=>`<option value="${ms}" ${R.lipHold({ms:L.lipHoldMs})===ms?'selected':''}>${ms} मिलीसेकंड</option>`).join('')}
        </select>
      </label>
      <p class="hint">समय चुनें और नीचे मुद्रा दबाएँ। पीली पट्टी उसकी अवधि दिखाती है। दो पट्टियाँ मिलने पर सबसे पास वाली मुद्रा दिखेगी। जबड़े की अलग सेटिंग को पहले रीसेट करें।</p>
      <div class="mv-head"><button data-nudge="-0.04">−40 ms</button><output data-sound-pos></output><button data-nudge="0.04">+40 ms</button></div>
      <div class="mv-head" style="display:flex;flex-wrap:wrap;gap:6px">${Object.entries({...lipShapes,reset:'यह बदलाव हटाएँ'}).map(([v,name])=>`<button type="button" style="min-height:44px" data-viseme="${v}">${name}</button>`).join('')}</div>
      <p class="hint">अपनी आवाज़ इस समय से चुने हुए पात्र की नई लाइन में लगेगी। अभ्यास मोड में बिना ऑडियो मुँह चलता है। मुँह के स्लाइडर को रीसेट करने से आवाज़ का नियंत्रण लौटता है।</p>
    </div>
    <div class="mv-head"><label>इस पात्र का रूप बदलें<select data-skin>${options(Object.fromEntries(Palace.list.map(a=>[a.key,a.name])),getSpec(L).atlas)}</select></label><button data-replace>सभी सीन में यही रूप लगाएँ</button></div>
    <p class="hint">नाम, आवाज़ और टाइमिंग पहले जैसी रहेगी। शरीर की सेटिंग बदलने पर 3D जोड़ चालू होंगे। शाही चेहरे की 8 दिशाएँ हैं।</p><p data-feedback role="status"></p></div>`;
  }
  function bindMotion(el,sc){
    el.motionUpdate=null;
    const get=s=>el.querySelector(s),all=s=>el.querySelectorAll(s),L=motionLayer(sc);
    if(!L){get('[data-catalog]').onclick=()=>{shelf.type='royal';shelf.group=shelf.query='';panel('collection',true)};return}
    sel=L.id;
    if(t<L.start||t>=L.start+L.dur)t=L.start;
    drawProps();draw();
    const local=()=>R.clamp(t-L.start,0,L.dur),group=jointGroups(L)[part],side=jointGroups(L)===Motion.elephantGroups?'T':part===2?'R':'L';
    const status=get('[data-feedback]');
    const refresh=()=>{const pos=el.scrollTop;panel('motion',true);el.scrollTop=pos};
    const dirty=(f,rig=true)=>{if(playing)stop();before();if(rig){L.useRig=true;if(getSpec(L)?.atlas&&L.yaw==null)L.yaw=L.angles?.filter(k=>k.t<=local()).at(-1)?.yaw??0;}f();changed();refresh()};
    const wave=get('[data-speech-wave]'),choice=get('[data-wave-select]');
    const offset=()=> (+L.lipOffset||0)/1000;
    const splitGestures=!!get('[data-word-act="clearHead"]');
    const actionNames={L:'बायाँ हाथ',R:'दायाँ हाथ',nod:splitGestures?'हाँ':'सिर',shake:'ना',bow:'सिर झुकाएँ'};
    const wordBox=get('[data-word-box]'),wordPick=get('[data-word-pick]'),wordNote=get('[data-word-note]');
    let wordLine,wordRows=[],wordStamp;
    const phraseBox=get('[data-phrase-box]'),phraseNext=get('[data-phrase-next]');
    const phraseInfo=get('[data-phrase-info]'),phraseApply=get('[data-phrase-apply]');
    function phraseCheck(line){
      const batch=R.phraseWords(line);
      if(!batch||wordRows.length!==batch.sync.rows.length||
        wordRows.some((r,i)=>r.w!==batch.sync.rows[i].w))return null;
      const anchors=batch.anchors.filter(a=>{
        const pos=line.start+offset()+a.t;
        return pos>=L.start&&pos<L.start+L.dur&&R.talkState(sc,L,pos).line===line;
      });
      return anchors.length?{...batch,anchors}:null;
    }
    function nextAnchor(line,batch){
      const now=t-line.start-offset();
      return batch.anchors.find(a=>a.t>now+.005)||batch.anchors[0];
    }
    phraseNext.onclick=()=>{
      const line=wordLine,batch=phraseCheck(line);
      if(!batch||R.talkState(sc,L,t).line!==line)return;
      const {i,t:at}=nextAnchor(line,batch);
      wordPick.value=String(i);
      voiceSeek(line,at/line.dur);
      phraseInfo.textContent='विराम के बाद “'+wordRows[i].w+'” · '+at.toFixed(3)+' s। शब्द की मौजूदा शुरुआत '+wordRows[i].t.toFixed(3)+' s है।';
    };
    phraseApply.onclick=()=>{
      const line=wordLine;
      if(!line||L.locked||R.wordTrack(line)||R.talkState(sc,L,t).line!==line)return;
      const batch=phraseCheck(line);
      if(!batch)return;
      const i=+wordPick.value;
      applyTiming(line,batch.sync,batch.sync.rows[i].t);
    };
    function showWords(line){
      if(wordLine===line&&wordStamp===line?.wordSync)return;
      cancelReview?.();
      get('[data-review-box]').hidden=true;
      wordLine=line;wordStamp=line?.wordSync;
      wordRows=R.wordTrack(line)||R.estimateWords(line);
      wordBox.hidden=!wordRows.length;
      if(wordBox.hidden)return;
      const actions=new Map();
      for(const k of R.wordActions(line))if(k&&Object.hasOwn(actionNames,k.mode))
        actions.set(k.i,(actions.get(k.i)||'')+' · '+actionNames[k.mode]);
      for(const k of R.propWords(line,L))if(Object.hasOwn(Motion.items,k.item))
        actions.set(k.i,(actions.get(k.i)||'')+' · '+Motion.items[k.item]+' ↑');
      for(const k of R.glanceRanges(line,wordRows)){
        const o=k.dir==='partner'&&glanceTargets(sc,L).find(o=>o.castId===k.target);
        actions.set(k.i,(actions.get(k.i)||'')+' · नज़र '+(k.dir==='partner'?(o?getName(o)+' की ओर':'पात्र उपलब्ध नहीं'):glanceLabels[k.dir])+(k.last>k.i?' → '+(k.last+1):''));
        for(let j=k.i+1;j<=k.last;j++)actions.set(j,(actions.get(j)||'')+' · ↳ नज़र '+(k.i+1)+' से');
      }
      const faces=new Map(R.wordFaces(line).map(k=>[k.i,k]));
      let held=null;
      const faceNote=i=>{
        const key=faces.get(i);
        if(key)held=key.hold===true?key:null;
        return key?' · '+faceLabels[key.mood]+(held?' →':''):held?' · ↳ '+faceLabels[held.mood]:'';
      };
      const blinks=new Set(R.blinkWords(line));
      wordPick.replaceChildren(...wordRows.map((r,i)=>new Option((i+1)+' · '+r.w+'  '+r.t.toFixed(3)+'–'+(r.t+r.d).toFixed(3)+' s'+(actions.get(i)||'')+faceNote(i)+(blinks.has(i)?' · पलक':''),String(i))));
      const now=t-line.start-offset();
      wordPick.value=String(Math.max(0,wordRows.reduce((j,r,i)=>r.t<=now+.001?i:j,0)));
      wordNote.textContent='शब्द चुनें। पीली रेखा शुरुआत और हरी रेखा अंत है। तरंग पर समय चुनकर शुरुआत या अंत तय करें। मूल समय लौटाने से पूरी लाइन का समय वापस आएगा।';
      for(const b of wordBox.querySelectorAll('button:not([data-review-rate]):not([data-review-stop]):not([data-line-review]):not([data-line-step]):not([data-line-jump])'))b.disabled=!!L.locked||(!line.wordBackup&&b.hasAttribute('data-word-reset'));
      const batch=phraseCheck(line);
      phraseBox.hidden=!batch;
      if(batch){
        phraseNext.disabled=false;
        phraseNext.textContent='विराम के बाद जाएँ · '+batch.anchors.length;
        phraseApply.hidden=!!R.wordTrack(line)||!!L.locked;
        phraseInfo.textContent=phraseApply.hidden?
          'विराम पर जाकर समय जाँचें। सहेजे हुए समय नहीं बदलेंगे।':
          'पूरे संवाद के शब्दों का अनुमान आवाज़ के विराम और विराम चिह्नों से लगाएँ। “मूल समय लौटाएँ” से बदलाव वापस ले सकते हैं।';
      }
      const pauses=R.pauseEnds(line),button=get('[data-word-pauses]');
      button.disabled=!!L.locked||!pauses;
      button.textContent=pauses?'विराम से अंत मिलाएँ · '+pauses.changes.length+' शब्द':'विराम के लिए बदलाव नहीं';
    }
    function waveDraw(line){
      showWords(line);
      const p=wave.getContext('2d'),w=wave.width,h=wave.height;
      p.fillStyle='#101d33';p.fillRect(0,0,w,h);
      choice.value=line?.audioId?String(sc.lines.indexOf(line)):'';
      const track=line?.lipDetail,ready=line?.audioId&&track?.id===line.audioId&&track?.data?.length;
      const ratio=line?.dur?R.clamp((t-line.start-offset())/line.dur,0,1):0;
      wave.setAttribute('aria-valuenow',String(Math.round(100*ratio)));
      get('[data-wave-tip]').textContent=!line?.audioId?'ऊपर से अपना संवाद चुनें।':!ready?'डायलॉग में जाकर “आवाज़ फिर जाँचें” दबाएँ।':'तरंग पर टैप करें। बैंगनी निशान आवाज़ का ज़ोर और पीला आपका बदलाव दिखाता है।';
      if(ready){
        const n=Math.ceil(line.dur/track.dt);
        for(let x=0;x<w;x+=3){
          let peak=0;
          for(let i=Math.floor(n*x/w);i<Math.ceil(n*(x+3)/w);i++)peak=Math.max(peak,track.data[i]||0);
          p.fillStyle=x<=w*ratio?'#58e6cb':'#809abb';p.fillRect(x,h/2-peak*.45,2,Math.max(2,peak*.9));
        }
      }
      const contacts=R.frictionTimes(line,L);
      get('[data-friction-box]').hidden=!contacts.length;
      const marks=R.closureTimes(line,L);
      get('[data-closure-box]').hidden=!marks.length;
      if(marks.length){
        get('[data-closure-note]').textContent='गुलाबी निशान ('+marks.length+') · प, ब, म जैसे उच्चारण पर होंठ बंद होने का अनुमान। आपके बदलाव को प्राथमिकता मिलेगी।';
      }
      if(line?.audioId){
        p.fillStyle='#cfa7ff';
        for(const b of R.speechBeats(line))p.fillRect(b.time*w/line.dur-3,h-13,6,13);
        p.fillStyle='#ffbf36';
        for(const key of line.lipKeys||[])if(key?.id===line.audioId&&Number.isFinite(key.t)){
          const x=key.t*w/line.dur,span=R.lipHold(key)*w/(1000*line.dur);
          p.fillRect(x-span/2,6,Math.max(1,span),7);
          p.fillRect(x-1,0,2,16);
        }
        for(let i=0;i<wordRows.length;i++){
          p.fillStyle=i===+wordPick.value?'#fef08a':'#38bdf8';
          p.fillRect(wordRows[i].t*w/line.dur,0,3,i===+wordPick.value?h:17);
        }
        const selected=wordRows[+wordPick.value];
        if(selected){
          p.fillStyle='#4ade80';
          p.fillRect((selected.t+selected.d)*w/line.dur-3,0,3,h);
        }
        p.fillStyle='#ff9047';
        for(const mark of contacts){
          const x=mark*w/line.dur;
          p.fillRect(x-4,h/2-23,8,46);
          p.fillRect(x-12,h/2-24,24,7);
        }
        p.fillStyle='#ff85ba';
        for(const at of marks)p.fillRect(at*w/line.dur-4,h/2-12,8,24);
        p.fillStyle='white';p.fillRect(ratio*w-1,0,3,h);
      }
    }
    const update=()=>{
      if(!el.isConnected||scene()!==sc||!sc.layers.includes(L))return;
      const cv2=get('[data-preview]');if(!cv2)return;
      const pen=cv2.getContext('2d'),spec=getSpec(L);
      if(!spec)return;
      const thumb={...L,keys:[{t:0,x:.5,y:.93,s:spec.atlas ? .78 : .73}],fadeIn:0,fadeOut:0,hidden:false};
      const when=Math.min(t,L.start+L.dur-.001);
      R.drawScene(pen,{...sc,layers:[thumb],cam:null,fx:{},look:''},when,{transparent:true,getImg,getSpec,getName,subtitles:false,charStyle:doc.charStyle});
      const vals=Motion.sample(L,local());
      const sound=R.talkState(sc,L,t);
      waveDraw(sound.line);
      showWordFace();
      const activeKey=sound.manual&&R.lipKeyAt(sound.line,t-sound.line.start-offset());
      get('[data-sound-pos]').textContent=sound.line?.audioId?
        (t-sound.line.start-(+L.lipOffset||0)/1000).toFixed(2)+' s · '+(activeKey?'अपना · '+R.lipHold(activeKey)+' ms':'ऑटो'):'अपना डायलॉग चुनें';
      all('[data-viseme]').forEach(b=>{
        b.disabled=!!L.locked||!sound.line?.audioId||(b.dataset.viseme==='reset'&&!sound.manual);
        b.setAttribute('aria-pressed',String(!!sound.manual&&sound.vis===b.dataset.viseme));
      });
      get('[data-clock]').textContent=local().toFixed(2)+' s';
      get('[data-clockbar]').value=local();
      get('[data-degree]').textContent=get('[data-yaw]').value+'°';
      get('[data-play]').textContent=playing?'Ⅱ रोकें':'▶ चलाएँ';
      const held=R.gripState(L,local()).grips?.[side]||'';
      if(get('[data-grip-now]')){
        get('[data-grip-now]').textContent='अभी · '+(Motion.items[held]||'सामान')+'। सामान छोड़ने के लिए “खाली हाथ” चुनकर बदलाव लगाएँ।';
        get('[data-grip-remove]').disabled=!!L.locked||!(L.gripTrack||[]).some(k=>k&&side in k&&Math.abs(k.t-local())<=.00051);
      }
      const defaults=held?{arm:22,reach:24,bend:69,twist:25,curl:100}:{arm:8,bend:10};
      for(const f of all('[data-joint]')){
        const k=f.dataset.joint,v=Math.round(vals[k]??defaults[k.slice(1)]??0);
        f.value=v;get('[data-val="'+k+'"]').textContent=vals[k]==null?'ऑटो':String(v);
      }
    };
    el.motionUpdate=update;
    function marks(){
      const times=[...new Set(group.slice(1).flatMap(([k])=>(L.joints?.[k]||[]).map(a=>a.t)))].filter(v=>v<=L.dur).sort((a,b)=>a-b);
      get('[data-marks]').innerHTML=times.map(v=>`<button data-at="${v}">◆ ${v.toFixed(2)}s</button>`).join('');
      all('[data-at]').forEach(b=>b.onclick=()=>jump(+b.dataset.at));
    }
    function jump(v){
      cancelReview?.();
      get('[data-review-box]').hidden=true;
      if(playing)stop();
      seek(L.start+v);update();
    }
    const pose=(k,v)=>{
      if(getSpec(L)?.atlas&&L.yaw==null)L.yaw=L.angles?.filter(k=>k.t<=local()).at(-1)?.yaw??0;
      Motion.set(L,k,local(),v);L.useRig=true;
    };
    function drag(f,apply){
      let active=false;
      f.oninput=()=>{if(playing)stop();if(!active){before();active=true}apply(+f.value);draw();update();scheduleSave()};
      f.onchange=()=>{active=false;drawProps();marks();tl.render()};
    }
    all('[data-gesture]').forEach(b=>b.onclick=()=>{
      if(L.locked)return alert('पहले परत का लॉक खोलें');
      dirty(()=>applyGesture(L,local(),b.dataset.gesture));
      get('[data-poses]').open=true;
    });
    all('[data-joint]').forEach(f=>drag(f,v=>pose(f.dataset.joint,v)));
    const turn=v=>{L.yaw=v;L.spin=false;L.useRig=true;delete L.yawTo;delete L.angles};
    drag(get('[data-yaw]'),turn);
    all('[data-angle]').forEach(b=>b.onclick=()=>dirty(()=>turn(+b.dataset.angle)));
    get('[data-clockbar]').oninput=e=>jump(+e.target.value);
    get('[data-actor]').onchange=e=>{stop();sel=e.target.value;refresh()};
    get('[data-stage]').onclick=()=>{panel('motion');ctx.canvas.scrollIntoView({block:'center'})};
    get('[data-play]').onclick=()=>{if(playing)stop();else{if(t<L.start||t>=L.start+L.dur-.03)t=L.start;play('scene')}update()};
    get('[data-expressive]').onchange=e=>dirty(()=>L.autoGesture=e.target.checked,e.target.checked);
    get('[data-listen-react]').onchange=e=>dirty(()=>{L.listen=e.target.checked;if(L.listen)L.autoGesture=true},e.target.checked);
    get('[data-fine-lip]').onchange=e=>dirty(()=>{L.fineLip=e.target.checked;if(L.fineLip)L.smoothLip=true},false);
    const voiceSeek=(line,ratio)=>{
      if(!line?.audioId)return;
      const pos=line.start+offset()+Math.min(Math.max(0,line.dur-.002),ratio*line.dur);
      jump(R.clamp(pos-L.start,0,Math.max(0,L.dur-.002)));
    };
    get('[data-align-closures]').onchange=e=>dirty(()=>{
      L.alignClosures=e.target.checked;
      if(L.alignClosures)L.smoothLip=L.fineLip=L.hindiLip=true;
    },false);
    get('[data-friction]').onclick=()=>{
      const line=R.talkState(sc,L,t).line,marks=R.frictionTimes(line,L);
      if(!marks.length)return;
      const at=t-line.start-offset();
      const target=marks.find(u=>u>at+.005)??marks[0];
      // The unvoiced ending can extend just past the estimated word.
      let best=-1,gap=Infinity;
      wordRows.forEach((r,i)=>{
        const delta=Math.abs(target-r.t-r.d);
        if(/फ़[।,?!….”]*$/u.test(r.w.normalize('NFC'))&&delta<gap){best=i;gap=delta}
      });
      if(best>=0&&gap<.15)wordPick.value=String(best);
      voiceSeek(line,target/line.dur);
    };
    all('[data-closure]').forEach(b=>b.onclick=()=>{
      const line=R.talkState(sc,L,t).line,marks=R.closureTimes(line,L);
      if(!marks.length)return;
      const at=t-line.start-offset(),dir=+b.dataset.closure;
      if(dir<0)marks.reverse();
      const target=marks.find(u=>(u-at)*dir>.005)??marks[0];
      voiceSeek(line,target/line.dur);
    });
    choice.onchange=()=>{
      if(choice.value==='')return;
      const line=sc.lines[+choice.value];
      if((L.lipMode||'auto')!=='auto')return alert('आवाज़ का स्रोत “अपने डायलॉग” चुनें।');
      voiceSeek(line,.02);
    };
    // Audition the original line in isolation. Its audio clock is the master.
    // Only talkState/smoothMouth apply lipOffset, never the audio start.
    const review=get('[data-word-review]'),reviewBox=get('[data-review-box]');
    const reviewNote=get('[data-review-note]'),reviewClock=get('[data-review-clock]');
    const reviewStop=get('[data-review-stop]');
    function reviewFrame(at,source=sc){
      const spec=getSpec(L),human=!!spec?.acc?.premium3dId;
      const small=['sheru_v1','tara_v1','kesar_v1','moti_v1','deepu_v1','golu_v1','chiku_v1'].includes(spec?.preset);
      const scale=human ? 2.45 : small ? 1.85 : 1.56;
      const top=human ? .09 : small ? -.46 : .14;
      const portrait={...L,keys:[{t:0,x:.5,y:top+scale,s:scale}],fadeIn:0,fadeOut:0};
      R.drawScene(review.getContext('2d'),{...source,cam:null,fx:{},look:''},at,{
        transparent:true,getImg,getSpec,getName,subtitles:false,charStyle:doc.charStyle,
        actorPreview:{actor:L,portrait,width:ctx.canvas.width,height:ctx.canvas.height}
      });
    }
    const lineTools=get('[data-line-tools]'),lineTime=get('[data-line-time]'),lineJump=get('[data-line-jump]');
    // The clock follows recorded audio. A delayed mouth may be on another word.
    // Use the audio clock for playback, and translate mouth markers only once.
    // Round to the slider precision before testing endpoints or advancing.
    function sealMarks(line){
      const lag=offset();
      return [...new Set(R.closureTimes(line,L).map(m=>Math.round((m+lag)*1000))
        .filter(ms=>ms/1000>=+lineTime.min&&ms/1000<=+lineTime.max&&
          R.talkState(sc,L,line.start+ms/1000).line===line))].sort((a,b)=>a-b);
    }
    let reviewBuffer;
    function detailWave(line,u){
      const buf=reviewBuffer,ms=Math.round(u*1000),marks=sealMarks(line);
      const pen=get('[data-lip-detail]').getContext('2d');
      const x=v=>360+Math.round(v*1000)-ms;
      const a=x(+lineTime.min),b=x(+lineTime.max)+1;
      pen.fillStyle='#0c1220';pen.fillRect(0,0,720,120);
      pen.save();pen.beginPath();pen.rect(a,0,b-a,120);pen.clip();
      pen.fillStyle='#20334a';pen.fillRect(0,0,720,120);
      pen.fillStyle='#3f5671';
      for(let i=0;i<720;i+=40)pen.fillRect(i,0,2,120);
      // Four milliseconds per bar, peak across channels. No full-track copy.
      const channels=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i));
      const sample=i=>Math.round((ms+i-360)*buf.sampleRate/1000);
      pen.fillStyle='#71e1de';
      for(let i=0;i<720;i+=4){
        let peak=0;
        const lo=Math.max(0,sample(Math.max(i,a))),hi=Math.min(buf.length,sample(Math.min(i+4,b)));
        for(const ch of channels)for(let j=lo;j<hi;j++)peak=Math.max(peak,Math.abs(ch[j]));
        const h=Math.max(1,Math.round(48*Math.sqrt(Math.min(1,peak))));
        pen.fillRect(i,60-h,3,2*h);
      }
      pen.fillStyle='#ffbf36';
      for(const k of Array.isArray(line.lipKeys)?line.lipKeys:[]){
        if(k?.id!==line.audioId||!Number.isFinite(k.t))continue;
        const w=R.lipHold(k);
        pen.fillRect(x(k.t+offset())-w/2,106,w,12);
      }
      pen.fillStyle='#ff90bd';
      for(const m of marks)pen.fillRect(356+m-ms,0,8,44);
      pen.restore();
      pen.fillStyle='#fff';pen.fillRect(358,0,4,120);
      get('[data-seals]').hidden=!marks.length;
      if(!marks.length)return;
      const index=marks.indexOf(ms);
      get('[data-seal-note]').textContent='गुलाबी निशान पर होंठ बंद होने का अनुमान है।'+
        (index<0?'':' '+(index+1)+' / '+marks.length);
      for(const btn of all('[data-seek-seal]')){
        const dir=+btn.dataset.seekSeal;
        btn.disabled=!marks.some(m=>(m-ms)*dir>0);
      }
    }
    function overlapsFrame(line,at,except){
      return Array.isArray(line.lipKeys)&&line.lipKeys.some(k=>k!==except&&k?.id===line.audioId&&
        Number.isFinite(k.t)&&Math.abs(k.t-at)<(R.lipHold(k)+40)/2000-1e-8);
    }
    function adjacentKey(line,u,dir){
      let best;
      for(const k of Array.isArray(line.lipKeys)?line.lipKeys:[]){
        if(k?.id!==line.audioId||!Number.isFinite(k.t)||k.t<0||k.t>=line.dur)continue;
        const v=Math.round((k.t+offset())*1000)/1000;
        if(v<+lineTime.min||v>+lineTime.max||(v-u)*dir<.0005||
           R.talkState(sc,L,line.start+v).line!==line)continue;
        if(best==null||(best-v)*dir>0)best=v;
      }
      return best;
    }
    // Move only isolated single-frame edits. A longer or off-grid neighbour
    // can overlap the new window even when its centre is outside that window.
    function nudgeTarget(line,u,ms){
      if(![-40,40].includes(ms)||L.locked||L.joints?.jaw?.length||L.lipPower===0)return;
      const at=u-offset(),key=R.lipKeyAt(line,at);
      if(!key||R.lipHold(key)!==40||Math.abs(key.t-at)>=.00001)return;
      const next=(Math.round(u*1000)+ms)/1000;
      const dest=Math.round((next-offset())*1000)/1000;
      if(next<+lineTime.min||next>+lineTime.max||dest<0||dest>=line.dur||
         R.talkState(sc,L,line.start+next).line!==line)return;
      if(line.lipKeys.some(k=>k!==key&&k?.id===line.audioId&&
        Math.abs(k.t-dest)<(R.lipHold(k)+40)/2000-1e-8))return;
      return {key,next,dest};
    }
    function lineFrame(line,u,source=sc){
      reviewFrame(line.start+u,source);
      const at=v=>wordRows.find(r=>r.t<=v&&v<r.t+r.d)?.w||'विराम';
      const mouth=u-offset(),inside=R.talkState(sc,L,line.start+u).line===line;
      const label='आवाज़ '+u.toFixed(3)+' s · '+at(u);
      get('[data-line-mouth]').textContent=inside?'होंठ '+mouth.toFixed(3)+' s · '+at(mouth):'होंठ · संवाद से बाहर';
      reviewClock.textContent=label;
      lineTime.value=String(u);
      lineTime.setAttribute('aria-valuetext',label);
      lineJump.disabled=!inside;
      get('[data-frame-replay]').hidden=!!cancelReview;
      if(!cancelReview){
        detailWave(line,u);
        const keys=Array.isArray(line.lipKeys)?line.lipKeys:[];
        get('[data-auto-box]').hidden=!keys.some(k=>k?.id===line.audioId&&
          Math.abs(k.t-mouth)<.36+R.lipHold(k)/2000);
      }
      if(!cancelReview)for(const b of all('[data-key-seek]'))
        b.disabled=adjacentKey(line,u,+b.dataset.keySeek)==null;
      const edit=get('[data-frame-edit]');
      edit.hidden=!inside||!!cancelReview||L.locked||!!getSpec(L)?.atlas&&!L.useRig;
      if(edit.hidden)return;
      const key=R.lipKeyAt(line,mouth);
      const exact=key&&R.lipHold(key)===40&&Math.abs(key.t-mouth)<.00001;
      const blocked=L.joints?.jaw?.length||L.lipPower===0;
      const overlap=!key&&overlapsFrame(line,mouth);
      get('[data-frame-set]').disabled=!!blocked||!!key&&!exact||overlap;
      get('[data-frame-clear]').disabled=!exact;
      get('[data-lip-shift-box]').hidden=!exact||!!blocked;
      if(exact)for(const b of all('[data-lip-shift]'))b.disabled=!nudgeTarget(line,u,+b.dataset.lipShift);
      get('[data-frame-status]').textContent=blocked?'पहले जबड़ा और मुँह की हरकत जाँचें।':
        overlap?'यह फ़्रेम पास की मुद्रा से टकराता है। दूसरा समय चुनें।':
        key&&!exact?'यहाँ पहले से मुद्रा है। बदलाव के लिए नीचे समय के नियंत्रण देखें।':
        key?'अपनी मुद्रा · '+Array.from(get('[data-frame-shape]').options).find(o=>o.value===key.v)?.textContent:'आवाज़ के अनुसार';
    }
    async function reviewWord(rate,whole=false,center=null,automatic=false){
      const line=wordLine,index=+wordPick.value,row=wordRows[index];
      if(!line?.audioId||!row||R.talkState(sc,L,t).line!==line)return;
      if(playing)stop();
      cancelReview?.();
      const id=line.audioId,origin=t;
      let src,frame;
      function finish(msg=''){
        if(cancelReview!==finish)return;
        cancelReview=null;
        cancelAnimationFrame(frame);
        if(src){src.onended=null;try{src.stop()}catch{}src.disconnect()}
        reviewStop.disabled=true;
        reviewNote.textContent=msg;
        reviewBox.hidden=!msg;
        if(msg&&whole&&!lineTools.hidden&&wordLine===line&&review.isConnected)
          lineFrame(line,+lineTime.value);
      }
      cancelReview=finish;
      const valid=()=>cancelReview===finish&&review.isConnected&&!el.hidden&&!wordBox.hidden&&
        curPanel==='motion'&&scene()===sc&&sel===L.id&&wordLine===line&&line.audioId===id&&
        t===origin&&wordPick.value===String(index)&&!playing;
      lineTools.hidden=true;
      reviewBox.hidden=false;
      review.scrollIntoView({block:"nearest",inline:"nearest"});
      reviewNote.textContent='आवाज़ खुल रही है…';
      reviewClock.textContent='';
      reviewStop.disabled=false;
      try{
        const a=ac();
        if(a.state==='suspended')await a.resume();
        const buf=await S.audio(id,a);
        if(!valid())return finish();
        if(!buf)return finish('इस संवाद की रिकॉर्डिंग नहीं मिली।');
        let from=Math.max(0,whole?0:row.t-.12,L.start-line.start);
        let to=Math.min(buf.duration,line.dur,whole?Infinity:row.t+row.d+.12,L.start+L.dur-line.start,R.sceneLength(sc)-line.start);
        if(!(from<to&&(whole||(from<row.t+row.d&&to>row.t))))return finish('चुना हुआ हिस्सा रिकॉर्डिंग या पात्र की अवधि से बाहर है।');
        // The original recording and line timings are shared. Never touch the saved keys.
        const source=automatic?{...sc,lines:sc.lines.map(l=>l===line?{...l,lipKeys:[]}:l)}:sc;
        const title=automatic?'ऑटो लिप-सिंक · सुधार सुरक्षित हैं':center!=null?'चुना हिस्सा':whole?'पूरा संवाद':row.w;
        if(whole){
          const lo=Math.ceil(from*1000),hi=Math.ceil(to*1000)-1;
          if(lo>hi)return finish('संवाद बहुत छोटा है।');
          lineTime.min=String(lo/1000);lineTime.max=String(hi/1000);
          if(center!=null){
            from=Math.max(from,center-.36);
            to=Math.min(to,center+.36);
            if(!(from<to))return finish('चुना समय रिकॉर्डिंग से बाहर है।');
          }
          reviewBuffer=buf;
          lineTools.hidden=false;
          const active=()=>!reviewBox.hidden&&!lineTools.hidden&&review.isConnected&&
            wordLine===line&&line.audioId===id&&scene()===sc&&sel===L.id&&!playing;
          function inspect(ms){
            if(!active())return;
            cancelReview?.('प्रीव्यू रोका गया।');
            lineFrame(line,R.clamp(ms,lo,hi)/1000);
          }
          get('[data-auto-review]').onclick=()=>{
            if(active()&&!cancelReview)reviewWord(.5,true,+lineTime.value,true);
          };
          get('[data-audition]').onclick=()=>{
            if(active()&&!cancelReview)reviewWord(.5,true,+lineTime.value);
          };
          for(const b of all('[data-seek-seal]'))b.onclick=()=>{
            if(!active()||cancelReview)return;
            const dir=+b.dataset.seekSeal,ms=Math.round(+lineTime.value*1000);
            const marks=sealMarks(line);
            if(dir<0)marks.reverse();
            const next=marks.find(m=>(m-ms)*dir>0);
            if(next!=null)inspect(next);
          };
          for(const b of all('[data-key-seek]'))b.onclick=()=>{
            const v=adjacentKey(line,+lineTime.value,+b.dataset.keySeek);
            if(v!=null)inspect(Math.round(v*1000));
          };
          lineTime.oninput=()=>inspect(Math.round(+lineTime.value*1000));
          all('[data-line-step]').forEach(b=>b.onclick=()=>inspect(Math.round(+lineTime.value*1000)+Number(b.dataset.lineStep)));
          // Edit the displayed mouth time without moving the main playhead.
          // Keep longer keys and neighbouring frame centres intact.
          function correct(clear){
            if(!active()||cancelReview||L.locked||L.joints?.jaw?.length||L.lipPower===0||
               get('[data-frame-edit]').hidden)return;
            const u=+lineTime.value,at=u-offset();
            if(at<0||at>=line.dur||R.talkState(sc,L,line.start+u).line!==line)return;
            const key=R.lipKeyAt(line,at);
            if(key&&(R.lipHold(key)!==40||Math.abs(key.t-at)>=.00001))return;
            const shape=clear?'reset':get('[data-frame-shape]').value;
            if(!key&&overlapsFrame(line,at))return;
            if(clear?!key:key?.v===shape)return;
            before();
            R.setLipKey(line,at,shape,40);
            changed();update();lineFrame(line,u);
          }
          for(const b of all('[data-lip-shift]'))b.onclick=()=>{
            if(!active()||cancelReview||get('[data-frame-edit]').hidden)return;
            const move=nudgeTarget(line,+lineTime.value,+b.dataset.lipShift);
            if(!move)return;
            before();
            line.lipKeys=line.lipKeys.map(k=>k===move.key?{...k,t:move.dest}:k);
            changed();update();lineFrame(line,move.next);
          };
          get('[data-frame-set]').onclick=()=>correct(false);
          get('[data-frame-clear]').onclick=()=>correct(true);
          lineJump.onclick=()=>{
            if(!active())return;
            const pos=line.start+Number(lineTime.value);
            if(R.talkState(sc,L,pos).line!==line)return;
            const localTime=pos-line.start-offset();
            const selected=wordRows.findIndex(r=>r.t<=localTime+.000001&&localTime<r.t+r.d);
            if(selected>=0)wordPick.value=String(selected);
            jump(pos-L.start);
          };
        }
        const paint=u=>{
          if(whole)return lineFrame(line,u,source);
          reviewFrame(line.start+u);
          reviewClock.textContent=u.toFixed(3)+' s · '+(u<row.t?'पहले':u<row.t+row.d?row.w:'बाद');
        };
        paint(from);
        src=a.createBufferSource();
        src.buffer=buf;
        src.playbackRate.value=rate;
        const gain=a.createGain();
        src.connect(gain);gain.connect(a.destination);
        const start=a.currentTime+.025,end=start+(to-from)/rate;
        const ramp=Math.min(.004,(end-start)/4);
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(1,start+ramp);
        gain.gain.setValueAtTime(1,end-ramp);
        gain.gain.linearRampToValueAtTime(0,end);
        src.onended=()=>{
          if(!valid())return finish();
          if(center!=null)lineTime.value=String(center);
          finish('प्रीव्यू पूरा · '+title+' · '+rate+'×');
        };
        src.start(start,from,to-from);
        reviewNote.textContent=title+' · '+rate+'×';
        const tick=()=>{
          if(!valid())return finish();
          try{
            const u=from+Math.max(0,a.currentTime-start)*rate;
            if(u<to){paint(u);frame=requestAnimationFrame(tick)}
          }catch{finish('प्रीव्यू नहीं खुला।')}
        };
        frame=requestAnimationFrame(tick);
      }catch{finish('आवाज़ नहीं चली। रिकॉर्डिंग जाँचें और फिर दबाएँ।')}
    }
    all('[data-review-rate]').forEach(b=>b.onclick=()=>reviewWord(+b.dataset.reviewRate));
    all('[data-line-review]').forEach(b=>b.onclick=()=>reviewWord(+b.dataset.lineReview,true));
    reviewStop.onclick=()=>cancelReview?.('प्रीव्यू रोका गया।');
    wordPick.onchange=()=>{
      cancelReview?.();
      reviewBox.hidden=true;
      const row=wordRows[+wordPick.value];
      if(row&&wordLine)voiceSeek(wordLine,row.t/wordLine.dur);
    };
    const glance=get('[data-glance]');
    const targets=glanceTargets(sc,L);
    const priority=get('[data-eye-priority]');
    if(priority)priority.onchange=()=>{
      if(L.locked)return;
      if(playing)stop();
      before();
      if(priority.checked)L.wordEyePriority=true;else delete L.wordEyePriority;
      changed();showWordFace();
    };
    const fixedEye=dir=>dir==='auto'?false:dir.startsWith('partner-')?
      fixedEye('left')&&fixedEye('up'):(wordLine?.gestureStyle==='manual'||
      (L.wordEyePriority!==true&&L.joints?.[dir==='left'||dir==='right'?'gaze':'gazeY']?.length));
    if(glance)glance.onchange=()=>{
      const line=wordLine,i=+wordPick.value,row=wordRows[i],dir=glance.value;
      if(!row||!line||L.locked||fixedEye(dir)||R.talkState(sc,L,t).line!==line)return;
      const pos=line.start+offset()+row.t+row.d*.5;
      if(pos<L.start||pos>=L.start+L.dur||R.talkState(sc,L,pos).line!==line){showWordFace();return}
      const target=dir.startsWith('partner-')?targets[+dir.slice(8)]:null;
      dirty(()=>{if(R.setGlance(line,i,target?'partner':dir,target?.castId))t=pos},false);
    };
    const gazeEnd=get('[data-gaze-end]');
    let rangeRows,rangeStart,rangeLimit;
    if(gazeEnd)gazeEnd.onchange=()=>{
      const line=wordLine,i=+wordPick.value,row=wordRows[i],until=+gazeEnd.value;
      const cue=R.glanceRanges(line,wordRows).find(k=>k.i===i);
      if(!cue||!row||L.locked||gazeEnd.disabled||until===cue.last||R.talkState(sc,L,t).line!==line){showWordFace();return}
      const pos=line.start+offset()+row.t+row.d*.5;
      if(pos<L.start||pos>=L.start+L.dur||R.talkState(sc,L,pos).line!==line){showWordFace();return}
      dirty(()=>{if(R.setGlance(line,i,cue.dir,cue.target,until))t=pos},false);
    };
    const blinkButton=get('[data-blink-word]');
    if(blinkButton)blinkButton.onclick=()=>{
      const line=wordLine,i=+wordPick.value,row=wordRows[i];
      if(!row||L.locked||L.joints?.blink?.length||!line||R.talkState(sc,L,t).line!==line)return;
      const on=!R.blinkWords(line).includes(i);
      const at=line.start+offset()+R.blinkTime(line,row);
      if(on&&(at<L.start||at>=L.start+L.dur||R.talkState(sc,L,at).line!==line)){
        wordNote.textContent='इस समय पात्र या संवाद उपलब्ध नहीं है।';return;
      }
      dirty(()=>{R.setBlinkWord(line,i,on);t=line.start+offset()+row.t},false);
    };
    const propSelectors=Array.from(all('[data-prop-word]'));
    for(const picker of propSelectors)picker.onchange=()=>{
      const line=wordLine,i=+wordPick.value,side=picker.dataset.propWord,level=+picker.value;
      if(!line||L.locked||R.talkState(sc,L,t).line!==line)return;
      const target=R.propAtWord(line,L,i,side);
      if(level&&(!target||R.talkState(sc,L,target.t).line!==line)){showWordFace();return}
      dirty(()=>{
        if(R.setPropWord(line,L,i,side,level)&&target)t=target.t;
      },false);
    };
    function showWordFace(){
      if(glance&&!wordBox.hidden){
        glance.disabled=!!L.locked;
        for(const option of glance.options)option.disabled=!!fixedEye(option.value);
        const i=+wordPick.value,ranges=R.glanceRanges(wordLine,wordRows);
        const cue=ranges.find(k=>k.i===i),prior=ranges.find(k=>k.i<i&&k.last>=i);
        const idx=targets.findIndex(o=>o.castId===cue?.target);
        const partner=cue?.dir==='partner';
        glance.value=partner?'partner-'+idx:cue?.dir||'auto';
        get('[data-gaze-range]').hidden=!cue||cue.limit<=i;
        gazeEnd.disabled=!!L.locked||!cue||(partner&&idx<0)||!!fixedEye(glance.value);
        if(cue&&(rangeRows!==wordRows||rangeStart!==i||rangeLimit!==cue.limit)){
          rangeRows=wordRows;rangeStart=i;rangeLimit=cue.limit;
          const options=[];
          for(let j=i;j<=cue.limit;j++)options.push(new Option(j===i?'केवल यही शब्द':(j+1)+' · '+wordRows[j].w+' तक',String(j)));
          gazeEnd.replaceChildren(...options);
        }
        if(cue)gazeEnd.value=String(cue.last);
        get('[data-glance-note]').textContent=wordLine?.gestureStyle==='manual'?'मैनुअल अभिनय में शब्द पर नज़र बंद है।':
          prior?'“'+wordRows[prior.i].w+'” से नज़र का इशारा जारी है। यहाँ नई दिशा चुन सकते हैं।':
          partner&&idx<0?'चुना पात्र उपलब्ध नहीं है। दूसरा पात्र चुनें या अपने आप पर लौटें।':
          partner&&!fixedEye('left')&&!fixedEye('up')?'इस शब्द पर नज़र चुने पात्र के साथ चलेगी, जब वह सीन में दिखेगा।':
          fixedEye('left')||fixedEye('up')?
          'मैनुअल नज़र वाली दिशा में शब्द का इशारा नहीं लगेगा।':L.wordEyePriority===true?
          'इशारे के बाद नज़र अपने कीफ़्रेम पर लौटेगी। सिर के कीफ़्रेम नहीं बदलेंगे।':'बाएँ और दाएँ स्क्रीन की ओर से हैं।';
      }
      if(blinkButton&&!wordBox.hidden){
        const on=R.blinkWords(wordLine).includes(+wordPick.value),manual=!!L.joints?.blink?.length;
        blinkButton.disabled=!!L.locked||manual;
        blinkButton.setAttribute('aria-pressed',String(on));
        blinkButton.textContent=manual?'पलक का मैनुअल नियंत्रण चालू है':on?'इस शब्द से पलक का इशारा हटाएँ':'शब्द के अंत पर पलक झपकाएँ';
      }
      if(splitGestures&&!wordBox.hidden){
        const i=+wordPick.value,keys=R.wordActions(wordLine).filter(k=>k?.i===i).map(k=>k.mode);
        for(const picker of propSelectors){
          const side=picker.dataset.propWord,box=picker.closest('[data-prop-row]');
          const target=R.propAtWord(wordLine,L,i,side);
          const prior=R.propWords(wordLine,L).find(k=>k.i===i&&k.side===side);
          box.hidden=!target&&!prior;
          if(box.hidden)continue;
          const stale=prior&&target?.item!==prior.item;
          const item=Motion.items[prior?.item||target?.item];
          const label=(side==='R'?'दायाँ':'बायाँ')+' हाथ · '+item+' · “'+wordRows[i].w+'”';
          box.querySelector('[data-prop-title]').textContent=label+(stale?' · निष्क्रिय, पहले मूल हरकत चुनें':'');
          picker.disabled=!!L.locked;
          for(const o of picker.options)o.disabled=o.value!=='0'&&(!target||!!stale);
          picker.value=String(prior?.level||0);
        }
        const hand=keys.find(k=>k==='L'||k==='R'),head=keys.find(k=>['nod','shake','bow'].includes(k));
        get('[data-gesture-caption]').textContent='“'+wordRows[i]?.w+'” पर इशारा · '+([hand,head].filter(Boolean).map(k=>actionNames[k]).join(' + ')||'कोई नहीं');
        all('[data-word-act]').forEach(b=>{
          const m=b.dataset.wordAct;
          b.disabled=!!L.locked||(m==='clearHand'&&!hand)||(m==='clearHead'&&!head);
          if(!m.startsWith('clear'))b.setAttribute('aria-pressed',String(keys.includes(m)));
        });
      }
      const caption=get('[data-face-caption]');
      if(!caption||wordBox.hidden)return;
      const i=+wordPick.value,row=wordRows[i];
      if(!row)return;
      const keys=R.wordFaces(wordLine),face=keys.find(k=>k.i===i),mood=face?.mood;
      const prev=keys.reduce((p,k)=>k.i<i&&(!p||p.i<k.i)?k:p,null);
      const inherited=prev?.hold===true&&!face;
      const hold=get('[data-face-hold]');
      hold.checked=face?.hold===true;
      hold.disabled=!!L.locked||!face;
      const strength=get('[data-face-amount]');
      get('[data-face-level]').hidden=!face;
      strength.disabled=!!L.locked||!face;
      strength.value=String(R.faceAmount(face));
      caption.textContent='“'+row.w+'” पर भाव · '+(faceLabels[mood]||(inherited?faceLabels[prev.mood]+' · “'+wordRows[prev.i].w+'” से जारी':'संवाद के अनुसार'));
      all('[data-word-face]').forEach(b=>{
        const active=mood===b.dataset.wordFace;
        b.disabled=!!L.locked||(!mood&&b.dataset.wordFace==='clear');
        b.setAttribute('aria-pressed',String(active));
        b.style.outline=active?'2px solid #58e6cb':'';
      });
    }
    const hold=get('[data-face-hold]');
    if(hold)hold.onchange=()=>{
      const line=wordLine,i=+wordPick.value,row=wordRows[i],value=hold.checked;
      const face=R.wordFaces(line).find(k=>k.i===i);
      if(!face||!row||L.locked||R.talkState(sc,L,t).line!==line){showWordFace();return}
      const pos=line.start+offset()+row.t+row.d*.5;
      if(pos<L.start||pos>=L.start+L.dur||R.talkState(sc,L,pos).line!==line){showWordFace();return}
      dirty(()=>{if(R.setWordFace(line,i,face.mood,R.faceAmount(face),value))t=pos},false);
    };
    const amount=get('[data-face-amount]');
    if(amount)amount.onchange=()=>{
      const line=wordLine,i=+wordPick.value,row=wordRows[i],value=+amount.value;
      const face=R.wordFaces(line).find(k=>k.i===i);
      if(!face||!row||L.locked||value===R.faceAmount(face)||R.talkState(sc,L,t).line!==line)return;
      const pos=line.start+offset()+row.t+row.d*.5;
      if(pos<L.start||pos>=L.start+L.dur||R.talkState(sc,L,pos).line!==line){showWordFace();return}
      dirty(()=>{if(R.setWordFace(line,i,face.mood,value))t=pos},false);
    };
    all('[data-word-face]').forEach(b=>b.onclick=()=>{
      const line=wordLine,i=+wordPick.value,row=wordRows[i],mood=b.dataset.wordFace;
      if(L.locked||!row||!line?.audioId||R.talkState(sc,L,t).line!==line)return;
      const pos=line.start+offset()+row.t+row.d*.5;
      if(pos<L.start||pos>=L.start+L.dur||R.talkState(sc,L,pos).line!==line){
        wordNote.textContent='इस समय पात्र या संवाद उपलब्ध नहीं है।';return;
      }
      if(R.wordFaces(line).some(k=>k.i===i&&k.mood===mood))return;
      dirty(()=>{if(R.setWordFace(line,i,mood,+amount.value))t=pos},false);
    });
    all('[data-word-act]').forEach(b=>b.onclick=()=>{
      const line=wordLine,i=+wordPick.value,row=wordRows[i],mode=b.dataset.wordAct;
      if(!line||!row||L.locked||R.talkState(sc,L,t).line!==line)return;
      const at=line.start+offset()+row.t+Math.min(.16,row.d*.38);
      if(!mode.startsWith('clear')&&line.gestureStyle==='manual'){wordNote.textContent='पहले संवाद के मैनुअल इशारे बंद करें।';return}
      if(mode==='L'||mode==='R'){
        const act=R.cueAt(L,at-L.start)?.action||L.action||'idle';
        if(!['idle','talk'].includes(act)){wordNote.textContent='इस समय पात्र खड़ा नहीं है। सिर का इशारा चुनें।';return}
        const state=R.gripState(L,at-L.start);
        if(state.grips?.[mode]||state.gripReach?.[mode]){wordNote.textContent='इस हाथ में सामान है। खाली हाथ चुनें।';return}
        if(['arm','bend','reach'].some(k=>L.joints?.[mode+k]?.length)){wordNote.textContent='इस हाथ की मुद्रा पहले से तय है।';return}
      }
      if(!mode.startsWith('clear')&&(at<L.start||at>=L.start+L.dur||R.talkState(sc,L,at).line!==line)){
        wordNote.textContent='इस समय पात्र या संवाद उपलब्ध नहीं है।';return;
      }
      if((mode==='shake'&&L.joints?.turn?.length)||(['nod','bow'].includes(mode)&&L.joints?.headPitch?.length)){wordNote.textContent='सिर की मुद्रा पहले से तय है।';return}
      dirty(()=>{
        R.markWord(line,i,mode,splitGestures);
        t=R.clamp(at,L.start,L.start+L.dur-.001);
      },false);
    });
    function setWord(delta,edge='start'){
      const line=wordLine,i=+wordPick.value;
      if(!line||!wordRows[i]||L.locked||R.talkState(sc,L,t).line!==line)return;
      const row=wordRows[i],base=row.t+(edge==='end'?row.d:0);
      const at=Math.round(1000*(delta==null?t-line.start-offset():base+delta/1000))/1000;
      const sync=R.moveWord(line,i,at,edge);
      if(!sync){wordNote.textContent='यह समय पड़ोसी शब्द से टकराता है। दूसरा समय चुनें।';return}
      applyTiming(line,sync,edge==='end'?at-.002:at);
    }
    function applyTiming(line,sync,pos){
      dirty(()=>{
        if(line.wordBackup?.id!==line.audioId||line.wordBackup?.text!==line.text)
          line.wordBackup={id:line.audioId,text:line.text,sync:R.wordTrack(line)?line.wordSync:null,words:line.words};
        line.wordSync=sync;
        line.words=sync.rows.map(({w,t,d})=>({w,t,d}));
        L.hindiLip=true;L.smoothLip=true;
        t=R.clamp(line.start+offset()+pos,L.start,L.start+L.dur-.001);
      },false);
    }
    all('[data-word-shift]').forEach(b=>b.onclick=()=>setWord(+b.dataset.wordShift));
    get('[data-word-place]').onclick=()=>setWord(null);
    all('[data-word-end]').forEach(b=>b.onclick=()=>setWord(b.dataset.wordEnd===''?null:+b.dataset.wordEnd,'end'));
    get('[data-word-pauses]').onclick=()=>{
      const line=wordLine;
      if(!line||L.locked||R.talkState(sc,L,t).line!==line)return;
      const batch=R.pauseEnds(line);
      if(batch)applyTiming(line,batch.sync,wordRows[+wordPick.value]?.t??0);
    };
    get('[data-word-reset]').onclick=()=>{
      const line=wordLine,backup=line?.wordBackup;
      if(!backup||L.locked||backup.id!==line.audioId||backup.text!==line.text)return;
      dirty(()=>{
        if(backup.sync)line.wordSync=backup.sync;else delete line.wordSync;
        line.words=backup.words;delete line.wordBackup;
      },false);
    };
    wave.onclick=e=>{
      const rect=wave.getBoundingClientRect();
      voiceSeek(R.talkState(sc,L,t).line,R.clamp((e.clientX-rect.left)/rect.width,0,1));
    };
    wave.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
      e.preventDefault();
      const l=R.talkState(sc,L,t).line;
      if(l)voiceSeek(l,e.key==='Home'?0:e.key==='End'?1:R.clamp((t-l.start-offset()+(e.key==='ArrowRight'?.04:-.04))/l.dur,0,1));
    };
    get('[data-hindi-lip]').onchange=e=>dirty(()=>{
      L.hindiLip=e.target.checked;if(L.hindiLip)L.smoothLip=true;
    },false);
    all('[data-nudge]').forEach(b=>b.onclick=()=>jump(R.clamp(local()+Number(b.dataset.nudge),0,Math.max(0,L.dur-.001))));
    get('[data-lip-hold]').disabled=!!L.locked;
    const steady=get('[data-steady-jaw]');
    steady.disabled=!!L.locked||L.smoothLip===false;
    steady.onchange=()=>{
      if(L.locked||L.smoothLip===false)return;
      dirty(()=>{
        if(steady.checked)L.steadyJaw=true;
        else delete L.steadyJaw;
      },false);
    };
    const vowels=get('[data-clear-vowels]');
    vowels.disabled=steady.disabled||L.steadyJaw!==true;
    vowels.onchange=()=>{
      if(vowels.disabled||L.locked||L.smoothLip===false||L.steadyJaw!==true)return;
      dirty(()=>{
        if(vowels.checked)L.clearVowels=true;
        else delete L.clearVowels;
      },false);
    };
    get('[data-soft-lips]').disabled=!!L.locked;
    get('[data-soft-lips]').onchange=e=>{
      if(L.locked)return;
      dirty(()=>{
        L.softLips=e.target.checked;
        if(L.softLips)L.hindiLip=L.smoothLip=true;
      },false);
    };
    all('[data-viseme]').forEach(b=>b.onclick=()=>{
      const ln=R.talkState(sc,L,t).line;
      if(!ln?.audioId||L.locked)return;
      const at=t-ln.start-(+L.lipOffset||0)/1000,v=b.dataset.viseme;
      const ms=R.lipHold({ms:+get('[data-lip-hold]').value});
      dirty(()=>{
        if(R.setLipKey(ln,at,v,ms)&&v!=='reset')L.lipHoldMs=ms;
      },v!=='reset');
    });
    const partnerSelect=get('[data-speaking-target]');
    if(partnerSelect)partnerSelect.onchange=()=>{
      if(L.locked)return;
      const value=partnerSelect.value;
      const tracks=conversationTracks(sc,L);
      if(value!==''&&!tracks[value])return;
      dirty(()=>{
        if(value==='')delete L.speakingTarget;
        else{
          L.speakingTarget=tracks[value].id;
          L.partnerLook=L.eyeAct=L.autoGesture=true;
        }
      },false);
    };
    const partner=get('[data-partner-look]');
    if(partner)partner.onchange=e=>dirty(()=>{
      if(L.locked)return;
      L.partnerLook=e.target.checked;
      if(L.partnerLook){L.eyeAct=true;L.autoGesture=true}
    },true);
    const steps=get('[data-step-sync]'),eyes=get('[data-eye-act]');
    if(steps)steps.onchange=e=>dirty(()=>{L.stepSync=e.target.checked;if(!L.stepSync)delete L.stepStyle},e.target.checked);
    const pace=get('[data-step-style]');
    if(pace)pace.onchange=e=>dirty(()=>{
      if(e.target.value==='classic')delete L.stepStyle;
      else {L.stepStyle=e.target.value;L.stepSync=true}
    },true);
    const narrow=get('[data-narrow-swing]');
    const softFaces=get('[data-soft-word-faces]');
    if(softFaces)softFaces.onchange=()=>{
      if(L.locked)return;
      const checked=softFaces.checked;
      dirty(()=>{if(checked)L.softWordFaces=true;else delete L.softWordFaces},false);
    };
    if(narrow)narrow.onchange=()=>{
      if(L.locked)return;
      const checked=narrow.checked;
      dirty(()=>{if(checked)L.narrowSwing=true;else delete L.narrowSwing},false);
    };
    const armSwing=get('[data-arm-swing]');
    if(armSwing)armSwing.onchange=()=>{
      if(L.locked||![0,50,100,135].includes(+armSwing.value))return;
      dirty(()=>{L.armSwing=+armSwing.value},false);
    };
    if(eyes)eyes.onchange=e=>dirty(()=>{L.eyeAct=e.target.checked;if(L.eyeAct)L.autoGesture=true},e.target.checked);
    const speechDetail=get('[data-speech-detail]');
    if(speechDetail)speechDetail.onchange=e=>{
      if(!L.locked)dirty(()=>L.speechDetail=e.target.checked,false);
    };
    get('[data-smooth-lip]').onchange=e=>dirty(()=>L.smoothLip=e.target.checked,false);
    get('[data-intensity]').onchange=e=>dirty(()=>{L.gestureGain=+e.target.value;L.autoGesture=true});
    get('[data-mirror]').onclick=()=>dirty(()=>L.flip=!L.flip,false);
    get('[data-full]').onclick=()=>dirty(()=>L.spin=!L.spin);
    all('[data-part]').forEach(b=>b.onclick=()=>{part=+b.dataset.part;refresh()});
    all('[data-field]').forEach(f=>f.onchange=async()=>{
      const key=f.dataset.field;
      if(f.value==='voice'){
        if(!sc.voice?.assetId){f.value=L.lipMode||'auto';return alert('ऑडियो पैनल में पहले सीन की आवाज़ जोड़ें या अपनी आवाज़ चुनें।')}
        await lipFromVoice(sc);
      }
      dirty(()=>{L[key]=f.type==='number'?R.clamp(+f.value,+f.min,+f.max):f.value},['action','expr'].includes(key));
    });
    if(get('[data-grip]')){
      for(const selector of ['[data-grip]','[data-grip-choice]','[data-grip-set]'])get(selector).disabled=!!L.locked;
      const direction=get('[data-grip-mode]');
      if(direction){
        direction.disabled=!!L.locked;
        direction.onchange=()=>{
          const mode=direction.value;
          if(L.locked||!['auto','hand','level','classic'].includes(mode))return;
          dirty(()=>{L.gripMode={...L.gripMode,[side]:mode}});
        };
      }
      get('[data-grip]').onchange=e=>{
        if(L.locked)return;
        const item=e.target.value;
        dirty(()=>{
          // A left trim may have retained earlier keys. Override them at the
          // visible start, leaving the hidden portion intact if extended.
          if((L.gripTrack||[]).some(k=>k&&side in k&&k.t<=0))R.editGrip(L,side,0,item);
          L.grips={...L.grips,[side]:item};
        });
      };
      const applyGrip=mode=>{
        if(L.locked)return;
        const at=local(),item=get('[data-grip-choice]').value;
        dirty(()=>R.editGrip(L,side,at,item,mode),mode==='key');
      };
      get('[data-grip-set]').onclick=()=>applyGrip('key');
      get('[data-grip-remove]').onclick=()=>applyGrip('remove');
      all('[data-grip-seek]').forEach(b=>b.onclick=()=>jump(+b.dataset.gripSeek));
    }
    if(get('[data-present]'))get('[data-present]').onclick=()=>{
      const result=Motion.presentItem(L,side,local(),+get('[data-present-time]').value);
      if(result.error)return alert(result.error);
      dirty(()=>{L.joints=result.joints});
    };
    all('[data-digit]').forEach(b=>b.onclick=()=>{
      if(L.locked)return alert('पहले परत का लॉक खोलें।');
      const mode=b.dataset.digit,held=R.gripState(L,local()).grips?.[side];
      const amount=mode==='point'?(held?[0,-100,0,0,0]:[32,-100,65,69,72]):
        mode==='soft'?(held?[-9,-18,-13,-8,-3]:[12,14,20,26,34]):[0,0,0,0,0];
      dirty(()=>['Thumb','Index','Middle','Ring','Little'].forEach((n,i)=>pose(side+'Adjust'+n,amount[i])));
    });
    all('[data-fingers]').forEach(b=>b.onclick=()=>{
      if(L.locked)return alert('पहले परत का लॉक खोलें।');
      const mode=b.dataset.fingers;
      const digits=group.slice(1).map(([k])=>k).filter(k=>['curl','Thumb','Index','Middle','Outer'].includes(k.slice(1)));
      if(mode==='auto'){
        if(digits.some(k=>L.joints?.[k]?.length)&&confirm('इस हाथ की उँगलियों के सभी कीफ़्रेम हटाएँ?'))
          dirty(()=>{for(const k of digits)delete L.joints[k]},false);
        return;
      }
      if(R.gripState(L,local()).grips?.[side])return alert('इस हाथ में सामान है। खाली हाथ चुनें।');
      dirty(()=>{
        for(const k of digits){
          const key=k.slice(1);
          pose(k,key==='curl'?(mode==='open'?0:72):mode==='open'?100:mode==='point'?(key==='Index'?100:key==='Thumb'?28:0):0);
        }
      });
    });
    all('[data-hold]').forEach(b=>b.onclick=()=>dirty(()=>{
      const v={rest:[14,5,12,15],show:[28,30,62,0],up:[58,65,85,0]}[b.dataset.hold];
      ['arm','reach','bend','wrist'].forEach((k,i)=>pose(side+k,v[i]));
    }));
    get('[data-reset]').onclick=()=>dirty(()=>{for(const [k] of group.slice(1))if(L.joints)delete L.joints[k]},false);
    get('[data-clearframe]').onclick=()=>dirty(()=>{
      for(const [k] of group.slice(1))if(L.joints?.[k])L.joints[k]=L.joints[k].filter(p=>Math.abs(p.t-local())>.02);
    },false);
    get('[data-lines]').onclick=()=>panel('lines',true);
    get('[data-sound]').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      stop();const start=+t.toFixed(3);
      const line={id:S.uid(),castId:L.castId,speaker:getName(L),text:'',start,sub:false};
      try{
        status.textContent='आवाज़ का विश्लेषण चल रहा है…';
        await attachLineAudio(line,file,'upload');
        if(scene()!==sc||!sc.layers.includes(L))return;
        const end=start+line.audioDur;
        if((sc.lines||[]).some(l=>l.castId===L.castId&&l.start<end&&l.start+l.dur>start))return alert('यहाँ इस पात्र की लाइन पहले से है। डायलॉग में उसकी डबिंग बदलें या खाली समय चुनें।');
        dirty(()=>{
          line.dur=line.audioDur;(sc.lines||=[]).push(line);sc.lines.sort((a,b)=>a.start-b.start);
          if(end>sc.dur){sc.layers.filter(l=>l.kind==='bg').forEach(l=>l.dur=end-l.start);sc.dur=end}
          L.dur=Math.max(L.dur,end-L.start);L.lipMode='auto';if(L.joints)delete L.joints.jaw;TT.lipTracks(sc,LS);
        },false);
        get('[data-feedback]').textContent='✓ आवाज़ जुड़ी · '+line.audioDur.toFixed(2)+' सेकंड';
      }catch(err){alert('आवाज़ नहीं खुली। '+err.message)}
      finally{status.textContent='';e.target.value=''}
    };
    get('[data-replace]').onclick=async e=>{
      const k=get('[data-skin]').value,c=castOf(L),btn=e.currentTarget;
      btn.disabled=true;status.textContent='चित्र लोड हो रहा है…';
      try{
        const r=await fetch(Palace.file(k));if(!r.ok)throw Error('चित्र नहीं मिला');
        const id=await S.addAsset(await r.blob(),{name:Palace.file(k)});
        if(!await S.imgAsync(id))throw Error('चित्र नहीं खुला');
        if(scene()!==sc||!doc.cast.includes(c))return;
        dirty(()=>{
          c.rig=Palace.actor(k).rig;c.assetId=id;c.useImage=false;delete c.collectionId;
          doc.scenes.forEach(scene=>scene.layers.forEach(l=>{if(l.kind==='char'&&l.castId===c.id)l.useRig=true}));
        });
      }catch(err){status.textContent=err.message}finally{btn.disabled=false}
    };
    marks();update();
  }

  function directorView(sc) {
    const layers = sc.layers.filter(l => l.kind !== 'bg');
    const L = layers.find(l => l.id === sel) || layers.find(l => l.kind === 'char') || layers[0];
    const rig = L?.kind === 'char' && getSpec(L);
    const acts = rig ? PU.ACTIONS : Object.fromEntries(ACTIONS);
    const local = L ? R.clamp(t - L.start, 0, L.dur) : 0;
    const cue = L && R.cueAt(L, local);
    const pos = R.interpKeys(L?.keys, local);
    const cam = sc.cam?.keys?.length ? R.interpKeys(sc.cam.keys, t) : {x:.5,y:.5,s:1};
    const style = sc.captionStyle || {};
    const field = (k,label,value,min,max) => `<label>${label} <input style="width:5.4em" type="number" step="any" min="${min}" max="${max}" data-num="${k}" value="${(+value).toFixed(2)}"></label>`;
    const list = (kind,items=[],offset=0) => items.map((v,i) => {
      const label = kind === 'cue' ? [acts[v.action],PU.EXPR[v.expr]].filter(Boolean).join(' ') :
        Math.round(v.x*100)+'%, '+Math.round(v.y*100)+'% · '+Math.round(v.s*100)+'%';
      return `<div><button data-jump="${+v.t + offset}">${(+v.t + offset).toFixed(2)}s · ${esc(label)}</button>
        <button aria-label="हटाएँ" data-remove="${kind}" data-index="${i}">✕</button></div>`;
    }).join('');
    return `<h4>🎬 निर्देशन · सीन ${si+1}</h4>
      <div>${field('time','समय (सेकंड)',t,0,R.sceneLength(sc))} <button data-go>यहाँ देखें</button>
      <button data-watch>▶ सीन देखें</button></div>
      ${L ? `<div class="box"><label>परत <select data-target>${options(Object.fromEntries(layers.map(l=>[l.id,getName(l)])),L.id)}</select></label>
      <p class="hint">${displaySeconds(L.start)}s – ${(L.start+L.dur).toFixed(2)}s · ${L.locked ? '🔒 पहले टाइमलाइन में लॉक खोलें' : 'समय बदलें और नया पॉइंट लगाएँ। उसी समय दोबारा लगाने पर पॉइंट बदलेगा।'}</p>
      ${['char','img'].includes(L.kind) ? `<h4>एक्शन और भाव</h4>
      <select data-act>${options(acts,cue?.action || L.action)}</select>
      ${rig ? `<select data-mood>${options({'':'डायलॉग के अनुसार',...PU.EXPR},cue?.expr || '')}</select>` : ''}
      <button class="primary" data-cue>＋ एक्शन</button>
      ${list('cue',L.cues,L.start)}` : ''}
      <h4>चलने का रास्ता</h4>
      ${pinOffset(L)?'<small>सामान पात्र से जुड़ा है। यहाँ X और Y उसके अपने रास्ते के हैं। मौजूदा जगह बदलने के लिए सामान को खींचें।</small>':''}
      ${field('x','बाएँ से %',pos.x*100,-100,200)} ${field('y','ऊपर से %',pos.y*100,-100,200)}
      ${field('size','आकार %',pos.s*100,1,300)}
      <select data-curve>${options(curves,L.keys?.find(k=>Math.abs(k.t-local)<.05)?.curve || 'linear')}</select>
      <button data-position>＋ कीफ़्रेम</button>${list('pos',L.keys,L.start)}</div>` : ''}
      <details class="box" data-section="camera"><summary>🎥 कैमरा पैन और ज़ूम · ${sc.cam?.keys?.length || 0} कीफ़्रेम</summary>
      <p class="hint">पहले 0 सेकंड पर फ़्रेम लगाएँ। फिर नया समय और फ़ोकस चुनें। 100% पर पूरा दृश्य दिखेगा।</p>
      ${field('cx','फ़ोकस X %',cam.x*100,0,100)} ${field('cy','Y %',cam.y*100,0,100)}
      ${field('zoom','ज़ूम %',cam.s*100,100,250)}
      <select data-pan>${options(curves,sc.cam?.keys?.find(k=>Math.abs(k.t-t)<.05)?.curve || 'smooth')}</select>
      <button data-camera>＋ कैमरा कीफ़्रेम</button>${list('cam',sc.cam?.keys)}</details>
      <details class="box" data-section="subs"><summary>अक्षर और सबटाइटल · SRT / VTT</summary>
      <input aria-label="रंग" type="color" data-ink value="${esc(style.color || '#ffffff')}">
      ${field('font','आकार %',(style.size || 1)*100,70,150)}
      <label><input data-phrases type="checkbox" ${style.phrases?'checked':''}> बोलते हुए शब्द को पीला दिखाएँ</label>
      <p class="hint">रिकॉर्डिंग के साथ छोटे हिस्सों में पढ़ें। शब्दों का समय न मिले तो पूरा संवाद दिखेगा।</p>
      <label><input data-top type="checkbox" ${style.top?'checked':''}> ऊपर</label>
      <label><input data-box type="checkbox" ${style.box!==false?'checked':''}> काली पट्टी</label>
      <div><button data-style="one">इस सीन पर लगाएँ</button><button data-style="all">सभी सीन पर लगाएँ</button></div>
      <p class="hint">SRT और VTT में भी यही छोटे हिस्से और समय मिलेंगे। शब्द का पीला रंग वीडियो में दिखेगा।</p>
      <button data-file="srt">↓ SRT</button><button data-file="vtt">↓ WebVTT</button></details>`;
  }
  function bindDirector(el, sc) {
    const find = s => el.querySelector(s);
    const L = layer(find('[data-target]')?.value);
    const num = k => find('[data-num="'+k+'"]');
    function refresh() {
      const open = [...el.querySelectorAll('details[open]')].map(d=>d.dataset.section);
      const scroll = el.scrollTop;
      panel('director',true);
      for (const key of open) find('[data-section="'+key+'"]').open = true;
      el.scrollTop = scroll;
    }
    function jump(at) { stop(); t = R.clamp(at,0,R.sceneLength(sc)); draw(); drawProps(); refresh(); }
    if (L) find('[data-target]').onchange = e => { sel = e.target.value; draw(); drawProps(); tl.render(); refresh(); };
    find('[data-go]').onclick = () => { if (valid()) jump(+num('time').value); };
    find('[data-watch]').onclick = () => { find('.ed-x').click(); stop(); seek(0); play('scene'); };
    el.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>jump(+b.dataset.jump));
    function valid() {
      return [...el.querySelectorAll('[data-num]')].every(n=>{ n.required=true; return n.reportValidity(); });
    }
    function edit(kind, mutate) {
      if (scene() !== sc || (L && layer(L.id) !== L)) return refresh();
      if (!valid()) return;
      const at = +num('time').value;
      if (kind==='pos' || kind==='cue') {
        if (!L || L.locked) return alert('पहले परत का लॉक खोलें');
        if (at<L.start || at>L.start+L.dur+.00001) return alert('चुनी परत के अंदर का समय डालें');
        sel=L.id;
      }
      stop(); before(); t=at;
      mutate(+((at-(L?.start || 0)).toFixed(2)));
      const sections = [...el.querySelectorAll('details[open]')].map(d=>d.dataset.section), y = el.scrollTop;
      changed();
      for (const key of sections) find('[data-section="'+key+'"]').open = true;
      el.scrollTop = y;
    }
    if (find('[data-cue]')) find('[data-cue]').onclick=()=>edit('cue',time=>{
      const cue={t:time, action:find('[data-act]').value, expr:find('[data-mood]')?.value || ''};
      L.cues=[...(L.cues || []).filter(c=>Math.abs(c.t-time)>.005),cue].sort((a,b)=>a.t-b.t);
    });
    const pct=k=>+num(k).value/100;
    if (L) find('[data-position]').onclick=()=>edit('pos',time=>{
      L.keys=R.setKey(L.keys,time,{x:pct('x'),y:pct('y'),s:pct('size'),curve:find('[data-curve]').value});
    });
    find('[data-camera]').onclick=()=>edit('cam',()=>{
      const keys=R.setKey(sc.cam?.keys,t,{x:pct('cx'),y:pct('cy'),s:pct('zoom'),curve:find('[data-pan]').value});
      sc.cam={...sc.cam,mode:'track',keys};
    });
    el.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
      const kind=b.dataset.remove;
      if (kind==='pos' && L.keys.length===1) return alert('एक कीफ़्रेम ज़रूरी है');
      edit(kind,()=>{
        const list=kind==='cam'?sc.cam.keys:kind==='pos'?L.keys:L.cues;
        list.splice(+b.dataset.index,1);
        if (kind==='cam' && !list.length && sc.cam.mode==='track') sc.cam.mode='none';
      });
    });
    el.querySelectorAll('[data-style]').forEach(b=>b.onclick=()=>edit('style',()=>{
      for (const s of b.dataset.style==='all'?doc.scenes:[sc])
        s.captionStyle={...s.captionStyle,phrases:find('[data-phrases]').checked,color:find('[data-ink]').value,box:find('[data-box]').checked,top:find('[data-top]').checked,size:pct('font')};
    }));
  }
  function saveCaptions(format) {
    const text=R.captionFile(doc.scenes,format);
    if (!text) return alert('पहले डायलॉग और उनकी अवधि जोड़ें');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([text],{type:format==='vtt'?'text/vtt;charset=utf-8':'text/plain;charset=utf-8'}));
    link.download=(getP(pid)?.title || 'video')+'.'+format;
    link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }

  const COL=globalThis.SVSCollection, Palace=globalThis.SVSPalace;
  const shelf={type:'royal',query:'',group:'',page:0,frame:0,air:0,stars:false,trait:''};
  const favKey='svs_collection_favorites';
  let favorites=new Set();
  try { favorites=new Set(JSON.parse(localStorage.getItem(favKey)||'[]')); } catch {}
  function collectionView(){
    if(!COL) return '<p>लाइब्रेरी लोड नहीं हुई। पेज फिर खोलें।</p>';
    const {type,group}=shelf;
    const sets={royal:'♛ शाही पात्र',animals:'पशु-पक्षी',props:'सामान',places:'बैकग्राउंड'}; // पुराने 2D 'actors' पात्र छिपे; इंजन पुराने प्रोजेक्ट के लिए बना है
    const names=[...new Set((type==='royal'?(Palace?.list||[]):COL.sheets[type]).map(m=>m.group).filter(Boolean))];
    const choices=values=>Object.fromEntries(values.map((v,i)=>[i,v]));
    return `<div class="sv-library">
      <h4>स्टूडियो लाइब्रेरी <button data-viewstage>सीन देखें ↑</button></h4><button data-premium3d class="primary">🧊 नई 3D लाइब्रेरी · पात्र, जानवर, बैकग्राउंड</button> <button data-p2="premium">🎨 प्रीमियम चित्र लाइब्रेरी</button>
      <button class="primary" data-golu>＋ गोलू हाथी · 3D</button>
      <button type="button" style="min-height:46px;white-space:normal" data-tara>＋ तारा चुहिया · 3D</button>
      <button type="button" style="min-height:46px;white-space:normal" data-sheru>＋ शेरू शेर · 3D</button>
      <button type="button" style="min-height:46px;white-space:normal" data-moti>＋ मोती बकरा · 3D</button>
      <button type="button" class="primary" style="min-height:46px;white-space:normal" data-kesar>＋ केसर लाल पांडा · 3D</button>
      <button class="primary" data-chiku>＋ चीकू खरगोश · 3D</button>
      <button class="primary" data-deepu>＋ दीपू जुगनू · 3D</button>
      ${type==='royal'||type==='places'?`<button data-pond style="display:inline-flex;align-items:center;gap:8px;min-height:48px"><img alt="" src="lotus-pond-thumb.webp" width="64" height="36" style="border-radius:5px">कमल तालाब · 4K लगाएँ</button>`:''}
      <details class="sv-launch"><summary>3D कहानी से शुरुआत करें</summary>
        <p>दो नए सीन जोड़ें। संवाद बदलने और आवाज़ बनाने के लिए डायलॉग खोलें।</p>
        ${['राजा महाराजा','देवलोक','प्रेत लोक'].map(g=>`<button data-start3d="${g}">＋ ${g}</button>`).join('')}
      </details>
      <div class="sv-types">${Object.entries(sets).map(([k,v])=>`<button data-type="${k}" aria-pressed="${k===type}">${v}</button>`).join('')}</div>
      ${type==='royal'?`<p>5 मूल चित्र और 3 दर्पण दृश्य। दिशा चुनकर कार्ड दबाएँ। मूवमेंट से हाथ, पैर और आवाज़ बदलें।</p>
      <label>दिशा<select data-direction>${[0,45,90,135,180,-135,-90,-45].map(a=>`<option value="${a}" ${a===(shelf.angle||0)?'selected':''}>${a}°</option>`).join('')}</select></label>
      <button data-lake>झील महल लगाएँ</button>`:''}
      <div class="sv-filter">
        <input type="search" data-search aria-label="लाइब्रेरी में खोजें" placeholder="नाम खोजें…" value="${esc(shelf.query)}">
        ${names.length?`<select data-group aria-label="श्रेणी">${options({'':'सभी श्रेणियाँ',...Object.fromEntries(names.map(n=>[n,n]))},group)}</select>`:''}
        <button data-stars aria-pressed="${shelf.stars}" aria-label="पसंदीदा दिखाएँ">★ ${favorites.size}</button><button data-reset-shelf aria-label="सभी फ़िल्टर हटाएँ">साफ़ करें</button>
      </div>
      ${names.length?`<div class="sv-chips" role="group" aria-label="श्रेणी का त्वरित चयन"><button data-filter-group="" aria-pressed="${!group}">सभी</button>${names.map(n=>`<button data-filter-group="${esc(n)}" aria-pressed="${n===group}">${esc(n)}</button>`).join('')}</div>`:''}
      ${type==='actors'?`<label>स्वभाव<select data-trait>${options({'':'भूमिका के अनुसार',...Object.fromEntries(Object.keys(COL.moods).map(k=>[k,k]))},shelf.trait)}</select></label>
        <p>${COL.roles.length} भूमिकाएँ · ${COL.sheets.actors.length.toLocaleString('hi-IN')} संपादन योग्य रूप (40 रूप प्रति भूमिका)। स्वभाव से पहला एक्शन और भाव बदलता है।</p>`:''}
      ${type==='places'?`<div class="sv-filter"><label>फ़्रेम<select data-frame>${options(choices(COL.frame),String(shelf.frame))}</select></label>
        <label>माहौल<select data-air>${options(choices(COL.air),String(shelf.air))}</select></label></div>
        <p>${COL.sheets.places.length} मूल वेक्टर स्थान × ${COL.frame.length} फ़्रेम × ${COL.air.length} माहौल = ${(COL.sheets.places.length*COL.frame.length*COL.air.length).toLocaleString('hi-IN')} दृश्य संयोजन। अपनी तस्वीर चुनने पर वह इस सीन की पृष्ठभूमि बनेगी।</p>
        <label class="up">＋ अपना बैकग्राउंड<input data-imagebg type="file" accept="image/png,image/jpeg,image/webp" hidden></label>
        <label class="up">＋ कई तस्वीरों से नए सीन<input data-batch type="file" accept="image/png,image/jpeg,image/webp" multiple hidden></label>`:''}
      <div class="sv-pager"><button data-page="-1" aria-label="पिछला पेज">‹</button><span data-count aria-live="polite"></span><label class="sv-jump">पेज <input type="number" data-jump min="1" value="1" aria-label="पेज पर जाएँ"></label><button data-page="1" aria-label="अगला पेज">›</button></div>
      <div data-grid></div><p role="status" data-note></p>
      <div class="sv-pager"><button data-page="-1">पिछला</button><button data-page="1">अगला</button></div>
    </div>`;
  }
  function bindCollection(el){
    function addRig(preset,label){
      stop();
      const sc=scene(),start=t>=sc.dur-.1?0:+t.toFixed(2);
      before();
      let cast=doc.cast.find(c=>c.rig?.preset===preset&&!c.useImage);
      if(!cast){
        const rig=PU.normalize({kind:'human',body:'child',preset,style:'volume'});
        let name=label,i=2;
        while(doc.cast.some(c=>c.name===name))name=label+' '+i++;
        cast={id:S.uid(),name,rig,voice:PU.defaultVoice(rig),useImage:false};
        doc.cast.push(cast);
      }
      const count=sc.layers.filter(l=>l.kind==='char').length;
      const L=charLayer(cast.id,cast.name,[.5,.25,.75,.15,.85][count%5]);
      Object.assign(L,{start,dur:sc.dur-start,yaw:0,useRig:true,autoGesture:true});
      Object.assign(L.keys[0],{s:isV()?.27:.47,y:.75});
      if(preset==='chiku_v1'||preset==='kesar_v1'||preset==='tara_v1'||preset==='sheru_v1'||preset==='moti_v1')Object.assign(L.keys[0],{s:isV()?.34:.69,y:.87});
      if(preset==='golu_v1')Object.assign(L.keys[0],{s:isV()?.32:.6,y:.9});
      sc.layers.push(L);t=start;sel=L.id;part=2;changed(false,true);panel('motion',true);
    }
    for(const [key,name] of [['kesar','केसर लाल पांडा'],['moti','मोती बकरा'],['tara','तारा चुहिया'],['sheru','शेरू शेर']])
    el.querySelector('[data-'+key+']').onclick=async e=>{
      const btn=e.currentTarget,opened=doc,sc=scene(),label=btn.textContent;
      btn.disabled=true;btn.textContent=name+' लोड हो रहा है…';
      try{
        await globalThis.SVSKesar.load(key+'_v1');
        if(doc===opened&&scene()===sc&&btn.isConnected)addRig(key+'_v1',name);
      }catch{alert(name+' का मॉडल नहीं खुला। इंटरनेट जाँचकर फिर कोशिश करें।')}
      finally{btn.disabled=false;btn.textContent=label}
    };
    {const b3=el.querySelector('[data-premium3d]');if(b3)b3.onclick=()=>{premiumStart='3D पात्र';panel('premium',true);};}
    el.querySelector('[data-chiku]').onclick=()=>addRig('chiku_v1','चीकू खरगोश');
    el.querySelector('[data-deepu]').onclick=()=>addRig('deepu_v1','दीपू जुगनू');
    el.querySelector('[data-golu]').onclick=()=>addRig('golu_v1','गोलू हाथी');
    el.querySelector('[data-p2="premium"]').onclick=()=>panel('premium',true);
    el.querySelector('[data-viewstage]').onclick=()=>{panel('collection');ctx.canvas.scrollIntoView({block:'center'});};
    if(!COL)return;
    const get=s=>el.querySelector(s),grid=get('[data-grid]'),note=get('[data-note]');
    el.querySelectorAll('[data-start3d]').forEach(b=>b.onclick=()=>{
      const genre=b.dataset.start3d,[place,script]=COL.examples[genre];
      const story=storyScenes(script,place,true);
      const [air,lead,reply]={
        audience:[0,'शाही आदेश','प्रणाम'],sunGate:[7,'आशीर्वाद','वीर मुद्रा'],
        ruins:[5,'डर से पीछे','शाही आदेश']
      }[place];
      story.scenes.forEach((sc,i)=>{
        sc.name=genre+' · '+(i+1);
        // Each posed actor renders in 3D without changing other scenes.
        sc.layers[0].proc=COL.bgId(place,i?2:0,air);
        sc.layers.filter(l=>l.kind==='char').forEach((l,j)=>{
          if(story.cast.find(c=>c.id===l.castId)?.rig?.kind!=='human')return;
          l.action='idle';
          const at=+(sc.dur*(j%2?.68:.32)).toFixed(2);
          applyGesture(l,0,'सामान्य');
          applyGesture(l,at,j%2?reply:lead);
          applyGesture(l,sc.dur,'सामान्य');
        });
      });
      stop();before();
      // Reuse only a pristine blank stage. Keep all edited scenes intact.
      const current=doc.scenes[0],blank={...newScene({name:'सीन 1'}),lines:[]};
      blank.id=current.id;
      blank.layers[0].id=current.layers[0]?.id;
      if(doc.scenes.length===1 && JSON.stringify(current)===JSON.stringify(blank))doc.scenes.pop();
      const first=doc.scenes.length;
      doc.cast=story.cast;
      doc.scenes.push(...story.scenes);
      panel('collection');goScene(first);changed();ctx.canvas.scrollIntoView({block:'center'});
    });
    const {type}=shelf,limit=12;
    const royal=type==='royal';
    const pond=get('[data-pond]');
    if(pond)pond.onclick=async()=>{
      stop();
      const sc=scene(),existing=sc.layers.find(l=>l.kind==='bg'),old=existing?.assetId;
      pond.disabled=true;note.textContent='कमल तालाब लोड हो रहा है…';
      try{
        const r=await fetch('lotus-pond-4k.webp');
        if(!r.ok)throw Error();
        const assetId=await S.addAsset(await r.blob(),{name:'कमल तालाब · 4K'});
        const pic=await S.imgAsync(assetId);
        if(pic?.naturalWidth!==3840||pic.naturalHeight!==2160)throw Error();
        if(scene()!==sc||!pond.isConnected||sc.layers.find(l=>l.kind==='bg')!==existing||existing?.assetId!==old)return;
        before();
        const bg=existing||bgLayer('forest',sc.dur);
        if(!existing)sc.layers.unshift(bg);
        Object.assign(bg,{name:'कमल तालाब',assetId,illus:false,tod:''});
        changed(false,true);note.textContent='✓ कमल तालाब लगा दिया';
      }catch{note.textContent='तालाब लोड नहीं हुआ। फिर कोशिश करें।'}
      finally{pond.disabled=false}
    };
    if(royal){
      get('[data-direction]').onchange=e=>{shelf.angle=+e.target.value;paint()};
      get('[data-lake]').onclick=async e=>{
        const btn=e.currentTarget,sc=scene();btn.disabled=true;
        try{
          const r=await fetch(Palace.file('lake'));if(!r.ok)throw Error();
          const assetId=await S.addAsset(await r.blob(),{name:'झील महल'});
          if(scene()!==sc)return;
          before();let b=sc.layers.find(l=>l.kind==='bg');
          if(!b){b=bgLayer('heavens',sc.dur);sc.layers.unshift(b)}
          Object.assign(b,{assetId,illus:false,tod:''});changed();note.textContent='✓ झील महल लगा दिया';
        }catch{note.textContent='महल लोड नहीं हुआ। फिर कोशिश करें।'}finally{btn.disabled=false}
      };
    }
    const idOf=m=>type==='places'?COL.bgId(m.key,m.savedFrame??shelf.frame,m.savedAir??shelf.air):m.key;
    const starId=m=>type==='places'?'b'+idOf(m):m.id;
    function paint(){
      const clean=s=>s.toLowerCase().normalize('NFD').replace(/़/g,'');
      const terms=clean(shelf.query.trim()).split(/\s+/);
      let items=(type==='royal'?(Palace?.list||[]):COL.sheets[type]).filter(m=>(!shelf.group||m.group===shelf.group)&&
        terms.every(w=>clean([m.name,m.info,m.en,m.group,m.key,type==='places'?bgHay(BGK,m.key).join(' '):''].join(' ')).includes(w)));
      if(shelf.stars && type==='places'){
        items=items.flatMap(m=>[...favorites].filter(id=>id==='b'+m.key||id.startsWith('b'+m.key+'~')).map(id=>{
          const [base,f=0,a=0]=id.slice(1).split('~');return {...m,savedFrame:+f,savedAir:+a};
        }));
      }else if(shelf.stars)items=items.filter(m=>favorites.has(starId(m)));
      const pages=Math.max(1,Math.ceil(items.length/limit));
      shelf.page=R.clamp(shelf.page,0,pages-1);
      get('[data-count]').textContent=items.length.toLocaleString('hi-IN')+' विकल्प · '+(shelf.page+1)+' / '+pages;
      const jump=get('[data-jump]');jump.max=pages;jump.value=shelf.page+1;
      el.querySelectorAll('[data-page]').forEach(b=>b.disabled=+b.dataset.page<0?!shelf.page:shelf.page===pages-1);
      grid.className='sv-grid '+type;grid.replaceChildren();
      note.textContent=items.length?'कार्ड दबाने पर यह सीन में लगेगा।':'कोई मिलान नहीं मिला। खोज या फ़िल्टर बदलें।';
      const part=items.slice(shelf.page*limit,(shelf.page+1)*limit);
      part.forEach(m=>{
        const tile=document.createElement('div');
        tile.className='sv-tile';
        const bg=type==='places', obj=type==='props', id=starId(m);
        const info=bg?COL.frame[m.savedFrame??shelf.frame]+' · '+COL.air[m.savedAir??shelf.air]:m.info;
        tile.innerHTML=`<button class="sv-card" aria-label="${esc(m.name+' '+info)}"><canvas width="${bg?320:208}" height="${bg?180:210}"></canvas><b>${esc(m.name)}</b><small>${esc(info)}</small></button>
          <button class="sv-uhd" aria-label="${esc(m.name)} 4K PNG" title="3840 × 2160 PNG">4K ↓</button>
          <button class="sv-star"  aria-label="${esc(m.name)} पसंदीदा" aria-pressed="${favorites.has(id)}">${favorites.has(id)?'★':'☆'}</button>`;
        grid.append(tile);
        const star=tile.querySelector('.sv-star'),card=tile.querySelector('.sv-card');
        star.onclick=()=>{
          if(favorites.has(id)) favorites.delete(id); else favorites.add(id);
          try {localStorage.setItem(favKey,JSON.stringify([...favorites]));}catch{}
          get('[data-stars]').textContent='★ '+favorites.size; paint();
        };
        const cv2=tile.querySelector('canvas'),x=cv2.getContext('2d');
        const person=bg||obj?null:royal?Palace.actor(m.key):COL.actor(m);
        if(person && type==='actors' && shelf.trait) [person.action,person.expr]=COL.moods[shelf.trait];
        let sheet;
        const angle=shelf.angle||0;
        if(royal){
          const png=tile.querySelector('.sv-uhd');
          card.disabled=png.disabled=true;sheet=new Image();
          sheet.onload=()=>{Palace.draw(x,sheet,m.key,104,198,186,angle);card.disabled=png.disabled=false};
          sheet.onerror=()=>{note.textContent='चित्र लोड नहीं हुआ। इंटरनेट जाँचें।'};
          sheet.src=Palace.file(m.key);
        }else if(bg) BGK.draw(x,idOf(m),320,180,1);
        else if(obj){
          const box=PR.box(m.key);
          PR.draw(x,m.key,104,181,Math.min(155/box.h,174/box.w),{t:.8});
        } else {
          const box=PU.box(person.rig);
          PU.draw(x,person.rig,{x:104,y:193,h:Math.min(162/(box.h||1),145/(box.w||1),350),action:person.action,expr:person.expr,lt:.7,style:doc.charStyle});
        }
        tile.querySelector('.sv-uhd').onclick=async e=>{
          const btn=e.currentTarget;
          btn.disabled=true;
          try{
            const cv=mkCanvas(3840,2160),pen=cv.getContext('2d');
            if(royal)Palace.draw(pen,sheet,m.key,1920,2080,2000,angle,false,1,false);
            else if(bg)BGK.draw(pen,idOf(m),3840,2160,1);
            else {
              const box=obj?PR.box(m.key):PU.box(person.rig);
              const h=Math.min(1590/box.h,2890/box.w);
              if(obj) PR.draw(pen,m.key,1920,1900,h,{t:.8});
              else PU.draw(pen,person.rig,{x:1920,y:1900,h,action:person.action,expr:person.expr,lt:.7,style:doc.charStyle});
            }
            const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/png'));
            if(!blob)throw Error('PNG तैयार नहीं हुआ।');
            const a=document.createElement('a');
            a.download=m.name+'-'+info+(royal?'-'+angle:'')+'-4K.png';a.href=URL.createObjectURL(blob);a.click();
            setTimeout(()=>URL.revokeObjectURL(a.href),30000);
          }catch(err){alert(err.message);}finally{btn.disabled=false;}
        };
        card.onclick=async()=>{
          stop();
          const active=scene();let sheetId=null;
          if(royal&&!doc.cast.some(c=>c.collectionId===m.id)){
            card.disabled=true;
            try{
              const r=await fetch(Palace.file(m.key));if(!r.ok)throw Error();
              sheetId=await S.addAsset(await r.blob(),{name:Palace.file(m.key)});
              if(!await S.imgAsync(sheetId))throw Error();
              if(active!==scene())return;
            }catch{note.textContent='चित्र सेव नहीं हुआ। फिर कोशिश करें।';return}finally{card.disabled=false}
          }
          before();
          const sc=scene(),start=t>=sc.dur-.1?0:+t.toFixed(2);
          if(start===0)t=0;
          if(bg){
            let b=sc.layers.find(l=>l.kind==='bg');
            if(!b){b=bgLayer(m.key,sc.dur);sc.layers.unshift(b)}
            Object.assign(b,{proc:idOf(m),assetId:null,illus:false,tod:''});sel=null;
          } else {
            const count=sc.layers.filter(l=>l.kind===(obj?'prop':'char')).length;
            const pos=[.5,.25,.75,.12,.88,.38,.62][count%7];
            let L;
            if(obj) L=PR.layer(m.key,{id:S.uid(),start,dur:sc.dur-start,ratio:doc.ratio,x:pos,y:.94});
            else {
              let cast=doc.cast.find(c=>c.collectionId===m.id);
              if(!cast){
                let nm=m.name,i=2;
                while(doc.cast.some(c=>c.name===nm))nm=m.name+' '+i++;
                const rig=JSON.parse(JSON.stringify(person.rig));
                cast={id:S.uid(),name:nm,look:info,rig,voice:rig.voice,collectionId:m.id,assetId:sheetId,useImage:false};
                doc.cast.push(cast);
              }
              L=charLayer(cast.id,cast.name,pos);
              Object.assign(L,{start,dur:sc.dur-start,action:person.action,expr:person.expr,flip:pos>.5});
              if(royal){Object.assign(L,{yaw:angle,flip:false,useRig:true});if(!isV())L.keys[0].s=.74;}
            }
            sc.layers.push(L);sel=L.id;
          }
          changed();note.textContent='✓ '+m.name+' लगा दिया';card.classList.add('sv-added');
        };
      });
    }
    el.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>{
      Object.assign(shelf,{type:b.dataset.type,query:'',group:'',page:0,stars:false});panel('collection',true);el.scrollTop=0;
    });
    get('[data-search]').oninput=e=>{shelf.query=e.target.value;shelf.page=0;paint()};
    get('[data-jump]').onchange=e=>{shelf.page=Math.max(0,(parseInt(e.target.value,10)||1)-1);paint();};
    get('[data-reset-shelf]').onclick=()=>{Object.assign(shelf,{query:'',group:'',page:0,stars:false,trait:'',frame:0,air:0});panel('collection',true);};
    el.querySelectorAll('[data-filter-group]').forEach(b=>b.onclick=()=>{
      shelf.group=b.dataset.filterGroup;shelf.page=0;
      get('[data-group]').value=shelf.group;
      el.querySelectorAll('[data-filter-group]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filterGroup===shelf.group)));
      paint();
    });
    get('[data-stars]').onclick=e=>{shelf.stars=!shelf.stars;shelf.page=0;e.target.setAttribute('aria-pressed',shelf.stars);paint()};
    for(const k of ['frame','air','group','trait']){
      const f=get('[data-'+k+']');
      if(f)f.onchange=()=>{shelf[k]=['frame','air'].includes(k)?+f.value:f.value;shelf.page=0;if(k==='group')el.querySelectorAll('[data-filter-group]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filterGroup===shelf.group)));paint()};
    }
    el.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{shelf.page+=+b.dataset.page;paint();el.scrollTop=0});
    if(get('[data-batch]'))get('[data-batch]').onchange=async e=>{
      const files=[...e.target.files], target=doc, media=[], scenes=[];
      if(!files.length)return;
      e.target.disabled=true;
      try{
        for(const file of files){
          if(doc!==target)return;
          note.textContent='तस्वीर '+(media.length+1)+' / '+files.length;
          if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('JPG, PNG या WebP चुनें');
          const probe=await createImageBitmap(file);probe.close();
          const assetId=await S.addAsset(file,{name:file.name,kind:'image'});
          const item=newScene({name:file.name.replace(/\.[^.]+$/,''),dur:5});
          item.lines=[];item.layers[0].assetId=assetId;item.layers[0].kenburns=true;
          scenes.push(item); media.push({id:S.uid(),assetId,kind:'image',name:file.name});
        }
        if(doc!==target)return;
        stop();before();const first=doc.scenes.length;
        doc.media=doc.media.concat(media);doc.scenes=doc.scenes.concat(scenes);
        goScene(first);changed();note.textContent='✓ '+scenes.length+' नए सीन जुड़े';
      }catch(err){alert('तस्वीरों से सीन नहीं बन सके। '+err.message)}
      finally{e.target.disabled=false;e.target.value=''}
    };
    if(get('[data-imagebg]')) get('[data-imagebg]').onchange=async e=>{
      const f=e.target.files[0],sc=scene(); if(!f)return;
      try {
        const id=await S.addAsset(f,{name:f.name,kind:'image'});
        const image=await S.imgAsync(id);
        if(!image)throw Error('तस्वीर नहीं खुली। PNG या JPG आज़माएँ।');
        if(sc!==scene())return;
        before();doc.media.push({id:S.uid(),assetId:id,kind:'image',name:f.name});
        let b=sc.layers.find(l=>l.kind==='bg');
        if(!b){b=bgLayer('village',sc.dur);sc.layers.unshift(b)}
        b.assetId=id;changed();note.textContent='✓ '+f.name+' · '+image.width+' × '+image.height;
      }catch(err){alert(err.message)}
    };
    paint();
  }

  async function snapshot4k(button,transparent){
    const sc=scene(),at=t,W=isV()||isSq()?2160:3840,H=isV()?3840:2160;
    const focus=sel&&layer(sel);
    if(transparent && (!focus || focus.kind==='bg' || !R.isActive(focus,t)))return alert('पहले टाइमलाइन पर दिख रही कोई परत चुनें।');
    const single=transparent?{...sc,cam:null,fx:null,look:'',lines:[],layers:[focus]}:sc;
    const label=button.textContent;
    try{
      stop();button.disabled=true;button.textContent='चित्र तैयार हो रहा है…';
      for(const L of single.layers){
        const id=castOf(L)?.assetId || L.assetId;
        if(id && !await S.imgAsync(id))throw Error('तस्वीर नहीं मिली। पहले उसे फिर जोड़ें।');
      }
      if(scene()!==sc)return;
      const canvas=mkCanvas(W,H),x=canvas.getContext('2d');
      R.drawScene(x,single,at,{transparent,getImg,getName,getSpec,charStyle:doc.charStyle,look:transparent?'':doc.look,subtitles:!transparent&&doc.subtitles!==false});
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw Error('मेमोरी कम है। दूसरे खुले टैब बंद करके फिर कोशिश करें।');
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download=(transparent?getName(focus):sc.name)+'-'+W+'x'+H+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch(err){alert(err.message)}finally{button.disabled=false;button.textContent=label}
  }
  // Original bitmap assets: source sheets are made from distinct illustrations;
  // each selection is individually cropped into an ordinary stored project asset.
  const premiumImages = new Map(), premiumThumbs = new Map();
  let premiumStart = '';
  let premiumCatalogPromise = null;
  const premiumCatalog = () => premiumCatalogPromise || (premiumCatalogPromise = fetch('premium-catalog.json',{cache:'no-cache'}).then(r => {
    if(!r.ok)throw Error('चित्र सूची नहीं मिली');return r.json();
  }).then(x=>{if(!Array.isArray(x.assets))throw Error('चित्र सूची गलत है');return x.assets;}).catch(e=>{premiumCatalogPromise=null;throw e;}));
  function premiumSheet(file,preview=false) {
    if(!/^[a-z0-9-]+\.(?:webp|png)$/.test(file))return Promise.reject(Error('चित्र नाम गलत है'));
    const cache=preview?premiumThumbs:premiumImages,limit=preview?8:3;
    if(cache.has(file)){const p=cache.get(file);cache.delete(file);cache.set(file,p);return p;}
    const p=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('चित्र नहीं खुला'));im.src=file;});
    cache.set(file,p);p.catch(()=>{if(cache.get(file)===p)cache.delete(file);});
    while(cache.size>limit)cache.delete(cache.keys().next().value);
    return p;
  }
  const nativeDrawers=new Map();
  for(const lib of [globalThis.SVSVessels,globalThis.SVSHarvest,globalThis.SVSSchool,globalThis.SVSFarm,globalThis.SVSRoyal]){
    for(const item of lib?.entries||[])nativeDrawers.set(item,lib);
  }
  async function premiumCrop(item,preview) {
    if(nativeDrawers.has(item)){
      const c=document.createElement('canvas');
      c.width=preview?150:item.rect[2];c.height=preview?104:item.rect[3];
      if(!preview)await new Promise(resolve=>setTimeout(resolve,20));
      nativeDrawers.get(item).draw(c,item.code);
      return c;
    }
    const source=preview?item.preview:item;
    if(!source)throw Error('पूर्वावलोकन अभी नहीं है');
    const im=await premiumSheet(source.file,preview);
    const [x,y,w,h]=source.rect||[];
    if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<=0||h<=0||x+w>im.naturalWidth||y+h>im.naturalHeight)throw Error('चित्र की सीमा गलत है');
    const c=document.createElement('canvas');
    c.width=preview?150:w;c.height=preview?104:h;
    const cx=c.getContext('2d'),scale=preview?Math.min(c.width/w,c.height/h):1;
    const dw=w*scale,dh=h*scale;cx.drawImage(im,x,y,w,h,(c.width-dw)/2,(c.height-dh)/2,dw,dh);return c;
  }
  function premiumControls(bgOnly=false){
    return `<div class="row"><input type="search" data-premium-find aria-label="प्रीमियम चित्र खोजें" placeholder="${bgOnly?'🔍 महल, haveli, मंदिर…':'चित्र का नाम खोजें'}"><select data-premium-category aria-label="प्रीमियम चित्र श्रेणी" ${bgOnly?'hidden':''}><option value="">सभी श्रेणियाँ</option></select></div>
      <p role="status" data-premium-note>चित्र लोड हो रहे हैं…</p><div class="row"><button type="button" data-premium-prev>‹ पिछला</button><span data-premium-page aria-live="polite"></span><button type="button" data-premium-next>अगला ›</button></div><div class="ed-grid" data-premium-grid></div>`;
  }
  function premiumPlacement(layers){
    const occupied=layers.filter(l=>['char','img','prop','animal','photo'].includes(l.kind)).map(l=>Number(l.keys?.[0]?.x)).filter(Number.isFinite);
    const slots=[.5,.25,.75,.12,.88,.38,.62];
    return slots.reduce((best,x)=>Math.min(1,...occupied.map(a=>Math.abs(a-x)))>Math.min(1,...occupied.map(a=>Math.abs(a-best)))?x:best,slots[0]);
  }
  const premiumPending=new WeakMap();
  function premiumMedia(project,item){
    let inflight=premiumPending.get(project);
    if(!inflight){inflight=new Map();premiumPending.set(project,inflight);}
    if(inflight.has(item.id))return inflight.get(item.id);
    const pending=(async()=>{
      let m=project.media.find(a=>a.libraryKey===item.id);
      if(m&&await S.getAsset(m.assetId))return m;
      const c=await premiumCrop(item,false),blob=await new Promise(resolve=>c.toBlob(resolve,(nativeDrawers.has(item))?'image/png':'image/webp',.94));
      if(!blob)throw Error('चित्र नहीं बना');
      const assetId=await S.addAsset(blob,{name:item.name,kind:'image'});
      if(!await S.imgAsync(assetId))throw Error('चित्र नहीं खुला');
      return {id:S.uid(),assetId,name:item.name,kind:'image',libraryKey:item.id};
    })();
    inflight.set(item.id,pending);
    const cleanup=()=>{if(inflight.get(item.id)===pending)inflight.delete(item.id);};
    pending.then(cleanup,cleanup);
    return pending;
  }
  async function bindPremium(el,bgOnly=false) {
    const holder=el.querySelector('[data-premium-grid]'),status=el.querySelector('[data-premium-note]'),search=el.querySelector('[data-premium-find]'),cat=el.querySelector('[data-premium-category]');
    if(!holder)return;let entries;
    try{entries=await premiumCatalog();}catch(e){if(holder.isConnected)status.textContent='❌ '+e.message;return;}
    if(!holder.isConnected||curPanel!==(bgOnly?'bgpick':'premium'))return;
    entries=entries.filter(x=>x&&/^[a-z0-9-]+$/.test(x.id)&&typeof x.name==='string'&&typeof x.category==='string'&&['character','animal','prop','background'].includes(x.kind)&&/^[a-z0-9-]+\.(?:webp|png)$/.test(x.file));
    if(bgOnly)entries=entries.filter(x=>x.kind==='background');
    else entries=entries.concat([...nativeDrawers.keys()]);
    for(const name of [...new Set(entries.map(x=>x.category))])cat.add(new Option(name+' ('+entries.filter(x=>x.category===name).length+')',name));
    if(premiumStart&&!bgOnly&&entries.some(x=>x.category===premiumStart))cat.value=premiumStart;premiumStart='';
    const pageSize=12,prev=el.querySelector('[data-premium-prev]'),next=el.querySelector('[data-premium-next]'),pageLabel=el.querySelector('[data-premium-page]');let page=0;
    async function insert(item,button){
      const project=doc,target=scene(),clickedTime=t;button.disabled=true;status.textContent='चित्र तैयार…';
      try{
        const m=await premiumMedia(project,item);
        if(project!==doc||target!==scene())return;
        before();if(!project.media.some(a=>a.assetId===m.assetId))project.media.push(m);
        if(item.kind==='background'){
          let b=target.layers.find(l=>l.kind==='bg');if(!b){b=bgLayer('village',target.dur);target.layers.unshift(b);}
          Object.assign(b,{name:item.name,assetId:m.assetId,illus:false,tod:''});
        }else{
          const isChar=item.kind==='character';
          let cast=isChar?doc.cast.find(c=>c.premiumKey===item.id):null;
          if(isChar&&!cast){cast=newCast(item.name,'');cast.assetId=m.assetId;cast.useImage=true;cast.premiumKey=item.id;doc.cast.push(cast);}
          const L=charLayer(cast?.id||null,item.name,premiumPlacement(target.layers));
          L.kind=isChar?'char':'img';L.assetId=m.assetId;L.action='none';L.start=Math.min(+clickedTime.toFixed(2),Math.max(0,target.dur-.1));L.dur=target.dur-L.start;
          L.keys[0].s=item.kind==='prop'?.22:item.kind==='animal'?.36:.63;
          target.layers.push(L);sel=L.id;
        }
        changed();status.textContent='✓ '+item.name+' सीन में जुड़ा';
      }catch(e){status.textContent='❌ '+e.message;}finally{button.disabled=false;}
    }
    function refresh(){
      const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[‐‑–—-]/g,' ');
      const terms=normalize(search.value).trim().split(/\s+/).filter(Boolean),g=cat.value;
      const shown=entries.filter(x=>(!g||x.category===g)&&terms.every(term=>normalize(x.name+' '+x.category+' '+(x.search||'')).includes(term)));
      const pages=Math.max(1,Math.ceil(shown.length/pageSize));page=Math.max(0,Math.min(page,pages-1));
      prev.disabled=page===0;next.disabled=page>=pages-1;pageLabel.textContent=(page+1)+' / '+pages;
      holder.replaceChildren();status.textContent=shown.length?shown.length+' अलग चित्र · कुल '+entries.length:'कोई चित्र नहीं मिला। दूसरा शब्द या श्रेणी आज़माएँ।';
      for(const item of shown.slice(page*pageSize,(page+1)*pageSize)){
        const card=document.createElement('div');card.className='mi';card.style.color='var(--txt,#f5f2ed)';
        const cv=document.createElement('canvas');cv.width=150;cv.height=104;cv.setAttribute('aria-label',item.name);
        const title=document.createElement('small');title.textContent=item.name;title.style.color='#f7ecda';title.style.fontWeight='600';
        const dims=document.createElement('small');dims.textContent=(item.rect?.[2]||'?')+' × '+(item.rect?.[3]||'?')+' px';dims.style.color='#c5cbd8';dims.title='मूल PNG का पिक्सेल आकार';
        const add=document.createElement('button');add.type='button';add.textContent=item.kind==='background'?'🏞️ लगाएँ':item.kind==='character'?'＋ चित्र पात्र':'＋ जोड़ें';
        add.setAttribute('aria-label',item.name+' सीन में जोड़ें');add.onclick=()=>insert(item,add);
        const dl=document.createElement('button');dl.type='button';dl.textContent='↓ PNG';dl.setAttribute('aria-label',item.name+' PNG डाउनलोड');
        dl.onclick=async()=>{dl.disabled=true;try{const c=await premiumCrop(item,false);c.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=item.id+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);},'image/png');}catch(e){status.textContent='❌ '+e.message;}finally{dl.disabled=false;}};
        card.append(cv,title,dims,add,dl);holder.append(card);
        premiumCrop(item,true).then(c=>{if(cv.isConnected)cv.getContext('2d').drawImage(c,0,0);}).catch(()=>{title.textContent=item.name+' (चित्र नहीं खुला)';});
      }
    }
    const reset=()=>{page=0;refresh();};
    prev.onclick=()=>{page--;refresh();};next.onclick=()=>{page++;refresh();};
    search.oninput=reset;cat.onchange=reset;refresh();
  }

  const lineShots={face:'चेहरा और होंठ',bust:'चेहरा और कंधे',hands:'हाथों के लिए ज़्यादा जगह',wide:'पूरा सीन'};
  function lineShotPanel(sc){
    const current=R.activeLine(sc,t);
    const choices=(sc.lines||[]).map((line,i)=>{
      if(!line.castId||!(line.dur>0))return '';
      const who=castOf(line)?.name||'पात्र';
      const text=String(line.text||'').slice(0,64);
      return `<option value="${i}" ${line===current?'selected':''}>${i+1} · ${esc(who)} · ${esc(text)}</option>`;
    }).join('');
    if(!choices)return '<small>अलग फ़्रेम के लिए किसी पात्र का संवाद जोड़ें।</small>';
    return `<div class="box" style="min-width:0">
      <label>संवाद चुनें<select data-shot-line style="min-height:44px;width:100%;min-width:0">${choices}</select></label>
      <label>सिर्फ़ इस संवाद का फ़्रेम<select data-line-shot style="min-height:44px;width:100%">
        <option value="">सीन की सेटिंग</option>
        ${Object.entries(lineShots).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}
      </select></label>
      <small>दूसरे संवादों को बदले बिना फ़्रेम चुनें। सुनने वाले पर कट के समय सीन की सेटिंग लागू होगी।</small>
    </div>`;
  }
  function panel(name, keep) {
    cancelReview?.();
    if (['collection','director','motion'].includes(name) && playing) stop();
    const el = q('.ed-panel');
    if(!keep && innerWidth<900 && name!=='motion' && name!=='collection')
      requestAnimationFrame(()=>{if(!el.hidden&&curPanel===name)el.scrollIntoView({block:'center'})});
    if (!keep && curPanel === name && !el.hidden) { el.hidden = true; curPanel = null; return; }
    curPanel = name; el.hidden = false; el.dataset.panel=name;
    const sc = scene(), close = '<button class="ed-x">✕</button>';
    const P = {
      layers:()=>`<h4>लेयर · सीन ${si+1}</h4>
        <p class="hint">ऊपर वाली परत सामने दिखती है। कई परतें चुनकर उन्हें साथ बदलें।</p>
        <div class="layer-actions">${[['show','दिखाएँ'],['hide','छिपाएँ'],['lock','लॉक'],['unlock','खोलें']].map(([k,v])=>`<button data-many="${k}">${v}</button>`).join('')}</div>
        ${sc.layers.map((l,i)=>`<div class="layer-line"><input type="checkbox" aria-label="लेयर ${i+1} चुनें" data-layer-index="${i}" ${l.id===sel?'checked':''}><button data-pick-layer="${i}">${l.locked?'🔒 ':''}${l.hidden?'◌ ':''}${esc(getName(l)||l.kind)}</button><span>${Number(l.dur).toFixed(1)}s</span></div>`).reverse().join('')}`,
      collection: collectionView,
      director: () => directorView(sc),
      motion: () => motionView(sc),
      help: () => `<h4>📘 एडिटर कैसे चलाएँ</h4><ol class="hint">
        <li>स्क्रिप्ट बनने के बाद हर सीन अपने-आप बनता है: जगह के हिसाब से 4K वेक्टर बैकग्राउंड, कैरेक्टर, डायलॉग, सबटाइटल।</li>
        <li>🧑 कैरेक्टर: हर कैरेक्टर हमारा अपना वेक्टर कार्टून है (4K में भी साफ़)। 🎨 बिल्डर में किसान, महिला, बच्चा, दादा-दादी, मास्टर जी, दुकानदार, चुड़ैल, भूत, कुत्ता, बिल्ली, गाय — रंग, बाल, कपड़े, पगड़ी, चश्मा, मूँछ, बिंदी, लाठी, आवाज़ चुनें। 📚 लाइब्रेरी में सेव करें तो हर प्रोजेक्ट में मिलेगा।</li>
        <li>कैरेक्टर चुनकर एक्शन (चलना, दौड़ना, बैठना, हाथ हिलाना, इशारा, नमस्ते, डरकर काँपना, कूदना) और भाव (खुश, दुखी, गुस्सा, डरा, हैरान) चुनें। पलकें अपने-आप झपकती हैं।</li>
        <li>🗣️ डायलॉग: हर लाइन किसने बोली चुनें — उसी का मुँह हिलेगा (लिप-सिंक)। 🎵 ऑडियो में अपनी MP3 (smartawaaz.me) डालें तो 👄 उसी आवाज़ से मुँह चलेगा।</li>
        <li>🏞️ बैकग्राउंड: नीचे 🏞️ या ⚙️ सीन → "बैकग्राउंड बदलें" — 40+ जगहें (गाँव, खेत दिन/रात, बाज़ार, स्कूल, मंदिर, घाट, जंगल, शहर, रेलवे स्टेशन, अस्पताल, पुलिस थाना, महल, पहाड़, समुद्र तट, बैठक, बेडरूम, आँगन, दुकान, दफ़्तर, पार्क, रेगिस्तान, बर्फ़, बारिश, शादी)। दिन/शाम/रात चुनें, 📤 अपनी तस्वीर भी लगा सकते हैं। 🎥 कैमरा बाएँ→दाएँ = परतों वाला पैरालैक्स।</li>
        <li>🧺 ➕ सामान: 130+ चीज़ें (फल, सब्ज़ी, बर्तन, घर का सामान, पढ़ाई, गाँव/बाहर) — खोजें, टैप करके डालें, खींचें, छोटा-बड़ा, ↔️ पलटें, ⟲⟳ घुमाएँ, 🔄 बदलें। 🐾 जानवर: 🧑 कैरेक्टर → "जानवर जोड़ें"।</li>
        <li>🤖 स्क्रिप्ट में "खेत में भैंस", "मटके से पानी", "रेलवे स्टेशन पर" जैसे शब्द हों तो जानवर, सामान और बैकग्राउंड अपने-आप लगते हैं।</li>
        <li>कैनवास पर खींचें, दो उँगली से छोटा-बड़ा। 🔑 चालू करके अलग समय पर खींचें = कीफ़्रेम। "🚶‍♂️ चलकर पार" = एक टैप में चलना।</li>
        <li>⬇️ डाउनलोड → ☁️ <b>MP4 सर्वर रेंडर (1080p/4K)</b>: (1) रेंडर फ़ाइल बनाएँ (2) GitHub पर <i>render-jobs</i> फ़ोल्डर में अपलोड करके Commit दबाएँ (3) Actions में रेंडर चलेगा (4) Releases से MP4 + सबटाइटल डाउनलोड करें। आपकी कोई key वेबसाइट या फ़ाइल में नहीं जाती।</li>
        <li>कंप्यूटर हो तो: <code>cd render-kit && npm i && pip install edge-tts</code> फिर <code>node render-kit/svs-render.mjs video.json --res 4k</code></li></ol>
        <p class="hint">AI फ़ोटो (वैकल्पिक): Pollinations मुफ़्त, 45 सेकंड में 1 इमेज, 768px तक — 4K के लिए वेक्टर कैरेक्टर/बैकग्राउंड बेहतर हैं।</p>`,
      cast: () => `<h4>🧑 कैरेक्टर</h4><div class="box"><b>3D पात्र स्टूडियो की मुद्रा / हरकत</b> <label class="up">📥 3D लेयर JSON डालें<input type="file" accept=".json,application/json" data-import3d hidden></label><p class="hint">3D पात्र स्टूडियो से निकाली लेयर में शरीर, हरकत और कीफ़्रेम आएँगे। डायलॉग व आवाज़ मुख्य एडिटर में जोड़ें।</p></div><button data-p2="collection">▦ पात्र और पशु-पक्षी देखें</button><div class="box"><b>🎨 प्रोजेक्ट स्टाइल</b> <select data-docstyle>${Object.entries(PU.STYLES).map(([k, v]) => `<option value="${k}" ${(doc.charStyle || '25d') === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <br><b>🖌️ आर्ट लुक</b> <select data-doclook>${Object.entries(R.LOOKS || {}).map(([k, v]) => `<option value="${k}" ${(doc.look || '') === k ? 'selected' : ''}>${v}</option>`).join('')}</select> <span class="hint">पूरे वीडियो पर रंग-ढंग (प्रीव्यू, WebM और MP4 तीनों में)</span><br>
        <button data-desibg>🏞️ सभी सीन में देसी बैकग्राउंड</button> <button data-p2="illus">🖼️ AI इलस्ट्रेशन मोड</button><p class="hint">देसी 2D = TV कार्टून जैसा: मोटी साफ़ लाइन, सपाट रंग + एक छाया, बड़ी आँखें। हर कैरेक्टर का अपना स्टाइल 🎨 बिल्डर में भी चुन सकते हैं।</p></div><p class="hint">हर कैरेक्टर हमारा अपना <b>वेक्टर (4K)</b> कार्टून है — कोड से बनता है, इसलिए 4K में भी एकदम साफ़। 🎨 बिल्डर में चेहरा, बाल, कपड़े, रंग, आवाज़ बदलें। चाहें तो AI फ़ोटो भी लगा सकते हैं (वैकल्पिक, 768px तक)।</p>` +
        doc.cast.map(c => `<div class="ed-cast" data-c="${c.id}"><div class="thumb">${getSpec({ castId: c.id }) ? '<canvas class="pv" width="120" height="150"></canvas>' : c.assetId ? '<img data-asset="' + c.assetId + '">' : '🧍'}</div>
          <div><b>${esc(c.name)}</b> <span class="hint">${c.rig?.atlas?'♛ 8 दिशाएँ':c.photo ? '📸 फ़ोटो किरदार' : c.useImage && c.assetId ? '📷 AI फ़ोटो' : '🖌️ वेक्टर 4K'}${c.voice ? ' · 🔊 ' + (c.voice.name || '').replace('hi-IN-', '').replace('Neural', '') : ''}</span>
          ${c.photo ? `<div><button data-pface>🙂 चेहरा सेट करें</button><button data-add>➕ सीन में डालें</button></div><label>🔊 आवाज़ <select data-pvoice>${voiceOptions(c.voice)}</select></label>` : c.rig?.atlas?'<div><button data-add>➕ सीन में डालें</button></div>':`<div><button data-build>🎨 बिल्डर</button><button data-add>➕ सीन में डालें</button>${c.assetId ? `<button data-mode>${c.useImage ? '🖌️ वेक्टर लगाएँ' : '📷 AI फ़ोटो लगाएँ'}</button>` : ''}</div>`}
          <details ${c.photo||c.rig?.atlas ? 'hidden' : ''}><summary class="hint">📷 AI फ़ोटो (वैकल्पिक)</summary><textarea data-look rows="2" placeholder="रूप-रंग (अंग्रेज़ी बेहतर): e.g. old Indian farmer, white dhoti, turban">${esc(c.look)}</textarea>
          <button data-gen>✨ AI से बनाएँ</button><label class="up">📷 फ़ोटो<input type="file" accept="image/*" data-upc hidden></label>${c.rawId ? `<div class="recut">✂️ कटाई <input type="range" min="20" max="130" value="${c.thr || 55}" data-thr> <button data-recut>फिर काटें</button></div>` : ''}
          ${(c.versions || []).length > 1 ? '<div class="vers">' + c.versions.map(v => `<img data-asset="${v}" data-ver="${v}">`).join('') + '</div>' : ''}</details></div></div>`).join('') +
        (globalThis.SVSPhoto ? `<div class="box"><b>📸 फ़ोटो से किरदार</b> <span class="hint">असली जैसी फ़ोटो बोलेगी — साँस, पलक, सिर घुमाना, 3D गहराई (पैरालैक्स) और लिप-सिंक</span><div class="row"><label class="up">📤 फ़ोटो चुनें<input type="file" accept="image/*" data-photoc hidden></label><button data-img4k>🖼️ 4K फ़ोटो-रियल इमेज बनाएँ</button></div><p class="hint">सामने देखता एक चेहरा सबसे अच्छा चलता है। सिर्फ़ अपनी या इजाज़त वाली फ़ोटो डालें।</p></div>` : '') +
        `<button data-newc>➕ नया कैरेक्टर</button> <button data-autoc>🖌️ सबको अपने-आप वेक्टर बनाएँ</button> <button data-allc>✨ सभी AI फ़ोटो (कतार)</button>
        <div class="box"><b>🐾 जानवर जोड़ें</b> <span class="hint">(${Object.keys(PU.KINDS).length - 2} जानवर/पक्षी — चलना, दौड़ना, बैठना, बोलना, कूदना, पलक, मुँह)</span><div class="presets">${['kutta', 'billi', 'gaay', ...(PU.ANIMAL_KEYS || []), 'bhediya'].filter(k => PU.PRESETS[k]).map(k => `<button data-animal="${k}">${PU.PRESETS[k].label}</button>`).join('')}</div></div>`,
      builder: () => builderHTML(),
      photoface: () => { const L = layer(faceId) || doc.scenes.flatMap(s2 => s2.layers).find(l => l.id === faceId); if (!L) return '<p class="hint">पहले कोई 📸 फ़ोटो किरदार चुनें</p>';
        return `<h4>🙂 चेहरा सेट करें — ${esc(L.name)}</h4><p class="hint">एक बटन चुनें, फिर फ़ोटो पर टैप करें: <b>चेहरे का बीच</b> (नाक), <b>बायीं/दायीं आँख</b>, <b>मुँह</b> (होंठ जहाँ मिलते हैं)। आँख-मुँह अपने-आप अंदाज़े से लगते हैं — ज़रूरत हो तभी बदलें।</p>
        <div class="presets"><button data-fm="face" class="on">🙂 चेहरा</button><button data-fm="eye0">👁️ बायीं आँख</button><button data-fm="eye1">👁️ दायीं आँख</button><button data-fm="mouth">👄 मुँह</button></div>
        <canvas data-fc width="480" height="270" style="width:100%;max-width:640px;touch-action:none;border-radius:8px;background:#000"></canvas>
        <label>चेहरे का आकार <input type="range" min="0.04" max="0.6" step="0.005" data-fsz value="${L.face.w}"></label>
        <label>मुँह की चौड़ाई <input type="range" min="0.01" max="0.2" step="0.002" data-fmw value="${L.mouth.w}"></label>
        <div class="row">${window.FaceDetector ? '<button data-fauto>🤖 अपने-आप खोजें</button>' : ''}<button data-freset>↺ डिफ़ॉल्ट</button><button data-ftalk>▶ बोलकर देखें</button><button class="primary" data-fdone>✓ हो गया</button></div>
        <p class="hint">हरा = चेहरा, नीला = आँखें, लाल = मुँह। एडिटर ▶ में साँस, पलक, सिर घुमाना, 3D गहराई और लिप-सिंक दिखेगा (डायलॉग में यह किरदार चुनें)।</p>`; },
      props: () => { if (!PR) return '<p class="hint">सामान लाइब्रेरी लोड नहीं हुई</p>'; const ql = propQ.trim().toLowerCase();
        const list = PR.keys().filter(k => (propCat === 'all' || PR.LIB[k].cat === propCat) && (!ql || [PR.LIB[k].hi, PR.LIB[k].en, ...(PR.LIB[k].kw || [])].join(' ').toLowerCase().includes(ql)));
        return `<h4>🧺 ${propSwap ? 'सामान बदलें' : 'सामान जोड़ें'} <span class="hint">(${PR.keys().length} चीज़ें · 4K वेक्टर)</span></h4>
        <div class="row nowrap"><input data-pq placeholder="🔍 खोजें: आम, मटका, साइकिल, lantern…" value="${esc(propQ)}"></div>
        <div class="presets">${[['all', '✨ सभी'], ...Object.entries(PR.CATS)].map(([k, v]) => `<button data-pcat="${k}" class="${propCat === k ? 'on' : ''}">${v}</button>`).join('')}</div>
        <div class="ed-grid">${list.map(k => `<button class="mi" data-pk="${k}" title="${esc(PR.LIB[k].en)}"><canvas width="96" height="80"></canvas><small>${PR.LIB[k].e || ''} ${esc(PR.LIB[k].hi)}</small></button>`).join('') || '<p class="hint">कुछ नहीं मिला</p>'}</div>
        <p class="hint">टैप करें = सीन में जुड़ेगा (प्लेहेड से सीन के अंत तक)। फिर कैनवास पर खींचें, दो उँगली से छोटा-बड़ा, ↔️ पलटें, ⟲⟳ घुमाएँ, 🗑️ हटाएँ। झूलना/भाप/लौ अपने-आप चलती है।</p>`; },
      bgpick: () => { const BG = BGK, cur = sc.layers.find(l => l.kind === 'bg'), cats = BG.CATS || {};
        const bq = bgQ.trim().toLowerCase(), list = Object.keys(BG.KINDS).filter(k => (bgCat === 'all' || (BG.CAT_OF || {})[k] === bgCat) && (!bq || bgMatch(BG, k, bq)));
        return `<button class="back2" data-p2="scene">← सीन सेटिंग</button><h4>🏞️ बैकग्राउंड बदलें — ${esc(sc.name)} <span class="hint">(${Object.keys(BG.KINDS).length} वेक्टर बैकग्राउंड, 4K)</span></h4>
        <div class="row"><label class="up">📤 अपनी तस्वीर को बैकग्राउंड बनाएँ<input type="file" accept="image/*" data-bgup hidden></label>
        <label>समय<select data-btod>${TODS.map(([k, v]) => `<option value="${k}" ${(cur?.tod || '') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <button data-bgall>📚 यही बैकग्राउंड सभी सीन में</button></div>
        <button data-p2="premium">🎨 सभी प्रीमियम चित्र</button>
        <div class="box"><b>🎨 प्रीमियम चित्र बैकग्राउंड</b>${premiumControls(true)}<p class="hint">एक बार जोड़ने के बाद मेरी फ़ाइलों और कई सीन में फिर उपयोग करें।</p></div>
        <div class="row nowrap"><input data-bq placeholder="🔍 खोजें: मंदिर, बाज़ार, रात, स्कूल, नदी…" value="${esc(bgQ)}"></div>
        <div class="presets">${[['all', '✨ सभी'], ...Object.entries(cats)].map(([k, v]) => `<button data-bcat="${k}" class="${bgCat === k ? 'on' : ''}">${v}</button>`).join('')}</div>
        <div class="ed-grid">${list.map(k => `<button class="mi fr ${cur && !cur.assetId && String(cur.proc).split('~')[0] === k ? 'on' : ''}" data-bk="${k}"><canvas width="160" height="90"></canvas><small>${esc(BG.KINDS[k])}</small></button>`).join('')}${list.length ? '' : '<p class="hint">कुछ नहीं मिला — दूसरा शब्द आज़माएँ या "✨ सभी" चुनें</p>'}</div>
        <p class="hint">हर बैकग्राउंड कोड से बनता है — 1080p और 4K दोनों में एकदम साफ़। कैमरा चलाने पर परतें (पैरालैक्स) अलग-अलग चलती हैं।</p>`; },
      lines: () => linesHTML(sc),
      premium: () => `<h4>🎨 प्रीमियम चित्र लाइब्रेरी</h4><button data-p2="collection">← सामान्य लाइब्रेरी</button><p class="hint">मौलिक 3D-शैली के चित्र। चित्र पात्र/जीव अलग रिग वाले मॉडल नहीं हैं। PNG मूल पिक्सेल आकार में डाउनलोड होता है; 4K वीडियो आउटपुट अलग है।</p>${premiumControls()}`,
      media: () => `<h4>🖼️ मीडिया</h4><button data-p2="premium">🎨 प्रीमियम चित्र लाइब्रेरी</button><label class="up big">📤 फ़ोन से इमेज / ऑडियो डालें<input type="file" accept="image/*,audio/*" multiple data-up hidden></label>
        <div class="ed-grid">${doc.media.map(m => `<div class="mi" data-m="${m.id}">${m.kind === 'image' ? `<img data-asset="${m.assetId}">` : '🎵'}<small>${esc(m.name).slice(0, 18)}</small>
          ${m.kind === 'image' ? '<button data-addimg>➕ सीन</button>' + (globalThis.SVSPhoto ? '<button data-addphoto>📸 किरदार</button>' : '') + '<button data-asbg>🏞️ BG</button><button data-key>✂️ BG हटाएँ</button>' : '<button data-voice>🗣️ आवाज़</button><button data-music>🎶 म्यूज़िक</button>'}</div>`).join('') || '<p class="hint">अभी कुछ नहीं</p>'}</div>`,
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
        return `<button class="back2" data-p2="lines">← डायलॉग</button><h4>🎵 ऑडियो — ${esc(sc.name)}</h4>${tr('voice', '🗣️ आवाज़ (smartawaaz.me)')}${tr('music', '🎶 बैकग्राउंड म्यूज़िक')}
          ${sc.voice ? `<button data-lip>👄 आवाज़ से लिप-सिंक ${sc.lipAudio ? '✓' : ''}</button>` : ''} <button data-fit>⏱️ सीन की लंबाई = आवाज़ की लंबाई</button> <button data-musicall>🎶 यही म्यूज़िक सभी सीन में</button>
          <p class="hint">आवाज़ smartawaaz.me पर सीन का टेक्स्ट डालकर MP3 बनाएँ, फिर यहाँ डालें।</p><details><summary>इस सीन का टेक्स्ट</summary><p class="hint" style="white-space:pre-wrap">${esc(sc.text)}</p></details>`; },
      fx: () => `<button class="back2" data-p2="lines">← डायलॉग</button><h4>👻 इफ़ेक्ट (हॉरर मोड) — ${esc(sc.name)}</h4>` + [['butterfly','🦋 जादुई तितली'], ['dark', '🌑 अँधेरा'], ['vignette', '⚫ विनेट (किनारे काले)'], ['flicker', '💡 टिमटिमाती रोशनी'], ['fog', '🌫️ कोहरा']]
        .map(([k, v]) => `<label class="chk"><input type="checkbox" data-fx="${k}" ${sc.fx?.[k] ? 'checked' : ''}> ${v}</label>`).join('<br>') +
        `<br><button data-horror>👻 पूरा हॉरर मोड</button> <button data-fxall>सभी सीन में लगाएँ</button>`,
      illus: () => `<button class="back2" data-p2="cast">← कैरेक्टर</button><h4>🖼️ AI इलस्ट्रेशन मोड</h4><p class="hint">हर सीन के लिए AI (Gemini) पहले देसी TV-कार्टून स्टाइल में चित्र का विवरण लिखेगा, फिर Pollinations (मुफ़्त) से चित्र बनेगा और वीडियो में धीमा ज़ूम (Ken Burns) चलेगा। मुफ़्त सीमा: लगभग 45 सेकंड में 1 चित्र, 768px तक — 4K के लिए वेक्टर कैरेक्टर बेहतर हैं।</p>
        <label>किन सीन में<select data-iw><option value="one">सिर्फ़ यह सीन (${esc(sc.name)})</option><option value="all">सभी सीन (${doc.scenes.length})</option></select></label>
        <label>चित्र में<select data-im><option value="bg">सिर्फ़ बैकग्राउंड (कैरेक्टर वेक्टर ही रहें, लिप-सिंक चलेगा)</option><option value="full">पूरा दृश्य कैरेक्टर समेत (वेक्टर कैरेक्टर छिपेंगे)</option></select></label>
        <button data-illus>✨ इलस्ट्रेशन बनाएँ</button> <button data-illusoff>↩️ वेक्टर पर वापस</button><p class="hint" data-ist></p>`,
      videogen: () => `<h4>🎥 वीडियो AI</h4><p class="hint">AI से असली वीडियो क्लिप बनाना अगले स्टेप में आएगा (मुफ़्त सर्वर ढूँढ़ रहे हैं)। अभी के लिए: बैकग्राउंड पर "धीमा ज़ूम", कैरेक्टर के एक्शन (चलना, बोलना, कूदना) और कीफ़्रेम से हलचल बनाएँ।</p>`,
      scene: () => `<h4>⚙️ सीन सेटिंग</h4><label>नाम<input data-s="name" value="${esc(sc.name)}"></label>
        <label>लंबाई (सेकंड)<input type="number" min="1" max="600" step="0.001" data-s="dur" value="${displaySeconds(sc.dur)}"></label>
        <label>🎥 कैमरा<select data-cam>${Object.entries(R.CAMS).map(([k, v]) => `<option value="${k}" ${(sc.cam?.mode || 'none') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        ${sc.cam?.mode==='ensemble'?'<small>कैमरा पूरे सीन में पात्रों के रास्ते देखकर एक स्थिर फ़्रेम रखेगा। झटका बंद रहेगा। ज़ूम की सीमा नीचे चुनें। क्लोज़-अप के लिए डायलॉग मोड चुनें।</small>':''}
        ${sc.cam?.mode==='ensemble'?`<label class="chk"><input type="checkbox" data-frame-props ${sc.cam.frameProps?'checked':''}> हाथ और वस्तुओं के लिए जगह रखें</label><small>चलते पात्र के साथ थैला या दूसरी वस्तु भी दिखाने के लिए कैमरा ज़रूरत के अनुसार ज़ूम घटाएगा।</small>`:''}
        ${sc.cam?.mode==='follow'?`<label>किसके साथ चलें<select data-follow-target style="min-height:44px"><option value="">चलता पात्र अपने आप चुनें</option>${trackChoices(sc.layers.filter(l=>l.kind==='char')).map(l=>`<option value="${esc(l.id)}" ${l.id===sc.cam.target?'selected':''}>${esc(getName(l))}</option>`).join('')}</select></label><small>पात्र को पूरा दिखाने के लिए ज़ूम अपने आप सीमित रहेगा।</small>`:''}
        ${sc.cam?.mode==='speechClose'?`<label>संवाद का फ़्रेम<select data-speech-shot style="min-height:44px">
          <option value="face">चेहरा और होंठ</option>
          <option value="bust" ${sc.cam.speechShot==='bust'?'selected':''}>चेहरा और कंधे</option>
          <option value="hands" ${sc.cam.speechShot==='hands'?'selected':''}>हाथों के लिए ज़्यादा जगह</option>
        </select></label><small>बोलने वाले का फ़्रेम अपने आप बदलेगा। सुनने वाले पर कट चुना है तो उसकी प्रतिक्रिया भी दिखेगी। संवाद के बाहर पूरा सीन दिखेगा।</small>${lineShotPanel(sc)}`:`
        <label>ज़ूम ${(sc.cam?.zoom || 1.3).toFixed(2)}× <input type="range" min="1.05" max="2.5" step="0.05" data-camz value="${sc.cam?.zoom || 1.3}"></label>
        <label>📳 झटका ${(+sc.cam?.shake || 0).toFixed(1)} <input type="range" min="0" max="1" step="0.1" data-cams ${sc.cam?.mode==='ensemble'?'disabled':''} value="${+sc.cam?.shake || 0}"></label>`}
        <label>🎞️ इस सीन में आने का ट्रांज़िशन<select data-tr>${Object.entries(R.TRANS).map(([k, v]) => `<option value="${k}" ${(sc.trans?.type || 'none') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>ट्रांज़िशन समय ${(+sc.trans?.dur || 0.6).toFixed(1)} s <input type="range" min="0.2" max="2" step="0.1" data-trd value="${+sc.trans?.dur || 0.6}"></label>
        <button data-trall>🎞️ यही ट्रांज़िशन सभी सीन में</button> <button data-dlg>🎬 सभी सीन: डायलॉग मोड कैमरा</button>
        <button class="primary" data-p2="bgpick">🏞️ बैकग्राउंड बदलें</button>
        <label>बैकग्राउंड<select data-sproc>${Object.entries(window.SVSBg ? SVSBg.KINDS : {}).map(([k, v]) => `<option value="${k}" ${(sc.layers.find(l => l.kind === 'bg')?.proc) === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>जगह<input data-s="location" value="${esc(sc.location)}"></label><label>बैकग्राउंड प्रॉम्प्ट (AI)<textarea data-s="prompt" rows="2">${esc(sc.prompt)}</textarea></label>
        <label>सीन का टेक्स्ट / डायलॉग<textarea data-s="text" rows="4">${esc(sc.text)}</textarea></label>
        <button data-g="bg">✨ AI बैकग्राउंड</button> <button data-sdup>⧉ सीन डुप्लिकेट</button> <button data-sl>◀ खिसकाएँ</button> <button data-sr>खिसकाएँ ▶</button> <button data-sdel>🗑️ सीन हटाएँ</button>
        <button data-rebuild>♻️ स्क्रिप्ट से सारे सीन फिर बनाएँ</button>`,
      frames: () => {const win=R.sceneWindow(doc.scenes.length,si,18);return `<h4>🎞️ सीन सूची (${doc.scenes.length})</h4><div class="ed-projectnav"><button data-frame-page="-1" ${win.page===0?'disabled':''}>‹ पिछला</button><span>पेज ${win.page+1}/${win.pages}</span><button data-frame-page="1" ${win.page>=win.pages-1?'disabled':''}>अगला ›</button></div><div class="ed-grid">`+doc.scenes.slice(win.first,win.last).map((sc,i)=>`<div class="mi fr" data-i="${win.first+i}"><canvas width="160" height="${isV()?284:isSq()?160:90}"></canvas><small>${win.first+i+1}. ${esc(sc.name)} · ${displaySeconds(sc.dur)}s</small></div>`).join('')+'</div>';},
      history: () => `<h4>🕘 हिस्ट्री</h4><button data-a2="undo">↶ अनडू</button> <button data-a2="redo">↷ रीडू</button><p class="hint">सेव किए वर्ज़न (हर 2 मिनट ऑटो + 💾 दबाने पर):</p><div data-vers>लोड…</div>`,
      download: () => `<h4>⬇️ डाउनलोड</h4>
        <div class="box"><b>🎬 किस हिस्से का वीडियो चाहिए?</b><p class="hint">पूरा प्रोजेक्ट ${R.timecode(R.projectLength(doc))} · ${doc.scenes.length} सीन। लंबे वीडियो के लिए सीन के हिस्से बनाना और MP4 स्थानीय रूप से पूरा करना बेहतर है।</p>
        <label>सीन चुनें<select data-range><option value="all">पूरा प्रोजेक्ट</option><option value="one">सिर्फ़ वर्तमान सीन</option><option value="range">पहले से आख़िरी सीन तक (अध्याय)</option></select></label>
        <div class="row"><label>पहला सीन<input type="number" data-range-first min="1" max="${doc.scenes.length}" value="${si+1}" disabled></label><label>आख़िरी सीन<input type="number" data-range-last min="1" max="${doc.scenes.length}" value="${Math.min(doc.scenes.length,si+24)}" disabled></label></div>
        <p class="hint" data-range-status role="status"></p><p class="hint">चुना अध्याय स्वतंत्र वीडियो होगा; उसका समय 00:00 से शुरू होगा। पिछले अध्याय का ट्रांज़िशन पहले सीन में नहीं आएगा।</p></div>
        <div class="box"><b>PNG चित्र · ${isV()?'2160 × 3840':isSq()?'2160 × 2160':'3840 × 2160'}</b>
        <div><button data-shot="all">पूरा फ़्रेम</button><button data-shot="single">चुनी परत · पारदर्शी PNG</button></div>
        <p class="hint">वेक्टर सीधे इस आकार में बनते हैं। छोटी अपलोड की गई तस्वीर में मूल विवरण ही रहेगा।</p></div>
        <div class="box"><b>☁️ MP4 सर्वर रेंडर — 1080p / 4K, बिना वॉटरमार्क (सुझाव)</b>
        <p class="hint">MP4 में हिंदी आवाज़, लिप-सिंक, सबटाइटल (.srt), H.264 + AAC। 5 घंटे की टाइमलाइन समर्थित है; लंबे/4K/3D रेंडर के लिए PC का रेंडर किट या छोटे अध्याय चुनें। GitHub रन समय, स्टोरेज और आवाज़-सेवा की सीमाएँ लागू हैं।</p>
        <label>क्वालिटी<select data-sres><option value="1080">1080p (Full HD)</option><option value="4k">4K (3840×2160 · 9:16 में 2160×3840)</option></select></label>
        <label>FPS<select data-sfps><option value="30">30</option><option value="25">25</option><option value="24">24</option></select></label>
        <label class="chk"><input type="checkbox" data-stts checked> बिना रिकॉर्डिंग वाली लाइन की आवाज़ अपने-आप बनाएँ</label>
        <label>डायलॉग का समय<select data-stiming><option value="editor">एडिटर जैसा (समय, वॉल्यूम, सीन अवधि)</option><option value="reflow">नई आवाज़ों की लंबाई के अनुसार अपने-आप</option></select></label>
        <p class="hint">एडिटर मोड में तय समय और कट ज्यों के त्यों रहते हैं। नई TTS आवाज़ें लंबी हों तो ओवरलैप हो सकती हैं; पहले एडिटर में आवाज़ बनाकर समय जाँचें या अपने-आप चुनें।</p>
        <p class="hint"><strong>निजता:</strong> GitHub पर रेंडर फ़ाइल के साथ आपकी तस्वीरें और रिकॉर्डिंग सार्वजनिक रिपॉज़िटरी में जाती हैं। निजी सामग्री के लिए फ़ोन WebM या अपने PC पर लोकल MP4 रेंडर करें।</p>
        <button class="primary" data-job>1️⃣ रेंडर फ़ाइल बनाएँ (.json)</button><div class="hint" data-jprog></div>
        <ol class="hint"><li>ऊपर का बटन दबाएँ — फ़ाइल फ़ोन में सेव होगी।</li>
          <li><a href="https://github.com/${REPO}/upload/main/render-jobs" target="_blank" rel="noopener">2️⃣ यहाँ GitHub पर अपलोड करें ↗</a> → फ़ाइल चुनें → नीचे हरा <b>Commit changes</b> दबाएँ।</li>
          <li><a href="https://github.com/${REPO}/actions/workflows/render.yml" target="_blank" rel="noopener">3️⃣ रेंडर चलता दिखेगा ↗</a> (1 मिनट वीडियो ≈ 1080p में 2–4 मिनट, 4K में 8–15 मिनट)।</li>
          <li><a href="https://github.com/${REPO}/releases" target="_blank" rel="noopener">4️⃣ MP4 यहाँ से डाउनलोड करें ↗</a> (Releases में आपके वीडियो के नाम से)।</li></ol></div>
        <div class="box"><b>📱 फ़ोन में ही WebM</b> — सटीक मोड धीमे डिवाइस पर समय ले सकता है (${Math.round(R.projectLength(doc))} सेकंड)। स्क्रीन चालू रखें।

        <label>क्वालिटी<select data-wres><option value="480">480p (हल्का)</option><option value="720" selected>720p</option><option value="1080">1080p</option><option value="4k">4K (तेज़ फ़ोन/कंप्यूटर पर ही)</option></select></label>
        <label>सटीक फ़्रेम FPS<select data-wfps><option value="30">30</option><option value="25">25</option><option value="24">24 (हल्का)</option></select></label><label>रिकॉर्डिंग तरीका<select data-web-mode><option value="exact">सटीक फ़्रेम (अधिकतम 2 मिनट)</option><option value="draft">रियल-टाइम ड्राफ़्ट (डिवाइस गति)</option></select></label>
        <button data-export>🎬 WebM बनाएँ</button><button data-cancel-export hidden>रोकें</button><div class="hint" data-prog role="status"></div>
        <p class="hint">मौजूदा रिकॉर्ड की गई, अपलोड की गई या पहले से बनाई हुई AI आवाज़ें और म्यूज़िक शामिल होते हैं। बाकी आवाज़ पहले बनाएँ। सटीक WebM (WebCodecs/Opus) अपना फ़्रेम समय रखता है; लंबे/4K प्रोजेक्ट स्थानीय MP4 में बनाएँ।</p></div>
        <button data-file="srt">↓ SRT</button> <button data-file="vtt">↓ WebVTT</button> <button data-json>⬇️ एडिटर प्रोजेक्ट (.json, बैकअप)</button>`,
    };
    el.innerHTML = close + P[name]();
    el.querySelector('.ed-x').onclick = () => { el.hidden = true; curPanel = null; };
    el.querySelectorAll('img[data-asset]').forEach(async im => { const a = await S.getAsset(im.dataset.asset); if (a) im.src = URL.createObjectURL(a.blob); });
    el.querySelectorAll('[data-file]').forEach(b => b.onclick = () => saveCaptions(b.dataset.file));
    if(name==='premium'||name==='bgpick')bindPremium(el,name==='bgpick');
    if(name==='layers'){
      el.querySelectorAll('[data-pick-layer]').forEach(b=>b.onclick=()=>{
        sel=sc.layers[+b.dataset.pickLayer].id;draw();drawProps();tl.render();panel('layers',true);
      });
      el.querySelectorAll('[data-many]').forEach(b=>b.onclick=()=>{
        const picks=[...el.querySelectorAll('[data-layer-index]:checked')].map(n=>sc.layers[+n.dataset.layerIndex]);
        if(!picks.length||scene()!==sc)return;
        before();
        for(const l of picks){
          if(['lock','unlock'].includes(b.dataset.many))l.locked=b.dataset.many==='lock';
          else l.hidden=b.dataset.many==='hide';
        }
        changed();panel('layers',true);
        el.querySelectorAll('[data-layer-index]').forEach(n=>n.checked=picks.includes(sc.layers[+n.dataset.layerIndex]));
      });
      return;
    }
    if (name === 'collection') { el.scrollTop=0; bindCollection(el);
      requestAnimationFrame(()=>{if(curPanel==='collection'&&!el.hidden&&innerWidth<900)el.scrollIntoView({block:'center'});});return; }
    if(name==='motion'){
      bindMotion(el,sc);
      if(!keep){el.scrollTop=0;requestAnimationFrame(()=>el.scrollIntoView({block:'center'}))}
      return;
    }
    el.motionUpdate=null;
    if (name === 'director') return bindDirector(el, sc);
    bindPanel(name, el, sc);
  }


  // ---------- 🎨 Character Builder (own 4K vector characters) ----------
  let builderId = null, pvRaf = 0; const openDet = new Set();
  const LIB = 'svs_charlib';
  const lib = () => { try { return JSON.parse(localStorage.getItem(LIB) || '[]'); } catch (e) { return []; } };
  const VOICES = TT.VOICES;
  function builderHTML() {
    loadSaVoices();
    const c = doc.cast.find(x => x.id === builderId) || doc.cast[0]; if (!c) return '<p class="hint">पहले कोई कैरेक्टर जोड़ें</p>';
    builderId = c.id; if (!c.rig) c.rig = PU.autoSpec(c.name, c.look); const r = PU.normalize(c.rig), v = c.voice || r.voice || PU.defaultVoice(r);
    const opt = (o, cur) => Object.entries(o).map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${l}</option>`).join('');
    const chat = (c.aiChat || []).slice(-6).map(m => `<div class="msg u">🧑 ${esc(m.u)}</div><div class="msg a">🤖 ${esc(m.a)}</div>`).join('');
    return `<div class="act-host"></div>
      ${ACT ? '' : '<p class="hint">⚠️ Actor बिल्डर लोड नहीं हुआ — पेज रीफ़्रेश करें</p>'}
      <details class="box ai-box" data-dk="ai"><summary><b>🤖 AI से कैरेक्टर बनाएँ / बदलें</b></summary><p class="hint">हिंदी या English में लिखें — Gemini (आपकी अपनी मुफ़्त key, ⚙️ सेटिंग) पैरामीटर चुनेगा, कैरेक्टर हमारा अपना वेक्टर (4K) बनेगा।</p>
        <textarea data-aidesc rows="2" placeholder="जैसे: 50 साल का किसान, मूँछ, सफ़ेद धोती, पगड़ी">${esc(c.aiDesc || c.look || '')}</textarea>
        <div class="row"><button class="primary" data-aimake>🤖 AI से बनाएँ</button><button data-aicast>📋 स्क्रिप्ट से पूरी कास्ट</button></div>
        <div class="aichat">${chat || '<div class="hint">💬 AI सहायक: नीचे लिखें कि क्या बदलना है — "बाल लंबे करो", "साड़ी लाल करो", "चश्मा लगाओ"।</div>'}</div>
        <div class="row nowrap"><input data-aimsg placeholder="बदलाव लिखें… जैसे: साड़ी लाल करो"><button data-aisend>➤ भेजें</button></div>
        <details><summary class="hint">🖼️ रेफ़रेंस पोर्ट्रेट (Pollinations, वैकल्पिक)</summary><p class="hint">सिर्फ़ देखने के लिए तस्वीर — आपकी Pollinations key (⚙️ सेटिंग) से, या बिना key मुफ़्त (धीमा)। वीडियो में वेक्टर कैरेक्टर ही जाएगा।</p>
          <button data-aiportrait>🖼️ पोर्ट्रेट बनाएँ</button><div class="ai-ref">${c.refId ? `<img data-asset="${c.refId}">` : ''}</div></details>
        <p class="hint" data-aist></p></details>
      <details class="box" data-dk="voice"><summary><b>🔊 आवाज़</b> <span class="hint">${esc(TT.voiceLabel ? TT.voiceLabel(v) : v.name)}</span></summary>
        <div class="presets">${Object.entries(TT.PRESETS).map(([k, p]) => `<button data-vp="${k}">${p.label}</button>`).join('')}</div>
        <label>🔊 आवाज़ (${{ smart: '🟣 Smart Awaaz', supertonic: '🟢 Supertonic', edge: '🔷 Edge-TTS', upload: '📤 अपनी MP3' }[engine()]}) <button data-vsample>🔈 नमूना सुनें</button><select data-v="name">${voiceOptions(v)}</select></label>
        ${TT.isGemini(v) ? `<label>⭐ अंदाज़<select data-v="style">${TT.STYLES.map(([k, l]) => `<option value="${esc(k)}" ${(v.style || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
        <label>पिच ${v.pitch}<input type="range" min="-60" max="70" step="5" data-v="pitch" value="${parseInt(v.pitch) || 0}"></label><label>रफ़्तार ${v.rate}<input type="range" min="-40" max="40" step="5" data-v="rate" value="${parseInt(v.rate) || 0}"></label>
      </details>
      <details class="box" data-dk="more"><summary><b>⚙️ स्टाइल, प्रकार, तैयार कैरेक्टर, लाइब्रेरी</b></summary>
        <label>कैरेक्टर<select data-bc>${doc.cast.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <label>🎨 स्टाइल<select data-r="style"><option value="">प्रोजेक्ट जैसा (${PU.STYLES[doc.charStyle || '25d']})</option>${opt(PU.STYLES, r.style)}</select></label>
        <label>प्रकार<select data-r="kind">${opt(PU.KINDS, r.kind)}</select></label>
        <p class="hint">🧩 तैयार कैरेक्टर (एक टैप में पूरा रूप):</p>
        <div class="presets">${Object.entries(PU.PRESETS).filter(([k, p]) => p.kind !== 'human').map(([k, p]) => `<button data-preset="${k}" class="${r.preset === k ? 'on' : ''}">${p.label}</button>`).join('')}</div>
        <div class="row"><button data-blib>📚 मेरी लाइब्रेरी में सेव</button></div>
        ${lib().length ? `<p class="hint">📚 मेरी लाइब्रेरी (हर प्रोजेक्ट में):</p><div class="presets">${lib().map((x, i) => `<button data-lib="${i}">${esc(x.name)}</button>`).join('')}</div>` : ''}
      </details>`;
  }
  function startPreview(el) {
    cancelAnimationFrame(pvRaf); const cv2 = el.querySelector('.bld-pv canvas'); if (!cv2) return;
    const x = cv2.getContext('2d'), t0 = performance.now();
    const loop = () => {
      if (!cv2.isConnected) return;
      const c = doc.cast.find(y => y.id === builderId); if (!c) return;
      const tt = (performance.now() - t0) / 1000, a = el.querySelector('[data-pva]').value, e = el.querySelector('[data-pve]').value, talk = el.querySelector('[data-pvt]').checked;
      x.clearRect(0, 0, cv2.width, cv2.height); const g = x.createLinearGradient(0, 0, 0, cv2.height); g.addColorStop(0, '#d6efff'); g.addColorStop(0.78, '#f4f9ff'); g.addColorStop(0.78, '#a5d6a7'); g.addColorStop(1, '#81c784'); x.fillStyle = g; x.fillRect(0, 0, cv2.width, cv2.height);
      PU.draw(x, c.rig, { x: cv2.width / 2, y: cv2.height * 0.9, h: cv2.height * 0.78, action: a, lt: tt, expr: e, talking: talk, seed: 3, style: doc.charStyle || '' });
      pvRaf = requestAnimationFrame(loop);
    };
    loop();
  }
  function drawThumbs(el) {
    el.querySelectorAll('[data-c] canvas.pv').forEach(cv2 => { const c = doc.cast.find(y => y.id === cv2.closest('[data-c]').dataset.c); const x = cv2.getContext('2d'); x.fillStyle = '#eef6ff'; x.fillRect(0, 0, cv2.width, cv2.height); if(c.rig?.atlas){S.imgAsync(c.assetId).then(im=>{if(im)Palace.draw(x,im,c.rig.atlas,60,144,138)});return;} PU.draw(x, getSpec({ castId: c.id }), { x: cv2.width / 2, y: cv2.height * 0.95, h: cv2.height * 0.86, action: 'idle', lt: 0.4, seed: 2, noShadow: true, style: doc.charStyle || '' }); });
  }

  // ---------- 🗣️ Dialogue lines (who speaks when → lip-sync + subtitles + server voice) ----------
  // One paragraph per scene. Reuse cast IDs so the same voice and rig persist.
  function storyScenes(raw, proc, autoItems=false) {
    const cast = doc.cast.slice(), scenes = [];
    const blocks=[];
    for(const b of raw.trim().split(/\n\s*\n/)){
      const rows=b.replace(/\s+(?=[\u0900-\u097F]{2,20}[:：]\s)/g,'\n').split(/\r?\n/).filter(r=>r.trim());
      for(let i=0;i<rows.length;i+=4)blocks.push(rows.slice(i,i+4).join('\n'));
    }
    for (const block of blocks) {
      if (!block.trim()) continue;
      const sc = newScene({name:'सीन '+(doc.scenes.length+scenes.length+1), proc,
        text:block, style:doc.styleDefault});
      const actors = new Map();
      sc.lines = [];
      for (const row of block.split(/\r?\n/)) {
        const match = row.trim().match(/^([^:：]{1,40})[:：]\s*(.*)$/);
        const name = match ? match[1].trim() : '';
        const text = (match ? match[2] : row).trim();
        if (!text) continue;
        let person = null;
        if (name && !/^(कथावाचक|सूत्रधार|narrator)$/i.test(name)) {
          person = cast.find(c => c.name === name);
          if (!person) { person = newCast(name, ''); cast.push(person); }
          actors.set(person.id,person);
        }
        sc.lines.push({id:S.uid(),speaker:person?.name || 'कथावाचक',castId:person?.id || null,text});
      }
      if (!sc.lines.length) continue;
      sc.dur = +estimateLines(sc).toFixed(2);
      sc.layers[0].dur = sc.dur;
      [...actors.values()].forEach((c,i)=>{
        const x = (i+1)/(actors.size+1);
        const L = charLayer(c.id,c.name,x);
        const role=COL?.roleByName(c.name);if(role){L.action=role.action;L.expr=role.expr;}
        L.flip = x > .5;
        L.keys[0].s = Math.min(L.keys[0].s,(isV() ? .8 : isSq() ? 1.45 : 2.4)/actors.size);
        sc.layers.push(L);
      });
      if(autoItems && AUTO){
        const castId=nm=>{
          const existing=cast.find(c=>c.name===nm);
          if(existing)return existing.id;
          const c=newCast(nm,'');cast.push(c);return c.id;
        };
        AUTO.decorate(sc,{narration:sc.lines.map(l=>l.text).join(' । ')},{uid:S.uid,ratio:doc.ratio,castId,cast,charLayer,maxAnimals:3,maxProps:5});
        const characters=sc.layers.filter(l=>l.kind==='char');
        characters.forEach((L,i)=>{
          const k=L.keys[0];k.x=(i+1)/(characters.length+1);L.flip=k.x>.5;
          k.s=Math.min(k.s,(isV() ? .85 : isSq() ? 1.4 : 2.25)/characters.length);
        });
        const place=BGK.pickMore?.(sc.lines.filter(l=>!l.castId).map(l=>l.text).join(' '));
        if(place)sc.layers[0].proc=place;
      }
      fitLayers(sc);
      sc.cam = {mode:actors.size>1?'dialogue':'in',zoom:actors.size>1?1.22:1.12};
      scenes.push(sc);
    }
    return {cast,scenes};
  }
  function reactionFields(sc,l,i){
    const actors=doc.cast.filter(c=>c.id!==l.castId&&sc.layers.some(a=>a.castId===c.id&&a.kind==='char'));
    const r=l.reaction||{},n=i+1;
    const moods=(selected)=>Object.entries(PU.EXPR).map(([k,v])=>`<option value="${k}" ${selected===k?'selected':''}>${esc(v)}</option>`).join('');
    const seconds=(key,label,value,min,max)=>`<label>${label} <input data-response="${key}" aria-label="${label} ${n}" min="${min}" max="${max}" step="0.01" type="number" value="${Number(value).toFixed(2)}"></label>`;
    const dur=Math.max(.16,+l.dur||1);
    return `<details style="padding:6px 0" data-response-box>
      <summary style="cursor:pointer">भाव और प्रतिक्रिया · संवाद ${n}<span data-reaction-state>${r.actor||l.endMood?' ✓':''}</span></summary>
      <div class="row" style="flex-wrap:wrap;margin:8px 0">
      <label>बोलने वाले का अगला भाव <select data-response="endMood" aria-label="अगला भाव ${n}"><option value="">पहले जैसा</option>${moods(l.endMood)}</select></label>
      ${seconds('moodAt','भाव बदलें (सेकंड)',l.moodAt??dur*.6,0,dur)}
      <label>सुनने वाला <select data-response="actor" aria-label="सुनने वाला ${n}"><option value="">कोई नहीं</option>${actors.map(c=>`<option value="${esc(c.id)}" ${r.actor===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label>प्रतिक्रिया <select data-response="mood" aria-label="प्रतिक्रिया ${n}">${moods(r.mood||'thinking')}</select></label>
      ${seconds('at','शुरुआत (सेकंड)',r.at??dur*.47,0,Math.max(0,dur-.16))}
      ${seconds('duration','अवधि (सेकंड)',r.duration??Math.min(dur*.45,1.2),.16,Math.min(30,dur))}
      <label class="chk"><input data-response="cut" type="checkbox" ${r.cut!==false?'checked':''}> सुनने वाले का क्लोज़-अप</label>
      </div><p class="hint">समय संवाद की शुरुआत से गिना जाता है। क्लोज़-अप खत्म होते ही पुराने कैमरे पर लौटेंगे।</p>
      </details>`;
  }
  function linesHTML(sc) {
    sc.lines = sc.lines || [];
    const opts = id => `<option value="">🎙️ कथावाचक</option>` + doc.cast.map(c => `<option value="${c.id}" ${c.id === id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
    const nv = doc.narratorVoice || TT.NARRATOR, voiced = sc.lines.filter(l => l.audioId).length;
    return `<h4>🗣️ डायलॉग व आवाज़ — ${esc(sc.name)}</h4><p class="hint">हर लाइन किसने बोली → उसी कैरेक्टर का मुँह हिलेगा (लिप-सिंक), नीचे सबटाइटल आएगा। <b>🎙️ आवाज़ बनाएँ</b> दबाते ही हर लाइन उसी कैरेक्टर की हिंदी आवाज़ (${{ smart: '🟣 Smart Awaaz — smartawaaz.me, मुफ़्त, हर ब्राउज़र में', supertonic: '🟢 Smart Awaaz Supertonic — असीमित हिंदी आवाज़', edge: '🔷 Edge-TTS', upload: '📤 अपनी MP3 (इंजन ⚙️ सेटिंग में बदलें)' }[engine()]}) में यहीं फ़ोन में बनती है, और सीन की लंबाई आवाज़ के हिसाब से अपने-आप ठीक होती है।</p>
      <details class="box"><summary>📝 कहानी पेस्ट करें · बिना AI नए सीन बनाएँ</summary>
        <p class="hint">हर पंक्ति में नाम और डायलॉग लिखें। बिना नाम की पंक्ति कथावाचक बोलेगा। खाली लाइन से अगला सीन शुरू होगा। पुराने सीन बने रहेंगे।</p>
        <div>${Object.keys(COL?.examples||{}).map(k=>`<button data-example="${esc(k)}">${esc(k)}</button>`).join('')}</div>
        <label class="chk"><input type="checkbox" data-autoitems checked> कहानी के पशु-पक्षी और सामान अपने आप जोड़ें</label>
        <textarea data-story rows="6" style="width:100%" placeholder="माँ: आज जल्दी आना।&#10;बेटी: ठीक है माँ।&#10;&#10;शाम हो गई।"></textarea>
        <label>जगह <select data-place>${options(BGK.KINDS,'village')}</select></label>
        <button data-append>＋ अंत में सीन जोड़ें</button></details>
      ${sc.name==='खाली गमले का इनाम'&&sc.lines.length===10?'<button data-yard-sync>संवाद के साथ कैमरा फिर मिलाएँ</button>':''}
      ${voiced?`<div class="row"><button data-analyze-voice>आवाज़ फिर जाँचें</button><span role="status" data-analyze-result>तरंग तैयार · ${sc.lines.filter(l=>l.audioId&&l.lipDetail?.id===l.audioId).length}/${voiced}</span></div>`:''}
      <div class="row"><button class="primary" data-vscene>🎙️ इस सीन की आवाज़ें बनाएँ (${voiced}/${sc.lines.length})</button><button data-vall>🎙️ पूरे प्रोजेक्ट की आवाज़ें</button><button data-vclear>✖ आवाज़ें हटाएँ</button></div>
      <p class="hint">🙂 <b>भाव टैग:</b> लाइन की शुरुआत में <code>(हँसते हुए)</code>, <code>[गुस्से में]</code>, <code>(रोते हुए)</code>, <code>(सोचते हुए)</code>, <code>(शर्माते हुए)</code> या 😂😭🤔 लिखें — चेहरा उसी भाव में बदलेगा, ⭐ भावपूर्ण आवाज़ भी उसी अंदाज़ में बोलेगी; टैग बोला या सबटाइटल में नहीं दिखेगा।</p>
      <div class="hint" data-vprog></div>
      ${sc.lines.map((l, i) => `<div class="ln${l.audioId ? ' voiced' : ''}" data-l="${i}"><select data-ls>${opts(l.castId)}</select><textarea data-lt rows="2">${esc(l.text)}</textarea><select data-lx title="इस लाइन पर चेहरे का भाव"><option value="">🙂 भाव: अपने-आप</option>${Object.entries(PU.EXPR).map(([k, v]) => `<option value="${k}" ${l.expr === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <div class="row" style="flex-wrap:wrap">
          <label>इशारा <select data-line-gesture aria-label="इशारा ${i+1}">${Object.entries({auto:'पात्र की सेटिंग',left:'बायाँ हाथ',right:'दायाँ हाथ',both:'दोनों हाथ',nod:'सिर झुकाएँ',classic:'तय समय पर',manual:'अपने कीफ़्रेम'}).map(([v,title])=>`<option value="${v}" ${(l.gestureStyle||'auto')===v?'selected':''}>${title}</option>`).join('')}</select></label>
          <button data-act-preview aria-label="अभिनय देखें ${i+1}">▶ अभिनय देखें</button>
          <span class="hint">${R.speechBeats(l).length?R.speechBeats(l).length+' बार आवाज़ पर ज़ोर':''}</span>
        </div>
        ${reactionFields(sc,l,i)}
        <span class="hint">शुरू <input type="number" step="0.1" min="0" data-lst value="${l.start ?? 0}"> s · <input type="number" step="0.1" min="0.3" data-ld value="${l.dur ?? 2}"> s ${l.audioId ? (l.voiceSrc === 'upload' ? '· 📤 अपनी आवाज़' : '· 🎙️ आवाज़ ✓') : '· 🔇 आवाज़ नहीं'}</span>
        <button data-dub>🎤 डबिंग / कट</button><button data-lvoice title="इस लाइन की आवाज़ बनाएँ">🎙️</button>${l.audioId ? `<button data-lhear title="बनी आवाज़ सुनें">▶️</button><label>वॉल्यूम % <input type="number" min="0" max="200" data-volume value="${Math.round((l.vol ?? 1)*100)}"></label>` : ''}<label class="up" title="इस लाइन की अपनी MP3 (smartawaaz.me)">📤<input type="file" accept="audio/*" data-lup2 hidden></label>
        <button data-lplay title="फ़ोन की आवाज़ में जल्दी सुनें">🔈</button><button data-lsa title="टेक्स्ट कॉपी करके smartawaaz.me खोलें">🌐</button><button data-lup>⬆️</button><button data-ldel>🗑️</button></div>`).join('') || '<p class="hint">कोई लाइन नहीं</p>'}
      <button data-ladd>➕ लाइन</button> <button data-ltime>⏱️ समय अपने-आप</button> <label class="chk"><input type="checkbox" data-lsub ${doc.subtitles !== false ? 'checked' : ''}> सबटाइटल दिखाएँ</label>
      <label class="chk"><input type="checkbox" data-lfit ${doc.autoFit !== false ? 'checked' : ''}> ⏱️ सीन की लंबाई = आवाज़ की लंबाई (अपने-आप)</label>
      <p class="hint">🎙️ = असली हिंदी आवाज़ (वीडियो में जाती है) · 📤 = smartawaaz.me या कहीं की अपनी MP3 इस लाइन पर · 🌐 = लाइन कॉपी करके <a href="https://smartawaaz.me/" target="_blank" rel="noopener">smartawaaz.me ↗</a> खोलें · 🔈 = फ़ोन की आवाज़ (सिर्फ़ जाँच)।</p>
      <div class="row"><button data-p2="audio">🎵 पूरे सीन की MP3 / म्यूज़िक</button><button data-p2="fx">👻 इफ़ेक्ट</button></div>
      <div class="box"><b>🔊 आवाज़ें (हर कैरेक्टर की अपनी)</b>
        <div class="vrow">🎙️ कथावाचक <span class="hint">${esc(TT.voiceLabel(nv))}</span> <select data-nvp><option value="">बदलें…</option>${Object.entries(TT.PRESETS).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('')}<optgroup label="⭐ भावपूर्ण कथावाचक">${TT.GEMINI.filter(g => ['Charon', 'Rasalgethi', 'Sulafat', 'Aoede', 'Schedar', 'Gacrux'].includes(g[0])).map(g => `<option value="g:${g[0]}">⭐ ${g[1]} (${g[3]})</option>`).join('')}</optgroup></select></div>
        ${doc.cast.map(c => `<div class="vrow">${esc(c.name)} <span class="hint">${esc(TT.voiceLabel(c.voice))}</span> <button data-vb="${c.id}">🎨 बदलें</button></div>`).join('') || '<p class="hint">कोई कैरेक्टर नहीं</p>'}
        <p class="hint">आवाज़ बदलने के बाद "🎙️ आवाज़ें बनाएँ" फिर दबाएँ।</p></div>`;
  }

  // ---------- 🎙️ voice in the browser (Edge-TTS) ----------
  const engine = () => AI.get().ttsEngine || 'smart';
  const ttsOpt = () => ({ engine: engine(), workerUrl: (AI.get().ttsUrl || '').trim() });
  let saList = null; // Smart Awaaz voice list (Hindi + multilingual), loaded once
  function loadSaVoices() { if (saList) return; saList = []; TT.saVoices().then(l => { saList = l; if (curPanel === 'builder') panel('builder', true); }).catch(() => { saList = null; }); }
  function voiceOptions(v) {
    v = v || {}; const g = TT.isGemini(v), seen = new Set();
    const o = (id, l) => { if (seen.has(id)) return ''; seen.add(id); return `<option value="${id}" ${!g && v.name === id ? 'selected' : ''}>${esc(l)}</option>`; };
    return `<optgroup label="🟣 Smart Awaaz / Edge (हिंदी)">${VOICES.map(([k, l]) => o(k, l)).join('')}${(saList || []).map(x => o(x.id, x.label)).join('')}</optgroup>
      <optgroup label="⭐ भावपूर्ण (Smart Awaaz, रोज़ की मुफ़्त सीमा)">${TT.GEMINI.map(([id, nm, gd, mood]) => `<option value="${id}" ${g && v.name === id ? 'selected' : ''}>⭐ ${nm} (${gd === 'F' ? 'महिला' : 'पुरुष'}, ${mood})</option>`).join('')}</optgroup>`;
  }
  function lineVoice(l) { const c = l.castId && doc.cast.find(x => x.id === l.castId); return (c && (c.voice || c.rig?.voice)) || doc.narratorVoice || TT.NARRATOR; }
  const lineKey = l => JSON.stringify([TT.clean(l.text), TT.normVoice(lineVoice(l)), l.expr||'', engine() === 'edge' ? 'e' : '']);
  // Export a single dialogue take as mono PCM so playback and lip analysis use the same samples.
  function takeWav(buf, from, to, normalize) {
    const rate = buf.sampleRate, start = Math.max(0,Math.round(from*rate));
    const n = Math.min(buf.length,Math.round(to*rate))-start;
    if (!Number.isFinite(n) || n < rate*.05) throw Error('कम से कम 0.05 सेकंड चुनें');
    const pcm = LS.mono(buf).subarray(start,start+n);
    let peak=0;
    for (const v of pcm) peak=Math.max(peak,Math.abs(v));
    const gain=normalize && peak ? Math.min(6,.94/peak) : 1;
    const data=new DataView(new ArrayBuffer(44+2*n));
    const tag=(i,s)=>[...s].forEach((ch,j)=>data.setUint8(i+j,ch.charCodeAt(0)));
    const word=(i,v)=>data.setUint16(i,v,true), size=(i,v)=>data.setUint32(i,v,true);
    tag(0,'RIFF'); size(4,36+2*n); tag(8,'WAVEfmt '); size(16,16); word(20,1); word(22,1);
    size(24,rate); size(28,rate*2); word(32,2); word(34,16); tag(36,'data'); size(40,2*n);
    for (let i=0;i<n;i++) {
      const fade=Math.min(1,i/(rate*.005),(n-1-i)/(rate*.005));
      data.setInt16(44+i*2,Math.round(R.clamp(pcm[i]*gain,-1,1)*fade*32767),true);
    }
    return new Blob([data.buffer],{type:'audio/wav'});
  }
  async function dubLine(sc,line) {
    stop();
    const modal=document.createElement('dialog');
    modal.style.cssText='background:#211d2c;color:white;width:min(92vw,480px);border:1px solid #736780;border-radius:18px;padding:18px;max-height:90vh;overflow:auto';
    modal.innerHTML=`<h3>🎙 अपनी डबिंग · ${esc(line.speaker || 'कथावाचक')}</h3>
      <p style="overflow-wrap:anywhere">${esc(line.text)}</p>
      <button data-rec>● रिकॉर्ड करें</button> <button data-exit>बंद करें</button>
      <p role="status">रिकॉर्डिंग इसी ब्राउज़र में रहेगी।</p>
      <section hidden><canvas width="800" height="140" style="width:100%;background:#12101f" aria-label="आवाज़ की तरंग"></canvas>
      <div style="display:flex;gap:12px"><label>शुरू (सेकंड)<input data-in type="number" step="any" min="0" required></label>
      <label>अंत (सेकंड)<input data-out type="number" step="any" min="0" required></label></div>
      <label><input data-level type="checkbox"> आवाज़ का स्तर बराबर करें</label>
      <p><button data-listen>▶ चयन सुनें</button> <button data-save class="primary">डायलॉग में लगाएँ</button></p>
      <small>चुना हुआ हिस्सा मौजूदा आवाज़ की जगह लगेगा। पुरानी आवाज़ वापस पाने के लिए अनडू करें।</small></section>`;
    document.body.append(modal);
    const get=s=>modal.querySelector(s), rec=get('[data-rec]'), status=get('[role=status]');
    const a=get('[data-in]'), b=get('[data-out]'), section=get('section'), save=get('[data-save]');
    const canvas=get('canvas'), pen=canvas.getContext('2d');
    let stream, recorder, timer, audio, preview, saving=false, take=0;
    function silence() { if (preview) { preview.stop(); preview=null; } }
    function release() {
      clearInterval(timer);
      if (recorder?.state==='recording') recorder.stop();
      stream?.getTracks().forEach(track=>track.stop());
      stream=null;
    }
    const quit=()=>{ if(!saving) modal.close(); };
    modal.oncancel=e=>{ e.preventDefault(); quit(); };
    modal.onclose=()=>{
      take++; release(); silence(); modal.remove();
      window.removeEventListener('pagehide',quit);
      window.removeEventListener('hashchange',quit);
    };
    window.addEventListener('pagehide',quit);
    window.addEventListener('hashchange',quit);
    get('[data-exit]').onclick=quit;
    modal.showModal();
    function paint() {
      if (!audio) return;
      const samples=LS.mono(audio), stride=samples.length/canvas.width;
      pen.clearRect(0,0,canvas.width,canvas.height);
      for(let i=0;i<canvas.width;i++) {
        let peak=0;
        for(let j=Math.floor(i*stride);j<Math.floor((i+1)*stride);j++) peak=Math.max(peak,Math.abs(samples[j]));
        const time=i*audio.duration/canvas.width;
        pen.fillStyle=time>=+a.value && time<+b.value?'#55e5c0':'#80798e';
        pen.fillRect(i,70-peak*68,1,Math.max(1,136*peak));
      }
    }
    a.oninput=b.oninput=paint;
    function show(buf) {
      audio=buf; a.value=0; b.value=buf.duration.toFixed(3);
      a.max=b.max=b.value; section.hidden=false;
      status.textContent='अवधि '+b.value+' सेकंड · शुरुआत और अंत चुनें'; paint();
    }
    function error(e) { status.textContent=e.name==='NotAllowedError'?'माइक्रोफ़ोन की अनुमति नहीं मिली।':String(e.message || e); }
    rec.onclick=async()=>{
      if (recorder?.state==='recording') { rec.disabled=true; release(); return; }
      const current=++take;
      silence(); rec.disabled=true; section.hidden=true;
      try {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Error('इस ब्राउज़र में माइक उपलब्ध नहीं है। अपनी ऑडियो फ़ाइल डालें।');
        ac();
        status.textContent='माइक की अनुमति दें…';
        stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
        if (!modal.open) return release();
        const chunks=[];
        recorder=new MediaRecorder(stream);
        recorder.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
        recorder.onerror=()=>{release(); status.textContent='रिकॉर्डिंग रुक गई।'};
        recorder.onstop=async()=>{
          release();
          if (!modal.open || current!==take) return;
          rec.disabled=true; rec.textContent='● फिर रिकॉर्ड करें';
          try {
            const blob=new Blob(chunks,{type:recorder.mimeType});
            const buf=await ac().decodeAudioData(await blob.arrayBuffer());
            if (modal.open) show(buf);
          } catch(e) { error(e); section.hidden=!audio; }
          finally { rec.disabled=false; }
        };
        recorder.start(); rec.textContent='■ रोकें'; rec.disabled=false;
        const start=Date.now();
        status.textContent='🔴 रिकॉर्डिंग चालू';
        timer=setInterval(()=>{status.textContent='🔴 '+Math.floor((Date.now()-start)/1000)+' सेकंड';},500);
      } catch(e) { release(); rec.disabled=false; section.hidden=!audio; error(e); }
    };
    function selected() {
      if (!a.checkValidity() || !b.checkValidity()) throw Error('सही समय डालें');
      return takeWav(audio,+a.value,+b.value,get('[data-level]').checked);
    }
    get('[data-listen]').onclick=async()=>{
      try {
        silence(); const stamp=take, ctx=ac();
        const buf=await ctx.decodeAudioData(await selected().arrayBuffer());
        if (!modal.open || stamp!==take || saving) return;
        silence(); preview=ctx.createBufferSource(); preview.buffer=buf; preview.connect(ctx.destination); preview.start();
      } catch(e) {error(e);}
    };
    save.onclick=async()=>{
      try {
        const blob=selected(); saving=true; silence(); save.disabled=rec.disabled=true;
        const updated={...line};
        await attachLineAudio(updated,blob,'upload');
        if (scene()!==sc || !sc.lines.includes(line)) throw Error('सीन बदल गया है। डायलॉग फिर खोलें।');
        before(); Object.assign(line,updated); retime(sc); changed(); panel('lines',true); modal.close();
      } catch(e) {error(e);}
      finally { saving=false; save.disabled=rec.disabled=false; }
    };
    if (line.audioId) {
      try { const buf=await S.audio(line.audioId,ac()); if (!take && modal.open && buf) show(buf); }
      catch(e) { if (!take) error(e); }
    }
  }
  async function attachLineAudio(l, blob, src, words) {
    const id = await S.addAsset(blob, { name: (l.speaker || 'आवाज़') + ': ' + (l.text || '').slice(0, 24), kind: 'audio' });
    const buf = await S.audio(id, ac());
    delete l.wordSync;delete l.wordBackup;
    l.audioId = id; l.audioDur = +buf.duration.toFixed(3); l.words = words || []; l.voiceSrc = src; l.voiceKey = src === 'tts' ? lineKey(l) : null;
    try { l.lip = LS.fromAudioBuffer(buf); l.lipDetail=LS.detail(buf,id); } catch (e) { l.lip = null; delete l.lipDetail; }
  }
  async function voiceLine(sc, l) {
    if (!TT.clean(l.text)) return false;
    const r = await TT.synth(l.text, lineVoice(l), Object.assign(ttsOpt(), { expr: l.expr }));
    await attachLineAudio(l, r.blob, 'tts', r.words); return true;
  }
  function retime(sc) { TT.applyLineTiming(sc, { fit: doc.autoFit !== false, LS }); }
  function voiceErr(e) {
    const m = '❌ ' + esc(e.message || e);
    if (engine() === 'upload') return m + ' — हर लाइन पर 📤 से MP3 डालें, या <a href="#settings">⚙️ सेटिंग</a> → आवाज़ इंजन → 🟣 Smart Awaaz चुनें।';
    if (engine() === 'smart') return m + ' — Smart Awaaz से आवाज़ नहीं बनी। उपाय: (1) इंटरनेट जाँचकर फिर दबाएँ (2) ⭐ भावपूर्ण आवाज़ की रोज़ की सीमा पूरी हो तो सामान्य आवाज़ चुनें (3) <a href="#settings">⚙️ सेटिंग</a> में अपना Worker URL डालें (4) 📤 से <a href="https://smartawaaz.me/" target="_blank" rel="noopener">smartawaaz.me</a> की MP3 डालें।';
    return m + ` — ब्राउज़र सीधे Edge आवाज़ सर्वर से नहीं जुड़ पाया। उपाय: (1) <a href="#settings">⚙️ सेटिंग</a> में आवाज़ इंजन 🟣 Smart Awaaz चुनें (हर ब्राउज़र में चलता है) (2) अपना मुफ़्त Cloudflare Worker URL डालें (3) Microsoft Edge ब्राउज़र (4) 📤 MP3।`;
  }

  async function voiceScenes(list, prog, force) {
    let n = 0, total = list.reduce((a, s2) => a + (s2.lines || []).length, 0);
    for (const s2 of list) {
      for (const l of s2.lines || []) {
        n++; if (!force && l.audioId && (l.voiceSrc === 'upload' || l.voiceKey === lineKey(l))) continue;
        if (prog) prog.textContent = `🎙️ आवाज़ बन रही है ${n}/${total} — ${s2.name}`;
        await voiceLine(s2, l);
      }
      retime(s2); scheduleSave();
    }
  }
  // ---------- server render job (MP4 1080p/4K on GitHub Actions) ----------
  const b64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
  function exportRange(el) {
    const mode=el.querySelector('[data-range]').value;
    const first=mode==='range'?el.querySelector('[data-range-first]').value:mode==='one'?si+1:1;
    const last=mode==='range'?el.querySelector('[data-range-last]').value:mode==='one'?si+1:doc.scenes.length;
    return R.sliceProject(doc,first,last);
  }
  const chapterSuffix=range=>range.first===1&&range.last===doc.scenes.length?'':`-s${range.first}-${range.last}`;
  async function buildJob(set,range) {
    const owner=doc,id=pid;
    range.doc.cast.forEach(c=>{if(!c.useImage)getSpec({castId:c.id});});
    const snapshot=JSON.parse(JSON.stringify(range.doc)),assets={};let bytes=0;
    for(const asset of range.assetIds){
      if(doc!==owner||pid!==id)throw Error('प्रोजेक्ट बदल गया।');
      const a=await S.getAsset(asset);if(!a)throw Error('एक संदर्भित मीडिया फ़ाइल नहीं मिली: '+asset);
      bytes+=a.blob.size;if(bytes>128*1048576)throw Error('इस अध्याय की मीडिया 128 MB से अधिक है। छोटा सीन-अध्याय चुनें।');assets[asset]={type:a.blob.type||a.type,name:a.name,data:await b64(a.blob)};
    }
    return {job:{svsJob:1,title:(getP(id)?.title||'video')+chapterSuffix(range),created:new Date().toISOString(),settings:{ratio:snapshot.ratio,subtitles:snapshot.subtitles!==false,...set},doc:snapshot,assets},bytes};
  }

  function bindPanel(name, el, sc) {
    const on = (sel, ev, f) => el.querySelectorAll(sel).forEach(n => n[ev] = e => f(n, e));
    on('[data-shot]','onclick',n=>snapshot4k(n,n.dataset.shot==='single'));
    on('[data-import3d]','onchange',async n=>{
      const f=n.files?.[0];n.value='';if(!f)return;
      const owner=doc,target=scene();
      try{
        if(f.size>1024*1024)throw Error('3D लेयर JSON बहुत बड़ी है।');
        const K=globalThis.SVS3DExport;if(!K?.parseImport)throw Error('3D आयातक नहीं मिला। पेज फिर खोलें।');
        const parsed=K.parseImport(await f.text(),{PUP:PU,Motion});
        if(owner!==doc||target!==scene())throw Error('सीन बदल गया।');
        const start=Math.min(t,Math.max(0,target.dur-.2)),end=+(start+parsed.duration).toFixed(3);
        if(end>600||R.projectLength(doc)-target.dur+Math.max(target.dur,end)>R.MAX_PROJECT_SECONDS)throw Error('इस हरकत के लिए दूसरी/छोटी सीन अवधि चुनें।');
        stop();before();const old=target.dur;target.dur=Math.max(old,end);
        for(const L of target.layers)if(L.start+L.dur>=old-.05)L.dur=target.dur-L.start;
        let name=parsed.name,i=2;while(doc.cast.some(c=>c.name===name))name=parsed.name+' '+i++;
        const cast={id:S.uid(),name,look:'3D स्टूडियो से',assetId:null,rig:parsed.rig,voice:parsed.rig.voice,useImage:false};doc.cast.push(cast);
        const L=charLayer(cast.id,name,.5);L.keys[0].s*=parsed.height;
        Object.assign(L,{start,dur:parsed.duration,useRig:true,action:parsed.action,expr:parsed.expr,yaw:parsed.yaw,pitch:parsed.pitch,joints:parsed.joints,grips:parsed.grips,angles:parsed.angles});
        target.layers.push(L);sel=L.id;fitLayers(target);changed();panel('motion',true);
      }catch(e){alert(e.message);}
    });
    on('[data-example]','onclick',n=>{
      const box=el.querySelector('[data-story]');
      if(box.value.trim() && !confirm('लिखे हुए ड्राफ़्ट की जगह नमूना भरें?'))return;
      const [place,text]=COL.examples[n.dataset.example];
      box.value=text; el.querySelector('[data-place]').value=place;
    });
    on('[data-append]', 'onclick', async btn => {
      const result = storyScenes(el.querySelector('[data-story]').value, el.querySelector('[data-place]').value,el.querySelector('[data-autoitems]').checked);
      if (!result.scenes.length) return alert('पहले कहानी लिखें');
      stop();const active=doc;
      btn.disabled=true;
      if(doc.charStyle==='volume')await dressCast(result.cast.slice(doc.cast.length),result.scenes);
      btn.disabled=false;
      if(active!==doc||!btn.isConnected)return;
      before();
      const first = doc.scenes.length;
      doc.cast = result.cast;
      doc.scenes = doc.scenes.concat(result.scenes);
      goScene(first); changed();
    });
    on('[data-p2]', 'onclick', n => panel(n.dataset.p2, true));
    on('[data-vb]', 'onclick', n => { builderId = n.dataset.vb; panel('builder', true); });
    const addMedia = async (file) => { const kind = file.type.startsWith('audio') ? 'audio' : 'image'; const id = await S.addAsset(file, { name: file.name, kind }); doc.media.push({ id: S.uid(), assetId: id, kind, name: file.name }); return id; };
    const addImgLayer = (assetId, name) => { before(); const L = charLayer(null, name || 'इमेज', 0.5); L.kind = 'img'; L.castId = null; L.assetId = assetId; L.action = 'none'; L.start = +t.toFixed(2); L.dur = sc.dur - L.start; sc.layers.push(L); sel = L.id; changed(); };
    // cast
    on('[data-look]', 'onchange', (n) => { before(); doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c).look = n.value; scheduleSave(); });
    on('[data-gen]', 'onclick', (n) => { genChar(n.closest('[data-c]').dataset.c); n.textContent = '⏳ कतार में…'; });
    on('[data-upc]', 'onchange', async (n) => { const f = n.files[0]; if (!f) return; const rawId = await S.addAsset(f, { name: f.name }); const png = await cutout(f); const id = await S.addAsset(png, { name: f.name }); before(); const c = doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c); c.assetId = id; c.rawId = rawId; c.useImage = true; c.versions = [...(c.versions || []), id]; changed(); panel('cast', true); });
    on('[data-add]', 'onclick', (n) => { const c = doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c); if (c.photo) return addPhotoChar(c.assetId, c.name, c); before(); const L = charLayer(c.id, c.name, 0.5); if(c.rig?.atlas){L.useRig=true;L.yaw=0} L.start = +t.toFixed(2); L.dur = sc.dur - L.start; sc.layers.push(L); sel = L.id; changed(); });
    on('[data-recut]', 'onclick', async (n) => { const box = n.closest('[data-c]'), c = doc.cast.find(c => c.id === box.dataset.c), thr = +box.querySelector('[data-thr]').value;
      const a = await S.getAsset(c.rawId); if (!a) return; const png = await cutout(a.blob, thr), id = await S.addAsset(png, { name: c.name });
      before(); c.thr = thr; c.assetId = id; c.versions = [...(c.versions || []), id].slice(-6); changed(); panel('cast', true); });
    on('[data-ver]', 'onclick', (n) => { before(); doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c).assetId = n.dataset.ver; changed(); panel('cast', true); });
    on('[data-newc]', 'onclick', () => { const nm = prompt('कैरेक्टर का नाम'); if (!nm) return; before(); const c = newCast(nm, ''); doc.cast.push(c); builderId = c.id; changed(); panel('builder', true); });
    on('[data-build]', 'onclick', n => { builderId = n.closest('[data-c]').dataset.c; panel('builder', true); });
    on('[data-mode]', 'onclick', n => { before(); const c = doc.cast.find(c => c.id === n.closest('[data-c]').dataset.c); c.useImage = !c.useImage; if (!c.rig) c.rig = PU.autoSpec(c.name, c.look); changed(); panel('cast', true); });
    on('[data-photoc]', 'onchange', async n => { const f = n.files[0]; if (!f) return; const id = await addMedia(f); addPhotoChar(id, (f.name || 'फ़ोटो').replace(/\.[^.]+$/, '').slice(0, 20)); });
    on('[data-img4k]', 'onclick', () => { sessionStorage.setItem('svs_img4k_prefill', JSON.stringify({ pid, ratio: doc.ratio === '9:16' ? '9:16' : '16:9' })); location.hash = '#tool/img4k'; });
    on('[data-pface]', 'onclick', n => { const c = doc.cast.find(x => x.id === n.closest('[data-c]').dataset.c); const L = doc.scenes.flatMap(s2 => s2.layers).find(l => l.kind === 'photo' && l.castId === c.id); if (!L) return addPhotoChar(c.assetId, c.name, c); faceId = L.id; panel('photoface', true); });
    on('[data-pvoice]', 'onchange', n => { before(); const c = doc.cast.find(x => x.id === n.closest('[data-c]').dataset.c); c.voice = TT.isGemini({ name: n.value }) ? { name: n.value, engine: 'gemini', style: '' } : { name: n.value }; scheduleSave(); });
    on('[data-autoc]', 'onclick', () => { if (!confirm('सभी कैरेक्टर नाम/रूप के हिसाब से नए वेक्टर डिज़ाइन से बनें? (आपके बदलाव हटेंगे)')) return; before(); doc.cast.forEach(c => { if (c.photo) return; c.rig = PU.autoSpec(c.name, c.look); c.voice = c.rig.voice; c.useImage = false; }); changed(); panel('cast', true); });
    if (name === 'cast') drawThumbs(el);
    on('[data-animal]', 'onclick', n => { const k = n.dataset.animal, nm0 = (globalThis.SVSAuto ? SVSAuto.label(k) : k); let nm = nm0, i = 2; while (doc.cast.some(c => c.name === nm)) nm = nm0 + ' ' + i++;
      before(); const rig = PU.fromPreset(k); rig.voice = PU.defaultVoice(rig); const c = { id: S.uid(), name: nm, look: '', assetId: null, rig, voice: rig.voice }; doc.cast.push(c);
      const L = charLayer(c.id, nm, 0.5); L.start = +t.toFixed(2); L.dur = sc.dur - L.start; sc.layers.push(L); sel = L.id; changed(); panel('cast', true); });
    // 🧺 props
    if (name === 'props' && PR) {
      el.querySelectorAll('[data-pk] canvas').forEach(cv2 => { const k = cv2.parentNode.dataset.pk, x = cv2.getContext('2d'), b = PR.box(k), h = Math.min(66, 86 / Math.max(b.w, 0.01)) / Math.max(1, b.h); x.clearRect(0, 0, cv2.width, cv2.height); PR.draw(x, k, cv2.width / 2, cv2.height - 6, h, { t: 1, H: 150, shadow: false }); });
      on('[data-pcat]', 'onclick', n => { propCat = n.dataset.pcat; panel('props', true); });
      on('[data-pq]', 'oninput', n => { propQ = n.value; clearTimeout(n._t); n._t = setTimeout(() => { panel('props', true); const i2 = q('.ed-panel [data-pq]'); if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); } }, 250); });
      on('[data-pk]', 'onclick', n => { const k = n.dataset.pk; before(); const old = propSwap && layer(propSwap);
        if (old && old.kind === 'prop') { old.prop = k; old.name = (PR.LIB[k].e ? PR.LIB[k].e + ' ' : '') + PR.LIB[k].hi; sel = old.id; propSwap = null; changed(); el.hidden = true; curPanel = null; return; }
        // Drop new items in the visible frame even during a close-up.
        const cam=R.camAt(sc,t,cv.width,cv.height);
        const x=cam?(.5*cv.width-cam.tx)/(cv.width*cam.z):.5;
        const y=cam?(.84*cv.height-cam.ty)/(cv.height*cam.z):.95;
        const L = PR.layer(k, { id: S.uid(), ratio: doc.ratio, start: +t.toFixed(2), dur: +(sc.dur - t).toFixed(2), x, y }); sc.layers.push(L); sel = L.id; changed(); });
    }
    // 🏞️ background picker
    if (name === 'bgpick') {
      const cards = [...el.querySelectorAll('[data-bk]')]; let ci = 0; const paint = () => { const end = Math.min(cards.length, ci + 4); for (; ci < end; ci++) { const cv2 = cards[ci].querySelector('canvas'); SVSBg.draw(cv2.getContext('2d'), cards[ci].dataset.bk, cv2.width, cv2.height, 2, {}); } if (ci < cards.length && curPanel === 'bgpick') requestAnimationFrame(paint); }; requestAnimationFrame(paint);
      const bgOf = s2 => { let b = s2.layers.find(l => l.kind === 'bg'); if (!b) { b = bgLayer('village', s2.dur); s2.layers.unshift(b); } return b; };
      on('[data-bcat]', 'onclick', n => { bgCat = n.dataset.bcat; panel('bgpick', true); });
      on('[data-bq]', 'oninput', n => { bgQ = n.value; clearTimeout(n._t); n._t = setTimeout(() => { panel('bgpick', true); const i2 = q('.ed-panel [data-bq]'); if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); } }, 250); });
      on('[data-bk]', 'onclick', n => { before(); const b = bgOf(sc); b.proc = n.dataset.bk; b.assetId = null; b.illus = false; changed(); el.querySelectorAll('[data-bk]').forEach(x2 => x2.classList.toggle('on', x2 === n)); });
      on('[data-btod]', 'onchange', n => { before(); bgOf(sc).tod = n.value; changed(); });
      on('[data-bgall]', 'onclick', () => { const b = bgOf(sc); before(); doc.scenes.forEach(s2 => { const b2 = bgOf(s2); b2.proc = b.proc; b2.assetId = b.assetId; b2.tod = b.tod; }); changed(); alert('✓ सभी सीन में यही बैकग्राउंड'); });
      on('[data-bgup]', 'onchange', async n => { const f = n.files[0]; if (!f) return; const id = await S.addAsset(f, { name: f.name, kind: 'image' }); doc.media.push({ id: S.uid(), assetId: id, kind: 'image', name: f.name }); before(); bgOf(sc).assetId = id; changed(); panel('bgpick', true); });
    }
    // builder
    if (name === 'photoface' && globalThis.SVSPhoto) { // 🙂 tap face / eyes / mouth on the photo
      const PH = SVSPhoto, L = layer(faceId) || doc.scenes.flatMap(s2 => s2.layers).find(l => l.id === faceId);
      if (L) {
        PH.normalize(L); let fm = 'face'; const fc = el.querySelector('[data-fc]'), fx = fc.getContext('2d'), dims = () => { const im = S.img(L.assetId); return im ? [im.width, im.height] : [16, 9]; };
        const paint = () => { const im = S.img(L.assetId); if (!im) { if (curPanel === 'photoface') setTimeout(paint, 250); return; }
          fc.height = Math.round(fc.width * im.height / im.width); const W = fc.width, H = fc.height, f = L.face; fx.drawImage(im, 0, 0, W, H);
          fx.lineWidth = 2; fx.strokeStyle = '#4caf50'; fx.strokeRect(f.x * W, f.y * H, f.w * W, f.h * H);
          fx.strokeStyle = '#42a5f5'; L.eyes.forEach(e => { fx.beginPath(); fx.arc(e.x * W, e.y * H, Math.max(3, e.r * W * 1.4), 0, 7); fx.stroke(); });
          fx.strokeStyle = '#ef5350'; fx.lineWidth = 3; fx.beginPath(); fx.moveTo((L.mouth.x - L.mouth.w / 2) * W, L.mouth.y * H); fx.lineTo((L.mouth.x + L.mouth.w / 2) * W, L.mouth.y * H); fx.stroke(); };
        const commit = () => { const c = doc.cast.find(x => x.id === L.castId); if (c) { c.face = { ...L.face }; c.eyes = L.eyes.map(e => ({ ...e })); c.mouth = { ...L.mouth }; } paint(); changed(); };
        const setFace = (cx, cy, w) => { const [iw, ih] = dims(), h = w * iw / (0.76 * ih); L.face = { x: +(cx - w / 2).toFixed(4), y: +(cy - h / 2).toFixed(4), w: +w.toFixed(4), h: +h.toFixed(4) }; const mw = L.mouth.w; Object.assign(L, PH.featuresFromFace(L.face)); if (fm !== 'face') L.mouth.w = mw; };
        const mode = m => { fm = m; el.querySelectorAll('[data-fm]').forEach(b => b.classList.toggle('on', b.dataset.fm === m)); };
        on('[data-fm]', 'onclick', n => mode(n.dataset.fm));
        fc.onpointerdown = e => { const r = fc.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height; before();
          if (fm === 'face') { setFace(nx, ny, L.face.w); mode('face'); }
          else if (fm === 'eye0' || fm === 'eye1') { const i = +fm.slice(3); L.eyes[i] = { ...L.eyes[i], x: +nx.toFixed(4), y: +ny.toFixed(4) }; mode(i ? 'mouth' : 'eye1'); }
          else { L.mouth = { ...L.mouth, x: +nx.toFixed(4), y: +ny.toFixed(4) }; }
          commit(); };
        on('[data-fsz]', 'oninput', n => { const cx = L.face.x + L.face.w / 2, cy = L.face.y + L.face.h / 2; setFace(cx, cy, +n.value); commit(); });
        on('[data-fmw]', 'oninput', n => { L.mouth = { ...L.mouth, w: +n.value }; commit(); });
        on('[data-freset]', 'onclick', () => { before(); const [iw, ih] = dims(); Object.assign(L, PH.defaults(iw, ih)); commit(); panel('photoface', true); });
        on('[data-fauto]', 'onclick', async n => { const im = S.img(L.assetId); if (!im) return; n.disabled = true; try { const det = (await new FaceDetector({ maxDetectedFaces: 1 }).detect(im))[0], f = PH.fromDetection(det, im.width, im.height); if (f) { before(); Object.assign(L, f); commit(); panel('photoface', true); } else alert('चेहरा नहीं मिला — हाथ से टैप करें'); } catch (e) { alert('इस ब्राउज़र में अपने-आप खोज नहीं चली — हाथ से टैप करें'); } n.disabled = false; });
        on('[data-ftalk]', 'onclick', () => { const sc2 = doc.scenes.find(s2 => s2.layers.includes(L)) || sc, c = doc.cast.find(x => x.id === L.castId);
          if (c && !(sc2.lines || []).some(l => l.castId === c.id)) { before(); sc2.lines = sc2.lines || []; const last = sc2.lines.reduce((m, l) => Math.max(m, (+l.start || 0) + (+l.dur || 0)), 0), txt = 'नमस्ते! मैं आपका फ़ोटो किरदार हूँ।'; sc2.lines.push({ id: S.uid(), castId: c.id, speaker: c.name, text: txt, start: +(last + 0.3).toFixed(2), dur: +R.clamp(txt.length / 13 + 0.4, 1.2, 15).toFixed(2) }); const need = last + 0.3 + txt.length / 13 + 0.8; if (need > sc2.dur) { const od = sc2.dur; sc2.dur = +need.toFixed(1); sc2.layers.forEach(l2 => { if (l2.start + l2.dur >= od - 0.06) l2.dur = +(sc2.dur - l2.start).toFixed(2); }); } changed(); }
          el.hidden = true; curPanel = null; seek(0); play('scene'); });
        on('[data-fdone]', 'onclick', () => { el.hidden = true; curPanel = null; });
        paint();
      }
    }
    if (name === 'builder') {
      const c = doc.cast.find(x => x.id === builderId); startPreview(el);
      el.querySelectorAll('details[data-dk]').forEach(d => { if (openDet.has(d.dataset.dk)) d.open = true; d.ontoggle = () => { if (d.open) openDet.add(d.dataset.dk); else openDet.delete(d.dataset.dk); }; });
      const host = el.querySelector('.act-host');
      if (host && ACT && c) ACT.mount(host, { cast: c, style: () => c.rig.style || doc.charStyle || '', before,
        changed: () => { c.voice = c.voice || PU.defaultVoice(PU.normalize(c.rig)); scheduleSave(); draw(); },
        rename: nm => { before(); c.name = nm; changed(); },
        stage: state=>{
          before();c.useImage=false;
          let l=scene().layers.find(v=>v.castId===c.id&&v.kind==='char'&&!v.locked);
          if(!l){l=charLayer(c.id,c.name,.5);l.dur=scene().dur;scene().layers.push(l)}
          Object.assign(l,state);l.hidden=false;sel=l.id;changed();
          if(mode==='editor'){panel('builder');draw()}else go('p/'+pid+'/editor');
        },
        back: () => panel('cast', true),
        save: () => { before(); c.useImage = false; changed(); panel('cast', true); } });
      const upd = (f, keep) => { before(); f(c.rig); c.rig.preset = keep ? c.rig.preset : ''; scheduleSave(); draw(); };
      on('[data-bc]', 'onchange', n => { builderId = n.value; panel('builder', true); });
      on('[data-backcast]', 'onclick', () => panel('cast', true));
      const CA = SVSCharAI, aist = t2 => { const e = el.querySelector('[data-aist]'); if (e) e.innerHTML = t2; };
      const aiErr = e => aist('❌ ' + esc(e.message || e) + (/सेटिंग/.test(e.message || '') ? ' <a href="#settings">⚙️ सेटिंग खोलें</a>' : ''));
      const aiBusy = (n, on2) => { el.querySelectorAll('[data-aimake],[data-aisend],[data-aicast]').forEach(b => b.disabled = on2); if (on2) aist('⏳ AI सोच रहा है…'); };
      const onWait = (sec, e) => aist(`⏳ AI सीमा/त्रुटि (${esc(e?.message || '')}) — ${sec} सेकंड बाद फिर कोशिश…`);
      on('[data-aimake]', 'onclick', async n => { const d = el.querySelector('[data-aidesc]').value.trim(); if (!d) return aist('पहले विवरण लिखें');
        aiBusy(n, true); try { const j = await AI.json(CA.describePrompt(d), onWait); before(); c.aiDesc = d; c.look = c.look || d; c.rig = CA.applyAI(c.rig, j); c.voice = c.rig.voice;
          if (j.name && /^(नया|new|कैरेक्टर)/i.test(c.name)) c.name = String(j.name).slice(0, 40); (c.aiChat = c.aiChat || []).push({ u: d, a: 'नया कैरेक्टर बना दिया ✓' }); scheduleSave(); draw(); panel('builder', true); }
        catch (e) { aiErr(e); aiBusy(n, false); } });
      const send = async () => { const m = el.querySelector('[data-aimsg]').value.trim(); if (!m) return; aiBusy(null, true);
        try { const j = await AI.json(CA.editPrompt(c.rig, c.name, m), onWait); before(); c.rig = CA.applyAI(c.rig, j); c.voice = c.rig.voice; (c.aiChat = c.aiChat || []).push({ u: m, a: String(j.reply || 'बदल दिया ✓').slice(0, 200) }); scheduleSave(); draw(); panel('builder', true); }
        catch (e) { aiErr(e); aiBusy(null, false); } };
      on('[data-aisend]', 'onclick', send); on('[data-aimsg]', 'onkeydown', (n, e) => { if (e.key === 'Enter') send(); });
      on('[data-aicast]', 'onclick', async () => { const p = getP(pid) || {}; aiBusy(null, true);
        try { const j = await AI.json(CA.castPrompt(p.script?.characters || [], p.idea || p.title), onWait); const list = Array.isArray(j.cast) ? j.cast.slice(0, 12) : []; if (!list.length) throw new Error('AI ने कोई कैरेक्टर नहीं लौटाया');
          before(); list.forEach(x => { const nm = String(x.name || 'कैरेक्टर').slice(0, 40); let cc = doc.cast.find(y => y.name === nm); if (!cc) { cc = newCast(nm, ''); doc.cast.push(cc); } cc.rig = CA.applyAI(cc.rig, x); cc.voice = cc.rig.voice; cc.useImage = false; });
          changed(); aist(`✅ ${list.length} कैरेक्टर बने/अपडेट हुए`); panel('cast', true); }
        catch (e) { aiErr(e); aiBusy(null, false); } });
      on('[data-aiportrait]', 'onclick', async n => { n.disabled = true; aist('🎨 पोर्ट्रेट कतार में… (बिना key ~45 सेकंड)'); const r = PU.normalize(c.rig);
        const prompt = `${c.aiDesc || c.look || c.name}, original Indian cartoon character portrait, ${r.body}, ${r.outfit.style.replace('_', ' ')}, soft 2.5D shading, clean lines, plain light background, head and shoulders`;
        try { const blob = await IMG.request({ prompt, width: 512, height: 512, label: c.name + ' पोर्ट्रेट' }); const id = await S.addAsset(blob, { name: c.name + ' पोर्ट्रेट', kind: 'image' }); before(); c.refId = id; scheduleSave(); panel('builder', true); }
        catch (e) { aiErr(e); n.disabled = false; } });
      on('[data-preset]', 'onclick', n => { before(); c.rig = PU.fromPreset(n.dataset.preset); c.voice = c.rig.voice; scheduleSave(); draw(); panel('builder', true); });
      on('[data-r]', 'onchange', n => { const k = n.dataset.r; upd(r => { r[k] = n.type === 'checkbox' ? n.checked : n.value; if (k === 'kind' && n.value !== 'human') r.size = 1; }); if (k === 'kind' || k === 'body' || k === 'fem') { c.voice = PU.defaultVoice(PU.normalize(c.rig)); panel('builder', true); } });
      on('[data-skin]', 'onclick', n => { upd(r => r.skin = n.dataset.skin, true); el.querySelectorAll('[data-skin]').forEach(b => b.classList.toggle('on', b === n)); });
      on('[data-h]', 'onchange', n => upd(r => { r.hair = { ...r.hair, [n.dataset.h]: n.value }; }));
      on('[data-o]', 'onchange', n => upd(r => { r.outfit = { ...r.outfit, [n.dataset.o]: n.value }; }));
      on('[data-o]', 'oninput', n => { c.rig.outfit = { ...c.rig.outfit, [n.dataset.o]: n.value }; });
      on('[data-acc]', 'onchange', n => upd(r => { const k = n.dataset.acc; if (k === 'horror') r.horror = n.checked; else r.acc = { ...r.acc, [k]: n.checked ? (k === 'turban' ? el.querySelector('[data-tc]').value : k === 'gamchha' ? el.querySelector('[data-gc]').value : true) : (k === 'turban' ? null : false) }; }));
      on('[data-gc]', 'onchange', n => upd(r => { r.acc = { ...r.acc, gamchha: n.value }; }));
      on('[data-gs]', 'onchange', n => upd(r => { r.acc = { ...r.acc, gamchha: r.acc.gamchha || el.querySelector('[data-gc]').value, gamchhaStyle: n.value }; }));
      on('[data-tc]', 'onchange', n => upd(r => { r.acc = { ...r.acc, turban: n.value }; }));
      on('[data-mus]', 'onchange', n => upd(r => { r.acc = { ...r.acc, mustache: n.value || null }; }));
      on('[data-n]', 'oninput', n => { c.rig[n.dataset.n] = +n.value; });
      on('[data-n]', 'onchange', n => upd(r => r[n.dataset.n] = +n.value));
      on('[data-v]', 'onchange', n => { before(); const v = { ...(c.voice || PU.defaultVoice(PU.normalize(c.rig))) }, k = n.dataset.v; if (k === 'name') { if (TT.isGemini({ name: n.value })) { v.engine = 'gemini'; v.style = v.style || ''; } else { delete v.engine; delete v.style; } } v[k] = k === 'name' || k === 'style' ? n.value : k === 'pitch' ? (n.value >= 0 ? '+' : '') + n.value + 'Hz' : (n.value >= 0 ? '+' : '') + n.value + '%'; c.voice = v; scheduleSave(); panel('builder', true); });
      on('[data-vp]', 'onclick', n => { before(); const p2 = TT.PRESETS[n.dataset.vp]; c.voice = { name: p2.name, pitch: p2.pitch, rate: p2.rate }; scheduleSave(); panel('builder', true); });
      on('[data-vsample]', 'onclick', async n => { n.disabled = true; n.textContent = '⏳'; try { const r = await TT.synth(`नमस्ते, मेरा नाम ${c.name} है।`, c.voice || PU.defaultVoice(PU.normalize(c.rig)), ttsOpt()); const au = new Audio(URL.createObjectURL(r.blob)); au.play(); n.textContent = '🔈 नमूना सुनें'; } catch (e) { aist(voiceErr(e)); n.textContent = '🔈 नमूना सुनें'; } n.disabled = false; });
      on('[data-bsave]', 'onclick', () => { before(); c.useImage = false; changed(); panel('cast', true); });
      on('[data-brand]', 'onclick', () => { before(); const r = c.rig; r.skin = PU.SKIN[Math.floor(Math.random() * PU.SKIN.length)]; const rc = () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0'); r.outfit = { ...r.outfit, top: rc(), accent: rc() }; if (r.outfit.style !== 'kurta_dhoti') r.outfit.bottom = rc(); scheduleSave(); draw(); panel('builder', true); });
      on('[data-blib]', 'onclick', () => { const L2 = lib().filter(x => x.name !== c.name); L2.unshift({ name: c.name, rig: c.rig, voice: c.voice }); localStorage.setItem(LIB, JSON.stringify(L2.slice(0, 40))); alert('✓ लाइब्रेरी में सेव: ' + c.name); panel('builder', true); });
      on('[data-lib]', 'onclick', n => { const x = lib()[+n.dataset.lib]; if (!x) return; before(); c.rig = JSON.parse(JSON.stringify(x.rig)); c.voice = x.voice; scheduleSave(); draw(); panel('builder', true); });
    }
    // dialogue lines
    if (name === 'lines') {
      const li = n => sc.lines[+n.closest('[data-l]').dataset.l];
      on('[data-dub]', 'onclick', n => dubLine(sc,li(n)));
      on('[data-volume]', 'onchange', n => { before(); li(n).vol=R.clamp(+n.value/100,0,2); changed(); });
      const dropStale = (l, f) => { f(); if (l.audioId && l.voiceSrc === 'tts' && l.voiceKey !== lineKey(l)) { l.audioId = null; l.words = null; l.lip = null; l.audioDur = 0; } };
      on('[data-ls]', 'onchange', n => { before(); const l = li(n); dropStale(l, () => { l.castId = n.value || null; }); l.speaker = n.value ? doc.cast.find(c => c.id === n.value).name : 'कथावाचक'; changed(); });
      on('[data-lt]', 'onchange', n => { before(); const l = li(n); dropStale(l, () => { l.text = n.value; }); changed(); });
      on('[data-response]','onchange',n=>{
        const l=li(n),box=n.closest('[data-response-box]');
        const get=k=>box.querySelector('[data-response="'+k+'"]');
        const value=k=>get(k).value;
        const num=k=>{
          const field=get(k),v=R.clamp(+field.value||0,+field.min,+field.max);
          field.value=v.toFixed(2);return v;
        };
        stop();before();
        if(value('endMood')){l.endMood=value('endMood');l.moodAt=num('moodAt')}
        else{delete l.endMood;delete l.moodAt}
        if(value('actor')&&value('actor')!==l.castId){
          l.reaction={actor:value('actor'),mood:value('mood'),at:num('at'),duration:num('duration'),cut:get('cut').checked};
        }else delete l.reaction;
        const endField=['endMood','moodAt'].includes(n.dataset.response);
        const at=endField?(l.moodAt||0):l.reaction?l.reaction.at+.5*Math.min(l.reaction.duration,l.dur-l.reaction.at):0;
        for(const a of sc.layers){
          if(a.kind==='char'&&!a.locked&&((l.endMood&&a.castId===l.castId)||(l.reaction&&a.castId===l.reaction.actor)))a.useRig=true;
        }
        box.querySelector('[data-reaction-state]').textContent=l.endMood||l.reaction?' ✓':'';
        seek((+l.start||0)+Math.min(at,Math.max(0,l.dur-.01)));changed();
      });
      on('[data-line-gesture]','onchange',n=>{
        const l=li(n);
        stop();before();
        if(n.value==='auto')delete l.gestureStyle;else l.gestureStyle=n.value;
        const actor=sc.layers.find(a=>a.kind==='char'&&a.castId===l.castId&&R.isActive(a,l.start));
        if(actor&&n.value!=='auto'&&n.value!=='manual'&&!actor.locked)actor.useRig=true;
        seek((+l.start||0)+Math.min((+l.dur||0)/2,R.speechBeats(l)[0]?.time??.55));
        changed();
      });
      on('[data-act-preview]','onclick',async n=>{
        const l=li(n),at=+l.start||0;
        stop();
        const stamp=playGeneration;
        try{
          const audio=ac();
          if(l.audioId)await S.audio(l.audioId,audio);
          if(stamp!==playGeneration||scene()!==sc||!n.isConnected)return;
          seek(Math.max(0,at-.08));
          await play('scene',at+Math.max(.1,+l.dur||0));
        }catch(e){stop();alert('संवाद का प्रीव्यू नहीं खुला। आवाज़ की फ़ाइल जाँचें।')}
      });
      on('[data-lx]', 'onchange', n => { before(); const l = li(n); if (n.value) l.expr = n.value; else delete l.expr; changed(); });
      on('[data-lst]', 'onchange', n => { before(); li(n).start = Math.max(0, +n.value); TT.lipTracks(sc, LS); changed(); });
      on('[data-ld]', 'onchange', n => { before(); li(n).dur = Math.max(0.3, +n.value); changed(); });
      on('[data-ldel]', 'onclick', n => { before(); sc.lines.splice(+n.closest('[data-l]').dataset.l, 1); changed(); panel('lines', true); });
      on('[data-lup]', 'onclick', n => { const i = +n.closest('[data-l]').dataset.l; if (i < 1) return; before(); [sc.lines[i - 1], sc.lines[i]] = [sc.lines[i], sc.lines[i - 1]]; estimateLines(sc); changed(); panel('lines', true); });
      on('[data-ladd]', 'onclick', () => { before(); const last = sc.lines[sc.lines.length - 1]; sc.lines.push({ id: S.uid(), castId: doc.cast[0]?.id || null, speaker: doc.cast[0]?.name || '', text: 'नया डायलॉग', start: last ? +(last.start + last.dur + 0.3).toFixed(2) : 0.4, dur: 2 }); changed(); panel('lines', true); });
      on('[data-ltime]', 'onclick', () => { before(); if (sc.lines.some(l => l.audioId)) { retime(sc); changed(); return panel('lines', true); } const need = estimateLines(sc); if (need > sc.dur) { const old = sc.dur; sc.dur = +need.toFixed(1); sc.layers.forEach(L => { if (L.start + L.dur >= old - 0.05) L.dur = sc.dur - L.start; }); } changed(); panel('lines', true); });
      on('[data-lsub]', 'onchange', n => { before(); doc.subtitles = n.checked; changed(); });
      const vprog = el.querySelector('[data-vprog]'), busy = on2 => el.querySelectorAll('[data-vscene],[data-vall],[data-lvoice]').forEach(b => b.disabled = on2);
      const runVoice = async (list, force) => { busy(true); try { await voiceScenes(list, vprog, force); changed(); panel('lines', true); } catch (e) { vprog.innerHTML = voiceErr(e); busy(false); changed(); } };
      on('[data-analyze-voice]','onclick',async button=>{
        const lines=sc.lines.filter(l=>l.audioId),pending=[],status=el.querySelector('[data-analyze-result]');
        stop();button.disabled=true;
        try{
          for(const l of lines){
            const id=l.audioId;
            status.textContent='जाँच जारी · '+(pending.length+1)+'/'+lines.length;
            const buf=await S.audio(id,ac());
            if(!button.isConnected||scene()!==sc)return;
            pending.push({l,id,track:LS.detail(buf,id),lip:l.lip?.length?l.lip:LS.fromAudioBuffer(buf)});
          }
          if(pending.some(({l,id})=>!sc.lines.includes(l)||l.audioId!==id))return status.textContent='आवाज़ बदली गई है। दोबारा जाँचें।';
          before();
          for(const {l,track,lip} of pending){l.lipDetail=track;l.lip=lip}
          TT.lipTracks(sc,LS);changed();panel('lines',true);
        }catch(err){status.textContent='रिकॉर्डिंग नहीं खुली। आवाज़ की फ़ाइल जाँचें।'}
        finally{button.disabled=false}
      });
      on('[data-yard-sync]', 'onclick', () => {
        if(!confirm('इस कहानी के कैमरा कट, राजा की नज़र और संवाद का समय फिर से तय करें?'))return;
        stop();before();
        if(!globalThis.SVSCourtyard.time({scenes:[sc],cast:doc.cast}))return alert('इसमें मूल राजा और दस संवाद होने चाहिए।');
        TT.lipTracks(sc,LS);t=0;changed();panel('lines',true);
      });
      on('[data-vscene]', 'onclick', () => { before(); runVoice([sc], false); });
      on('[data-vall]', 'onclick', () => { if (!confirm('सभी ' + doc.scenes.length + ' सीन की आवाज़ें बनें? (बनी हुई आवाज़ें दोबारा नहीं बनेंगी)')) return; before(); runVoice(doc.scenes, false); });
      on('[data-vclear]', 'onclick', () => { if (!confirm('इस सीन की सभी लाइनों की आवाज़ हटाएँ?')) return; before(); sc.lines.forEach(l => { l.audioId = null; l.audioDur = 0; l.words = null; l.lip = null; l.voiceKey = null; }); sc.lip = {}; changed(); panel('lines', true); });
      on('[data-lvoice]', 'onclick', async n => { const l = li(n); before(); n.disabled = true; n.textContent = '⏳'; try { await voiceLine(sc, l); retime(sc); changed(); panel('lines', true); } catch (e) { vprog.innerHTML = voiceErr(e); n.disabled = false; n.textContent = '🎙️'; } });
      on('[data-lhear]', 'onclick', async n => { const l = li(n), b = await S.audio(l.audioId, ac()); if (!b) return; const src = ac().createBufferSource(); src.buffer = b; src.connect(ac().destination); src.start(); });
      on('[data-lup2]', 'onchange', async n => { const f = n.files[0]; if (!f) return; const l = li(n); before(); await attachLineAudio(l, f, 'upload'); retime(sc); changed(); panel('lines', true); });
      on('[data-lsa]', 'onclick', async n => { const l = li(n); try { await navigator.clipboard.writeText(l.text || ''); } catch (e) {} window.open('https://smartawaaz.me/', '_blank', 'noopener'); vprog.textContent = '📋 लाइन कॉपी हो गई — smartawaaz.me पर पेस्ट करके MP3 बनाएँ, फिर 📤 से यहाँ डालें।'; });
      on('[data-lfit]', 'onchange', n => { before(); doc.autoFit = n.checked; retime(sc); changed(); });
      on('[data-nvp]', 'onchange', n => { if (!n.value) return; before(); if (n.value.startsWith('g:')) doc.narratorVoice = { engine: 'gemini', name: n.value.slice(2), style: TT.STYLES[1][0], pitch: '+0Hz', rate: '+0%' }; else { const p2 = TT.PRESETS[n.value]; doc.narratorVoice = { name: p2.name, pitch: p2.pitch, rate: p2.rate }; } scheduleSave(); panel('lines', true); });
      on('[data-lplay]', 'onclick', n => { const l = li(n); if (!window.speechSynthesis) return alert('इस फ़ोन में बोलने की सुविधा नहीं'); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(l.text); u.lang = 'hi-IN'; speechSynthesis.speak(u); });
    }
    on('[data-allc]', 'onclick', (n) => { doc.cast.filter(c => !c.assetId).forEach(c => genChar(c.id)); n.textContent = '⏳ कतार में ' + IMG.pending; });
    // media
    on('[data-up]', 'onchange', async (n) => { for (const f of n.files) await addMedia(f); changed(); panel('media', true); });
    const mOf = n => doc.media.find(m => m.id === n.closest('[data-m]').dataset.m);
    on('[data-addimg]', 'onclick', n => { const m = mOf(n); addImgLayer(m.assetId, m.name); });
    on('[data-addphoto]', 'onclick', n => { const m = mOf(n); addPhotoChar(m.assetId, (m.name || 'फ़ोटो').replace(/\.[^.]+$/, '').slice(0, 20)); });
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
    on('[data-au]', 'onchange', async n => { const f = n.files[0]; if (!f) return; const id = await addMedia(f); before(); const k = n.dataset.au; sc[k] = { assetId: id, name: f.name, vol: k === 'music' ? 0.3 : 1, loop: k === 'music' }; if (k === 'voice') await lipFromVoice(sc); changed(); panel('audio', true); });
    on('[data-lip]', 'onclick', async () => { await lipFromVoice(sc); changed(); alert('✓ आवाज़ से लिप-सिंक बन गया (' + (sc.lipAudio || []).length + ' मुँह-आकार)'); });
    on('[data-vol]', 'onchange', n => { before(); sc[n.dataset.vol].vol = +n.value; scheduleSave(); });
    on('[data-loop]', 'onchange', n => { before(); sc[n.dataset.loop].loop = n.checked; scheduleSave(); });
    on('[data-rm]', 'onclick', n => { before(); sc[n.dataset.rm] = null; changed(); panel('audio', true); });
    on('[data-fit]', 'onclick', async () => { if (!sc.voice) return alert('पहले आवाज़ डालें'); const b = await S.audio(sc.voice.assetId, ac()); before(); const old = sc.dur; sc.dur = +(b.duration + 0.5).toFixed(1); sc.layers.forEach(L => { if (L.start + L.dur >= old - 0.05) L.dur = sc.dur - L.start; }); fitLayers(sc); changed(); panel('audio', true); });
    on('[data-musicall]', 'onclick', () => { if (!sc.music) return alert('पहले म्यूज़िक डालें'); before(); doc.scenes.forEach(s => s.music = { ...sc.music }); changed(); alert('✓ सभी सीन में म्यूज़िक'); });
    // fx
    on('[data-fx]', 'onchange', n => { before(); sc.fx = { ...(sc.fx || {}), [n.dataset.fx]: n.checked }; changed(); });
    on('[data-horror]', 'onclick', () => { before(); sc.fx = { dark: true, vignette: true, flicker: true, fog: true }; sc.style = 'horror'; changed(); panel('fx', true); });
    on('[data-fxall]', 'onclick', () => { before(); doc.scenes.forEach(s => s.fx = { ...sc.fx }); changed(); });
    // 🖼️ AI illustration mode: Gemini writes the picture description → Pollinations draws it → Ken Burns zoom
    on('[data-illus]', 'onclick', async n => {
      const list = el.querySelector('[data-iw]').value === 'all' ? doc.scenes.slice() : [sc], full = el.querySelector('[data-im]').value === 'full', st = el.querySelector('[data-ist]');
      n.disabled = true; st.textContent = '🤖 AI चित्रों का विवरण लिख रहा है…';
      let desc = [];
      try {
        const castTxt = doc.cast.map(c => c.name + (c.look ? ' (' + c.look + ')' : '')).join('; ');
        const r = await AI.json(illusPrompt(list, full, castTxt), s2 => { st.textContent = `⏳ AI सीमा — ${s2} सेकंड बाद फिर कोशिश…`; });
        desc = (r.scenes || []).map(x => String(x.prompt || ''));
      } catch (e) { st.textContent = '⚠️ AI विवरण नहीं मिला, सीन के टेक्स्ट से सीधे चित्र बनाएँगे (' + e.message + ')'; }
      const [w, h] = isV() ? [720, 1280] : isSq() ? [1024, 1024] : [1280, 720];
      for (let i = 0; i < list.length; i++) {
        const s2 = list[i], p = (desc[i] || (s2.prompt || s2.location || s2.name)) + ', ' + (full ? 'characters in scene, ' : 'background only, no people, ') + 'wide shot, ' + IMG.STYLES.desi2d;
        st.textContent = `🎨 चित्र ${i + 1}/${list.length}: ${s2.name}`;
        try {
          const blob = await cropBottom(await IMG.request({ prompt: p, width: w, height: h, label: s2.name }));
          const id = await S.addAsset(blob, { name: s2.name + ' इलस्ट्रेशन', kind: 'image' });
          before(); let bg = s2.layers.find(l => l.kind === 'bg'); if (!bg) { bg = bgLayer('village', s2.dur); s2.layers.unshift(bg); }
          bg.assetId = id; bg.kenburns = true; bg.illus = true; s2.illusPrompt = p;
          s2.layers.forEach(l => { if (l.kind === 'char') l.hidden = full; });
          doc.media.push({ id: S.uid(), assetId: id, kind: 'image', name: s2.name + ' चित्र' }); changed();
        } catch (e) { st.textContent = '❌ ' + s2.name + ': ' + e.message; }
      }
      n.disabled = false; st.textContent = '✓ इलस्ट्रेशन तैयार — ▶ चलाकर देखें';
    });
    on('[data-illusoff]', 'onclick', () => { const list = el.querySelector('[data-iw]').value === 'all' ? doc.scenes : [sc]; before();
      list.forEach(s2 => { const bg = s2.layers.find(l => l.kind === 'bg'); if (bg && bg.illus) { bg.assetId = null; bg.illus = false; } s2.layers.forEach(l => { if (l.kind === 'char') l.hidden = false; }); }); changed(); el.querySelector('[data-ist]').textContent = '✓ वेक्टर पर वापस'; });
    // scene settings
    on('[data-cam]', 'onchange', n => { before(); sc.cam = { ...(sc.cam || { zoom: 1.3 }), mode: n.value }; changed(); panel('scene',true); });
    on('[data-speech-shot]', 'onchange', n => { before(); sc.cam.speechShot=n.value; changed(); });
    const shotLine=el.querySelector('[data-shot-line]'),lineShot=el.querySelector('[data-line-shot]');
    if(shotLine&&lineShot){
      const selected=()=>sc.lines[Number(shotLine.value)];
      const refresh=()=>{
        const key=selected()?.dialogueShot;
        lineShot.value=Object.hasOwn(lineShots,key)?key:'';
      };
      const preview=line=>{
        if(playing)stop();
        seek(line.start+Math.min(.32,line.dur*.35));
      };
      refresh();
      shotLine.onchange=()=>{refresh();if(selected())preview(selected())};
      lineShot.onchange=()=>{
        const line=selected(),key=lineShot.value;
        if(!line||sc!==scene()||sc.cam?.mode!=='speechClose'||(key&&!Object.hasOwn(lineShots,key)))return;
        before();
        if(key)line.dialogueShot=key;
        else delete line.dialogueShot;
        preview(line);changed();
      };
    }
    on('[data-frame-props]', 'onchange', n => { before(); sc.cam.frameProps=n.checked; changed(); });
    on('[data-follow-target]','onchange',n=>{before();sc.cam.target=n.value;changed()});
    on('[data-camz]', 'onchange', n => { before(); sc.cam = { ...(sc.cam || { mode: 'in' }), zoom: +n.value }; changed(); panel('scene', true); });
    on('[data-cams]', 'onchange', n => { before(); sc.cam = { ...(sc.cam || { mode: 'none', zoom: 1.3 }), shake: +n.value }; changed(); panel('scene', true); });
    on('[data-tr]', 'onchange', n => { before(); sc.trans = { ...(sc.trans || { dur: 0.6 }), type: n.value }; changed(); });
    on('[data-trd]', 'onchange', n => { before(); sc.trans = { ...(sc.trans || { type: 'dissolve' }), dur: +n.value }; changed(); panel('scene', true); });
    on('[data-trall]', 'onclick', () => { before(); doc.scenes.forEach((s2, k) => { if (k) s2.trans = { ...(sc.trans || { type: 'dissolve', dur: 0.6 }) }; }); changed(); alert('✓ सभी सीन में ट्रांज़िशन'); });
    on('[data-dlg]', 'onclick', () => { before(); doc.scenes.forEach(s2 => { if ((s2.lines || []).some(l => l.castId)) s2.cam = { ...(s2.cam || {}), mode: 'dialogue', zoom: Math.max(1.35, +s2.cam?.zoom || 1.45) }; }); changed(); alert('✓ डायलॉग वाले सीन में कैमरा बोलने वाले पर कट करेगा'); });
    on('[data-sproc]', 'onchange', n => { before(); const b = sc.layers.find(l => l.kind === 'bg'); if (b) { b.proc = n.value; b.assetId = null; } changed(); });
    on('[data-docstyle]', 'onchange', n => { before(); doc.charStyle = n.value; changed(); panel('cast', true); });
    on('[data-doclook]', 'onchange', n => { before(); doc.look = n.value; changed(); });
    on('[data-desibg]', 'onclick', () => { if (!SVSBg.pickDesi) return; before(); doc.scenes.forEach(s2 => { const b = s2.layers.find(l => l.kind === 'bg'); if (b && !b.assetId) b.proc = SVSBg.pickDesi((s2.location || '') + ' ' + (s2.text || '') + ' ' + (b.proc || '')); }); changed(); alert('✓ सभी सीन में देसी बैकग्राउंड'); });
    on('[data-s]', 'onchange', n => { before(); const k = n.dataset.s; if (k === 'dur') { const old = sc.dur,newDur=R.clamp(+n.value||1,1,600);if(R.projectLength(doc)-old+newDur>R.MAX_PROJECT_SECONDS&&newDur>old){n.value=old;return alert('कुल वीडियो अधिकतम 5 घंटे का हो सकता है।');}sc.dur=newDur; n.value=newDur; sc.layers.forEach(L => { if (L.start + L.dur >= old - 0.05) L.dur = sc.dur - L.start; }); fitLayers(sc); } else sc[k] = n.value; changed(); });
    on('[data-sdup]', 'onclick', () => { before(); const c = JSON.parse(JSON.stringify(sc)); c.id = S.uid(); c.name += ' (कॉपी)'; const ids=new Map();
      for(const l of c.layers){const id=S.uid();ids.set(l.id,id);l.id=id}
      for(const l of c.layers)if(l.kind==='char'&&ids.has(l.speakingTarget))l.speakingTarget=ids.get(l.speakingTarget);
      for(const l of c.layers)if(l.kind==='char'&&ids.has(l.trackRoot))l.trackRoot=ids.get(l.trackRoot);
      for(const l of c.layers)if(l.kind==='prop'&&l.follow&&ids.has(l.follow.layer))
        l.follow.layer=ids.get(l.follow.layer);
      if(c.cam?.mode==='follow'&&ids.has(c.cam.target))c.cam.target=ids.get(c.cam.target);
      for(const line of c.lines||[])if(Array.isArray(line.propWords?.keys))
        for(const k of line.propWords.keys)if(k&&ids.has(k.layer))k.layer=ids.get(k.layer);
      doc.scenes.splice(si + 1, 0, c); goScene(si + 1); changed(); });
    on('[data-sl]', 'onclick', () => { if (si < 1) return; before(); [doc.scenes[si - 1], doc.scenes[si]] = [doc.scenes[si], doc.scenes[si - 1]]; si--; changed(); });
    on('[data-sr]', 'onclick', () => { if (si >= doc.scenes.length - 1) return; before(); [doc.scenes[si + 1], doc.scenes[si]] = [doc.scenes[si], doc.scenes[si + 1]]; si++; changed(); });
    on('[data-sdel]', 'onclick', () => { if (doc.scenes.length < 2) return alert('कम से कम एक सीन चाहिए'); if (!confirm('यह सीन हटाएँ?')) return; before(); doc.scenes.splice(si, 1); goScene(si - 1 < 0 ? 0 : si - 1); changed(); el.hidden = true; });
    on('[data-rebuild]', 'onclick', async () => { if (!confirm('एडिटर के सारे बदलाव हटकर स्क्रिप्ट से नए सीन बनेंगे (कैरेक्टर की तस्वीरें रहेंगी)। आगे बढ़ें?')) return; before(); const old = doc.cast; buildFromScript(getP(pid)); doc.cast.forEach(c => { const o = old.find(x => x.name === c.name); if (o) { c.id = o.id; c.assetId = o.assetId; c.versions = o.versions; c.rawId = o.rawId; c.useImage = o.useImage; if (o.rig) c.rig = o.rig; if (o.voice) c.voice = o.voice; } }); relinkCast(old); si = 0; changed(); el.hidden = true; });
    // frames
    if(name==='frames')on('[data-frame-page]','onclick',n=>{
      const w=R.sceneWindow(doc.scenes.length,si,18);goScene(R.clamp(w.first+(+n.dataset.framePage)*18,0,doc.scenes.length-1));panel('frames',true);
    });
    if (name === 'frames') el.querySelectorAll('.fr').forEach(fr => { const i = +fr.dataset.i, c = fr.querySelector('canvas'); R.drawScene(c.getContext('2d'), doc.scenes[i], Math.min(1, doc.scenes[i].dur / 2), { getImg, getName, getSpec, subtitles: doc.subtitles !== false, charStyle: doc.charStyle || '', look: doc.look || '' }); fr.onclick = () => { goScene(i); el.hidden = true; }; });
    // history
    on('[data-a2]', 'onclick', n => act(n.dataset.a2));
    if (name === 'history') S.versions(pid).then(vs => { const box = el.querySelector('[data-vers]'); box.innerHTML = vs.map((v, i) => `<div class="ver"><span>${new Date(v.at).toLocaleString('hi-IN')} · ${esc(v.label)} · ${v.doc.scenes.length} सीन</span> <button data-vi="${i}">वापस लाएँ</button></div>`).join('') || 'अभी कोई वर्ज़न नहीं';
      box.querySelectorAll('[data-vi]').forEach(b => b.onclick = () => { if (!confirm('यह वर्ज़न वापस लाएँ? (अनडू से लौट सकते हैं)')) return; before(); doc = JSON.parse(JSON.stringify(vs[+b.dataset.vi].doc)); si = 0; changed(); }); });
    // download
    if(name==='download'){
      const syncRange=()=>{
        const custom=el.querySelector('[data-range]').value==='range';
        el.querySelector('[data-range-first]').disabled=!custom;el.querySelector('[data-range-last]').disabled=!custom;
        const status=el.querySelector('[data-range-status]');
        try{const r=exportRange(el);status.textContent='सीन '+r.first+'–'+r.last+' · '+R.timecode(r.duration);el.querySelector('[data-job]').disabled=false;el.querySelector('[data-export]').disabled=false;}
        catch(err){status.textContent=err.message;el.querySelector('[data-job]').disabled=true;el.querySelector('[data-export]').disabled=true;}
      };
      on('[data-range],[data-range-first],[data-range-last]','onchange',syncRange);syncRange();
    }
    on('[data-export]', 'onclick', async n=>{
      const out=el.querySelector('[data-prog]'),cancel=el.querySelector('[data-cancel-export]'),controller=new AbortController();
      try{
        const range=exportRange(el),res=el.querySelector('[data-wres]').value;
        n.disabled=true;cancel.hidden=false;cancel.onclick=()=>controller.abort();
        if(el.querySelector('[data-web-mode]').value==='exact')await exportExactWebM(range,out,n,res,+el.querySelector('[data-wfps]').value,controller.signal);
        else await exportWebM(range,out,n,res,controller.signal);
      }catch(e){out.textContent=e.name==='AbortError'?'⏸ वीडियो बनाना रोक दिया गया।':'वीडियो नहीं बना। '+e.message+' कम गुणवत्ता, छोटा अध्याय या स्थानीय MP4 चुनें।';}
      finally{n.disabled=false;cancel.hidden=true;cancel.onclick=null;}
    });
    on('[data-job]', 'onclick', async n => {
      const pr = el.querySelector('[data-jprog]'); n.disabled = true; pr.textContent = '⏳ फ़ाइल बन रही है…';
      try {
        const range=exportRange(el),{job}=await buildJob({res:el.querySelector('[data-sres]').value,fps:+el.querySelector('[data-sfps]').value,tts:el.querySelector('[data-stts]').checked,timing:el.querySelector('[data-stiming]').value,fit:doc.autoFit!==false,ttsEngine:engine()==='edge'?'edge':'smart'},range);
        const txt=JSON.stringify(job),mb=new Blob([txt]).size/1048576;
        const slug='svs-'+new Date().toISOString().slice(0,19).replace(/[-:T]/g,'')+chapterSuffix(range)+'-'+job.settings.res+'.json';
        const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=slug;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        pr.textContent='✅ '+slug+' ('+mb.toFixed(2)+' MB) सेव हुई। '+(mb>24?'GitHub वेबसाइट की फ़ाइल सीमा से बड़ी है: स्थानीय PC रेंडर करें या छोटा अध्याय चुनें।':'GitHub या स्थानीय PC रेंडर किट से MP4 बनाएँ।');
      } catch (e) { pr.textContent = '❌ ' + e.message; }
      n.disabled = false;
    });
    on('[data-json]', 'onclick', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(doc)], { type: 'application/json' })); a.download = (getP(pid)?.title || 'project') + '-editor.json'; a.click(); });
  }
  async function lipFromVoice(sc) { // in-browser lip-sync from the scene's voice track
    if (!sc.voice?.assetId) return; try { const b = await S.audio(sc.voice.assetId, ac()); sc.lipAudio = LS.fromAudioBuffer(b).map(([t, v]) => [+(t + (sc.voice.offset || 0)).toFixed(3), v]); } catch (e) { console.warn(e); }
  }
  function relinkCast(old) { // keep char layers pointing to existing cast ids by name
    doc.scenes.forEach(s => s.layers.forEach(L => { if (L.kind === 'char') { const c = doc.cast.find(c => c.name === L.name); if (c) L.castId = c.id; } }));
  }

  // ---------- export WebM (canvas.captureStream + MediaRecorder + WebAudio mix) ----------
  async function exportExactWebM(range,prog,btn,res,fps,signal){
    const exportKit=globalThis.SVS3DExport;
    if(!exportKit?.exportClip)throw Error('सटीक WebM एन्कोडर नहीं मिला। पेज अपडेट करें या MP4 चुनें।');
    stop();const owner=doc,id=pid,total=range.duration,duration=Math.ceil(total*fps-1e-7)/fps;if(![24,25,30].includes(fps))throw Error('FPS 24, 25 या 30 चुनें।');
    if(duration>120)throw Error('सटीक ब्राउज़र WebM एक बार में अधिकतम 2 मिनट। छोटे सीन-अध्याय चुनें।');
    if(res==='4k')throw Error('सटीक फ़ोन WebM के लिए 480p/720p/1080p या 4K के लिए स्थानीय MP4 चुनें।');
    const snapshot=JSON.parse(JSON.stringify(range.doc)),scenes=snapshot.scenes;
    const [bw,bh]=res==='1080'?[1920,1080]:res==='480'?[854,480]:[1280,720],W=snapshot.ratio==='16:9'?bw:bh,H=snapshot.ratio==='9:16'?bw:bh;
    const canvas=mkCanvas(W,H),pen=canvas.getContext('2d'),{starts}=R.timelineStarts(scenes);
    const abort=()=>{if(signal.aborted||owner!==doc||pid!==id||!btn.isConnected)throw new DOMException('Export cancelled','AbortError');};
    const castMap=new Map(snapshot.cast.map(c=>[c.id,c])),imageMap=new Map(),audioMap=new Map();
    const imageIds=new Set(),audioIds=new Set();
    for(const c of snapshot.cast){if(c.assetId&&(c.useImage||c.rig?.atlas||!c.rig))imageIds.add(c.assetId);}
    for(const sc of scenes){for(const l of sc.layers||[])if(l.assetId)imageIds.add(l.assetId);for(const tr of sceneTracks(sc))if(tr?.assetId)audioIds.add(tr.assetId);}
    if(imageIds.size>32||audioIds.size>48)throw Error('एक बार में बहुत बड़ी मीडिया सूची। छोटा अध्याय चुनें।');
    prog.textContent='⏳ चित्र और आवाज़ लोड हो रही हैं…';
    for(const id of imageIds){abort();const im=await S.imgAsync(id);if(!im)throw Error('चित्र लोड नहीं हुआ: '+id);imageMap.set(id,im);}
    let voice;
    if(audioIds.size){
      const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      if(!Offline)throw Error('इस ब्राउज़र में ऑफ़लाइन ऑडियो उपलब्ध नहीं।');
      const a=new Offline(2,Math.round(duration*48000),48000);
      for(const id of audioIds){abort();const buf=await S.audio(id,a);if(!buf)throw Error('आवाज़ लोड नहीं हुई: '+id);audioMap.set(id,buf);}
      for(const tr of R.chapterAudioPlan(scenes)){
        const buffer=audioMap.get(tr.assetId);if(!buffer||(!tr.loop&&tr.skip>=buffer.duration))continue;
        const src=a.createBufferSource(),gain=a.createGain();src.buffer=buffer;src.loop=tr.loop;gain.gain.value=tr.vol;
        src.connect(gain);gain.connect(a.destination);src.start(tr.at,tr.loop?tr.skip%buffer.duration:tr.skip);src.stop(tr.end);
      }
      prog.textContent='⏳ आवाज़ें सटीक समय पर मिल रही हैं…';voice=await a.startRendering();abort();
    }
    const opt={getImg:L=>imageMap.get(L.kind==='char'?(castMap.get(L.castId)?.assetId||L.assetId):L.assetId),getName:L=>castMap.get(L.castId)?.name||L.name,getSpec:L=>{const c=castMap.get(L.castId);if(!c||c.useImage&&c.assetId)return null;return c.rig||PUPFallback(c);},subtitles:snapshot.subtitles!==false,charStyle:snapshot.charStyle||'',look:snapshot.look||''};
    function PUPFallback(c){return c.assetId&&c.useImage!==false?null:PU.autoSpec(c.name,c.look);}
    const result=await exportKit.exportClip({canvas,duration,fps,maxDuration:120,voice,signal,render:T=>{abort();R.drawFrame(pen,scenes,starts,Math.min(T,total-.0001),opt,mkCanvas);},progress:(phase,p)=>{abort();prog.textContent=(phase==='audio'?'🎙️ आवाज़':'🎬 सटीक फ़्रेम')+' '+Math.round(p*100)+'% — समय डिवाइस की गति पर निर्भर है।';}});
    abort();const url=URL.createObjectURL(result.blob),a=document.createElement('a'),name=(getP(id)?.title||'video')+chapterSuffix(range)+'-'+(res||'720')+'-'+fps+'fps.webm';a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30*60*1000);
    prog.innerHTML=`✅ सटीक WebM: ${result.frames} फ़्रेम · ${fps} FPS · ${duration.toFixed(3)} सेकंड (${W}×${H}), ${(result.blob.size/1048576).toFixed(1)} MB। <a href="${url}" download="video.webm">डाउनलोड</a>`;
  }

  function deviceRecorder(stream,bitrate,res,hasAudio){
    // Ask explicitly for AVC constrained baseline L3.1 and AAC-LC at 720p.
    // Some browsers advertise support but reject the actual audio track.
    if(res==='720'){
      const codecs='avc1.42E01F'+(hasAudio?',mp4a.40.2':'');
      const mimeType='video/mp4;codecs="'+codecs+'"';
      if(MediaRecorder.isTypeSupported(mimeType)){
        try{return new MediaRecorder(stream,{mimeType,videoBitsPerSecond:3800000});}
        catch(e){if(e.name!=='NotSupportedError')throw e;}
      }
    }
    return new MediaRecorder(stream,{mimeType:'video/mp4',videoBitsPerSecond:bitrate});
  }
  async function exportWebM(range, prog, btn, res, signal, report) {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return alert('इस ब्राउज़र में वीडियो रिकॉर्डिंग नहीं है। Android पर Chrome इस्तेमाल करें।');
    stop();
    const sourceDoc=doc,sourceId=pid;
    const scenes=range.doc.scenes;
    const [bw, bh] = { '480':[854,480],'720': [1280, 720], '1080': [1920, 1080], '4k': [3840, 2160] }[res || '720'], W = isV() ? bh : isSq() ? bh : bw, H = isV() ? bw : bh;
    const bitrate=W*H>4e6?40_000_000:W*H>1.5e6?12_000_000:W*H<600000?2_500_000:5_000_000;
    const estimateMB=(bitrate+192000)*range.duration/8/1048576;
    if(estimateMB>480)throw Error('इस हिस्से का अनुमानित WebM '+Math.round(estimateMB)+' MB है। छोटे सीन-अध्याय या स्थानीय MP4 चुनें।');
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    btn.disabled = true; prog.textContent = '⏳ तस्वीरें व आवाज़ तैयार हो रही है…';
    const a = ac();
    // Preload only the selected chapter; bounded cache avoids silently missing images on mobile.
    const ids=new Set(),audioIds=new Set();
    range.doc.cast.forEach(cc=>{if(cc.assetId&&(cc.useImage||cc.rig?.atlas||!cc.rig))ids.add(cc.assetId);});
    scenes.forEach(s=>{s.layers.forEach(L=>L.assetId&&ids.add(L.assetId));sceneTracks(s).forEach(tr=>{if(tr?.assetId)audioIds.add(tr.assetId);});});
    if(ids.size>32||audioIds.size>48)throw Error('इस हिस्से में बहुत सारी अलग मीडिया फ़ाइलें हैं। छोटे अध्याय चुनें या MP4 रेंडर किट इस्तेमाल करें।');
    await Promise.all([...ids].map(async id=>{if(!await S.imgAsync(id))throw Error('चित्र लोड नहीं हुआ: '+id);}));
    for(const id of audioIds){if(!await S.audio(id,a))throw Error('आवाज़ लोड नहीं हुई: '+id);}
    if(doc!==sourceDoc||pid!==sourceId)throw Error('प्रोजेक्ट बदल गया।');
    const {starts,total}=R.timelineStarts(scenes),drawOpt={getImg,getName,getSpec,subtitles:doc.subtitles!==false,charStyle:doc.charStyle||'',look:doc.look||''};
    // Prepare expensive short clips before starting the real-time recorder.
    const fps=report&&res==='720'?Number(document.getElementById('filmFPS')?.value)||25:30;
    const stills=[],ready=new Map();
    const valid=()=>!signal?.aborted&&btn.isConnected&&doc===sourceDoc&&pid===sourceId;
    const warm=i=>{
      if(stills[i]&&!ready.has(i))ready.set(i,createImageBitmap(stills[i]).catch(()=>null));
    };
    if(report&&res==='720'&&total<=65&&typeof createImageBitmap==='function'&&c.toBlob){
      const count=Math.ceil(total*fps-1e-7);
      let size=0;
      for(let j=0;j<count;j++){
        if(!valid())throw new DOMException('Export cancelled','AbortError');
        if(document.hidden)throw Error('फ़्रेम तैयार करने के लिए यह टैब खुला रखें।');
        if(j%5===0)report(0,0,j,count);
        R.drawFrame(x,scenes,starts,j/fps,drawOpt,mkCanvas);
        const b=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94));
        if(!b||(size+=b.size)>112*1048576){stills.length=0;break;}
        stills.push(b);
      }
      if(stills.length){
        for(let j=0;j<6;j++)warm(j);
        await Promise.all(ready.values());
      }
    }
    await a.resume();
    // Each separately recorded scene needs the same track layout to
    // concatenate with its neighbours, even in a silent establishing shot.
    const dest=a.createMediaStreamDestination();
    const padAudio=!!report&&!audioIds.size&&sourceDoc.scenes.some(sc=>sceneTracks(sc).some(tr=>tr?.assetId));
    const hasAudio=audioIds.size>0||padAudio;
    const stream=new MediaStream([...c.captureStream(fps).getVideoTracks(),...(hasAudio?dest.stream.getAudioTracks():[])]);
    const types=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm','video/mp4'];
    const mime=report?'video/mp4':types.find(tp=>MediaRecorder.isTypeSupported(tp))||'';
    const chunks=[],srcs=[];let rec=null,bytes=0,failure=null,drawn=0,wallElapsed=0,audioElapsed=0;

    try{
      rec=report?deviceRecorder(stream,bitrate,res,hasAudio):new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:bitrate});
      rec.ondataavailable=e=>{
        if(!e.data.size)return;bytes+=e.data.size;
        if(bytes>512*1048576){failure=Error('वेब रिकॉर्डिंग सुरक्षित मेमोरी सीमा तक पहुँच गई। छोटा अध्याय चुनें।');return;}
        chunks.push(e.data);
      };
      let stopResolve;const stopped=new Promise(resolve=>{stopResolve=resolve;});
      rec.onstop=stopResolve;
      rec.onerror=e=>{failure=Error(e.error?.message||'ब्राउज़र रिकॉर्डर बंद हो गया।');stopResolve();};
      if(document.hidden)throw Error('वीडियो रिकॉर्डिंग के लिए यह टैब खुला रखें।');
      // Draw the first frame before starting, then align audio to a short pre-roll.
      R.drawFrame(x,scenes,starts,0,drawOpt,mkCanvas);
      if(padAudio){
        const silence=a.createBufferSource();
        silence.buffer=a.createBuffer(2,1024,a.sampleRate);
        silence.loop=true;silence.connect(dest);silence.start();srcs.push(silence);
      }
      const followAudio=hasAudio&&stills.length>0;
      const t0=a.currentTime+(followAudio ? .065 : .25);
      for(let i=0;i<scenes.length;i++)srcs.push(...await startSceneAudio(scenes[i],0,dest,1,t0+starts[i]));
      if(a.currentTime>t0+.05)throw Error('डायलॉग तैयार करने में देर हुई। छोटा अध्याय चुनें।');
      const preRoll=Math.max(0,(t0-a.currentTime)*1000),wallRecord=performance.now();
      const wallStart=wallRecord+preRoll;
      rec.start(1000);
      await new Promise((resolve,reject)=>{
        let lastFrame=-1;
        async function tick(){
          if(failure)return reject(failure);
          if(signal?.aborted||!btn.isConnected)return reject(new DOMException('Export cancelled','AbortError'));
          if(doc!==sourceDoc||pid!==sourceId)return reject(Error('प्रोजेक्ट बदल गया।'));
          if(document.hidden)return reject(Error('वीडियो रिकॉर्डिंग रुकी: टैब या स्क्रीन बंद हुई।'));
          const now=performance.now();
          // Keep prepared frames on the same clock as the scheduled dialogue.
          const clock=followAudio ? wallStart+(a.currentTime-t0)*1000 : now;
          if(now-wallStart>(total+2)*1000)return reject(Error('आवाज़ की घड़ी धीमी है। सटीक WebM या PC जॉब चुनें।'));
          const plan=R.realtimeFrame(wallStart,clock,total,fps);
          if(plan.done){wallElapsed=(now-wallRecord)/1000;audioElapsed=a.currentTime-t0;return resolve();}
          if(clock<wallStart){setTimeout(tick,Math.max(1,wallStart-clock));return;}
          if(stills.length&&plan.frame===lastFrame){setTimeout(tick,5);return;}
          lastFrame=plan.frame;
          try{
            // Do not let a slow 3D draw extend the intended timeline: skip elapsed frames.
            const i=R.sceneIndexAt(starts,plan.time);
            if(stills.length){
              const j=Math.min(plan.frame,stills.length-1);
              for(const [k,promise] of ready)if(k<j){promise.then(b=>b?.close());ready.delete(k);}
              for(let k=j;k<j+6;k++)warm(k);
              const frame=await ready.get(j);
              if(!frame)throw Error('फ़्रेम नहीं खुला। PC जॉब चुनें।');
              x.drawImage(frame,0,0);
            }else R.drawFrame(x,scenes,starts,plan.time,drawOpt,mkCanvas);
            drawn++;report?.(plan.time,i);
            prog.textContent=`🎬 रिकॉर्डिंग ${R.timecode(plan.time)} / ${R.timecode(total)} (सीन ${range.first+i}/${range.last}) — स्क्रीन चालू रखें`;
            setTimeout(tick,Math.max(1,plan.nextMs-clock-(performance.now()-now)));
          }catch(err){reject(err);}
        }
        tick();
      });
      if(rec.state!=='inactive')rec.stop();
      await Promise.race([stopped,new Promise((_,reject)=>setTimeout(()=>reject(Error('रिकॉर्डिंग बंद करते समय समय सीमा पार हुई।')),10000))]);
      if(failure)throw failure;
    }finally{
      for(const promise of ready.values())promise.then(b=>b?.close());
      stills.length=0;ready.clear();
      if(rec&&rec.state!=='inactive'){try{rec.stop();}catch{}}
      srcs.forEach(s=>{try{s.stop();}catch{}});
      stream.getTracks().forEach(track=>track.stop());
      dest.stream.getTracks().forEach(track=>track.stop());
    }
    if(doc!==sourceDoc||pid!==sourceId)throw Error('प्रोजेक्ट बदल गया।');
    if(!chunks.length)throw Error('रिकॉर्डिंग खाली रही।');
    const drawFPS=drawn/Math.max(total,.1),drift=Math.abs(audioElapsed-total),draft=drawFPS<20||Math.abs(wallElapsed-total)>.9||(hasAudio&&drift>.75);
    const ext = (rec?.mimeType||mime).includes('mp4') ? 'mp4' : 'webm';
    if(report){
      if(draft)throw Error('इस डिवाइस पर फ़्रेम या समय में अंतर (कैनवास '+drawFPS.toFixed(1)+' FPS, रिकॉर्डिंग '+wallElapsed.toFixed(2)+' / लक्ष्य '+total.toFixed(2)+' सेकंड'+(hasAudio?', ऑडियो अंतर '+drift.toFixed(2)+' सेकंड':'')+')। कम गुणवत्ता या PC चुनें।')
      return new Blob(chunks,{type:rec.mimeType||mime})
    }
    const blob = new Blob(chunks, { type: rec?.mimeType || mime || 'video/webm' }), u = URL.createObjectURL(blob), l = document.createElement('a');
    setTimeout(()=>URL.revokeObjectURL(u),30*60*1000);
    l.href = u; l.download = `${getP(pid)?.title || 'video'}${chapterSuffix(range)}-${res || '720'}.${ext}`; l.click();
    prog.innerHTML=`${draft?'⚠️ पूर्वावलोकन / ड्राफ़्ट':'✅ ब्राउज़र रिकॉर्डिंग'}: ${(blob.size/1048576).toFixed(1)} MB ${ext.toUpperCase()} (${W}×${H}), कैनवास ~${drawFPS.toFixed(1)} FPS, रिकॉर्डर समय ~${wallElapsed.toFixed(1)} सेकंड / टाइमलाइन ${total.toFixed(1)} सेकंड। ${draft?'डिवाइस की गति/समय में अंतर है; अंतिम वीडियो के सटीक 24/25/30 FPS के लिए MP4 रेंडर चुनें।':'वास्तविक फ़ाइल FPS और अवधि डिवाइस पर निर्भर हैं।'} डाउनलोड न हुआ हो तो <a href="${u}" download="video.${ext}">यहाँ दबाएँ</a>`;
    btn.disabled = false;
  }

    const film={
    voiceStatus(){
      let total=0,ready=0,seconds=0
      for(const s of doc.scenes)for(const l of s.lines||[]){
        if(!l.text?.trim())continue
        total++
        if(l.audioId&&(l.voiceSrc!=='tts'||l.voiceKey===lineKey(l))){
          ready++;seconds+=Number(l.audioDur)||0
        }
      }
      return {total,ready,seconds}
    },
    async voice(id,notify,paused,signal){
      const d=doc,guard=()=>{if(pid!==id||doc!==d||getP(id)==null)throw Error('प्रोजेक्ट बदल गया')}
      guard();stop();ac()
      const stats=this.voiceStatus()
      const save=async()=>{guard();await S.saveDoc(id,d)}
      for(const [i,s] of d.scenes.entries()){
        for(const [j,l] of (s.lines||[]).entries()){
          guard();if(paused())return false
          if(l.audioId&&(l.voiceSrc!=='tts'||l.voiceKey===lineKey(l)))continue
          if(!l.text?.trim())continue
          const key=lineKey(l),place='सीन '+(i+1)+' • संवाद '+(j+1)
          notify('SmartAwaaz • '+place,stats)
          try{
          const r=await TT.synth(l.text,lineVoice(l),{engine:'smart',fallback:false,direct:false,expr:l.expr,fetch:(url,opts)=>{
            if(paused())throw Error('रुका')
            return fetch(url,{...opts,signal})
          }})
          if(paused())return false
          guard();if(lineKey(l)!==key||s.lines[j]!==l)throw Error('संवाद बदला है')
          await attachLineAudio(l,r.blob,'tts',r.words)
          guard();retime(s);await save()
          stats.ready++;stats.seconds+=l.audioDur||0
          notify('सेव हुआ • '+place,stats)
          }catch(err){
            if(paused())return false
            throw Error(place+' • '+err.message+' • '+stats.ready+'/'+stats.total+' तैयार। बाकी आवाज़ें फिर शुरू करें।')
          }
        }
      }
      changed();return true
    },
    async music(d,init=false){
      const r=await fetch(SVSPalace.file('theme'))
      if(!r.ok)throw Error('संगीत नहीं मिला')
      const assetId=await S.addAsset(await r.blob(),{name:'Studio theme',kind:'audio'})
      if(d!==doc)throw Error('प्रोजेक्ट बदला')
      d.scenes.forEach(s=>{if(!s.music?.assetId)s.music={assetId,vol:.08,loop:true,name:'Studio theme'}})
      delete d.musicPending
      if(!init){await S.saveDoc(pid,d);changed()}
    },
    go(i,p,j){stop();goScene(i);if(j>=0)seek(scene().lines[j]?.start||0);panel(p,true);root.scrollIntoView({block:'start'})},
    preview(i){stop();goScene(i);root.scrollIntoView({block:'start'});return play('scene')},
    async check(d,notify,paused){
      const issues=MovieTools.audit(d),ctx=ac()
      const guard=()=>{if(d!==doc||paused())throw Error('जाँच रुकी')}
      // Keep only small summaries, never a movie's worth of decoded buffers.
      const summaries=new Map()
      if(d.musicPending)issues.push({i:0,panel:'audio',msg:'संगीत लोड नहीं हुआ। संगीत लगाएँ दबाएँ।'})
      for(const [i,s] of d.scenes.entries()){
        guard()
        notify('ऑडियो जाँच • '+(i+1)+'/'+d.scenes.length)
        const length=R.sceneLength(s)
        const checkEnd=(start,duration,loop,flag,voice=true)=>{
          if(start>=length||(!loop&&start+duration<=0)){
            flag('ऑडियो सीन के बाहर है। शुरू होने का समय जाँचें।')
          }else if(voice&&!loop&&start+duration>length+.08){
            flag('सीन के अंत में '+(start+duration-length).toFixed(2)+' सेकंड की आवाज़ कटेगी')
          }
        }
        for(const [kind,tr] of [['सीन की आवाज़',s.voice],['संगीत',s.music]]){
          if(!tr?.assetId)continue
          const flag=msg=>issues.push({i,line:-1,panel:'audio',msg:kind+' • '+msg})
          const id=tr.assetId,voice=tr===s.voice
          let info=summaries.get(id)
          if(!info||(voice&&info.quiet===undefined)){
            let buf
            try{buf=await S.audio(id,ctx)}catch{}
            guard()
            if(!buf||!Number.isFinite(buf.duration)||buf.duration<=0){
              flag('ऑडियो फ़ाइल नहीं खुली। ऑडियो पैनल में फिर जोड़ें।')
              continue
            }
            info={duration:buf.duration,quiet:voice?MovieTools.silence(buf):undefined}
            summaries.set(id,info)
          }
          if(voice&&info.quiet)flag(info.quiet)
          // Background music is normally trimmed at the scene boundary.
          checkEnd(Number(tr.offset)||0,info.duration,tr.loop,flag,voice)
        }
        for(const [j,l] of (s.lines||[]).entries()){
          if(!l.audioId)continue
          guard()
          const flag=msg=>issues.push({i,line:j,panel:'lines',msg:'संवाद '+(j+1)+' • '+msg})
          if(l.voiceSrc==='tts'&&lineKey(l)!==l.voiceKey)flag('संवाद बदलने के बाद आवाज़ फिर बनाएँ')
          let buf
          try{buf=await S.audio(l.audioId,ctx)}catch{}
          guard()
          if(!buf||!Number.isFinite(buf.duration)||buf.duration<=0){flag('ऑडियो फ़ाइल नहीं खुली');continue}
          checkEnd(Number(l.start)||0,buf.duration,false,flag)
          if(Math.abs(buf.duration-l.dur)>.35)flag('असली ऑडियो की अवधि अलग')
          const quiet=MovieTools.silence(buf)
          if(quiet)flag(quiet)
          if(l.castId&&l.lip?.length){
            try{
              const msg=MovieTools.faceCheck(s,l,R,d.ratio,LS.detail(buf,l.audioId))
              if(msg)flag(msg)
            }catch{flag('लिप-सिंक जाँच अधूरी है। होंठों का समय जाँचें।')}
          }
        }
      }
      return issues
    },
    job(res,fps){return buildJob({res,fps,tts:false,timing:'editor',fit:false,chunkSec:60},R.sliceProject(doc))},
    record(group,res,prog,btn,signal,report){return exportWebM(R.sliceProject(doc,group.first,group.last),prog,btn,res,signal,report)}
  }
  return { film, open, stop, setMode, startWorkspace, takeWav, get projectId(){return pid}, get mode() { return mode; }, buildFromScript: p => buildFromScript(p), get doc() { return doc; } };
})();
