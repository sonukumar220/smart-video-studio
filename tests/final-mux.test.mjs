// Regression: final mux must retain every encoded frame even when AAC ends
// between the last picture's PTS and duration. Fixtures are local and silent.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {finish} from '../render-kit/lib.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'svs-final-mux-'));
function run(cmd,args){const r=spawnSync(cmd,args,{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout;}
const probe=f=>JSON.parse(run('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_type,nb_read_frames,duration,codec_name','-of','json',f])).streams;
try{
 for(const [fps,profile,mobile] of [[25,'baseline',true],[50,'high',false]]){
  const work=path.join(root,String(fps));fs.mkdirSync(work);
  const chunks=[{id:0,f0:0,f1:11},{id:1,f0:11,f1:31}],files=[];
  for(const c of chunks){
   const file=path.join(work,'chunk_'+c.id+'.mp4');files.push(file);
   const args=['-v','error','-y','-f','lavfi','-i','color=c='+(!c.id?'red':'green')+':s=1280x720:r='+fps,'-frames:v',String(c.f1-c.f0),'-c:v','libx264','-profile:v',profile,'-pix_fmt','yuv420p'];
   if(mobile)args.push('-level','3.1','-bf','0','-refs','1');
   run('ffmpeg',[...args,file]);
  }
  const videoSeconds=31/fps,seconds=videoSeconds-.008,settings={res:'720',fps,mobileAVC:mobile};
  fs.writeFileSync(path.join(work,'prepared.json'),JSON.stringify({total:seconds,settings,doc:{ratio:'16:9'},chunks}));
  const audio=path.join(work,'audio.m4a');
  const makeAudio=d=>run('ffmpeg',['-v','error','-y','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t',String(d),'-c:a','aac',audio]);
  makeAudio(seconds);
  const out=path.join(work,'result.mp4');finish(work,files,out,{split:false});
  const [v,a]=probe(out);assert.equal(Number(v.nb_read_frames),31);
  assert.equal(v.codec_name,'h264');assert.equal(a.codec_name,'aac');
  assert.ok(Math.abs(Number(v.duration)-videoSeconds)<.001);
  assert.ok(Math.abs(Number(a.duration)-seconds)<.003);
  run('ffmpeg',['-v','error','-xerror','-i',out,'-f','null','-']);
  const bytes=fs.readFileSync(out);
  makeAudio(seconds/2);
  assert.throws(()=>finish(work,files,out,{split:false}),/फ़्रेम या आवाज़/);
  assert.deepEqual(fs.readFileSync(out),bytes);
  assert.ok(files.every(f=>fs.existsSync(f)));
  console.log(fps+' FPS: 31 final frames preserved; bad audio rejected without replacing verified output.');
 }
}finally{fs.rmSync(root,{recursive:true,force:true});}
