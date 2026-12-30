// node tests/site.test.js — site pages: routing, क्विक वीडियो history + ट्रैश store, prompt → script → doc → render job, previews
const assert = require('assert'), path = require('path');
const C = require('../core.js'), PU = require('../puppet.js'), R = require('../render.js'); require('../bg.js'); require('../bgdesi.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };

// ---------- routing ----------
eq(C.resolve('', {}), { page: 'landing', args: [] }, 'first visit → landing');
eq(C.resolve('', { seen: true }).page, 'home', 'returning → dashboard');
eq(C.resolve('#home').page, 'home', 'home');
eq(C.resolve('#landing').page, 'landing', 'landing by hash');
eq(C.resolve('#quick'), { page: 'quick', args: [] }, 'quick');
eq(C.resolve('#quick/horror'), { page: 'quick', args: ['horror'] }, 'quick with style');
eq(C.resolve('#quick/nope').args, [], 'unknown style ignored');
eq(C.resolve('#templates').page, 'templates', 'templates');
eq(C.resolve('#tool/seo'), { page: 'tool', args: ['seo'] }, 'tool');
eq(C.resolve('#tool/xyz').page, 'notfound', 'bad tool → 404');
eq(C.resolve('#f/animation'), { page: 'feature', args: ['animation'] }, 'feature page');
eq(C.resolve('#f/abc').page, 'notfound', 'bad feature → 404');
eq(C.resolve('#p/abc123/voice'), { page: 'project', args: ['abc123', 'voice'] }, 'project step');
eq(C.resolve('#p').page, 'projects', '#p alone → projects');
eq(C.resolve('#help').page, 'help', 'help'); eq(C.resolve('#trash').page, 'trash', 'trash');
eq(C.resolve('#settings').page, 'settings', 'settings'); eq(C.resolve('#guide').page, 'guide', 'guide');
eq(C.resolve('#kuchh-bhi'), { page: 'notfound', args: ['kuchh-bhi'] }, 'unknown → 404 with path');
eq(C.resolve('#/home').page, 'home', 'tolerates #/');
eq(C.resolve('#' + encodeURIComponent('मदद')).page, 'notfound', 'hindi junk → 404');

// ---------- store ----------
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, _m: m }; };
let clock = Date.parse('2026-12-25T10:00:00Z');
const st = mem(), S = C.makeStore(st, { now: () => clock });
const v1 = S.add({ title: 'पहला', style: 'desi2d', projectId: 'p1' }); clock += 1000;
const v2 = S.add({ title: 'दूसरा', style: 'horror', projectId: 'p2' });
eq(S.videos().map(v => v.title), ['दूसरा', 'पहला'], 'newest first');
ok(S.get(v1.id).status === 'ready', 'default status');
S.update(v1.id, { seconds: 31 }); ok(S.get(v1.id).seconds === 31, 'update');
ok(S.trashVideo(v1.id) && S.videos().length === 1 && S.trash().length === 1 && S.trash()[0].kind === 'video', 'video → trash');
ok(!S.trashVideo('missing'), 'missing id');
S.trashProject({ id: 'p9', title: 'पुराना प्रोजेक्ट', script: null });
eq(S.trash().map(e => e.kind), ['project', 'video'], 'project in trash');
const r = S.restore(v1.id); ok(r && r.kind === 'video' && S.videos().length === 2 && S.trash().length === 1, 'restore video');
const rp = S.restore('p9'); ok(rp.kind === 'project' && rp.item.title === 'पुराना प्रोजेक्ट' && S.videos().length === 2, 'restore project returns item, not a video');
S.trashVideo(v2.id); ok(S.purge(v2.id) && S.trash().length === 0, 'purge');
S.trashVideo(v1.id); clock += 31 * 864e5; ok(S.sweep(30) === 1 && S.trash().length === 0, '30-day sweep');
S.add({ title: 'x' }); S.trashVideo(S.videos()[0].id); ok(S.emptyTrash() === 1, 'empty trash');
st.setItem('svs_quick_videos_v1', '{bad json'); eq(S.videos(), [], 'corrupt storage → empty');

