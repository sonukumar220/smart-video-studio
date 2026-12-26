// Offline regression for editor -> MP4 prepare: deterministic original test signal (not music or stored voice).
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { prepare, R, PUP, renderChunk, finish } from '../render-kit/lib.mjs';

const dir=mkdtempSync(path.join(tmpdir(),'svs-timing-'));
function signal(){
  const rate=16000,n=rate/2,b=Buffer.alloc(44+n*2);
  b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);
  b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)b.writeInt16LE(Math.round(12000*Math.sin(i*2*Math.PI*330/rate)),44+i*2);
  return b.toString('base64');
}
function rms(wave,from,to){
  const r=spawnSync('ffmpeg',['-v','error','-ss',String(from),'-t',String(to-from),'-i',wave,'-f','s16le','-ac','1','-ar','48000','-'],{maxBuffer:1<<22});
  assert.equal(r.status,0,String(r.stderr));let total=0;
  for(let i=0;i<r.stdout.length;i+=2){const sample=r.stdout.readInt16LE(i);total+=sample*sample;}
  return Math.sqrt(total/(r.stdout.length/2));
}
const cast=[{id:'a',name:'राजा',rig:PUP.fromPreset('kisan')},{id:'b',name:'रानी',rig:PUP.fromPreset('mahila')}];
const doc={ratio:'16:9',cast,scenes:[{
  id:'sc',dur:5,cam:{mode:'none'},layers:[{id:'bg',kind:'bg',proc:'g_royal_garden',start:0,dur:5,keys:[]},
  ...cast.map((c,i)=>({id:c.id,kind:'char',castId:c.id,name:c.name,start:0,dur:5,action:'idle',keys:[{t:0,x:.3+i*.4,y:.95,s:.48}]}))],
  // Deliberately out of chronological order to test subtitle sorting.
  lines:[{castId:'b',text:'मैं यहाँ हूँ।',start:3,dur:.8,vol:1,audioId:'beep'},
         {castId:'a',text:'हार्दिक स्वागत।',start:1.2,dur:.6,vol:.25,audioId:'beep'}]
}]};
const fixture={title:'offline-parity-fixture',settings:{res:'720',fps:4,tts:false,timing:'editor'},doc,assets:{beep:{type:'audio/wav',data:signal()}}};
try{
  const job=path.join(dir,'fixture.json');
  writeFileSync(job,JSON.stringify(fixture));
  const work=path.join(dir,'editor'), prep=await prepare(job,work);
  assert.equal(prep.doc.scenes[0].dur,5);
  assert.deepEqual(prep.doc.scenes[0].lines.map(l=>[l.start,l.dur]),[[3,.8],[1.2,.6]]);
  const captions=readFileSync(path.join(work,'subtitles.srt'),'utf8');
  assert.equal(captions,R.captionFile(prep.doc.scenes,'srt'));
  assert.match(captions,/00:00:01,200 --> 00:00:01,800/);
  assert.match(captions,/00:00:03,000 --> 00:00:03,800/);
  const mix=path.join(work,'aud_0.wav'), quiet=rms(mix,1.3,1.6), loud=rms(mix,3.1,3.4);
  assert.ok(rms(mix,.1,.5)<2,"editor initial silence is preserved");
  assert.ok(quiet>100 && loud/quiet>3.8 && loud/quiet<4.2,`gain ratio = ${loud/quiet}`);
  const auto=await prepare(job,path.join(dir,'auto'),{settings:{timing:'reflow'}});
  assert.equal(auto.doc.scenes[0].lines[0].start,.35);
  assert.ok(auto.doc.scenes[0].lines[1].start>auto.doc.scenes[0].lines[0].start);
  assert.ok(auto.doc.scenes[0].dur<5);
  console.log('Editor timeline, independent gains, silence, sorted captions and explicit reflow passed');
  if(process.argv.includes('--video')){
    const chunk=path.join(work,'clip.mp4');
    await renderChunk(path.join(work,'prepared.json'),0,chunk);
    const out=path.join(work,'result.mp4');
    finish(work,[chunk],out);
    const check=spawnSync('ffprobe',['-v','error','-show_streams','-of','json',out],{encoding:'utf8'});
    assert.equal(check.status,0);const streams=JSON.parse(check.stdout).streams;
    assert.ok(streams.some(x=>x.codec_type==='video'&&x.width===1280&&x.height===720));
    assert.ok(streams.some(x=>x.codec_type==='audio'));
    console.log('Completed offline MP4 with video and audio streams');
  }
}finally{rmSync(dir,{recursive:true,force:true});}
