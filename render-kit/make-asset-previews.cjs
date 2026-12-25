// node render-kit/make-asset-previews.cjs [outDir] — contact sheets of all animals, props and backgrounds (for checking the art)
const path = require('path'), fs = require('fs');
const { createCanvas, GlobalFonts } = require('./node_modules/@napi-rs/canvas');
GlobalFonts.registerFromPath(path.join(__dirname, 'fonts/NotoSansDevanagari-Bold.ttf'), 'Noto Sans Devanagari');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] || path.join(ROOT, '..', 'svs-preview');
const PR = require(path.join(ROOT, 'props.js')), PU = require(path.join(ROOT, 'puppet.js')), BG = require(path.join(ROOT, 'bg.js'));
require(path.join(ROOT, 'bgdesi.js')); try { require(path.join(ROOT, 'bgmore.js')); } catch (e) { console.log('bgmore:', e.message); }
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv[3];
function sheet(file, items, cols, cw, ch, title, drawItem) {
  const rows = Math.ceil(items.length / cols), W = cols * cw, H = rows * ch + 70, cv = createCanvas(W, H), x = cv.getContext('2d');
  x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, W, H); x.fillStyle = '#3a2416'; x.font = '700 34px "Noto Sans Devanagari"'; x.fillText(title, 20, 46);
  items.forEach((it, i) => { const cx = (i % cols) * cw, cy = 70 + Math.floor(i / cols) * ch; x.save(); x.fillStyle = i % 2 ? '#f3ead6' : '#efe4cc'; x.fillRect(cx + 4, cy + 4, cw - 8, ch - 8); x.beginPath(); x.rect(cx + 4, cy + 4, cw - 8, ch - 8); x.clip(); drawItem(x, it, cx, cy); x.restore(); });
  fs.writeFileSync(path.join(OUT, file), cv.toBuffer('image/png')); console.log('wrote', path.join(OUT, file), W + 'x' + H);
}
const label = (x, s, cx, cy, cw, ch) => { s = String(s).replace(/[^\u0900-\u097F\w\s()\/:,.+·-]/gu, "").trim(); x.fillStyle = '#3a2416'; x.font = '700 18px "Noto Sans Devanagari"'; x.textAlign = 'center'; x.fillText(s, cx + cw / 2, cy + ch - 14); x.textAlign = 'left'; };
function propSheet(file, cats, title) {
  const items = cats.flatMap(c => PR.byCat(c)), cw = 230, ch = 210;
  sheet(file, items, 8, cw, ch, title, (x, k, cx, cy) => { const b = PR.box(k), h = Math.min(140, 190 / Math.max(b.w, 0.01)) / Math.max(1, b.h); PR.draw(x, k, cx + cw / 2, cy + 168 - (b.h - 1) * 0, h, { t: 1.3, H: 1080 * 0.6 }); label(x, PR.LIB[k].hi, cx, cy, cw, ch); });
}
if (!only || only === 'props') {
  propSheet('props-fruits-veg.png', ['fruit', 'veg'], 'फल और सब्ज़ियाँ — Smart Video Studio (वेक्टर, 4K)');
  propSheet('props-utensils.png', ['utensil', 'home'], 'बर्तन और घर का सामान');
  propSheet('props-misc.png', ['study', 'outdoor'], 'पढ़ाई और गाँव / बाहर का सामान');
}
if (!only || only === 'animals') {
  const A = Object.keys(PU.KINDS).filter(k => k !== 'human' && k !== 'ghost'), cw = 300, ch = 260;
  ['desi2d', '25d'].forEach(sty => sheet(sty === 'desi2d' ? 'animals.png' : 'animals-25d.png', A, 6, cw, ch, sty === 'desi2d' ? 'जानवर — देसी 2D' : 'जानवर — 2.5D', (x, k, cx, cy) => {
    const sp = k === 'dog' ? PU.fromPreset('kutta') : k === 'cat' ? PU.fromPreset('billi') : k === 'cow' ? PU.fromPreset('gaay') : PU.fromPreset(k), b = PU.box(sp), h = Math.min(220 / Math.max(b.w, 0.01), 190 / Math.max(b.h, 0.01));
    PU.draw(x, sp, { x: cx + cw / 2, y: cy + 215, h, action: 'idle', lt: 1.1, style: sty, talking: false }); label(x, PU.KINDS[k], cx, cy, cw, ch); }));
  const acts = ['idle', 'walk', 'run', 'sit', 'talk', 'jump'], pick = ['bakri', 'hathi', 'sher', 'murga', 'machhli', 'saanp'].filter(k => PU.KINDS[k]);
  if (pick.length) sheet('animals-actions.png', pick.flatMap(k => acts.map(a => [k, a])), 6, 260, 230, 'एक्शन: खड़ा · चलना · दौड़ना · बैठना · बोलना · कूदना', (x, [k, a], cx, cy) => {
    const sp = k === 'dog' ? PU.fromPreset('kutta') : k === 'cat' ? PU.fromPreset('billi') : k === 'cow' ? PU.fromPreset('gaay') : PU.fromPreset(k), b = PU.box(sp), h = Math.min(200 / b.w, 160 / b.h);
    PU.draw(x, sp, { x: cx + 130, y: cy + 190, h, action: a, lt: 0.37, style: 'desi2d', talking: a === 'talk', vis: a === 'talk' ? 'D' : 'X' }); label(x, PU.KINDS[k].split(' ').pop() + ' · ' + a, cx, cy, 260, 230); });
}
if (!only || only === 'bg') {
  const K = Object.keys(BG.KINDS), cw = 480, ch = 300;
  sheet('backgrounds.png', K, 5, cw, ch, 'बैकग्राउंड — सभी (' + K.length + ')', (x, k, cx, cy) => { x.translate(cx + 8, cy + 8); BG.draw(x, k, cw - 16, 254, 2, {}); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(cx + 8, cy + 262, cw - 16, 30); label(x, BG.KINDS[k], cx, cy + 6, cw, ch); });
}
