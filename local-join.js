// Reopen numbered Studio fragments after the original tab is gone.
// Media stays local. ZIP checksums are verified in bounded chunks.
;(function(){
 'use strict'
 const partialName=/^\d+-video-(\d+)-scenes-(\d+)-(\d+)-(.+-partial)-(\d+)\.mp4$/i
 const matchName=/^(.+)-(\d+)\.mp4$/i
 function orderedParts(files,expected){
  const rows=Array.from(files,file=>{
   // An extracted partial ZIP includes the archive index and scene range.
   if(!file.size)throw Error('खाली फ़ाइल मिली। सही भाग चुनें।')
   const partial=partialName.exec(file.name)
   if(partial)return {file,series:'partial:'+partial[1]+':'+partial[4],number:+partial[5],first:+partial[2],last:+partial[3]}
   const match=matchName.exec(file.name)
   if(!match)throw Error('हर फ़ाइल के अंत में -001.mp4 जैसा नंबर चाहिए।')
   return {file,series:'file:'+match[1],number:Number(match[2])}
  })
  if(!rows.length)throw Error('कम से कम दो भाग चुनें।')
  rows.sort((a,b)=>a.number-b.number)
  // Batch ZIP entry numbers are global, chapter numbers restart per project.
  // Only accept a changing prefix with a common Studio ID, title and offset.
  if(rows.some(row=>row.series!==rows[0].series)){
   // A large standalone part may sit between two numbered ZIP groups.
   const batch=rows.map(row=>/^file:(?:(\d+)-)?([a-z0-9]{10}-.+)$/i.exec(row.series))
   const first=batch.findIndex(m=>m?.[1])
   if(first>=0){
    const offset=Number(batch[first][1])-rows[first].number
    if(offset>=0&&batch.every((m,i)=>m&&m[2]===batch[first][2]&&
       (!m[1]||(Number.isSafeInteger(+m[1])&&+m[1]-rows[i].number===offset)))){
     for(const row of rows)row.series='zip:'+batch[first][2]
    }
   }
  }
  // Scan existing entries only. Never allocate or loop up to a typed part count.
  const gaps=[]
  const gap=(lo,hi)=>gaps.push(lo===hi?String(lo):lo+'–'+hi)
  for(const [i,row] of rows.entries()){
   const prev=rows[i-1]
   if(row.series!==rows[0].series)throw Error('फ़ाइलों के नाम अलग हैं। एक ही फ़िल्म के भाग चुनें।')
   if(!Number.isSafeInteger(row.number)||row.number<1)throw Error('भाग का नंबर 001 से शुरू होना चाहिए।')
   if(row.number===prev?.number)throw Error('भाग '+row.number+' दो बार चुना गया।')
   const next=(prev?.number??0)+1
   if(row.number>next)gap(next,row.number-1)
   if(row.first!=null&&(!Number.isSafeInteger(row.last)||!Number.isSafeInteger(row.first)||
      row.first<1||row.last<row.first||row.first<=(prev?.last??0)||
      (row.number===next&&row.first!==(prev?.last??0)+1)))
    throw Error('भाग '+row.number+' में सीन का क्रम टूटा है।')
  }
  const last=rows[rows.length-1].number
  if(expected!=null){
   if(!Number.isSafeInteger(expected)||expected<2)throw Error('कुल भाग की सही संख्या भरें।')
   if(last>expected)throw Error('भाग '+last+' मिला, लेकिन कुल '+expected+' भाग भरे हैं। संख्या या फ़ाइल जाँचें।')
   if(last<expected)gap(last+1,expected)
  }
  if(gaps.length){
   const hint=expected==null?'आखिरी भाग जाँचने के लिए कुल भाग भरें। ':'कुल '+expected+' भाग चाहिए। '
   throw Error(hint+'गायब भाग • '+gaps.join(', '))
  }
  if(rows.length<2)throw Error('कम से कम दो भाग चुनें।')
  return rows.map(r=>r.file)
 }
 // A phone's file provider can stop responding inside arrayBuffer().
 // Stop waiting without letting a late read update this or the next job.
 async function interruptible(signal,run){
  signal.throwIfAborted()
  let cancel
  const stopped=new Promise((_,reject)=>{
   cancel=()=>reject(signal.reason)
   signal.addEventListener('abort',cancel,{once:true})
  })
  try{
   const value=await Promise.race([stopped,Promise.resolve().then(()=>{
    signal.throwIfAborted()
    return run()
   })])
   signal.throwIfAborted()
   return value
  }finally{signal.removeEventListener('abort',cancel)}
 }
 async function assembleFiles(files,signal,tell,probe,movie,expected,verified=new WeakMap()){
  const parts=orderedParts(files,expected)
  let total=0,audio=false
  for(const [i,file] of parts.entries()){
   signal.throwIfAborted()
   // Only reuse successful timing results for the exact immutable File/Blob.
   // Order, compatibility, the actual join and final playback checks always run.
   let info=verified.get(file)
   if(!info){
    tell('भाग जाँच रहे हैं • '+(i+1)+' / '+parts.length)
    info=await interruptible(signal,()=>probe.timing(file,signal))
   }
   signal.throwIfAborted()
   if(!info?.ok||!(info.duration>0))throw Error('भाग '+(i+1)+' • '+(info?.reason||
    (info?.gap>=.35?'आवाज़ और वीडियो की अवधि अलग है।':'स्टूडियो का सही खंडित MP4 चुनें।')))
   verified.set(file,info)
   total+=info.duration
   audio=audio||info.hasAudio
  }
  const progress=text=>{if(!signal.aborted)tell(text)}
  const result=await interruptible(signal,()=>movie.joinChecked(parts,total,audio,signal,()=>signal.aborted,progress,movie.pictureCheck))
  signal.throwIfAborted()
  return result
 }
 // Only the uncompressed UTF-8 layout produced by downloadZip is supported.
 // Never unpack paths or buffer the entire archive, including on Android.
 // A checkpoint belongs to one immutable File reference in one pending selection.
 // Picking a replacement, even with the same name and size, starts fresh.
 async function readStudioZip(zip,signal,tell,checkpoint={}){
  if(checkpoint.file!==zip){
   Object.assign(checkpoint,{file:zip,entries:[],cursor:null,offset:0,scanned:0,sum:-1})
  }
  const check=ok=>{if(!ok)throw Error('ZIP अधूरी या असंगत है। स्टूडियो की मूल ZIP चुनें।')}
  const read=async(at,size)=>{
   signal.throwIfAborted()
   check(at>=0&&at+size<=zip.size)
   // An Android file provider may stall. Release the panel on cancellation
   // even if the underlying read cannot be interrupted.
   let cancel,data
   try{
    const stopped=new Promise((_,reject)=>{
     cancel=()=>reject(signal.reason)
     signal.addEventListener('abort',cancel,{once:true})
    })
    data=await Promise.race([zip.slice(at,at+size).arrayBuffer(),stopped])
    if(data.byteLength!==size)throw Error('ZIP का हिस्सा अधूरा पढ़ा गया।')
   }catch(e){
    signal.throwIfAborted()
    const error=Error('ZIP पढ़ना रुक गया।')
    error.retryRead=true
    throw error
   }finally{signal.removeEventListener('abort',cancel)}
   signal.throwIfAborted()
   return new DataView(data)
  }
  const u16=(v,p)=>v.getUint16(p,true),u32=(v,p)=>v.getUint32(p,true)
  const end=await read(zip.size-22,22)
  check(u32(end,0)===0x06054b50&&!u32(end,4)&&!u16(end,20))
  const count=u16(end,10),offset=u32(end,16)
  check(count>0&&count<65535&&count===u16(end,8)&&offset+u32(end,12)===zip.size-22)
  const entries=checkpoint.entries,table=Uint32Array.from({length:256},(_,v)=>{
   for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0)
   return v
  })
  let cursor=checkpoint.cursor??offset,expected=checkpoint.offset
  const decoder=new TextDecoder('utf-8',{fatal:true})
  for(let i=entries.length;i<count;i++){
   const dir=await read(cursor,46)
   const length=u16(dir,28),size=u32(dir,24),crc=u32(dir,16)
   check(u32(dir,0)===0x02014b50&&u16(dir,8)===2048&&u16(dir,10)===0)
   check(!u32(dir,30)&&!u16(dir,34)&&u32(dir,42)===expected)
   check(length>0&&length<=1024&&size>0&&u32(dir,20)===size)
   const data=expected+30+length
   check(data+size<=offset&&cursor+46+length<=zip.size-22)
   const local=await read(expected,30+length)
   check(u32(local,0)===0x04034b50&&u16(local,26)===length&&!u16(local,28))
   for(let j=4;j<26;j++)check(local.getUint8(j)===dir.getUint8(j+2))
   const bytes=new Uint8Array((await read(cursor+46,length)).buffer)
   check(bytes.every((b,j)=>b===local.getUint8(30+j)))
   let name
   try{name=decoder.decode(bytes)}catch{throw Error('ZIP में फ़ाइल का नाम सही नहीं है।')}
   check(/^\d+-[^/\\\x00-\x1f]+\.mp4$/i.test(name))
   let sum=checkpoint.sum
   for(let j=checkpoint.scanned;j<size;j+=1048576){
    tell('ZIP जाँच • '+(i+1)+' / '+count+' • '+Math.floor(100*(data+j)/offset)+'%')
    const block=await read(data+j,Math.min(1048576,size-j))
    const chunk=new Uint8Array(block.buffer)
    for(let h=0;h<chunk.length;h++)sum=table[(sum^chunk[h])&255]^(sum>>>8)
    checkpoint.sum=sum
    checkpoint.scanned=j+chunk.length
   }
   if((~sum>>>0)!==crc)throw Error('ZIP में '+name+' की CRC जाँच विफल हुई। दोबारा डाउनलोड करें।')
   const part=zip.slice(data,data+size,'video/mp4')
   Object.defineProperty(part,'name',{value:name})
   entries.push(part)
   cursor+=46+length
   expected=data+size
   Object.assign(checkpoint,{cursor,offset:expected,scanned:0,sum:-1})
  }
  check(cursor===zip.size-22&&expected===offset)
  return entries
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={orderedParts,assembleFiles,readStudioZip};return}
 const panel=document.getElementById('local-join')
 if(!panel)return
 const input=panel.querySelector('input[type=file]'),order=panel.querySelector('ol'),note=panel.querySelector('[role=status]')
 const [start,stop,clear,resume]=panel.querySelectorAll('button'),download=panel.querySelector('a')
 const count=panel.querySelector('input[inputmode=numeric]')
 count.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
 const chosen=[]
 let verified=new WeakMap()
 let paused=null
 function setPaused(batch){
  paused=batch
  if(resume)resume.hidden=!batch
 }
 setPaused(null)
 const picker=panel.querySelector('select')
 const downloads=new Map(),totals=new Map()
 let active=null,removeButtons=[],selected=[],filter='',key=''
 // Group for display only. orderedParts still validates all original names and offsets.
 function filmKey(file){
  const partial=partialName.exec(file.name)
  if(partial)return 'partial:'+partial[1]+':'+partial[4]
  const match=matchName.exec(file.name)
  return match?'file:'+match[1].replace(/^\d+-(?=[a-z0-9]{10}-.+)/i,''):'other'
 }
 function label(id){
  if(id==='other')return 'बिना भाग संख्या'
  return id.replace(/^partial:/,'अधूरे भाग • ').replace(/^file:/,'')
 }
 function refreshPicker(){
  const groups=new Map()
  for(const file of chosen){
   const id=filmKey(file)
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push(file)
  }
  // Keep successful downloads reachable even after the last input is removed.
  for(const id of downloads.keys())if(!groups.has(id))groups.set(id,[])
  if(!groups.has(filter)||groups.size<2)filter=''
  if(picker){
   picker.replaceChildren()
   const option=(value,text)=>{
    const item=document.createElement('option')
    item.value=value;item.textContent=text;picker.append(item)
   }
   option('','सभी फ़ाइलें ('+chosen.length+')')
   for(const [id,files] of groups)option(id,label(id)+' • '+files.length+(downloads.has(id)?' • MP4 तैयार':''))
   picker.value=groups.size===1?groups.keys().next().value:filter
   picker.disabled=groups.size<2
  }
  const next=picker?(filter||(groups.size===1?groups.keys().next().value:'')):''
  selected=next?groups.get(next):chosen
  if(key!==next){
   if(!key&&next&&totals.has('')){totals.set(next,totals.get(''));totals.delete('')}
   key=next
   count.value=totals.get(key)||''
  }
  count.disabled=!!picker&&!key&&groups.size>1
  const saved=downloads.get(key)
  download.hidden=!saved
  if(saved){
   download.href=saved.url
   download.textContent=saved.text
   download.download=saved.name
  }else if(download.href)download.removeAttribute('href')
  return count.disabled
 }
 if(picker)picker.onchange=()=>{if(!active){filter=picker.value;refresh()}}
 function showParts(rows){
  removeButtons=[]
  for(const file of rows){
   const li=document.createElement('li'),remove=document.createElement('button')
   li.textContent=file.name
   remove.type='button'
   remove.textContent='हटाएँ'
   remove.style.minHeight='44px'
   remove.setAttribute('aria-label',file.name+' हटाएँ')
   remove.onclick=()=>{
    if(active)return
    const at=chosen.indexOf(file)
    if(at>=0){chosen.splice(at,1);verified.delete(file)}
    changed()
   }
   li.append(remove)
   removeButtons.push(remove)
   order.append(li)
  }
 }
 const tell=text=>note.textContent=text
 function totalParts(){
  const digits=count.value.trim().replace(/[०-९]/g,c=>String(c.charCodeAt(0)-0x966))
  return /^[0-9]+$/.test(digits)&&Number.isSafeInteger(+digits)&&+digits>=2?+digits:null
 }
 function refresh(){
  if(active)return
  order.replaceChildren()
  removeButtons=[]
  start.disabled=true
  const mixed=refreshPicker()
  clear.disabled=!paused&&!downloads.size&&!chosen.length&&!count.value
  if(mixed){showParts(chosen);tell('ऊपर सूची से एक फ़िल्म चुनें। बाकी फ़ाइलें सुरक्षित रहेंगी।');return}
  if(!selected.length){tell('');return}
  try{
   const expected=totalParts()
   const rows=orderedParts(selected,expected)
   showParts(rows)
   if(expected==null)throw Error(rows.length+' भाग चुने। मूल फ़िल्म के कुल भाग भरें ताकि आखिरी भाग न छूटे।')
   start.disabled=false
   tell(rows.length+' भाग मिले। फ़िल्म और क्रम जाँच लें।')
  }catch(e){if(!removeButtons.length)showParts(selected);tell(e.message)}
 }
 clear.onclick=()=>{
  if(active)return
  setPaused(null)
  verified=new WeakMap()
  chosen.length=0
  input.value=count.value=''
  for(const saved of downloads.values())URL.revokeObjectURL(saved.url)
  downloads.clear();totals.clear();filter=key=''
  refresh()
 }
 stop.onclick=()=>{stop.disabled=true;active?.abort()}
 start.onclick=async()=>{
  if(active||start.disabled||totalParts()==null)return
  const ctl=active=new AbortController()
  if(picker)picker.disabled=true
  if(resume)resume.disabled=true
  input.disabled=count.disabled=start.disabled=clear.disabled=true
  stop.hidden=stop.disabled=false
  try{
   for(const button of removeButtons)button.disabled=true
   const result=await assembleFiles(selected.slice(),ctl.signal,tell,SVSJoin,MovieTools,totalParts(),verified)
   ctl.signal.throwIfAborted()
   const replacement=URL.createObjectURL(result.blob)
   const prior=downloads.get(key)
   if(prior)URL.revokeObjectURL(prior.url)
   download.href=replacement
   download.textContent='जुड़ी MP4 डाउनलोड करें • '+count.value+' भाग • '+(result.blob.size/1048576).toFixed(1)+' MiB'
   const name=key?'Studio-'+label(key).replace(/[^a-zA-Z0-9ऀ-ॿ_-]+/g,'-').slice(0,72)+'-Joined.mp4':'Studio-Joined.mp4'
   downloads.set(key,{url:replacement,text:download.textContent,name})
   tell('MP4 तैयार है। टैब बंद करने से पहले डाउनलोड करें।'+(result.dark?' कुछ फ़्रेम गहरे हैं, जाँच लें।':''))
  }catch(e){
   const done=selected.filter(file=>verified.has(file)).length
   const status=done?' समय जाँच पूरी • '+done+' / '+selected.length+'। इसी टैब में फिर दबाएँ। जाँचे भागों की समय जाँच दोहराए बिना MP4 शुरू से जुड़ेगी।':' फिर प्रयास करें।'
   tell((ctl.signal.aborted?'जोड़ना रोका।':e.message||'भाग नहीं जुड़े।')+' मूल भाग सुरक्षित हैं।'+status)
  }finally{
   active=null;stop.hidden=true
   if(resume)resume.disabled=false
   for(const button of removeButtons)button.disabled=false
   input.disabled=count.disabled=start.disabled=clear.disabled=false
   refreshPicker()
  }
 }
 // Keep the last successful download distinguishable during a new attempt.
 const changed=()=>{
  if(!active&&downloads.has(key))downloads.get(key).text='पिछली जुड़ी MP4 डाउनलोड करें'
  refresh()
 }
 const archive=f=>/\.zip$/i.test(f.name)
 async function importBatch(batch){
  const ctl=active=new AbortController()
  setPaused(null)
  stop.hidden=stop.disabled=false
  if(picker)picker.disabled=true
  input.disabled=count.disabled=start.disabled=clear.disabled=true
  for(const button of removeButtons)button.disabled=true
  const {picks,pending}=batch
  let error=''
  try{
   while(batch.index<picks.length){
    ctl.signal.throwIfAborted()
    const file=picks[batch.index]
    if(archive(file)){
     const prefix=picks.length>1?'फ़ाइल '+(batch.index+1)+' / '+picks.length+' • ':''
     const parts=await readStudioZip(file,ctl.signal,text=>tell(prefix+text),batch.checkpoint)
     for(const part of parts)pending.push(part)
     batch.checkpoint={}
    }else pending.push(file)
    batch.index++
   }
   ctl.signal.throwIfAborted()
   // Commit all parts together, only after the last archive passes its CRC.
   for(const part of pending)chosen.push(part)
  }catch(e){
   error=(ctl.signal.aborted?'ZIP जाँच रोकी।':e.message||'ZIP नहीं खुली।')+' पिछला चयन सुरक्षित है।'
   if(resume&&(ctl.signal.aborted||e.retryRead)){
    setPaused(batch)
    const done=pending.length+(batch.checkpoint.entries?.length||0)
    const mb=Math.floor((batch.checkpoint.scanned||0)/1048576)
    error+=' '+done+' फ़ाइलें पूरी।'+(mb?' अगले भाग के '+mb+' MiB पढ़े।':'')+' इसी टैब में “ZIP जाँच जारी रखें” दबाएँ।'
   }
  }finally{
   active=null;stop.hidden=true
   input.disabled=count.disabled=false
   if(error){refresh();tell(error)}else changed()
  }
 }
 if(resume)resume.onclick=()=>{if(!active&&paused)return importBatch(paused)}
 input.onchange=async()=>{
  if(active||!input.files.length)return
  const picks=Array.from(input.files)
  input.value=''
  setPaused(null)
  if(picks.some(archive))return importBatch({picks,pending:[],index:0,checkpoint:{}})
  for(const file of picks)chosen.push(file)
  changed()
 }
 count.oninput=()=>{totals.set(key,count.value);changed()}
 refresh()
})()
