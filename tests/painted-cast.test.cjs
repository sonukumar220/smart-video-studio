// Check the actual shared data, artwork and the silent/recorded caption contract.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const PA=require('../painted-cast.js'),P=require('../puppet.js'),R=require('../render.js'),B=require('../bg.js'),L=require('../lipsync.js'),S=require('../story-video.js');
let canvas;try{canvas=require('@napi-rs/canvas')}catch(e){canvas=require('../render-kit/node_modules/@napi-rs/canvas')}
assert.equal(PA.library10.reduce((n,x)=>n+x[2].length,0),1934);assert.equal(PA.picture21.reduce((n,x)=>n+x[2].length,0),2000);
assert.equal(new Set(PA.picture21.map(x=>x[1])).size,67);assert.equal(PA.record(2000).file,'chitra21-0');assert.equal(PA.record(4000),undefined);
let count=0;
(async()=>{for(const id of [66,1999,2000,3999]){
 const rec=PA.record(id),file=path.join(__dirname,'..','people-'+rec.file+'.webp'),im=await canvas.loadImage(fs.readFileSync(file));
 assert(rec.x>=0&&rec.y>=0&&rec.x+rec.w<=im.width&&rec.y+rec.h<=im.height,'invalid crop '+id);
 for(const action of ['idle','walk','wave','explain']){
  const cv=canvas.createCanvas(240,300),c=cv.getContext('2d'),spec={acc:{original10:id,...(id<2000?{pose11:action}:{})}},st={x:120,y:275,h:250,action,lt:.44,alpha:1,style:'desi2d',talking:true,mouth:[.6,.5,0]};
  assert(PA.drawWithPose(P,c,rec,im,spec,st));assert(c.getImageData(0,0,240,300).data.some((n,k)=>k%4===3&&n>180));count++;
 }
 assert.equal(PA.drawWithPose(P,canvas.createCanvas(100,100).getContext('2d'),rec,im,{acc:{original10:id,motionRig18:true}},{style:'volume',h:40,x:50,y:90}),id>=2000);
}
let n=0;const api={uid:()=>String(++n),P,R,B,L,A:{decorate(){}},role:()=>null};const txt='आज पौधों को पानी देना है।';const silent=S.build(txt,'16:9','village',null,api);assert.equal(silent.doc.subtitles,true);assert.equal(silent.assets.size,0);
const samples=Float32Array.from({length:24000},(_,k)=>.2*Math.sin(k/9)),buf={numberOfChannels:1,sampleRate:24000,length:samples.length,getChannelData:()=>samples};const voiced=S.build(txt,'16:9','village',buf,api);assert.equal(voiced.doc.subtitles,false);assert.equal(voiced.assets.size,1);console.log(count+' rendered painted poses and caption defaults passed');})().catch(e=>{console.error(e);process.exitCode=1});
