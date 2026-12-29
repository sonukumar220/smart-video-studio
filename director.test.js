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

// Short-form framing follows clip edits and respects caption visibility.
{
  const B=require('./bg'),P=require('./puppet'),A=require('./autoscene'),story=require('./story-video');
  const api={R,B,P,A,L:require('./lipsync'),uid:()=>String(++id),role:()=>null};
  const script='दीपू जुगनू: ये फूल कैसे खिला?\nतारा चुहिया: [दाएँ हाथ में फूल] मैंने इसे पानी दिया।';
  const sc=story.build(script,'9:16','village',null,api).doc.scenes[0];
  assert(sc.cam.portrait);
  assert.equal(R.camAt(sc,sc.lines[0].start,720,1280),null);
  const second=sc.lines[1],target=sc.layers.find(l=>l.castId===second.castId);
  assert.equal(target.grips.R,'flower');
  const sample=t=>R.camAt(sc,t,720,1280);
  const cx=(cam,x)=>x*cam.z+cam.tx/720;
  const first=sc.layers.find(l=>l.castId===sc.lines[0].castId);
  assert(Math.abs(cx(sample(sc.lines[0].start+.7*sc.lines[0].dur),first.keys[0].x)-.5)<.06);
  const atCut=sample(second.start);
  assert(Math.abs(cx(atCut,target.keys[0].x)-.5)<.06);
  assert(cx(atCut,first.keys[0].x)<-.4);
  second.start+=.14;
  assert.deepEqual(atCut,sample(second.start));
  assert.notDeepEqual(atCut,sample(second.start-.1));
  assert(!story.build(script,'16:9','village',null,api).doc.scenes[0].cam.portrait);
  const moving=story.build('शेरू शेर: [दाएँ चलें] सुनो मेरी बात।\nतारा चुहिया: हाँ।','9:16','village',null,api).doc.scenes[0];
  assert(!moving.cam.portrait);
  const line={audioId:'test',text:'जी हाँ। आप भी आएँ।',dur:4,start:.5};
  line.wordSync={id:line.audioId,text:line.text,rows:line.text.split(' ').map((w,i)=>({w,t:[.2,.6,2,2.3,2.7][i],d:.25}))};
  assert.deepEqual(R.captionPhrase(line,.55).words,[]);
  assert.deepEqual(R.captionPhrase(line,1.23),{words:['जी','हाँ।'],active:1});
  assert.deepEqual(R.captionPhrase(line,1.64).words,[]);
  assert.deepEqual(R.captionPhrase(line,2.9),{words:['आप','भी','आएँ।'],active:1});
  assert.equal(R.captionPhrase({...line,text:'नया वाक्य'},1),null);
  assert.equal(R.captionPhrase({...line,audioId:'other'},1),null);
  const scene={lines:[line],layers:[],dur:5,captionStyle:{phrases:true,box:false,top:true}};
  const calls=[],c=new Proxy({canvas:{width:360,height:640},measureText:t=>({width:t.length*11}),fillText(text,x,y){calls.push([text,x,y,this.fillStyle])}},
    {get:(o,k)=>k in o?o[k]:()=>{}});
  R.drawScene(c,scene,1.23,{transparent:true});
  assert.deepEqual(calls.map(x=>x[0]),['जी','हाँ।']);
  assert.equal(calls[1][3],'#ffdd65');
  assert(calls.every(x=>x[2]<150));
  line.sub=false;R.drawScene(c,scene,1.23,{transparent:true});assert.equal(calls.length,2);
  assert.match(context.test.directorView({...scene,captionStyle:{phrases:true}}),/data-phrases type="checkbox" checked/);
  console.log('Portrait dialogue cuts, editable caption timing and hidden lines passed');
}
{
 const l={audioId:'x',text:'पहला वाक्य। फिर आए।',start:.1,dur:4};
 l.wordSync={id:'x',text:l.text,rows:l.text.split(' ').map((w,i)=>({w,t:[.1,.4,2.5,2.86][i],d:.28}))};
 const ss=[{dur:3,lines:[]},{dur:3.3,lines:[l],captionStyle:{phrases:true}}];
 assert.equal(R.captionFile(ss),'1\n00:00:03,200 --> 00:00:03,940\nपहला वाक्य।\n\n2\n00:00:05,600 --> 00:00:06,300\nफिर आए।\n');
 assert.match(R.captionFile(ss,'vtt'),/00:00:05\.600 --> 00:00:06\.300/);
 l.sub=false;assert.equal(R.captionFile(ss),'');
 l.sub=true;l.audioId='other';assert(R.captionFile(ss).includes(l.text));
 console.log('Phrase timestamps, offsets, clipping, replacement and SRT/VTT passed');
}

