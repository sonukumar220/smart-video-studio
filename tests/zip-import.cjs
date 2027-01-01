// node tests/zip-import.cjs (Node 20+, FFmpeg)
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process')
const src=fs.readFileSync(require.resolve('../story-video.js'),'utf8')
const code=src.slice(src.indexOf(' const zipMode='),src.indexOf(' function draw(){',src.indexOf(' const zipMode=')))
const links=[],jobs=[],status={},pack={before(){},after(){}}
class Element {
 constructor(){this.style={};this.children=[]}
 append(...args){this.children.push(...args)}
 replaceChildren(){this.children=[]}
 click(){links.push(this)}
}
const {planZip,draw,zipList,partialList,zipMode,cancelZip}=Function('document','jobs','status','pack','URL','setTimeout',
 'let busy=false;'+code+';function draw(){drawZip()}return {planZip,draw,zipList,partialList,zipMode,cancelZip}')(
 {createElement:()=>new Element()},jobs,status,pack,{createObjectURL:v=>v,revokeObjectURL(){}},fn=>fn())
const {readStudioZip,orderedParts,assembleFiles}=require('../local-join.js')
const probe=require('../join-mp4.js'),vm=require('node:vm')
const film=fs.readFileSync(require.resolve('../movie.js'),'utf8')
const ctx={SVSJoin:probe,Blob}
vm.runInNewContext(film.slice(0,film.indexOf(';(function()'))+';this.movie=MovieTools',ctx)
ctx.movie.pictureCheck=async()=>({ok:true,samples:[]})
const run=(cmd,args,input)=>execFileSync(cmd,['-v','error',...args],{input})
const make=color=>run('ffmpeg',['-f','lavfi','-i','color=c='+color+':s=128x96:r=25','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-c:a','aac','-t','1','-c:v','libx264','-profile:v','baseline','-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4','-'])
const hashes=(bytes,kind)=>run('ffprobe',['-select_streams',kind,'-show_entries','packet=data_hash','-show_data_hash','sha256','-of','csv=p=0','-'],bytes).toString()
const read=(zip,ctl=new AbortController(),tell=()=>{})=>readStudioZip(zip,ctl.signal,tell)
async function test(){
 const a=make('red'),b=make('blue')
 const parts=[a,b].map((bytes,i)=>({name:'mabcdefgh1-नदी-00'+(i+1)+'.mp4',url:'blob:part',blob:new Blob([bytes])}))
 jobs.push({parts})
 zipMode.value=(Math.max(a.length,b.length)+500)/1e6
 draw()
 for(const btn of zipList.children)await btn.onclick()
 assert.equal(links.length,2)
 const files=[]
 for(const link of links.reverse())files.push(...await read(link.href))
 assert.deepEqual(orderedParts(files,2).map(f=>f.name),parts.map((p,i)=>(i+1)+'-'+p.name))
 const direct=new File([a],parts[0].name)
 assert.deepEqual(orderedParts([files[0],direct],2),[direct,files[0]])
 assert.throws(()=>orderedParts([files[0],new File([a],'mabcdefgh2-नदी-001.mp4')],2),/अलग/)
 const {blob}=await assembleFiles(files,new AbortController().signal,()=>{},probe,ctx.movie,2)
 const bytes=Buffer.from(await blob.arrayBuffer())
 for(const kind of ['a','v'])assert.equal(hashes(bytes,kind),hashes(a,kind)+hashes(b,kind))
 run('ffmpeg',['-xerror','-i','-','-f','null','-'],bytes)
 zipMode.value=0;draw();await pack.onclick()
 const archive=links.at(-1).href
 assert.equal((await read(archive)).length,2)
 const ctl=new AbortController()
 await assert.rejects(read(archive,ctl,()=>ctl.abort()),{name:'AbortError'})
 const raw=Buffer.from(await archive.arrayBuffer())
 const dir=raw.readUInt32LE(raw.length-6)
 for(const at of [0,6,8,14,18,26,30,dir,dir+42,dir+46,raw.length-6,raw.length-22]){
  const bad=Buffer.from(raw);bad[at]^=1
  await assert.rejects(read(new Blob([bad])),/ZIP/)
 }
 const bad=Buffer.from(raw);bad[dir-5]^=1
 await assert.rejects(read(new Blob([bad])),/CRC/)
 await assert.rejects(read(archive.slice(0,-2)),/ZIP/)
 assert.equal((await read(archive)).length,2)
 // Browser control flow: adding several archives is atomic, including on cancellation.
 const count={value:'2'},input={files:[]},note={},order={rows:[],replaceChildren(){this.rows=[]},append(li){this.rows.push(li)}}
 const [start,stop,clear]=[{},{},{}],link={}
 const nodes={'input[inputmode=numeric]':count,'input[type=file]':input,'ol':order,'[role=status]':note,a:link}
 const panel={querySelector:key=>nodes[key],querySelectorAll:()=>[start,stop,clear]}
 const document={getElementById:()=>panel,createElement:()=>({style:{},append(){},setAttribute(){}})}
 vm.runInNewContext(fs.readFileSync(require.resolve('../local-join.js'),'utf8'),{document,AbortController,TextDecoder})
 const pick=(...items)=>{input.files=items.map(b=>new File([b],'Studio.zip'));return input.onchange()}
 await pick(links[0].href)
 assert.equal(order.rows.length,1)
 const picking=pick(links[1].href)
 assert.ok(input.disabled&&!stop.hidden)
 stop.onclick();await picking
 assert.equal(order.rows.length,1);assert.match(note.textContent,/रोकी/)
 await pick(links[1].href,bad)
 assert.equal(order.rows.length,1);assert.match(note.textContent,/CRC/)
 await pick(links[1].href)
 assert.equal(order.rows.length,2);assert.ok(!start.disabled&&!input.disabled)
 assert.equal(order.rows[0].textContent,'1-'+parts[0].name)
 console.log('Studio ZIP round trip: split, Hindi, cancel, damaged headers and payload, retry, lossless A/V OK')
}
test().catch(e=>{console.error(e);process.exitCode=1})
