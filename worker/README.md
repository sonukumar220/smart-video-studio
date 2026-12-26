# ☁️ AI सर्वर (Cloudflare Worker)
`ai-proxy.js` — https://svs-ai.sonukumar220.workers.dev पर चलता है। Gemini key Worker के secret `GEMINI_KEY` में रहती है, वेबसाइट के कोड में नहीं।
- `GET /health` → `{ ok, gemini }`
- `POST /gemini/v1beta/models/<model>:generateContent` → Google Gemini (key सर्वर जोड़ता है)
सिर्फ़ `sonukumar220.github.io` से आने वाली रिक्वेस्ट मानी जाती हैं। आगे पेमेंट (Razorpay) के ऑर्डर/वेरिफ़िकेशन भी यहीं जुड़ेंगे।
