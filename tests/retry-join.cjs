// Offline batch integration. No recording, editor or TTS during retry.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const {execFileSync:run}=require('node:child_process')
const read=file=>fs.readFileSync(require.resolve('../'+file+'.js'),'utf8')
const movie=read('movie'),story=read('story-video'),probe=require('../join-mp4.js')
const core=movie.slice(0,movie.indexOf(';(function()'))
const retry=story.slice(story.indexOf(' function batchRecovery('),story.indexOf(' // ZIP32:'))
const zip=story.slice(story.indexOf(' const zipMode='),story.indexOf(' function draw(){',story.indexOf(' const zipMode=')))
function clip(color,seconds=2,audio=true){
 const b=run('ffmpeg',['-v','error','-f','lavfi','-i','color=c='+color+':s=128x96:r=25',
  ...(audio?['-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-c:a','aac']:[]),
  '-t',String(seconds),'-c:v','libx264','-profile:v','baseline','-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4','-'])
 return new Blob([b],{type:'video/mp4'})
}
class Node {
 constructor(){this.children=[];this.style={};this.dataset={}}
 append(...args){this.children.push(...args)}
 replaceChildren(){this.children=[]}
 before(){} after(){} setAttribute(){} click(){this.onclick?.()}
}
const doc={scenes:[{dur:2,voice:{assetId:'sample'}},{dur:2}]}
const blobs=[clip('blue'),clip('red')],active=new Map(),j={id:'abc',title:'नदी'},jobs=[j],batch={},pack=new Node()
let next=0,recordings=0,record,mode='fail',notes=[]
const location={hash:'#workbench/story'}
const window={MediaRecorder:{isTypeSupported:()=>true},recordStoryBatch:async b=>{
 const ok=await record(doc,s=>notes.push(s),()=>false,new AbortController().signal,j.id,b)
 return {ok:ok!==false,joined:b.joined,splitReason:b.splitReason,warnings:1}
}}
const ctx={AbortController,crypto,TextEncoder,window,location,jobs,batch,pack,Blob,performance,status:{},perScene:{checked:true},buttons:[],
 busy:false,running:false,halt:false,confirm:()=>true,box:{scrollIntoView(){}},setTimeout:fn=>fn(),getP:()=>({}),
 HTMLCanvasElement:{prototype:{captureStream:true}},document:{createElement:()=>new Node()},
 go:p=>location.hash='#'+p,openBatch:id=>location.hash='#p/'+id+'/editor',SVSStore:{loadDoc:()=>doc},
 URL:{createObjectURL:b=>{const id='blob:'+(next++);active.set(id,b);return id},revokeObjectURL:id=>active.delete(id)},
 el:id=>({value:id==='filmRes'?'720':'25',replaceChildren(){},closest:()=>({}),scrollIntoView(){}}),
 R:{projectLength:()=>4,timecode:String},scan:()=>true,link(){},run:(_,fn)=>record=fn,cache(){throw Error('blocked')},
 Editor:{film:{record:g=>{recordings++;return blobs[g.first-1]}}},
 checkPicture:()=>({ok:mode!=="dark",reason:"black",samples:[]}),
 SVSJoin:{...probe,join:async (parts,signal,step)=>{
  if(mode==='fail')throw Error('temporary')
  if(mode==='wait')return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))
  if(mode==='short')return clip('blue',3)
  if(mode==='silent')return clip('blue',4,false)
  return probe.join(parts,signal,step)
 }}
}
const ui=story.slice(story.indexOf(' function draw(){',story.indexOf(' const zipMode=')),story.indexOf(' function enqueue(raw'))
Object.assign(ctx,{list:new Node(),files:{},add:{},runButton:{},saved:{},stop:{},listState(){}})
vm.runInNewContext(core+'\n'+movie.slice(movie.indexOf(" run('filmLocal'"),movie.lastIndexOf('})()'))+'\n'+retry+zip+ui+
 '\nMovieTools.pictureCheck=checkPicture',ctx)
const button=()=>ctx.list.children[0].children.find(n=>n.textContent?.includes('फिर जोड़ें'))
;(async()=>{
 await batch.onclick()
 assert.equal(recordings,2);assert.equal(j.parts.length,2)
 assert.ok(button(),'missing retry button after a failed join')
 const old=j.parts
 await pack.onclick()
 assert.equal(active.size,3)
 for(mode of ['fail','dark','short','silent','wait']){
  const action=button().onclick()
  if(mode==='wait'){
   ctx.list.children[0].children.find(n=>n.textContent?.includes('जोड़ना रोकें')).onclick()
  }
  await action
  assert.match(ctx.status.textContent,({fail:/temporary/,dark:/black/,short:/अंत में/,silent:/ऑडियो ट्रैक/,wait:/जोड़ना रोका/})[mode])
  assert.equal(ctx.busy,false);assert.equal(j.parts,old)
  assert.ok(old.every(p=>active.has(p.url)));assert.equal(active.size,3)
  assert.equal(recordings,2)
 }
 mode='ok'
 await button().onclick()
 assert.equal(recordings,2);assert.equal(button(),undefined)
 assert.equal(j.parts.length,1);assert.equal(active.size,1)
 assert.match(j.state,/1 सुझाव/)
 assert.equal(j.parts[0].name,'abc-नदी.mp4')
 assert.equal((await probe.timing(j.parts[0].blob,null,4)).ok,true)
 assert.equal((await probe.codecs(j.parts[0].blob)).soun,'mp4a')
 await pack.onclick()
 const archive=[...active.values()].find(b=>b.type==='application/zip')
 const bytes=run('python3',['-c',`import zipfile,sys,io
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert z.testzip() is None and z.namelist()==['1-abc-नदी.mp4']
sys.stdout.buffer.write(z.read(z.namelist()[0]))`],{input:Buffer.from(await archive.arrayBuffer())})
 assert.deepEqual(bytes,Buffer.from(await j.parts[0].blob.arrayBuffer()))
 console.log('Retry preserved originals on failure, black frames, short output, missing audio and cancel. Joined ZIP matches without recording again.')
})().catch(e=>{console.error(e);process.exitCode=1})
