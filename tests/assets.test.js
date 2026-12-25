// node tests/assets.test.js — 🧺 props library, 🐾 new animals, 🏞️ new backgrounds, 🤖 auto-cast/props, 4K render path
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { createCanvas } = require('../render-kit/node_modules/@napi-rs/canvas');
const PR = require('../props.js'), PU = require('../puppet.js'), R = require('../render.js'), BG = require('../bg.js'); require('../bgdesi.js'); require('../bgmore.js');
const AUTO = require('../autoscene.js'), C = require('../core.js'), CA = require('../charai.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const cv = createCanvas(320, 240), x = cv.getContext('2d');
const inked = (c, W, H) => { const d = c.getContext('2d').getImageData(0, 0, W, H).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && d[i] < 70 && d[i + 1] < 50 && d[i + 2] < 40) k++; return k; };

// ---------- props ----------
const keys = PR.keys();
ok(keys.length >= 100, 'at least 100 props (' + keys.length + ')');
Object.keys(PR.CATS).forEach(cat => ok(PR.byCat(cat).length >= 8, 'category ' + cat + ' has props'));
ok(['aam', 'kela', 'seb', 'angoor', 'tarbooz', 'papita', 'amrood', 'anar', 'nariyal', 'litchi', 'ananas'].every(k => PR.LIB[k] && PR.LIB[k].cat === 'fruit'), 'fruits');
ok(['aloo', 'pyaz', 'tamatar', 'baingan', 'gobhi', 'patta_gobhi', 'gajar', 'mooli', 'matar', 'bhindi', 'mirch', 'kaddu', 'lauki', 'palak', 'nimbu', 'lahsun', 'adrak'].every(k => PR.LIB[k] && PR.LIB[k].cat === 'veg'), 'vegetables');
ok(['matka', 'lota', 'thali', 'katori', 'gilas', 'kadhai', 'tawa', 'cooker', 'patila', 'belan_chakla', 'chulha', 'gas_stove', 'chammach', 'karchhi', 'ketli', 'chai_cup', 'balti', 'mug'].every(k => PR.LIB[k] && PR.LIB[k].cat === 'utensil'), 'utensils (बर्तन)');
ok(['charpai', 'kursi', 'mez', 'stool', 'lalten', 'diya', 'cycle', 'bailgadi', 'thela', 'tokri', 'bora', 'kitab', 'slate', 'basta', 'mobile', 'paise', 'sikke', 'gullak', 'ped', 'gamla', 'kuan', 'handpump', 'chhata', 'lathi', 'rassi', 'sandook', 'ghadi', 'table_pankha', 'tv', 'palang', 'aaina', 'jhadu'].every(k => PR.LIB[k]), 'story props');
keys.forEach(k => { const d = PR.LIB[k]; ok(d.hi && /[\u0900-\u097F]/.test(d.hi) && d.en && d.cat && d.w > 0 && d.s > 0, k + ' has Hindi label, size and category'); });
keys.forEach(k => [0, 1.7].forEach(t => [false, true].forEach(flip => { x.clearRect(0, 0, 320, 240); ok(PR.draw(x, k, 160, 230, 150, { t, flip, rot: flip ? 12 : 0, anim: flip ? 'bob' : '', alpha: 0.9 }) === true, k + ' draws'); })));
x.clearRect(0, 0, 320, 240); PR.draw(x, 'matka', 160, 230, 150, {}); ok(inked(cv, 320, 240) > 200, 'prop has ink outline');
ok(PR.draw(x, 'no-such-prop', 10, 10, 10) === false, 'unknown prop is ignored');
const b = PR.box('charpai'); ok(b.w > 1.5 && b.h === 1, 'box of a wide prop'); ok(PR.box('thela').h > 1, 'box includes parts above 100 units');
// resolution independence: same prop at 1080p and 4K → 4× the ink pixels (outline scales with the frame)
const c1 = createCanvas(1920, 1080), c4 = createCanvas(3840, 2160);
PR.draw(c1.getContext('2d'), 'sandook', 960, 900, 300, {}); PR.draw(c4.getContext('2d'), 'sandook', 1920, 1800, 600, {});
const r4 = inked(c4, 3840, 2160) / inked(c1, 1920, 1080); ok(r4 > 3.3 && r4 < 4.8, '4K outline scales with resolution (ink ratio ' + r4.toFixed(2) + ')');
// words → props
ok(JSON.stringify(PR.find('रामू आम के पेड़ के नीचे चारपाई पर बैठा, पास में मटका और लालटेन')) === JSON.stringify(['aam_ped', 'charpai', 'matka', 'lalten']), 'Hindi words → props');
ok(PR.find('she bought mangoes, a bucket and a bicycle').join() === 'aam,balti,cycle', 'English words → props');
ok(PR.find('पुरानी हवेली में सन्नाटा था').length === 0, 'no false props');
ok(PR.find('टमाटर, आलू और प्याज़ की सब्ज़ी').join() === 'tamatar,aloo,pyaz', 'specific vegetables beat the generic basket');
const L = PR.autoLayers('खेत में साइकिल और मटका', { dur: 6, ratio: '9:16', uid: () => 'u1' });
ok(L.length === 2 && L.every(l => l.kind === 'prop' && l.dur === 6 && l.keys[0].s < 0.2 && l.id === 'u1') && L[0].keys[0].x !== L[1].keys[0].x, 'auto prop layers (9:16 scaled, at the sides)');

