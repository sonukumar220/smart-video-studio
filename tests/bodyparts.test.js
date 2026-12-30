// शरीर के अंगों का नियंत्रण: rigs build from the user's green-screen sheets, no green edge, arms move without holes
const assert = require('assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let canvasMod; try { canvasMod = require(path.join(ROOT, 'render-kit/node_modules/@napi-rs/canvas')); } catch (e) { console.log('skip bodyparts.test.js (render-kit/node_modules missing)'); process.exit(0); }
const { createCanvas, loadImage } = canvasMod, B = require(path.join(ROOT, 'bodyparts.js'));
B.setCanvas(createCanvas);
(async () => {
  const specs = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/user-chars/rigs.json'), 'utf8'));
  const scene = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/user-chars/sample-scene.json'), 'utf8'));
  assert.strictEqual(scene.dur, 15); assert.strictEqual(scene.w, 1280); assert.strictEqual(scene.h, 720);
  const html = fs.readFileSync(path.join(ROOT, 'body-control.html'), 'utf8'), js = fs.readFileSync(path.join(ROOT, 'body-control.js'), 'utf8');
  for (const id of new Set([...js.matchAll(/\$\('#([\w-]+)/g)].map(m => m[1]).filter(s => !s.endsWith('-')))) assert.ok(html.includes(`id="${id}"`), 'body-control.html is missing #' + id);
  assert.ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').includes('body-control.html'), 'index.html links the page');
  const rigs = {};
  for (const sp of specs) {
    const img = await loadImage(fs.readFileSync(path.join(ROOT, sp.sheet)));
    const rig = rigs[sp.id] = B.rigFromSpec(img, sp);
    assert.deepStrictEqual(rig.layers.map(l => l.id), ['body', 'armL', 'armR'], sp.id + ' layers');
    for (const p of ['head', 'torso', 'uarmL', 'larmL', 'handL', 'uarmR', 'larmR', 'handR', 'thighL', 'shinL', 'thighR', 'shinR']) assert.ok(rig.parts[p], sp.id + ' part ' + p);
    // no green on any layer edge
    for (const L of rig.layers) { const d = L.canvas.getContext('2d').getImageData(0, 0, L.canvas.width, L.canvas.height).data; let green = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && d[i + 1] > 150 && d[i + 1] > d[i] * 1.5 && d[i + 1] > d[i + 2] * 1.5) green++;
      assert.ok(green < 20, `${sp.id}/${L.id}: ${green} green pixels`); }
    // lifting both arms leaves no transparent hole inside the torso
    const cv = createCanvas(rig.w, rig.h), c = cv.getContext('2d'), pose = B.presetPose(rig, 'none', 0);
    pose.p.uarmL = { rot: 70, dx: 0, dy: 0, sx: 1, sy: 1 }; pose.p.uarmR = { rot: -70, dx: 0, dy: 0, sx: 1, sy: 1 };
    B.draw(c, rig, pose, { x: rig.J.foot[0], y: rig.J.foot[1], height: rig.H, facing: rig.facing, shadow: false });
    const d = c.getImageData(0, 0, rig.w, rig.h).data, J = rig.J; let holes = 0, n = 0;
    const xL = Math.round(J.shoulderL[0] + (J.shoulderR[0] - J.shoulderL[0]) * 0.25), xR = Math.round(J.shoulderL[0] + (J.shoulderR[0] - J.shoulderL[0]) * 0.75);
    for (let y = Math.round(J.shoulderL[1] + 20); y < Math.round(J.hipL[1] - 20); y += 3) for (let x = xL; x <= xR; x += 3) { n++; if (d[(y * rig.w + x) * 4 + 3] < 200) holes++; }
    assert.ok(holes / n < 0.01, `${sp.id}: torso holes ${holes}/${n}`);
  }
  // presets stay smooth: no big jump between frames
  for (const ch of scene.chars) { let prev = null;
    for (let t = 0; t < 15; t += 0.04) { const { pose } = B.poseAt(rigs[ch.rig], ch, t);
      if (prev) for (const id in pose.p) { const a = pose.p[id].rot || 0, b = (prev.p[id] || {}).rot || 0; assert.ok(Math.abs(a - b) < 9, `${ch.rig}.${id} jumps ${(a - b).toFixed(1)}° at ${t.toFixed(2)}s`); }
      prev = pose; } }
  const cv = createCanvas(1280, 720); B.renderScene(cv.getContext('2d'), scene, rigs, null, 7.5);
  console.log('bodyparts.test.js ok');
})().catch(e => { console.error(e); process.exit(1); });
