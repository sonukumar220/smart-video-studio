// Smart Video Studio • standalone Hindi 3D character workshop.
// Reuses the native analytical depth-buffered renderer and original character catalog.
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.SVS3DStudio = api; api.mount(root.document, root.SVSPuppet, root.SVSCollection, root.SVSBg, root.SVSMotion, root.SVSLip, root.SVS3DExport); }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const VERSION=1, MAX_JSON=256*1024, STORAGE='svs.3dStudio.v1', MAX_KEYFRAMES=120, FPS=24;
  const JOINTS={
    head:[['headYaw','सिर दाएँ / बाएँ',-90,90],['headPitch','सिर ऊपर / नीचे',-55,55],['headRoll','सिर तिरछा',-35,35],['gaze','नज़र का रुख',-100,100],['blink','पलक बंद',0,100],['jaw','मुँह खोलें',0,100],['bodySway','कमर बाएँ / दाएँ',-18,18],['bodyLift','शरीर ऊपर',0,30]],
    'left-arm':[['shoulderLeft','कंधा आगे / पीछे',-80,130],['shoulderOutLeft','कंधा बाहर',-45,170],['elbowLeft','कोहनी मोड़ें',0,145],['wristLeft','कलाई घुमाएँ',-180,180],['twistLeft','पकड़ का रुख',-180,180],['curlLeft','उँगलियाँ मोड़ें',0,100]],
    'right-arm':[['shoulderRight','कंधा आगे / पीछे',-80,130],['shoulderOutRight','कंधा बाहर',-45,170],['elbowRight','कोहनी मोड़ें',0,145],['wristRight','कलाई घुमाएँ',-180,180],['twistRight','पकड़ का रुख',-180,180],['curlRight','उँगलियाँ मोड़ें',0,100]],
    'left-leg':[['hipLeft','कूल्हा आगे / पीछे',-65,100],['hipOutLeft','कूल्हा बाहर',-30,70],['kneeLeft','घुटना मोड़ें',0,130],['ankleLeft','टखना मोड़ें',-45,45]],
    'right-leg':[['hipRight','कूल्हा आगे / पीछे',-65,100],['hipOutRight','कूल्हा बाहर',-30,70],['kneeRight','घुटना मोड़ें',0,130],['ankleRight','टखना मोड़ें',-45,45]]
  };
  const ANGLES=[['bodyLean','धड़ झुकाएँ',-25,25],...Object.values(JOINTS).flat()];
  const VIEWS={front:[0,5],left:[-90,5],back:[180,5],right:[90,5],top:[0,65],threequarter:[28,5]};
  const ITEMS=['','knife','spoon','cup','wand','flower','torch','mic','staff','ball'];
  const ENV={studio:null,village:'village',royal:'fort',mythic:'heavens',horror:'haunted'};
  const SIZES={landscape:[960,540],portrait:[540,960],square:[720,720]};
  const EXPORT_SIZES={landscape:[1280,720],portrait:[720,1280],square:[1080,1080]};
  const STILL_SIZES={landscape:[3840,2160],portrait:[2160,3840],square:[3840,3840]};
  const DRAFT_SIZES={landscape:[480,270],portrait:[270,480],square:[360,360]};
  const QUALITY={draft:DRAFT_SIZES,standard:SIZES,hd:EXPORT_SIZES};
  const MOTION=['none','idle','walk','run','sit','talk','wave','point','dance','cheer','namaste','bow','nod','think','cry','laugh','sneak','stop','explain','scared','jump'];
  const clamp=(v,lo,hi,d=0)=>Number.isFinite(Number(v))?Math.min(hi,Math.max(lo,Number(v))):d;
  const color=(v,d)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:d;
  const key=(v,o,d)=>Object.prototype.hasOwnProperty.call(o,v)?v:d;
  function defaultPose(){return Object.fromEntries(ANGLES.map(([id])=>[id,0]));}
  // Only the initial selection changes. Saved variant indices remain stable.
  function suggestedLook(index){
    const looks=[1,4,29,10,7,6,9,4,3,21,0,1,12,18,3,23,7,4,17,6,10,4,5,2,6,8,17];
    return looks[index]??(index*13+7)%24;
  }
  function makePreset(C,index,variant=0) {
    const n=Math.round(clamp(index,0,C.roles.length-1,5)),v=Math.round(clamp(variant,0,39,0));
    const actor=C.human(n*40+v),rig=actor.rig;
    return {version:VERSION,role:n,variant:v,skin:rig.skin,outfit:rig.outfit.top,hair:rig.hair.color,
      height:1,environment:'studio',motion:'idle',expression:actor.expr||'neutral',
      bodyTurn:0,pose:defaultPose(),active:[],keyframes:[],duration:5,quality:'standard',grips:{L:'',R:''},camera:{yaw:28,pitch:5,zoom:1},speed:1,aspect:'landscape'};
  }
  function normalize(value,C,P) {
    if (!value || value.version!==VERSION || typeof value!=='object' || Array.isArray(value)) throw Error('इस पात्र JSON का संस्करण समर्थित नहीं है।');
    const d=makePreset(C,value.role,value.variant);
    d.skin=color(value.skin,d.skin);d.outfit=color(value.outfit,d.outfit);d.hair=color(value.hair,d.hair);
    d.height=clamp(value.height,.8,1.25,1);
    d.environment=key(value.environment,ENV,'studio');
    d.motion=MOTION.includes(value.motion)?value.motion:'idle';
    d.expression=key(value.expression,P.EXPR,'neutral');
    d.bodyTurn=clamp(value.bodyTurn,-180,180,0);
    d.speed=clamp(value.speed,.25,2,1);d.aspect=key(value.aspect,SIZES,'landscape');
    for (const [id,,lo,hi] of ANGLES) d.pose[id]=clamp(value.pose?.[id],lo,hi,0);
    d.grips.L=ITEMS.includes(value.grips?.L)?value.grips.L:'';d.grips.R=ITEMS.includes(value.grips?.R)?value.grips.R:'';
    d.camera.yaw=clamp(value.camera?.yaw,-180,180,28);
    d.camera.pitch=clamp(value.camera?.pitch,-65,65,5);
    d.camera.zoom=clamp(value.camera?.zoom,.65,1.6,1);
    d.duration=Math.round(clamp(value.duration,1,60,5));d.quality=key(value.quality,QUALITY,'standard');
    d.active=cleanActive(value.active);
    d.keyframes=cleanKeys(value.keyframes,d.duration,d);
    return d;
  }
  function cleanActive(value){
    const valid=new Set(ANGLES.map(a=>a[0]));
    return Array.isArray(value)?[...new Set(value.filter(k=>valid.has(k)))]:[];
  }
  function cleanPose(p){const out=defaultPose();for(const [id,,lo,hi] of ANGLES)out[id]=clamp(p?.[id],lo,hi,0);return out;}
  function cleanKeys(value,duration,fallback){
    if(!Array.isArray(value))return [];
    const map=new Map();for(const k of value.slice(0,MAX_KEYFRAMES)){
      if(!k||!Number.isFinite(+k.t)||+k.t<0||+k.t>duration)continue;
      const t=Math.round(+k.t*100)/100,pose=cleanPose(k.pose),active=cleanActive(k.active);
      map.set(t,{t,pose,active,bodyTurn:clamp(k.bodyTurn,-180,180,0),camera:{yaw:clamp(k.camera?.yaw,-180,180,fallback.camera.yaw),pitch:clamp(k.camera?.pitch,-65,65,fallback.camera.pitch),zoom:clamp(k.camera?.zoom,.65,1.6,fallback.camera.zoom)}});
    }
    return [...map.values()].sort((a,b)=>a.t-b.t);
  }
  function sampleTimeline(state,time){
    const list=state.keyframes||[];if(!list.length)return state;
    const t=clamp(time,0,state.duration,0);let i=0;
    while(i<list.length-1&&list[i+1].t<=t)i++;
    const a=list[i],b=list[i+1]||a,f=clamp((t-a.t)/(b.t-a.t||1),0,1,0),e=f*f*(3-2*f),lerp=(x,y)=>x+(y-x)*e;
    const active=cleanActive([...state.active||[],...list.flatMap(k=>[...(k.active||[]),...Object.keys(k.pose||{}).filter(id=>k.pose[id]!==0)])]);
    const pose=Object.fromEntries(ANGLES.map(([id])=>[id,lerp(a.pose[id]||0,b.pose[id]||0)]));
    return {...state,pose,active,bodyTurn:lerp(a.bodyTurn,b.bodyTurn),camera:Object.fromEntries(['yaw','pitch','zoom'].map(k=>[k,lerp(a.camera[k],b.camera[k])]))};
  }
  function snapshot(state,time){return {t:Math.round(clamp(time,0,state.duration,0)*100)/100,pose:{...state.pose},active:cleanActive(state.active),bodyTurn:state.bodyTurn,camera:{...state.camera}};}
  function layerPayload(state,C){
    const {actor,rig}=buildRig(state,C);rig.style='volume';
    const points=(state.keyframes?.length?state.keyframes.map(k=>({t:k.t,state:sampleTimeline(state,k.t)})):[{t:0,state}]);
    if(points[0].t>0)points.unshift({t:0,state:sampleTimeline(state,0)});
    const joints={};for(const {t,state:s} of points)for(const [id,v] of Object.entries(nativeJoints(s))) (joints[id] ||= []).push({t,v});
    const initial=sampleTimeline(state,0),angles=points.map(({t,state:s})=>({t,yaw:s.camera.yaw+s.bodyTurn,pitch:s.camera.pitch}));
    return {type:'svs-3d-layer-v1',name:actor.name+' · '+(state.variant+1),rig,duration:state.duration,action:state.motion,expr:state.expression,yaw:initial.camera.yaw+initial.bodyTurn,pitch:initial.camera.pitch,joints,grips:state.grips,angles,height:state.height};
  }
  function buildRig(state,C) {
    const actor=C.human(state.role*40+state.variant),rig=actor.rig;
    rig.skin=state.skin;rig.hair.color=state.hair;
    if (rig.outfit.bottom===rig.outfit.top) rig.outfit.bottom=state.outfit;
    rig.outfit.top=state.outfit;
    return {actor,rig};
  }
  // Pass the new workshop controls through the same joint keys and grip
  // renderer as the main scene timeline. Zero values leave presets intact.
  function nativeJoints(state){
    const p=state.pose||{},map={bodyLean:'lean',bodySway:'sway',bodyLift:'lift',headYaw:'turn',headPitch:'headPitch',headRoll:'tilt',gaze:'gaze',blink:'blink',jaw:'jaw'};
    for(const [side,s] of [['Left','L'],['Right','R']]){
      Object.assign(map,{['shoulder'+side]:s+'reach',['shoulderOut'+side]:s+'arm',['elbow'+side]:s+'bend',['wrist'+side]:s+'wrist',['twist'+side]:s+'twist',['curl'+side]:s+'curl',['hip'+side]:s+'hip',['hipOut'+side]:s+'hipOut',['knee'+side]:s+'knee',['ankle'+side]:s+'ankle'});
    }
    return Object.fromEntries(Object.entries(map).filter(([k])=>Number.isFinite(p[k])&&(p[k]!==0||(state.active||[]).includes(k))).map(([k,v])=>[v,p[k]]));
  }
  function draw(ctx,state,t,P,C,B,cues=null){
    state=sampleTimeline(state,t);
    const {canvas}=ctx,W=canvas.width,H=canvas.height;
    ctx.clearRect(0,0,W,H);
    if (ENV[state.environment] && B) {
      B.draw(ctx,ENV[state.environment],W,H,t,{tod:state.environment==='horror'?'night':''});
    } else {
      const sky=ctx.createLinearGradient(0,0,0,H);
      sky.addColorStop(0,'#25274a');sky.addColorStop(.7,'#141f38');sky.addColorStop(1,'#131d2d');
      ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
      const glow=ctx.createRadialGradient(W*.5,H*.35,10,W*.5,H*.35,Math.max(W,H)*.65);
      glow.addColorStop(0,'#6b5e9566');glow.addColorStop(1,'#00000000');
      ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
      const ground=H*.82;
      ctx.lineWidth=1;ctx.strokeStyle='#9eb4d820';
      for(let i=-12;i<=12;i++){ctx.beginPath();ctx.moveTo(W*.5+i*W*.055,ground);ctx.lineTo(W*.5+i*W*.125,H);ctx.stroke();}
      for(let i=0;i<7;i++){const y=ground+H*.18*(i/6)**1.7;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
      ctx.fillStyle='#cfdbff12';ctx.beginPath();ctx.ellipse(W/2,ground,W*.23,H*.061,0,0,2*Math.PI);ctx.fill();
    }
    const {rig}=buildRig(state,C);
    const scale=Math.min(H*.68,W*1.25)*state.height*state.camera.zoom;
    const yaw=state.camera.yaw+state.bodyTurn;
    const y=H*(.82-Math.sin(state.camera.pitch*Math.PI/180)**2*.12);
    P.draw(ctx,rig,{finePreview:true,x:W/2,y,h:scale,style:'volume',yaw,pitch:state.camera.pitch,
      joints:nativeJoints(state),grips:state.grips,mouth:(!cues&&state.pose.jaw)?[Math.min(.7,state.pose.jaw*.007),.5,0]:undefined,vis:cues?P.visemeAt(cues,t):undefined,lt:t*state.speed,action:state.motion,expr:state.expression,talking:cues?P.visemeAt(cues,t)!=='X':state.motion==='talk',seed:state.role*40+state.variant+1});
  }
  function mount(doc,P,C,B,M,Lip,Ex) {
    const $=id=>doc.getElementById(id),stage=$('stage'),status=$('status');
    if (!stage||!P||!C||!M||!Lip||!Ex) {if(status)status.textContent='3D लाइब्रेरी लोड नहीं हुई। पेज दोबारा खोलें।';return;}
    const ctx=stage.getContext('2d');if(!ctx){status.textContent='इस ब्राउज़र में कैनवास उपलब्ध नहीं है।';return;}
    let state=makePreset(C,5,suggestedLook(5)),playing=false,frame=0,last=0,raf=0,drag=null,recording=null,draft=false,voice=null,audio=null,voiceURL=null,voiceCues=null,voiceLoad=0;
    const makeOpt=(value,label)=>{const o=doc.createElement('option');o.value=value;o.textContent=label;return o;};
    const say=(message,error=false)=>{status.textContent=message;status.classList.toggle('error',error);};
    const download=(blob,name)=>{const a=doc.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);};
    const persist=()=>{try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch(_){}};
    try{const saved=localStorage.getItem(STORAGE);if(saved)state=normalize(JSON.parse(saved),C,P);}catch(_){}
    for(let i=0;i<Math.ceil(C.roles.length/5);i++){const group=doc.createElement('optgroup');group.label=C.groups[i]||('अन्य पात्र '+(i+1));C.roles.slice(i*5,i*5+5).forEach((r,j)=>group.append(makeOpt(i*5+j,r[0])));$('role').append(group);}
    for(let i=0;i<40;i++)$('variant').append(makeOpt(i,String(i+1).padStart(2,'0')+' · रूपांतर'));
    for(const m of MOTION)$('motion').append(makeOpt(m,P.ACTIONS[m]||'स्थिर मुद्रा'));
    Object.entries(P.EXPR).forEach(([v,l])=>$('expression').append(makeOpt(v,l)));
    for(const side of ['L','R']){for(const id of ITEMS)$('grip-'+side).append(makeOpt(id,M.items[id]||id));$('grip-'+side).addEventListener('change',()=>{state.grips[side]=$('grip-'+side).value;changed();});}
    for(const [group,controls] of Object.entries(JOINTS)) {
      const el=$('joints-'+group);
      for(const [id,label,min,max] of controls) {
        const row=doc.createElement('div');row.className='joint-row';
        const lab=doc.createElement('label');lab.htmlFor='joint-'+id;lab.textContent=label;
        const out=doc.createElement('output');out.id='joint-'+id+'-value';
        const input=doc.createElement('input');input.type='range';input.id='joint-'+id;input.min=min;input.max=max;input.step=1;
        row.append(lab,out,input);el.append(row);
        input.addEventListener('input',()=>{state.pose[id]=+input.value;state.active=cleanActive([...state.active,id]);out.textContent=input.value+'°';changed();});
      }
    }
    function setSize(){
      const [w,h]=SIZES[state.aspect];
      if(stage.width!==w||stage.height!==h){stage.width=w;stage.height=h;}
    }
    function syncTimeline(){
      $('duration').value=state.duration;$('quality').value=state.quality;
      $('playhead').max=state.duration;$('playhead').value=frame;$('playhead-value').textContent=frame.toFixed(2)+' / '+state.duration+' सेकंड';
      const list=$('keyframe-list');list.replaceChildren();
      for(const k of state.keyframes){const b=doc.createElement('button');b.type='button';b.textContent=k.t.toFixed(2)+' सेकंड';b.setAttribute('aria-label','कीफ़्रेम '+k.t.toFixed(2)+' सेकंड');if(Math.abs(frame-k.t)<.015)b.className='selected-key';b.addEventListener('click',()=>seek(k.t));list.append(b);}
      $('keyframe-count').textContent=state.keyframes.length+'/'+MAX_KEYFRAMES;
    }
    // Inspect the current pose without changing the saved camera or keyframes.
    let orbitStart=null,orbitAngle=0;
    function stopOrbit(){
      orbitStart=null;orbitAngle=0;
      $('orbit').textContent='↻ 360° देखें';$('orbit').setAttribute('aria-pressed','false');
    }
    function previewState(){
      const source=draft?{...state,keyframes:[]}:state;
      if(!orbitAngle)return source;
      const pose=sampleTimeline(source,frame);
      return {...pose,keyframes:[],camera:{...pose.camera,yaw:pose.camera.yaw+orbitAngle}};
    }
    function render(){draw(ctx,previewState(),frame,P,C,B,voiceCues);}
    function schedule(){
      if(!raf)raf=requestAnimationFrame(t=>{
        raf=0;if(playing){
          if(audio&&!audio.paused&&audio.currentTime<voice.duration)frame=audio.currentTime;
          else if(last)frame+=(t-last)/1000;
          last=t;
          if(frame>=state.duration){frame=state.duration;setPlaying(false);}
          $('playhead').value=frame;$('playhead-value').textContent=frame.toFixed(2)+' / '+state.duration+' सेकंड';
        }
        if(orbitStart!==null){
          const f=clamp((t-orbitStart)/7200,0,1,0);
          orbitAngle=f*360;
          if(f===1)stopOrbit();
        }
        render();if(playing||orbitStart!==null)schedule();
      });
    }
    function changed(){stopOrbit();draft=true;persist();schedule();}
    function seek(t){
      setPlaying(false);frame=clamp(t,0,state.duration,0);
      if(state.keyframes.length){const q=sampleTimeline(state,frame);state.pose={...q.pose};state.active=[...q.active];state.camera={...q.camera};state.bodyTurn=q.bodyTurn;}
      draft=false;if(audio)audio.currentTime=Math.min(frame,voice.duration);sync();
    }
    function syncCamera(){
      for(const k of ['yaw','pitch','zoom']){
        $('camera-'+k).value=state.camera[k];$('camera-'+k+'-value').textContent=state.camera[k].toFixed(k==='zoom'?2:0)+(k==='zoom'?'×':'°');
      }
    }
    function sync(){
      for(const id of ['role','variant','skin','outfit','hair','height','environment','motion','expression','speed','aspect'])$(id).value=state[id];
      $('grip-L').value=state.grips.L;$('grip-R').value=state.grips.R;
      $('height-value').textContent=state.height.toFixed(2)+'×';$('speed-value').textContent=state.speed+'×';
      $('body-lean').value=state.pose.bodyLean;$('body-lean-value').textContent=state.pose.bodyLean+'°';
      $('body-turn').value=state.bodyTurn;$('body-turn-value').textContent=state.bodyTurn+'°';
      for(const b of $('look-picks').children){
        const chosen=Number(b.dataset.role)===state.role;
        b.setAttribute('aria-pressed',String(chosen));
        b.style.borderColor=chosen?'#58dfc7':'';
      }
      $('character-label').textContent=C.roles[state.role][0]+' · '+(state.variant+1);
      for(const [id] of ANGLES.filter(([id])=>id!=='bodyLean')){$('joint-'+id).value=state.pose[id];$('joint-'+id+'-value').textContent=state.pose[id]+'°';}
      syncCamera();syncTimeline();setSize();schedule();
    }
    function setVariant(reset){
      const old=state,base=makePreset(C,+$('role').value,+$('variant').value);
      state={...base,camera:old.camera,aspect:old.aspect,speed:old.speed,environment:old.environment,duration:old.duration,quality:old.quality,
        ...(reset?{}:{pose:old.pose,active:old.active,keyframes:old.keyframes,motion:old.motion,expression:old.expression,bodyTurn:old.bodyTurn,height:old.height,grips:old.grips})};
      sync();changed();
    }
    for(const role of [10,11,25,2,3,5]){
      const b=doc.createElement('button'),cv=doc.createElement('canvas');
      b.type='button';b.dataset.role=String(role);
      b.style.cssText='min-width:0;padding:4px;font-size:13px;line-height:1.6;white-space:normal';
      cv.width=148;cv.height=162;cv.setAttribute('aria-hidden','true');
      cv.style.cssText='display:block;width:100%;height:auto;border-radius:7px;margin-bottom:4px';
      const look=makePreset(C,role,suggestedLook(role));
      look.camera.zoom=role===2||role===3?1.45:1.08;
      draw(cv.getContext('2d'),look,.1,P,C,B);
      b.append(cv,C.roles[role][0]);
      b.addEventListener('click',()=>{
        $('role').value=String(role);$('variant').value=String(look.variant);setVariant(true);
      });
      $('look-picks').append(b);
    }
    $('role').addEventListener('change',()=>{$('variant').value=String(suggestedLook(+$('role').value));setVariant(true);});
    $('variant').addEventListener('change',()=>setVariant(false));
    for(const id of ['skin','outfit','hair','environment','motion','expression','aspect']){
      $(id).addEventListener('input',()=>{state[id]=$(id).value;if(id==='aspect')setSize();changed();});
    }
    for(const id of ['height','speed'])$(id).addEventListener('input',()=>{state[id]=+$(id).value;$(id+'-value').textContent=state[id].toFixed(id==='height'?2:2)+'×';changed();});
    $('body-lean').addEventListener('input',()=>{state.pose.bodyLean=+$('body-lean').value;state.active=cleanActive([...state.active,'bodyLean']);$('body-lean-value').textContent=state.pose.bodyLean+'°';changed();});
    $('body-turn').addEventListener('input',()=>{state.bodyTurn=+$('body-turn').value;$('body-turn-value').textContent=state.bodyTurn+'°';changed();});
    for(const k of ['yaw','pitch','zoom'])$('camera-'+k).addEventListener('input',()=>{state.camera[k]=+$('camera-'+k).value;syncCamera();changed();});
    doc.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{
      const [yaw,pitch]=VIEWS[b.dataset.view];Object.assign(state.camera,{yaw,pitch});syncCamera();changed();
    }));
    $('reset-camera').addEventListener('click',()=>{state.camera={yaw:28,pitch:5,zoom:1};syncCamera();changed();});
    $('reset-pose').addEventListener('click',()=>{state.pose=defaultPose();state.active=[];state.bodyTurn=0;state.grips={L:'',R:''};sync();changed();});
    const setPlaying=value=>{
      stopOrbit();playing=value;last=0;
      if(value){draft=false;if(frame>=state.duration)frame=0;
        if(audio&&frame<voice.duration){audio.currentTime=frame;audio.play().catch(()=>say('आवाज़ नहीं चल सकी; दृश्य पूर्वावलोकन जारी है।',true));}
      }else if(audio)audio.pause();
      $('play').textContent=playing?'⏸ रोकें':'▶ एनिमेशन चलाएँ';$('play').setAttribute('aria-pressed',String(playing));schedule();
    };
    $('orbit').addEventListener('click',()=>{
      if(orbitStart!==null){stopOrbit();schedule();return;}
      setPlaying(false);orbitStart=performance.now();
      $('orbit').textContent='↻ वापस आएँ';$('orbit').setAttribute('aria-pressed','true');schedule();
    });
    $('play').addEventListener('click',()=>setPlaying(!playing));
    $('playhead').addEventListener('input',()=>seek(+$('playhead').value));
    $('duration').addEventListener('change',()=>{
      setPlaying(false);state.duration=Math.round(clamp($('duration').value,1,60,5));
      state.keyframes=state.keyframes.filter(k=>k.t<=state.duration);frame=Math.min(frame,state.duration);sync();persist();
    });
    $('quality').addEventListener('change',()=>{state.quality=key($('quality').value,QUALITY,'standard');persist();});
    $('add-keyframe').addEventListener('click',()=>{
      setPlaying(false);const q=snapshot(state,frame),old=state.keyframes.filter(k=>Math.abs(k.t-q.t)>.015);
      if(old.length>=MAX_KEYFRAMES){say('अधिकतम '+MAX_KEYFRAMES+' कीफ़्रेम रख सकते हैं।',true);return;}
      state.keyframes=[...old,q].sort((a,b)=>a.t-b.t);draft=false;sync();persist();say(q.t.toFixed(2)+' सेकंड पर मुद्रा और कैमरा कीफ़्रेम सहेजे गए।');
    });
    $('remove-keyframe').addEventListener('click',()=>{
      const old=state.keyframes.length;state.keyframes=state.keyframes.filter(k=>Math.abs(k.t-frame)>.025);sync();persist();say(old!==state.keyframes.length?'इस समय का कीफ़्रेम हटा दिया।':'इस समय कोई कीफ़्रेम नहीं है।');
    });
    $('clear-keyframes').addEventListener('click',()=>{state.keyframes=[];draft=true;sync();persist();say('कीफ़्रेम साफ़ हो गए।');});
    function clearVoice(){
      voiceLoad++;setPlaying(false);if(voiceURL)URL.revokeObjectURL(voiceURL);audio=null;voice=null;voiceURL=null;voiceCues=null;
      $('voice-name').textContent='कोई आवाज़ नहीं';$('voice-input').value='';schedule();
    }
    $('clear-voice').addEventListener('click',()=>{clearVoice();say('आवाज़ हटाई गई।');});
    $('voice-input').addEventListener('change',async e=>{
      const file=e.target.files?.[0];if(!file)return;clearVoice();const stamp=voiceLoad;
      let ac;try{
        if(file.size>25*1024*1024)throw Error('आवाज़ फ़ाइल 25 MB से छोटी रखें।');
        const AudioCtx=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AudioCtx)throw Error('इस ब्राउज़र में ऑडियो डिकोडिंग उपलब्ध नहीं है।');
        say('आवाज़ के मुँह के आकार तैयार हो रहे हैं…');ac=new AudioCtx();
        const buf=await ac.decodeAudioData(await file.arrayBuffer());if(stamp!==voiceLoad)return;
        if(!(buf.duration>0))throw Error('ऑडियो खाली है।');
        const n=Math.min(buf.length,Math.ceil(60*buf.sampleRate)),mono=new Float32Array(n);
        for(let c=0;c<buf.numberOfChannels;c++){const a=buf.getChannelData(c);for(let j=0;j<n;j++)mono[j]+=a[j]/buf.numberOfChannels;}
        voiceCues=Lip.analyze(mono,buf.sampleRate);voice=buf;voiceURL=URL.createObjectURL(file);audio=new Audio(voiceURL);audio.preload='auto';
        if(state.motion==='idle'||state.motion==='none')state.motion='talk';
        state.duration=Math.min(60,Math.max(1,Math.ceil(buf.duration)));state.keyframes=state.keyframes.filter(k=>k.t<=state.duration);frame=0;draft=false;
        $('voice-name').textContent=file.name+' · '+Math.min(buf.duration,60).toFixed(2)+' सेकंड';sync();persist();say('आवाज़ और अनुमानित हिंदी लिप-सिंक तैयार'+(buf.duration>60?' (पहले 60 सेकंड)।':'।'));
      }catch(error){if(stamp===voiceLoad){voice=null;voiceCues=null;say('आवाज़ नहीं खुली: '+error.message,true);}}
      finally{try{await ac?.close();}catch(_){}}
    });
    stage.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId);});
    stage.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
      state.camera.yaw=((state.camera.yaw+dx*.7+180)%360+360)%360-180;
      state.camera.pitch=clamp(state.camera.pitch-dy*.5,-65,65,5);syncCamera();changed();
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,()=>{drag=null;});
    stage.addEventListener('wheel',e=>{e.preventDefault();state.camera.zoom=clamp(state.camera.zoom-e.deltaY*.001,.65,1.6,1);syncCamera();changed();},{passive:false});
    $('save-json').addEventListener('click',()=>{download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'svs-3d-character.json');say('पात्र और मुद्रा JSON सहेजे गए।');});
    $('load-json').addEventListener('change',async e=>{
      const file=e.target.files?.[0];if(!file)return;
      try{if(file.size>MAX_JSON)throw Error('JSON फ़ाइल बहुत बड़ी है।');setPlaying(false);state=normalize(JSON.parse(await file.text()),C,P);frame=0;draft=false;sync();persist();say('पात्र और मुद्रा खुल गए।');}
      catch(error){say('पात्र फ़ाइल नहीं खुली: '+error.message,true);}finally{e.target.value='';}
    });
    $('save-layer').addEventListener('click',()=>{download(new Blob([JSON.stringify(layerPayload(state,C),null,2)],{type:'application/json'}),'svs-3d-layer.json');say('मुख्य एडिटर में पात्र आयात करने वाली फ़ाइल तैयार। आवाज़ अलग से जोड़ें।');});
    async function savePicture(large){
      const out=doc.createElement('canvas'),buttons=[$('save-png'),$('still4k')];
      buttons.forEach(b=>b.disabled=true);
      try{
        [out.width,out.height]=(large?STILL_SIZES:EXPORT_SIZES)[state.aspect];
        const x=out.getContext('2d');
        if(!x)throw Error();
        draw(x,previewState(),frame,P,C,B,voiceCues);
        const blob=await new Promise(resolve=>out.toBlob(resolve,'image/png'));
        if(!blob)throw Error();
        download(blob,large?'svs-3d-character-4k.png':'svs-3d-character.png');
        say('PNG चित्र तैयार · '+out.width+' × '+out.height);
      }catch{say(large?'4K चित्र नहीं बना। छोटे PNG का विकल्प आज़माएँ।':'चित्र सहेजा नहीं जा सका।',true);}
      finally{out.width=out.height=1;buttons.forEach(b=>b.disabled=false);}
    }
    $('save-png').addEventListener('click',()=>savePicture(false));
    $('still4k').addEventListener('click',()=>savePicture(true));
    const recordButton=$('save-webm');
    $('cancel-export').addEventListener('click',()=>recording?.abort());
    recordButton.addEventListener('click',async()=>{
      if(recording)return;setPlaying(false);const controller=new AbortController();recording=controller;
      const clip=JSON.parse(JSON.stringify(state)),decodedVoice=voice,cues=voiceCues;
      recordButton.disabled=true;$('cancel-export').hidden=false;$('export-progress').hidden=false;$('export-progress').value=0;
      try{
        const out=doc.createElement('canvas');[out.width,out.height]=QUALITY[clip.quality][clip.aspect];const x=out.getContext('2d');
        say('हर फ़्रेम का सही समय निर्धारित किया जा रहा है…');
        const result=await Ex.exportClip({canvas:out,duration:clip.duration,fps:FPS,voice:decodedVoice,signal:controller.signal,
          render:t=>draw(x,clip,t,P,C,B,cues),
          progress:(stage,f)=>{$('export-progress').value=stage==='video'?(decodedVoice?.duration?f*.85:f):.85+.15*f;say((stage==='video'?'वीडियो फ़्रेम':'आवाज़')+' तैयार: '+Math.round(f*100)+'%');}});
        download(result.blob,'svs-3d-animation.webm');say(result.duration+' सेकंड, '+result.frames+' फ़्रेम की '+(decodedVoice?'आवाज़ सहित':'बिना आवाज़ की')+' WebM क्लिप सहेजी गई।');
      }catch(e){say(e.name==='AbortError'?'निर्यात रद्द किया गया।':'निर्यात पूरा नहीं हुआ: '+e.message,e.name!=='AbortError');}
      finally{recording=null;recordButton.disabled=false;$('cancel-export').hidden=true;$('export-progress').hidden=true;}
    });
    sync();
  }
  return {VERSION,JOINTS,ANGLES,VIEWS,ENV,SIZES,EXPORT_SIZES,STILL_SIZES,QUALITY,MOTION,suggestedLook,defaultPose,makePreset,normalize,cleanKeys,sampleTimeline,snapshot,layerPayload,buildRig,nativeJoints,draw,mount};
});