// ---------- animals ----------
const NEW = ['bakri', 'bhains', 'ghoda', 'gadha', 'hathi', 'bandar', 'sher', 'baagh', 'lomdi', 'khargosh', 'hiran', 'bhalu', 'murgi', 'murga', 'tota', 'kauwa', 'chidiya', 'batakh', 'mor', 'machhli', 'saanp', 'mendhak', 'chuha', 'oont', 'suar', 'bhed', 'kachhua', 'bail'];
ok(NEW.every(k => PU.KINDS[k] && PU.PRESETS[k] && PU.EXTRA[k]), 'new animal kinds registered (' + NEW.length + ')');
ok(Object.keys(PU.KINDS).length >= 5 + 26, 'KINDS grew');
NEW.forEach(k => { const bx = PU.box(PU.fromPreset(k)); ok(bx.w > 0.1 && bx.h > 0.1, k + ' box'); });
const acts = Object.keys(PU.ACTIONS);
[...NEW, 'bhediya'].forEach(k => ['desi2d', '25d'].forEach(style => acts.forEach(a => ['neutral', 'happy', 'scared'].forEach(ex => PU.draw(x, PU.fromPreset(k), { x: 160, y: 230, h: 200, action: a, lt: 1.37, expr: ex, talking: a === 'talk', vis: a === 'talk' ? 'D' : 'X', style })))));
ok(true, 'every new animal × action × style × expression draws');
const words = { 'बकरी': 'bakri', 'भैंस': 'bhains', 'घोड़ा': 'ghoda', 'हाथी': 'hathi', 'बंदर': 'bandar', 'शेर': 'sher', 'लोमड़ी': 'lomdi', 'खरगोश': 'khargosh', 'मुर्गा': 'murga', 'मुर्गी': 'murgi', 'तोता': 'tota', 'कौआ': 'kauwa', 'मोर': 'mor', 'मछली': 'machhli', 'साँप': 'saanp', 'मेंढक': 'mendhak', 'ऊँट': 'oont', 'कछुआ': 'kachhua', 'भेड़िया': 'lomdi', 'elephant': 'hathi', 'monkey': 'bandar' };
Object.entries(words).forEach(([w, k]) => ok(PU.autoSpec(w).kind === k, 'autoSpec ' + w + ' → ' + k));
ok(PU.autoSpec('शेरू').kind === 'dog' && PU.autoSpec('राम सिंह').kind === 'human' && PU.autoSpec('पूजा').kind === 'human', 'names are not mistaken for animals');
ok(PU.autoSpec('भेड़िया').preset === 'bhediya' && PU.autoSpec('भेड़').kind === 'bhed', 'wolf vs sheep');
ok(PU.defaultVoice(PU.fromPreset('chuha')).pitch.startsWith('+') && PU.defaultVoice(PU.fromPreset('hathi')).pitch.startsWith('-'), 'animal voices: mouse high, elephant low');
ok(AUTO.animals('जंगल में शेर, लोमड़ी और कुत्ता').join() === 'sher,lomdi,kutta', 'animals in a text');
ok(AUTO.animals('the pirate went home').length === 0, 'English words match whole words only');
const ai = CA.applyAI(PU.fromPreset('kisan'), { kind: 'hathi', skin: 'स्लेटी' });
ok(ai.kind === 'hathi' && ai.outfit.accent === PU.PRESETS.hathi.outfit.accent, 'AI builder: switching to an animal uses its colours');
ok(CA.SCHEMA.includes('hathi') && CA.SCHEMA.includes('kachhua'), 'AI schema lists the animals');

