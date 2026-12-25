// Saves our own preview pictures (assets/prev/*.jpg) for the landing, dashboard and template pages, from previews.js scenes.
const fs = require('fs'), path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
GlobalFonts.registerFromPath(path.join(__dirname, 'fonts/NotoSansDevanagari-Bold.ttf'), 'Noto Sans Devanagari');
const P = require('../previews.js');
(async () => {
  const out = path.join(__dirname, '../assets/prev'); fs.mkdirSync(out, { recursive: true });
  const illus = await loadImage(fs.readFileSync(path.join(__dirname, '../examples/illus_aangan.jpg')));
  const T = { desi2d: 1.2, '25d': 1.0, horror: 1.4, illus: 3, kids: 1.0, bhakti: 1.2, chars: 0.8, bg: 2, voice: 1.1, edit: 2.2, hero: 1.1, actions: 0.9, expr: 0.5, props: 0.9 };
  for (const k of P.KEYS) {
    const c = createCanvas(640, 360), x = c.getContext('2d');
    P.draw(x, k, T[k] ?? 1, { images: { illus } });
    fs.writeFileSync(path.join(out, k + '.jpg'), c.toBuffer('image/jpeg', 82));
  }
  console.log('assets/prev:', P.KEYS.join(', '));
})();
