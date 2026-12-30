// Offline ZIP interruptions and mobile manual-download fallback. Node 20+, Python 3.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process')
const src=fs.readFileSync(require.resolve('../story-video.js'),'utf8')
const code=src.slice(src.indexOf(' const zipMode='),src.indexOf(' function draw(){',src.indexOf(' const zipMode=')))
const jobs=[],status={},downloads=[],active=new Map(),after=[]
let blocked=false,serial=0
class Element {
 constructor(tag){this.tag=tag;this.style={};this.children=[]}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(){this.children=[]}
 click(){if(blocked)throw Error('blocked');downloads.push(this.download)}
}
const pack={before(){},after(...nodes){after.push(...nodes)}}
const urls={createObjectURL(blob){const id='blob:test'+serial++;active.set(id,blob);return id},revokeObjectURL(id){active.delete(id)}}
const {draw,cancelZip,zipMode,partialList}=Function('document','jobs','status','pack','URL',
 'let busy=false;'+code+';function draw(){drawZip()}return {draw,cancelZip,zipMode,partialList}')(
 {createElement:t=>new Element(t)},jobs,status,pack,urls)
const link=()=>after.find(e=>e.tag==='a'&&!e.hidden)
async function test(){
 const one=new Blob(['first']),two=new Blob(['second'])
 let reads=0,attempts=0
 one.stream=()=>{reads++;return Blob.prototype.stream.call(one)}
 two.stream=()=>{
  attempts++
  if(attempts===1)return new ReadableStream({start(c){c.enqueue(new Uint8Array([115,101]));c.close()}})
  if(attempts===2)return new ReadableStream({start(c){c.error(Error('offline'))}})
  if(attempts===3)cancelZip.onclick()
  return Blob.prototype.stream.call(two)
 }
 const item=blob=>({name:'फ़िल्म.mp4',blob})
 const job={parts:[item(one),item(two)]}
 jobs.push(job);draw()
 await pack.onclick()
 assert.equal(downloads.length,0,'short read must not produce a corrupt ZIP')
 assert.match(status.textContent,/अधूर/)
 await pack.onclick();assert.equal(active.size,0)
 await pack.onclick();assert.match(status.textContent,/रोकी/)
 assert.equal(reads,1,'finished file scanned again during retry')
 blocked=true
 await pack.onclick()
 assert.equal(reads,1);assert.equal(attempts,4)
 assert.equal(link().download,'Smart-Videos.zip')
 assert.equal(downloads.length,0);assert.equal(active.size,1)
 blocked=false;link().click()
 assert.equal(downloads.length,1)
 const url=link().href
 draw();assert.equal(link().href,url)
 execFileSync('python3',['-c',`import zipfile,io,sys
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert z.testzip() is None
assert [z.read(n) for n in z.namelist()]==[b'first',b'second']`],{input:Buffer.from(await active.get(url).arrayBuffer())})
 job.parts.reverse();draw();assert(!link());assert.equal(active.size,0)
 await pack.onclick();assert.equal(reads,1);assert.equal(attempts,4)
 job.parts[0]=item(new Blob(['SECOND']));draw();assert(!link())
 job.parts=[];job.checkpoints=new Map([[1,{...item(one),number:1,first:1,last:3}]])
 draw();await partialList.children[1].onclick()
 assert.equal(link().download,'Smart-Partial.zip')
 zipMode.value='128';draw();assert(!link());assert.equal(active.size,0)
 await partialList.children[1].onclick()
 job.checkpoints.clear();draw();assert(!link());assert.equal(active.size,0)
 console.log('ZIP short read, retry, cancel, manual download, reorder, replacement and partial cleanup passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
