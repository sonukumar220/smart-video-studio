const MovieTools=(()=>{
// Build coverage without reordering the editor's layer stack.
function speakerLayer(x){
 return !x.hidden&&(x.kind==='char'||(x.kind==='photo'&&x.assetId))
}
function covers(layers,id,start,stop){
 let through=start
 for(const x of layers){
  if(x.castId!==id||!(x.dur>0)||!(x.start<=through+.05))continue
  through=Math.max(through,+x.start + +x.dur)
  if(through>start&&through>=stop-.1)return true
 }
 return false
}
function audit(d){
 const out=[],cast=new Map((d.cast||[]).map(c=>[c.id,c])),names=new Map()
 function add(i,msg,panel='lines',line=-1){out.push({i,msg,panel,line})}
 if(d.expectedScenes&&d.expectedScenes!==d.scenes?.length)add(-1,'स्क्रिप्ट में '+d.expectedScenes+' सीन थे, अभी '+d.scenes.length+' हैं','scene')
 if(!d.scenes?.length)add(-1,'कोई सीन नहीं','scene')
 for(const c of cast.values()){
  const name=String(c.name||'').trim()
  if(names.has(name)&&names.get(name)!==c.id)add(d.scenes.findIndex(s=>s.layers?.some(x=>x.castId===c.id)),'एक नाम के दो पात्र • '+name,'layers')
  names.set(name,c.id)
 }
 for(const [i,s] of (d.scenes||[]).entries()){
  const ls=s.lines||[],layers=(s.layers||[]).filter(x=>!x.hidden),actors=layers.filter(x=>x.kind==='char')
  if(!(s.dur>0&&Number.isFinite(s.dur))||!layers.length)add(i,'सीन खाली या अवधि गलत','scene')
  if(!layers.some(x=>x.kind==='bg'&&(x.proc||x.assetId||x.color)))add(i,'बैकग्राउंड जाँचें','layers')
  if(!ls.length&&!s.voice?.assetId)add(i,'बिना संवाद का दृश्य','audio')
  if(d.subtitles===false&&ls.length)add(i,'कैप्शन बंद हैं','director')
  for(const x of actors){
   if(!cast.has(x.castId))add(i,'पात्र का रिकॉर्ड गायब','layers')
   if(s.dur>6&&!x.autoGesture&&(!x.action||['none','idle'].includes(x.action))&&!(x.keys?.length>1||x.cues?.length))add(i,'स्थिर पात्र • '+(x.name||''),'director')
  }
  let prev=-Infinity
  for(const k of s.cam?.keys||[]){
   if(![k.t,k.x,k.y,k.s].every(Number.isFinite)||k.t<0||k.t>s.dur||k.t-prev<.18||k.s<1||k.s>2.5||Math.min(k.x,k.y)<0||Math.max(k.x,k.y)>1)add(i,'कैमरा कट या फ़ोकस जाँचें','director')
   prev=k.t
  }
  const speakers=layers.filter(speakerLayer).sort((x,y)=>x.start-y.start)
  // Keep original indices for the issue links, even after moving a line.
  const timeline=Array.from(ls.entries()).sort(([,x],[,y])=>(+x.start||0)-(+y.start||0))
  let end=0
  for(const [j,l] of timeline){
   const flag=m=>add(i,'संवाद '+(j+1)+' • '+m,'lines',j)
   const t=(l.text||'').trim(),a=+l.start,b=+l.dur,len=+l.audioDur||b
   if(!t||!/[ऀ-ॿ]/.test(t))flag('हिंदी पाठ जाँचें')
   if(!l.audioId&&!s.voice?.assetId)flag('आवाज़ बाकी')
   if(!Number.isFinite(a+b)||!(b>0)||a<0||a+Math.max(len,b)>s.dur+.08)flag('समय सीन से बाहर')
   if(Number.isFinite(a+b)&&a>=0&&b>0&&Number.isFinite(a+len)&&len>0){
    if(a<end-.08)flag('आवाज़ें एक साथ')
    if(a-end>2.5)flag('लंबा विराम')
    end=Math.max(end,a+len)
   }
   if(l.sub===false||t.length>115||t.length/b>22)flag('कैप्शन की लंबाई या समय')
   if(l.audioId){
    const rate=t.split(/\s+/).length*60/len
    if(t.length>10&&(rate<65||rate>205))flag('गति '+Math.round(rate)+' शब्द प्रति मिनट')
    if(Math.abs(len-b)>.35)flag('ऑडियो और संवाद की अवधि अलग')
    if(l.castId&&(!l.lip?.length||l.lip.every(v=>v[1]==='X')||l.lip.some(v=>v[0]>len+.1)))flag('लिप-सिंक ट्रैक जाँचें')
   }
   if(l.castId){
    const c=cast.get(l.castId)
    if(!c||l.speaker&&c.name.trim()!==l.speaker.trim())flag('वक्ता और पात्र अलग')
    if(!covers(speakers,l.castId,a,a+b))flag('वक्ता दिखाई नहीं दे रहा')
   }
  }
  if(ls.length&&s.dur-end>3)add(i,'अंत में लंबा विराम')
 }
 return out
}
function faceCheck(sc,line,R,ratio,track){
 const layers=sc.layers.filter(x=>speakerLayer(x)&&x.castId===line.castId)
 if(!layers.length||!line.castId||!line.lip?.length||!track?.data?.length)return ''
 const w=ratio==='9:16'?540:960,h=ratio==='16:9'?540:960
 let quiet=0,leak=0,voiced=0,flat=0,miss=0,n=0
 // Sample the actor present at each cut. Photo animation uses a separate
 // renderer, so don't apply puppet jaw thresholds to it.
 function at(t){
  let cam,photo=false,active=false
  for(const L of layers){
   if(!R.isActive(L,t))continue
   active=true
   if(L.kind==='photo'){photo=true;continue}
   cam??=R.camAt(sc,t,w,h)||{tx:0,ty:0,z:1}
   const state=R.layerState(L,t,w,h,.5,true)
   const x=state.x*cam.z+cam.tx,y=(state.y-.82*state.h)*cam.z+cam.ty
   if(x>=0&&x<=w&&y>=0&&y<=h)return L
  }
  return photo?'photo':active?'outside':null
 }
 for(let k=0;k<track.data.length;k+=3){
  const t=line.start+k*track.dt
  if(t>=line.start+line.dur||t>=sc.dur)break
  const L=at(t)
  if(!L||L==='photo')continue
  n++
  if(L==='outside'){miss++;continue}
  const ts=R.talkState(sc,L,t),gap=R.smoothMouth(sc,L,t,ts)[0]*(L.lipPower??1)
  if(track.data[k]<4){quiet++;if(gap>.11)leak++}
  if(track.data[k]>60){voiced++;if(gap<.025)flat++}
 }
 const msgs=[]
 if(n&&miss/n>.28)msgs.push('वक्ता का चेहरा फ़्रेम से बाहर हो सकता है')
 if(quiet>=5&&leak/quiet>.34)msgs.push('विराम में होंठ खुल रहे हैं')
 if(voiced>=6&&flat/voiced>.48)msgs.push('तेज़ आवाज़ पर भी होंठ बंद हैं')
 if(line.lipDetail&&line.lipDetail.id!==line.audioId)msgs.push('पुरानी रिकॉर्डिंग का लिप डेटा')
 if(track.bands?.length&&layers.some(x=>x.kind==='char'&&x.hindiLip!==false&&x.smoothLip!==false)){
   const failed=[]
   for(const h of R.alignedHints(line,track)){
     if(h.shape!=='A'||h.b-h.a<.025)continue
     const u=(h.a+h.b)/2,t=line.start+u
     if(t>=sc.dur||u>=line.dur||(track.bands[Math.round(u/track.dt)]?.[0]??0)<15)continue
     const L=at(t)
     if(L?.kind!=='char'||L.hindiLip===false||L.smoothLip===false)continue
     const ts=R.talkState(sc,L,t)
     if(ts.line===line&&R.smoothMouth(sc,L,t,ts)[0]*(L.lipPower??1)>.12)failed.push(u.toFixed(2))
   }
   if(failed.length)msgs.push('प/ब/म पर होंठ जाँचें • संवाद में '+failed.slice(0,3).join(', ')+' सेकंड (अनुमान)')
 }
 return msgs.join(' • ')
}
function silence(buf){
 const size=Math.max(1,Math.round(buf.sampleRate*.05)),channels=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i))
 let max=0,run=0,loud=false
 for(let i=0;i<buf.length;i+=size){
  const stop=Math.min(i+size,buf.length)
  let sum=0
  for(const c of channels)for(let j=i;j<stop;j++)sum+=c[j]*c[j]
  if(sum<.00001*(stop-i)*channels.length)run+=stop-i
  else{run=0;loud=true}
  max=Math.max(max,run)
 }
 return !loud?'रिकॉर्डिंग में आवाज़ नहीं':max/buf.sampleRate>1.6?'रिकॉर्डिंग में '+(max/buf.sampleRate).toFixed(1)+' सेकंड चुप्पी':''
}
function chapters(scenes,limit=75){
 const out=[]
 for(let i=0;i<scenes.length;i++){
  let g=out.at(-1),s=scenes[i]
  if(!Number.isFinite(s.dur)||s.dur<=0)throw Error('सीन '+(i+1)+' की अवधि गलत')
  // Match SVSRender.sceneLength's minimum, including imported short scenes.
  const seconds=Math.max(.5,s.dur)
  if(!g||g.sec+seconds>limit||s.chapter!==g.chapter){g={first:i+1,sec:0,chapter:s.chapter};out.push(g)}
  g.last=i+1;g.sec+=seconds
 }
 return out
}
// Group targets split only between scenes. Alert before recording an oversized scene;
// do not silently cut dialogue or change the project to satisfy the target.
function localPartWarnings(scenes,res){
 const limit=res==='4k'?30:65;
 return scenes.flatMap((s,i)=>Number.isFinite(s.dur)&&s.dur>limit?[{i,panel:'scene',line:-1,msg:'लंबा सीन '+s.dur.toFixed(1)+' सेकंड • इस गुणवत्ता में छोटे भाग का लक्ष्य '+limit+' सेकंड है। संवाद सुरक्षित रखते हुए सीन बाँटें, या PC जॉब चुनें।'}]:[]);
}
function direct(s,i){
 s.cam=s.lines?.some(l=>l.castId)?{mode:'dialogue',zoom:1.45+(i%3)*.12}:{mode:i%2?'in':'drift',zoom:1.15}
 for(const x of s.layers||[])if(x.kind==='char'){
  x.filmAct=true;x.autoGesture=true;x.eyeAct=true;x.listen=true;x.gestureGain=1
 }
}
function progress(done,total,elapsed,rendered){
 const left=Math.max(0,total-done)
 return {pc:Math.min(100,Math.floor(100*done/total)),eta:rendered>0?Math.ceil(elapsed*left/rendered):null}
}
// Probe actual pixels, including later frames. A dark fade is valid, so only
// classify a clip as black if every decoded sample is essentially black.
function pictureCheck(blob,signal,expected){
 return new Promise(resolve=>{
  const v=document.createElement('video'),url=URL.createObjectURL(blob)
  const canvas=document.createElement('canvas')
  canvas.width=48;canvas.height=32
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  let settled=false,timer,targets=[],first=true
  const samples=[]
  const fail=()=>finish(false,'फ़्रेम नहीं खुला')
  function finish(ok,reason=''){
   if(settled)return
   settled=true
   clearTimeout(timer);signal?.removeEventListener('abort',fail)
   v.onloadeddata=v.onseeked=v.onerror=null
   v.removeAttribute('src');v.load();URL.revokeObjectURL(url)
   resolve({ok,reason,samples})
  }
  function sample(){
   if(settled)return
   try{
    if(!v.videoWidth||!v.videoHeight||!ctx)return fail()
    if(first){
     first=false
     const duration=Number.isFinite(v.duration)&&v.duration>0?v.duration:expected
     if(expected>0&&duration<expected-Math.max(.45,expected*.02))return finish(false,'वीडियो अधूरा है')
     if(duration>.25){
      const end=Math.max(.1,duration-.12)
      const times=[duration*.25,duration*.5,duration*.8,end]
      if(duration>12.12)times.push(12)
      targets=times.sort((a,b)=>a-b).filter((t,i,a)=>t<=end&&(!i||t-a[i-1]>.06))
     }
    }
    ctx.clearRect(0,0,48,32);ctx.drawImage(v,0,0,48,32)
    const data=ctx.getImageData(0,0,48,32).data
    let lit=0
    for(let k=0;k<data.length;k+=4)if(Math.max(data[k],data[k+1],data[k+2])>14)lit++
    samples.push({time:+v.currentTime.toFixed(3),dark:lit<3})
    if(targets.length){
     clearTimeout(timer);timer=setTimeout(fail,6000)
     v.currentTime=targets.shift()
    }else if(samples.every(f=>f.dark))finish(false,'जाँचे गए सभी फ़्रेम काले हैं')
    else finish(true)
   }catch{fail()}
  }
  v.playsInline=true;v.muted=true;v.preload='auto'
  v.onloadeddata=()=>{v.onloadeddata=null;v.onseeked=sample;sample()}
  v.onerror=fail
  signal?.addEventListener('abort',fail,{once:true})
  if(signal?.aborted)return fail()
  timer=setTimeout(fail,9000)
  v.src=url
 })
}
// Older recorders return a boolean instead of a per-frame report.
async function inspectClip(blob,duration,expectAudio,signal,stale,checkPicture){
 const result=await checkPicture(blob,signal,duration)
 const proof=typeof result==='boolean'?{ok:result,samples:[],reason:result?'':'फ़्रेम नहीं खुला'}:result
 if(!proof.ok||stale())return proof
 const format=await SVSJoin.codecs?.(blob)
 if(expectAudio&&!format?.soun){
  const reason=format?'ऑडियो ट्रैक गायब है':'ऑडियो ट्रैक की पुष्टि नहीं हुई'
  return {...proof,format,ok:false,reason}
 }
 return {...proof,format}
}
// First attempt and manual retry must meet the same playback and timing checks.
async function joinChecked(parts,total,expectAudio,signal,stale,tell,checkPicture){
 const blob=await SVSJoin.join(parts,signal,(n,count)=>tell('MP4 जोड़ रहे हैं • '+n+' / '+count))
 if(stale())return
 tell('जुड़ी MP4 के फ़्रेम और आवाज़ जाँच रहे हैं…')
 const proof=await inspectClip(blob,total,expectAudio,signal,stale,checkPicture)
 if(stale())return
 if(!proof.ok)throw Error('जुड़ी फ़ाइल में '+proof.reason)
 // Several tolerable chapter shortfalls can add up to a missing ending.
 const timing=await SVSJoin.timing(blob,signal,total)
 if(stale())return
 if(!timing?.ok)throw Error('जुड़ी MP4 • '+(timing?.reason||'वीडियो और ऑडियो का समय सत्यापित नहीं हुआ'))
 return {blob,dark:proof.samples.some(f=>f.dark)}
}
return {joinChecked,inspectClip,pictureCheck,audit,faceCheck,silence,chapters,localPartWarnings,direct,progress}
})()
;(function(){
 const el=id=>document.getElementById(id),note=t=>el('filmNote').textContent=t
 const R=SVSRender,desk=el('filmDesk')
 let task=null,urls=[]
 // One editor session, one project revision and export mode. Retain
 // references to checked Blobs only, never a second copy of the movie.
 const localParts=new Map()
 let localPrefix=null
 function resetDownloads(){
  urls.forEach(u=>URL.revokeObjectURL(u));urls=[]
  el('filmParts').replaceChildren()
 }
 function clear(){
  localParts.clear();localPrefix=null
  resetDownloads();el('filmIssues').replaceChildren()
 }
 function localRecovery(prefix){
  if(localPrefix!==prefix){localParts.clear();localPrefix=prefix}
  return {
   get:key=>localParts.get(key),
   keep:(key,blob)=>localParts.set(key,blob),
   drop:key=>localParts.delete(key)
  }
 }
 function link(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);urls.push(a.href);a.download=name;a.textContent='डाउनलोड • '+name;el('filmParts').append(a)
 }
 const checkPicture=(...args)=>MovieTools.pictureCheck(...args)
 function dubbing(stats){
   el('filmDubStatus').textContent='आवाज़ें '+stats.ready+'/'+stats.total+' · रिकॉर्डिंग '+R.timecode(stats.seconds)
 }
 function summary(d){dubbing(Editor.film.voiceStatus());el('filmSummary').textContent=d.scenes.length+' सीन · '+R.timecode(R.projectLength(d));el('filmScene').max=d.scenes.length}
 document.addEventListener('movie-open',e=>{
  if(e.detail!==current||Editor.projectId!==current||curStep==='script')return
  clear();desk.hidden=false;el('filmScene').value=1;el('filmProgress').value=0;summary(Editor.doc)
  note('प्रीव्यू के बाद आवाज़ और गुणवत्ता जाँचें।')
  const p=getP(current)
  if(p?.movieDub&&!task){p.movieDub=false;putP(p);el('filmVoice').click()}
 })
 window.addEventListener('hashchange',()=>{task?.abort();clear()})
 el('filmForm').onsubmit=async e=>{
  e.preventDefault()
  const idea=el('filmIdea').value.trim(),minutes=Number(el('filmMin').value)
  if(!idea||!Number.isInteger(minutes)||minutes<15||minutes>50||running)return
  const id=SVSStore.uid(),p={id,title:idea.split('\n')[0].slice(0,95),idea,type:'cartoon',minutes,ratio:'16:9',charStyle:'volume',audience:'परिवार',created:new Date().toISOString(),status:'ड्राफ़्ट',script:null,movieAuto:true,movieDub:el('filmDub').checked,movieMusic:el('filmMusic').checked}
  try{putP(p);history.pushState(null,'','#p/'+id+'/script');route();await generate(false)}
  catch(err){alert(err.message)}
 }
 const index=()=>Math.min(Editor.doc.scenes.length-1,Math.max(0,Math.floor(Number(el('filmScene').value)||1)-1))
 el('filmPreview').onclick=()=>Editor.film.preview(index()).catch(e=>note(e.message))
 el('filmEdit').onclick=()=>Editor.film.go(index(),'lines',0)
 el('filmPause').onclick=()=>task?.abort()
 function keepScreen(signal){
  let lease=null,closed=false,pending=false
  const label=el('filmAwakeStatus')
  const release=l=>{if(l&&!l.released)l.release().catch(()=>{})}
  async function acquire(){
   if(closed||pending||signal.aborted||document.hidden||lease&&!lease.released)return
   pending=true
   try{
    const l=await navigator.wakeLock.request('screen')
    if(closed||signal.aborted||document.hidden){release(l);return}
    lease=l;label.textContent='स्क्रीन चालू रखी गई है'
    l.addEventListener('release',()=>{if(lease===l&&!closed){lease=null;label.textContent='स्क्रीन चालू रखें'}})
   }catch{if(!closed)label.textContent='स्क्रीन अपने आप चालू नहीं रह सकती। स्क्रीन चालू रखें।'}
   finally{pending=false}
  }
  function stop(){
   closed=true;document.removeEventListener('visibilitychange',acquire);signal.removeEventListener('abort',stop)
   release(lease);label.textContent=''
  }
  signal.addEventListener('abort',stop,{once:true});document.addEventListener('visibilitychange',acquire);acquire()
  return stop
 }
 function run(id,fn){
  const execute=async batch=>{
   if(task||Editor.projectId!==current||desk.hidden)return
   const d=Editor.doc,owner=current,ctl=task=new AbortController(),signal=ctl.signal
   const stale=()=>signal.aborted||current!==owner||d!==Editor.doc
   const tell=t=>{if(current===owner)note((batch?.label||"")+t)}
   const lock=b=>{desk.querySelectorAll('button:not(#filmPause),select,input').forEach(x=>x.disabled=b);el('filmPause').disabled=!b}
   lock(true);el('filmProgress').value=0
   const releaseScreen=id==='filmLocal'&&el('filmAwake')?.checked?keepScreen(signal):null
   try{const done=await fn(d,tell,stale,signal,owner,batch);if(!stale()&&done!==false){summary(d);el('filmProgress').value=100}
    return {ok:!stale()&&done!==false,paused:stale(),joined:batch?.joined,splitReason:batch?.splitReason,warnings:batch?.warnings,playback:batch?.playback,error:el('filmNote').textContent}}
   catch(e){tell('त्रुटि • '+e.message);return {paused:stale(),error:e.message}}
   finally{releaseScreen?.();if(signal.aborted&&current===owner&&d===Editor.doc){summary(d);tell(id==='filmVoice'?'डबिंग रुकी। जारी रखने के लिए बाकी आवाज़ें दबाएँ।':'रुका। इसी टैब में प्रोजेक्ट और सेटिंग बदले बिना फिर शुरू करें। जाँचे हुए भाग दोबारा इस्तेमाल होंगे।')}lock(false);task=null}
  }
  el(id).onclick=()=>execute(null)
  if(id==='filmLocal')window.recordStoryBatch=b=>b.owner===current?execute(b):null
 }
 run('filmVoice',async(d,tell,stale,signal,id)=>{
  const update=(msg,stats)=>{
    if(stale())return
    dubbing(stats)
    el('filmProgress').value=Math.floor(100*stats.ready/Math.max(1,stats.total))
    tell(msg)
  }
  if(await Editor.film.voice(id,update,stale,signal))tell('आवाज़ तैयार। प्रीव्यू और जाँच करें।')
  else return false
 })
 run('filmScore',async(d,tell)=>{await Editor.film.music(d);tell('खाली संगीत ट्रैक पर धुन लगाई गई।')})
 function show(issues){
  const list=el('filmIssues');list.replaceChildren()
  for(const x of issues){
   const b=document.createElement('button');b.textContent=(x.i<0?'प्रोजेक्ट':'सीन '+(x.i+1))+' • '+x.msg+' ↗'
   b.onclick=()=>{if(x.i<0||!Editor.doc.scenes[x.i])return note('सीन जोड़ें या फिर जाँचें');el('filmScene').value=x.i+1;Editor.film.go(x.i,x.panel,x.line)}
   list.append(b)
  }
 }
 async function scan(d,tell,stale,localRes,batch){
  const issues=await Editor.film.check(d,tell,stale)
  if(localRes)issues.push(...MovieTools.localPartWarnings(d.scenes,localRes))
  if(stale())return false
  show(issues);tell(issues.length+' सुझाव • सुधार के लिए सीन चुनें')
  if(issues.length)desk.querySelector('details').open=true
  if(batch){
   batch.warnings=issues.length
   const broken=issues.find(x=>/फ़ाइल नहीं खुली|रिकॉर्ड गायब|अवधि गलत|लोड नहीं हुआ/.test(x.msg))
   if(broken)throw Error((broken.i>=0?'सीन '+(broken.i+1)+' • ':'')+broken.msg)
   return true
  }
  return !issues.length||confirm(issues.length+' सुझाव हैं। फिर भी रेंडर करें?')
 }
 run('filmCheck',async(d,tell,stale)=>{const issues=await Editor.film.check(d,tell,stale);if(!stale()){show(issues);tell(issues.length+' सुझाव • सुधार के लिए सीन चुनें')}})
 run('filmJob',async(d,tell,stale)=>{
  if(!await scan(d,tell,stale)||stale())return false
  const {job}=await Editor.film.job(el('filmRes').value,+el('filmFPS').value)
  if(stale())return
  link(new Blob([JSON.stringify(job)],{type:'application/json'}),'video.json')
  tell('रेंडर जॉब तैयार। इसे निजी रखें। चलाने के लिए PC पर Node और FFmpeg के साथ render-kit में npm install करें।')
 })
 async function cache(signal){
  return storageWait(signal,8000,(finish,fail)=>{
   const r=indexedDB.open('svs_film_parts_v1',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('chunks')
   r.onblocked=()=>fail(Error('स्टोरेज व्यस्त है'))
   r.onerror=()=>fail(r.error)
   // IDBOpenDBRequest has no cancel method. Close a late connection so
   // another tab can upgrade or remove its database.
   r.onsuccess=()=>{
    const db=r.result
    if(!finish(db))db.close()
    else db.onversionchange=()=>db.close()
   }
  })
 }
 function storageWait(signal,ms,start){
  return new Promise((resolve,reject)=>{
   let settled=false,stop,timer
   function settle(fn,value){
    if(settled)return false
    settled=true
    clearTimeout(timer)
    signal?.removeEventListener('abort',pause)
    fn(value)
    return true
   }
   const fail=e=>settle(reject,e)
   function interrupt(error){
    if(fail(error))try{stop?.()}catch{} // already committed
   }
   const pause=()=>interrupt(signal.reason)
   if(signal?.aborted)return pause()
   signal?.addEventListener('abort',pause,{once:true})
   timer=setTimeout(()=>interrupt(Object.assign(Error('स्टोरेज से समय पर जवाब नहीं मिला'),{name:'TimeoutError'})),ms)
   try{stop=start(value=>settle(resolve,value),fail)}catch(e){fail(e)}
  })
 }
 function chunk(db,key,blob,signal){
  return storageWait(signal,blob?60000:15000,(finish,fail)=>{
   const tx=db.transaction('chunks',blob?'readwrite':'readonly'),s=tx.objectStore('chunks')
   const r=blob?s.put(blob,key):s.get(key)
   tx.oncomplete=()=>finish(r.result)
   tx.onabort=()=>fail(tx.error||Error('स्टोरेज खाली करें'))
   return ()=>tx.abort()
  })
 }
 run('filmLocal',async(d,tell,stale,signal,id,batch)=>{
  if(!window.MediaRecorder?.isTypeSupported('video/mp4')||!HTMLCanvasElement.prototype.captureStream)throw Error('यहाँ MP4 रिकॉर्डिंग उपलब्ध नहीं। PC जॉब चुनें।')
  const res=el('filmRes').value
  if(!await scan(d,tell,stale,res,batch)||stale())return false
  const separate=batch?batch.perScene:el('filmPerScene')?.checked
  const groups=MovieTools.chapters(d.scenes,separate?0:res==='4k'?30:65)
  // Match the editor's padded audio layout, including silent scenes in a voiced movie.
  const expectAudio=d.scenes.some(s=>s.voice?.assetId||s.music?.assetId||s.lines?.some(l=>l.audioId))
  const rendered=[]
  let reused=0,notSaved=0,skipWrites=false
  const source=JSON.stringify(d),hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source))
  const key='studio64-verified-'+(res==='720'?'svs-mobile-avc35-'+el('filmFPS').value+'-':'svs-movie-aa66985-r2-')+id+'-'+res+'-'+Array.from(new Uint8Array(hash)).join('.')
  const total=R.projectLength(d)
  if(batch)batch.exportTarget={total,expectAudio}
  // Keep a verified in-tab checkpoint even if IndexedDB is blocked or full.
  let db=null
  if(stale())return
  try{db=await cache(signal)}catch{}
  if(stale()){db?.close();return}
  // Old grouped exports can contain different scene ranges for the same
  // part number. Leave unrelated checkpoints and per-scene exports intact.
  const regrouped=!separate&&d.scenes.some(s=>s.dur<.5)
  const prefix=key+(separate?'-scene-':regrouped?'-min500-':'-')
  const recovery=batch?batch.recovery:localRecovery(prefix)
  const unverified=[],dark=[],formats=new Set()
  let done=0
  if(batch)el('filmParts').replaceChildren()
  else resetDownloads()
  try{
   for(const [j,g] of groups.entries()){
    if(stale())return
    if(JSON.stringify(d)!==source)throw Error('प्रोजेक्ट बदला। फिर शुरू करें।')
    const k=prefix+j
    let blob=recovery?.get(k),proof
    if(!blob&&db){
     try{blob=await chunk(db,k,undefined,signal)}catch{db.close();db=null}
    }
    if(stale())return
    if(blob?.size){
      tell('सेव भाग '+(j+1)+' की जाँच…')
      proof=await MovieTools.inspectClip(blob,g.sec,expectAudio,signal,stale,checkPicture)
      if(stale())return
      const usable=proof.ok&&(await SVSJoin.timing?.(blob,signal,g.sec))?.ok!==false
      if(stale())return
      if(usable)reused++
      else {recovery?.drop(k);blob=null}
    }
    const update=(t,i,frame,count)=>{
      if(count){tell("भाग "+(j+1)+" • फ़्रेम तैयार हो रहे हैं "+frame+" / "+count);return}
      const v=MovieTools.progress(done+t,total,t,t)
      el('filmProgress').value=v.pc
      tell(v.pc+'% • सीन '+(g.first+i)+' • भाग '+(j+1)+'/'+groups.length+' • बाकी लगभग '+R.timecode(total-done-t))
    }
    const fresh=!blob?.size
    if(fresh){
      if(stale())return
      blob=await Editor.film.record(g,res,document.createElement('span'),el('filmLocal'),signal,update)
      if(stale())return
      if(JSON.stringify(d)!==source)throw Error('रेंडर के दौरान बदलाव हुआ। फिर शुरू करें।')
      if(!blob?.size||!blob.type.startsWith('video/mp4'))throw Error('MP4 नहीं बनी')
    }
    tell('भाग '+(j+1)+' के वीडियो फ़्रेम जाँच रहे हैं…')
    if(fresh)proof=await MovieTools.inspectClip(blob,g.sec,expectAudio,signal,stale,checkPicture)
    if(stale())return
    const format=proof.format
    const timing=fresh&&proof.ok?await SVSJoin.timing?.(blob,signal,g.sec):null
    if(!format)formats.add('अज्ञात')
    else if(!['avc1','avc3'].includes(format.vide)||(format.soun&&format.soun!=='mp4a')){
      formats.add([format.vide,format.soun].filter(Boolean).join('/'))
    }
    const ok=proof.ok
    if(ok&&proof.samples.some(f=>f.dark))dark.push(j+1)
    if(stale())return
    if(JSON.stringify(d)!==source)throw Error('जाँच के दौरान प्रोजेक्ट बदला। फिर शुरू करें।')
    const name='film-'+res+'-part-'+String(j+1).padStart(3,'0')+'.mp4'
    link(blob,name);rendered.push(blob);batch?.parts.push(blob)
    if(!ok)unverified.push((j+1)+' ('+proof.reason+')')
    else if(timing?.ok===false)unverified.push((j+1)+' ('+(timing.reason||'वीडियो या ऑडियो का समय गलत है')+')')
    else {
      recovery?.keep(k,blob,j+1,g.first,g.last,prefix)
      if(fresh){
       if(!db||skipWrites)notSaved++
       else try{await chunk(db,k,blob,signal)}catch(e){
        notSaved++
        // Avoid repeating a long write timeout, but keep reading any
        // chapters saved before this export.
        if(e?.name==='TimeoutError')skipWrites=true
       }
      }
    }
    if(stale())return
    done+=g.sec;update(0,g.last-g.first)
   }
   if(unverified.length){
     tell('इन भागों की जाँच अधूरी है • '+unverified.join(', ')+'। फिर एक्सपोर्ट करें। सही भाग दोबारा इस्तेमाल हो सकेंगे।')
     return false
   }
   let message='तैयार भाग '+groups.length+' • पहले से जाँचे '+reused
   if(rendered.length>1){
    let combined
    try{
     const result=await MovieTools.joinChecked(rendered,total,expectAudio,signal,stale,tell,checkPicture)
     if(stale())return
     combined=result.blob
     if(result.dark)message+=' • जुड़ी फ़ाइल में कुछ फ़्रेम काले मिले। प्लेबैक जाँचें।'
    }catch(e){
     if(stale())return
     combined=null
     const reason=e.message||'भाग नहीं जुड़े'
     if(batch){
      batch.splitReason=reason
      // Keep the original export contract even if the editor changes later.
      batch.joinTarget={total,expectAudio}
     }
     message+=' • '+reason+'। अलग भाग डाउनलोड करें।'
    }
    if(stale())return
    if(JSON.stringify(d)!==source)throw Error('प्रोजेक्ट बदला। फिर शुरू करें।')
    if(combined){
     link(combined,'film-'+res+'-full.mp4')
     if(batch){batch.joined=rendered.length;batch.parts.splice(0,batch.parts.length,combined)}
     message+=' • जुड़ी MP4 के अलग-अलग समय पर फ़्रेम जाँचे।'
    }
   }
   const hints=[]
   if(dark.length)hints.push('कुछ फ़्रेम काले मिले। भाग '+dark.join(', ')+' में फ़ेड और तस्वीर जाँचें।')
   if(formats.size)hints.push('फ़ॉर्मैट '+[...formats].join(', ')+' है। फ़ोन पर तस्वीर या आवाज़ न चले तो 720p PC जॉब से H.264 वीडियो बनाएँ।')
   if(hints.length){
    const playback=hints.join(' • ')
    if(batch)batch.playback=playback
    message+=' • '+playback
   }
   if(notSaved)message+=' • '+notSaved+' भाग फ़ोन या कंप्यूटर पर सेव नहीं हुए। एडिटर बंद करने से पहले डाउनलोड करें।'
   tell(message)
  }finally{db?.close()}
 })
})()