// A question gesture follows the recorded clause, including edits and lip offset.
{
  const text='मैं गया। कैसे हुआ?',wordSync={id:'clip',text,rows:[
    {t:.1,d:.3,w:'मैं'},{t:.5,d:.3,w:'गया।'},{t:2,d:.34,w:'कैसे'},{t:2.4,d:.4,w:'हुआ?'}]};
  const line={audioId:'clip',expr:'thinking',text,start:1,dur:3.2,wordSync};
  function sample(p,layer={},ln=line,J={}){
    const l={start:0,autoGesture:true,filmAct:true,eyeAct:true,...layer};
    R.expressiveJoints({lines:[ln]},l,{line:ln},1+p,20,J,true);
    return J;
  }
  assert(sample(.56).browLift<.2);
  assert(sample(2.08).browLift>1);
  assert(sample(2.26).headPitch<sample(1.2).headPitch-5);
  assert.equal(sample(2.08,{eyeAct:false}).browLift,undefined);
  assert.equal(sample(2.08,{},line,{browLift:-1}).browLift,-1);
  assert.equal(sample(2.08,{},{...line,gestureStyle:'manual'}).headPitch,undefined);
  assert(sample(2.08,{},{...line,audioId:'new'}).browLift<.5);
  assert(Math.abs(sample(2.18,{lipOffset:100}).browLift-sample(2.08).browLift)<1e-6);
  const shifted=structuredClone(line);
  shifted.wordSync.rows[2].t=1.32;
  assert(sample(1.4,{},shifted).browLift>1);
  assert(sample(2.08,{},shifted).browLift<.5);
  console.log('Recorded Hindi question timing, offsets, retiming and manual overrides passed');
}

// Sample actual GLB soles through the animation transforms before rasterizing.
// Turning a long shoe at a fixed ankle would change its lowest point.
{
  const K=require('./kesar-rig'),V=require('./volume'),P=require('./puppet');
  const stop={},original=K.project;
  let map;
  try{
    K.project=pose=>{map=pose;throw stop};
    for(const preset of ['sheru_v1','tara_v1','moti_v1','kesar_v1']){
      const spec={kind:'human',body:'child',hair:{},acc:{},outfit:{},preset};
      const rig=K.get(preset),box=P.box(spec),total=4*9.2*box.h;
      const sole=[];
      for(const g of rig.groups.filter(g=>g.name==='FootR')){
        for(let i=0;i<g.points.length;i+=6)sole.push(g.points.slice(i,i+3));
      }
      assert(sole.length>0);
      const base=Math.min(...sole.map(v=>v[1]));
      for(const backward of [false,true])for(const u of [0,.25,.5,.8,1]){
        const placement={projection:1,total,style:'normal',at:total*(.5+.055+u*.89)/4,backward};
        const state={action:'walk',stride:1,yaw:90,placement,h:480,x:0,y:0};
        const draw=()=>V.draw({getTransform:()=>({a:1,b:0})},spec,state,
          {expr:'neutral',blink:1},{lift:0,lean:0},[0,.3,0],box);
        assert.throws(draw,e=>e===stop);
        const bottom=Math.min(...sole.map(v=>map.FootR(...v)[1]));
        assert(Math.abs(bottom-base-4.1*Math.sin(Math.PI*u)**2)<.001);
        const pitch=(map.FootR(0,5,0)[1]-map.FootR(0,5,1)[1])*(backward?-1:1);
        if(u===.25)assert(pitch>.25);
        if(u===.8)assert(pitch<-.12);
        state.joints={Rankle:0};
        assert.throws(draw,e=>e===stop);
        const relative=bone=>bone(0,5,0)[1]-bone(0,5,1)[1];
        assert(Math.abs(relative(map.FootR)-relative(map.KneeR))<1e-6);
      }
    }
  }finally{K.project=original}
  console.log('GLB ground clearance, reverse steps and authored ankle controls passed');
}

