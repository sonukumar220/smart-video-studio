// Offline end-to-end tests for five-hour planning, chapter timing, frame-clock browser encoder fallback,
// multi-chunk MP4 and validated local resume. No remote calls or real voice recordings.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {R,plan,renderIdentity,resumablePrepared,finish} from '../render-kit/lib.mjs';
const require=createRequire(import.meta.url),C=require('../core.js'),S=require('../store.js'),K=require('../3d-export.js'),M=require('../motion.js');
const {createCanvas}=require('../render-kit/node_modules/@napi-rs/canvas');
const scenes=Array.from({length:1000},(_,i)=>({id:'sc'+i,dur:18,layers:[{kind:'bg',proc:'g_fort_gate',start:0,dur:18,keys:[]}]}));
const long={ratio:'16:9',charStyle:'volume',cast:[],media:[],scenes};
const chapters=C.chapterPlan(18000);assert.equal(chapters.parts.length,60);assert.equal(chapters.parts.at(-1).end,18000);
assert.deepEqual(C.chapterPlan(360).parts.map(p=>p.seconds),[300,60]);
assert.equal(R.validateProjectDuration(long),18000);
const timing=R.timelineStarts(scenes);
assert.equal(timing.total,18000);assert.equal(R.sceneIndexAt(timing.starts,17999.99),999);assert.equal(R.sceneIndexAt(timing.starts,18*500),500);
assert.deepEqual(R.sceneWindow(1000,999,24),{first:984,last:1000,page:41,pages:42});
assert.equal(R.sliceProject(long,321,333).duration,234);assert.equal(R.timecode(18000),'05:00:00');
assert.throws(()=>R.validateProjectDuration({...long,scenes:[...scenes,{dur:1}]}),/अधिकतम/);
assert.throws(()=>R.sliceProject(long,0,99),/सीन/);
const chunks=plan({total:timing.total,settings:{res:'4k',fps:30},doc:long});
assert.equal(chunks.length,150);assert.equal(chunks.at(-1).f1,540000);
for(let i=1;i<chunks.length;i++)assert.equal(chunks[i].f0,chunks[i-1].f1);
const subset=R.sliceProject({ratio:'16:9',cast:[{id:'A',assetId:'a',useImage:true},{id:'B',assetId:'b',useImage:true}],media:[{assetId:'a'},{assetId:'b'}],scenes:[{dur:2,layers:[{castId:'A'}],lines:[{audioId:'voice-a',start:1}]},{dur:3,layers:[{castId:'B'}],lines:[{audioId:'voice-b',start:1}]}]},1,1);
assert.deepEqual(subset.assetIds.sort(),['a','voice-a']);assert.deepEqual(subset.doc.cast.map(c=>c.id),['A']);
const h=new S.History(60,12);h.push('1111');h.push('2222');h.push('3333');assert.equal(h.undoS.length,1);
const ap=R.chapterAudioPlan([{dur:3,voice:{assetId:'a',offset:-.5,vol:.25},lines:[{audioId:'b',start:2,vol:1}]},{dur:4,music:{assetId:'m',loop:true,vol:.2}}]);
assert.deepEqual(ap,[{assetId:'a',at:0,end:3,skip:.5,vol:.25,loop:false},{assetId:'b',at:2,end:3,skip:0,vol:1,loop:false},{assetId:'m',at:3,end:7,skip:0,vol:.2,loop:true}]);
const total=62.31,rounded=Math.ceil(total*30)/30;
assert.equal(K.plan(rounded,30,120).length,1870);
assert.ok(R.realtimeFrame(1000,63310,total,30).done);assert.ok(R.realtimeFrame(1000,4000,total,30).frame===90);
assert.deepEqual(R.sampleView({angles:[{t:0,yaw:0,pitch:0},{t:2,yaw:180,pitch:50}]},1,19),{yaw:90,pitch:25});
for(const k of ['headPitch','LhipOut','RhipOut'])assert.ok(M.bounds[k]);
console.log('5h exact timeline, 60 chapters, 1000 scenes, frame-safe 150 chunk plan, chapter audio schedule, 1870-frame 62.31s clip and bounded history passed');

