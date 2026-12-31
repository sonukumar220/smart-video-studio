// node tests/batch-recovery.cjs • exercise real queue and movie code with a stub recorder.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const read=p=>fs.readFileSync(require.resolve(p),'utf8')
const movie=read('../movie.js'),story=read('../story-video.js')
const source=movie.slice(0,movie.indexOf(';(function()'))+movie.slice(movie.indexOf(" run('filmLocal'"),movie.lastIndexOf('})()'))
const queue=story.slice(story.indexOf(' function batchRecovery('),story.indexOf(' // ZIP32:'))
// Real MP4 sample entries, local test data only. No speech service.
const {execFileSync}=require('node:child_process')
const probe=require('../join-mp4.js')
function clip(audio,seconds='2'){
 const bytes=execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=c=blue:s=128x96:r=25',
  ...(audio?['-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-c:a','aac']:[]),
  '-t',seconds,'-c:v','libx264','-profile:v','baseline','-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4','-'])
 return new Blob([bytes],{type:'video/mp4'})
}
const muted=clip(false),withTrack=clip(true),short=clip(true,'1.5')
async function exercise(mode){
 const jobs=[{id:'project',title:'test'}],j=jobs[0],urls=new Set(),seen=[],notes=[],parts=[],doc={scenes:[{dur:2},{dur:2},{dur:2}]}
 const linked=[]
 let failure=mode==="gap"?0:2,record,paused=false,bad=false,cancelDuringCheck=false
 const testAudio=['line','music','voice','captions','cached','truncated','freshTail','unknown','joined','joinedTail','combinedShort','stopJoin'].includes(mode)
 if(testAudio){
  failure=0
  if(mode==='music')doc.scenes[1].music={assetId:'music'}
  else if(mode==='voice')doc.scenes[1].voice={assetId:'voice'}
  else doc.scenes[1].lines=[{text:'test',audioId:mode==='captions'?null:'clip'}]
 }
 const location={hash:'#workbench/story'},perScene={checked:true},batch={},status={}
 const window={MediaRecorder:{isTypeSupported:()=>true},recordStoryBatch:async b=>{
  try{
   const ok=await record(doc,t=>notes.push(t),()=>paused,new AbortController().signal,j.id,b)
   return {ok:ok!==false,paused,joined:b.joined}
  }catch(e){return {error:e.message}}
 }}
 const ctx={window,location,crypto,TextEncoder,perScene,batch,jobs,status,buttons:[],box:{scrollIntoView(){}},draw(){},confirm:()=>true,
  URL:{createObjectURL:b=>{const u=URL.createObjectURL(b);urls.add(u);return u},revokeObjectURL:u=>{urls.delete(u);URL.revokeObjectURL(u)}},
  busy:false,running:false,halt:false,go:p=>location.hash='#'+p,openBatch:id=>location.hash='#p/'+id+'/editor',
  getP:()=>({}),SVSStore:{loadDoc:()=>doc},setTimeout:fn=>fn(),
  document:{createElement:()=>({style:{}})},HTMLCanvasElement:{prototype:{captureStream:true}},
  el:id=>({value:id==='filmRes'?'720':'25',replaceChildren(){},closest:()=>({}),scrollIntoView(){}}),
  R:{projectLength:()=>6,timecode:String},scan:()=>true,link:(_,name)=>linked.push(name),run:(id,fn)=>record=fn,
  cache(){if(mode==='blocked')throw Error('private mode');return {close(){}}},
  chunk(db,k,value){if(mode==='unreadable'||value)throw Error('storage unavailable')},
  checkPicture:b=>{if(cancelDuringCheck){paused=true;return false}return !bad||b!==parts[0]},
  Editor:{film:{record:g=>{
    seen.push(g.first)
    if(g.first===failure)throw Error('interrupted')
    if(testAudio){
      if(mode==='combinedShort')return clip(true,'1.84')
      if(mode==='unknown'&&seen.length===2)return new Blob(['?'],{type:'video/mp4'})
      if(mode==='freshTail'&&seen.length===2)return short
      const missing=mode==='captions'||(g.first===2&&seen.length===2&&!['joined','joinedTail','stopJoin'].includes(mode))
      return missing?muted:withTrack
    }
    const b=new Blob(['movie'+g.first],{type:'video/mp4'});parts.push(b);return b
  }}},SVSJoin:{timing:b=>mode==='gap'&&b===parts[0]?{ok:false,reason:'वीडियो में 0.40 सेकंड का अंतर है'}:{ok:true},join:blobs=>new Blob(blobs,{type:'video/mp4'})}
 }
 if(testAudio){
  ctx.SVSJoin={...probe,join:async blobs=>mode==='joined'?muted:mode==='joinedTail'?clip(true,'5.60'):probe.join(blobs)}
  if(mode==='stopJoin'){
   ctx.SVSJoin.timing=async(b,signal,sec)=>{
    if(sec===6)paused=true
    return probe.timing(b,signal,sec)
   }
  }
  if(mode==='cached'||mode==='truncated'){
   const damaged=mode==='cached'?muted:short
   ctx.chunk=(_db,key,value)=>value?undefined:key.endsWith('-1')?damaged:withTrack
  }
 }
 vm.runInNewContext(source+'\n'+queue,ctx)
 await batch.onclick()
 if(testAudio){
  if(mode==='captions'||mode==='cached'||mode==='truncated'){
   assert.equal(j.done,true)
   assert.deepEqual(seen,mode==='captions'?[1,2,3]:[2])
   assert.equal(j.parts.length,1)
   assert.equal(!!(await probe.codecs(j.parts[0].blob)).soun,mode!=='captions')
  }else if(mode==='stopJoin'){
   assert.equal(j.done,undefined)
   assert.equal(j.checkpoints.size,3)
   assert.equal(j.parts,undefined)
   assert.equal(linked.length,3)
   paused=false
   ctx.SVSJoin.timing=probe.timing
   await batch.onclick()
   assert.deepEqual(seen,[1,2,3])
   assert.equal(j.done,true)
   assert.equal(j.parts.length,1)
   assert.equal(j.checkpoints.size,0)
  }else if(['joined','joinedTail','combinedShort'].includes(mode)){
   assert.equal(j.done,true)
   assert.equal(linked.length,3,'incomplete full MP4 was offered')
   assert.match(notes.at(-1),mode==='joined'?/ऑडियो ट्रैक/:/अंत में .* सेकंड कम/)
   assert.deepEqual(seen,[1,2,3])
   assert.equal(j.parts.length,3)
   for(const p of j.parts)assert.ok((await probe.codecs(p.blob)).soun)
  }else{
   assert.equal(j.parts,undefined,'missing audio entered completed ZIP for '+mode)
   assert.equal(j.checkpoints.size,2)
   assert.match(notes.at(-1),mode==='freshTail'?/2 .*अंत/:/2 .*ऑडियो ट्रैक/)
   await batch.onclick()
   assert.deepEqual(seen,[1,2,3,2])
   assert.equal(j.done,true)
   assert.ok((await probe.codecs(j.parts[0].blob)).soun)
  }
  for(const url of urls)URL.revokeObjectURL(url)
  console.log(mode,'track check passed')
  return
 }
 assert.equal(j.parts,undefined) // no partial files in the completed ZIP
 if(mode==='gap'){
  assert.equal(urls.size,2)
  assert.equal(j.checkpoints.size,2)
  assert.match(notes.at(-1),/1 .*0.40 सेकंड का अंतर/)
  await batch.onclick()
  assert.deepEqual(seen,[1,2,3,1])
  assert.equal(j.done,true)
  assert.equal(j.checkpoints.size,0)
  URL.revokeObjectURL(j.parts[0].url)
  console.log('missing fragment excluded from recovery')
  return
 }
 assert.equal(urls.size,1)
 assert.equal(j.error,'interrupted')
 const row={children:[],append(el){this.children.push(el)}}
 ctx.showRecovery(j,row)
 assert.equal(row.children[1].download,'project-partial-001.mp4')
 assert.equal(await (await fetch(row.children[1].href)).text(),'movie1')
 cancelDuringCheck=true;await batch.onclick()
 assert.equal(j.state,'रुका');assert.equal(urls.size,1)
 cancelDuringCheck=paused=false
 if(mode==='revision')doc.scenes[0].dur=2.5
 if(mode==='corrupt')bad=true
 if(mode==='group')perScene.checked=false
 failure=0
 await batch.onclick()
 const replay=mode==='revision'||mode==='corrupt'
 assert.deepEqual(seen,mode==='group'?[1,2,1]:replay?[1,2,1,2,3]:[1,2,2,3])
 assert.equal(j.done,true);assert.equal(j.parts.length,1)
 assert.equal(await j.parts[0].blob.text(),mode==='group'?'movie1':'movie1movie2movie3')
 assert.equal(urls.size,1);assert.equal(j.checkpoints.size,0)
 await batch.onclick();assert.equal(urls.size,1)
 URL.revokeObjectURL(j.parts[0].url)
 console.log(mode,'passed')
}
;(async()=>{for(const mode of ['blocked','unreadable','quota','revision','corrupt','group','gap','line','music','voice','captions','cached','truncated','freshTail','unknown','joined','joinedTail','combinedShort','stopJoin'])await exercise(mode)})().catch(e=>{console.error(e);process.exitCode=1})
// A cached editor can open before the last hashchange listener aborts the old task.
async function routeOrder(){
 const code=story.slice(story.indexOf(' function openBatch('),story.indexOf(' function batchRecovery('))
 const events=new EventTarget(),location={hash:'#workbench/story'}
 let changing=true
 const open=Function('document','window','location','go',code+';return openBatch')(events,events,location,dest=>{
  location.hash='#'+dest
  events.dispatchEvent(Object.assign(new Event('movie-open'),{detail:'warm'}))
 })
 const ready=open('warm').then(()=>assert.equal(changing,false))
 await Promise.resolve();changing=false
 await ready
 console.log('warm editor turn passed')
}
routeOrder().catch(e=>{console.error(e);process.exitCode=1})

// Keep chapter boundaries and expected lengths on the renderer clock.
function chapterClock(){
 const R=require('../render.js')
 const M=Function(movie.slice(0,movie.indexOf(';(function()'))+';return MovieTools')()
 const scenes=Array.from({length:300},()=>({dur:.1}))
 const before=JSON.stringify(scenes)
 const groups=M.chapters(scenes,65)
 assert.deepEqual(groups.map(g=>[g.first,g.last,g.sec]),[[1,130,65],[131,260,65],[261,300,20]])
 assert.equal(groups.reduce((n,g)=>n+g.sec,0),R.projectLength({scenes}))
 assert.equal(M.chapters(scenes,0).length,300)
 assert.equal(JSON.stringify(scenes),before)
 assert.throws(()=>M.chapters([{dur:0}]),/अवधि/)
 console.log('Chapter duration matches short-scene playback')
}
chapterClock()
