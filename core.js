// Smart Video Studio – site core (pure, node-testable): hash routing, video history + trash store,
// क्विक पपेट स्टूडियो options, Gemini prompts, script → project → editor doc → render job.
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;

  // ---------- routing ----------
  // '' → landing (first visit) or dashboard · #home · #projects · #new · #guide · #settings · #p/<id>/<step>
  // #quick[/<style>] · #templates · #f/<feature> · #tool/<image|img4k|voice|story|seo|thumb> · #help · #trash · #landing · anything else → 404
  const SIMPLE = ['landing', 'home', 'workbench', 'new', 'projects', 'guide', 'settings', 'quick', 'templates', 'help', 'trash'];
  const TOOLS = ['image', 'img4k', 'voice', 'story', 'seo', 'thumb'];
  const FEATURES = ['animation', 'quick', 'characters', 'voice', 'image', 'photo', 'seo', 'story', 'thumb'];
  function resolve(hash, state = {}) {
    let h = String(hash || '').replace(/^#\/?/, ''); try { h = decodeURIComponent(h); } catch (e) {} h = h.trim();
    if (!h) return { page: state.seen ? 'home' : 'landing', args: [] };
    const parts = h.split('/').filter(Boolean), head = parts[0];
    if (head === 'p') return parts[1] ? { page: 'project', args: [parts[1], parts[2] || ''] } : { page: 'projects', args: [] };
    if (head === 'tool') return TOOLS.includes(parts[1]) ? { page: 'tool', args: [parts[1]] } : { page: 'notfound', args: [h] };
    if (head === 'f') return FEATURES.includes(parts[1]) ? { page: 'feature', args: [parts[1]] } : { page: 'notfound', args: [h] };
    if (head === 'quick') return { page: 'quick', args: QSTYLES[parts[1]] ? [parts[1]] : [] };
    if (SIMPLE.includes(head)) return { page: head, args: parts.slice(1) };
    return { page: 'notfound', args: [h] };
  }

  // ---------- local store: quick-studio videos + trash (videos and projects) ----------
  function makeStore(storage, o = {}) {
    const VK = o.videosKey || 'svs_quick_videos_v1', TK = o.trashKey || 'svs_trash_v1', now = o.now || (() => Date.now());
    const rd = k => { try { const v = JSON.parse(storage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    const wr = (k, v) => storage.setItem(k, JSON.stringify(v));
    const uid = () => now().toString(36) + Math.random().toString(36).slice(2, 6);
    const S = {
      videos: () => rd(VK),
      get: id => rd(VK).find(v => v.id === id) || null,
      add(v) { const l = rd(VK), it = { id: v.id || uid(), created: new Date(now()).toISOString(), status: 'ready', ...v }; l.unshift(it); wr(VK, l.slice(0, 60)); return it; },
      update(id, patch) { const l = rd(VK), i = l.findIndex(v => v.id === id); if (i < 0) return null; l[i] = { ...l[i], ...patch }; wr(VK, l); return l[i]; },
      trash: () => rd(TK),
      trashVideo(id) { const l = rd(VK), v = l.find(x => x.id === id); if (!v) return false; wr(VK, l.filter(x => x.id !== id)); S._toTrash('video', v); return true; },
      trashProject(p) { if (!p) return false; S._toTrash('project', p); return true; },
      _toTrash(kind, item) { const t = rd(TK); t.unshift({ kind, id: item.id, title: item.title || '', item, deletedAt: new Date(now()).toISOString() }); wr(TK, t.slice(0, 100)); },
      restore(id) { const t = rd(TK), e = t.find(x => x.id === id); if (!e) return null; wr(TK, t.filter(x => x.id !== id));
        if (e.kind === 'video') { const l = rd(VK); l.unshift(e.item); wr(VK, l); } return e; },
      purge(id) { const t = rd(TK); wr(TK, t.filter(x => x.id !== id)); return t.length !== rd(TK).length; },
      emptyTrash() { const n = rd(TK).length; wr(TK, []); return n; },
      // entries older than `days` leave the trash for good
      sweep(days = 30) { const cut = now() - days * 864e5, t = rd(TK), keep = t.filter(x => Date.parse(x.deletedAt) >= cut); wr(TK, keep); return t.length - keep.length; },
    };
    return S;
  }

  // ---------- क्विक पपेट स्टूडियो options ----------
  const QSTYLES = {
    desi2d: { label: 'देसी 2D', icon: '🏡', charStyle: 'desi2d', type: 'cartoon', bg: 'desi_street', tone: 'गाँव की मज़ेदार हिंदी कार्टून कहानी, सरल बोलचाल, ढेर सारे डायलॉग, अंत में सीख', desc: 'TV-कार्टून जैसे सपाट रंग, मोटी लाइन, गाँव के पेंटेड बैकग्राउंड' },
    volume: { label: '3D कार्टून', icon: '🎬', charStyle: 'volume', type: 'cartoon', bg: 'village', tone: 'भावुक और मज़ेदार हिंदी कार्टून कहानी', desc: 'घूमते 3D पात्र, चेहरे के भाव और रोशनी' },
    '25d': { label: '2.5D', icon: '✨', charStyle: '25d', type: 'cartoon', bg: 'village', tone: 'परिवार के लिए भावुक और मज़ेदार हिंदी कार्टून कहानी', desc: 'सॉफ़्ट शेडिंग, बड़ी आँखें, असली अनुपात वाले कैरेक्टर' },
    horror: { label: 'हॉरर', icon: '🌙', charStyle: 'desi2d', type: 'cartoon', bg: 'desi_night', horror: true, tone: 'रहस्य और हल्का डर वाली हिंदी कहानी (बच्चों के लिए सुरक्षित, बिना खून-खराबे), रात, सन्नाटा, अंत में रहस्य खुले', desc: 'रात, कोहरा, टिमटिमाती रोशनी, रहस्य भरी कहानी' },
    illus: { label: 'AI इलस्ट्रेशन', icon: '🖼️', charStyle: 'desi2d', type: 'cartoon', bg: 'desi_aangan', illus: true, tone: 'चित्रकथा जैसी हिंदी कहानी, हर सीन का साफ़ दृश्य विवरण', desc: 'हर सीन के पीछे AI से बना चित्र (मुफ़्त, धीमा) + धीमा ज़ूम' },
    kids: { label: 'बच्चों की कहानी', icon: '🧸', charStyle: 'desi2d', type: 'cartoon', bg: 'desi_school', tone: 'छोटे बच्चों के लिए प्यारी नैतिक कहानी, बहुत सरल शब्द, जानवर या बच्चे मुख्य कैरेक्टर, अंत में साफ़ सीख', desc: 'छोटे बच्चों के लिए सरल शब्द, प्यारे कैरेक्टर और साफ़ सीख' },
    bhakti: { label: 'भक्ति कथा', icon: '🛕', charStyle: 'desi2d', type: 'bhakti', bg: 'desi_mandir', tone: 'श्रद्धा भाव वाली भक्ति/लोक कथा, शुद्ध और सम्मानजनक हिंदी, कथावाचक प्रमुख, देवी-देवताओं का चित्रण सम्मान से', desc: 'कथावाचक वाली श्रद्धा भरी कथा, मंदिर और गाँव के दृश्य' },
  };
  const DURATIONS = [[15, '15 सेकंड'], [30, '30 सेकंड'], [60, '60 सेकंड'], [120, '2 मिनट'], [180, '3 मिनट'], [300, '5 मिनट'], [600, '10 मिनट']];
  const RATIOS = [['9:16', '9:16 Shorts'], ['16:9', '16:9 YouTube'], ['1:1', '1:1 पोस्ट']];
  const QUALITY = { '480': [854, 480], '720': [1280, 720], '1080': [1920, 1080], '4k': [3840, 2160] };
  function dims(q, ratio) {
    const [w, h] = QUALITY[q] || QUALITY['720'];
    if (ratio === '9:16') return [h, w];
    if (ratio === '1:1') return [h, h];
    return [w, h];
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // long videos are written in parts (one Gemini call each) so free-tier answers never get cut off
  function plan(seconds) {
    const s = clamp(Math.round(+seconds || 30), 10, 3600), per = s <= 60 ? 8 : s <= 180 ? 12 : 18;
    const parts = s <= 180 ? 1 : Math.ceil(s / 150);
    const scenes = clamp(Math.round(s / per), 2, 200);
    return { seconds: s, parts, scenes, perPart: Math.ceil(scenes / parts), secPerScene: +(s / scenes).toFixed(1) };
  }

  // Regular editor projects: exact chapter windows up to 5 hours. Quick Studio remains short-form.
  function chapterPlan(seconds,partSeconds=300){
    const total=clamp(Math.round(Number(seconds)||60),1,18000),span=clamp(Math.round(Number(partSeconds)||300),60,600),parts=[];
    for(let at=0,i=0;at<total;at+=span,i++)parts.push({i,start:at,end:Math.min(total,at+span),seconds:Math.min(span,total-at)});
    return {seconds:total,parts};
  }

  // ---------- prompts (Gemini, JSON answers) ----------
  const SCENE_SCHEMA = `{"background":"जगह (हिंदी, जैसे: गाँव की गली, रसोई, खेत, मंदिर, स्कूल, रात का गाँव)","characters":["सीन में मौजूद नाम"],"emotion":"मुख्य भाव","camera":"wide/medium/close-up/dialogue/zoom-in/zoom-out/pan/shake","narration":"कथावाचक का हिंदी टेक्स्ट (छोटा, ज़रूरत न हो तो खाली)","dialogues":[{"speaker":"नाम","text":"हिंदी डायलॉग","emotion":"happy/sad/angry/scared/surprised/thinking/laugh/cry/shy/confused/smirk/sleepy/proud/neutral"}],"image_prompt":"English: setting and action for a picture, no text","props":["सीन में दिखने वाली 0–4 चीज़ें/जानवर, हिंदी शब्द (जैसे: आम, मटका, लालटेन, साइकिल, चारपाई, बकरी, तोता)"],"duration_sec":10}`;
  function quickPrompt(o) {
    const st = QSTYLES[o.style] || QSTYLES.desi2d, p = plan(o.seconds);
    return `तुम हिंदी कार्टून वीडियो के स्क्रिप्ट राइटर हो। अंदाज़: ${st.tone}।
आइडिया: """${String(o.idea || '').slice(0, 2000)}"""
कुल लंबाई ${p.seconds} सेकंड, लगभग ${p.scenes} सीन (हर सीन ~${p.secPerScene} सेकंड, बोला गया टेक्स्ट लगभग ${Math.round(p.seconds * 2.2)} शब्द)। आकार ${o.ratio || '16:9'}।
2 से 4 मुख्य कैरेक्टर रखो, पहला सीन दिलचस्प हुक से शुरू हो, आख़िरी सीन में अंत/सीख हो। कैरेक्टर के नाम देसी हों।
सिर्फ़ यह JSON लौटाओ:
{"title":"वीडियो का शीर्षक","characters":[{"name":"नाम","gender":"पुरुष/महिला/बच्चा/जानवर","age":"उम्र","look":"रूप-रंग और कपड़े (हिंदी में, जैसे: बूढ़े दादा, सफ़ेद धोती, चश्मा)"}],"scenes":[${SCENE_SCHEMA}]}`;
  }
  function outlinePrompt(o) {
    const st = QSTYLES[o.style] || QSTYLES.desi2d, p = plan(o.seconds);
    return `तुम हिंदी कार्टून वीडियो के स्क्रिप्ट राइटर हो। अंदाज़: ${st.tone}।
आइडिया: """${String(o.idea || '').slice(0, 2000)}"""
कुल लंबाई ${p.seconds} सेकंड। कहानी को ठीक ${p.parts} हिस्सों में बाँटो, शुरू से अंत तक जुड़ी, आख़िरी हिस्से में अंत/सीख। 2 से 5 कैरेक्टर, देसी नाम।
सिर्फ़ यह JSON लौटाओ:
{"title":"शीर्षक","characters":[{"name":"नाम","gender":"पुरुष/महिला/बच्चा/जानवर","age":"उम्र","look":"रूप-रंग, कपड़े"}],"parts":[{"title":"हिस्से का नाम","summary":"2-3 वाक्य"}]}`;
  }
  function partPrompt(o, outline, i, prevLast) {
    const st = QSTYLES[o.style] || QSTYLES.desi2d, p = plan(o.seconds), part = outline.parts[i] || {};
    return `हिंदी कार्टून "${outline.title}" (${st.tone})। कैरेक्टर: ${(outline.characters || []).map(c => c.name + ' – ' + (c.look || '')).join('; ')}
सभी हिस्से: ${(outline.parts || []).map((x, k) => (k + 1) + '. ' + x.title).join(' | ')}
${i ? 'पिछले हिस्से का आख़िरी सीन: ' + String(prevLast || '').slice(0, 300) : 'यह पहला हिस्सा है, दिलचस्प हुक से शुरू करो।'}
अब हिस्सा ${i + 1}/${outline.parts.length} "${part.title || ''}" लिखो: ${part.summary || ''}
लगभग ${p.perPart} सीन, हर सीन ~${p.secPerScene} सेकंड। सिर्फ़ यह JSON लौटाओ: {"scenes":[${SCENE_SCHEMA}]}`;
  }
  function seoPrompt(o) {
    return `तुम YouTube SEO विशेषज्ञ हो। वीडियो का विषय/कहानी: """${String(o.topic || '').slice(0, 3000)}"""
भाषा: ${o.lang || 'हिंदी'}। प्रकार: ${o.kind || 'हिंदी कार्टून कहानी'}। ईमानदार रहो — क्लिकबेट झूठ, नकली वादे या दूसरे चैनल/ब्रांड का नाम नहीं।
सिर्फ़ यह JSON लौटाओ: {"titles":["5 आकर्षक शीर्षक, 70 अक्षर से कम"],"description":"150-250 शब्द का विवरण: पहली 2 लाइन में मुख्य बात, फिर कहानी का सार, सीख, 3-5 टाइमस्टैम्प सुझाव (00:00 जैसे), अंत में सब्सक्राइब का विनम्र अनुरोध","tags":["15-25 टैग, हिंदी व English दोनों"],"hashtags":["3-5 #हैशटैग"]}`;
  }
  function storyPrompt(o) {
    return `तुम हिंदी कहानीकार हो। प्रकार: ${o.kind || 'बच्चों की नैतिक कहानी'}। लंबाई: लगभग ${o.words || 400} शब्द। दर्शक: ${o.audience || 'बच्चे और परिवार'}।
आइडिया: """${String(o.idea || '').slice(0, 2000)}"""
मौलिक कहानी लिखो (किसी मशहूर कार्टून/ब्रांड के कैरेक्टर नहीं), संवाद रखो, अंत में सीख।
सिर्फ़ यह JSON लौटाओ: {"title":"शीर्षक","story":"पूरी कहानी, पैराग्राफ़ \\n\\n से अलग","moral":"एक लाइन की सीख","characters":["नाम"]}`;
  }
  function assistantPrompt(history, msg) {
    const h = (history || []).slice(-8).map(m => (m.role === 'user' ? 'यूज़र: ' : 'सहायक: ') + String(m.text).slice(0, 600)).join('\n');
    return `तुम "Smart Video Studio" वेबसाइट के हिंदी AI सहायक हो। यह मुफ़्त हिंदी कार्टून स्टूडियो है: क्विक पपेट स्टूडियो (एक लाइन आइडिया से वीडियो), एनीमेशन स्टूडियो (स्क्रिप्ट → कैरेक्टर → एडिटर → आवाज़ → रेंडर), इमेज, आवाज़ (smartawaaz.me), कहानी लेखक, SEO लेखक, थंबनेल मेकर, टेम्पलेट, मदद। Gemini key ⚙️ सेटिंग में डलती है, सिर्फ़ उसी ब्राउज़र में रहती है। MP4 (1080p/4K) GitHub Actions पर मुफ़्त बनता है, फ़ोन में WebM।
छोटा, सरल, सच्चा जवाब दो (ज़्यादा से ज़्यादा 6 लाइन)। जो पता न हो वह मत गढ़ो। कहानी/डायलॉग/आइडिया माँगे तो लिखकर दो। किसी पेज पर भेजना हो तो link में "#quick", "#templates", "#tool/seo" जैसा hash दो।
${h ? 'अब तक की बात:\n' + h + '\n' : ''}यूज़र: ${String(msg || '').slice(0, 1500)}
सिर्फ़ यह JSON लौटाओ: {"reply":"हिंदी जवाब","link":"#... या खाली"}`;
  }

  // ---------- AI answer → project script (same shape the existing editor reads) ----------
  const str = (v, n = 400) => String(v ?? '').trim().slice(0, n);
  function normScene(s, i, o) {
    s = s || {};
    const per = plan(o.seconds).secPerScene;
    const dialogues = (Array.isArray(s.dialogues) ? s.dialogues : []).map(d => ({ speaker: str(d && d.speaker, 40) || 'कथावाचक', text: str(d && d.text, 500), emotion: str(d && d.emotion, 20) })).filter(d => d.text).slice(0, 12);
    return { no: i + 1, background: str(s.background, 80) || (QSTYLES[o.style] || {}).label || 'गाँव', characters: (Array.isArray(s.characters) ? s.characters : []).map(x => str(x, 40)).filter(Boolean).slice(0, 4),
      emotion: str(s.emotion, 30), camera: str(s.camera, 30), narration: str(s.narration, 600), dialogues, image_prompt: str(s.image_prompt, 400), props: (Array.isArray(s.props) ? s.props : []).map(x => str(x, 30)).filter(Boolean).slice(0, 6),
      duration_sec: clamp(Math.round(+s.duration_sec || per), 3, 60) };
  }
  function normalizeScript(raw, o) {
    raw = raw || {};
    const chars = (Array.isArray(raw.characters) ? raw.characters : []).map(c => typeof c === 'string' ? { name: str(c, 40) } : { name: str(c.name, 40), gender: str(c.gender, 20), age: str(c.age, 20), look: str(c.look, 200) }).filter(c => c.name).slice(0, 6);
    let parts = Array.isArray(raw.parts) && raw.parts.some(p => Array.isArray(p.scenes)) ? raw.parts : [{ title: str(raw.title, 80) || 'कहानी', summary: '', scenes: raw.scenes || [] }];
    let no = 0;
    parts = parts.map(p => ({ title: str(p.title, 80), summary: str(p.summary, 300), scenes: (p.scenes || []).map(s => normScene(s, no++, o)) })).filter(p => p.scenes.length);
    if (!parts.length) throw new Error('AI ने कोई सीन नहीं लिखा — दोबारा कोशिश करें या आइडिया थोड़ा साफ़ लिखें');
    // characters named only in dialogues join the cast
    const names = new Set(chars.map(c => c.name));
    parts.forEach(p => p.scenes.forEach(s => [...s.characters, ...s.dialogues.map(d => d.speaker)].forEach(n => { if (n && !names.has(n) && !/कथावाचक|सूत्रधार|narrator/i.test(n) && names.size < 8) { names.add(n); chars.push({ name: n }); } })));
    return { title: str(raw.title, 120) || str(o.idea, 60) || 'मेरा वीडियो', characters: chars, backgrounds: [], parts };
  }
  function scriptToProject(script, o, now = Date.now(), id) {
    const st = QSTYLES[o.style] || QSTYLES.desi2d;
    return { id: id || now.toString(36), title: script.title, type: st.type, minutes: +(plan(o.seconds).seconds / 60).toFixed(2), ratio: o.ratio || '16:9', idea: str(o.idea, 2000),
      audience: o.style === 'kids' ? 'बच्चे' : 'परिवार', status: 'स्क्रिप्ट तैयार', created: new Date(now).toISOString(), script, charStyle: st.charStyle, step: 'editor',
      quick: { style: o.style, seconds: plan(o.seconds).seconds, quality: o.quality || '720', model: o.model || 'gemini' } };
  }

  // ---------- script → editor doc (cast from our presets, camera, expressions, transitions) ----------
  const DESI = { dada: 'desi_dada', dadi: 'desi_dadi', mahila: 'desi_bahu', ladka: 'desi_bachcha', kisan: 'desi_ladka', dukandar: 'desi_sabziwala' };
  const TOPS = ['#eaa41c', '#3fae5c', '#8fd0ec', '#e2574c', '#9c6ade', '#f2d24b', '#4f8fd8'];
  const EMO = [[/डर|भय|scared|डरावन|घबरा/i, 'scared'], [/खुश|हँस|हंस|मज़ा|मजा|happy|joy|ख़ुशी|खुशी/i, 'happy'], [/दुख|उदास|रो|sad/i, 'sad'], [/गुस्स|क्रोध|angry|नाराज़/i, 'angry'], [/हैरान|चौंक|आश्चर्य|surpris/i, 'surprised']];
  const emoOf = t => (EMO.find(([re]) => re.test(t || '')) || [0, 'neutral'])[1];
  const EXPR_OK = ['happy', 'sad', 'angry', 'scared', 'surprised', 'neutral', 'thinking', 'laugh', 'cry', 'shy', 'confused', 'smirk', 'sleepy', 'proud'];
  function castSpec(PU, c, style, i) {
    const look = [c.look, c.gender, c.age].filter(Boolean).join(' ');
    let sp = PU.autoSpec(c.name, look);
    if (style === 'desi2d' && sp.kind === 'human' && !sp.horror) {
      // Painted village characters (gaon-studio sheets) only — old procedural
      // puppet looks were removed from defaults at Sonu's request.
      const PAINTED = { dada: [12, 1], dadi: [4], mahila: [2, 5, 13], ladka: [10], ladki: [11], kisan: [6, 0, 3], masterji: [7], dukandar: [8] };
      const pool = PAINTED[sp.preset] || (sp.body === 'child' ? [10, 11] : sp.body === 'elder' ? [12, 4, 1] : sp.fem ? [2, 5, 13] : [0, 3, 6]);
      const NAMED={'किशनलाल':0,'सरपंच':1,'गौरी':2,'मोहन':3,'दादी':4,'राधा':5,'किसान':6,'मास्टर जी':7,'सेठ जी':8,'डॉक्टर':9}; sp.gaonInk = NAMED[c.name] ?? pool[(PU.strHash(c.name) + i) % pool.length];
    }
    sp.voice = PU.defaultVoice(sp);
    return sp;
  }
  function buildDoc(script, o, deps) {
    const PU = deps.PU, R = deps.R, st = QSTYLES[o.style] || QSTYLES.desi2d, ratio = o.ratio || '16:9';
    const AUTO = deps.AUTO !== undefined ? deps.AUTO : (NODE ? require('./autoscene.js') : root.SVSAuto); // 🐾 animals + 🧺 props from the scene's words
    let n = 0; const id = () => (deps.uid ? deps.uid() : 'q' + (++n));
    const sScale = ratio === '9:16' ? 0.36 : ratio === '1:1' ? 0.46 : 0.6, tScale = ratio === '9:16' ? 0.032 : ratio === '1:1' ? 0.04 : 0.05;
    const cast = script.characters.map((c, i) => { const rig = castSpec(PU, c, st.charStyle, i); return { id: id(), name: c.name, look: c.look || '', assetId: null, rig, voice: rig.voice }; });
    const castId = nm => { let c = cast.find(x => x.name === nm); if (!c) { const rig = castSpec(PU, { name: nm }, st.charStyle, cast.length); c = { id: id(), name: nm, look: '', assetId: null, rig, voice: rig.voice }; cast.push(c); } return c.id; };
    const TR = ['dissolve', 'fade', 'slide', 'wipe', 'zoom'];
    const all = script.parts.flatMap(p => p.scenes);
    const scenes = all.map((s, i) => {
      const txt = [s.background, s.emotion, s.image_prompt].join(' ');
      let proc = R.procFor(txt, st.charStyle === 'desi2d' ? 'desi2d' : '');
      if (st.horror && !/night|haunted|forest_night/.test(proc)) proc = st.charStyle === 'desi2d' ? 'desi_night' : 'night';
      const horror = !!st.horror || /डर|horror|भूत/i.test(s.emotion);
      const sc = { id: id(), name: 'सीन ' + (i + 1), dur: s.duration_sec, text: '', location: s.background, prompt: s.image_prompt || s.background, style: horror ? 'horror' : (o.style === 'kids' ? 'kids' : 'village'),
        fx: { dark: false, vignette: horror, flicker: horror && i % 2 === 1, fog: horror }, voice: null, music: null,
        cam: R.camFromScript(s.camera || (s.dialogues.length > 1 ? 'dialogue' : 'wide')), trans: i ? { type: TR[i % TR.length], dur: 0.6 } : { type: 'none', dur: 0.6 },
        layers: [{ id: id(), kind: 'bg', name: 'बैकग्राउंड', proc, prompt: s.image_prompt || s.background, start: 0, dur: s.duration_sec, locked: true, kenburns: !!st.illus, illus: !!st.illus, keys: [] }] };
      const names = [...s.characters]; s.dialogues.forEach(d => { if (!names.includes(d.speaker) && !/कथावाचक|सूत्रधार|narrator/i.test(d.speaker)) names.push(d.speaker); });
      const expr = emoOf(s.emotion + ' ' + s.narration);
      names.slice(0, 4).forEach((nm, k, arr) => {
        const x = (k + 1) / (arr.length + 1);
        sc.layers.push({ id: id(), kind: 'char', castId: castId(nm), name: nm, start: 0, dur: s.duration_sec, action: k === 0 && i === 0 && arr.length === 1 ? 'walk' : 'idle', expr, flip: k >= arr.length / 2,
          fadeIn: 0, fadeOut: 0, locked: false, hidden: false, keys: k === 0 && i === 0 && arr.length === 1 ? [{ t: 0, x: 0.15, y: 0.95, s: sScale }, { t: Math.min(3, s.duration_sec * 0.5), x, y: 0.95, s: sScale }] : [{ t: 0, x, y: 0.95, s: sScale }] });
      });
      if (AUTO) AUTO.decorate(sc, s, { uid: id, ratio, cast, castId, charLayer: (cid, nm, x) => ({ id: id(), kind: 'char', castId: cid, name: nm, start: 0, dur: s.duration_sec, action: 'idle', expr: 'neutral', flip: x > 0.5, fadeIn: 0, fadeOut: 0, locked: false, hidden: false, keys: [{ t: 0, x, y: 0.95, s: sScale }] }) });
      if (i === 0) sc.layers.push({ id: id(), kind: 'text', name: 'टाइटल', text: script.title, start: 0, dur: Math.min(2.5, s.duration_sec), action: 'none', fadeIn: 0.3, fadeOut: 0.5, color: '#ffe082', keys: [{ t: 0, x: 0.5, y: 0.16, s: tScale * 1.5 }] });
      sc.lines = [];
      if (s.narration) sc.lines.push({ id: id(), castId: null, speaker: 'कथावाचक', text: s.narration });
      s.dialogues.forEach(d => sc.lines.push({ id: id(), castId: names.includes(d.speaker) ? castId(d.speaker) : null, speaker: d.speaker, text: d.text, ...(EXPR_OK.includes(d.emotion) && d.emotion !== 'neutral' ? { expr: d.emotion } : {}) }));
      // estimated timing (Hindi ≈ 13 chars/s) until real voice exists
      let t = 0.4; sc.lines.forEach(l => { l.start = +t.toFixed(2); l.dur = +clamp(l.text.length / 13 + 0.4, 1.2, 15).toFixed(2); t += l.dur + 0.3; });
      const need = +(t + 0.4).toFixed(1); if (need > sc.dur) sc.dur = need;
      sc.layers.forEach(L => { if (L.kind !== 'text') L.dur = sc.dur; });
      return sc;
    });
    return { v: 1, ratio, cast, media: [], scenes, styleDefault: o.style === 'kids' ? 'kids' : 'village', charStyle: st.charStyle, subtitles: o.style==='kids', quick: { style: o.style } };
  }
  const docLength = doc => doc.scenes.reduce((a, s) => a + (+s.dur || 0), 0);
  function toRenderJob(doc, o = {}) {
    const res = o.quality === '4k' ? '4k' : '1080'; // server renders 1080p or 4K; 480/720 → 1080 (smaller files can be re-encoded later)
    return { svsJob: 1, title: o.title || 'क्विक वीडियो', created: new Date(o.now || Date.now()).toISOString(), settings: { res, fps: 30, tts: o.tts !== false, ttsEngine: o.ttsEngine || 'smart', ratio: doc.ratio, subtitles: doc.subtitles !== false }, doc, assets: o.assets || {} };
  }
  const jobName = (title, q, now = Date.now()) => 'svs-quick-' + new Date(now).toISOString().replace(/\D/g, '').slice(0, 12) + '-' + (q === '4k' ? '4k' : '1080') + '.json';

  const C = { resolve, SIMPLE, TOOLS, FEATURES, makeStore, QSTYLES, DURATIONS, RATIOS, QUALITY, dims, plan, chapterPlan, quickPrompt, outlinePrompt, partPrompt, seoPrompt, storyPrompt, assistantPrompt,
    normalizeScript, scriptToProject, buildDoc, castSpec, docLength, toRenderJob, jobName, emoOf };
  if (NODE) module.exports = C; else root.SVSCore = C;
})(this);
