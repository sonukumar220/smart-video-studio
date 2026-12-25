// Style A sheet: 6 देसी 2D presets + animals on देसी backgrounds, expressions row → /workspace/work/svs_styleA_sheet.png
const path = require('path'), { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
GlobalFonts.registerFromPath(path.join(__dirname, 'fonts/NotoSansDevanagari-Bold.ttf'), 'Deva');
const noEmo = s => String(s).replace(/^[^\u0900-\u097F]+/, '').trim();
const ROOT = path.resolve(__dirname, '..'); const PU = require(ROOT + '/puppet.js'), BG = require(ROOT + '/bg.js'); require(ROOT + '/bgdesi.js');
const out = process.argv[2] || 'styleA_sheet.png';
const W = 1920, H = 1620, cv = createCanvas(W, H), c = cv.getContext('2d');
c.fillStyle = '#1c1410'; c.fillRect(0, 0, W, H);
// top: 7 backgrounds thumbnails
const bgs = BG.DESI; const tw = W / 4, th = tw * 9 / 16;
bgs.slice(0, 8).forEach((k, i) => { const x = (i % 4) * tw, y = Math.floor(i / 4) * th; const t2 = createCanvas(Math.round(tw), Math.round(th)); BG.draw(t2.getContext('2d'), k, t2.width, t2.height, 1.5); c.drawImage(t2, x, y); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x, y + th - 34, tw, 34); c.fillStyle = '#ffe082'; c.font = '22px Deva'; c.fillText(noEmo(BG.KINDS[k] || k), x + 10, y + th - 10); });
// middle: presets on street bg
const y0 = th * 2 + 10, sh = 560; const t3 = createCanvas(W, sh); BG.draw(t3.getContext('2d'), 'desi_aangan', W, sh, 2); c.drawImage(t3, 0, y0);
const keys = ['desi_dada', 'desi_dadi', 'desi_ladka', 'desi_bahu', 'desi_bachcha', 'desi_sabziwala', 'kutta', 'gaay'];
keys.forEach((k, i) => { const sp = PU.fromPreset(k); sp.style = 'desi2d'; const x = 110 + i * 232; PU.draw(c, sp, { x, y: y0 + sh - 20, h: k === 'gaay' ? 300 : 430, action: 'idle', lt: 0.5, expr: ['happy', 'neutral', 'surprised', 'happy', 'happy', 'neutral', 'neutral', 'neutral'][i], seed: i + 1, style: 'desi2d', flip: k === 'gaay' }); });
// bottom: expressions of बहू
const y1 = y0 + sh + 10, eh = H - y1; c.fillStyle = '#f6e7c8'; c.fillRect(0, y1, W, eh);
Object.entries(PU.EXPR).forEach(([e, lab], i) => { const x = 160 + i * 320; const sp = PU.fromPreset('desi_bahu'); c.save(); c.beginPath(); c.rect(x - 150, y1, 300, eh); c.clip(); PU.draw(c, sp, { x, y: y1 + eh * 2.1, h: eh * 2.3, action: 'idle', lt: 0.5, expr: e, seed: 2, style: 'desi2d', noShadow: true, talking: e === 'surprised' }); c.restore(); c.fillStyle = 'rgba(30,18,10,.8)'; c.fillRect(x - 150, y1 + eh - 52, 300, 52); c.fillStyle = '#ffe082'; c.font = '30px Deva'; c.textAlign = 'center'; c.fillText(noEmo(lab), x, y1 + eh - 14); c.textAlign = 'left'; });
require('fs').writeFileSync(out, cv.toBuffer('image/png')); console.log(out);
