const assert=require('node:assert/strict'),R=require('../render')
const line={text:'आमा',lip:[[0,'D'],[.78,'X']],start:0,dur:.78,castId:'a',audioId:'a'}
const track=line.lipDetail={id:'a',data:Array(40).fill(95),bands:Array.from({length:40},()=>[94,40,0]),dt:.02}
track.bands[22][0]=25
const h=R.alignedHints(line,track).find(h=>h.shape==='A'&&h.a>0)
assert(Math.abs((h.a+h.b)/2-.44)<.001)
const L={kind:'char',castId:'a',start:0,dur:1,keys:[{t:0,x:.3,y:.9,s:.6}],filmAct:true,autoGesture:true}
const sc={layers:[L],lines:[line],dur:1}
const pose=t=>R.smoothMouth(sc,L,t,R.talkState(sc,L,t))
assert.equal(pose(.44)[0],0)
assert(pose(.25).every(Number.isFinite))
const J={}
R.expressiveJoints(sc,{...L,castId:'b',keys:[{t:0,x:.8,y:.9,s:.6}]},{},.3,0,J)
assert(J.browLift>0)
const m=Function(require('fs').readFileSync('movie.js','utf8').split(';(function(){')[0]+';return MovieTools')()
assert.doesNotMatch(m.faceCheck(sc,line,R,'16:9',track),/प\/ब/)
L.lipOffset=200
assert.match(m.faceCheck(sc,line,R,'16:9',track),/प\/ब/)
console.log('Closure shift, lip offset warning, brow motion passed')
assert(!R.alignedHints({...line,text:'फ़ोटो',lip:[[0,'D'],[.78,'X']]},track).some(h=>h.shape==='A'))
