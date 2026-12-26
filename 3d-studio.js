// Smart Video Studio • standalone Hindi 3D character workshop.
// Reuses the native analytical depth-buffered renderer and original character catalog.
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.SVS3DStudio = api; api.mount(root.document, root.SVSPuppet, root.SVSCollection, root.SVSBg, root.SVSMotion); }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const VERSION=1, MAX_JSON=128*1024, STORAGE='svs.3dStudio.v1';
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
  const MOTION=['none','idle','walk','run','sit','talk','wave','point','dance','cheer','namaste','bow','nod','think','cry','laugh','sneak','stop','explain','scared','jump'];
  const clamp=(v,lo,hi,d=0)=>Number.isFinite(Number(v))?Math.min(hi,Math.max(lo,Number(v))):d;
  const color=(v,d)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:d;
  const key=(v,o,d)=>Object.prototype.hasOwnProperty.call(o,v)?v:d;
  function defaultPose(){return Object.fromEntries(ANGLES.map(([id])=>[id,0]));}
  function makePreset(C,index,variant=0) {
    const n=Math.round(clamp(index,0,C.roles.length-1,5)),v=Math.round(clamp(variant,0,39,0));
    const actor=C.human(n*40+v),rig=actor.rig;
    return {version:VERSION,role:n,variant:v,skin:rig.skin,outfit:rig.outfit.top,hair:rig.hair.color,
      height:1,environment:'studio',motion:'idle',expression:actor.expr||'neutral',
      bodyTurn:0,pose:defaultPose(),grips:{L:'',R:''},camera:{yaw:28,pitch:5,zoom:1},speed:1,aspect:'landscape'};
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
    return d;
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
    return Object.fromEntries(Object.entries(map).filter(([k])=>Number.isFinite(p[k])&&p[k]!==0).map(([k,v])=>[v,p[k]]));
  }
  function draw(ctx,state,t,P,C,B){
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
    P.draw(ctx,rig,{x:W/2,y,h:scale,style:'volume',yaw,pitch:state.camera.pitch,
      joints:nativeJoints(state),grips:state.grips,mouth:state.pose.jaw?[Math.min(.7,state.pose.jaw*.007),.5,0]:undefined,lt:t,action:state.motion,expr:state.expression,talking:state.motion==='talk',seed:state.role*40+state.variant+1});
  }
  function mount(doc,P,C,B,M) {
    const $=id=>doc.getElementById(id),stage=$('stage'),status=$('status');
    if (!stage||!P||!C||!M) {if(status)status.textContent='3D लाइब्रेरी लोड नहीं हुई। पेज दोबारा खोलें।';return;}
    const ctx=stage.getContext('2d');if(!ctx){status.textContent='इस ब्राउज़र में कैनवास उपलब्ध नहीं है।';return;}
    let state=makePreset(C,5,0),playing=false,frame=0,last=0,raf=0,drag=null,recording=null,recordTimer=0;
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
        input.addEventListener('input',()=>{state.pose[id]=+input.value;out.textContent=input.value+'°';changed();});
      }
    }
    function setSize(){
      const [w,h]=SIZES[state.aspect];
      if(stage.width!==w||stage.height!==h){stage.width=w;stage.height=h;}
    }
    function render(){draw(ctx,state,frame,P,C,B);}
    function schedule(){
      if(!raf)raf=requestAnimationFrame(t=>{
        raf=0;if(playing){if(last)frame+=Math.min(.1,(t-last)/1000)*state.speed;last=t;}
        render();if(playing||recording)schedule();
      });
    }
    function changed(){persist();schedule();}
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
      $('character-label').textContent=C.roles[state.role][0]+' · '+(state.variant+1);
      for(const [id] of ANGLES.filter(([id])=>id!=='bodyLean')){$('joint-'+id).value=state.pose[id];$('joint-'+id+'-value').textContent=state.pose[id]+'°';}
      syncCamera();setSize();schedule();
    }
    function setVariant(reset){
      const old=state,base=makePreset(C,+$('role').value,+$('variant').value);
      state={...base,camera:old.camera,aspect:old.aspect,speed:old.speed,environment:old.environment,
        ...(reset?{}:{pose:old.pose,motion:old.motion,expression:old.expression,bodyTurn:old.bodyTurn,height:old.height,grips:old.grips})};
      sync();changed();
    }
    $('role').addEventListener('change',()=>{$('variant').value='0';setVariant(true);});
    $('variant').addEventListener('change',()=>setVariant(false));
    for(const id of ['skin','outfit','hair','environment','motion','expression','aspect']){
      $(id).addEventListener('input',()=>{state[id]=$(id).value;if(id==='aspect')setSize();changed();});
    }
    for(const id of ['height','speed'])$(id).addEventListener('input',()=>{state[id]=+$(id).value;$(id+'-value').textContent=state[id].toFixed(id==='height'?2:2)+'×';changed();});
    $('body-lean').addEventListener('input',()=>{state.pose.bodyLean=+$('body-lean').value;$('body-lean-value').textContent=state.pose.bodyLean+'°';changed();});
    $('body-turn').addEventListener('input',()=>{state.bodyTurn=+$('body-turn').value;$('body-turn-value').textContent=state.bodyTurn+'°';changed();});
    for(const k of ['yaw','pitch','zoom'])$('camera-'+k).addEventListener('input',()=>{state.camera[k]=+$('camera-'+k).value;syncCamera();changed();});
    doc.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{
      const [yaw,pitch]=VIEWS[b.dataset.view];Object.assign(state.camera,{yaw,pitch});syncCamera();changed();
    }));
    $('reset-camera').addEventListener('click',()=>{state.camera={yaw:28,pitch:5,zoom:1};syncCamera();changed();});
    $('reset-pose').addEventListener('click',()=>{state.pose=defaultPose();state.bodyTurn=0;state.grips={L:'',R:''};sync();changed();});
    const setPlaying=value=>{playing=value;last=0;$('play').textContent=playing?'⏸ रोकें':'▶ एनिमेशन चलाएँ';$('play').setAttribute('aria-pressed',String(playing));schedule();};
    $('play').addEventListener('click',()=>setPlaying(!playing));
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
      try{if(file.size>MAX_JSON)throw Error('JSON फ़ाइल बहुत बड़ी है।');state=normalize(JSON.parse(await file.text()),C,P);frame=0;sync();persist();say('पात्र और मुद्रा खुल गए।');}
      catch(error){say('पात्र फ़ाइल नहीं खुली: '+error.message,true);}finally{e.target.value='';}
    });
    $('save-png').addEventListener('click',()=>{
      const out=doc.createElement('canvas');[out.width,out.height]=EXPORT_SIZES[state.aspect];
      draw(out.getContext('2d'),state,frame,P,C,B);
      out.toBlob(blob=>{if(blob){download(blob,'svs-3d-character.png');say('PNG चित्र सहेजा गया।');}else say('चित्र सहेजा नहीं जा सका।',true);},'image/png');
    });
    const recordButton=$('save-webm');
    if(!stage.captureStream||typeof MediaRecorder==='undefined'){recordButton.disabled=true;recordButton.title='इस ब्राउज़र में WebM रिकॉर्डिंग उपलब्ध नहीं है।';}
    recordButton.addEventListener('click',()=>{
      if(recording)return;
      let stream,rec;
      try {
        const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
        if(!mime)throw Error('इस ब्राउज़र में WebM एन्कोडर उपलब्ध नहीं है।');
        stream=stage.captureStream(24);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});
        let chunks=[],wasPlaying=playing,oldFrame=frame;
        recording=rec;recordButton.disabled=true;$('aspect').disabled=true;
        const finish=()=>{clearTimeout(recordTimer);stream.getTracks().forEach(tr=>tr.stop());recording=null;recordButton.disabled=false;$('aspect').disabled=false;frame=oldFrame;setPlaying(wasPlaying);};
        rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
        rec.onerror=()=>{if(recording===rec){finish();say('WebM रिकॉर्डिंग असफल रही।',true);}};
        rec.onstop=()=>{if(recording!==rec)return;const blob=new Blob(chunks,{type:'video/webm'});finish();if(blob.size){download(blob,'svs-3d-animation.webm');say('बिना आवाज़ की 5 सेकंड की WebM क्लिप सहेजी गई।');}else say('खाली रिकॉर्डिंग मिली।',true);};
        frame=0;render();rec.start();setPlaying(true);say('5 सेकंड का एनिमेशन रिकॉर्ड हो रहा है…');
        recordTimer=setTimeout(()=>{if(rec.state==='recording')rec.stop();},5000);
      }catch(e){if(stream)stream.getTracks().forEach(t=>t.stop());recording=null;recordButton.disabled=false;$('aspect').disabled=false;say('रिकॉर्डिंग उपलब्ध नहीं: '+e.message,true);}
    });
    sync();
  }
  return {VERSION,JOINTS,ANGLES,VIEWS,ENV,SIZES,EXPORT_SIZES,MOTION,defaultPose,makePreset,normalize,buildRig,nativeJoints,draw,mount};
});
