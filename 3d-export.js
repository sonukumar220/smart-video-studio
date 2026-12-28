// Smart Video Studio — offline, frame-clock WebM export. No captureStream wall-clock drift.
// VP8/VP9 video and optional Opus audio muxed using EBML. WebP VP8 is the video
// fallback on browsers without WebCodecs. Uses no service or third-party code.
(function(root,factory){
  const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SVS3DExport=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const encoder=new TextEncoder();
  const bytes=(...a)=>Uint8Array.from(a), concat=parts=>{const n=parts.reduce((s,p)=>s+p.length,0),out=new Uint8Array(n);let at=0;for(const p of parts){out.set(p,at);at+=p.length;}return out;};
  function id(n){const a=[];do{a.unshift(n&255);n=Math.floor(n/256);}while(n);return Uint8Array.from(a);}
  function vint(n){
    if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid EBML size');
    let len=1;while(n>=2**(7*len)-1&&len<8)len++;
    if(len===8&&n>=2**53)throw Error('WebM too large');
    const out=new Uint8Array(len);for(let i=len-1;i>=0;i--){out[i]=n%256;n=Math.floor(n/256);}
    out[0]|=1<<(8-len);return out;
  }
  function uint(n){if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid unsigned integer');return id(n);}
  function float(n){const out=new Uint8Array(8);new DataView(out.buffer).setFloat64(0,n,false);return out;}
  function el(k,v){return concat([id(k),vint(v.length),v]);}
  const u=(k,n)=>el(k,uint(n)),f=(k,n)=>el(k,float(n)),s=(k,v)=>el(k,encoder.encode(v)),m=(k,p)=>el(k,concat(p));
  function opusHead(channels,preSkip=312){
    const out=new Uint8Array(19);out.set(encoder.encode('OpusHead'));out[8]=1;out[9]=channels;
    const dv=new DataView(out.buffer);dv.setUint16(10,preSkip,true);dv.setUint32(12,48000,true);return out;
  }
  function bytesOf(v){return v instanceof Uint8Array?v:ArrayBuffer.isView(v)?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):new Uint8Array(v);}
  function muxWebM({width,height,fps,duration,video,codec='V_VP8',audio=[],channels=1,opusPrivate}){
    if(!(width>0&&height>0&&fps>0&&duration>0&&video.length))throw Error('Invalid WebM tracks');
    const clips=video.map(c=>({...c,track:1}));
    const opus=audio.length?bytesOf(opusPrivate||opusHead(channels)):null;
    const delay=opus&&opus.length>=19?new DataView(opus.buffer,opus.byteOffset,opus.byteLength).getUint16(10,true)*1e9/48000:0;
    // WebCodecs implementations may report a negative first audio timestamp.
    // Normalize to non-negative encoded block time and signal the Opus delay.
    const audioShift=audio.length?Math.max(0,-audio[0].timestamp):0;
    for(let i=0;i<audio.length;i++){
      const c=audio[i],ts=c.timestamp+audioShift;
      const padding=i===audio.length-1?Math.max(0,Math.round((ts+(c.duration||20000)-delay/1000-duration*1e6)*1000)):0;
      clips.push({...c,track:2,timestamp:ts,key:true,padding});
    }
    clips.sort((a,b)=>a.timestamp-b.timestamp||a.track-b.track);
    const header=m(0x1a45dfa3,[u(0x4286,1),u(0x42f7,1),u(0x42f2,4),u(0x42f3,8),s(0x4282,'webm'),u(0x4287,4),u(0x4285,2)]);
    const info=m(0x1549a966,[u(0x2ad7b1,1000000),f(0x4489,duration*1000),s(0x4d80,'Smart Video Studio'),s(0x5741,'Smart Video Studio')]);
    const tracks=[m(0xae,[u(0xd7,1),u(0x73c5,1),u(0x83,1),u(0x9c,0),s(0x86,codec),u(0x23e383,Math.round(1e9/fps)),m(0xe0,[u(0xb0,width),u(0xba,height)])])];
    if(opus)tracks.push(m(0xae,[u(0xd7,2),u(0x73c5,2),u(0x83,2),u(0x9c,0),s(0x86,'A_OPUS'),el(0x63a2,opus),u(0x56aa,Math.round(delay)),u(0x56bb,80000000),m(0xe1,[f(0xb5,48000),u(0x9f,channels)])]));
    const clusters=[];let time=-1,blocks=[];
    function finish(){if(time>=0)clusters.push(m(0x1f43b675,[u(0xe7,time),...blocks]));blocks=[];}
    for(const clip of clips){
      const ms=Math.max(0,Math.round(clip.timestamp/1000));
      if(time<0||ms-time>30000){finish();time=ms;}
      const dt=ms-time,buffer=new Uint8Array(4);buffer[0]=0x80|clip.track;new DataView(buffer.buffer).setInt16(1,dt,false);buffer[3]=clip.key?0x80:0;
      if(clip.padding>0){
        buffer[3]=0;let pad=uint(clip.padding);if(pad[0]&128)pad=concat([bytes(0),pad]);
        blocks.push(m(0xa0,[el(0xa1,concat([buffer,bytesOf(clip.data)])),el(0x75a2,pad)]));
      }else blocks.push(el(0xa3,concat([buffer,bytesOf(clip.data)])));
    }
    finish();return concat([header,m(0x18538067,[info,m(0x1654ae6b,tracks),...clusters])]);
  }
  // Extract one lossy VP8 keyframe from a WebP image. All frames can be
  // independently encoded, with the same exact timeline even on slow devices.
  function webpVP8(data){
    const a=bytesOf(data),d=new DataView(a.buffer,a.byteOffset,a.byteLength);
    const tag=at=>String.fromCharCode(...a.subarray(at,at+4));
    if(a.length<20||tag(0)!=='RIFF'||tag(8)!=='WEBP')throw Error('WebP encoding unavailable');
    for(let at=12;at+8<=a.length;){const len=d.getUint32(at+4,true),name=tag(at);if(at+8+len>a.length)break;if(name==='VP8 ')return a.slice(at+8,at+8+len);at+=8+len+(len&1);}
    throw Error('Lossy VP8 WebP encoding unavailable');
  }
  function plan(duration,fps=24,maxDuration=60){
    if(!Number.isFinite(maxDuration)||maxDuration<1||maxDuration>120)throw Error('Invalid duration limit');
    if(!Number.isFinite(duration)||duration<1||duration>maxDuration||!Number.isInteger(fps)||fps<8||fps>30)throw Error('Invalid clip length or FPS');
    const frames=Math.round(duration*fps);if(Math.abs(frames/fps-duration)>1e-6)throw Error('Clip duration must contain whole frames');
    return Array.from({length:frames},(_,i)=>({t:i/fps,timestamp:Math.round(i*1e6/fps),duration:Math.round((i+1)*1e6/fps)-Math.round(i*1e6/fps)}));
  }
  const pause=()=>new Promise(r=>setTimeout(r,0));
  const abort=signal=>{if(signal?.aborted)throw new DOMException('Export cancelled','AbortError');};
  function samplePCM(buffer,start,count,channels){
    const out=new Float32Array(channels*count),rate=buffer.sampleRate,ratio=rate/48000;
    for(let ch=0;ch<channels;ch++){
      const a=buffer.getChannelData(Math.min(ch,buffer.numberOfChannels-1));
      for(let i=0;i<count;i++){const x=(start+i)*ratio,k=Math.floor(x);if(k<a.length)out[ch*count+i]=(a[k]||0)*(1-(x-k))+(a[k+1]||0)*(x-k);}
    }
    return out;
  }
  async function opusConfig(buffer){
    if(typeof AudioEncoder==='undefined'||typeof AudioData==='undefined')throw Error('इस ब्राउज़र में आवाज़ सहित WebM उपलब्ध नहीं है; मुख्य एडिटर में आवाज़ जोड़ें।');
    const channels=Math.min(2,buffer.numberOfChannels),config={codec:'opus',sampleRate:48000,numberOfChannels:channels,bitrate:channels===1?64000:128000};
    const support=await AudioEncoder.isConfigSupported(config);if(!support.supported)throw Error('यह ब्राउज़र Opus आवाज़ एन्कोड नहीं कर सकता।');
    return {channels,config:support.config};
  }
  async function encodeOpus(buffer,duration,signal,progress,prepared){
    const {channels,config}=prepared||await opusConfig(buffer);
    let failure,privateData,chunks=[];
    const enc=new AudioEncoder({output(c,meta){let data=new Uint8Array(c.byteLength);c.copyTo(data);chunks.push({timestamp:c.timestamp,duration:c.duration||20000,data,key:true});if(meta?.decoderConfig?.description)privateData=bytesOf(meta.decoderConfig.description).slice();},error(e){failure=e;}});
    try{
      enc.configure(config);
      const total=Math.round(duration*48000),count=960;
      for(let at=0;at<total;at+=count){
        abort(signal);if(failure)throw failure;const n=Math.min(count,total-at);
        const input=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:n,numberOfChannels:channels,timestamp:Math.round(at*1e6/48000),data:samplePCM(buffer,at,n,channels)});
        try{enc.encode(input);}finally{input.close();}
        // Drain the submission queue without flushing Opus mid-stream. Chrome's
        // AudioEncoder flush emits a padded final packet; repeated flushes can
        // create duplicate packet timestamps and audible overlap in WebM.
        while(enc.encodeQueueSize>12){abort(signal);if(failure)throw failure;await pause();}
        if(at%(count*25)===0){progress?.(at/total);await pause();}
      }
      await enc.flush();if(failure)throw failure;
      if(!chunks.length)throw Error('आवाज़ एन्कोड नहीं हुई।');
      if(chunks.some((c,i)=>!Number.isFinite(c.timestamp)||(i>0&&c.timestamp<=chunks[i-1].timestamp)))throw Error('आवाज़ के पैकेट का समय मेल नहीं खाता।');
      if(privateData&&new TextDecoder().decode(privateData.slice(0,8))!=='OpusHead')privateData=undefined;
      return {audio:chunks,channels,opusPrivate:privateData};
    }finally{try{enc.close();}catch(_){}}
  }
  async function encodeVideo(canvas,frames,fps,render,signal,progress){
    const MAX_BYTES=128*1024*1024,limit=()=>Object.assign(Error('यह क्लिप मोबाइल मेमोरी सीमा से बड़ी है। कम गुणवत्ता या छोटी क्लिप चुनें।'),{name:'ExportSizeError'});
    const chunks=[],width=canvas.width,height=canvas.height;
    let config,codec='V_VP8',failure;
    if(typeof VideoEncoder!=='undefined'&&typeof VideoFrame!=='undefined'){
      for(const c of ['vp8','vp09.00.10.08']){
        try{const test={codec:c,width,height,framerate:fps,bitrate:Math.max(500000,width*height*fps*.2),latencyMode:'quality'};const q=await VideoEncoder.isConfigSupported(test);if(q.supported){config=q.config;codec=c==='vp8'?'V_VP8':'V_VP9';break;}}catch(_){}
      }
    }
    if(config){
      let encodedBytes=0;
      const enc=new VideoEncoder({output(c){encodedBytes+=c.byteLength;if(encodedBytes>MAX_BYTES){failure=limit();return;}const data=new Uint8Array(c.byteLength);c.copyTo(data);chunks.push({timestamp:c.timestamp,duration:c.duration,data,key:c.type==='key'});},error(e){failure=e;}});
      try{
        enc.configure(config);
        for(let i=0;i<frames.length;i++){
          abort(signal);if(failure)throw failure;const q=frames[i];render(q.t);
          const frame=new VideoFrame(canvas,{timestamp:q.timestamp,duration:q.duration});
          try{enc.encode(frame,{keyFrame:i%Math.max(1,fps*2)===0});}finally{frame.close();}
          if(enc.encodeQueueSize>6)await enc.flush();progress?.((i+1)/frames.length);await pause();
        }
        await enc.flush();if(failure)throw failure;
        if(chunks.length!==frames.length)throw Error('अपेक्षित सभी वीडियो फ़्रेम एन्कोड नहीं हुए।');
        chunks.sort((a,b)=>a.timestamp-b.timestamp);
        if(chunks.some((c,i)=>c.timestamp!==frames[i].timestamp))throw Error('वीडियो फ़्रेम का समय मेल नहीं खाता।');
        return {video:chunks,codec};
      }catch(e){
        if(e.name==='AbortError'||e.name==='ExportSizeError'||signal?.aborted)throw e;
        // A codec can report support but fail on resource-limited mobile GPUs.
        // Re-encode every frame using canvas WebP rather than accepting partial output.
        chunks.length=0;progress?.(0);
      }finally{try{enc.close();}catch(_){}}
    }
    let fallbackBytes=0;
    for(let i=0;i<frames.length;i++){
      abort(signal);const q=frames[i];render(q.t);
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('चित्र एन्कोड नहीं हुआ।')),'image/webp',.79));
      const data=webpVP8(await blob.arrayBuffer());fallbackBytes+=data.length;if(fallbackBytes>MAX_BYTES)throw limit();
      chunks.push({timestamp:q.timestamp,duration:q.duration,data,key:true});progress?.((i+1)/frames.length);await pause();
    }
    return {video:chunks,codec:'V_VP8'};
  }
  async function exportClip({canvas,duration,fps=24,render,voice,signal,progress,maxDuration=60}){
    const frames=plan(duration,fps,maxDuration);abort(signal);
    // Check audio support before spending time rendering every video frame.
    const prepared=voice?await opusConfig(voice):null;abort(signal);
    const video=await encodeVideo(canvas,frames,fps,render,signal,p=>progress?.('video',p));
    const audio=voice?await encodeOpus(voice,duration,signal,p=>progress?.('audio',p),prepared):{};
    abort(signal);return {blob:new Blob([muxWebM({width:canvas.width,height:canvas.height,fps,duration,...video,...audio})],{type:'video/webm'}),frames:frames.length,duration};
  }
  // Private-media-free layer interchange. The main editor imports only
  // recognized procedural rig fields and bounded animation keyframes.
  function parseImport(payload,{PUP,Motion}={}){
    if(typeof payload==='string')payload=JSON.parse(payload);
    if(!payload||payload.type!=='svs-3d-layer-v1'||payload.rig?.kind!=='human'||!PUP||!Motion)throw Error('मान्य 3D पात्र लेयर JSON चुनें।');
    const clamp=(v,lo,hi,d=lo)=>Number.isFinite(+v)?Math.max(lo,Math.min(hi,+v)):d;
    const own=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k);
    const c=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
    const r=payload.rig,base=PUP.fromPreset(own(PUP.PRESETS,r.preset)?r.preset:'kisan');
    const rig=PUP.normalize({...base,kind:'human',body:own(PUP.BODIES,r.body)?r.body:base.body,fem:!!r.fem,belly:!!r.belly,horror:!!r.horror,
      skin:c(r.skin,base.skin),eye:c(r.eye,base.eye),hair:{style:own(PUP.HAIRSTYLES,r.hair?.style)?r.hair.style:base.hair.style,color:c(r.hair?.color,base.hair.color)},
      outfit:{style:own(PUP.OUTFITS,r.outfit?.style)?r.outfit.style:base.outfit.style,top:c(r.outfit?.top,base.outfit.top),bottom:c(r.outfit?.bottom,base.outfit.bottom),accent:c(r.outfit?.accent,base.outfit.accent)},
      acc:Object.fromEntries(Object.entries(r.acc||{}).filter(([k,v])=>/^[A-Za-z][A-Za-z0-9]{0,24}$/.test(k)&&k!=='constructor'&&(typeof v==='boolean'||v===null||typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100||typeof v==='string'&&/^[#a-zA-Z0-9_-]{0,30}$/.test(v))).slice(0,30)),
      size:clamp(r.size,.4,2,1),wide:clamp(r.wide,.65,1.5,1),head:clamp(r.head,.65,1.5,1),waist:clamp(r.waist,.65,1.5,1),parts:{},style:'volume'});
    rig.style='volume';rig.voice=PUP.defaultVoice(rig);
    const duration=Math.round(clamp(payload.duration,1,60,5));
    const bounds={...Motion.bounds,headPitch:[-55,55],LhipOut:[-30,70],RhipOut:[-30,70]},joints={};
    for(const [k,[lo,hi]] of Object.entries(bounds)){
      const raw=payload.joints?.[k];if(!Array.isArray(raw))continue;
      const track=new Map();for(const q of raw.slice(0,120)){if(q&&Number.isFinite(+q.t)&&+q.t>=0&&+q.t<=duration&&Number.isFinite(+q.v))track.set(Math.round(+q.t*1000)/1000,clamp(q.v,lo,hi,0));}
      if(track.size)joints[k]=[...track].sort((a,b)=>a[0]-b[0]).map(([t,v])=>({t,v}));
    }
    const grips={L:'',R:''};for(const k of ['L','R'])if(own(Motion.items,payload.grips?.[k]))grips[k]=payload.grips[k];
    const yaw=clamp(payload.yaw,-360,360,19),pitch=clamp(payload.pitch,-65,65,5);
    const map=new Map();if(Array.isArray(payload.angles))for(const q of payload.angles.slice(0,120)){if(q&&Number.isFinite(+q.t)&&+q.t>=0&&+q.t<=duration)map.set(Math.round(+q.t*1000)/1000,{t:Math.round(+q.t*1000)/1000,yaw:clamp(q.yaw,-360,360,yaw),pitch:clamp(q.pitch,-65,65,pitch)});}
    const name=typeof payload.name==='string'?payload.name.replace(/[<>&\u0000-\u001f]/g,'').trim().slice(0,80):'';
    return {name:name||'3D पात्र',rig,duration,action:own(PUP.ACTIONS,payload.action)?payload.action:'idle',expr:own(PUP.EXPR,payload.expr)?payload.expr:'neutral',yaw,pitch,joints,grips,angles:[...map.values()].sort((a,b)=>a.t-b.t),height:clamp(payload.height,.8,1.25,1)};
  }
  return {muxWebM,webpVP8,opusHead,plan,samplePCM,exportClip,parseImport};
});
