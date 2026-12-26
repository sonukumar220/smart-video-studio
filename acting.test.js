// node acting.test.js
const assert=require('node:assert/strict'),R=require('./render'),P=require('./palace'),story=require('./courtyard');
let serial=0;const doc=story.create(P,{},()=>String(++serial)),sc=doc.scenes[0];
const [bg,king,boy,girl]=sc.layers,line=sc.lines[0];
line.audioId='test';line.lip=[[0,'X'],[.2,'D'],[.42,'E'],[.63,'A'],[.76,'C'],[1,'X']];
const jaw=p=>R.smoothMouth(sc,king,line.start+p,R.talkState(sc,king,line.start+p))[0];
assert.equal(jaw(.1),0);assert(jaw(.3)>jaw(.405));assert.equal(jaw(.65),0);assert.equal(jaw(1.1),0);
function pose(L,initial={}){let t=line.start+.72;R.expressiveJoints(sc,L,R.talkState(sc,L,t),t,43,initial);return initial}
assert(pose(king).Larm>10);assert(pose(boy).tilt);assert.equal(pose(king,{Larm:61}).Larm,61);
assert.equal(pose({...king,grips:{L:'flower'}}).Larm,undefined);
assert.deepEqual(pose({...girl,listen:false}),{});
assert.equal(sc.lines[8].expr,'sad');
assert(sc.cam.keys.every((k,i,a)=>!i||a[i-1].t<=k.t));
const snapshot=JSON.stringify(sc);story.time(doc);assert.equal(JSON.stringify(sc),snapshot);
console.log('Speech transitions, held objects, listeners, expressions and camera timing passed.');
line.lipKeys=[{t:.31,id:'test',v:'F'}];
king.lipOffset=80;
const sample=p=>R.talkState(sc,king,line.start+p);
assert.equal(sample(.39).vis,'F');
assert(!sample(.46).manual);
assert.equal(R.smoothMouth(sc,king,line.start+.39,sample(.39))[2],1);
line.audioId='changed';
assert(!sample(.39).manual);
king.lipOffset=0;
line.text='ऊ ऊ';line.lip=[[0,'D'],[.47,'X']];
assert(R.smoothMouth(sc,king,line.start+.11,sample(.11))[2]>.5);
assert.equal(jaw(.6),0);
console.log('Hindi vowels, manual cues, offset and changed audio passed.');
