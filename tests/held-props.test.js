// Flat 2D humans hold library props in a closed fist; the prop follows the arm and can be picked up / handed over.
const assert = require('node:assert/strict');
const P = require('../puppet.js'), R = require('../render.js');
const { createCanvas } = require('../render-kit/node_modules/@napi-rs/canvas');

// Aliases from the 3D grip list resolve to flat 2D library props.
assert.equal(P.holdInfo('flower').key, 'lotus_flower');
assert.equal(P.holdInfo('staff').m, 'up');
assert.equal(P.holdInfo('doodh_can').m, 'hang');
assert.equal(P.holdInfo('no_such_thing'), null);

// Holding re-poses only the holding arm; reach stretches it forward.
const base = () => ({ arm: { f: [.1, .15], b: [-.1, .15] } });
const p1 = base(), h1 = P.holdPose(p1, { R: 'lotus_flower' }, null, 'idle', 0);
assert.ok(h1.f && !h1.b);
assert.ok(p1.arm.f[1] > 1, 'forearm raised to show an upright prop');
assert.deepEqual(p1.arm.b, [-.1, .15], 'free arm untouched');
const p2 = base(); P.holdPose(p2, { R: 'doodh_can' }, { R: 1 }, 'idle', 0);
assert.ok(p2.arm.f[0] > 1, 'arm reaches forward to hand over');
const p3 = base(); P.holdPose(p3, {}, { R: 1 }, 'idle', 0);
assert.ok(p3.arm.f[0] > 1 && p3.handsOpen, 'empty hand opens to receive');

// Timeline: pick up at 2 s, hand over at 8 s. Reach peaks at the change and is zero far from it.
const giver = { grips: {}, gripTrack: [{ t: 2, R: 'doodh_can' }, { t: 8, R: '' }] };
assert.equal(R.gripState(giver, 1).grips.R, undefined);
assert.equal(R.gripState(giver, 5).grips.R, 'doodh_can');
assert.equal(R.gripState(giver, 5).gripReach, undefined);
assert.equal(R.gripState(giver, 9).grips.R, '');
assert.ok(Math.abs(R.gripState(giver, 8).gripReach.R - 1) < 1e-9);
assert.ok(R.gripState(giver, 7.7).gripReach.R > .3);
assert.deepEqual(R.gripState({ grips: { L: 'lota' } }, 3), { grips: { L: 'lota' } });

// Drawing: the prop's pixels appear at the hand, and move when the arm moves.
const man = P.normalize({ kind: 'human', body: 'man', outfit: { style: 'kurta_dhoti', top: '#6e6e72', bottom: '#fbfaf3' }, style: 'desi2d' });
function render(grips, reach, action = 'idle') {
  const c = createCanvas(300, 400), x = c.getContext('2d');
  x.fillStyle = '#00ff00'; x.fillRect(0, 0, 300, 400);
  P.draw(x, man, { x: 120, y: 390, h: 360, action, lt: 1, grips, gripReach: reach, style: 'desi2d' });
  return x.getImageData(0, 0, 300, 400).data;
}
const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n; };
const empty = render({}), can = render({ R: 'doodh_can' }), reached = render({ R: 'doodh_can' }, { R: 1 });
assert.ok(diff(empty, can) > 1500, 'milk can drawn');
assert.ok(diff(can, reached) > 1500, 'prop follows the reaching arm');
// Grey can pixels sit near the front hand (right of the body, lower half).
let grey = 0;
for (let y = 180; y < 330; y++) for (let x = 120; x < 260; x++) { const i = (y * 300 + x) * 4; if (Math.abs(can[i] - 212) < 18 && Math.abs(can[i + 1] - 219) < 18 && Math.abs(can[i + 2] - 225) < 18) grey++; }
assert.ok(grey > 300, 'can body beside the hand: ' + grey);
// A prop in the far (L) hand stays visible over the torso instead of vanishing behind it.
const lota = render({ L: 'lota' });
let brass = 0; for (let i = 0; i < lota.length; i += 4) if (lota[i] > 170 && lota[i + 1] > 110 && lota[i + 1] < 220 && lota[i + 2] < 90) brass++;
assert.ok(brass > 2500, 'whole far-hand lota drawn over the body, not hidden behind it: ' + brass);
const both = render({ R: 'doodh_can', L: 'lota' });
assert.ok(diff(can, both) > 400, 'lota visible while the near hand holds the can');
console.log('Held prop tests passed');
