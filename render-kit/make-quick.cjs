// Builds examples/quick-test.json: ~20 s क्विक पपेट स्टूडियो टेस्ट — real Gemini answer (tests/fixtures/quick-answer.json) → core.js script → doc → render job
const fs = require('fs'), path = require('path');
const C = require('../core.js'), PU = require('../puppet.js'), R = require('../render.js'); require('../bg.js'); require('../bgdesi.js');
const raw = require('../tests/fixtures/quick-answer.json');
const o = { idea: 'लालची कुत्ता शेरू', style: 'desi2d', seconds: 30, ratio: '16:9', quality: '1080' };
const doc = C.buildDoc(C.normalizeScript(raw, o), o, { PU, R });
const keep = []; let t = 0; for (const s of doc.scenes) { if (t >= 18) break; keep.push(s); t += s.dur; }
doc.scenes = keep;
const job = C.toRenderJob(doc, { quality: '1080', title: 'टेस्ट क्लिप – क्विक पपेट स्टूडियो', now: Date.parse('2026-12-25T10:30:00Z') });
fs.writeFileSync(path.join(__dirname, '../examples/quick-test.json'), JSON.stringify(job));
console.log('examples/quick-test.json', keep.length, 'सीन, ~', t.toFixed(1), 's');
