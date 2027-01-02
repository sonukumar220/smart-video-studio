// Interrupt a Studio batch import during a long MP4. Run with Node 20+.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const source=name=>fs.readFileSync(require.resolve('../'+name),'utf8')
const src=source('story-video.js'),from=src.indexOf(' const zipMode=')
const code=src.slice(from,src.indexOf(' function draw(){',from))
const archives=[],jobs=[],pack={before(){},after(){}}
class Element{
 constructor(){this.value='';this.style={};this.children=[]}
 append(...args){this.children.push(...args)}
 replaceChildren(...args){this.children=args}
 click(){archives.push(this.href)}
 removeAttribute(k){delete this[k]}
 setAttribute(k,v){this[k]=v}
}
const document={createElement:()=>new Element()}
const {draw,zipMode}=Function('document','jobs','status','pack','URL','setTimeout',
 'let busy=false;'+code+';function draw(){drawZip()}return {draw,zipMode}')(
 document,jobs,{},pack,{createObjectURL:v=>v,revokeObjectURL(){}},fn=>fn())
const [start,stop,clear,resume,count,input,order,note,link,picker]=Array.from({length:10},()=>new Element())
const nodes={'input[inputmode=numeric]':count,'input[type=file]':input,'ol':order,'[role=status]':note,a:link,select:picker}
document.getElementById=()=>({querySelector:k=>nodes[k],querySelectorAll:()=>[start,stop,clear,resume]})
const joined=[]
const MovieTools={async joinChecked(parts){joined.push(parts);return {blob:parts[0]}}}
vm.runInNewContext(source('local-join.js'),{document,AbortController,TextDecoder,MovieTools,
 URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},SVSJoin:{timing:async()=>({ok:true,duration:1})}})
const pick=(...files)=>{input.files=files;return input.onchange()}
const MB=1048576
async function archive(...numbers){
 const parts=numbers.map(n=>({name:'mabcdefgh1-एक-00'+n+'.mp4',url:'blob:part',blob:new Blob([new Uint8Array(2*MB+72).fill(n)])}))
 jobs.splice(0,jobs.length,{parts});zipMode.value=0;draw();await pack.onclick()
 return archives.at(-1)
}
// Count only actual data reads, excluding slice handles and metadata.
function monitored(blob,interrupt){
 const f=new File([blob],'Studio.zip'),reads=[]
 f.slice=(a,b,type)=>{
  const chunk=Blob.prototype.slice.call(f,a,b,type)
  if(!type&&b-a===MB)chunk.arrayBuffer=async()=>{
   reads.push(a)
   if(interrupt){const result=interrupt(reads.length);if(result)return result}
   return Blob.prototype.arrayBuffer.call(chunk)
  }
  return chunk
 }
 return {f,reads}
}
async function run(){
 const batch=await archive(1,2,3)
 const paused=monitored(batch,n=>{if(n===4)stop.onclick()})
 count.value='३';count.oninput()
 await pick(paused.f)
 assert.equal(order.children.length,0)
 assert.match(note.textContent,/रोकी/)
 assert.equal(resume.hidden,false,'offer a same-tab resume action')
 assert.ok(!clear.disabled&&start.disabled)
 const pending=resume.onclick()
 assert.ok(input.disabled&&resume.hidden)
 await pending
 assert.deepEqual(paused.reads.map(x=>paused.reads.indexOf(x)),[0,1,2,3,3,5,6])
 assert.equal(order.children.length,3)
 assert.ok(resume.hidden&&!start.disabled)
 await start.onclick()
 assert.deepEqual(Array.from(joined[0],p=>p.name),['1-mabcdefgh1-एक-001.mp4','2-mabcdefgh1-एक-002.mp4','3-mabcdefgh1-एक-003.mp4'])
 const stalled=monitored(batch,n=>n===2?new Promise(()=>queueMicrotask(()=>stop.onclick())):null)
 let timer
 try{
  await Promise.race([pick(stalled.f),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('cancel stalled')),1500)})])
 }finally{clearTimeout(timer)}
 assert.ok(!resume.hidden&&!link.hidden)
 assert.equal(order.children.length,3)
 clear.onclick()
 assert.ok(resume.hidden&&link.hidden&&clear.disabled)
 await resume.onclick();assert.equal(order.children.length,0)
 const short=monitored(batch,n=>n===2?new ArrayBuffer(32):null)
 await pick(short.f)
 assert.ok(!resume.hidden&&start.disabled)
 await resume.onclick();assert.equal(short.reads.length,7)
 assert.ok(resume.hidden&&order.children.length===3)
 clear.onclick()
 const first=monitored(await archive(1)),second=monitored(await archive(2,3),n=>{
  if(n===2)throw Error('interrupted read')
  if(n===3)stop.onclick()
 })
 await pick(first.f,second.f)
 assert.ok(!resume.hidden);assert.equal(order.children.length,0)
 await resume.onclick();assert.ok(!resume.hidden);assert.equal(order.children.length,0)
 await resume.onclick()
 assert.equal(first.reads.length,2)
 assert.equal(second.reads.length,6)
 assert.equal(order.children.length,3)
 clear.onclick()
 const bytes=new Uint8Array(await batch.arrayBuffer())
 bytes[MB+500]^=1
 const broken=monitored(new Blob([bytes]),n=>{if(n===2)stop.onclick()})
 await pick(broken.f);await resume.onclick()
 assert.match(note.textContent,/CRC/);assert.ok(resume.hidden);assert.equal(order.children.length,0)
 const again=monitored(batch,n=>{if(n===3)stop.onclick()})
 await pick(again.f);assert.ok(!resume.hidden)
 const replacement=monitored(new Blob([bytes]))
 await pick(replacement.f)
 assert.match(note.textContent,/CRC/);assert.ok(resume.hidden)
 assert.equal(replacement.reads.length,2)
 await pick(batchFile(batch));assert.equal(order.children.length,3)
 const html=source('index.html').split('id="local-join"')[1].split('</details>')[0]
 assert.match(html,/hidden[^>]*>ZIP जाँच जारी रखें/)
 console.log('ZIP import resume: CRC checkpoints, full entries, multiple archives, stalled reads, cleanup, replacement OK')
}
function batchFile(blob){return new File([blob],'Studio.zip')}
run().catch(e=>{console.error(e);process.exitCode=1})
