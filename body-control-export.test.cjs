const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const src=fs.readFileSync(require('node:path').join(__dirname,'body-control.js'),'utf8');
const segment=src.slice(src.indexOf('  let exporting = false;'),src.indexOf('  // ---------------- wire up'));
function env(mode, frameCount=375){
 let now=0;const messages=[], downloads=[], buttons={}, tracks=[], timed=[];
 const blob=new Blob([Buffer.alloc(4000)],{type:'video/webm'});
 const scene={dur:15,fps:25}, canvas={width:1280,height:720,getContext(){return{}},captureStream(){return{getTracks(){return[{stop(){tracks.push(true)}}]}}}};
 class Recorder{static isTypeSupported(s){return s.includes('mp4')} constructor(){this.state='inactive'}start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(mode==='empty'?[]:[Buffer.alloc(5000)],{type:'video/mp4'})});this.onstop?.()}}
 const doc={hidden:false,createElement(tag){if(tag==='a')return{click(){downloads.push(this.download)}};return{videoWidth:1280,videoHeight:720,duration:mode==='wrong-duration'?2:15,removeAttribute(){},load(){},set src(v){this.onloadeddata?.()}}}};
 const window={MediaRecorder:Recorder,SVS3DExport:{async exportClip(o){assert.equal(o.duration,15); assert.equal(o.fps,25);o.render(0);o.progress('video',1);return {blob,frames:frameCount,duration:15}}}};
 const ctx={Blob,Error,Promise,URL:{createObjectURL(){return'blob:mock'},revokeObjectURL(){}},document:doc,window,MediaRecorder:Recorder,performance:{now:()=>now},setTimeout(fn,ms){if(ms<1000){now+=ms;return queueMicrotask(fn)};timed.push(fn);return timed.length},clearTimeout(){},Math,JSON,renderScene(){},say:s=>messages.push(s),st:{scene,sceneRigs:{},sceneBg:{}},$:s=>s==='#bc-scene'?canvas:buttons[s]||=( {disabled:false,textContent:''})};
 vm.createContext(ctx);vm.runInContext(segment+';globalThis.run=exportVideo;',ctx);
 return {ctx,messages,downloads,buttons,tracks};
}
(async()=>{
 for(const [mode,want] of [['empty','webm'],['wrong-duration','webm'],['ok','mp4']]){
  const e=env(mode);await e.ctx.run(true);
  assert.deepEqual(e.downloads,['sharir-ang-video.'+want]);assert.equal(e.tracks.length,1);assert(Object.values(e.buttons).every(b=>!b.disabled));assert(e.messages.at(-1).includes('15 सेकंड'));
  if(want==='webm')assert(e.messages.at(-1).includes('MP4 में सही समय या फ़ाइल नहीं मिली'));
 }
 const e=env('ok');await e.ctx.run(false);assert.deepEqual(e.downloads,['sharir-ang-video.webm']);assert.equal(e.tracks.length,0);
 const broken=env('ok',374);await assert.rejects(()=>broken.ctx.run(false), /सभी वीडियो फ़्रेम/);assert.equal(broken.downloads.length,0);assert(Object.values(broken.buttons).every(b=>!b.disabled));
 console.log('PASS: empty and wrong-duration MP4 fallback; valid MP4; exact WebM; incomplete frame rejection; cleanup.');
})().catch(e=>{console.error(e);process.exitCode=1});
