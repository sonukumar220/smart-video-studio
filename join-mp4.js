// Join Studio MediaRecorder fragments locally. Read only headers, keep mdat as Blob slices.
const SVSJoin = (() => {
  function requirePart(ok, msg='MP4 का ढाँचा अलग है'){
    if(!ok)throw Error(msg)
  }
  const u32=(v,p)=>v.getUint32(p)
  const type=(v,p)=>String.fromCharCode(...new Uint8Array(v.buffer,v.byteOffset+p,4))
  function children(v,start=0,end=v.byteLength){
    const boxes=[]
    for(let at=start;at<end;){
      const size=u32(v,at)
      requirePart(size>=8&&at+size<=end)
      boxes.push({name:type(v,at+4),p:at+8,end:at+size})
      at+=size
    }
    return boxes
  }
  function one(v,parent,key){
    const rows=children(v,parent.p,parent.end).filter(b=>b.name===key)
    requirePart(rows.length===1)
    return rows[0]
  }
  function tracks(v){
    const list=new Map(),root={p:8,end:v.byteLength}
    const defaults=one(v,root,'mvex')
    for(const tr of children(v,8).filter(b=>b.name==='trak')){
      const tk=one(v,tr,'tkhd').p,mdia=one(v,tr,'mdia'),md=one(v,mdia,'mdhd').p
      const id=u32(v,tk+(v.getUint8(tk)?20:12)),scale=u32(v,md+(v.getUint8(md)?20:12))
      const kind=type(v,one(v,mdia,'hdlr').p+8)
      requirePart(scale>0&&id&&!list.has(id)&&['soun','vide'].includes(kind))
      const stbl=one(v,one(v,mdia,'minf'),'stbl'),sd=one(v,stbl,'stsd')
      requirePart(u32(v,sd.p+4)===1&&u32(v,one(v,stbl,'stts').p+4)===0)
      const def=children(v,defaults.p,defaults.end).find(b=>b.name==='trex'&&u32(v,b.p+4)===id)
      requirePart(def)
      const bytes=b=>Array.from(new Uint8Array(v.buffer,b.p,b.end-b.p))
      const edit=children(v,tr.p,tr.end).find(b=>b.name==='edts')
      // Recorder track IDs are file-local. Only the ID in trex can
      // differ; preserve all decoder settings, defaults and edit lists.
      const defaultsBytes=bytes(def)
      defaultsBytes.fill(0,4,8)
      const signature=JSON.stringify([kind,scale,bytes(sd),defaultsBytes,edit&&bytes(edit)])
      list.set(id,{kind,scale,signature,dur:u32(v,def.p+12),size:u32(v,def.p+16),flags:u32(v,def.p+20),end:0})
    }
    requirePart([...list.values()].filter(t=>t.kind==='vide').length===1&&list.size<=2)
    return list
  }
  function fragment(v,trks,sequence,base,partNumber){
    const root={p:8,end:v.byteLength}
    v.setUint32(one(v,root,'mfhd').p+4,sequence)
    const ranges=[]
    for(const traf of children(v,8).filter(b=>b.name==='traf')){
      const h=one(v,traf,'tfhd').p,flags=u32(v,h),track=trks.get(u32(v,h+4))
      // Offset values must be relative to the moof. Never relocate absolute pointers.
      requirePart(track&&!(flags&1)&&!(flags&0x10000))
      if(track.outputId!=null)v.setUint32(h+4,track.outputId)
      let q=h+8
      if(flags&2){requirePart(u32(v,q)===1);q+=4}
      const dur=flags&8?u32(v,q):track.dur
      if(flags&8)q+=4
      const size=flags&16?u32(v,q):track.size
      if(flags&16)q+=4
      const defaultFlags=flags&32?u32(v,q):track.flags
      const d=one(v,traf,'tfdt').p,wide=v.getUint8(d)
      requirePart(wide<=1)
      let time=wide?Number(v.getBigUint64(d+4)):u32(v,d+4)
      requirePart(Number.isSafeInteger(time)&&time>=track.end,'समय क्रम सही नहीं है')
      // A whole moof/mdat can disappear without disturbing the final
      // track durations. Compare source decode times before rebasing.
      const hole=(time-track.end)/track.scale
      if(hole>=.35){
        const detail=(track.kind==='vide'?'वीडियो':'ऑडियो')+' में '+(track.end/track.scale).toFixed(2)+' सेकंड से '+hole.toFixed(2)+' सेकंड का अंतर है'
        throw Object.assign(Error('भाग '+partNumber+' • '+detail),{trackGap:detail})
      }
      const stamp=time+Math.round(base*track.scale)
      if(wide)v.setBigUint64(d+4,BigInt(stamp))
      else{requirePart(stamp<=0xffffffff);v.setUint32(d+4,stamp)}
      let addr
      for(const run of children(v,traf.p,traf.end).filter(b=>b.name==='trun')){
        const f=u32(v,run.p),count=u32(v,run.p+4)
        requirePart(count>0&&count<=100000)
        let p=run.p+8
        if(f&1){addr=v.getInt32(p);p+=4}
        requirePart(Number.isSafeInteger(addr)&&addr>=v.byteLength+8)
        const start=addr,first=f&4?u32(v,p):defaultFlags
        if(f&4)p+=4
        for(let i=0;i<count;i++){
          const delta=f&256?u32(v,p):dur
          if(f&256)p+=4
          const bytes=f&512?u32(v,p):size
          if(f&512)p+=4
          const sampleFlags=f&1024?u32(v,p):i?defaultFlags:first
          if(f&1024)p+=4
          if(f&2048)p+=4
          if(!track.seen&&track.kind==='vide')requirePart(!(sampleFlags&65536),'पहला फ़्रेम स्वतंत्र नहीं है')
          requirePart(delta>0&&bytes>0&&p<=run.end,'फ़्रेम की अवधि या आकार अधूरा है')
          time+=delta;addr+=bytes;track.seen=true
        }
        requirePart(p===run.end)
        ranges.push([start,addr])
      }
      track.end=time
    }
    requirePart(ranges.length)
    return ranges.sort((a,b)=>a[0]-b[0])
  }
  async function join(parts,signal,step){
    requirePart(parts.length>=2)
    return assemble(parts,signal,step,false)
  }
  // Use the same timing rules for resume and final assembly. A readable
  // first frame alone cannot tell whether the audio ran past the video.
  async function timing(blob,signal,expected){
    const state={fragmented:false,expected}
    try{return await assemble([blob],signal,null,state)}
    catch(e){
      signal?.throwIfAborted()
      // Flat files use sample tables rather than moof runs and are
      // checked by the player. Don't reuse a broken fragmented recording.
      return state.fragmented?{ok:false,invalid:true,reason:e.trackGap}:null
    }
  }
  async function assemble(parts,signal,step,inspect){
    const output=[]
    let reference,sequence=0,base=0
    for(const [j,part] of parts.entries()){
      step?.(j+1,parts.length)
      let trks,ftyp,pending,moofSize,fragments=0
      for(let at=0;at<part.size;){
        signal?.throwIfAborted()
        const head=new DataView(await part.slice(at,at+8).arrayBuffer())
        const len=u32(head,0),key=type(head,4)
        requirePart(len>=8&&at+len<=part.size&&(!pending||key==='mdat'))
        const section=part.slice(at,at+len)
        if(key==='ftyp'){requirePart(!ftyp&&!trks);ftyp=true;if(!j)output.push(section)}
        else if(key==='moov'){
          requirePart(ftyp&&!trks&&len<4194304)
          const header=new DataView(await section.arrayBuffer())
          if(inspect)inspect.fragmented=children(header,8).some(b=>b.name==='mvex')
          trks=tracks(header)
          if(!j){reference=trks;output.push(section)}
          else {
            // A silent lead-in can cause audio to arrive before video
            // in one clip and after it in the next. The output keeps
            // the first moov. Relabel tfhd only, without moving payloads.
            const mismatch='भागों में वीडियो या ऑडियो का फ़ॉर्मैट अलग है'
            requirePart(reference.size===trks.size,mismatch)
            const available=new Map(reference)
            for(const t of trks.values()){
              const check=[...available].find(([,r])=>r.signature===t.signature)
              requirePart(check,mismatch)
              t.outputId=check[0]
              available.delete(t.outputId)
            }
          }
        }else if(key==='moof'){
          requirePart(trks&&len<4194304)
          const v=new DataView(await section.arrayBuffer())
          pending=fragment(v,trks,++sequence,base,j+1);moofSize=len
          output.push(v);fragments++
        }else if(key==='mdat'){
          requirePart(pending)
          let pos=moofSize+8
          for(const [start,end] of pending){requirePart(start===pos);pos=end}
          requirePart(pos===moofSize+len)
          pending=null;output.push(section)
        }else requirePart(['mfra','free','sidx','styp','prft'].includes(key))
        at+=len
      }
      requirePart(!pending&&fragments&&[...trks.values()].every(t=>t.seen),'अधूरा भाग')
      const seconds=[...trks.values()].map(t=>t.end/t.scale)
      const gap=Math.max(...seconds)-Math.min(...seconds)
      if(inspect){
        // Losing the last moof + mdat leaves no internal gap and can
        // shorten both tracks equally. Allow for recorder stop jitter.
        const expected=inspect.expected
        if(Number.isFinite(expected)&&expected>0){
          const missing=expected-Math.min(...seconds)
          if(missing>=Math.min(.25,expected*.20)){
            return {gap,ok:false,reason:'अंत में '+missing.toFixed(2)+' सेकंड कम हैं'}
          }
        }
        return {gap,ok:gap<.35,duration:Math.max(...seconds),hasAudio:[...trks.values()].some(t=>t.kind==='soun')}
      }
      requirePart(gap<.35,'भाग '+(j+1)+' में ऑडियो और वीडियो के समय में अंतर है')
      base+=Math.max(...seconds)
    }
    signal?.throwIfAborted()
    return new Blob(output,{type:'video/mp4'})
  }
  // Read the actual sample entries. A recorder may accept video/mp4 and
  // still choose VP9/Opus, which some stock phone players cannot display.
  async function codecs(blob){
    try{
      for(let p=0,n=0;p+8<=blob.size&&n<128;n++){
        const h=new DataView(await blob.slice(p,p+8).arrayBuffer()),len=u32(h,0)
        if(len<8||p+len>blob.size)return null
        if(type(h,4)==='moov'){
          if(len>4194304)return null
          const v=new DataView(await blob.slice(p,p+len).arrayBuffer()),out={}
          for(const tr of children(v,8).filter(b=>b.name==='trak')){
            const mdia=one(v,tr,'mdia'),kind=type(v,one(v,mdia,'hdlr').p+8)
            if(kind!=='vide'&&kind!=='soun')continue
            const sd=one(v,one(v,one(v,mdia,'minf'),'stbl'),'stsd')
            const entries=children(v,sd.p+8,sd.end)
            if(entries.length!==1||u32(v,sd.p+4)!==1||out[kind])return null
            out[kind]=entries[0].name
          }
          return out.vide?out:null
        }
        p+=len
      }
    }catch{}
    return null
  }
  return {join,codecs,timing}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=SVSJoin
