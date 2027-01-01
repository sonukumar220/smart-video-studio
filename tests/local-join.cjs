// Offline, numbered Studio MP4 recovery after closing a tab. Node 20+, FFmpeg.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {execFileSync:run}=require('node:child_process')
const probe=require('../join-mp4.js')
const film=fs.readFileSync(require.resolve('../movie.js'),'utf8')
const {orderedParts,assembleFiles}=require('../local-join.js')
const ctx={SVSJoin:probe,Blob}
vm.runInNewContext(film.slice(0,film.indexOf(';(function()'))+';this.movie=MovieTools',ctx)
const controller=new AbortController()
const file=(name,blob='x')=>new File([blob],name,{type:'video/mp4'})
const order=names=>orderedParts(names.map(n=>file(n))).map(f=>f.name)
assert.deepEqual(order(['film-720-part-002.mp4','film-720-part-001.mp4']),['film-720-part-001.mp4','film-720-part-002.mp4'])
assert.deepEqual(order(['कहानी-002.mp4','कहानी-001.mp4']),['कहानी-001.mp4','कहानी-002.mp4'])
for(const names of [
 ['a-001.mp4'],['a-001.mp4','b-002.mp4'],['a-001.mp4','a-001.mp4'],['a-001.mp4','a-003.mp4'],
 ['a-002.mp4','a-003.mp4'],['a.mp4','b.mp4'],['a-001.mp4','a-002.webm']
])assert.throws(()=>order(names))
const make=(color,audio=true,width=128)=>run('ffmpeg',['-v','error','-f','lavfi','-i','color=c='+color+':s='+width+'x96:r=25',
 ...(audio?['-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-c:a','aac']:[]),
 '-t','1','-c:v','libx264','-profile:v','baseline','-movflags','+frag_keyframe+empty_moov+default_base_moof','-f','mp4','-'])
const build=(files,signal=controller.signal)=>assembleFiles(files,signal,()=>{},probe,ctx.movie)
const hashes=(input,t)=>run('ffprobe',['-v','error','-select_streams',t,'-show_entries','packet=data_hash','-show_data_hash','sha256','-of','csv=p=0','-'],{input}).toString()
;(async()=>{
 let calls=0
 ctx.movie.pictureCheck=async()=>{calls++;return {ok:true,samples:[]}}
 const red=make('red'),blue=make('blue'),a=file('part-001.mp4',red),b=file('part-002.mp4',blue)
 const bad=x=>file(b.name,x)
 await assert.rejects(build([a,b],AbortSignal.abort()),{name:'AbortError'})
 await assert.rejects(build([a,bad(blue.subarray(0,200))]),/भाग 2/)
 await assert.rejects(build([a,bad(make('green',false))]),/फ़ॉर्मैट/)
 await assert.rejects(build([a,bad(make('green',true,240))]),/फ़ॉर्मैट/)
 const result=await build([file('10-mabcdefgh1-मेरी फ़िल्म-002.mp4',blue),file('09-mabcdefgh1-मेरी फ़िल्म-001.mp4',red)])
 const bytes=Buffer.from(await result.blob.arrayBuffer())
 for(const kind of ['v','a'])assert.equal(hashes(bytes,kind),hashes(red,kind)+hashes(blue,kind))
 run('ffmpeg',['-v','error','-xerror','-i','-','-f','null','-'],{input:bytes})
 assert.ok(calls>0)
 ctx.movie.pictureCheck=async()=>({ok:false,reason:'black'})
 await assert.rejects(build([a,b]),/black/)
 console.log('Local recovery passed: numbered order, missing/duplicate, corrupt, format, cancel, retry, picture gate and A/V packet identity')
})().catch(e=>{console.error(e);process.exitCode=1})

