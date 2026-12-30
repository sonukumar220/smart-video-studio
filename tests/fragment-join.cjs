// node tests/fragment-join.cjs (Node 20+, FFmpeg and FFprobe)
const {join,timing}=require('../join-mp4.js')
const {execFileSync:run}=require('node:child_process')
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'svs-parts-'))
function fixture(id,audio,color='blue',w=320){
 const file=path.join(dir,id+'.mp4')
 run('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=c='+color+':s='+w+'x180:r=25',
   ...(audio?['-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-c:a','aac']:[]),
   '-t',id==='a'?'1.52':id==='chapter'?'64':'1.2','-c:v','libx264','-profile:v','baseline','-g','10',
   '-movflags','+frag_keyframe+empty_moov+default_base_moof',file])
 return file
}
const read=f=>new Blob([fs.readFileSync(f)])
function packets(file,track){
 return JSON.parse(run('ffprobe',['-v','error','-select_streams',track,'-show_entries','packet=dts,data_hash','-show_data_hash','sha256','-of','json',file])).packets
}
// Drop a complete moof/mdat pair. The file can still play at the start
// and both final timestamps look right, but a whole GOP is missing.
async function withoutFragment(blob,index){
 const b=Buffer.from(await blob.arrayBuffer())
 let n=0
 for(let p=0;p<b.length;p+=b.readUInt32BE(p)){
  if(b.toString('ascii',p+4,p+8)!=='moof'||n++!==index)continue
  const media=p+b.readUInt32BE(p)
  assert.equal(b.toString('ascii',media+4,media+8),'mdat')
  return new Blob([blob.slice(0,p),blob.slice(media+b.readUInt32BE(media))])
 }
 throw Error('fixture needs more fragments')
}
async function test(){
 for(const audio of [false,true]){
  // A 64 s recording of a 65 s chapter is within the player’s 2%
  // tolerance but needs a retry. No frame-by-frame decode is required.
  const chapter=read(fixture('chapter',audio))
  assert.equal((await timing(chapter,undefined,64)).ok,true)
  assert.equal((await timing(chapter,undefined,65)).ok,false)
  const sources=[fixture('a',audio),fixture('b',audio,'red')]
  const files=sources.map(read)
  assert.equal((await timing(files[0])).ok,true)
  // The last whole fragment vanished. Both tracks still agree, and
  // some players report an unbounded duration for this type of MP4.
  const cut=await withoutFragment(files[0],3)
  assert.equal((await timing(cut)).ok,true)
  assert.equal((await timing(files[0],undefined,1.52)).ok,true)
  assert.equal((await timing(files[0],undefined,1.58)).ok,true)
  const tail=await timing(cut,undefined,1.52)
  assert.equal(tail.ok,false,'missing tail was accepted')
  assert.match(tail.reason,/अंत/)
  for(const index of [0,1]){
   const damaged=await withoutFragment(files[0],index)
   const verdict=await timing(damaged)
   assert.equal(verdict?.ok,false,'missing fragment '+index+' was accepted')
   assert.match(verdict.reason,/सेकंड का अंतर/)
   await assert.rejects(join([files[1],damaged]),/भाग 2/)
  }
  const file=path.join(dir,'full.mp4')
  fs.writeFileSync(file,Buffer.from(await (await join(files)).arrayBuffer()))
  run('ffmpeg',['-loglevel','error','-xerror','-i',file,'-f','null','-'])
  for(const track of audio?['v','a']:['v']){
   const input=sources.flatMap(f=>packets(f,track)),output=packets(file,track)
   assert(output.length>0)
   assert.deepEqual(output.map(x=>x.data_hash),input.map(x=>x.data_hash))
   assert(output.every((x,i)=>!i||x.dts>output[i-1].dts))
   console.log(track,output.length,'packets identical, timestamps increasing')
  }
  await assert.rejects(join([files[0],files[1].slice(0,800)]))
  await assert.rejects(join([files[0],read(fixture('width',audio,'green',640))]))
  await assert.rejects(join([files[0],read(fixture('sound',!audio))]))
  await assert.rejects(join(files,AbortSignal.abort()))
  for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f))
 }
}
test().finally(()=>fs.rmSync(dir,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1})
