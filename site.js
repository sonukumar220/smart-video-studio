// Smart Video Studio – site pages: लैंडिंग, डैशबोर्ड (साइड मेनू), टेम्पलेट, फ़ीचर/गाइड, मदद/रिपोर्ट, ट्रैश, 404, AI सहायक, लाइव प्रीव्यू।
// All words are our own Hindi; every picture is drawn by our own puppet.js / bgdesi.js (assets/prev/*.jpg + live canvases).
const Site = (() => {
  const C = SVSCore, P = SVSPreviews, REPO = 'sonukumar220/smart-video-studio';
  const $id = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = k => k==="volume"?"volume.jpg": `assets/prev/${k}.jpg`;
  const store = () => (typeof STORE !== 'undefined' ? STORE : C.makeStore(localStorage));
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- live canvas demos (only while visible; still frame when reduced motion) ----------
  const live = new Set(); let raf = 0, illusImg = null;
  function loadIllus() { if (illusImg) return; illusImg = new Image(); illusImg.src = 'examples/illus_aangan.jpg'; }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { e.target._vis = e.isIntersecting; if (e.isIntersecting) kick(); }), { rootMargin: '80px' }) : null;
  function demo(cv, key) {
    cv._key = key; cv._t0 = performance.now() / 1000 - Math.random() * 3; if (key === 'illus') loadIllus();
    frame(cv, 1.2); live.add(cv); if (io) io.observe(cv); else cv._vis = true; kick();
  }
  function frame(cv, t) {
    try { const x = cv.getContext('2d'); P.draw(x, cv._key, t, { images: { illus: illusImg && illusImg.complete && illusImg.naturalWidth ? illusImg : null } }); } catch (e) { console.warn(e); }
  }
  let last = 0;
  function loop(now) {
    raf = 0; let any = false;
    if (now - last > 50) { last = now; for (const cv of live) { if (!cv.isConnected) { live.delete(cv); io && io.unobserve(cv); continue; } if (cv._vis && !reduce() && !document.hidden) { frame(cv, now / 1000 - cv._t0); any = true; } } }
    else any = [...live].some(cv => cv._vis);
    if (any) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function mountDemos(root) { root.querySelectorAll('canvas[data-demo]').forEach(cv => { if (!cv._key) demo(cv, cv.dataset.demo); }); }
  const cvs = (key, w = 480, h = 270, label = '') => `<canvas data-demo="${key}" width="${w}" height="${h}" role="img" aria-label="${esc(label || 'हमारे कैरेक्टर का चलता नमूना')}" style="background:#2a2238 url(${img(key)}) center/cover"></canvas>`;

  // ---------- data ----------
  const FAQ = [
    ['क्या यह सच में मुफ़्त है?', 'हाँ, बेसिक स्टूडियो मुफ़्त है और वॉटरमार्क नहीं लगता। AI कामों के लिए रोज़ 10 मुफ़्त क्रेडिट मिलते हैं; ज़्यादा चाहिए तो 💎 Pro। हम मुफ़्त सेवाएँ जोड़ते हैं: Gemini का फ़्री टियर (स्क्रिप्ट), Pollinations (चित्र), Smart Awaaz/Edge-TTS (आवाज़) और GitHub Actions (MP4 रेंडर)। इन सेवाओं की अपनी रोज़ की सीमाएँ हैं — सीमा पूरी हो तो थोड़ी देर बाद फिर चलता है।'],
    ['क्या मुझे कोई key डालनी होगी?', 'AI स्क्रिप्ट, SEO और सहायक बिना key के भी AI सर्वर से चलते हैं (रोज़ 10 मुफ़्त क्रेडिट; लंबी स्क्रिप्ट के हर अध्याय पर 1 क्रेडिट)। चाहें तो ⚙️ सेटिंग में अपनी Gemini/Groq key डाल सकते हैं — वह सिर्फ़ आपके ब्राउज़र में रहती है और सीधे प्रदाता को जाती है। कैरेक्टर, बैकग्राउंड, एडिटर और रेंडर बिना key के भी चलते हैं।'],
    ['क्विक पपेट स्टूडियो क्या करता है?', 'आप एक लाइन का आइडिया लिखते हैं — AI स्क्रिप्ट लिखता है, हमारे प्रीसेट से कैरेक्टर चुने जाते हैं, हर सीन में बैकग्राउंड, कैमरा, भाव और डायलॉग लग जाते हैं। फिर तुरंत प्रीव्यू, फ़ोन में WebM, या सर्वर पर MP4।'],
    ['वीडियो कितना लंबा बन सकता है?', 'क्विक स्टूडियो में 30 सेकंड से 10 मिनट। एनीमेशन स्टूडियो (पूरा प्रोजेक्ट) में 5 घंटे तक — लंबी कहानी 5-5 मिनट के हिस्सों में लिखी जाती है।'],
    ['कौन-सी क्वालिटी मिलती है?', 'फ़ोन/ब्राउज़र में 480p, 720p, 1080p और 4K WebM (भारी क्वालिटी पुराने फ़ोन पर धीमी हो सकती है)। सर्वर रेंडर से 1080p या 4K MP4 (H.264 + AAC) + सबटाइटल फ़ाइल।'],
    ['क्या वॉटरमार्क लगता है?', 'नहीं। आपके वीडियो पर हमारा कोई निशान नहीं लगता।'],
    ['कैरेक्टर किसके हैं? कॉपीराइट?', 'सारे कैरेक्टर और बैकग्राउंड हमारे अपने कोड से बनते हैं (वेक्टर ड्रॉइंग), किसी और कार्टून से कॉपी नहीं। AI इलस्ट्रेशन मोड के चित्र Pollinations से बनते हैं — उनकी शर्तें भी देख लें। YouTube पर डालने से पहले अपनी कहानी और आवाज़ के अधिकार ज़रूर जाँचें।'],
    ['हिंदी आवाज़ कहाँ से आती है?', 'डिफ़ॉल्ट रूप से Smart Awaaz (smartawaaz.me) से, बैकअप में Edge-TTS। हर कैरेक्टर की अपनी आवाज़, पिच और रफ़्तार; बोलते समय मुँह (लिप-सिंक) अपने-आप हिलता है। चाहें तो अपनी MP3 भी डालें।'],
    ['क्या मोबाइल पर चलता है?', 'हाँ, यह पहले Android Chrome के लिए बना है — नीचे मेनू, बड़े बटन, उँगली से खींचना और दो उँगली से ज़ूम। कंप्यूटर पर बायाँ साइड मेनू मिलता है।'],
    ['मेरा काम कहाँ सेव होता है?', 'इसी ब्राउज़र में (localStorage और IndexedDB)। कोई अकाउंट नहीं, सर्वर पर कुछ नहीं जाता — सिर्फ़ जब आप खुद रेंडर फ़ाइल GitHub पर डालें। ब्राउज़र डेटा मिटाने से प्रोजेक्ट भी मिटेंगे, इसलिए .json बैकअप डाउनलोड करते रहें।'],
    ['MP4 कैसे बनता है?', 'रेंडर स्टेप में "रेंडर फ़ाइल" बनाएँ → GitHub के render-jobs फ़ोल्डर में अपलोड → GitHub Actions मुफ़्त में MP4 बनाकर Releases में डालता है। आम तौर पर कुछ मिनट लगते हैं।'],
    ['AI कभी-कभी अटक क्यों जाता है?', 'मुफ़्त सेवाओं की प्रति मिनट/प्रति दिन सीमा होती है। ऐप अपने-आप रुककर दोबारा कोशिश करता है। ज़्यादा देर अटके तो थोड़ी देर बाद "जहाँ रुका वहीं से आगे" दबाएँ।'],
    ['गलती मिले या नया फ़ीचर चाहिए तो?', '🆘 मदद पेज पर समस्या का प्रकार चुनकर लिखें — वह इसी फ़ोन में सेव होती है, और एक बटन से GitHub पर रिपोर्ट भी खोल सकते हैं।'],
  ];
  const FEAT = {
    animation: { t: '🎬 एनीमेशन स्टूडियो', tag: 'स्क्रिप्ट से पूरा एपिसोड — सीन, कैरेक्टर, टाइमलाइन, आवाज़ और रेंडर एक जगह।', pv: 'edit', cta: ['➕ नया प्रोजेक्ट', '#new'],
      ben: [['🧩', 'पूरा कंट्रोल', 'हर सीन में कैरेक्टर खींचें, एक्शन, भाव, कैमरा और ट्रांज़िशन चुनें।'], ['⏱️', 'टाइमलाइन', 'हर चीज़ का अपना ट्रैक, कीफ़्रेम, लॉक, अनडू/रीडू, वर्ज़न।'], ['🧺', '130+ सामान', 'फल, सब्ज़ी, बर्तन, चारपाई, लालटेन, साइकिल, बैलगाड़ी — कहानी में जो चाहिए, एक टैप में।'], ['🏞️', '40+ बैकग्राउंड', 'खेत, बाज़ार, स्टेशन, महल, घाट, बारिश, शादी… दिन/शाम/रात, सब 4K वेक्टर।'], ['📏', 'लंबे वीडियो', '5 घंटे तक — कहानी हिस्सों में लिखी जाती है।'], ['🆓', 'मुफ़्त 4K', 'GitHub पर MP4 रेंडर, बिना वॉटरमार्क।']],
      steps: ['➕ नया प्रोजेक्ट बनाएँ: नाम, प्रकार, लंबाई, आकार और आइडिया।', '📝 "AI से स्क्रिप्ट बनाएँ" या अपनी स्क्रिप्ट पेस्ट करें।', '🧑 कैरेक्टर स्टेप में रूप बदलें या "स्क्रिप्ट से पूरी कास्ट" दबाएँ।', '🎬 एडिटर में सीन सजाएँ, ▶ से देखें।', '🎙️ आवाज़ स्टेप में हर लाइन की आवाज़ बनाएँ।', '⬇️ रेंडर: फ़ोन में WebM या सर्वर पर MP4।'],
      faq: [['क्या बीच में छोड़कर बाद में चला सकते हैं?', 'हाँ, सब अपने-आप सेव होता है। फ़ोन का Back बटन भी काम करता है।'], ['क्या अपनी तस्वीर/आवाज़ डाल सकते हैं?', 'हाँ — मीडिया में इमेज और हर लाइन पर अपनी MP3।']] },
    quick: { t: '⚡ क्विक पपेट स्टूडियो', tag: 'एक लाइन लिखें, बाकी स्टूडियो करेगा — स्क्रिप्ट, कास्ट, सीन, कैमरा और प्रीव्यू।', pv: 'hero', cta: ['⚡ अभी बनाएँ', '#quick'],
      ben: [['✍️', 'एक लाइन काफ़ी', 'आइडिया से पूरी स्क्रिप्ट और डायलॉग।'], ['🎭', 'अपने-आप कास्ट', 'नाम और रूप से सही देसी कैरेक्टर।'], ['🎥', 'कैमरा व भाव', 'डायलॉग पर कट, ज़ूम, हर लाइन पर भाव।'], ['📐', 'हर आकार', '9:16, 16:9 और 1:1, 480p से 4K।']],
      steps: ['चाहें तो ⚙️ सेटिंग में अपनी Gemini/Groq key डालें; बिना key AI सर्वर के रोज़ 10 मुफ़्त क्रेडिट चलेंगे।', '⚡ क्विक स्टूडियो खोलें और आइडिया लिखें।', 'स्टाइल, लंबाई, आकार और क्वालिटी चुनें।', '"वीडियो बनाएँ" दबाएँ — 20-60 सेकंड में ड्राफ़्ट।', '▶ प्रीव्यू देखें, ⬇️ WebM लें या ☁️ MP4 रेंडर फ़ाइल।', 'चाहें तो "एडिटर में खोलें" से हर सीन बदलें।'],
      faq: [['आवाज़ अपने-आप आती है?', 'WebM बनाते समय "आवाज़ के साथ" चुनें, या सर्वर MP4 में आवाज़ अपने-आप बनती है।'], ['बना वीडियो कहाँ मिलेगा?', 'दाईं ओर "आपके वीडियो" सूची में, इसी फ़ोन में सेव।']] },
    characters: { t: '🧑 AI कैरेक्टर', tag: 'अपना देसी कैरेक्टर — चेहरा, बाल, कपड़े, रंग, आवाज़ — बिल्डर से या एक वाक्य लिखकर।', pv: 'chars', cta: ['🎬 स्टूडियो खोलें', '#new'],
      ben: [['🎨', 'बिल्डर', 'हर हिस्सा बदलें: बाल, मूँछ, पगड़ी, साड़ी, चश्मा।'], ['🤖', 'AI से', '"50 साल का किसान, सफ़ेद धोती" लिखें — कैरेक्टर तैयार।'], ['🐾', '30+ जानवर व भूत', 'बकरी, भैंस, हाथी, शेर, बंदर, तोता, मोर, मछली, साँप, कछुआ… और प्यारा भूत — सब चलते, बोलते, पलक झपकाते।'], ['🔍', '4K वेक्टर', 'किसी भी साइज़ पर साफ़ लाइनें।']],
      steps: ['प्रोजेक्ट खोलें → 🧑 कैरेक्टर स्टेप।', 'प्रीसेट चुनें या 🤖 में विवरण लिखें।', 'रंग, बाल, कपड़े बदलें।', 'आवाज़ चुनें और 🔈 से सुनें।', 'एडिटर में कैरेक्टर को सीन में खींचें।', 'एक्शन व भाव चुनें।'],
      faq: [['क्या एक कैरेक्टर कई प्रोजेक्ट में चलेगा?', 'अभी हर प्रोजेक्ट की अपनी कास्ट है; प्रोजेक्ट "⧉ कॉपी" करके दोबारा इस्तेमाल करें।']] },
    voice: { t: '🎙️ हिंदी आवाज़ व लिप-सिंक', tag: 'हर कैरेक्टर की अपनी हिंदी आवाज़, बोलते समय मुँह अपने-आप हिलता है।', pv: 'voice', cta: ['🎙️ आवाज़ बनाएँ', '#tool/voice'],
      ben: [['🟣', 'Smart Awaaz', 'हमारी अपनी आवाज़ साइट, हर ब्राउज़र में।'], ['⭐', 'भावपूर्ण आवाज़ें', 'खुशी, डर, गुस्सा जैसे अंदाज़ (रोज़ की सीमा)।'], ['👄', 'लिप-सिंक', 'आवाज़ से मुँह की शक्लें अपने-आप।'], ['📤', 'अपनी MP3', 'अपनी रिकॉर्डिंग भी डालें।']],
      steps: ['🧰 आवाज़ बनाएँ टूल या प्रोजेक्ट का 🎙️ स्टेप खोलें।', 'टेक्स्ट लिखें।', 'आवाज़ चुनें, पिच/रफ़्तार बदलें।', '🔈 सुनें।', '⬇️ MP3 डाउनलोड करें या सीन में लगाएँ।', 'सीन की लंबाई आवाज़ से अपने-आप मिलती है।'],
      faq: [['आवाज़ न बने तो?', 'इंटरनेट जाँचें, सामान्य आवाज़ चुनें, या ⚙️ सेटिंग में इंजन बदलें।']] },
    image: { t: '🖼️ AI इमेज', tag: 'कहानी के लिए चित्र — गाँव, जंगल, मंदिर — मुफ़्त Pollinations से।', pv: 'illus', cta: ['🖼️ इमेज बनाएँ', '#tool/image'],
      ben: [['🆓', 'बिना key', 'मुफ़्त, बस धीमा (लगभग 45 सेकंड में 1)।'], ['🎨', 'स्टाइल', 'देसी 2D, बच्चों की किताब, हॉरर।'], ['📐', 'आकार', '16:9, 9:16, 1:1।'], ['🎞️', 'सीन में', 'AI इलस्ट्रेशन मोड में धीमे ज़ूम के साथ।']],
      steps: ['🖼️ इमेज टूल खोलें।', 'चित्र का विवरण लिखें (हिंदी या English)।', 'स्टाइल और आकार चुनें।', '"बनाएँ" दबाएँ, थोड़ा इंतज़ार करें।', '⬇️ डाउनलोड करें।', 'चाहें तो एडिटर में बैकग्राउंड बनाएँ।'],
      faq: [['चित्र पर कोई लोगो?', 'मुफ़्त चित्र में कभी छोटा निशान आता है; एडिटर उसे नीचे से काट देता है।']] },
    photo: { t: '🖼️ 4K इमेज + 📸 फ़ोटो किरदार', tag: 'असली जैसी (फ़ोटो-रियल) मौलिक इमेज बनाएँ — अपनी Gemini key या मुफ़्त Pollinations — फिर 4K में बड़ी करके वीडियो में लगाएँ।', pv: 'illus', cta: ['🖼️ 4K इमेज बनाएँ', '#tool/img4k'],
      ben: [['📷', 'फ़ोटो-रियल', 'फ़ोटो-रियल, सिनेमैटिक या 3D फ़िल्म जैसा रेंडर — 2D नहीं।'], ['🔑', 'आपकी Gemini key', 'key पर जो इमेज मॉडल चले, वही अपने-आप; न चले तो मुफ़्त Pollinations।'], ['🔍', '4K', '3840×2160 या 2160×3840 में step-wise बड़ी + हल्का शार्पन (ईमानदार लेबल: "AI इमेज, 4K में बड़ी की गई")।'], ['🎞️', 'सीधे वीडियो में', 'एक टैप में सीन का बैकग्राउंड या बोलता फ़ोटो किरदार।']],
      steps: ['🖼️ 4K इमेज टूल खोलें।', 'हिंदी या English में लिखें क्या चाहिए।', 'किरदार या दृश्य, स्टाइल और आकार चुनें।', '"4K इमेज बनाएँ" दबाएँ (या अपनी फ़ोटो डालें)।', 'प्रोजेक्ट चुनें।', '"🏞️ बैकग्राउंड" या "📸 फ़ोटो किरदार" दबाएँ।'],
      faq: [['क्या यह असली 4K कैमरा फ़ोटो है?', 'नहीं — AI इमेज छोटी बनती है, फिर ब्राउज़र में 4K में बड़ी की जाती है। इसलिए लेबल पर "4K में बड़ी की गई" लिखा रहता है।'], ['किसकी फ़ोटो डाल सकते हैं?', 'अपनी या जिसकी इजाज़त हो उसकी। मशहूर/असली लोगों की नकली इमेज न बनाएँ।']] },
    seo: { t: '🔎 YouTube SEO लेखक', tag: 'वीडियो के लिए शीर्षक, विवरण, टैग और हैशटैग — हिंदी में, एक बटन से।', pv: 'kids', cta: ['🔎 SEO लिखें', '#tool/seo'],
      ben: [['🏷️', '5 शीर्षक', 'अलग-अलग अंदाज़ में, 70 अक्षर से कम।'], ['📝', 'विवरण', 'सार, सीख और टाइमस्टैम्प सुझाव।'], ['#️⃣', 'टैग', 'हिंदी व English दोनों।'], ['📋', 'कॉपी', 'हर हिस्सा एक टैप में कॉपी।']],
      steps: ['🔎 SEO लेखक खोलें।', 'वीडियो का विषय या कहानी लिखें (या प्रोजेक्ट चुनें)।', '"लिखें" दबाएँ।', 'शीर्षक चुनें, विवरण पढ़ें।', '📋 से कॉपी करें।', 'YouTube Studio में पेस्ट करें।'],
      faq: [['क्या यह व्यूज़ की गारंटी है?', 'नहीं। यह अच्छा शुरुआती ड्राफ़्ट देता है; कहानी और थंबनेल सबसे ज़रूरी हैं।']] },
    story: { t: '📖 कहानी लेखक', tag: 'एक आइडिया से पूरी मौलिक हिंदी कहानी — संवाद और सीख के साथ।', pv: 'bhakti', cta: ['📖 कहानी लिखें', '#tool/story'],
      ben: [['🧒', 'हर उम्र', 'बच्चे, परिवार, भक्ति, रहस्य।'], ['📏', 'लंबाई', '200 से 1500 शब्द।'], ['🎬', 'सीधे वीडियो', 'एक टैप में क्विक स्टूडियो में।'], ['⬇️', 'सेव', '.txt डाउनलोड।']],
      steps: ['📖 कहानी लेखक खोलें।', 'आइडिया लिखें।', 'प्रकार और लंबाई चुनें।', '"लिखें" दबाएँ।', 'कहानी पढ़ें, कॉपी या डाउनलोड करें।', '"इससे वीडियो" दबाएँ।'],
      faq: [['क्या कहानी मौलिक होगी?', 'AI को मौलिक कहानी लिखने को कहा जाता है, फिर भी डालने से पहले पढ़ लें।']] },
    thumb: { t: '🖌️ थंबनेल मेकर', tag: 'हमारे कैरेक्टर और बैकग्राउंड से 1280×720 थंबनेल, बड़े हिंदी अक्षरों के साथ।', pv: 'desi2d', cta: ['🖌️ थंबनेल बनाएँ', '#tool/thumb'],
      ben: [['🎭', 'कैरेक्टर', 'कोई भी प्रीसेट, कोई भी भाव।'], ['🏞️', 'बैकग्राउंड', 'गाँव, रसोई, मंदिर, रात…'], ['🔤', 'मोटे अक्षर', 'रंग और आउटलाइन के साथ।'], ['⬇️', 'PNG', 'सीधे डाउनलोड।']],
      steps: ['🖌️ थंबनेल मेकर खोलें।', 'बैकग्राउंड चुनें।', '1-2 कैरेक्टर और उनके भाव चुनें।', 'शीर्षक लिखें, रंग चुनें।', 'प्रीव्यू देखें।', '⬇️ PNG डाउनलोड करें।'],
      faq: [['साइज़ क्या है?', '1280×720 — YouTube का सुझाया आकार।']] },
  };

  // ---------- drawer / sidebar ----------
  function setDrawer(open) {
    document.body.classList.toggle('side-open', open); $id('side-scrim').hidden = !open;
    $id('menu-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { const a = $id('side').querySelector('a'); a && a.focus(); }
  }
  function bindShell() {
    $id('menu-btn').onclick = () => setDrawer(!document.body.classList.contains('side-open'));
    $id('side-scrim').onclick = () => setDrawer(false);
    $id('side').addEventListener('click', e => { if (e.target.closest('a')) setDrawer(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { setDrawer(false); if (!$id('ai-box').hidden) toggleAI(false); } });
    $id('help-btn').onclick = () => go('help');
    // AI सहायक
    $id('ai-fab').onclick = () => toggleAI($id('ai-box').hidden);
    $id('ai-close').onclick = () => toggleAI(false);
    $id('ai-form').onsubmit = e => { e.preventDefault(); askAI(); };
    // gallery
    $id('gal-close').onclick = () => $id('gallery').close();
    $id('gallery').addEventListener('click', e => { if (e.target === $id('gallery')) $id('gallery').close(); });
    // dashboard ask
    $id('dash-ask').onsubmit = e => { e.preventDefault(); const v = $id('dash-idea').value.trim(); sessionStorage.setItem('svs_quick_prefill', JSON.stringify({ idea: v })); go('quick'); };
    // scroll links on landing
    document.addEventListener('click', e => { const b = e.target.closest('[data-scroll]'); if (b) { e.preventDefault(); const t = $id(b.dataset.scroll); t && t.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' }); } });
  }
  function markNav(page, args) {
    const key = ['tool','workbench'].includes(page) ? page+'/' + args[0] : page;
    $id('side').querySelectorAll('a[data-nav]').forEach(a => { const on = a.dataset.nav === key; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  // ---------- landing ----------
  function landing() {
    const el = $id('page-landing'); if (el.dataset.done) { mountDemos(el); return; } el.dataset.done = 1;
    const tools = [['chars', '🧑 अपने देसी कैरेक्टर', 'दादा, बहू, बच्चा, सब्ज़ीवाला, जानवर — बिल्डर से या एक वाक्य लिखकर।', 'characters'], ['bg', '🏞️ गाँव के बैकग्राउंड', 'गली, आँगन, खेत, मंदिर, स्कूल, रसोई, रात — हिलते पेड़ और धीमा कैमरा।', 'image'],
      ['voice', '🎙️ हिंदी आवाज़ + लिप-सिंक', 'हर कैरेक्टर की अपनी आवाज़; बोलते ही मुँह अपने-आप।', 'voice'], ['edit', '🎬 एडिटर व टाइमलाइन', 'खींचें, कीफ़्रेम, कैमरा, ट्रांज़िशन, अनडू — फ़ोन पर भी।', 'animation']];
    const ctrls = [['actions', '🚶 एक्शन', 'चलना, दौड़ना, बैठना, नमस्ते, हाथ हिलाना, इशारा, कूदना, काँपना — एक टैप में।'], ['expr', '😀 भाव + लिप-सिंक', 'खुश, उदास, गुस्सा, डर, हैरानी; हर डायलॉग लाइन का अपना भाव।'],
      ['props', '🐄 जानवर व सामान', 'गाय, कुत्ता, बिल्ली, ठेला, मटके, चूल्हा — सीन में पहले से सजे।'], ['hero', '📱 मोबाइल पर पूरा स्टूडियो', 'Android Chrome के लिए बना; कंप्यूटर पर भी उतना ही आसान।']];
    const styles = Object.entries(C.QSTYLES);
    el.innerHTML = `
    <header class="l-nav"><a class="l-brand" href="#landing"><span aria-hidden="true">🎬</span> Smart Video Studio</a>
      <nav aria-label="लैंडिंग मेनू"><button data-scroll="l-tools">टूल</button><button data-go="templates">टेम्पलेट</button><a href="pricing.html">💎 Pro कीमत</a><button data-scroll="l-faq">सवाल</button><button data-go="help">मदद</button></nav>
      <a class="l-open" href="#home">स्टूडियो खोलें →</a></header>
    <section class="l-hero">
      <div class="l-copy"><span class="badge">⚡ एक लाइन से हिंदी कार्टून</span>
        <h2>अपनी कहानी, अपने देसी कैरेक्टर — <em>मिनटों में कार्टून वीडियो</em></h2>
        <p>आइडिया लिखें; AI स्क्रिप्ट लिखेगा, कैरेक्टर बोलेंगे, कैमरा चलेगा। फ़ोन में प्रीव्यू, फिर 1080p/4K MP4 — मुफ़्त और बिना वॉटरमार्क। YouTube चैनल के लिए रोज़ हिंदी कहानी वीडियो बनाइए; ज़्यादा AI क्रेडिट चाहिए तो <a href="pricing.html">Pro प्लान ₹699/महीना से</a> है।</p>
        <div class="l-cta"><a class="btn-main" href="#quick">⚡ क्विक वीडियो बनाएँ</a><a class="btn-ghost" href="#home">🎬 पूरा स्टूडियो</a></div>
        <ul class="l-chips" aria-label="स्टाइल">${styles.map(([k, s]) => `<li><a href="#quick/${k}">${s.icon} ${esc(s.label)}</a></li>`).join('')}</ul></div>
      <div class="l-stage">${cvs('hero', 960, 540, 'हमारे तीन देसी कैरेक्टर बात करते हुए — चलता नमूना')}</div>
    </section>
    <section class="l-stats" aria-label="खास बातें">
      <div><b>₹0</b><span>बेसिक मुफ़्त · रोज़ 10 AI क्रेडिट · बिना वॉटरमार्क</span></div>
      <div><b>4K MP4</b><span>GitHub पर मुफ़्त सर्वर रेंडर, साथ में सबटाइटल</span></div>
      <div><b>100% हिंदी</b><span>मेनू, स्क्रिप्ट, आवाज़ और सबटाइटल — सब हिंदी में</span></div>
    </section>
    <section class="l-sec sv-showcase"><div><h2>अपनी कहानी की दुनिया चुनें</h2>
      <p>नई 3D लाइब्रेरी: 21 पात्र · 12 जानवर · 16 बैकग्राउंड · 20 बर्तन और फल-सब्ज़ियाँ · ${globalThis.SVSPalace?.list?.length??6} शाही चित्र पात्र · ${globalThis.SVSCollection?.sheets.animals.length??38} पशु-पक्षी और जीव · ${globalThis.SVSCollection?.sheets.props.length??156} सामान</p>
      <p>${Object.keys(SVSBg.KINDS).length} मूल वेक्टर स्थान को ${globalThis.SVSCollection?.frame.length??4} फ़्रेम और ${globalThis.SVSCollection?.air.length??10} माहौल में देखें।</p>
      <a class="l-open" href="#new">लाइब्रेरी से प्रोजेक्ट बनाएँ →</a></div>
      <div class="sv-samples">${['स्वर्ग सभा','ऋषि का आश्रम','रहस्यमयी गुफा','कमल सरोवर'].map((v,i)=>`<figure><canvas data-set-preview="${i}" width="400" height="225"></canvas><figcaption>${v}</figcaption></figure>`).join('')}</div>
    </section>
    <section class="l-sec"><h2>अपना स्टूडियो चुनें</h2>
      <div class="launch-grid">
        <a href="#workbench/actor"><img src="assets/prev/chars.jpg" alt=""><b>पात्र स्टूडियो</b><small>पात्र का रूप बनाएँ और PNG सेव करें</small></a>
        <a href="#workbench/stage"><img src="assets/prev/bg.jpg" alt=""><b>एनिमेशन स्टूडियो</b><small>सीन और टाइमलाइन खोलें</small></a>
        <a href="#workbench/story"><img src="assets/prev/voice.jpg" alt=""><b>संवाद से सीन</b><small>बिना AI कुंजी के कहानी बनाएँ</small></a>
      </div></section>
    <section id="l-tools" class="l-sec"><h2>कहानी से वीडियो तक — हर औज़ार एक जगह</h2><p class="l-sub">हर तस्वीर हमारे अपने कोड से बनी है — नीचे के नमूने अभी आपके ब्राउज़र में चल रहे हैं।</p>
      <div class="l-tools">${tools.map(([k, t, d, f]) => `<article class="l-tool">${cvs(k, 480, 270, t)}<h3>${t}</h3><p>${d}</p><a href="#f/${f}">और जानें →</a></article>`).join('')}</div></section>
    <section class="l-sec"><h2>🎛️ एनीमेशन कंट्रोल</h2><p class="l-sub">कैरेक्टर को जैसा चाहें वैसा चलाएँ — बिना ड्रॉइंग सीखे।</p>
      <div class="l-ctrl">${ctrls.map(([k, t, d]) => `<article>${cvs(k, 480, 270, t)}<div><h3>${t}</h3><p>${d}</p></div></article>`).join('')}</div></section>
    <section class="l-sec"><h2>🧰 और मुफ़्त टूल</h2>
      <div class="l-tags">${[['⚡ क्विक पपेट स्टूडियो', '#quick'], ['🎬 एनीमेशन स्टूडियो', '#new'], ['🖼️ 4K फ़ोटो-रियल इमेज', '#tool/img4k'], ['🖼️ AI इमेज', '#tool/image'], ['🎙️ हिंदी आवाज़', '#tool/voice'], ['📖 कहानी लेखक', '#tool/story'], ['🔎 SEO लेखक', '#tool/seo'], ['🖌️ थंबनेल मेकर', '#tool/thumb'], ['🎨 टेम्पलेट', '#templates'], ['📘 गाइड', '#guide']].map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}</div></section>
    <section id="l-faq" class="l-sec"><h2>❓ अक्सर पूछे जाने वाले सवाल</h2><div class="faq">${faqHTML(FAQ)}</div></section>
    <section class="l-final"><h2>पहला कार्टून आज ही बनाएँ</h2><p>कोई अकाउंट नहीं, कोई कार्ड नहीं। बस आइडिया लिखें — मुफ़्त में रोज़ 10 AI क्रेडिट। रोज़ YouTube वीडियो के लिए ज़्यादा क्रेडिट चाहिए तो Pro देखें।</p><a class="btn-main" href="#quick">⚡ शुरू करें</a> <a class="btn-ghost" href="pricing.html">💎 Pro कीमत देखें</a></section>
    <footer class="l-foot"><div><b>स्टूडियो</b><a href="#quick">क्विक पपेट</a><a href="#new">एनीमेशन</a><a href="#templates">टेम्पलेट</a></div>
      <div><b>टूल</b><a href="#tool/seo">SEO लेखक</a><a href="#tool/story">कहानी लेखक</a><a href="#tool/thumb">थंबनेल</a></div>
      <div><b>मदद</b><a href="pricing.html">💎 Pro कीमत</a><a href="#guide">कैसे चलाएँ</a><a href="#help">रिपोर्ट भेजें</a><a href="https://github.com/${REPO}" target="_blank" rel="noopener">GitHub ↗</a></div>
      <p>© 2026 Smart Video Studio · आवाज़: <a href="https://smartawaaz.me/" target="_blank" rel="noopener">smartawaaz.me</a></p></footer>`;
    if(globalThis.SVSCollection) el.querySelectorAll('[data-set-preview]').forEach(canvas=>{
      const [key,role]=[['heavens',10],['hermitage',14],['cavern',15],['lotus',13]][+canvas.dataset.setPreview];
      const x=canvas.getContext('2d'), actor=SVSCollection.human(role*40+3);
      SVSBg.draw(x,key,400,225,.8);
      SVSPuppet.draw(x,actor.rig,{x:200,y:205,h:155,style:'volume',action:actor.action,expr:actor.expr,lt:.5});
    });
    mountDemos(el);
  }
  const faqHTML = list => list.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');

  // ---------- dashboard ----------
  function renderDash() {
    const st = $id('dash-studios'); if (!st) return;
    if (!st.dataset.done) {
      st.dataset.done = 1;
      st.innerHTML = [['edit', '🎬 एनीमेशन स्टूडियो', 'स्क्रिप्ट → कैरेक्टर → एडिटर → आवाज़ → रेंडर', '#new', 'पूरा कंट्रोल'], ['hero', '⚡ क्विक पपेट स्टूडियो', 'एक लाइन से पूरा वीडियो', '#quick', 'नया'],
        ['horror', '🌙 हॉरर स्टूडियो', 'रहस्य, रात, कोहरा — डरावनी कहानी', '#quick/horror', 'स्टाइल'], ['illus', '🖼️ AI इलस्ट्रेशन स्टूडियो', 'हर सीन के पीछे AI चित्र', '#quick/illus', 'स्टाइल']]
        .map(([k, t, d, h, tag]) => `<a class="studio" href="${h}"><img src="${img(k)}" alt="" loading="lazy" width="640" height="360"><span class="tag">${tag}</span><b>${t}</b><small>${d}</small></a>`).join('');
      $id('dash-tools').innerHTML = [['🔎', 'SEO लेखक', 'शीर्षक, विवरण, टैग', '#tool/seo', 'नया'], ['📖', 'कहानी लेखक', 'आइडिया से कहानी', '#tool/story', 'नया'], ['🖌️', 'थंबनेल मेकर', '1280×720 PNG', '#tool/thumb', 'नया'],
        ['🖼️', '4K इमेज', 'फ़ोटो-रियल, बोलता किरदार', '#tool/img4k', 'नया'], ['🖼️', 'AI इमेज', 'मुफ़्त चित्र', '#tool/image'], ['🎙️', 'AI आवाज़', 'हिंदी आवाज़ MP3', '#tool/voice'], ['🎨', 'टेम्पलेट', '6 स्टाइल', '#templates'],
        ['📘', 'कैसे चलाएँ', '5 मिनट गाइड', '#guide'], ['🎞️', 'बने वीडियो', 'GitHub Releases ↗', `https://github.com/${REPO}/releases`]]
        .map(([i, t, d, h, n]) => `<a class="tool-card" href="${h}"${h.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}><span class="ti" aria-hidden="true">${i}</span><b>${t}${n ? ` <em>${n}</em>` : ''}</b><small>${d}</small></a>`).join('');
    }
    const v = store().videos().slice(0, 4), el = $id('dash-videos');
    el.innerHTML = v.length ? v.map(x => `<a class="card mini" href="#quick"><b>${esc(x.title)}</b><small>${esc((C.QSTYLES[x.style] || {}).label || '')} · ${x.seconds || ''} सेकंड · ${esc(x.ratio || '')}</small></a>`).join('')
      : '<p class="hint">अभी कोई क्विक वीडियो नहीं — ऊपर आइडिया लिखकर ⚡ बनाएँ।</p>';
  }

  // ---------- templates ----------
  const SAMPLES = { volume: ["रानी और बोलता हुआ मोर", "जादुई गाँव का रहस्य"], desi2d: ['सब्ज़ीवाले और बहू की मोल-भाव वाली मज़ेदार नोक-झोंक', 'गाँव में पहली बार ट्रैक्टर आया', 'दादा जी की चालाक बकरी'],
    '25d': ['माँ के हाथ की रोटी और शहर गया बेटा', 'दो दोस्तों का मेला', 'किसान और ईमानदार बैल'], horror: ['पुराने कुएँ से रात को आती घंटी की आवाज़', 'बंद हवेली की जलती लालटेन', 'खेत का बोलता बिजूका'],
    illus: ['राजा और बुद्धिमान नाई', 'नदी किनारे का जादुई पेड़', 'बूढ़ी अम्मा की सोने की सुई'], kids: ['लालची कुत्ता और रोटी', 'चींटी और टिड्डा', 'छोटू ने पेड़ लगाया'], bhakti: ['भक्त प्रह्लाद की अटूट भक्ति', 'शबरी के मीठे बेर', 'गाँव के मंदिर की दीपावली'] };
  function templates() {
    const el = $id('page-templates'); if (el.dataset.done) return; el.dataset.done = 1;
    el.innerHTML = `<div class="pg-head"><h2>🎨 टेम्पलेट</h2><p class="hint">कोई स्टाइल चुनें → "बनाएँ" दबाते ही क्विक स्टूडियो उसी स्टाइल में खुलेगा। "नमूना देखें" में चलता उदाहरण और आइडिया।</p></div>
      <div class="tpl-grid">${Object.entries(C.QSTYLES).map(([k, s]) => `<article class="tpl-card"><img src="${img(k)}" alt="${esc(s.label)} स्टाइल का नमूना — हमारे कैरेक्टर" loading="lazy" width="640" height="360">
        <h3>${s.icon} ${esc(s.label)}</h3><p>${esc(s.desc)}</p><div class="row"><a class="btn-main sm" href="#quick/${k}">⚡ बनाएँ</a><button class="btn-ghost sm" data-gal="${k}">👀 नमूना देखें</button></div></article>`).join('')}
        <article class="tpl-card more"><div class="tpl-more" aria-hidden="true">✚</div><h3>अपना स्टाइल</h3><p>एनीमेशन स्टूडियो के कैरेक्टर बिल्डर में अपने रंग, कपड़े और आवाज़ से बिल्कुल नया रूप बनाएँ।</p><a class="btn-ghost sm" href="#new">🎬 स्टूडियो खोलें</a></article></div>`;
    el.querySelectorAll('[data-gal]').forEach(b => b.onclick = () => gallery(b.dataset.gal));
  }
  function gallery(k) {
    const s = C.QSTYLES[k]; $id('gal-title').textContent = s.icon + ' ' + s.label + ' — नमूना';
    $id('gal-body').innerHTML = `${cvs(k, 960, 540, s.label + ' स्टाइल का चलता नमूना')}<p class="hint">${esc(s.desc)}</p><b>इन आइडिया से शुरू करें:</b><div class="gal-ideas">${SAMPLES[k].map(i => `<button data-idea="${esc(i)}">✨ ${esc(i)}</button>`).join('')}</div>
      <a class="btn-main" href="#quick/${k}">⚡ ${esc(s.label)} में बनाएँ</a>`;
    $id('gal-body').querySelectorAll('[data-idea]').forEach(b => b.onclick = () => { sessionStorage.setItem('svs_quick_prefill', JSON.stringify({ idea: b.dataset.idea, style: k })); $id('gallery').close(); go('quick/' + k); });
    $id('gal-body').querySelector('a').onclick = () => $id('gallery').close();
    if ($id('gallery').showModal) $id('gallery').showModal(); else $id('gallery').setAttribute('open', '');
    mountDemos($id('gal-body'));
  }

  // ---------- feature / guide pages ----------
  function feature(k) {
    const f = FEAT[k] || FEAT.quick, el = $id('page-feature');
    $id('title').textContent = f.t;
    el.innerHTML = `<nav class="crumb" aria-label="ब्रेडक्रम्ब"><a href="#home">होम</a> › <a href="#templates">फ़ीचर</a> › <span>${esc(f.t.replace(/^\S+\s/, ''))}</span></nav>
      <div class="feat-hero"><h2>${f.t}</h2><p>${esc(f.tag)}</p>${cvs(f.pv, 960, 540, f.t)}<a class="btn-main" href="${f.cta[1]}">${f.cta[0]}</a></div>
      <h3 class="sec">✅ फ़ायदे</h3><div class="ben">${f.ben.map(([i, t, d]) => `<div><span aria-hidden="true">${i}</span><b>${esc(t)}</b><small>${esc(d)}</small></div>`).join('')}</div>
      <h3 class="sec">🪜 कैसे इस्तेमाल करें</h3><ol class="steps">${f.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <h3 class="sec">❓ सवाल-जवाब</h3><div class="faq">${faqHTML(f.faq)}</div>
      <div class="card">कुछ समझ नहीं आया? <a href="#help">🆘 मदद पेज</a> पर लिखें या नीचे 💬 AI सहायक से पूछें।</div>
      <h3 class="sec">और फ़ीचर</h3><div class="l-tags">${Object.entries(FEAT).filter(([x]) => x !== k).map(([x, v]) => `<a href="#f/${x}">${v.t}</a>`).join('')}</div>`;
    mountDemos(el);
  }

  // ---------- help / report ----------
  const ISSUES = [['prop', 'प्रॉप / सामान'], ['char-editor', 'कैरेक्टर एडिटर'], ['ai-char', 'AI कैरेक्टर'], ['download', 'डाउनलोड / रेंडर'], ['timeline', 'टाइमलाइन'], ['ai-image', 'AI इमेज'], ['ai-voice', 'AI आवाज़'], ['quick', 'क्विक पपेट स्टूडियो'], ['other', 'अन्य']];
  const RK = 'svs_reports_v1';
  function help() {
    const el = $id('page-help');
    const saved = JSON.parse(localStorage.getItem(RK) || '[]');
    el.innerHTML = `<div class="help-grid"><div class="help-side"><div class="help-art" aria-hidden="true">${cvs('voice', 480, 270)}</div><h2>🆘 मदद व रिपोर्ट</h2>
      <p>कुछ अटका, गलत दिखा या नया फ़ीचर चाहिए? बताइए। रिपोर्ट पहले इसी फ़ोन में सेव होती है; "GitHub पर भेजें" से आप उसे सार्वजनिक GitHub इश्यू के रूप में खुद भेज सकते हैं (GitHub अकाउंट चाहिए)।</p>
      <p class="hint">पहले देखें: <a href="#guide">📘 कैसे चलाएँ</a> · <a href="#landing" data-scrollto="l-faq">❓ सवाल</a> · <a href="#settings">⚙️ सेटिंग</a></p></div>
      <form id="rep-form" class="card rep"><h3>रिपोर्ट भेजें</h3>
        <label>समस्या का प्रकार<select id="rep-type" required><option value="">— चुनें —</option>${ISSUES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
        <label>संपर्क (वैकल्पिक — GitHub पर सबको दिखेगा)<input id="rep-contact" placeholder="ईमेल या GitHub नाम" autocomplete="off"></label>
        <label>आपका संदेश<textarea id="rep-msg" rows="5" required placeholder="क्या किया, क्या होना चाहिए था, क्या हुआ? फ़ोन/ब्राउज़र का नाम भी लिखें।"></textarea></label>
        <label class="chk"><input type="checkbox" id="rep-tech" checked> ब्राउज़र की जानकारी जोड़ें (मदद में आसानी)</label>
        <div class="row"><button class="primary" type="submit">💾 रिपोर्ट सेव करें</button><button type="button" id="rep-gh" class="btn-ghost">🐙 GitHub पर भेजें ↗</button></div>
        <p id="rep-msg-out" class="hint" role="status"></p></form></div>
      <h3 class="sec">💾 सेव रिपोर्ट (${saved.length})</h3><div id="rep-list">${saved.length ? saved.map((r, i) => `<div class="card"><b>${esc((ISSUES.find(x => x[0] === r.type) || [0, r.type])[1])}</b> <small>${new Date(r.at).toLocaleString('hi-IN')}</small><p>${esc(r.msg)}</p><div class="row"><a class="btn-ghost sm" target="_blank" rel="noopener" href="${ghUrl(r)}">🐙 GitHub पर भेजें ↗</a><button class="sm" data-rdel="${i}">🗑️ हटाएँ</button></div></div>`).join('') : '<p class="hint">अभी कोई रिपोर्ट नहीं।</p>'}</div>`;
    const read = () => ({ type: $id('rep-type').value, contact: $id('rep-contact').value.trim(), msg: $id('rep-msg').value.trim(), tech: $id('rep-tech').checked ? navigator.userAgent.slice(0, 160) + ' · ' + innerWidth + '×' + innerHeight : '', at: Date.now() });
    const valid = r => { if (!r.type) { $id('rep-msg-out').textContent = '⚠️ समस्या का प्रकार चुनें'; $id('rep-type').focus(); return false; } if (r.msg.length < 5) { $id('rep-msg-out').textContent = '⚠️ संदेश थोड़ा और लिखें'; $id('rep-msg').focus(); return false; } return true; };
    $id('rep-form').onsubmit = e => { e.preventDefault(); const r = read(); if (!valid(r)) return; const l = JSON.parse(localStorage.getItem(RK) || '[]'); l.unshift(r); localStorage.setItem(RK, JSON.stringify(l.slice(0, 50))); help(); $id('rep-msg-out').textContent = '✅ सेव हो गई। GitHub पर भेजना हो तो सूची में "GitHub पर भेजें" दबाएँ।'; };
    $id('rep-gh').onclick = () => { const r = read(); if (!valid(r)) return; window.open(ghUrl(r), '_blank', 'noopener'); };
    el.querySelectorAll('[data-rdel]').forEach(b => b.onclick = () => { const l = JSON.parse(localStorage.getItem(RK) || '[]'); l.splice(+b.dataset.rdel, 1); localStorage.setItem(RK, JSON.stringify(l)); help(); });
    el.querySelector('[data-scrollto]').onclick = e => { e.preventDefault(); go('landing'); setTimeout(() => { const t = $id('l-faq'); t && t.scrollIntoView(); }, 60); };
    mountDemos(el);
  }
  function ghUrl(r) {
    const label = (ISSUES.find(x => x[0] === r.type) || [0, r.type])[1];
    const body = `**प्रकार:** ${label}\n\n**संदेश:**\n${r.msg}\n\n${r.contact ? '**संपर्क:** ' + r.contact + '\n\n' : ''}${r.tech ? '**ब्राउज़र:** ' + r.tech : ''}`;
    return `https://github.com/${REPO}/issues/new?title=${encodeURIComponent('[' + label + '] ' + r.msg.slice(0, 60))}&body=${encodeURIComponent(body)}`;
  }

  // ---------- trash ----------
  let sweeping = false;
  function trash() {
    const S = store();
    // 30 दिन से पुरानी चीज़ें: पहले IndexedDB (doc + versions + सिर्फ़ उसी प्रोजेक्ट के assets)
    // मिटाएँ, फिर ट्रैश सूची से हटाएँ — असफल हो तो सूची में रहेंगी ताकि फिर कोशिश हो सके।
    const cut = Date.now() - 30 * 864e5, expired = S.trash().filter(e => Date.parse(e.deletedAt) < cut);
    if (expired.length && !sweeping) {
      sweeping = true;
      const ids = expired.filter(e => e.kind === 'project').map(e => e.id);
      (ids.length ? SVSStore.delProjects(ids) : Promise.resolve())
        .then(() => { S.sweep(30); sweeping = false; if (document.body.dataset.page === 'trash') trash(); })
        .catch(() => { sweeping = false; });
    }
    const gone = new Set(expired.map(e => e.kind + ':' + e.id + ':' + e.deletedAt));
    const l = S.trash().filter(e => !gone.has(e.kind + ':' + e.id + ':' + e.deletedAt)), el = $id('page-trash');
    el.innerHTML = `<h2>🗑️ ट्रैश</h2><p class="hint">हटाए गए प्रोजेक्ट और क्विक वीडियो यहाँ 30 दिन रहते हैं, फिर अपने-आप मिट जाते हैं।</p>
      ${l.length ? `<button id="tr-empty" class="btn-ghost sm">🧹 ट्रैश खाली करें (${l.length})</button>` : ''}
      <div>${l.length ? l.map(e => `<div class="card"><b>${e.kind === 'project' ? '📁' : '⚡'} ${esc(e.title || 'बिना नाम')}</b><small> · ${e.kind === 'project' ? 'प्रोजेक्ट' : 'क्विक वीडियो'} · हटाया: ${new Date(e.deletedAt).toLocaleDateString('hi-IN')}</small>
        <div class="row"><button class="primary-s" data-res="${esc(e.id)}">↩️ वापस लाएँ</button><button data-pur="${esc(e.id)}">❌ हमेशा के लिए मिटाएँ</button></div></div>`).join('') : '<p class="hint">ट्रैश खाली है 🎉</p>'}</div>`;
    el.querySelectorAll('[data-res]').forEach(b => b.onclick = () => { const e = S.restore(b.dataset.res); if (e && e.kind === 'project') putP(e.item); trash(); });
    // हमेशा के लिए मिटाना = IndexedDB doc/versions/assets भी मिटें; वह असफल हो तो
    // ट्रैश की एंट्री रहने दें (फिर कोशिश हो सके), चुपचाप orphan न छोड़ें।
    el.querySelectorAll('[data-pur]').forEach(b => b.onclick = async () => { if (!confirm('हमेशा के लिए मिटाएँ? यह वापस नहीं आएगा।')) return; const e = S.trash().find(x => x.id === b.dataset.pur); b.disabled = true;
      try { if (e && e.kind === 'project') await SVSStore.delProjects([e.id]); } catch (_) { b.disabled = false; return alert('मिटाया नहीं गया — फ़ोन की स्टोरेज में दिक्कत है। फिर कोशिश करें।'); }
      S.purge(b.dataset.pur); trash(); });
    const em = $id('tr-empty'); if (em) em.onclick = async () => { if (!confirm('ट्रैश की सारी चीज़ें हमेशा के लिए मिटाएँ?')) return; const ids = S.trash().filter(e => e.kind === 'project').map(e => e.id); em.disabled = true;
      try { if (ids.length) await SVSStore.delProjects(ids); } catch (_) { em.disabled = false; return alert('ट्रैश खाली नहीं हुआ — फ़ोन की स्टोरेज में दिक्कत है। फिर कोशिश करें।'); }
      S.emptyTrash(); trash(); };
  }

  // ---------- 404 ----------
  let cd = 0;
  function notfound(path) {
    clearInterval(cd); const el = $id('page-notfound'); let n = 10;
    el.innerHTML = `<div class="nf"><div class="nf-art">${cvs('horror', 640, 360, 'डरा हुआ बच्चा और प्यारा भूत')}</div><h2>404 — यह पेज कहीं खो गया 👻</h2>
      <p>"<code>${esc(path)}</code>" नाम का कोई पेज नहीं है। शायद लिंक पुराना है या टाइप में गलती है।</p>
      <p class="hint" role="status"><span id="nf-n">${n}</span> सेकंड में डैशबोर्ड पर ले चलेंगे… <button id="nf-stop" class="btn-ghost sm">रुकें</button></p>
      <div class="row"><a class="btn-main" href="#home">🏠 डैशबोर्ड</a><a class="btn-ghost" href="#quick">⚡ क्विक स्टूडियो</a><a class="btn-ghost" href="#help">🆘 मदद</a></div></div>`;
    cd = setInterval(() => { if (document.body.dataset.page !== 'notfound') return clearInterval(cd); n--; const s = $id('nf-n'); if (s) s.textContent = n; if (n <= 0) { clearInterval(cd); go('home'); } }, 1000);
    $id('nf-stop').onclick = () => { clearInterval(cd); $id('nf-stop').parentElement.textContent = 'ठीक है, यहीं रुके हैं।'; };
    mountDemos(el);
  }

  // ---------- AI सहायक ----------
  const AK = 'svs_assistant_v1';
  const hist = () => JSON.parse(sessionStorage.getItem(AK) || '[]');
  function drawLog() {
    const l = hist(), el = $id('ai-log');
    el.innerHTML = (l.length ? '' : '<div class="msg a">नमस्ते! मैं इस स्टूडियो का AI सहायक हूँ। कहानी का आइडिया, डायलॉग, या "वीडियो कैसे बनाऊँ" — कुछ भी पूछें।</div>') +
      l.map(m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${esc(m.text)}${m.link && /^#[\w/-]+$/.test(m.link) ? ` <a href="${m.link}">खोलें →</a>` : ''}</div>`).join('');
    el.scrollTop = el.scrollHeight;
  }
  function toggleAI(open) { $id('ai-box').hidden = !open; $id('ai-fab').setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) { drawLog(); $id('ai-in').focus(); } }
  async function askAI() {
    const inp = $id('ai-in'), msg = inp.value.trim(); if (!msg) return; inp.value = '';
    const l = hist(); l.push({ role: 'user', text: msg }); sessionStorage.setItem(AK, JSON.stringify(l)); drawLog();
    $id('ai-log').insertAdjacentHTML('beforeend', '<div class="msg a" id="ai-wait">⏳ सोच रहा हूँ…</div>');
    try { const r = await AI.json(C.assistantPrompt(l.slice(0, -1), msg), s => { const w = $id('ai-wait'); if (w) w.textContent = `⏳ मुफ़्त सीमा, ${s} सेकंड बाद फिर कोशिश…`; });
      l.push({ role: 'ai', text: String(r.reply || '…').slice(0, 2000), link: r.link || '' });
    } catch (e) { l.push({ role: 'ai', text: '❌ ' + (e.message || e) + (/key/.test(e.message || '') ? '' : ' — थोड़ी देर बाद फिर पूछें।'), link: /key|सेटिंग/.test(e.message || '') ? '#settings' : '' }); }
    sessionStorage.setItem(AK, JSON.stringify(l.slice(-20))); drawLog();
  }

  // ---------- page switch ----------
  function show(page, args) {
    markNav(page, args); setDrawer(false);
    $id('ai-fab').hidden = page === 'landing' && innerWidth < 600;
    if (page === 'landing') landing();
    else if (page === 'home') renderDash();
    else if (page === 'templates') templates();
    else if (page === 'feature') feature(args[0]);
    else if (page === 'help') help();
    else if (page === 'trash') trash();
    else if (page === 'notfound') notfound(args[0] || '');
    else if (page === 'quick' && typeof Quick !== 'undefined') Quick.show(args[0]);
    else if (page === 'tool' && typeof Tools !== 'undefined') Tools.show(args[0]);
    if (page !== 'notfound') clearInterval(cd);
    const pg = $id('page-' + page); if (pg) mountDemos(pg);
  }
  document.addEventListener('DOMContentLoaded', bindShell);
  return { show, renderDash, mountDemos, demo, FAQ, FEAT, gallery, esc };
})();