// Per-pose duration and overlap use the same clip time in preview and export.
{
  const line={start:1,dur:2,castId:'speaker',audioId:'a',text:'माफ़',lip:[[0,'D']]};
  const layer={castId:'speaker',lipOffset:-30},sc={lines:[line]};
  const at=t=>R.talkState(sc,layer,t+.97);
  for(const ms of [40,80,120,160,200,240]){
    for(const center of [.8,.82,.827]){
      assert(R.setLipKey(line,center,'B',ms));
      const visible=Array.from({length:50},(_,i)=>at(i/25)).filter(x=>x.manual);
      assert.equal(visible.length,ms/40);
      assert.equal(at(center).vis,'B');
      assert(R.setLipKey(line,center,'reset'));
      assert(!line.lipKeys);
    }
  }
  assert(!R.setLipKey(line,-1,'A',40));
  assert(!R.setLipKey(line,2,'A',40));
  assert(!R.setLipKey(line,.4,'?',40));
  assert(R.setLipKey(line,.4,'A',120));
  assert(R.setLipKey(line,.44,'G',80));
  assert.equal(at(.41).vis,'A');
  assert.equal(at(.42).vis,'G');
  assert.equal(at(.44).vis,'G');
  assert.equal(line.lipKeys.length,2);
  assert(R.setLipKey(line,.44,'X',40));
  assert.equal(line.lipKeys.length,2);
  assert.equal(at(.44).vis,'X');
  assert.equal(R.lipKeyAt(JSON.parse(JSON.stringify(line)),.44).ms,40);
  assert(R.setLipKey(line,.445,'reset'));
  assert.equal(at(.44).vis,'A');
  assert.equal(R.lipKeyAt({...line,audioId:'b'},.4),undefined);
  line.lipKeys=[{t:.4,v:'C',id:'a'}];
  assert.equal(at(.35).vis,'C');
  assert(!at(.34).manual);
  delete line.lipKeys;
  line.wordSync={id:'a',text:line.text,rows:[{w:line.text,t:.5,d:.31,shapes:'ADG'}]};
  const mouth=(t,l=layer,art={})=>R.smoothMouth(sc,l,t+.97,at(t),art);
  const art={};
  assert.equal(mouth(.53)[0],0);
  assert(mouth(.59)[0]<mouth(.59,{...layer,softLips:false})[0]);
  assert(mouth(.75,layer,art)[0]<.16&&art.teeth>.9);
  mouth(.75,{...layer,softLips:false},art);
  assert.equal(art.teeth,0);
  R.setLipKey(line,.75,'D',40);
  assert.deepEqual(mouth(.75,layer,art),require('./puppet').KIT.MOUTH.D);
  assert.equal(art.teeth,0);
  console.log('Lip hold lengths, adjacent keys, offsets, legacy timing, Hindi lip seal and teeth passed');
}

{
  const M=require('./motion'), L={start:1,dur:5,keys:[{t:0,x:.5,y:.5,s:1}],grips:{R:'cup'},
    gripTrack:[{t:.8,R:'flower',L:'mic',T:'ball'},{t:2.4,R:'',L:'cup'},{t:3,L:''}]};
  for(const cut of [1.8,2.5,3.4,3.6]){
    const [left,right]=TL.splitClip(L,cut,()=>2),trim=structuredClone(L);
    TL.trimStart(trim,cut,8);
    for(const clip of [left,right,trim]){
      for(let i=0;i<clip.dur*25;i++){
        const x=R.gripState(L,clip.start-L.start+i/25),y=R.gripState(clip,i/25);
        assert.deepEqual(x.grips,y.grips);
        for(const side of ['L','R','T'])
          assert(Math.abs((x.gripReach?.[side]||0)-(y.gripReach?.[side]||0))<1e-6);
      }
    }
  }
  assert(R.editGrip(L,'R',.8,'spoon'));
  assert(R.editGrip(L,'R',.84,'knife'));
  assert.deepEqual(R.gripState(L,.8).grips,{R:'spoon',L:'mic',T:'ball'});
  assert(R.editGrip(L,'R',.8001,'','remove'));
  assert.deepEqual(R.gripState(L,.8).grips,{R:'cup',L:'mic',T:'ball'});
  assert.equal(R.gripState(L,.84).grips.R,'knife');
  assert(R.editGrip(L,'R',0,'flower','all'));
  assert.deepEqual(R.gripState(L,2.5).grips,{R:'flower',L:'cup',T:'ball'});
  assert(!R.editGrip({...L,locked:true},'R',.8,'spoon'));
  assert(!R.editGrip(L,'R',-1,'spoon'));
  assert(M.presentItem(L,'R',0,2).joints.RpropPitch.some(p=>p.v>0));
  const manual=[{t:1,v:23}];
  assert.deepEqual(M.presentItem({...L,joints:{RpropPitch:manual}},'R',0,2).joints.RpropPitch,manual);
  const close=(x,y)=>assert(Math.abs(x-y)<1e-7);
  let poses=0;
  for(const d of [-1,1])for(const pitch of [-90,-45,0,45,90])for(const wrist of [-135,-45,0,45,135])
    for(const twist of [0,55,125])for(const item of ['cup','flower','spoon','knife']){
      const side=d>0?'L':'R',p=[3,10,-2],shapes=[],rods=[];
      M.grip({modeled:true,rod:(a,b)=>rods.push([a,b]),dot:()=>{},oval:(c,axes)=>shapes.push({c,axes})},
        d,p,side,{[side+'propPitch']:pitch,[side+'wrist']:wrist,[side+'twist']:twist},item,'#ddd');
      const [a,b]=rods[0],t={cup:1/3,flower:3/16,spoon:4/15,knife:3.8/8.1}[item];
      p.forEach((n,i)=>close(a[i]+(b[i]-a[i])*t,n));
      for(const {axes} of shapes)axes.forEach((v,i)=>axes.forEach((w,j)=>
        close(v.reduce((s,n,k)=>s+n*w[k],0),i===j?1:0)));
      if(item==='cup')shapes[0].c.forEach((n,i)=>close(shapes[1].c[i]-n,3.2*shapes[0].axes[1][i]));
      poses++;
    }
  console.log('Grip keys, cuts, reach, manual override and '+poses+' prop orientations passed');
}