// ---------- backgrounds ----------
const MORE = ['b_classroom', 'b_bazaar', 'b_temple', 'b_ghat', 'b_jungle', 'b_khet', 'b_khet_raat', 'b_city', 'b_station', 'b_hospital', 'b_police', 'b_mahal', 'b_pahad', 'b_beach', 'b_living', 'b_bedroom', 'b_aangan', 'b_dukaan', 'b_office', 'b_park', 'b_registan', 'b_barf', 'b_baarish', 'b_shaadi'];
ok(MORE.every(k => BG.SCENES[k] && BG.KINDS[k]), 'new backgrounds registered (' + BG.MORE.length + ')');
Object.keys(BG.KINDS).forEach(k => { ok(BG.CAT_OF[k] && BG.CATS[BG.CAT_OF[k]], k + ' has a picker category'); ['', 'evening', 'night'].forEach(tod => BG.draw(x, k, 320, 180, 3.3, { pan: 0.4, zoom: 1.1, tod })); });
ok(true, 'every background draws (day / evening / night, pan, zoom)');
const pk = { 'रेलवे स्टेशन': 'b_station', 'अस्पताल में': 'b_hospital', 'पुलिस थाना': 'b_police', 'राजा का दरबार': 'b_mahal', 'पहाड़ों पर': 'b_pahad', 'समुद्र किनारे': 'b_beach', 'गंगा घाट': 'b_ghat', 'रेगिस्तान': 'b_registan', 'बर्फ़ीली सर्दी': 'b_barf', 'बारिश में गाँव': 'b_baarish', 'शादी का पंडाल': 'b_shaadi', 'पार्क': 'b_park', 'दफ़्तर': 'b_office', 'बाज़ार': 'b_bazaar', 'शहर की सड़क': 'b_city', 'रात को खेत में': 'b_khet_raat', 'घना जंगल': 'b_jungle' };
Object.entries(pk).forEach(([w, k]) => ok(R.procFor(w) === k, 'place ' + w + ' → ' + k));
ok(R.procFor('पुरानी भूतिया हवेली') === 'haunted' && R.procFor('जीवन की सीख') === 'village' && R.procFor('पुरानी साइकिल') === 'village' && R.procFor('बीच में खड़ा था') === 'village', 'no false places');
ok(R.procFor('सब्ज़ी का ठेला', 'desi2d') === 'desi_street' && R.procFor('रेलवे स्टेशन', 'desi2d') === 'b_station', 'देसी 2D picker');

// ---------- render: prop layers ----------
const sc = { dur: 5, layers: [{ id: 'b', kind: 'bg', proc: 'b_khet', start: 0, dur: 5, keys: [] }, { id: 'p', kind: 'prop', prop: 'cycle', start: 0, dur: 5, flip: true, rot: 5, keys: [{ t: 0, x: 0.5, y: 0.95, s: 0.3 }] }], lines: [] };
const opt = { getImg: () => null, getName: () => '', getSpec: () => null, selected: 'p' };
R.drawScene(x, sc, 1, opt); ok(R.hitTest(x, sc, 1, 160, 200, () => null, () => null)?.id === 'p', 'prop layer is hit-testable');
const pb = R.layerBox(sc.layers[1], R.layerState(sc.layers[1], 1, 320, 240, 1.9, false), x, R.propBox(sc.layers[1])); ok(pb.w > pb.h, 'prop selection box uses the prop aspect');
const e1 = createCanvas(640, 360), e2 = createCanvas(640, 360); R.drawScene(e1.getContext('2d'), sc, 1, opt); R.drawScene(e2.getContext('2d'), { ...sc, layers: [sc.layers[0]] }, 1, opt);
ok(Buffer.compare(e1.toBuffer('image/png'), e2.toBuffer('image/png')) !== 0, 'prop layer changes the frame');

// ---------- auto-cast / auto-props ----------
const o = { style: 'desi2d', seconds: 60, ratio: '16:9' };
const script = C.normalizeScript({ title: 't', characters: [{ name: 'रामू', look: 'किसान' }, { name: 'मोती', look: 'कुत्ता' }], scenes: [
  { background: 'खेत', characters: ['रामू'], narration: 'खेत में भैंस चर रही थी, एक कुत्ता भौंका और पेड़ पर तोता बैठा था।', dialogues: [{ speaker: 'रामू', text: 'मटका कहाँ है?' }], props: ['लालटेन'] },
  { background: 'रेलवे स्टेशन', characters: ['रामू', 'मोती'], narration: 'स्टेशन पर कुत्ता साथ था।', dialogues: [] }] }, o);
