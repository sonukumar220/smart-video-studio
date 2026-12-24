# 🎙️ आवाज़ सर्वर (मुफ़्त Cloudflare Worker) — फ़ोन से 5 मिनट में

> ℹ️ ज़्यादातर लोगों को यह **नहीं** चाहिए: डिफ़ॉल्ट आवाज़ इंजन 🟣 **Smart Awaaz** (smartawaaz.me) हर ब्राउज़र में बिना सेटअप चलता है।
> यह Worker सिर्फ़ तब बनाएँ जब ⚙️ सेटिंग में 🔷 Edge-TTS इंजन चुनना हो, या Smart Awaaz बंद होने पर पक्का बैकअप चाहिए।

वेबसाइट एडिटर में 🎙️ दबाने पर हर डायलॉग की हिंदी आवाज़ (Microsoft Edge-TTS, मुफ़्त, बिना key) बनती है।
Microsoft यह आवाज़ सिर्फ़ **Microsoft Edge ब्राउज़र** को सीधे देता है। Chrome / Samsung Internet / फ़ोन के बाकी ब्राउज़र में
आवाज़ बनाने के लिए एक छोटा "रिले" चाहिए — यही `worker.js` है। यह आपके अपने मुफ़्त Cloudflare खाते में चलता है
(रोज़ 1 लाख रिक्वेस्ट तक मुफ़्त), कोई key या कार्ड नहीं चाहिए।

## फ़ोन से बनाना (बिना कंप्यूटर)
1. फ़ोन के ब्राउज़र में खोलें: <https://dash.cloudflare.com/sign-up> → ईमेल + पासवर्ड से मुफ़्त खाता बनाएँ (ईमेल वेरिफ़ाई करें)।
2. लॉगिन के बाद बाएँ मेनू (☰) → **Compute (Workers)** → **Workers & Pages** → **Create** → **Create Worker**
   (कहीं "Start with Hello World!" लिखा हो तो वही चुनें)।
3. नाम लिखें: `smart-video-studio-api` → **Deploy** दबाएँ।
4. अब **Edit code** दबाएँ। बाईं तरफ़ `worker.js` (या `index.js`) में जो भी कोड है, सब हटा दें।
5. इस पेज का कोड कॉपी करें: <https://raw.githubusercontent.com/sonukumar220/smart-video-studio/main/worker/worker.js>
   (पेज खोलें → लंबा दबाकर "सब चुनें" → कॉपी) और एडिटर में पेस्ट करें।
6. ऊपर दाएँ **Deploy** दबाएँ। अब आपका पता कुछ ऐसा होगा:
   `https://smart-video-studio-api.<आपका-नाम>.workers.dev`
7. जाँच: यह पता खोलें — `https://smart-video-studio-api.<आपका-नाम>.workers.dev/api/health` → `{"ok":true,...}` दिखना चाहिए।

## वेबसाइट में जोड़ना
1. Smart Video Studio → ⚙️ **सेटिंग** → **🎙️ आवाज़ सर्वर** में ऊपर वाला पता डालें (आख़िर में `/api/...` नहीं, बस `.workers.dev` तक)।
2. **🔈 आवाज़ जाँचें** दबाएँ → "नमस्ते! …" सुनाई देना चाहिए → **सेव करें**।
3. प्रोजेक्ट → 4 🎙️ **आवाज़** → "सब लाइनों की आवाज़ बनाएँ"। हर कैरेक्टर की अपनी आवाज़ (🎨 बिल्डर में चुनें),
   सीन की लंबाई आवाज़ के हिसाब से अपने-आप सेट, और मुँह आवाज़ के साथ चलता है।

## ध्यान दें
- यह Worker सिर्फ़ `https://sonukumar220.github.io` वेबसाइट से आने वाली रिक्वेस्ट को जवाब देता है। अपनी कॉपी किसी और पते पर चलाएँ तो
  `worker.js` की लाइन `const ORIGINS = [...]` में अपना पता जोड़ें।
- `/api/tts` के लिए कुछ और सेट नहीं करना। `/api/chat` और `/api/image` (वैकल्पिक) के लिए Worker → Settings → Bindings में
  **Workers AI** बाइंडिंग `AI` नाम से जोड़ें, और चाहें तो Variables में `OPENROUTER_KEY` (Secret)।
- Microsoft कभी-कभी यह मुफ़्त सेवा बदलता है। आवाज़ बंद हो जाए तो GitHub से नया `worker.js` फिर से पेस्ट करके Deploy करें।
- कंप्यूटर से: `npm i -g wrangler && wrangler login && cd worker && wrangler deploy`।
- बिना Worker के: Microsoft Edge ब्राउज़र में वेबसाइट खोलें, या smartawaaz.me से MP3 बनाकर हर लाइन/सीन में डालें।
