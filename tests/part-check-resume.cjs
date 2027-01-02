// Offline checks for local MP4 retries, including an unresponsive file provider.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
class Element {
 constructor(){this.value='';this.children=[];this.style={}}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(){this.children=[]}
 removeAttribute(key){delete this[key]}
 setAttribute(k,v){this[k]=v}
}
const [start,stop,clear,resume,count,input,order,note,link,picker]=Array.from({length:10},()=>new Element())
const nodes={'input[inputmode=numeric]':count,'input[type=file]':input,ol:order,'[role=status]':note,a:link,select:picker}
const document={createElement:()=>new Element(),getElementById:()=>({querySelector:k=>nodes[k],querySelectorAll:()=>[start,stop,clear,resume]})}
const reads=[],joins=[]
let mode='stop',release
const SVSJoin={async timing(file){
 reads.push(file)
 if(file.name.endsWith('002.mp4')){
  if(mode==='stop')stop.onclick()
  if(mode==='broken')return {ok:false}
  if(mode==='stall')return new Promise(resolve=>{release=resolve;queueMicrotask(()=>stop.onclick())})
 }
 return {ok:true,duration:1,hasAudio:true}
}}
const MovieTools={async joinChecked(parts,total,audio,signal,stale,tell){
 assert.equal(total,3);assert.ok(audio)
 joins.push(parts)
 if(mode==='fail')throw Error('temporary')
 if(mode==='stuckJoin')return new Promise(resolve=>{release=()=>{tell('old progress');resolve({blob:parts[0]})};queueMicrotask(()=>stop.onclick())})
 return {blob:parts[0]}
}}
vm.runInNewContext(fs.readFileSync(require.resolve('../local-join.js'),'utf8'),{
 document,MovieTools,SVSJoin,AbortController,URL:{createObjectURL:()=> 'blob:'+joins.length,revokeObjectURL(){}}
})
const pick=(...files)=>{input.files=files;input.onchange();count.value='३';count.oninput()}
const file=n=>new File(['x'],'घर-00'+n+'.mp4')
async function run(){
 const a=file(1),b=file(2),c=file(3)
 pick(c,b,a)
 await start.onclick()
 assert.ok(!start.disabled);assert.equal(reads.length,2)
 mode='broken';await start.onclick()
 assert.equal(reads.length,3,'completed first part was probed twice')
 assert.match(note.textContent,/भाग 2/)
 mode='stall';await start.onclick();assert.ok(!start.disabled)
 mode='fail';await start.onclick();assert.equal(reads.length,6)
 assert.equal(joins.length,1);assert.match(note.textContent,/temporary/)
 release({ok:true,duration:99})
 mode='ok';await start.onclick()
 assert.equal(reads.length,6);assert.equal(link.href,'blob:2')
 mode='stuckJoin';await start.onclick()
 assert.equal(link.href,'blob:2');assert.ok(!start.disabled)
 mode='ok';await start.onclick();release();await new Promise(resolve=>setImmediate(resolve))
 assert.equal(link.href,'blob:4');assert.match(note.textContent,/तैयार/)
 order.children[1].children[0].onclick()
 const replacement=file(2);pick(replacement);await start.onclick()
 assert.equal(reads.length,7);assert.equal(reads.at(-1),replacement)
 clear.onclick();pick(a,b,c);await start.onclick()
 assert.equal(reads.length,10);assert.equal(joins.length,6)
 console.log('MP4 preflight resume: stop, invalid, stalled probe and join, replacement, links, clear passed')
}
const timer=setTimeout(()=>{throw Error('stuck after cancellation')},2500)
run().then(()=>clearTimeout(timer),e=>{clearTimeout(timer);throw e})
