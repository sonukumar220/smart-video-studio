const assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('./render-kit/node_modules/@napi-rs/canvas');
const M=require('./motion'),P=require('./palace'),R=require('./render'),T=require('./timeline'),LS=require('./lipsync');
(async()=>{
  const layer={id:'l',castId:'p',kind:'char',action:'idle',start:0,dur:6,keys:[{x:.5,y:.92,s:.77,t:0}],useRig:true};
  const sc={layers:[layer],dur:6,lines:[]};
  M.set(layer,'Rarm',0,0);M.set(layer,'Rarm',4,100);assert.equal(M.sample(layer,2).Rarm,50);
  const [a,b]=T.splitClip(layer,2,()=>1);
  assert.equal(M.sample(a,2).Rarm,M.sample(b,0).Rarm);
  T.trimStart(b,3,6);assert.equal(M.sample(b,0).Rarm,M.sample(layer,3).Rarm);
  const sound=new Float32Array(32000);
  for(let j=4000;j<16000;j++)sound[j]=.44*Math.sin(j*.11);
  const lip=LS.analyze(sound,16000);
  sc.lines=[{castId:'p',start:1,dur:2,lip,audioId:'voice',sub:false}];
  assert.equal(R.talkState(sc,layer,1.1).vis,'X');
  assert.notEqual(R.talkState(sc,layer,1.6).vis,'X');
  assert.equal(R.talkState(sc,{...layer,castId:'other'},1.6).talking,false);
  assert.equal(R.talkState(sc,{...layer,lipOffset:500},1.6).vis,'X');
  assert.equal(R.talkState(sc,{...layer,lipMode:'off'},1.6).talking,false);
  const c=createCanvas(242,242),x=c.getContext('2d');
  const img=await loadImage(__dirname+'/'+P.file('king')),rig=P.actor('king').rig;
  const frame=()=>{R.drawScene(x,sc,1.5,{getSpec:()=>rig,getImg:()=>img,transparent:true});return c.toBuffer('image/png')};
  for(const useRig of [false,true]){
    layer.useRig=useRig;layer.yaw=0;
    layer.lipMode='off';const quiet=frame();layer.lipMode='auto';assert.notDeepEqual(quiet,frame());
  }
  delete layer.joints;
  let n=0;
  for(const s of ['R','L'])for(const item of Object.keys(M.items).filter(Boolean)){
    layer.grips={[s]:item};
    const views=new Set();
    for(let i=0;i<8;i++){
      layer.yaw=i*45;
      const image=frame();
      assert(image.length>1200);
      views.add(image.toString('base64'));n++;
    }
    assert.equal(views.size,8);
  }
  layer.yaw=0;layer.grips={R:'knife'};
  const original=frame();
  M.set(layer,'Rwrist',0,80);assert.notDeepEqual(original,frame());
  console.log(n,'hand/prop/angle renders, lip timing, visibility and split tests passed');
})().catch(e=>{console.error(e);process.exitCode=1});
