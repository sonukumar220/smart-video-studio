// Smart Video Studio – शरीर के अंगों का नियंत्रण: render the 15-second sample scene to MP4.
// Uses exactly the website's own code (bodyparts.js + assets/user-chars/rigs.json + sample-scene.json).
//   cd render-kit && npm install && node body-sample.cjs out.mp4 [--frames 0,5,10]   (needs ffmpeg)
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const ROOT = path.join(__dirname, '..'), B = require(path.join(ROOT, 'bodyparts.js'));
B.setCanvas(createCanvas);

async function main() {
  const out = process.argv[2] || 'body-sample.mp4', fi = process.argv.indexOf('--frames');
  const stills = fi > 0 ? process.argv[fi + 1].split(',').map(Number) : null;
  const sceneArg = process.argv.find(a => a.startsWith('--scene='));
  const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/user-chars/rigs.json'), 'utf8'));
  const scene = JSON.parse(fs.readFileSync(sceneArg ? sceneArg.slice(8) : path.join(ROOT, 'assets/user-chars/sample-scene.json'), 'utf8'));
  const imgs = {}, rigs = {};
  for (const sp of specs) { const src = path.join(ROOT, sp.sheet); imgs[src] = imgs[src] || await loadImage(fs.readFileSync(src)); rigs[sp.id] = B.rigFromSpec(imgs[src], sp); }
  const bg = await loadImage(fs.readFileSync(path.join(ROOT, scene.bg)));
  const W = scene.w || 1280, H = scene.h || 720, fps = scene.fps || 25, n = Math.round(scene.dur * fps);
  const cv = createCanvas(W, H), ctx = cv.getContext('2d');
  if (stills) { for (const t of stills) { B.renderScene(ctx, scene, rigs, bg, t); fs.writeFileSync(out.replace(/\.\w+$/, '') + '-' + t + '.png', cv.toBuffer('image/png')); } return; }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', W + 'x' + H, '-r', String(fps), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    B.renderScene(ctx, scene, rigs, bg, i / fps);
    const buf = Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()));
  if (scene.audio) { const tmp = out + '.tmp.mp4'; fs.renameSync(out, tmp); const sd = sceneArg ? path.dirname(sceneArg.slice(8)) : __dirname;
    require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-i', path.join(sd, scene.audio), '-c:v', 'copy', '-c:a', 'aac', '-shortest', out]); fs.unlinkSync(tmp); }
  console.log('ok', out, n, 'frames');
}
main().catch(e => { console.error(e); process.exit(1); });