ok(script.parts[0].scenes[0].props[0] === 'लालटेन', 'script keeps AI prop words');
const d = C.buildDoc(script, o, { PU, R }), s0 = d.scenes[0], s1 = d.scenes[1];
ok(s0.layers[0].proc === 'b_khet' && s1.layers[0].proc === 'b_station', 'place → background');
ok(s0.layers.some(l => l.kind === 'prop' && l.prop === 'matka') && s0.layers.some(l => l.prop === 'lalten') && s0.layers.filter(l => l.kind === 'prop').length <= 3, 'scene props from words (max 3)');
const animalsOn = s0.layers.filter(l => l.kind === 'char').map(l => d.cast.find(c => c.id === l.castId).rig.kind);
ok(animalsOn.includes('bhains') && animalsOn.includes('dog'), 'animals named in the scene join it (' + animalsOn + ')');
ok(d.cast.filter(c => c.rig.kind === 'dog').length === 1, 'an animal already in the cast is reused, not duplicated');
ok(s1.layers.filter(l => l.kind === 'char').length === 2, 'no extra dog when one is already on stage');
ok(d.scenes.every(s => s.layers.every(l => l.dur > 0 && l.start + l.dur <= s.dur + 1e-9)), 'auto layers fit the scene');
ok(C.quickPrompt({ style: 'desi2d', seconds: 60, idea: 'x' }).includes('"props"'), 'Gemini prompt asks for props');
const lists = AUTO.promptLists(); ok(lists.animals.includes('हाथी') && lists.props.includes('मटका'), 'Hindi word lists for prompts');

// editor (sandboxed) builds the same
const T = require('../timeline.js'), S = require('../store.js');
const ctx = { SVSRender: R, SVSTimeline: T, SVSStore: S, SVSPuppet: PU, SVSLip: require('../lipsync.js'), SVSBg: BG, SVSTTS: require('../tts.js'), SVSProps: PR, SVSAuto: AUTO, IMG: { STYLES: {} }, console, getP: () => null };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../editor.js'), 'utf8') + ';this.Editor=Editor;', ctx);
const ed = ctx.Editor.buildFromScript({ ratio: '16:9', type: 'cartoon', charStyle: 'desi2d', script: { characters: [{ name: 'गोलू' }], parts: [{ scenes: [{ no: 1, background: 'बाज़ार', characters: ['गोलू'], narration: 'गोलू ने बाज़ार से आम और केले खरीदे, पास में एक गाय खड़ी थी।', dialogues: [], duration_sec: 8 }] }] } });
const es = ed.scenes[0]; ok(es.layers[0].proc === 'b_bazaar' && es.layers.some(l => l.prop === 'aam') && es.layers.some(l => l.prop === 'kela'), 'editor: bazaar + fruit props');
ok(es.layers.some(l => l.kind === 'char' && ed.cast.find(c => c.id === l.castId)?.rig.kind === 'cow'), 'editor: cow joins the scene');
ok(es.layers.every(l => l.dur > 0 && l.start + l.dur <= es.dur + 1e-9), 'editor: layers fit');

// ---------- 4K render path (server kit) ----------
(async () => {
  const lib = await import('../render-kit/lib.mjs');
  ok(JSON.stringify(lib.size('4k', '16:9')) === '[3840,2160]' && JSON.stringify(lib.size('4k', '9:16')) === '[2160,3840]' && JSON.stringify(lib.size('1080', '9:16')) === '[1080,1920]', '4K 16:9 and 9:16 frame sizes');
  const big = createCanvas(2160, 3840), bx2 = big.getContext('2d'); R.drawScene(bx2, { ...sc, layers: [...sc.layers, { id: 'c', kind: 'char', castId: 'h', start: 0, dur: 5, action: 'walk', keys: [{ t: 0, x: 0.3, y: 0.95, s: 0.36 }] }] }, 2, { getImg: () => null, getName: () => '', getSpec: () => PU.fromPreset('hathi'), charStyle: 'desi2d' });
  ok(bx2.getImageData(1080, 3000, 1, 1).data[3] === 255, '9:16 4K frame renders (props + animal + background)');
  console.log('✅', n, 'asset tests passed');
})().catch(e => { console.error(e); process.exit(1); });