assert.throws(()=>orderedParts([file('a-001.mp4',''),file('a-002.mp4')]),/खाली/)
const one='1-video-3-scenes-1-2-abc-partial-001.mp4',two='2-video-3-scenes-3-4-abc-partial-002.mp4'
assert.deepEqual(order([two,one]),[one,two])
assert.throws(()=>order([one,two.replace('3-4','4-4')]),/सीन/)
assert.throws(()=>order([one,two.replace('video-3','video-1')]),/अलग/)
assert.throws(()=>orderedParts([file(one),file(two)],3),/कुल 3/)

const zipA='09-mabcdefgh1-मेरी फ़िल्म-001.mp4',zipB='10-mabcdefgh1-मेरी फ़िल्म-002.mp4'
assert.deepEqual(order([zipB,zipA]),[zipA,zipB])
for(const bad of [zipB.replace('10-','11-'),zipB.replace('mabc','nabx'),zipB.replace('मेरी','दूसरी')])
 assert.throws(()=>order([zipA,bad]),/अलग/)
assert.throws(()=>order(['1-title-001.mp4','2-title-002.mp4']),/अलग/)

// Test the browser controls with real markup order and a substitute for the video element.
async function controls(){
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8').split('id="local-join"')[1].split('</details>')[0]
 assert.match(html,/type="text" inputmode="numeric"/)
 assert.match(html,/type="file".*multiple/)
 const count={value:''},input={files:[]},order={items:[],replaceChildren(){this.items=[]},append(li){this.items.push(li)}},note={}
 const link={hidden:true,removeAttribute(k){delete this[k]}}
 const [start,stop,clear]=[{}, {}, {}]
 const nodes={'input[inputmode=numeric]':count,'input[type=file]':input,'input':count,'ol':order,'[role=status]':note,a:link}
 const panel={querySelector:key=>nodes[key],querySelectorAll:()=>[start,stop,clear]}
 const document={getElementById:()=>panel,createElement:()=>({style:{},append(el){this.removeButton=el},setAttribute(){}})}
 const live=new Set()
 let n=0,fail=false
 const URL={createObjectURL(){const key='blob:'+ ++n;live.add(key);return key},revokeObjectURL:key=>live.delete(key)}
 const MovieTools={joinChecked:async parts=>{if(fail)throw Error('decode');return {blob:parts[0]}}}
 vm.runInNewContext(fs.readFileSync(require.resolve('../local-join.js'),'utf8'),{document,URL,MovieTools,AbortController,SVSJoin:{timing:async()=>({ok:true,duration:1})}})
 assert.ok(start.disabled)
 const pick=(...names)=>{input.files=names.map(n=>file(n));input.onchange()}
 pick(two);assert.equal(order.items.length,1)
 pick(one);assert.equal(order.items.length,2);assert.equal(order.items[0].textContent,one)
 pick(one);assert.match(note.textContent,/दो बार/);assert.equal(order.items.length,3)
 order.items[2].removeButton.onclick();assert.equal(order.items.length,2)
 assert.ok(start.disabled);count.value='3';count.oninput();assert.ok(start.disabled)
 count.value='2';count.oninput();assert.ok(!start.disabled)
 await start.onclick();assert.ok(live.has(link.href)&&!link.hidden)
 const saved=link.href
 fail=true;await start.onclick();assert.match(note.textContent,/decode/);assert.equal(saved,link.href)
 fail=false;const pending=start.onclick();assert.ok(input.disabled&&count.disabled);assert.ok(order.items[0].removeButton.disabled);stop.onclick();await pending
 assert.match(note.textContent,/रोका/);assert.ok(live.has(saved)&&!start.disabled)
 await start.onclick();assert.ok(!live.has(saved)&&live.has(link.href))
 pick('other.mp4');assert.ok(start.disabled&&live.has(link.href))
 order.items[2].removeButton.onclick();assert.ok(!start.disabled)
 input.files=[];clear.onclick();assert.equal(order.items.length,0);assert.equal(input.value,'')
 ;assert.ok(link.hidden&&start.disabled&&live.size===0)
 console.log('Local UI passed: missing tail, retry, cancel, download preserved, cleanup')
}
controls().catch(e=>{console.error(e);process.exitCode=1})
