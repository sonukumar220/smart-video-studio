// node tests/batch-zip.cjs (Node 20+, Python 3)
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
const {planZip,draw,zipList,zipMode,cancelZip}=Function('document','jobs','status','pack','URL','setTimeout',
 'let busy=false;'+code+';function draw(){drawZip()}return {planZip,draw,zipList,zipMode,cancelZip}')(
 {createElement:()=>new Element()},jobs,status,pack,{createObjectURL:v=>v,revokeObjectURL(){}},fn=>fn())
async function test(){
 const item=size=>({name:'कहानी.mp4',blob:{size}})
 const plan=planZip([item(2200000000),item(2200000000)],4294967294)
 assert.equal(plan.groups.length,2)
 assert.deepEqual(planZip([item(512000000)],512000000).single,[1])
 const parts=[1,2,3].map(n=>({name:'कहानी.mp4',blob:new Blob(['part'+n])}))
 jobs.push({parts});draw()
 assert.equal(pack.hidden,false)
 const max=planZip(parts.slice(0,2),10000).groups[0].bytes
 zipMode.value=max/1e6;draw()
 assert.equal(zipList.children.length,2)
 const pending=zipList.children[0].onclick()
 cancelZip.onclick();await pending
 assert.match(status.textContent,/रोकी/);assert.equal(links.length,0)
 for(let i=0;i<2;i++)await zipList.children[i].onclick()
 assert.equal(links.length,2)
 for(const [i,a] of links.entries()){
  assert.equal(a.download,'Smart-Videos-'+(i+1)+'-of-2.zip')
  assert.ok(a.href.size<=max)
  execFileSync('python3',['-c',`import zipfile,io,sys
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert z.testzip() is None
ids=[1,2] if ${i}==0 else [3]
assert z.namelist()==[str(n)+'-कहानी.mp4' for n in ids]
assert [z.read(f) for f in z.namelist()]==[('part'+str(n)).encode() for n in ids]`],{input:Buffer.from(await a.href.arrayBuffer())})
 }
 zipMode.value=0;draw();await pack.onclick()
 assert.equal(links.at(-1).download,'Smart-Videos.zip')
 jobs.splice(0,jobs.length,{parts:[parts[2]]},{parts:[parts[0],parts[1],...Array(7).fill(parts[0])]})
 draw();await pack.onclick()
 execFileSync('python3',['-c',`import zipfile,io,sys
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert z.testzip() is None and z.namelist()==sorted(z.namelist())
assert [z.read(f) for f in z.namelist()]==[b'part3',b'part1',b'part2']+[b'part1']*7`],{input:Buffer.from(await links.at(-1).href.arrayBuffer())})
 const big={name:'बड़ी.mp4',url:'blob:large',blob:{size:128000001}}
 jobs.splice(0,jobs.length,{parts:[parts[0],big,parts[1],parts[2]]})
 zipMode.value='128';draw()
 assert.equal(pack.hidden,true)
 const [info,first,direct,last]=zipList.children
 assert.match(info.textContent,/4 MP4 में से 1/);assert.match(first.textContent,/MP4 1 •/)
 assert.equal(direct.href,big.url);assert.equal(direct.download,'2-बड़ी.mp4')
 assert.match(last.textContent,/MP4 3–4/)
 for(const [button,nums] of [[first,[1]],[last,[3,4]]]){
  await button.onclick()
  execFileSync('python3',['-c',`import zipfile,io,sys
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert z.testzip() is None and z.namelist()==[str(i)+'-कहानी.mp4' for i in ${JSON.stringify(nums)}]`],{input:Buffer.from(await links.at(-1).href.arrayBuffer())})
 }
 jobs[0].parts=[big,big];draw()
 assert.equal(zipList.children.length,3);assert.equal(zipList.children[2].download,'2-बड़ी.mp4')
 zipMode.value='512';draw();assert.equal(pack.hidden,false);assert.equal(zipList.children.length,0)
 assert.match(pack.textContent,/2 MP4 • 257 MB/)
 console.log('ZIP: size limits, cancellation, retry, Hindi names, CRC, byte equality and single archive passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
