const assert = require('node:assert/strict');
const R = require('./render.js'), TL = require('./timeline.js');
const keys = [{t:0,x:0,y:.5,s:1,curve:'smooth'},{t:4,x:1,y:.5,s:2}];
assert.equal(R.interpKeys(keys,1).x,.15625);
assert.equal(R.interpKeys([{...keys[0],curve:'hold'},keys[1]],3).x,0);
assert.equal(R.interpKeys(keys,4).x,1);
assert.equal(R.camAt({cam:{mode:'track',keys},dur:4},2,640,360).z,1.5);
const layer = {start:1,dur:4,keys,cues:[{t:1,action:'wave'},{t:3,action:'sit'}]};
assert.equal(R.cueAt(layer,0),null);
const [left,right]=TL.splitClip(layer,3,()=>2);
assert.equal(left.cues.length,1);
assert.equal(R.cueAt(right,0).action,'wave');
assert.equal(R.cueAt(right,1).action,'sit');
assert.equal(TL.trimStart(structuredClone(layer),4,5).cues.length,1);
const scenes=[{dur:2,lines:[{text:'छिपा',start:0,dur:1,sub:false}]},
  {dur:3,lines:[{text:'नमस्ते दुनिया',start:.2,dur:4}]}];
assert.equal(R.captionFile(scenes),'1\n00:00:02,200 --> 00:00:05,000\nनमस्ते दुनिया\n');
assert.match(R.captionFile(scenes,'vtt'),/^WEBVTT\n\n1\n00:00:02\.200/);
console.log('Director tests passed');
// Exercise editor's pure construction functions without mounting a DOM.
const vm = require('node:vm'), fs = require('node:fs');
let id=0;
const context = {Blob,SVSRender:R, SVSPuppet:require('./puppet.js'), SVSTimeline:TL, SVSBg:require('./bg.js'),
  SVSStore:{History:class {},uid:()=>String(++id)},SVSLip:require('./lipsync.js'),SVSTTS:{}};
const src = fs.readFileSync(__dirname+'/editor.js','utf8');
vm.runInNewContext(src.replace('  return { film, open, stop, setMode,','  globalThis.test = {storyScenes,directorView,takeWav}; return { film, open, stop, setMode,')+
  '\nglobalThis.initial = Editor.buildFromScript({type:"cartoon",ratio:"9:16"});',context);
const out = context.test.storyScenes('माँ: नमस्ते\nबेटी: नमस्ते\n\nशाम हो गई।\nमाँ: खाना खा लो।','village');
assert.equal(out.scenes.length,2);
assert.equal(out.scenes[0].lines[0].castId,out.scenes[1].lines[1].castId);
assert.equal(out.scenes[1].lines[0].castId,null);
assert.equal(out.scenes[0].layers.length,3);
assert.equal(context.test.storyScenes('   ','village').scenes.length,0);
context.initial.cast=out.cast;
assert.match(context.test.directorView(out.scenes[0]), /data-mood/);
assert.match(context.test.directorView({layers:[],dur:2}), /data-camera/);
console.log('Hindi story and editor view tests passed');
const puppet=context.SVSPuppet, original=puppet.draw;
const calls=[], labels=[];
const ctx=new Proxy({canvas:{width:960,height:540},measureText:t=>({width:t.length*15}),
  fillText(text,x,y){labels.push({text,x,y,color:this.fillStyle});}},
  {get:(obj,k)=>k in obj ? obj[k] : ()=>{}});
try {
  puppet.draw=(ctx,spec,state)=>calls.push(state);
  const scene={dur:4,layers:[{...layer,kind:'char',castId:'a',start:0,cues:[{t:1,action:'wave',expr:'happy'}]}],
    lines:[{castId:'a',text:'नमस्ते',start:0,dur:3}],captionStyle:{color:'#ffffff',top:true}};
  const opt={getSpec:()=>out.cast[0].rig,getImg:()=>null};
  R.drawScene(ctx,scene,1.5,opt);
  assert.equal(calls[0].action,'wave');
  assert.equal(calls[0].expr,'happy');
  assert.ok(calls[0].talking);
  assert.ok(labels[0].y<150);
  R.drawScene(ctx,scene,1.5,{...opt,subtitles:false});
  assert.equal(labels.length,1);
} finally { puppet.draw=original; }
console.log('Drawing, speech and caption visibility tests passed');
const samples=new Float32Array(8000).fill(.25);
const signal={sampleRate:8000,numberOfChannels:2,length:8000,getChannelData:()=>samples};
assert.throws(()=>context.test.takeWav(signal,.7,.2,false));
const take=context.test.takeWav(signal,.1,.6,true);
assert.equal(take.size,8044);
take.arrayBuffer().then(raw=>{
  const data=Buffer.from(raw);
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.readUInt32LE(24),8000);
  assert.equal(data.readUInt16LE(22),1);
  assert.equal(data.readInt16LE(44),0);
  assert.equal(data.readInt16LE(4044),Math.round(.94*32767));
  console.log('WAV trim, mix, fades and normalization passed');
});
const timed={dur:4,cam:{keys},layers:[{...layer,start:0}]};
require('./tts.js').stretchScene(timed,8);
assert.equal(timed.cam.keys[1].t,8);
assert.equal(timed.layers[0].cues[1].t,6);
assert.equal(timed.layers[0].keys[1].t,8);

