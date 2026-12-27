const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process'),{chromium}=require('playwright-core')
function test(m,R){
 let count=0
 const ok=(v,msg)=>{if(!v)throw Error(msg);count++}
 const s={dur:5,layers:[{kind:'bg',proc:'school'},{kind:'char',castId:'a',start:0,dur:5}],lines:[{speaker:'बिरजू',castId:'a',start:.4,dur:4,audioId:'q',audioDur:4,text:'आज हम सब मिलकर नदी पार करेंगे',lip:[[0,'D']]}]}
 m.direct(s,0)
 const d={scenes:[s],cast:[{name:'बिरजू',id:'a'}]}
 ok(!m.audit(d).length,'valid')
 ok(s.layers[1].autoGesture&&s.cam.mode==='dialogue','direction')
 const x=JSON.stringify(d);m.audit(d);ok(JSON.stringify(d)===x,'mutation')
 for(let [patch,re] of [[{audioId:null},/आवाज़/],[{lip:[]},/लिप/],[{text:'text'},/हिंदी/],[{sub:false},/कैप्शन/],[{speaker:'राम'},/वक्ता/],[{audioDur:8},/अवधि/],[{start:3},/विराम/],[{dur:.5},/अवधि/]]){
   const b=JSON.parse(x);Object.assign(b.scenes[0].lines[0],patch);ok(m.audit(b).some(q=>q.i===0&&re.test(q.msg)),String(re))
 }
 ok(m.audit({scenes:[]}).length,'blank')
 const b=JSON.parse(x);b.scenes[0].cam.keys=[{t:7,x:-1,y:.5,s:5}];ok(m.audit(b).some(v=>v.panel==='director'),'camera')
 const buf={sampleRate:100,numberOfChannels:1,length:300,getChannelData:()=>new Float32Array(300)}
 ok(!!m.silence(buf),'silent');buf.getChannelData=()=>new Float32Array(300).fill(.15);ok(!m.silence(buf),'voice')
 for(let t of [900,3000]){
   let scenes=Array.from({length:t/15},(_,i)=>({...s,dur:15,chapter:Math.floor(i/20)}))
   let groups=m.chapters(scenes)
   ok(groups.reduce((sum,g)=>sum+g.sec,0)===t,'duration')
   ok(groups.every((g,i)=>g.first===(groups[i-1]?.last||0)+1&&g.sec<=75)&&groups.at(-1).last===scenes.length,'range')
   ok(R.projectLength({scenes})===t,'renderer')
   ok(R.timelineStarts(scenes).total===t,'timeline')
 }
 ok(m.progress(60,120,15,30).eta===30,'eta')
 return count
}

