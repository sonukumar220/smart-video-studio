// Reopen numbered Studio fragments after the original tab is gone.
// Media stays local. ZIP checksums are verified in bounded chunks.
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
 // Only the uncompressed UTF-8 layout produced by downloadZip is supported.
 // Never unpack paths or buffer the entire archive, including on Android.
 async function readStudioZip(zip,signal,tell){
  const check=ok=>{if(!ok)throw Error('ZIP अधूरी या असंगत है। स्टूडियो की मूल ZIP चुनें।')}
  const read=async(at,size)=>{
   signal.throwIfAborted()
   check(at>=0&&at+size<=zip.size)
   const data=await zip.slice(at,at+size).arrayBuffer()
   signal.throwIfAborted()
   check(data.byteLength===size)
   return new DataView(data)
  }
  const u16=(v,p)=>v.getUint16(p,true),u32=(v,p)=>v.getUint32(p,true)
  const end=await read(zip.size-22,22)
  check(u32(end,0)===0x06054b50&&!u32(end,4)&&!u16(end,20))
  const count=u16(end,10),offset=u32(end,16)
  check(count>0&&count<65535&&count===u16(end,8)&&offset+u32(end,12)===zip.size-22)
  const entries=[],table=Uint32Array.from({length:256},(_,v)=>{
   for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0)
   return v
  })
  let cursor=offset,expected=0
  const decoder=new TextDecoder('utf-8',{fatal:true})
  for(let i=0;i<count;i++){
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
   let sum=-1
   for(let j=0;j<size;j+=1048576){
    tell('ZIP जाँच • '+(i+1)+' / '+count+' • '+Math.floor(100*(data+j)/offset)+'%')
    const block=await read(data+j,Math.min(1048576,size-j))
    const chunk=new Uint8Array(block.buffer)
    for(let h=0;h<chunk.length;h++)sum=table[(sum^chunk[h])&255]^(sum>>>8)
   }
   if((~sum>>>0)!==crc)throw Error('ZIP में '+name+' की CRC जाँच विफल हुई। दोबारा डाउनलोड करें।')
   const part=zip.slice(data,data+size,'video/mp4')
   Object.defineProperty(part,'name',{value:name})
   entries.push(part)
   cursor+=46+length
   expected=data+size
  }
  check(cursor===zip.size-22&&expected===offset)
  return entries
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={orderedParts,assembleFiles,readStudioZip};return}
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
 input.onchange=async()=>{
  if(active||!input.files.length)return
  const picks=Array.from(input.files)
  input.value=''
  const archive=f=>/\.zip$/i.test(f.name)
  if(!picks.some(archive)){
   for(const file of picks)chosen.push(file)
   changed()
   return
  }
  const ctl=active=new AbortController()
  stop.hidden=stop.disabled=false
  input.disabled=count.disabled=start.disabled=clear.disabled=true
  for(const button of removeButtons)button.disabled=true
  const pending=[]
  let error=''
  try{
   for(const file of picks){
    ctl.signal.throwIfAborted()
    if(archive(file)){
     const parts=await readStudioZip(file,ctl.signal,tell)
     for(const part of parts)pending.push(part)
    }else pending.push(file)
   }
   ctl.signal.throwIfAborted()
   for(const part of pending)chosen.push(part)
  }catch(e){
   error=(ctl.signal.aborted?'ZIP जाँच रोकी।':e.message||'ZIP नहीं खुली।')+' पिछला चयन सुरक्षित है।'
  }finally{
   active=null;stop.hidden=true
   input.disabled=count.disabled=false
   if(error){refresh();tell(error)}else changed()
  }
 }
 count.oninput=changed
 refresh()
})()