const dir=fs.mkdtempSync(path.join(os.tmpdir(),'svs-long-'));
function probe(file,args){const r=spawnSync('ffprobe',['-v','error',...args,'-of','json',file],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout);}
try{
  const cv=createCanvas(320,180),ctx=cv.getContext('2d');
  cv.toBlob=(cb,mime,quality)=>cb(new Blob([cv.toBuffer('image/webp')],{type:'image/webp'}));
  const simple={ratio:'16:9',cast:[],scenes:[{dur:1,layers:[{kind:'bg',proc:'g_royal_garden',start:0,dur:1,keys:[]}]}]};
  const web=await K.exportClip({canvas:cv,duration:1,fps:8,maxDuration:120,render:t=>R.drawFrame(ctx,simple.scenes,[0],t,{getImg:()=>null},(w,h)=>createCanvas(w,h))});
  const wf=path.join(dir,'actual.webm');fs.writeFileSync(wf,Buffer.from(await web.blob.arrayBuffer()));
  const w=probe(wf,['-count_frames','-show_entries','format=duration:stream=nb_read_frames,width,height']);
  assert.equal(Number(w.format.duration),1);assert.equal(Number(w.streams[0].nb_read_frames),8);
  console.log('Actual offline frame-clock WebM: 1.000 second, 8 independently encoded frames (320×180)');

  // Three short MP4 chunks stand in for hundreds; same renderer entry point as PC.
  const renderDoc={ratio:'16:9',cast:[],scenes:[{dur:1.25,layers:[{kind:'bg',proc:'g_fort_gate',start:0,dur:1.25,keys:[]}]},{dur:1.25,trans:{type:'fade',dur:.4},layers:[{kind:'bg',proc:'g_royal_garden',start:0,dur:1.25,keys:[]}]}]};
  const job=path.join(dir,'job.json'),work=path.join(dir,'work'),out=path.join(dir,'result.mp4');
  fs.writeFileSync(job,JSON.stringify({title:'original-compact-test',settings:{res:'720',fps:4,tts:false,timing:'editor'},doc:renderDoc,assets:{}}));
  const cli=['render-kit/svs-render.mjs',job,'--work',work,'--out',out,'--res','720','--fps','4','--no-tts','--chunk-sec','1','--resume','--compact','--single'];
  const run=()=>{const r=spawnSync(process.execPath,cli,{encoding:'utf8',maxBuffer:1<<22});assert.equal(r.status,0,r.stdout+r.stderr);return r.stdout;};
  run();
  const prepared=JSON.parse(fs.readFileSync(path.join(work,'prepared.json'),'utf8'));
  assert.equal(prepared.chunks.length,3);assert.ok(!fs.readdirSync(work).some(n=>/^aud_.*\.(wav|flac)$/.test(n)));
  const output=probe(out,['-show_streams','-show_format']);
  assert.ok(output.streams.some(s=>s.codec_type==='audio'));assert.ok(output.streams.some(s=>s.codec_type==='video'&&s.width===1280&&Number(s.nb_frames)===10));
  const splitOut=path.join(dir,'forced-split.mp4'),limit=Math.floor(fs.statSync(out).size*.90);
  const pieces=finish(work,prepared.chunks.map(c=>path.join(work,'chunk_'+c.id+'.mp4')),splitOut,{maxBytes:limit});
  assert.ok(pieces.length>=2);assert.ok(!fs.existsSync(splitOut));
  for(const part of pieces){const bytes=fs.statSync(part).size,q=probe(part,['-show_streams','-show_format']);assert.ok(bytes>0&&bytes<limit);assert.ok(q.streams.some(s=>s.codec_name==='h264')&&q.streams.some(s=>s.codec_name==='aac'));assert.ok(Number(q.format.duration)>0);}
  console.log('Actual forced MP4 split: '+pieces.length+' playable H.264/AAC parts, each below '+limit+' bytes');
  const second=run();assert.equal((second.match(/verified chunk/g)||[]).length,3);
  fs.writeFileSync(path.join(work,'chunk_1.mp4'),'broken test chunk');
  const third=run();assert.match(third,/verified chunk 0 reused/);assert.match(third,/verified chunk 2 reused/);assert.doesNotMatch(third,/verified chunk 1 reused/);
  const original=renderIdentity(job,{res:'720',fps:4,tts:false},1);
  assert.ok(resumablePrepared(work,original));
  const data=JSON.parse(fs.readFileSync(job,'utf8'));data.title='updated';fs.writeFileSync(job,JSON.stringify(data));
  assert.equal(resumablePrepared(work,renderIdentity(job,{res:'720',fps:4,tts:false},1)),null);
  console.log('Real MP4 compact preparation + verified 3-chunk resume + corrupt-chunk repair + changed-job invalidation passed');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
