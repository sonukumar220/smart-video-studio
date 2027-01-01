// Reopen numbered Studio fragments after the original tab is gone.
// Only filenames and small MP4 headers are inspected here. Media stays local.
;(function(){
 'use strict'
 function orderedParts(files,expected){
  const rows=Array.from(files,file=>{
   // An extracted partial ZIP includes the archive index and scene range.
   if(!file.size)throw Error('खाली फ़ाइल मिली। सही भाग चुनें।')
   const partial=/^\d+-video-(\d+)-scenes-(\d+)-(\d+)-(.+-partial)-(\d+)\.mp4$/i.exec(file.name)
   if(partial)return {file,series:'partial:'+partial[1]+':'+partial[4],number:+partial[5],first:+partial[2],last:+partial[3]}
   const match=/^(.+)-(\d+)\.mp4$/i.exec(file.name)
   if(!match)throw Error('हर फ़ाइल के अंत में -001.mp4 जैसा नंबर चाहिए।')
   return {file,series:'file:'+match[1],number:Number(match[2])}
  })
  if(rows.length<2)throw Error('कम से कम दो भाग चुनें।')
  rows.sort((a,b)=>a.number-b.number)
  // Batch ZIP entry numbers are global, chapter numbers restart per project.
  // Only accept a changing prefix with a common Studio ID, title and offset.
  if(rows.some(row=>row.series!==rows[0].series)){
   const batch=rows.map(row=>/^file:(\d+)-([a-z0-9]{10}-.+)$/i.exec(row.series))
   if(batch.every((m,i)=>m&&m[2]===batch[0][2]&&Number.isSafeInteger(+m[1])&&
      +m[1]>=rows[i].number&&+m[1]-rows[i].number===+batch[0][1]-rows[0].number)){
    for(const row of rows)row.series='zip:'+batch[0][2]
   }
  }
  for(const [i,row] of rows.entries()){
   if(row.series!==rows[0].series)throw Error('फ़ाइलों के नाम अलग हैं। एक ही फ़िल्म के भाग चुनें।')
   if(row.number===rows[i-1]?.number)throw Error('भाग '+row.number+' दो बार चुना गया।')
   if(row.first!=null&&(!Number.isSafeInteger(row.last)||row.last<row.first||row.first!==(i?rows[i-1].last+1:1)))
    throw Error('भाग '+row.number+' में सीन का क्रम टूटा है।')
   if(row.number!==i+1)throw Error('भाग '+(i+1)+' नहीं मिला। 001 से सभी भाग चुनें।')
  }
  if(expected!=null&&rows.length!==expected)throw Error('कुल '+expected+' भाग चाहिए। अभी '+rows.length+' चुने हैं।')
  return rows.map(r=>r.file)
 }
 async function assembleFiles(files,signal,tell,probe,movie,expected){
  const parts=orderedParts(files,expected)
  let total=0,audio=false
  for(const [i,file] of parts.entries()){
   signal.throwIfAborted()
   tell('भाग जाँच रहे हैं • '+(i+1)+' / '+parts.length)
   const info=await probe.timing(file,signal)
   signal.throwIfAborted()
   if(!info?.ok||!(info.duration>0))throw Error('भाग '+(i+1)+' • '+(info?.reason||
    (info?.gap>=.35?'आवाज़ और वीडियो की अवधि अलग है।':'स्टूडियो का सही खंडित MP4 चुनें।')))
   total+=info.duration
   audio=audio||info.hasAudio
  }
  const result=await movie.joinChecked(parts,total,audio,signal,()=>signal.aborted,tell,movie.pictureCheck)
  signal.throwIfAborted()
  return result
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={orderedParts,assembleFiles};return}
 const panel=document.getElementById('local-join')
 if(!panel)return
 const input=panel.querySelector('input[type=file]'),order=panel.querySelector('ol'),note=panel.querySelector('[role=status]')
 const [start,stop,clear]=panel.querySelectorAll('button'),download=panel.querySelector('a')
 const count=panel.querySelector('input[inputmode=numeric]')
 count.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
 const chosen=[]
 let active=null,url=null,removeButtons=[]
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
    if(at>=0)chosen.splice(at,1)
    changed()
   }
   li.append(remove)
   removeButtons.push(remove)
   order.append(li)
  }
 }
 const tell=text=>note.textContent=text
 function refresh(){
  if(active)return
  order.replaceChildren()
  removeButtons=[]
  start.disabled=true
  clear.disabled=!url&&!chosen.length&&!count.value
  if(!chosen.length){tell('');return}
  try{
   const rows=orderedParts(chosen)
   showParts(rows)
   if(!/^[0-9]+$/.test(count.value)||!Number.isSafeInteger(+count.value)||+count.value<2)
    throw Error(rows.length+' भाग चुने। मूल फ़िल्म के कुल भाग भरें ताकि आखिरी भाग न छूटे।')
   orderedParts(rows,+count.value)
   start.disabled=false
   tell(rows.length+' भाग मिले। फ़िल्म और क्रम जाँच लें।')
  }catch(e){if(!removeButtons.length)showParts(chosen);tell(e.message)}
 }
 clear.onclick=()=>{
  if(active)return
  chosen.length=0
  input.value=count.value=''
  if(url)URL.revokeObjectURL(url)
  url=null;download.hidden=true;download.removeAttribute('href')
  refresh()
 }
 stop.onclick=()=>{stop.disabled=true;active?.abort()}
 start.onclick=async()=>{
  if(active||start.disabled)return
  const ctl=active=new AbortController()
  input.disabled=count.disabled=start.disabled=clear.disabled=true
  stop.hidden=stop.disabled=false
  try{
   for(const button of removeButtons)button.disabled=true
   const result=await assembleFiles(chosen.slice(),ctl.signal,tell,SVSJoin,MovieTools,+count.value)
   ctl.signal.throwIfAborted()
   const replacement=URL.createObjectURL(result.blob)
   if(url)URL.revokeObjectURL(url)
   url=download.href=replacement
   download.textContent='जुड़ी MP4 डाउनलोड करें • '+count.value+' भाग • '+(result.blob.size/1048576).toFixed(1)+' MiB'
   download.hidden=false
   tell('MP4 तैयार है। टैब बंद करने से पहले डाउनलोड करें।'+(result.dark?' कुछ फ़्रेम गहरे हैं, जाँच लें।':''))
  }catch(e){
   tell((ctl.signal.aborted?'जोड़ना रोका।':e.message||'भाग नहीं जुड़े।')+' मूल भाग सुरक्षित हैं। फिर प्रयास करें।')
  }finally{
   active=null;stop.hidden=true
   for(const button of removeButtons)button.disabled=false
   input.disabled=count.disabled=start.disabled=clear.disabled=false
  }
 }
 // Keep the last successful download distinguishable during a new attempt.
 const changed=()=>{
  if(url&&!active)download.textContent='पिछली जुड़ी MP4 डाउनलोड करें'
  refresh()
 }
 input.onchange=()=>{
  if(active||!input.files.length)return
  for(const file of input.files)chosen.push(file)
  input.value=''
  changed()
 }
 count.oninput=changed
 refresh()
})()
