const assert=require('node:assert/strict'), LS=require('./lipsync'), R=require('./render');
const L={castId:'a'},line={castId:'a',audioId:'a1',start:1,dur:1,text:'',lip:[[0,'D'],[.2,'A'],[.55,'X'],[1,'X']]};
const sc={lines:[line]};
function jaw(t,layer=L){return R.smoothMouth(sc,layer,t,R.talkState(sc,layer,t))[0]}
for(const sr of [16000,44100,48000]){
  const data=Float32Array.from({length:sr},(_,i)=>i>.18*sr&&i<.5*sr?.12*Math.sin(i*2*Math.PI*195/sr):0);
  const track=LS.detail({sampleRate:sr,getChannelData:()=>data},'a1');
  assert.equal(track.data.length,50);
  assert(track.data.every(v=>Number.isInteger(v)&&v>=0&&v<=100));
  line.lipDetail=track;
  assert.equal(jaw(1.09),0);
  assert(jaw(1.34)>0);
  assert.equal(jaw(1.34,{...L,fineLip:false}),0);
  assert.equal(jaw(1.84),0);
  assert(jaw(1.54,{...L,lipOffset:200})>0);
  line.lipKeys=[{id:'a1',t:.34,v:'A'}];
  assert.equal(jaw(1.34),0);
  delete line.lipKeys;
  track.id='stale';
  assert.equal(jaw(1.34),0);
}
console.log('Detail track, offset, manual closure, silence and stale audio passed');