async function main(){
 const server=cp.spawn('python3',['-m','http.server','8443','--bind','127.0.0.1'],{stdio:'ignore'})
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 for(const width of [390,1366]){
 const page=await browser.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500})
 page.on('pageerror',e=>console.log('Browser error',e.message))
 page.on('dialog',async d=>{console.log('dialog',d.message().slice(0,120));await d.accept()})
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8443/')?r.continue():r.abort())
 await page.goto('http://127.0.0.1:8443/#home')
 page.setDefaultTimeout(12000)
 await page.locator('#filmIdea').fill('नीली पतंग')
 assert.equal(await page.evaluate(test=>Function('return ('+test+')(MovieTools,SVSRender)')(),test.toString()),24)
 await page.evaluate(()=>{
  const old=AI.json
  let calls=0
  AI.json=async()=>++calls===1?{characters:[{name:'दीपा',gender:'महिला'},{name:'राजू',gender:'पुरुष'}],parts:[1,2,3].map(i=>({title:'भाग '+i,summary:'कहानी'}))}:{scenes:[{characters:['दीपा','राजू'],background:'गाँव',duration_sec:8,dialogues:[{speaker:'दीपा',text:'तुम कहाँ जा रहे हो?'},{speaker:'राजू',text:'मैं घर जा रहा हूँ।'}]}]}
  if(AI.json===old)throw Error('mock failed')
  putP({id:'legacy',title:'पुरानी फ़िल्म',type:'cartoon',minutes:15,ratio:'16:9',created:new Date().toISOString()})
 })
 await page.locator('#filmMusic').check()
 await page.locator('#filmForm button').click()
 await page.locator('#filmDesk').waitFor({state:'visible'})
 await page.evaluate(()=>{
  if(Editor.doc.scenes.length!==3||Editor.doc.charStyle!=='volume'||!getP('legacy'))throw Error('build failed')
  if(Editor.doc.scenes[0].cam.mode!=='dialogue')throw Error('camera')
 })
 await page.locator('#filmDesk summary').first().click()
 await page.locator('#filmCheck').click()
 await page.waitForSelector('#filmIssues button')
 await page.locator('#filmIssues button').first().click()
 await page.locator('#filmPreview').click()
 await page.evaluate(()=>Editor.stop())
 await page.locator('#filmDesk summary').last().click()
 const overflow=await page.evaluate(()=>['filmDesk','filmMaker'].filter(id=>{const n=document.getElementById(id);return n.clientWidth&&n.scrollWidth>n.clientWidth+3}))
 assert.deepEqual(overflow,[])
 await page.evaluate(async()=>{
   if(!Editor.doc.scenes[0].music?.assetId)throw Error('missing theme')
   const audio=new AudioContext()
   const buffer=audio.createBuffer(1,24000,24000)
   const pcm=buffer.getChannelData(0)
   for(let i=0;i<pcm.length;i++)pcm[i]=.18*Math.sin(i*.13)
   const clip=Editor.takeWav(buffer,0,1,false)
   SVSTTS.synth=async(t,v,o)=>{if(o.engine!=='smart'||o.fallback!==false)throw Error('unexpected engine');return {blob:clip,words:[]}}
   const synth=SVSTTS.synth
   let calls=0
   SVSTTS.synth=async(...args)=>{calls++;if(calls===3)throw Error('offline');return synth(...args)}
   try{await Editor.film.voice(current,()=>{},()=>false);throw Error('missing failure')}
   catch(e){if(!e.message.includes('2/6'))throw e}
   const saved=await SVSStore.loadDoc(current)
   if(saved.scenes.flatMap(s=>s.lines).filter(l=>l.audioId).length!==2)throw Error('checkpoint')
   let paused=false
   await Editor.film.voice(current,(msg,x)=>{if(x.ready===3)paused=true},()=>paused)
   if(Editor.film.voiceStatus().ready!==3)throw Error('pause')
   await Editor.film.voice(current,()=>{},()=>false)
   if(calls!==7||Editor.film.voiceStatus().ready!==6)throw Error('repeated voice request')
   console.log('Voice failure, checkpoint and pause/resume passed')
   if(!Editor.doc.scenes.every(s=>s.lines.every(l=>l.audioId&&l.lip?.length)))throw Error('lip data')
   const {job}=await Editor.film.job('720',24)
   if(Object.keys(job.assets).length<7)throw Error('job assets')
   await audio.close()
   console.log('voice and job ready')
  })
  console.log('audio fixture, music and job passed',width)
  await page.reload()
 await page.waitForSelector('#filmDesk')
 assert.equal(await page.evaluate(()=>Editor.doc.scenes.length),3)
 await page.waitForFunction(()=>document.querySelector('#filmDubStatus').textContent.includes('6/6'))
 if(width===390)await page.evaluate(async()=>{
   const d=Editor.doc,base=d.scenes[0],l=base.lines[0]
   d.scenes=Array.from({length:300},(_,i)=>({...base,dur:10,lines:[{...l,text:'कहानी का भाग '+i,audioId:null}]}))
   if(SVSRender.projectLength(d)!==3000||Editor.film.voiceStatus().total!==300)throw Error('50m')
   const ctl=new AbortController()
   SVSTTS.synth=async(t,v,o)=>{ctl.abort();try{await o.fetch(location.href,{})}catch{};throw Error('stopped')}
   const done=await Editor.film.voice(current,()=>{},()=>ctl.signal.aborted,ctl.signal)
   if(done!==false||Editor.film.voiceStatus().ready!==0)throw Error('abort')
   console.log('50 minute draft count and cancel passed')
 })
 console.log('Studio UI passed',width)
 await page.close()
 }
 }finally{await browser.close();server.kill()}
 const {plan}=await import('../render-kit/lib.mjs')
 assert.deepEqual(plan({total:9,settings:{fps:10},doc:{scenes:[{dur:3,chapter:0},{dur:6,chapter:1}]}},5).map(c=>c.f1),[30,80,90])
 for(const [res,w] of [['720',1280],['1080',1920],['4k',3840]]){
 const file='/tmp/'+res
 fs.writeFileSync(file+'.json',JSON.stringify({title:'review',settings:{res,fps:2,tts:false},doc:{ratio:'16:9',cast:[],scenes:[{dur:1,layers:[{kind:'bg',proc:'village',start:0,dur:1,keys:[]}]}]},assets:{}}))
 cp.execFileSync('node',['render-kit/svs-render.mjs',file+'.json','--work',file+'-dir','--out',file+'.mp4','--single','--resume'],{stdio:'inherit'})
 const streams=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file+'.mp4'])).streams
 assert(streams.some(x=>x.width===w&&x.codec_name==='h264'&&+x.nb_frames===2))
 assert(streams.some(x=>x.codec_name==='aac'))
 console.log('MP4 passed',res)
 }
}
main().catch(e=>{console.error(e);process.exit(1)})
