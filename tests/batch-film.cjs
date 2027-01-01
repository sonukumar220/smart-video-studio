// Offline integration: real queue, chapter verification, MP4 muxer and ZIP.
// Synthetic H.264/AAC recordings, stubbed DOM and pixel probe. Node 20+, FFmpeg, Python.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {execFileSync:run}=require('node:child_process'),probe=require('../join-mp4.js')
const read=f=>fs.readFileSync(require.resolve('../'+f+'.js'),'utf8')
const story=read('story-video'),movie=read('movie')
const core=movie.slice(0,movie.indexOf(';(function()'))
const record=movie.slice(movie.indexOf(" run('filmLocal'"),movie.lastIndexOf('})()'))
const queue=story.slice(story.indexOf(' function batchRecovery('),story.indexOf(' function enqueue(raw'))
class Element{
 constructor(){this.style={};this.children=[];this.dataset={}}
 before(...nodes){controls.push(...nodes)} after(...nodes){controls.push(...nodes)}
 append(...nodes){this.children.push(...nodes)} replaceChildren(){this.children=[]}
 scrollIntoView(){this.scrolled=true}
 click(){this.onclick?.()} setAttribute(){} removeAttribute(key){delete this[key]}
}
function fixture(color,audio=true,seconds=2){
 return new Blob([run('ffmpeg',['-v','error','-f','lavfi','-i','color=c='+color+':s=128x96:r=25',
  ...(audio?['-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-c:a','aac']:[]),
  '-t',String(seconds),'-c:v','libx264','-profile:v','baseline','-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4','-'])],{type:'video/mp4'})
}
const clips=[fixture('red'),fixture('blue')],controls=[],live=new Map(),jobs=['red','blue'].map(id=>({title:id,id}))
const batch={},pack=new Element(),status={},location={hash:'#workbench/story'}
const doc={scenes:[{dur:2,voice:{assetId:'local'}}]}
let action,serial=0,renders=0,mode='ok'
const ctx={AbortController,TextEncoder,Blob,crypto,performance,document:{createElement:()=>new Element()},
 list:new Element(),files:{},add:{},stop:{},saved:{},listState(){},batch,jobs,location,pack,status,
 perScene:{checked:true},busy:false,running:false,halt:false,buttons:[],box:{scrollIntoView(){}},setTimeout:fn=>fn(),
 el:key=>({value:key==='filmRes'?'720':'25',closest:()=>({}),replaceChildren(){},scrollIntoView(){}}),
 URL:{createObjectURL:b=>{const url='blob:'+serial++;live.set(url,b);return url},revokeObjectURL:url=>live.delete(url)},
 confirm:()=>true,getP:()=>({}),SVSStore:{loadDoc:()=>doc},openBatch:id=>location.hash='#p/'+id+'/editor',go:p=>location.hash='#'+p,
 HTMLCanvasElement:{prototype:{captureStream:true}},window:{MediaRecorder:{isTypeSupported:()=>true},recordStoryBatch:async b=>{
  const ok=await action(doc,()=>{},()=>false,new AbortController().signal,b.owner,b)
  return {ok:ok!==false}
 }},
 cache(){throw Error('no storage')},R:{projectLength:()=>2,timecode:String},scan:()=>true,link(){},run:(id,f)=>action=f,
 Editor:{film:{record:()=>clips[renders++]}},checkPicture:()=>({ok:mode!=='black',samples:[],reason:'black'}),
 SVSJoin:{...probe,join:(parts,signal,step)=>{
  if(mode==='wait')return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)))
  if(mode==='short')return fixture('red',true,3)
  if(mode==='silent')return fixture('red',false,4)
  return probe.join(parts,signal,step)
 }}
}
vm.runInNewContext(core+'\n'+record+'\n'+queue+'\nMovieTools.pictureCheck=checkPicture;draw()',ctx)
const combine=controls.find(x=>x.textContent?.includes('सूची की एक MP4'))
assert.ok(combine,'No combined MP4 control for the queue')
const link=()=>controls.find(x=>!x.hidden&&x.download==='Smart-Collection.mp4')
async function hashes(blob,t){
 return run('ffprobe',['-v','error','-select_streams',t,'-show_entries','packet=data_hash','-show_data_hash','sha256','-of','csv=p=0','-'],{input:Buffer.from(await blob.arrayBuffer())}).toString().trim().split('\n')
}
;(async()=>{
 assert.ok(combine.disabled)
 await batch.onclick()
 assert.equal(renders,2);assert.equal(combine.disabled,false)
 await pack.onclick()
 const original=[...live.keys()];assert.equal(original.length,3)
 for(mode of ['black','silent','short','wait']){
  const pending=combine.onclick()
  if(mode==='wait')controls.find(x=>!x.hidden&&x.textContent==='सूची जोड़ना रोकें').onclick()
  await pending
  assert.match(status.textContent,({black:/black/,silent:/ऑडियो ट्रैक/,short:/अंत में/,wait:/रोका/})[mode])
  assert.deepEqual([...live.keys()],original);assert.equal(link(),undefined)
 }
 mode='ok'
 await combine.onclick()
 const url=link().href,full=live.get(url)
 assert.equal(live.size,4)
 assert.ok(original.every(k=>live.has(k)))
 for(const t of ['a','v']){
  const h=await hashes(full,t)
  assert.ok(h.length>0)
  assert.deepEqual(h,(await hashes(clips[0],t)).concat(await hashes(clips[1],t)))
 }
 run('ffmpeg',['-v','error','-xerror','-i','-','-f','null','-'],{input:Buffer.from(await full.arrayBuffer())})
 jobs.reverse();ctx.draw();assert.equal(link(),undefined);assert.ok(!live.has(url))
 await combine.onclick()
 assert.deepEqual(await hashes(live.get(link().href),'v'),(await hashes(clips[1],'v')).concat(await hashes(clips[0],'v')))
 jobs.push({id:'pending',checkpoints:new Map()});ctx.draw()
 assert.ok(combine.disabled);assert.equal(link(),undefined)
 // Export a subset while a pending project and an incompatible ready clip stay in the queue.
 const picker=controls.find(x=>x.children.includes('नंबर से MP4 बनाएँ या तैयार वीडियो चुनें')).children[0]
 const toggle=(box,value)=>{box.checked=value;box.onchange()}
 const boxes=()=>ctx.list.children.map(row=>row.children.find(x=>x.children?.[0]?.type==='checkbox').children[0])
 const pending=jobs[2]
 jobs.splice(1,0,{id:'other',done:true,parts:[{blob:fixture('green',false),name:'other.mp4'}],exportTarget:{total:2}})
 toggle(picker,true)
 assert.deepEqual(boxes().map(b=>b.checked),[true,true,true,false]);assert.ok(boxes()[3].disabled)
 const {rangeBar,rangeFrom,rangeTo,applyRange,pickAll,pickNone,rangeNote}=vm.runInNewContext('({rangeBar,rangeFrom,rangeTo,applyRange,pickAll,pickNone,rangeNote})',ctx)
 const pickRange=(start,end)=>{rangeFrom.value=String(start);rangeTo.value=String(end);applyRange.onclick()}
 const checked=()=>boxes().map(b=>b.checked)
 assert.equal(rangeBar.hidden,false)
 pickNone.onclick();assert.deepEqual(checked(),[false,false,false,false]);assert.ok(combine.disabled)
 pickRange(2,4);assert.deepEqual(checked(),[false,true,true,false]);assert.match(rangeNote.textContent,/1 .*तैयार/)
 for(const pair of [['',4],[1,5],[2,1],[0,3],[1.3,2],[1,'']]){
  pickRange(...pair);assert.deepEqual(checked(),[false,true,true,false]);assert.match(rangeNote.textContent,/1.*4/)
 }
 pickAll.onclick();assert.deepEqual(checked(),[true,true,true,false])
 pickRange(1,1);assert.deepEqual(checked(),[true,false,false,false]);assert.ok(combine.disabled)
 toggle(boxes()[2],true);assert.equal(combine.disabled,false)
 const selectedButtons=()=>controls.flatMap(c=>c.children).filter(b=>b.textContent?.startsWith('चुने हुए वीडियो की ZIP '))
 const retrySelected=()=>controls.find(c=>!c.hidden&&c.download==='Smart-Selected.zip')
 assert.equal(selectedButtons().length,1)
 await selectedButtons()[0].onclick()
 const archiveURL=retrySelected().href
 const contents=Buffer.from(await live.get(archiveURL).arrayBuffer())
 const names=JSON.parse(run('python3',['-c','import io,sys,zipfile,json;z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()));assert not z.testzip();print(json.dumps(z.namelist()))'],{input:contents}))
 assert.deepEqual(names,['1-'+jobs[0].parts[0].name,'2-'+jobs[2].parts[0].name])
 assert.match(pack.textContent,/3 MP4/)
 const selected=combine.onclick()
 assert.ok(picker.disabled&&boxes().every(b=>b.disabled))
 assert.ok([pickAll,pickNone,applyRange,rangeFrom,rangeTo].every(b=>b.disabled))
 pickNone.onclick();pickAll.onclick();pickRange(2,4)
 assert.deepEqual(checked(),[true,false,true,false])
 await selected
 const selectedURL=link().href
 for(const t of ['a','v'])assert.deepEqual(await hashes(live.get(selectedURL),t),(await hashes(clips[1],t)).concat(await hashes(clips[0],t)))
 assert.equal(jobs[3],pending);assert.equal(renders,2)
 pickRange(3,4);assert.ok(!live.has(selectedURL));assert.equal(link(),undefined)
 assert.ok(!live.has(archiveURL));assert.equal(retrySelected(),undefined)
 assert.match(selectedButtons()[0].textContent,/MP4 1 •/)
 toggle(boxes()[2],false);assert.equal(selectedButtons().length,0)
 toggle(boxes()[0],true);toggle(boxes()[2],true)
 const modeSelect=vm.runInNewContext('zipMode',ctx)
 modeSelect.value=(Math.max(...clips.map(c=>c.size))+200)/1000000;ctx.draw()
 assert.equal(selectedButtons().length,2)
 await selectedButtons()[1].onclick()
 assert.ok(controls.some(c=>!c.hidden&&c.download==='Smart-Selected-2-of-2.zip'))
 modeSelect.value=0;modeSelect.onchange()
 assert.equal(selectedButtons().length,1)
 toggle(picker,false);assert.ok(rangeBar.hidden);assert.ok(combine.disabled);assert.equal(selectedButtons().length,0)
 jobs.splice(1,1)
 jobs.pop();const old=jobs[0].parts
 jobs[0].parts=[...old,...old];ctx.draw();assert.ok(combine.disabled)
 jobs[0].parts=[{blob:fixture('green',false),name:'a.mp4'}];ctx.draw()
 await combine.onclick();assert.equal(link(),undefined);assert.match(status.textContent,/फ़ॉर्मैट/)
 jobs[0].parts=old;ctx.draw();await combine.onclick();await pack.onclick()
 const archive=[...live.values()].find(x=>x.type==='application/zip')
 run('python3',['-c','import sys,zipfile,io; z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())); assert not z.testzip() and len(z.namelist())==2 and z.namelist()[0].startswith("1-blue")'],{input:Buffer.from(await archive.arrayBuffer())})
 assert.equal(renders,2);assert.ok(link())
 // A range near the end of a long queue must use list positions, including gaps.
 for(let n=3;n<=50;n++){
  const source=jobs[n%2]
  jobs.push(n===48?pending:{...source,id:String(n),parts:[{...source.parts[0],name:n+'.mp4'}]})
 }
 toggle(picker,true);pickRange(46,50)
 assert.equal(rangeTo.max,'50')
 assert.deepEqual(checked().flatMap((chosen,i)=>chosen?[i+1]:[]),[46,47,49,50])
 await selectedButtons()[0].onclick()
 const subset=Buffer.from(await live.get(retrySelected().href).arrayBuffer())
 run('python3',['-c','import sys,zipfile,io; z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())); assert not z.testzip() and z.namelist()==["1-46.mp4","2-47.mp4","3-49.mp4","4-50.mp4"]'],{input:subset})
 await combine.onclick()
 for(const t of ['a','v']){
  const a=await hashes(clips[1],t),b=await hashes(clips[0],t)
  assert.deepEqual(await hashes(live.get(link().href),t),a.concat(b,b,a))
 }
 assert.equal(renders,2)
 // Render by position without consuming pending work elsewhere or changing the ZIP selection.
 const renderRange=vm.runInNewContext('renderRange',ctx)
 jobs[0]={id:'outside',title:'outside'}
 jobs[46]={id:'retry',title:'retry'}
 pending.title='pending'
 ctx.draw()
 pickRange(46,50)
 const selectedBefore=checked(),savedParts=jobs[45].parts
 await combine.onclick()
 const existing=link().href
 const recorded=[],prompts=[],recordBatch=ctx.window.recordStoryBatch
 let fail=true,consent=false
 ctx.confirm=msg=>{prompts.push(msg);return consent}
 ctx.Editor.film.record=()=>{renders++;return clips[0]}
 ctx.window.recordStoryBatch=async b=>{
  recorded.push(b.owner)
  if(b.owner==='retry'&&fail){fail=false;return {ok:false,error:'failed'}}
  return recordBatch(b)
 }
 rangeTo.value='51';await renderRange.onclick()
 assert.match(rangeNote.textContent,/1.*50/);assert.equal(prompts.length,0)
 rangeTo.value='50';await renderRange.onclick()
 assert.match(prompts[0],/46.*50.*2 वीडियो/);assert.deepEqual(recorded,[])
 consent=true
 const first=renderRange.onclick()
 assert.ok(renderRange.disabled);await renderRange.onclick();await first
 assert.ok(rangeBar.scrolled)
 assert.deepEqual(recorded,['retry','pending']);assert.equal(jobs[46].error,'failed')
 assert.match(status.textContent,/46.*50.*4 \/ 5/);assert.ok(pending.done)
 assert.deepEqual(checked(),selectedBefore);assert.equal(link().href,existing)
 await renderRange.onclick()
 assert.match(prompts[2],/46.*50.*1 वीडियो/);assert.match(status.textContent,/5 \/ 5/)
 assert.equal(jobs[45].parts,savedParts);assert.equal(jobs[0].done,undefined)
 assert.deepEqual(checked(),selectedBefore);assert.equal(link().href,existing)
 await renderRange.onclick()
 assert.equal(prompts.length,3);assert.match(rangeNote.textContent,/रेंडर पूरा/)
 assert.deepEqual(recorded,['retry','pending','retry']);assert.equal(renders,4)
 pickRange(46,50);await combine.onclick()
 for(const t of ['a','v']){
  const a=await hashes(clips[1],t),b=await hashes(clips[0],t)
  assert.deepEqual(await hashes(live.get(link().href),t),a.concat(b,b,b,a))
 }
 await selectedButtons()[0].onclick()
 const result=Buffer.from(await live.get(retrySelected().href).arrayBuffer())
 run('python3',['-c','import sys,zipfile,io; z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())); assert not z.testzip() and z.namelist()==["1-46.mp4","2-retry-retry.mp4","3-pending-pending.mp4","4-49.mp4","5-50.mp4"]'],{input:result})
 // One position can be paused and resumed without altering the joined download.
 const five=link().href
 rangeFrom.value=rangeTo.value='1'
 ctx.window.recordStoryBatch=async b=>({paused:true})
 await renderRange.onclick()
 assert.equal(jobs[0].state,'रुका');assert.ok(!jobs[0].done);assert.ok(!renderRange.disabled)
 ctx.window.recordStoryBatch=recordBatch
 await renderRange.onclick()
 assert.match(prompts.at(-1),/नंबर 1 .*1 वीडियो/)
 assert.ok(jobs[0].done);assert.equal(renders,5);assert.equal(link().href,five)
 console.log('Combined MP4: packet equality, order, stop, retry, incomplete queue, incompatible inputs, preserved ZIP, scoped retries and single-job resume passed')
})().catch(e=>{console.error(e);process.exitCode=1})