// ---------- options ----------
eq(C.dims('1080', '16:9'), [1920, 1080], '1080 landscape'); eq(C.dims('4k', '9:16'), [2160, 3840], '4k vertical');
eq(C.dims('720', '1:1'), [720, 720], 'square'); eq(C.dims('480', '16:9'), [854, 480], '480p');
ok(C.plan(30).parts === 1 && C.plan(30).scenes >= 3 && C.plan(30).scenes <= 5, '30 s plan');
ok(C.plan(600).parts === 4 && C.plan(600).scenes > 20, '10 min in parts');
ok(C.plan(99999).seconds === 3600 && C.plan(1).seconds === 10, 'clamped');
ok(Object.keys(C.QSTYLES).length === 7 && ['desi2d', '25d', 'horror', 'illus', 'volume', 'kids', 'bhakti'].every(k => C.QSTYLES[k]), 'styles');

// ---------- prompts ----------
const o = { idea: 'लालची कुत्ता और रोटी', style: 'kids', seconds: 60, ratio: '9:16', quality: '1080' };
const qp = C.quickPrompt(o);
ok(qp.includes('लालची कुत्ता') && qp.includes('"scenes"') && qp.includes('60 सेकंड') && qp.includes('9:16'), 'quick prompt has idea, schema, length, ratio');
ok(C.quickPrompt({ ...o, idea: 'x'.repeat(5000) }).length < 5000, 'idea is capped');
ok(C.outlinePrompt({ ...o, seconds: 600 }).includes('ठीक 4 हिस्सों'), 'outline parts');
ok(C.partPrompt({ ...o, seconds: 600 }, { title: 'T', characters: [{ name: 'शेरू' }], parts: [{ title: 'a' }, { title: 'b' }] }, 1, 'पिछला').includes('पिछला'), 'part prompt carries previous scene');
ok(C.seoPrompt({ topic: 'भूत' }).includes('"tags"') && C.storyPrompt({ idea: 'बिल्ली' }).includes('"story"'), 'seo/story prompts');
ok(C.assistantPrompt([{ role: 'user', text: 'नमस्ते' }, { role: 'ai', text: 'जी' }], 'मदद').includes('यूज़र: नमस्ते'), 'assistant keeps history');