// Story-generated walk-and-talk shots should travel farther only where
// framing permits it. Do not retarget authored follow cameras on load.
{
  const B=require('./bg'),P=require('./puppet'),A=require('./autoscene');
  require('./bgmore');
  const story=require('./story-video');
  const api={R,B,P,A,L:require('./lipsync'),uid:()=>String(++id),role:()=>null};
  assert.equal(B.pick('गाँव की नदी पर लकड़ी का पुल'),'b_river_bridge');
  assert.equal(B.pick('नदी का घाट'),'b_ghat');
  const script='दृश्य 1: नदी पर पुल\nशेरू शेर: [बाएँ लगातार चलें] मैंने दोनों बीज उबाल दिए थे। उनसे फूल कैसे खिलता?\n\nदृश्य 2: नदी पर पुल\nदीपू जुगनू: मुझे माफ़ कर दो, तारा। मैंने बीज बदल दिया था।\nतारा चुहिया: [दाएँ हाथ में फूल] चलो, अब इस फूल की देखभाल हम दोनों करेंगे।';
  const wav={demoIds:require('./chiku-take-v1.json').chiku.scenes[0].lines.map(l=>l.audioId),
    numberOfChannels:1,sampleRate:24000,getChannelData:()=>new Float32Array(360000)};
  for(const [ratio,W,H,style] of [['16:9',1280,720,'long'],['1:1',720,720,'long'],['9:16',720,1280,'normal']]){
    const [walk,talk]=story.build(script,ratio,'village',wav,api).doc.scenes;
    const actor=walk.layers.find(l=>l.kind==='char');
    assert.equal(actor.stepStyle,style);
    assert.equal(walk.layers[0].proc,'b_river_bridge');
    for(let i=0;i<157;i++){
      const t=i/25,p=R.interpKeys(actor.keys,t),cam=R.camAt(walk,t,W,H);
      const foot=p.y*cam.z+cam.ty/H;
      assert(Math.abs(foot-walk.cam.footLine)<1e-6);
      assert(foot-p.s*cam.z>.02);
    }
    const old=structuredClone(walk);delete old.cam.footLine;
    const cam=R.camAt(old,1,W,H),p=R.interpKeys(actor.keys,1);
    assert(Math.abs(p.y*cam.z+cam.ty/H-(.5+.46*p.s*cam.z))<1e-6);
    if(ratio==='16:9'){
      const line=talk.lines[1],gesture=R.wordActions(line)[0];
      assert.equal(gesture.mode,'L');
      assert.equal(R.wordTrack(line)[gesture.i].w,'दोनों');
      for(const l of talk.layers.filter(x=>x.kind==='char')){
        assert.equal(l.keys[0].y,.77);
        assert.equal(l.keys.length,1);
      }
    }
  }
  // A pace edit should not change the spoken track, its sample alignment,
  // or the hand being used. Test the effective steps in rig coordinates.
  const gestures='तारा चुहिया: [दाएँ हाथ में फूल] [बाएँ २.५ सेकंड चलें] ये फूल देखो।';
  const paced=story.setPace(gestures,'धीरे');
  const row=story.plan(paced)[0].rows[0];
  assert.deepEqual(row.stage,{R:'flower',walk:'L',pace:'धीरे',follow:2.5});
  assert.equal(row.text,'ये फूल देखो।');
  assert.equal(story.setPace(paced,'धीरे'),paced);
  assert(story.sameScript(gestures,paced));
  assert(!story.sameScript(gestures,paced.replace('देखो','लो')));
  assert(!story.sameScript(gestures,paced.replace('तारा','मोती')));
  assert.equal(story.setPace('शेरू शेर: वह बोला [बाएँ लगातार चलें]','तेज़'),'शेरू शेर: वह बोला [बाएँ लगातार चलें]');
  assert.equal(B.pick('खेतों के बीच गाँव की पगडंडी'),'b_wheat_lane');
  let checked=0;
  for(const name of ['शेरू शेर','मोती खरगोश','तारा चुहिया','केसर']){
    for(const side of ['दाएँ','बाएँ'])for(const [ratio,w,h] of [['9:16',720,1280],['1:1',720,720],['16:9',1280,720]]){
      for(const [pace,steps] of [['धीरे',11],['सामान्य',15],['तेज़',19]]){
        const base=script.replace('शेरू शेर',name).replace('बाएँ',side);
        const change=story.setPace(base,pace);
        assert(story.sameScript(change,base));
        const {doc}=story.build(change,ratio,'village',wav,api);
        const sc=doc.scenes[0],l=sc.layers.find(x=>x.kind==='char'),spec=doc.cast[0].rig;
        const path=R.walkState(l,spec,'walk',1,0,l.dur,w,h).placement;
        const unit={long:13.5,normal:9.2,short:6.8}[path.style];
        const n=path.total/(path.projection*P.box(spec).h*unit);
        assert(Math.abs(n-steps)<1e-5,name+ratio+' '+pace+' '+n);
        assert.equal(path.backward,false);
        assert.equal(R.wordTrack(sc.lines[0]).length,10);
        assert.equal(sc.dur,6.28);
        checked++;
      }
    }
  }
  console.log(checked,'cadence, direction, carried prop and speech checks passed');
  console.log('River bridge, planted walk, legacy framing and free-hand word cue passed');
}
