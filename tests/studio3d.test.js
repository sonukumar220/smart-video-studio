'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const local=process.env.SVS_3D_STAGING||path.resolve(__dirname,'..');
const base=process.env.SVS_BASE_ROOT||local;
const S=require(path.join(local,'3d-studio.js')),V=require(path.join(local,'volume.js'));
const P=require(path.join(base,'puppet.js'));
require(path.join(base,'bg.js'));require(path.join(base,'bgdesi.js'));require(path.join(base,'bgmore.js'));
const C=require(path.join(base,'collection.js'));
assert(C.roles.length*40>=3000);
assert.equal(S.ANGLES.length,29);
const initial=S.makePreset(C,10,4);
assert.equal(initial.role,10);assert.equal(initial.variant,4);
assert.deepEqual(S.normalize(JSON.parse(JSON.stringify(initial)),C,P),initial);
const unsafe=S.normalize({...initial,role:999,skin:'url(x)',aspect:'__proto__',camera:{yaw:999,pitch:-999,zoom:99},pose:{headYaw:999,elbowLeft:undefined}},C,P);
assert.equal(unsafe.role,C.roles.length-1);assert.equal(unsafe.aspect,'landscape');
assert.equal(unsafe.camera.yaw,180);assert.equal(unsafe.camera.pitch,-65);assert.equal(unsafe.camera.zoom,1.6);
assert.equal(unsafe.pose.headYaw,90);assert.equal(unsafe.pose.elbowLeft,0);
assert.throws(()=>S.normalize({version:2},C,P),/संस्करण/);
const rig=S.buildRig({...initial,outfit:'#112233',skin:'#987654',hair:'#123456'},C).rig;
assert.equal(rig.outfit.top,'#112233');assert.equal(rig.skin,'#987654');assert.equal(rig.hair.color,'#123456');
// Minimal Canvas2D harness reads the *actual* depth-buffered renderer's pixels.
// No browser, GPU or optional native canvas package is needed for these regressions.
class FakeCanvas {
  constructor(w,h){this.width=w;this.height=h;this.ctx=new FakeContext(this);}
  getContext(){return this.ctx;}
}
class FakeContext {
  constructor(canvas){this.canvas=canvas;this.globalAlpha=1;this.data=null;this.drawn=[];}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0};}
  createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};}
  putImageData(image){this.data=image.data;}
  drawImage(c,...args){this.drawn.push([c.getContext().data, args]);}
  createRadialGradient(){return {addColorStop(){}};}
  fillRect(){} save(){} restore(){} translate(){} scale(){}
}
const model=C.human(10*40+3).rig;
function image(extra={},action='idle',time=.7){
  const canvas=new FakeCanvas(400,400),ctx=canvas.getContext();
  const st={x:200,y:330,h:240,lt:time,action,style:'volume',yaw:0,noShadow:true,...extra};
  V.draw(ctx,model,st,{expr:'neutral',blink:1},P.pose(model,action,time,{}),st.mouth||[0,.46,0],P.box(model));
  assert.equal(ctx.drawn.length,1,'must draw actual raster pixels');
  const [buffer,placement]=ctx.drawn[0];
  assert(buffer.some((v,i)=>i%4===3&&v===255),'must contain opaque character geometry');
  return crypto.createHash('sha256').update(buffer).update(JSON.stringify(placement)).digest('hex');
}
const defaultImage=image();
assert.equal(defaultImage,image({joints:S.nativeJoints({pose:S.defaultPose()})}),'zero manual controls preserve legacy action');
assert.notEqual(defaultImage,image({yaw:90}));
assert.notEqual(image({yaw:90}),image({yaw:180}));
assert.notEqual(defaultImage,image({pitch:55}));
for(const [id,,lo,hi] of S.ANGLES){
  const value=Math.round((hi>0?hi:lo)*.65);
  const joints=S.nativeJoints({pose:{[id]:value}});
  assert.equal(Object.keys(joints).length,1);
  assert.notEqual(defaultImage,image({joints,mouth:id==='jaw'?[Math.min(.7,value*.007),.5,0]:undefined}),'joint must influence rendered pixels: '+id);
}
assert.notEqual(image({},'walk',0),image({},'walk',.32));
assert.notEqual(defaultImage,image({grips:{L:'flower'}}),'native grip item must render');
console.log('3D workshop: '+(C.roles.length*40)+' catalog variants, state roundtrip, import validation, real rendered pixels, 29 pose controls, native hand props, yaw/pitch, motion and legacy compatibility passed.');
