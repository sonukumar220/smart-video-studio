# ☁️ AI सर्वर (Cloudflare Workers)

इस फ़ोल्डर में दो अलग Worker हैं — इन्हें एक ही deploy न समझें:

## 1. `ai-proxy.js` — वेबसाइट का AI + क्रेडिट + Pro पेमेंट सर्वर
- अपेक्षित पता: https://svs-ai.sonukumar220.workers.dev
- Secrets: `GEMINI_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
- KV binding: `CREDITS` (क्रेडिट, Pro रिकॉर्ड और पेमेंट रिकॉर्ड के लिए अनिवार्य; इसके बिना Gemini proxy बंद रहता है)
- `GET /health`, `GET /credits`, `POST /gemini/v1beta/models/<allowed-model>:generateContent`
- `POST /pay/order`, `POST /pay/verify`, `POST /pay/restore`, `GET /pay/config`
- सिर्फ़ अनुमत website origin से रिक्वेस्ट मानी जाती हैं।
- ⚠️ GitHub Pages पर push करने से यह Worker deploy नहीं होता; Cloudflare पर अलग से deploy करना पड़ता है।
- ⚠️ KV read-then-write क्रेडिट गिनती समानांतर रिक्वेस्ट में पूरी तरह atomic नहीं है; मज़बूत सीमा के लिए Durable Object/rate-limit अगला कदम है। पेमेंट ID अकेले restore का रहस्य नहीं है — भविष्य में अतिरिक्त receipt secret जोड़ें।

## 2. `worker.js` — वैकल्पिक chat/image/TTS relay
- `wrangler.toml` इसी को `smart-video-studio-api` नाम से deploy करता है और Workers AI binding माँगता है।
- वैकल्पिक secrets: `OPENROUTER_API_KEY` आदि (कोड देखें)।
- यह `ai-proxy.js` का विकल्प नहीं है और वेबसाइट का डिफ़ॉल्ट AI/पेमेंट सर्वर नहीं है।
