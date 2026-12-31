// node tests/audit-fixes.test.js — honesty/privacy regressions from the full-site audit
const assert = require('assert'), fs = require('fs'), path = require('path');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Upload-only TTS must never be silently converted to a server engine.
for (const f of ['app.js', 'quick.js', 'tools.js']) ok(!read(f).includes("=== 'upload' ? 'smart'"), f + ' respects upload-only');
// Pro is credits-only until other benefits are actually gated.
ok(!/4K MP4 रेंडर|प्राथमिकता वाला रेंडर|सारे प्रीमियम/.test(read('pricing.html')), 'pricing makes no ungated Pro claims');
ok(!read('pay.js').includes('सारे फ़ीचर'), 'pay card makes no ungated Pro claim');
// AI proxy: exact text models only, fail closed without credit store, expired restore rejected.
const w = read('worker/ai-proxy.js');
ok(w.includes(':generateContent$') && w.includes('!env.CREDITS'), 'proxy endpoint + KV fail-closed');
ok(w.includes('rec.until <= Date.now()'), 'expired Pro restore rejected');
ok(w.includes('!ALLOWED.includes(origin)'), 'proxy requires allowed origin');
// Corrupt settings must not crash AI helper; retries are status-aware.
ok(read('ai.js').includes('catch (e) { return {}; }'), 'corrupt settings guarded');
ok(read('ai.js').includes('retryable'), 'status-aware AI retries');
// Handsync example is exactly 15s with editor timing; corrupt hash/storage guards exist.
const hs = JSON.parse(read('examples/handsync-15s.json'));
ok(hs.settings.timing === 'editor' && hs.doc.scenes[0].dur === 15, 'handsync editor timing');
ok(hs.doc.scenes[0].lines.every((l, i) => l.start === i * 3.75 && l.dur === 3.75), 'handsync lines fill 15s');
ok(read('core.js').includes('catch (e) {} h = h.trim()'), 'malformed hash guarded');
ok(read('tts.js').includes('gripTrack') && read('render-kit/lib.mjs').includes('gripTrack'), 'grip track scales with scene');
// Drive-style defaults: continuous ducked music, no burned captions by default in village story maker.
ok(read('render-kit/lib.mjs').includes('sidechaincompress') && read('render-kit/lib.mjs').includes('cumStart'), 'continuous ducked music bed');
ok(read('gaon-studio.js').includes('Drive जैसा') && read('gaon-studio.js').includes('if(subs)caption'), 'gaon story maker Drive default, captions optional');
ok(read('core.js').includes("subtitles: o.style==='kids'"), 'village quick subtitles off by default');
console.log(`✅ audit-fixes.test.js: ${n} जाँच पास`);
