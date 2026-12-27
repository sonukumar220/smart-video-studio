const assert=require('node:assert/strict'),fs=require('fs'),cp=require('child_process'),R=require('../render.js')
const m=Function(fs.readFileSync('movie.js','utf8').split(';(function(){')[0]+';return MovieTools')()
async function main(){
 const text='माँ, पीली पतंग पुल पर मिली। मगर उस पर बाबा का नाम किसने लिखा?',L={kind:'char',id:'hero',castId:'hero',start:0,dur:60,action:'idle',autoGesture:true,filmAct:true,keys:[{t:0,x:.5,y:.9,s:.55}]}
 const line={text,start:0,dur:2,castId:'hero',audioId:'sample',lip:[[0,'D'],[1,'A'],[2,'X']]}
 const sc={dur:60,layers:[{kind:'bg',proc:'village',start:0,dur:60,keys:[]},L],lines:[line]}
 const check=()=>m.faceCheck(sc,line,R,'16:9',{dt:.02,data:Array(100).fill(85)})
 L.lipPower=0
 assert.match(check(),/होंठ बंद/)
 delete L.lipPower
 L.keys[0].x=2
 assert.match(check(),/फ़्रेम/)
 L.keys[0].x=.5
 assert.doesNotMatch(check(),/फ़्रेम/)
 console.log('Face geometry and jaw checks passed')
 let bytes
 try{
 const r=await require('../tts.js').synth(text,{name:'hi-IN-SwaraNeural'},{engine:'smart',direct:false,fallback:false,retries:1,fetch:(url,o)=>fetch(url,{...o,signal:AbortSignal.timeout(15000)})})
 bytes=Buffer.from(r.bytes)
 assert(bytes.length>500)
 console.log('SmartAwaaz sample received',bytes.length)
 }catch(e){
 console.log('SmartAwaaz sample unavailable',e.message.slice(0,90))
 bytes=cp.execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=440:duration=2','-f','mp3','-'])
 }
 if(process.argv.includes('--short')){
 const pcm=cp.execFileSync('ffmpeg',['-loglevel','error','-i','pipe:0','-f','f32le','-ac','1','-ar','16000','pipe:1'],{input:bytes})
 const samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4)
 const buf={sampleRate:16000,getChannelData:()=>samples}
 const ls=require('../lipsync.js')
 line.lip=ls.fromAudioBuffer(buf);line.lipDetail=ls.detail(buf,line.audioId)
 line.dur=samples.length/16000
 assert(line.lipDetail.bands.length>10)
 const hints=R.alignedHints(line,line.lipDetail)
 for(let t=0;t<line.dur;t+=1/30){
   const mouth=R.smoothMouth(sc,L,t,R.talkState(sc,L,t))
   assert(mouth.every(Number.isFinite))
 }
 console.log('Finite mouth shapes passed',hints.length,m.faceCheck(sc,line,R,'16:9',line.lipDetail))
 console.log('Decoded audio passed',samples.length,line.lip.length)
 return
 }
 const scenes=Array.from({length:50},(_,i)=>({...sc,chapter:Math.floor(i/5)}))
 fs.writeFileSync('/tmp/long.json',JSON.stringify({title:'timing',settings:{res:'720',fps:1,tts:false,chunkSec:300,timing:'editor'},doc:{ratio:'16:9',charStyle:'volume',cast:[{id:'hero',name:'बिरजू',rig:require('../puppet.js').autoSpec('बिरजू','')}],scenes},assets:{sample:{type:'audio/mpeg',data:bytes.toString('base64')}}}))
 cp.execFileSync('node',['render-kit/svs-render.mjs','/tmp/long.json','--work','/tmp/mwork','--single','--resume','--out','/tmp/long.mp4'],{stdio:'inherit'})
 const streams=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_streams','-of','json','/tmp/long.mp4'])).streams
 console.log(streams.map(x=>[x.codec_name,x.duration,x.nb_frames]))
 assert(streams.some(x=>x.width===1280&&+x.nb_frames===3000&&Math.abs(x.duration-3000)<.2))
 assert(streams.some(x=>x.codec_name==='aac'&&Math.abs(x.duration-3000)<.2))
 console.log('50 min timing passed')
}
main().catch(e=>{console.error(e);process.exit(1)})