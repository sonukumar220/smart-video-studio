// node tests/fragment-join.cjs (Node 20+, FFmpeg and FFprobe)
const {join}=require('../join-mp4.js')
const {execFileSync:run}=require('node:child_process')
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'svs-parts-'))
function fixture(id,audio,color='blue',w=320){
 const file=path.join(dir,id+'.mp4')
 run('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=c='+color+':s='+w+'x180:r=25',
   ...(audio?['-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-c:a','aac']:[]),
   '-t',id==='a'?'1.52':'1.2','-c:v','libx264','-profile:v','baseline','-g','10',
   '-movflags','+frag_keyframe+empty_moov+default_base_moof',file])
 return file
}
const read=f=>new Blob([fs.readFileSync(f)])
function packets(file,track){
 return JSON.parse(run('ffprobe',['-v','error','-select_streams',track,'-show_entries','packet=dts,data_hash','-show_data_hash','sha256','-of','json',file])).packets
}
async function test(){
 for(const audio of [false,true]){
  const sources=[fixture('a',audio),fixture('b',audio,'red')]
  const files=sources.map(read)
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