// First and final poses should neutralize the shoulder even on reverse walks.
// Measure the local rotation relative to the parent to exclude trunk sway.
{
  const K=require('./kesar-rig'),V=require('./volume'),P=require('./puppet');
  const stop={},original=K.project;
  let map;
  try{
    K.project=pose=>{map=pose;throw stop};
    for(const preset of ['sheru_v1','tara_v1','moti_v1','kesar_v1']){
      const spec={kind:'human',body:'child',hair:{},acc:{},outfit:{},preset};
      const box=P.box(spec),total=4*9.2*box.h;
      const axis=(joint,k)=>{
        const v=[0,0,0];v[k]=1;
        const base=map[joint](0,0,0);
        return map[joint](...v).map((x,i)=>x-base[i]);
      };
      const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
      for(const backward of [false,true])for(const f of [0,.125,.375,1]){
        const placement={projection:1,total,style:'normal',at:total*f,backward};
        const draw=joints=>V.draw({getTransform:()=>({a:1,b:0})},spec,
          {action:'walk',stride:1,yaw:90,placement,h:480,x:0,y:0,joints},
          {expr:'neutral',blink:1},{lift:0,lean:0},[0,.3,0],box);
        assert.throws(()=>draw({}),e=>e===stop);
        const left=dot(axis('ArmL',1),axis('Body',2));
        const right=dot(axis('ArmR',1),axis('Body',2));
        assert(Math.abs(left+right)<1e-6);
        if(f===0||f===1)assert(Math.abs(left)<1e-6);
        else assert(Math.abs(left)>.35);
        assert.throws(()=>draw({Lreach:30,Lbend:0}),e=>e===stop);
        assert(Math.abs(dot(axis('ArmL',1),axis('Body',2))+.5)<1e-6);
        assert(Math.abs(dot(axis('ElbowL',1),axis('ArmL',1))-1)<1e-6);
      }
    }
  }finally{K.project=original}
  console.log('Shoulder rest, counter swing, reverse and manual elbow overrides passed');
}
{
  const line={start:0,dur:1,castId:'a',audioId:'r',text:'आ',lip:[[0,'X'],[.4,'D']]};
  const layer={castId:'a'},sc={lines:[line]};
  line.wordSync={id:'r',text:line.text,rows:[{w:'आ',t:.4,d:.5,shapes:'D'}]};
  const data=Array.from({length:50},(_,i)=>i<20?0:100);
  line.lipDetail={id:'r',dt:.02,data,bands:data.map(x=>[x,20,0])};
  const pose=(t,l=layer)=>R.smoothMouth(sc,l,t,R.talkState(sc,l,t));
  assert.equal(pose(.32)[0],0);
  assert(pose(.42)[0]>.075&&pose(.42)[0]<=.32);
  assert(pose(.42,{...layer,softLips:false})[0]>pose(.42)[0]);
  assert(pose(.65)[0]>.45);
  R.setLipKey(line,.42,'D',40);
  assert.deepEqual(pose(.42),require('./puppet').KIT.MOUTH.D);
  console.log('Hindi vowel attack, silence, sustained opening and keyed exception passed');
}
