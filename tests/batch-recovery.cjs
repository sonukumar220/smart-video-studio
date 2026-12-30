// node tests/batch-recovery.cjs • exercise real queue and movie code with a stub recorder.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const read=p=>fs.readFileSync(require.resolve(p),'utf8')
const movie=read('../movie.js'),story=read('../story-video.js')
const source=movie.slice(0,movie.indexOf(';(function()'))+movie.slice(movie.indexOf(" run('filmLocal'"),movie.lastIndexOf('})()'))
const queue=story.slice(story.indexOf(' function batchRecovery('),story.indexOf(' // ZIP32:'))
async function exercise(mode){
 const jobs=[{id:'project',title:'test'}],j=jobs[0],urls=new Set(),seen=[],notes=[],parts=[],doc={scenes:[{dur:2},{dur:2},{dur:2}]}
 let failure=mode==="gap"?0:2,record,paused=false,bad=false,cancelDuringCheck=false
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
  R:{projectLength:()=>6,timecode:String},scan:()=>true,link(){},run:(id,fn)=>record=fn,
  cache(){if(mode==='blocked')throw Error('private mode');return {close(){}}},
  chunk(db,k,value){if(mode==='unreadable'||value)throw Error('storage unavailable')},
  checkPicture:b=>{if(cancelDuringCheck){paused=true;return false}return !bad||b!==parts[0]},
  Editor:{film:{record:g=>{
    seen.push(g.first)
    if(g.first===failure)throw Error('interrupted')
    const b=new Blob(['movie'+g.first],{type:'video/mp4'});parts.push(b);return b
  }}},SVSJoin:{timing:b=>mode==='gap'&&b===parts[0]?{ok:false,reason:'वीडियो में 0.40 सेकंड का अंतर है'}:{ok:true},join:blobs=>new Blob(blobs,{type:'video/mp4'})}
 }
 vm.runInNewContext(source+'\n'+queue,ctx)
 await batch.onclick()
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
;(async()=>{for(const mode of ['blocked','unreadable','quota','revision','corrupt','group','gap'])await exercise(mode)})().catch(e=>{console.error(e);process.exitCode=1})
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