// ---------- AI answer → script → project → doc → job ----------
const raw = JSON.parse(JSON.stringify(require('./fixtures/quick-answer.json'))); // real gemini-3.1-flash-lite answer to C.quickPrompt
const NS = raw.scenes.length;
raw.scenes[1].dialogues.push({ speaker: 'मुन्नी', text: 'देखो शेरू!', emotion: 'happy' }, { speaker: 'छोटू', text: '' });
const sc = C.normalizeScript(raw, o);
ok(sc.parts.length === 1 && sc.parts[0].scenes.length === NS && NS >= 4, 'single-call answer → one part');
ok(sc.characters.some(c => c.name === 'मुन्नी'), 'speaker only in dialogue joins cast');
ok(sc.parts[0].scenes.every((s, i) => s.no === i + 1 && s.duration_sec >= 3 && s.duration_sec <= 60), 'scene numbers + clamp');
ok(sc.parts[0].scenes[1].dialogues.every(d => d.text), 'empty dialogue dropped');
assert.throws(() => C.normalizeScript({ scenes: [] }, o), /सीन/); n++;
const parted = C.normalizeScript({ title: 'लंबा', characters: ['रामू'], parts: [{ title: 'एक', scenes: raw.scenes.slice(0, 2) }, { title: 'दो', scenes: raw.scenes.slice(2) }] }, { ...o, seconds: 600 });
ok(parted.parts.length === 2 && parted.parts[1].scenes[0].no === 3, 'multi-part numbering continues');
const proj = C.scriptToProject(sc, o, Date.parse('2026-12-25T10:00:00Z'), 'pX');
ok(proj.id === 'pX' && proj.ratio === '9:16' && proj.charStyle === 'desi2d' && proj.step === 'editor' && proj.quick.quality === '1080' && proj.script === sc, 'project shape for editor');
for (const style of Object.keys(C.QSTYLES)) for (const ratio of ['16:9', '9:16', '1:1']) {
  const d = C.buildDoc(sc, { ...o, style, ratio }, { PU, R });
  ok(d.scenes.length === NS && d.ratio === ratio && d.charStyle === C.QSTYLES[style].charStyle, `doc ${style} ${ratio}`);
  ok(d.scenes.every(s => s.layers[0].kind === 'bg' && s.layers[0].proc && s.lines.length && s.dur >= s.lines.slice(-1)[0].start + s.lines.slice(-1)[0].dur), `bg + lines fit ${style}`);
  ok(d.scenes.every(s => s.layers.filter(l => l.kind === 'char').every(l => d.cast.some(c => c.id === l.castId))), `char layers point at cast ${style}`);
  if (style === 'horror') ok(d.scenes.every(s => /night|haunted/.test(s.layers[0].proc) && s.fx.fog), 'horror → night + fog');
  if (style === 'illus') ok(d.scenes.every(s => s.layers[0].kenburns && s.layers[0].illus), 'illus → ken burns bg');
}
const d = C.buildDoc(sc, o, { PU, R });
ok(d.cast.find(c => c.name === 'शेरू').rig.kind === 'dog', 'dog from name');
ok(Number.isInteger(d.cast.find(c => c.name === 'दादा जी').rig.gaonInk), 'painted village character for दादा');
ok(d.cast.every(c => c.voice && c.voice.name), 'every cast has a voice');
ok(d.scenes[0].layers.some(l => l.kind === 'text' && l.text === sc.title), 'title card on scene 1');
ok(d.scenes[1].trans.type !== 'none' && d.scenes[0].trans.type === 'none', 'transitions between scenes');
ok(d.scenes.some(s => s.lines.some(l => l.expr === 'happy')), 'line expressions kept');
ok(d.scenes[0].cam && d.scenes[0].cam.mode, 'camera from script');
const tot = C.docLength(d); ok(tot > 20 && tot < 200, 'length sane: ' + tot);
const job = C.toRenderJob(d, { quality: '480', title: 'टेस्ट', now: 0 });
ok(job.svsJob === 1 && job.settings.res === '1080' && job.settings.ratio === '9:16' && job.doc === d, 'job: 480 → server 1080');
ok(C.toRenderJob(d, { quality: '4k' }).settings.res === '4k', 'job 4k');
ok(/^svs-quick-\d{12}-4k\.json$/.test(C.jobName('x', '4k', Date.parse('2026-12-25T10:00:00Z'))), 'job file name');
// the doc draws with the same renderer the editor + server use
const { createCanvas } = require(path.join(__dirname, '../render-kit/node_modules/@napi-rs/canvas'));
const cv = createCanvas(360, 640), x = cv.getContext('2d'), starts = []; let acc = 0; d.scenes.forEach(s => { starts.push(acc); acc += R.sceneLength(s); });
const opt = { getImg: () => null, getName: L => L.name, getSpec: L => (d.cast.find(c => c.id === L.castId) || {}).rig, charStyle: d.charStyle };
const mk = (w, h) => createCanvas(w, h);
for (const T of [0.5, starts[1] + 0.2, acc - 0.1]) R.drawFrame(x, d.scenes, starts, T, opt, mk);
const px = x.getImageData(180, 400, 1, 1).data; ok(px[3] === 255 && px[0] + px[1] + px[2] > 30, 'frame drawn');

// ---------- previews (our own art) ----------
const PV = require('../previews.js');
ok(['desi2d', '25d', 'horror', 'illus', 'kids', 'bhakti', 'hero', 'chars', 'voice', 'edit', 'bg', 'actions', 'expr', 'props'].every(k => PV.SC[k]), 'all preview scenes');
const pc = createCanvas(160, 90); PV.draw(pc.getContext('2d'), 'actions', 5); PV.draw(pc.getContext('2d'), 'expr', 3); PV.draw(pc.getContext('2d'), 'illus', 1); ok(true, 'previews draw (incl. missing illus image)'); n--;
n++;
console.log(`✅ site.test.js: ${n} जाँच पास`);
