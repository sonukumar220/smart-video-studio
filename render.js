// Smart Video Studio – Step 3: canvas renderer (pure helpers + drawing). Works in browser and in node (tests).
(function (root) {
  const NODE = typeof module !== 'undefined' && module.exports;
  const Motion=()=>NODE?require('./motion.js'):root.SVSMotion;
  const Palace=()=>NODE?require('./palace.js'):root.SVSPalace;
  const BG = () => NODE ? require('./bg.js') : root.SVSBg, PUP = () => NODE ? require('./puppet.js') : root.SVSPuppet;
  const PHOTO = () => NODE ? require('./photo.js') : root.SVSPhoto; // 📸 फ़ोटो किरदार layers (kind 'photo')
  const PROPS = () => NODE ? require('./props.js') : root.SVSProps; // 🧺 सामान layers (kind 'prop', key in L.prop)
  const HV = () => NODE ? require('./hindi-viseme.js') : root.SVSHindiViseme; // Devanagari akshara → viseme rules
  const propBox = L => (PROPS() && PROPS().LIB[L.prop] ? PROPS().box(L.prop) : { w: 0.8, h: 1 });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;

  // A cut through an eased segment keeps the corresponding interval of
  // the original easing function on either side instead of braking twice.
  function keyEase(key,u){
    if(!key.easeSpan)return ease(u);
    const a=key.easeSpan[0],b=key.easeSpan[1];
    if(!(a>=0&&b<=1&&b>a))return ease(u);
    const range=ease(b)-ease(a);
    return range>1e-12?(ease(lerp(a,b,u))-ease(a))/range:u;
  }
  // Linear tween between keyframes. keys: [{t,x,y,s}] with t relative to clip start.
  function interpKeys(keys, t) {
    if (!keys || !keys.length) return { x: 0.5, y: 0.9, s: 0.5 };
    const k = keys.slice().sort((a, b) => a.t - b.t);
    if (t <= k[0].t) return { x: k[0].x, y: k[0].y, s: k[0].s };
    const last = k[k.length - 1];
    if (t >= last.t) return { x: last.x, y: last.y, s: last.s };
    for (let i = 0; i < k.length - 1; i++) {
      const a = k[i], b = k[i + 1];
      if (t >= a.t && t <= b.t) {
        const raw = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t);
        const f = a.curve === 'smooth' ? keyEase(a,raw) : a.curve === 'hold' && t < b.t - 1e-9 ? 0 : raw;
        return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), s: lerp(a.s, b.s, f) };
      }
    }
    return { x: last.x, y: last.y, s: last.s };
  }

  // Set (or insert) a keyframe at local time t, keeping keys sorted. Returns new array.
  function setKey(keys, t, v) {
    const out = (keys || []).filter(k => Math.abs(k.t - t) > 0.05);
    const curve = v.curve || (keys || []).find(k => Math.abs(k.t - t) <= 0.05)?.curve;
    out.push({ t: +t.toFixed(2), x: v.x, y: v.y, s: v.s, ...(curve ? {curve} : {}) });
    return out.sort((a, b) => a.t - b.t);
  }

  const isActive = (L, t) => !L.hidden && t >= L.start - ((L.kind==='char'&&L.trackRoot)||(L.kind==='prop'&&L.animOrigin!=null)?1e-7:0) &&
    ((L.kind==='prop'||L.kind==='char') && L.openEnd ? t < L.start + L.dur - 1e-7 : t <= L.start + L.dur);

  // Built-in actions for characters without rigs. Returns offsets in canvas fractions.
  function actionFx(action, lt) {
    const o = { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0 };
    switch (action) {
      case 'walk': o.dy = -Math.abs(Math.sin(Math.PI * lt * 2)) * 0.018; o.rot = Math.sin(Math.PI * lt * 2) * 0.05; o.sy = 1 + Math.abs(Math.sin(Math.PI * lt * 2)) * 0.01; break;
      case 'run': o.dy = -Math.abs(Math.sin(Math.PI * lt * 3.4)) * 0.03; o.rot = 0.08 + Math.sin(Math.PI * lt * 3.4) * 0.05; break;
      case 'sit': o.sy = 0.86; o.sx = 1.04; break;
      case 'talk': { const b = Math.abs(Math.sin(Math.PI * 2 * lt * 3.2)) * 0.03; o.sx = 1 + b * 0.4; o.sy = 1 + b; break; }
      case 'idle': o.sy = 1 + Math.sin(Math.PI * 2 * lt / 2.6) * 0.012; break;
      case 'shiver': o.dx = Math.sin(lt * 70) * 0.004; break;
      case 'jump': { const p = (lt % 1.2) / 1.2; o.dy = -Math.sin(Math.PI * clamp(p * 1.6, 0, 1)) * 0.12; break; }
    }
    return o;
  }

  function fadeAlpha(L, t) {
    const lt = t - L.start; let a = 1;
    if (L.fadeIn > 0) a = Math.min(a, clamp(lt / L.fadeIn, 0, 1));
    if (L.fadeOut > 0) a = Math.min(a, clamp((L.start + L.dur - t) / L.fadeOut, 0, 1));
    return a;
  }

  // Full state of a layer at scene time t (for draw + hit-test). Positions in pixels.
  // Action cues are relative to the clip, independent of dialogue timing.
  function cueAt(L, time) {
    const cues = L.cues || [];
    for (let i = cues.length - 1; i >= 0; i--) if (cues[i].t <= time + 1e-7) return cues[i];
    return null;
  }
  function layerState(L, t, W, H, ar, puppet) {
    const lt = t - L.start, k = interpKeys(L.keys, lt), cue = cueAt(L, lt), fx = puppet ? { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0 } : actionFx(cue?.action || L.action, lt - (cue?.t || 0));
    const h = k.s * H * fx.sy, w = (L.kind === 'text' ? 0 : k.s * H * (ar || 0.6)) * fx.sx;
    return { x: (k.x + fx.dx) * W, y: (k.y + fx.dy) * H, w, h, rot: fx.rot * (L.flip ? -1 : 1), alpha: fadeAlpha(L, t), s: k.s, base: k };
  }

  // Only an explicit cut joins clips. Two instances of the same cast member
  // are independent. In an empty gap keep the last position until re-entry.
  function trackAt(scene,id,t) {
    const layers=scene.layers||[],target=layers.find(l=>l.id===id);
    if(!target?.trackRoot||target.kind!=='char'||isActive(target,t))return target;
    let prev,next;
    for(const a of layers){
      if(a.kind!=='char'||a.trackRoot!==target.trackRoot||a.hidden||!a.keys?.length)continue;
      if(isActive(a,t))return a;
      if(a.start<=t&&(!prev||a.start>prev.start))prev=a;
      if(a.start>t&&(!next||a.start<next.start))next=a;
    }
    return prev||next||target;
  }
  // Reassemble adjacent walks only while their endpoints still meet.
  // No saved copy of the path: dragging a clip immediately breaks the join.
  function motionParts(scene,L) {
    if(!L.trackRoot||!L.keys?.length)return [L];
    const parts=scene.layers.filter(a=>a.kind==='char'&&a.trackRoot===L.trackRoot&&
      !a.hidden&&a.keys?.length).sort((a,b)=>a.start-b.start);
    let i=parts.indexOf(L),j=i;
    if(i<0)return [L];
    const joined=(a,b)=>{
      if(Math.abs(a.start+a.dur-b.start)>1e-6||a.castId!==b.castId||a.flip!==b.flip||
        a.stepStyle!==b.stepStyle||a.stepSync!==b.stepSync||a.action!==b.action||
        a.spin||b.spin||a.yawTo!=null||b.yawTo!=null)return false;
      if((cueAt(a,a.dur-1e-6)?.action||a.action)!==(cueAt(b,0)?.action||b.action))return false;
      const p=interpKeys(a.keys,a.dur),q=interpKeys(b.keys,0);
      return Math.hypot(p.x-q.x,p.y-q.y,p.s-q.s)<1e-6;
    };
    while(i>0&&joined(parts[i-1],parts[i]))i--;
    while(j+1<parts.length&&joined(parts[j],parts[j+1]))j++;
    return parts.slice(i,j+1);
  }
  function motionPath(scene,L) {
    if(!L.trackRoot)return L;
    const parts=motionParts(scene,L),i=0,j=parts.length-1;
    if(i===j)return L;
    const first=parts[i],keys=[],cues=[];
    for(const a of parts.slice(i,j+1)){
      const offset=a.start-first.start;
      // trimCues adds a local zero-time copy of the ongoing action.
      for(const c of a.cues||[])if((a===first||c.t>1e-7)&&c.t<a.dur)
        cues.push({...c,t:offset+c.t});
      for(const k of a.keys)if(k.t>=0&&k.t<a.dur)keys.push({...k,t:k.t+offset});
      if(!a.keys.some(k=>k.t===0))keys.push({t:offset,...interpKeys(a.keys,0)});
      if(a===parts[j])
        keys.push({t:offset+a.dur,...interpKeys(a.keys,a.dur)});
    }
    return {...first,keys,cues,armSwing:L.armSwing,narrowSwing:L.narrowSwing,dur:parts[j].start+parts[j].dur-first.start};
  }

  // 🧺 Follow prop: L.follow = {layer:<char layer id>, dx, dy} pins the prop
  // to that character's key position (+dx of W, +dy of H), so a jhola/bora/
  // matka stays in the hand while the character's keys move (walk). The
  // prop's own start/dur window decides when this segment is visible, so
  // ground -> hand -> other hand is three prop layers with abutting windows.
  // Size/alpha/rotation still come from the prop layer's own keys/fades.
  // Returns pixel {x,y} or null (no/invalid follow, target layer missing).
  function followPos(scene, L, t, W, H) {
    const f = L && L.follow;
    if (!scene || !f || typeof f.layer !== 'string') return null;
    const target = trackAt(scene,f.layer,t);
    if (!target) return null;
    const k = interpKeys(target.keys, t - (target.start || 0));
    const dx = Number.isFinite(+f.dx) ? +f.dx : 0, dy = Number.isFinite(+f.dy) ? +f.dy : 0;
    return { x: (k.x + dx) * W, y: (k.y + dy) * H };
  }
  // Prop layer state with follow applied (draw + hit-test + selection box).
  function propState(scene, L, t, W, H) {
    const pb = propBox(L), st = layerState(L, t, W, H, pb.w, false), fp = followPos(scene, L, t, W, H);
    if (fp) { st.x = fp.x; st.y = fp.y; }
    return st;
  }

  // Axis-aligned box (bottom-centre anchor for images, centre for text)
  function layerBox(L, st, ctx, pbox) {
    if (pbox) { const w = st.h * pbox.w, h = st.h * pbox.h; return { x: st.x - w / 2, y: st.y - h, w, h }; }
    if (L.kind === 'text') {
      const tw = ctx ? measureText(ctx, L.text || '', st.s, ctx.canvas.width, ctx.canvas.height) : { w: 300, h: st.s * 720 * 1.8 };
      return { x: st.x - tw.w / 2, y: st.y - tw.h / 2, w: tw.w, h: tw.h };
    }
    return { x: st.x - st.w / 2, y: st.y - st.h, w: st.w, h: st.h };
  }

  const MAX_PROJECT_SECONDS = 18000;
  function sceneLength(scene) {
    const n=Number(scene?.dur);
    return Number.isFinite(n)&&n>0 ? Math.max(n,.5) : 5;
  }
  function projectLength(doc) { return doc.scenes.reduce((a, s) => a + sceneLength(s), 0); }
  function timelineStarts(scenes) {
    const starts=[];let total=0;
    for(const scene of scenes){starts.push(total);total+=sceneLength(scene);}
    return {starts,total};
  }
  // Binary seek across hundreds/thousands of scenes; precise on scene boundaries.
  function sceneIndexAt(starts,T) {
    let lo=0,hi=starts.length-1;
    while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(starts[mid]<=T)lo=mid;else hi=mid-1;}
    return lo;
  }
  function timecode(seconds) {
    const v=Math.max(0,Math.floor(Number(seconds)||0));
    return [Math.floor(v/3600),Math.floor(v/60)%60,v%60].map(n=>String(n).padStart(2,'0')).join(':');
  }
  // Wall-clock capture plan. A slow draw jumps to the next elapsed frame rather than stretching the recording.
  function realtimeFrame(startMs,nowMs,total,fps=30){
    const elapsed=Math.max(0,(nowMs-startMs)/1000);
    const frame=Math.floor(elapsed*fps);
    return {time:Math.min(elapsed,Math.max(0,total-.0001)),frame,done:elapsed>=total,nextMs:startMs+(frame+1)*1000/fps};
  }
  // Travel in projected body units since the start of this walk, including turns.
  function walkPath(L,start,at,until,W,H){
    if(L.stepSync===false||!L.keys?.length||until<=start)return null;
    const keys=L.keys.slice().sort((a,b)=>a.t-b.t);
    let distance=0,total=0;
    const spans=[];
    for(let i=1;i<keys.length;i++){
      const prev=keys[i-1],next=keys[i];
      const from=Math.max(start,prev.t),to=Math.min(until,next.t);
      // A hold followed by a jump is a cut even if the cue starts inside it.
      if(from>=to||prev.curve==='hold')continue;
      const a=interpKeys(keys,from),b=interpKeys(keys,to);
      // Integrate travel in body units as the actor changes size with depth.
      const length=q=>{
        const h=Math.max(.05,a.s),delta=Math.max(.05,q.s)-h;
        const inv=Math.abs(delta)<1e-8?1/h:Math.log1p(delta/h)/delta;
        return 105*inv*Math.hypot((q.x-a.x)*W/H,q.y-a.y);
      };
      const span=length(b);
      if(span<1e-7)continue;
      total+=span;
      if(at>from)distance+=at>=to?span:length(interpKeys(keys,at));
      const last=spans[spans.length-1];
      const dir=Math.sign(b.x-a.x);
      // Reverse at a planted stop instead of carrying a forward swing through it.
      if(last&&last.to===from&&(!L.stepStyle||last.dir===dir)){last.to=to;last.length+=span}
      else spans.push({from,to,origin:total-span,length:span,dir});
    }
    if(total<=1)return null;
    const moving=spans.find(v=>at>=v.from&&at<=v.to);
    const stride=moving?ease(Math.min(at-moving.from,moving.to-at)/.19):0;
    return {distance,stride,moving};
  }
  function walkTravel(L,start,at,until,W,H){
    return walkPath(L,start,at,until,W,H)?.distance??null;
  }
  function walkState(L,spec,action,at,start,end,W,H){
    if(action!=='walk'&&action!=='run')return {stride:0,travel:null};
    const sync=L.useRig&&(spec.body==='child'?L.stepSync!==false:spec.kind==='human'&&L.stepSync===true);
    if(sync){
      // Expression-only changes within a walk should not restart the step.
      start=0;end=L.dur;
      let previous=L.action;
      for(const cue of L.cues||[]){
        const next=cue.action||L.action;
        if(cue.t>at+1e-7){
          if(next!==action){end=cue.t;break;}
        }else if(next===action&&previous!==action)start=cue.t;
        previous=next;
      }
      const path=walkPath(L,start,at,end,W,H);
      if(path){
        const out={stride:path.stride,travel:path.distance};
        const m=path.moving;
        if(!m&&action==='walk'&&L.humanMotion&&spec.acc?.premium3dId&&L.stepStyle){
          // A held position between two keyed moves must not restart the looping walk.
          out.placement={hold:true};
        }
        if(m&&action==='walk'&&['short','normal','long'].includes(L.stepStyle)){
          // Hold the step count stable through a head-on turn.
          const yaw=sampleView(L,m.from,Number.isFinite(+L.yaw)?+L.yaw:19).yaw;
          const facing=Math.sin(yaw*Math.PI/180);
          const backward=m.dir*facing*(L.flip?-1:1)<0;
          out.placement={style:L.stepStyle,total:m.length,at:clamp(path.distance-m.origin,0,m.length),
            projection:Math.max(.55,Math.abs(facing)),backward};
          if(L.humanMotion&&spec.acc?.premium3dId&&L.narrowSwing===true)
            out.placement.narrowSwing=true;
          if(L.humanMotion&&spec.acc?.premium3dId&&Number.isFinite(L.armSwing))
            out.placement.armSwing=clamp(L.armSwing,0,135)/100;
          if(L.humanMotion&&spec.acc?.premium3dId&&m.dir&&!L.spin&&L.yawTo==null&&
             Math.abs(facing)<.55&&!L.angles?.some(k=>k.t>m.from&&k.t<m.to&&k.yaw!==yaw)){
            out.placement.lateral=m.dir*(L.flip?-1:1);
            const lateral=(.55-facing*facing/.55)/Math.sqrt(1-facing*facing);
            out.placement.stepCap=Math.min(14.4,3.8/(1.016*lateral));
          }
        }
        return out;
      }
    }
    return {stride:ease(Math.min(at-start,end-at)/.19),travel:null};
  }
  function sampleView(layer,lt,baseYaw){
    const keys=Array.isArray(layer.angles)?layer.angles:[];
    if(!keys.length||layer.spin)return {yaw:baseYaw,pitch:Number.isFinite(layer.pitch)?layer.pitch:undefined};
    let i=0;while(i<keys.length-1&&+keys[i+1].t<=lt)i++;
    const a=keys[i],b=keys[i+1]||a,f=clamp((lt-a.t)/(b.t-a.t||1),0,1);
    const ay=Number.isFinite(a.yaw)?a.yaw:baseYaw,by=Number.isFinite(b.yaw)?b.yaw:ay;
    const ap=Number.isFinite(a.pitch)?a.pitch:undefined,bp=Number.isFinite(b.pitch)?b.pitch:ap;
    return {yaw:lerp(ay,by,f),pitch:ap==null&&bp==null?(Number.isFinite(layer.pitch)?layer.pitch:undefined):lerp(ap??bp,bp??ap,f)};
  }
  // Absolute, bounded chapter audio schedule for deterministic OfflineAudioContext export.
  function chapterAudioPlan(scenes){
    const {starts}=timelineStarts(scenes),tracks=[];
    for(let i=0;i<scenes.length;i++){
      const sc=scenes[i],len=sceneLength(sc),items=[sc.voice,sc.music,...(sc.lines||[]).filter(l=>l.audioId).map(l=>({assetId:l.audioId,offset:l.start||0,vol:l.vol??1}))];
      for(const tr of items){if(!tr?.assetId)continue;const offset=Number(tr.offset)||0,at=Math.max(0,offset);
        if(at>=len)continue;const gain=Number(tr.vol??1);
        tracks.push({assetId:tr.assetId,at:starts[i]+at,end:starts[i]+len,skip:Math.max(0,-offset),vol:Number.isFinite(gain)?clamp(gain,0,2):1,loop:!!tr.loop});
      }
    }
    return tracks;
  }
  function sceneWindow(count,index,limit=24) {
    if(count<1)return {first:0,last:0,page:0,pages:0};
    limit=Math.max(1,Math.floor(limit));index=clamp(Math.floor(index),0,count-1);
    const page=Math.floor(index/limit),first=page*limit;
    return {first,last:Math.min(count,first+limit),page,pages:Math.ceil(count/limit)};
  }
  function validateProjectDuration(doc,max=MAX_PROJECT_SECONDS) {
    if(!Array.isArray(doc?.scenes)||!doc.scenes.length)throw Error('कम से कम एक सीन चाहिए।');
    for(const [i,s] of doc.scenes.entries())if(!Number.isFinite(Number(s.dur))||Number(s.dur)<.5)throw Error('सीन '+(i+1)+' की अवधि अमान्य है।');
    const total=projectLength(doc);
    if(total>max+.00001)throw Error('सीन की अवधि '+timecode(total)+' है; अधिकतम '+timecode(max)+'। अलग हिस्से चुनें या समय घटाएँ।');
    return total;
  }
  // 1-based inclusive range, without changing the original timeline or its cast IDs.
  function sliceProject(doc,first=1,last=doc.scenes.length) {
    const n=doc.scenes.length;
    first=Number(first);last=Number(last);
    if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last>n||first>last)throw Error('पहला और आख़िरी सीन 1–'+n+' के भीतर सही क्रम में चुनें।');
    const scenes=doc.scenes.slice(first-1,last),castIds=new Set(),assetIds=new Set();
    for(const s of scenes){
      for(const l of s.layers||[]){if(l.castId)castIds.add(l.castId);if(l.assetId)assetIds.add(l.assetId);}
      for(const ln of s.lines||[]){if(ln.castId)castIds.add(ln.castId);if(ln.audioId)assetIds.add(ln.audioId);}
      if(s.voice?.assetId)assetIds.add(s.voice.assetId);
      if(s.music?.assetId)assetIds.add(s.music.assetId);
    }
    const cast=(doc.cast||[]).filter(c=>castIds.has(c.id));
    cast.forEach(c=>{if(c.assetId&&(c.useImage||c.rig?.atlas||!c.rig))assetIds.add(c.assetId);});
    const media=(doc.media||[]).filter(m=>assetIds.has(m.assetId));
    const selected={...doc,scenes,cast,media};
    const duration=validateProjectDuration(selected);
    return {doc:selected,first,last,duration,assetIds:[...assetIds]};
  }
  // Global time -> {index, t}
  function locate(doc, T) {
    let acc = 0;
    for (let i = 0; i < doc.scenes.length; i++) {
      const d = sceneLength(doc.scenes[i]);
      if (T < acc + d || i === doc.scenes.length - 1) return { index: i, t: clamp(T - acc, 0, d), offset: acc };
      acc += d;
    }
    return { index: 0, t: 0, offset: 0 };
  }

  // Colour-key background removal: flood fill from the borders over pixels close to the edge colour.
  // data: RGBA Uint8ClampedArray (modified in place). Returns bbox of kept pixels.
  function colorKey(data, w, h, thr = 55, local = 10) {
    // reference colour = average of border pixels
    let r = 0, g = 0, b = 0, n = 0;
    const px = (x, y) => (y * w + x) * 4;
    for (let x = 0; x < w; x += Math.max(1, w >> 6)) for (const y of [0, h - 1]) { const i = px(x, y); r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
    for (let y = 0; y < h; y += Math.max(1, h >> 6)) for (const x of [0, w - 1]) { const i = px(x, y); r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
    r /= n; g /= n; b /= n;
    const d2 = (i, j) => Math.sqrt((data[i] - data[j]) ** 2 + (data[i + 1] - data[j + 1]) ** 2 + (data[i + 2] - data[j + 2]) ** 2);
    const dref = i => Math.sqrt((data[i] - r) ** 2 + (data[i + 1] - g) ** 2 + (data[i + 2] - b) ** 2);
    // Region growing from the borders: a pixel joins the background when it is near the bg colour overall (thr)
    // AND close to the neighbour it was reached from (local) — smooth gradients/shadows pass, object edges stop it.
    const bgm = new Uint8Array(w * h), stack = [];
    const seed = (x, y) => { const p = y * w + x; if (!bgm[p] && dref(p * 4) <= thr) { bgm[p] = 1; stack.push(p); } };
    for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
    for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p / w) | 0;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (q < 0 || bgm[q]) continue;
        if (dref(q * 4) <= thr && d2(q * 4, p * 4) <= local) { bgm[q] = 1; stack.push(q); }
      }
    }
    for (let p = 0; p < w * h; p++) if (bgm[p]) data[p * 4 + 3] = 0;
    // soft 1px edge
    for (let p = 0; p < w * h; p++) {
      if (bgm[p]) continue; const x = p % w, y = (p / w) | 0;
      if ((x > 0 && bgm[p - 1]) || (x < w - 1 && bgm[p + 1]) || (y > 0 && bgm[p - w]) || (y < h - 1 && bgm[p + w])) data[p * 4 + 3] = Math.min(data[p * 4 + 3], 170);
    }
    // drop small islands (watermark, specks): keep components >= 12% of the largest
    const lab = new Int32Array(w * h), sizes = [0]; let cur = 0;
    for (let p0 = 0; p0 < w * h; p0++) {
      if (lab[p0] || data[p0 * 4 + 3] <= 20) continue;
      cur++; let n2 = 0; const st = [p0]; lab[p0] = cur;
      while (st.length) { const p = st.pop(); n2++; const x = p % w, y = (p / w) | 0;
        for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1])
          if (q >= 0 && !lab[q] && data[q * 4 + 3] > 20) { lab[q] = cur; st.push(q); } }
      sizes.push(n2);
    }
    const big = Math.max(0, ...sizes);
    for (let p = 0; p < w * h; p++) if (lab[p] && sizes[lab[p]] < big * 0.12) data[p * 4 + 3] = 0;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[px(x, y) + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, ref: [r, g, b].map(Math.round) };
  }

  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // ---------------- drawing (browser) ----------------
  function measureText(ctx, text, s, W, H) {
    const fs = Math.max(10, s * H), lines = wrap(ctx, text, fs, W * 0.86);
    return { w: Math.min(W * 0.9, Math.max(...lines.map(l => ctx.measureText(l).width), 10) + fs), h: lines.length * fs * 1.3 + fs * 0.5, lines, fs };
  }
  function wrap(ctx, text, fs, maxW) {
    ctx.font = `700 ${fs}px "Noto Sans Devanagari", system-ui, sans-serif`;
    const out = [];
    String(text).split('\n').forEach(par => {
      let line = '';
      par.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
      out.push(line);
    });
    return out.slice(0, 4);
  }

  // Procedural backgrounds so templates/scenes look right before AI images arrive
  function drawProc(ctx, kind, W, H, t) {
    const g = (a, b) => { const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
    if (kind === 'haunted') {
      ctx.fillStyle = g('#0b0820', '#2a1b3d'); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f2f0d8'; ctx.beginPath(); ctx.arc(W * 0.8, H * 0.2, H * 0.09, 0, 7); ctx.fill();
      ctx.fillStyle = '#120c1c'; ctx.fillRect(0, H * 0.8, W, H * 0.2);
      ctx.fillStyle = '#1b1226'; const hx = W * 0.32, hw = W * 0.36; ctx.fillRect(hx, H * 0.38, hw, H * 0.44);
      ctx.beginPath(); ctx.moveTo(hx - W * 0.03, H * 0.4); ctx.lineTo(hx + hw / 2, H * 0.18); ctx.lineTo(hx + hw + W * 0.03, H * 0.4); ctx.fill();
      ctx.fillStyle = '#e8b84a'; [[0.38, 0.48], [0.58, 0.48]].forEach(([x, y]) => ctx.fillRect(W * x, H * y, W * 0.05, H * 0.09));
      ctx.strokeStyle = '#0d0912'; ctx.lineWidth = H * 0.015; ctx.beginPath(); ctx.moveTo(W * 0.12, H * 0.82); ctx.lineTo(W * 0.14, H * 0.35); ctx.lineTo(W * 0.06, H * 0.25); ctx.moveTo(W * 0.14, H * 0.45); ctx.lineTo(W * 0.22, H * 0.32); ctx.stroke();
    } else if (kind === 'school') {
      ctx.fillStyle = '#f1e3c4'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#b07a4a'; ctx.fillRect(0, H * 0.78, W, H * 0.22);
      ctx.fillStyle = '#7a4b2a'; ctx.fillRect(W * 0.18, H * 0.12, W * 0.64, H * 0.38);
      ctx.fillStyle = '#1f4d3a'; ctx.fillRect(W * 0.2, H * 0.14, W * 0.6, H * 0.34);
      ctx.fillStyle = '#fff'; ctx.font = `${H * 0.06}px "Noto Sans Devanagari",sans-serif`; ctx.fillText('क ख ग  1 + 1 = 2', W * 0.26, H * 0.3);
      ctx.fillStyle = '#8b5a2b'; for (let i = 0; i < 3; i++) ctx.fillRect(W * (0.1 + i * 0.3), H * 0.66, W * 0.22, H * 0.06);
    } else if (kind === 'night') {
      ctx.fillStyle = g('#0a1030', '#1d2550'); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#152015'; ctx.fillRect(0, H * 0.75, W, H * 0.25);
      ctx.fillStyle = '#fff'; for (let i = 0; i < 40; i++) ctx.fillRect(hash(i) * W, hash(i + 99) * H * 0.6, 2, 2);
    } else if (kind === 'forest') {
      ctx.fillStyle = g('#9fd6ff', '#d9f2c8'); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#5a9a3a'; ctx.fillRect(0, H * 0.75, W, H * 0.25);
      for (let i = 0; i < 9; i++) { const x = W * (i / 8); ctx.fillStyle = '#6b4226'; ctx.fillRect(x - W * 0.01, H * 0.45, W * 0.02, H * 0.32); ctx.fillStyle = i % 2 ? '#2e7d32' : '#388e3c'; ctx.beginPath(); ctx.arc(x, H * 0.42, H * 0.13, 0, 7); ctx.fill(); }
    } else { // village day (default)
      ctx.fillStyle = g('#7cc8ff', '#dff3ff'); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.16, H * 0.07, 0, 7); ctx.fill();
      ctx.fillStyle = '#8bc34a'; ctx.fillRect(0, H * 0.72, W, H * 0.28);
      ctx.fillStyle = '#c9a06b'; ctx.fillRect(0, H * 0.8, W, H * 0.06);
      // hut
      ctx.fillStyle = '#c58b4e'; ctx.fillRect(W * 0.08, H * 0.46, W * 0.2, H * 0.27);
      ctx.fillStyle = '#8d5a2b'; ctx.beginPath(); ctx.moveTo(W * 0.05, H * 0.48); ctx.lineTo(W * 0.18, H * 0.3); ctx.lineTo(W * 0.31, H * 0.48); ctx.fill();
      ctx.fillStyle = '#4e342e'; ctx.fillRect(W * 0.16, H * 0.58, W * 0.05, H * 0.15);
      // tree
      ctx.fillStyle = '#6d4c41'; ctx.fillRect(W * 0.46, H * 0.4, W * 0.025, H * 0.33);
      ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(W * 0.47, H * 0.36, H * 0.14, 0, 7); ctx.fill();
      // tea shop
      ctx.fillStyle = '#ffcc80'; ctx.fillRect(W * 0.66, H * 0.5, W * 0.26, H * 0.23);
      ctx.fillStyle = '#e53935'; ctx.fillRect(W * 0.64, H * 0.44, W * 0.3, H * 0.07);
      ctx.fillStyle = '#fff'; ctx.font = `700 ${H * 0.045}px "Noto Sans Devanagari",sans-serif`; ctx.textAlign = 'center'; ctx.fillText('चाय की दुकान', W * 0.79, H * 0.495); ctx.textAlign = 'left';
    }
  }

  function procFor(text, style) {
    if (BG() && style === 'desi2d' && BG().pickDesi) return BG().pickDesi(text);
    if (BG()) return BG().pick(text);
    const s = String(text || '');
    if (/भूत|हवेली|डरावन|haunt|horror|श्मशान|कब्र/i.test(s)) return 'haunted';
    if (/रात|अँधेर|अंधेर|night/i.test(s)) return 'night';
    if (/स्कूल|कक्षा|क्लास|school|class/i.test(s)) return 'school';
    if (/जंगल|वन|पेड़ों|forest|jungle/i.test(s)) return 'forest';
    return 'village';
  }

  function drawPlaceholder(ctx, st, name, flip) {
    const { x, y, h } = st, w = h * 0.45;
    ctx.save(); ctx.translate(x, y); ctx.rotate(st.rot); if (flip) ctx.scale(-1, 1);
    ctx.fillStyle = '#ffb74d'; ctx.strokeStyle = '#5d4037'; ctx.lineWidth = Math.max(2, h * 0.012);
    ctx.beginPath(); ctx.arc(0, -h * 0.82, h * 0.13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#42a5f5'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -h * 0.68, w, h * 0.42, h * 0.06) : ctx.rect(-w / 2, -h * 0.68, w, h * 0.42); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5d4037'; ctx.fillRect(-w * 0.35, -h * 0.27, w * 0.25, h * 0.27); ctx.fillRect(w * 0.1, -h * 0.27, w * 0.25, h * 0.27);
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(h * 0.04, -h * 0.84, h * 0.015, 0, 7); ctx.arc(-h * 0.04, -h * 0.84, h * 0.015, 0, 7); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.fillStyle = '#000a'; ctx.font = `600 ${Math.max(10, h * 0.08)}px "Noto Sans Devanagari",sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(name || '', x, y - h * 1.0); ctx.restore();
  }

  function drawEffects(ctx, fx, W, H, t) {
    if (!fx) return;
    if (fx.dark) { ctx.fillStyle = 'rgba(10,5,30,0.35)'; ctx.fillRect(0, 0, W, H); }
    if (fx.fog) {
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const cx = ((hash(i) * W + t * W * (0.02 + hash(i + 5) * 0.03)) % (W * 1.4)) - W * 0.2, cy = H * (0.55 + hash(i + 9) * 0.4), r = H * (0.35 + hash(i + 3) * 0.3);
        const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(220,220,235,0.28)'); gr.addColorStop(1, 'rgba(220,220,235,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }
    if (fx.vignette) {
      const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.85)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    if (fx.flicker) {
      const f = hash(Math.floor(t * 12));
      const a = f > 0.9 ? 0.6 : f > 0.75 ? 0.25 : 0.04 * f;
      ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, W, H);
    }
  }

  function drawText(ctx, L, st, W, H) {
    const m = measureText(ctx, L.text || '', st.s, W, H);
    ctx.save(); ctx.globalAlpha = st.alpha;
    if (L.box !== false) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(st.x - m.w / 2, st.y - m.h / 2, m.w, m.h); }
    ctx.fillStyle = L.color || '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${m.fs}px "Noto Sans Devanagari", system-ui, sans-serif`;
    m.lines.forEach((l, i) => ctx.fillText(l, st.x, st.y - m.h / 2 + m.fs * 0.25 + m.fs * 1.3 * (i + 0.5)));
    ctx.restore();
  }

  // ---- dialogue lines: who talks when, subtitles, mouth shapes ----
  function activeLine(scene, t) { return (scene.lines || []).find(l => t >= l.start && t < l.start + l.dur) || null; }
  // Use the same neighbouring audio cues in scrubbing, playback and offline export.
  // Fit vowel hints to voiced time only. Never fill silence between phrases.
  const speechCache=new WeakMap();
  // Times belong to the audio clip, never the scene or the global playhead.
  function wordTrack(l){
    const m=l?.wordSync;
    if(!m||!l.audioId||m.id!==l.audioId||m.text!==l.text||!Array.isArray(m.rows)||!m.rows.length)return null;
    let end=0;
    for(const r of m.rows){
      if(!r||typeof r.w!=='string'||!Number.isFinite(r.t)||!Number.isFinite(r.d)||
         r.t<end-.00001||r.t<0||r.d<.025||r.t+r.d>l.dur+.00001)return null;
      end=r.t+r.d;
    }
    return m.rows;
  }
  function estimateWords(l){
    if(!l?.audioId||!l.lip?.length)return [];
    const words=spoken(l.text).trim().split(/\s+/u).filter(Boolean);
    const runs=[];
    l.lip.forEach(([a,v],i)=>{
      const b=Math.min(l.dur,l.lip[i+1]?.[0]??l.dur);
      if(v!=='X'&&b>a)runs.push([a,b]);
    });
    const sum=runs.reduce((n,[a,b])=>n+b-a,0);
    if(!words.length||sum<words.length*.06)return [];
    const sizes=words.map(w=>Math.max(1,(w.match(/[अ-हळ-ॹ]/gu)||[]).length));
    const total=sizes.reduce((x,y)=>x+y,0);
    function time(u,start){
      for(const [a,b] of runs){
        if(u<b-a-1e-7||(!start&&u<=b-a+1e-7))return a+Math.max(0,u);
        u-=b-a;
      }
      return runs.at(-1)[1];
    }
    let n=0;
    return words.map((w,i)=>{
      const t=time(n*sum/total,true);n+=sizes[i];
      return {w,t,d:time(n*sum/total,false)-t};
    });
  }
  // Require matching punctuation and audible pauses before estimating
  // separate phrases. Preserve explicit timing unless the user resets it.
  function phraseWords(l){
    if(!l?.audioId||!Array.isArray(l.lip)||!l.lip.length||!Number.isFinite(l.dur))return null;
    const words=spoken(l.text).trim().split(/\s+/u).filter(Boolean);
    if(words.length<2||words.length>500)return null;
    const spans=[];
    for(let i=0;i<l.lip.length;i++){
      const a=l.lip[i]?.[0],b=l.lip[i+1]?.[0]??l.dur;
      if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<a||b>l.dur+.00001)return null;
      if(l.lip[i][1]==='X'||a===b)continue;
      if(spans.at(-1)?.[1]===a)spans.at(-1)[1]=b;
      else spans.push([a,b]);
    }
    if(spans.length<2)return null;
    for(const [punct,limit] of [[/[।॥!?،,][”’"')]*$/u,.26],[/[।॥!?][”’"')]*$/u,.48]]){
      const cuts=[],gaps=[];
      for(let i=1;i<words.length;i++)if(punct.test(words[i-1]))cuts.push(i);
      for(let j=1;j<spans.length;j++)if(spans[j][0]-spans[j-1][1]>limit)gaps.push(j);
      if(!cuts.length||cuts.length!==gaps.length)continue;
      const rows=[],anchors=[];
      let w=0,j=0;
      for(let k=0;k<=cuts.length;k++){
        const next=cuts[k]??words.length,end=gaps[k]??spans.length;
        const lip=spans.slice(j,end).flatMap(([a,b])=>[[a,'B'],[b,'X']]);
        const part=estimateWords({audioId:l.audioId,text:words.slice(w,next).join(' '),lip,dur:spans[end-1][1]});
        if(part.length!==next-w)break;
        if(k)anchors.push({i:w,t:spans[j][0]});
        rows.push(...part);w=next;j=end;
      }
      const sync={id:l.audioId,text:l.text,rows};
      if(rows.length===words.length&&rows.every((r,i)=>r.w===words[i])&&wordTrack({...l,wordSync:sync}))
        return {sync,anchors};
    }
    return null;
  }
  // Store the word index, not a second copy of its time. Text or audio
  // replacement invalidates the cues, while timing corrections keep them.
  function wordActions(line){
    const a=line?.wordActions;
    return line?.audioId&&a?.id===line.audioId&&a.text===line.text&&Array.isArray(a.keys)?a.keys:[];
  }
  // Each hand can accent a different held object at the same spoken word.
  // Bind to the layer, item and recording so cuts and re-dubs cannot misapply it.
  function propWords(l,L){
    const a=l?.propWords;
    if(!l?.audioId||a?.id!==l.audioId||a.text!==l.text||!Array.isArray(a.keys))return [];
    return a.keys.filter(k=>k&&k.layer===L.id&&Number.isInteger(k.i)&&k.i>=0&&
      (k.side==='R'||k.side==='L')&&(k.level===1||k.level===2)&&typeof k.item==='string'&&k.item);
  }
  function propAtWord(l,L,i,side){
    if(!l?.audioId||!L.id||!Number.isInteger(i)||!['L','R'].includes(side)||l.gestureStyle==='manual')return;
    const row=(wordTrack(l)||estimateWords(l))[i];
    if(!row)return;
    const t=l.start+(+L.lipOffset||0)/1000+row.t+Math.min(.16,row.d*.38),lt=t-L.start;
    if(!(lt>=-1e-7&&lt<L.dur-1e-7))return;
    const state=gripState(L,lt),item=state.grips?.[side];
    if(!item||!Object.hasOwn(Motion().items,item)||state.gripReach?.[side])return;
    return {item,t};
  }
  function setPropWord(l,L,i,side,level){
    if(!l?.audioId||!L.id||L.locked||!Number.isInteger(i)||i<0||!['L','R'].includes(side)||![0,1,2].includes(level))return false;
    const target=level&&propAtWord(l,L,i,side);
    if(level&&!target)return false;
    const a=l.propWords;
    const src=a?.id===l.audioId&&a.text===l.text&&Array.isArray(a.keys)?a.keys:[];
    const keys=src.filter(k=>k&&(k.i!==i||k.side!==side||k.layer!==L.id));
    if(level)keys.push({i,side,item:target.item,level,layer:L.id});
    else if(keys.length===src.length)return false;
    if(keys.length)l.propWords={id:l.audioId,text:l.text,keys};
    else delete l.propWords;
    return true;
  }
  function propAccent(scene,l,L,t,J){
    if(!l?.propWords||l.gestureStyle==='manual')return;
    const parts=motionParts(scene,L),index=parts.indexOf(L);
    const now=t-L.start,p=t-l.start-(+L.lipOffset||0)/1000;
    const rows=wordTrack(l)||estimateWords(l),state=gripState(L,now);
    for(const side of ['L','R']){
      const item=state.grips?.[side];
      if(!item)continue;
      // The cue belongs to one clip, but its anticipation and recovery can
      // span several cuts. Stop at a grip change, gap or different lip offset.
      const matches=(a,u)=>(+a.lipOffset||0)===(+L.lipOffset||0)&&
        gripState(a,u).grips?.[side]===item;
      const linked=(a,b)=>matches(a,a.dur-1e-6)&&matches(b,0);
      let first=index,last=index;
      while(first>0&&linked(parts[first-1],parts[first]))first--;
      while(last+1<parts.length&&linked(parts[last],parts[last+1]))last++;
      const end=parts[last].start+parts[last].dur;
      const env=ease(Math.min(p,t-parts[first].start)/.24)*ease(Math.min(l.dur-p,end-t)/.29);
      if(!env)continue;
      // Let the shoulder lead. Crossfade back into the original track during a handoff.
      let arm=0,reach=0,bend=0;
      for(const owner of parts.slice(first,last+1))for(const k of propWords(l,owner)){
        if(k.side!==side||k.item!==item||!rows[k.i])continue;
        const r=rows[k.i],x=p-r.t-Math.min(.16,r.d*.38);
        if(x<-.55||x>.86||propAtWord(l,owner,k.i,side)?.item!==item)continue;
        const pulse=dt=>ease((x-dt+.44)/.44)*ease((.67+dt-x)/.54)*(k.level===2?1:.55);
        arm=Math.max(arm,pulse(-.09));
        reach=Math.max(reach,pulse(-.04));
        bend=Math.max(bend,pulse(.035));
      }
      const take=state.gripReach?.[side]||0;
      const weight=env*(1-take);
      // Add bounded offsets, leaving wrist, finger curl, item pitch and saved poses intact.
      for(const [name,v,base,contact,limit] of [['arm',arm*11,14,18,58],['reach',reach*15,22,46,62],['bend',bend*9,52,34,77]]){
        if(!v||!weight)continue;
        const key=side+name,rest=J[key]??lerp(base,contact,take);
        J[key]=rest+weight*Math.min(v,Math.max(0,limit-rest));
      }
    }
  }
  function markWord(line,i,mode,separate=false){
    if(!line?.audioId||!Number.isInteger(i)||!['L','R','nod','shake','bow','clear','clearHead','clearHand'].includes(mode))return false;
    const rows=wordTrack(line)||estimateWords(line);
    if(!rows[i])return false;
    // Existing three-argument calls replace the entire cue as before.
    const arm=m=>m==='L'||m==='R'||m==='clearHand';
    const split=mode!=='clear'&&(separate||mode==='clearHand'||mode==='clearHead');
    const keys=wordActions(line).filter(k=>k&&(k.i!==i||split&&arm(mode)!==arm(k.mode)));
    if(!mode.startsWith('clear'))keys.push({i,mode});
    if(keys.length)line.wordActions={id:line.audioId,text:line.text,keys:keys.sort((a,b)=>a.i-b.i)};
    else delete line.wordActions;
    return true;
  }
  // Timed to the recording. Random seeks must give the same pose as playback.
  // Both actors follow the same time base across speaker changes. Ease out
  // near crossings, scene cuts and manual lines. Hand-keyed axes win.
  function partnerLook(scene,L,t,yaw,J){
    if(!L.partnerLook||!L.humanMotion||!L.autoGesture||L.eyeAct===false)return;
    const line=activeLine(scene,t);
    if(!line?.castId||['manual','classic'].includes(line.gestureStyle))return;
    const speaking=line.castId===L.castId;
    if(!speaking&&L.listen===false)return;
    // Several slices of a partner are still one actor. Do not infer a
    // partner when multiple visible actors could be the intended target.
    // A speaking target identifies a track, not a name or a shared cast.
    // Listeners keep following the current speaker.
    const eligible=(o,actor,q)=>o.kind==='char'&&o.castId&&o.castId!==actor.castId&&!o.hidden&&
      (q.castId===actor.castId?(!actor.speakingTarget||(o.trackRoot||o.id)===actor.speakingTarget):o.castId===q.castId);
    const candidates=scene.layers.filter(o=>eligible(o,L,line));
    const others=candidates.filter(o=>isActive(o,t));
    if(others.length!==1||!others[0].keys?.length||!L.keys?.length)return;
    const other=others[0];
    const dx=interpKeys(other.keys,t-other.start).x-interpKeys(L.keys,t-L.start).x;
    const dir=Math.sign(dx)*(L.flip?-1:1);
    const own=motionParts(scene,L),target=motionParts(scene,other);
    // At a change of speaker, check the actual partner on the other side
    // of the edit. A listener may address someone else on their own turn.
    // Use the same decision for both sides, including split tracks and seeks.
    const paired=at=>{
      const q=activeLine(scene,at);
      if(!q?.castId||['manual','classic'].includes(q.gestureStyle))return false;
      const actor=own.find(o=>isActive(o,at));
      if(!actor?.partnerLook||!actor.humanMotion||!actor.autoGesture||actor.eyeAct===false||
         (q.castId!==actor.castId&&actor.listen===false))return false;
      let match;
      for(const o of scene.layers){
        if(!eligible(o,actor,q)||!isActive(o,at))continue;
        if(match)return false;
        match=o;
      }
      return !!match&&target.includes(match);
    };
    // Partner identity can only change at line and clip boundaries.
    // Limit probes to the eye/head easing windows, including short replies.
    let a=Math.max(own[0].start,target[0].start);
    let b=Math.min(own.at(-1).start+own.at(-1).dur,target.at(-1).start+target.at(-1).dur);
    const boundary=x=>{
      if(x<=a||x>=b)return;
      if(x<=t){
        if(t-x<.385&&!paired(x-1e-6))a=x;
      }else if(x-t<.29&&!paired(x+1e-6))b=x;
    };
    for(const q of scene.lines){boundary(q.start);boundary(q.start+q.dur);}
    for(const o of scene.layers){
      if(o.kind!=='char'||o.hidden)continue;
      boundary(o.start);boundary(o.start+o.dur);
    }
    const weight=ease(Math.abs(dx)/.16)*ease((95-Math.abs(yaw))/26);
    const aim=clamp(dir*51-yaw,-27,27);
    const look=weight*ease((t-a)/.14)*ease((b-t)/.19);
    const follow=weight*ease((t-a-.085)/.30)*ease((b-t)/.29);
    const down=clamp(-(J.gazeY||0)/75,0,1);
    if(!L.joints?.turn?.length)J.turn=lerp(J.turn||0,aim*.62+(J.turn||0)*.34,follow*(1-.42*down));
    if(!L.joints?.gaze?.length){
      const error=dir*61-yaw-(J.turn||0);
      J.gaze=lerp(J.gaze||0,clamp(1.9*error,-65,65)+.15*(J.gaze||0),look*(1-.76*down));
    }
  }
  function verticalLook(L,line,r,t,J){
    if(!L.filmAct||!L.autoGesture||L.eyeAct===false||J.gazeY!=null)return;
    if(!line){
      if(!r||r.target!==L||L.listen===false)return;
      const p=r.progress;
      const aim=({sad:-68,cry:-78,shy:-56,scared:40,surprised:48,thinking:33})[r.mood];
      if(aim)J.gazeY=aim*ease(p/.17)*ease((1-p)/.28);
      return;
    }
    if(line.gestureStyle==='manual'||line.gestureStyle==='classic')return;
    const p=t-line.start-(+L.lipOffset||0)/1000;
    const d=line.dur,mood=lineExpr(line);
    const pause=line.lip?.length?phrasing(line).pauses[0]:null;
    const focus=(a,b)=>ease((p-a)/.16)*ease((b-p)/.21);
    // A glance down during the apology, then eye contact before the reply.
    if(['sad','shy','cry'].includes(mood)){
      J.gazeY=-72*focus(.14,Math.min(d,pause?pause[1]-.08:1.65));
    }else if(mood==='thinking'&&pause){
      J.gazeY=62*focus(pause[0]-.095,pause[1]-.04);
    }else if(['scared','surprised'].includes(mood)){
      J.gazeY=48*focus(0,Math.min(.8,d));
    }
  }
  // A deliberate blink follows the end of its word through retiming.
  function blinkWords(line){
    const b=line?.blinkWords;
    if(!line?.audioId||b?.id!==line.audioId||b.text!==line.text||!Array.isArray(b.indices))return [];
    return b.indices.filter(i=>Number.isInteger(i)&&i>=0);
  }
  function blinkTime(line,row){
    return Math.min(row.t+row.d+.055,line.dur-.15);
  }
  function setBlinkWord(line,i,on){
    if(!line?.audioId||!Number.isInteger(i)||!(wordTrack(line)||estimateWords(line))[i])return false;
    const indices=blinkWords(line).filter(j=>j!==i);
    if(on)indices.push(i);
    if(indices.length)line.blinkWords={id:line.audioId,text:line.text,indices:indices.sort((a,b)=>a-b)};
    else delete line.blinkWords;
    return true;
  }
  // Add a damped head response after partner tracking. Never overwrite keyed axes.
  function wordHead(line,L,t,J){
    const cues=wordActions(line);
    if(!cues.length||line.gestureStyle==='manual')return;
    const p=t-line.start-(+L.lipOffset||0)/1000;
    const envelope=ease(p/.13)*ease((line.dur-p)/.17);
    if(!envelope)return;
    const rows=wordTrack(line)||estimateWords(line);
    let turn=0,dip=0,eyes=0;
    for(const cue of cues){
      if(!Number.isInteger(cue?.i)||!rows[cue.i])continue;
      const w=rows[cue.i],x=p-w.t-Math.min(.16,w.d*.38);
      if(x<-.34||x>.84)continue;
      const pulse=(a,b,c)=>ease((x-a)/(b-a))*ease((c-x)/(c-b));
      if(cue.mode==='shake'){
        turn+=-12*pulse(-.19,0,.13)+10*pulse(.13,.25,.38)-4*pulse(.38,.49,.70);
      }else if(cue.mode==='bow'){
        dip=Math.max(dip,ease((x+.19)/.25)*ease((.82-x)/.47));
        eyes=Math.max(eyes,ease((x+.26)/.16)*ease((.62-x)/.33));
      }
    }
    const add=(k,delta,limit)=>{
      if(delta&&!L.joints?.[k]?.length)J[k]=clamp((J[k]||0)+delta*envelope,-limit,limit);
    };
    if(!L.joints?.turn?.length){
      add('turn',turn,45);
      if(L.eyeAct!==false)add('gaze',-1.7*turn,95);
    }
    add('headPitch',11*dip,30);
    if(L.eyeAct!==false)add('gazeY',-48*eyes,95);
  }
  // Word-local eye direction. Eyes lead the head, then settle before the
  // head returns. Blend nearby cues instead of adding their angles.
  const glanceAxes={left:['gaze',-1],right:['gaze',1],up:['gazeY',1],down:['gazeY',-1]};
  // Bind to the cast, not to a layer index or a name that can be edited.
  function validPartner(line,id){
    return typeof id==='string'&&id.length>0&&id!==line.castId;
  }
  function glanceWords(line){
    const a=line?.glanceWords;
    if(!line?.audioId||a?.id!==line.audioId||a.text!==line.text||!Array.isArray(a.keys))return [];
    return a.keys.filter(k=>Number.isInteger(k?.i)&&k.i>=0&&typeof k.dir==='string'&&(Object.hasOwn(glanceAxes,k.dir)||k.dir==='partner'&&validPartner(line,k.target)));
  }
  // Intervals are word indices, so retiming or splitting a clip never
  // detaches a look from the recorded phrase. A later cue takes priority.
  function glanceRanges(line,rows){
    const keys=glanceWords(line).filter(k=>rows[k.i]).sort((a,b)=>a.i-b.i);
    return keys.map((k,j)=>{
      const end=Number.isInteger(k.until)&&k.until>k.i&&rows[k.until]?k.until:k.i;
      const limit=(keys[j+1]?.i??rows.length)-1;
      return {...k,last:Math.max(k.i,Math.min(limit,end)),limit};
    });
  }
  function setGlance(line,i,dir,target,until){
    if(!line?.audioId||!Number.isInteger(i)||i<0||!(wordTrack(line)||estimateWords(line))[i]||
       typeof dir!=='string'||(dir==='partner'?!validPartner(line,target):dir!=='auto'&&!Object.hasOwn(glanceAxes,dir)))return false;
    const existing=glanceWords(line),keys=existing.filter(k=>k.i!==i);
    if(dir!=='auto'){
      const key=dir==='partner'?{i,dir,target}:{i,dir};
      if(until!==undefined){
        const rows=wordTrack(line)||estimateWords(line);
        if(!Number.isInteger(until)||until<i||!rows[until]||keys.some(k=>k.i>i&&k.i<=until))return false;
      }else until=existing.find(k=>k.i===i)?.until;
      if(Number.isInteger(until)&&until>i)key.until=until;
      keys.push(key);
    }
    if(keys.length)line.glanceWords={id:line.audioId,text:line.text,keys:keys.sort((a,b)=>a.i-b.i)};
    else delete line.glanceWords;
    return true;
  }
  function glancePose(scene,line,L,t,J,yaw,aspect){
    if(!line?.glanceWords||!L.humanMotion||L.eyeAct===false||line.gestureStyle==='manual')return;
    const p=t-line.start-(+L.lipOffset||0)/1000;
    // A cut is not a new entrance. Only fade at the ends of a continuous
    // take, respecting per-clip gaze settings and timing edits.
    const pieces=motionParts(scene,L);
    let lo=pieces.indexOf(L),hi=lo;
    const same=a=>a.humanMotion&&a.eyeAct!==false&&
      !!a.wordEyePriority===!!L.wordEyePriority&&(+a.lipOffset||0)===(+L.lipOffset||0);
    while(lo>0&&same(pieces[lo-1]))lo--;
    while(hi+1<pieces.length&&same(pieces[hi+1]))hi++;
    const edge=ease(Math.min(p,t-pieces[lo].start)/.09)*
      ease(Math.min(line.dur-p,pieces[hi].start+pieces[hi].dur-t)/.13);
    if(!edge)return;
    const rows=wordTrack(line)||estimateWords(line);
    // Only explicitly marked word envelopes can override a keyed eye.
    // Never replace manual head motion, or change existing projects by default.
    const fixed=k=>L.joints?.[k]?.length && !(L.wordEyePriority===true && (k==='gaze'||k==='gazeY'));
    const sums={};
    for(const {i,dir,target,last} of glanceRanges(line,rows)){
      const r=rows[i],end=rows[last];
      if(p<r.t-.12||p>end.t+end.d+.26)continue;
      const x=p-r.t,remaining=last===i?r.d-x:end.t+end.d-p;
      function aim(key,angle,w){
        if(!w||fixed(key))return;
        const total=sums[key]??={sum:0,w:0};
        total.sum+=w*angle;total.w+=w;
      }
      const eye=ease((x+.12)/.135)*ease((remaining+.11)/.17);
      const follow=ease((x+.025)/.22)*ease((remaining+.26)/.32);
      if(dir==='partner'){
        const other=scene.layers.find(o=>o.kind==='char'&&o.castId===target&&
          o!==L&&isActive(o,t)&&o.keys?.length);
        if(!other||!L.keys?.length)continue;
        const a=interpKeys(L.keys,t-L.start),b=interpKeys(other.keys,t-other.start);
        // Approximate eye level from bottom-anchored poses. Soften crossings,
        // profile turns, entrances and exits without carrying state across seeks.
        const dx=(b.x-a.x)*aspect*(L.flip?-1:1);
        const dy=(a.y-.86*a.s)-(b.y-.86*b.s);
        const depth=Math.max(.08,.35*a.s);
        const targetParts=motionParts(scene,other),last=targetParts.at(-1);
        const weight=fadeAlpha(other,t)*ease((t-targetParts[0].start)/.1)*
          ease((last.start+last.dur-t)/.13)*ease((98-Math.abs(yaw))/28);
        if(!weight||!Number.isFinite(dx+dy))continue;
        const horizontal=clamp(Math.atan2(dx,depth)*180/Math.PI-yaw,-65,65);
        const vertical=clamp(Math.atan2(dy,Math.hypot(dx,depth))*180/Math.PI,-38,38);
        if(!fixed('gaze')){
          const turn=clamp(horizontal*.42,-23,23);
          aim('turn',turn-(J.turn||0),follow*weight);
          const head=L.joints?.turn?.length?J.turn||0:lerp(J.turn||0,turn,follow);
          aim('gaze',clamp((horizontal-head)*1.65,-76,76),eye*weight);
        }
        if(!fixed('gazeY')){
          aim('gazeY',vertical*(1.95-.48*follow),eye*weight);
          aim('headPitch',-vertical*.22-(J.headPitch||0),follow*weight);
        }
        continue;
      }
      const [axis,sign]=glanceAxes[dir];
      if(fixed(axis))continue;
      const side=axis==='gaze',d=sign*(side&&L.flip?-1:1);
      aim(axis,d*(79-18*follow),eye);
      aim(side?'turn':'headPitch',d*(side?9:-6),follow);
    }
    for(const [key,{sum,w}] of Object.entries(sums)){
      const isEye=key==='gaze'||key==='gazeY',base=J[key]||0;
      const target=isEye?sum/w:clamp(base+sum/w,key==='turn'?-45:-30,key==='turn'?45:30);
      J[key]=lerp(base,target,edge*Math.min(1,w));
    }
  }
  function blinkPose(line,L,t,joints){
    if(!line?.blinkWords||L.eyeAct===false||L.joints?.blink?.length)return;
    const rows=wordTrack(line)||estimateWords(line);
    const p=t-line.start-(+L.lipOffset||0)/1000;
    let peak=-1;
    for(const i of blinkWords(line)){
      if(!rows[i])continue;
      const dt=p-blinkTime(line,rows[i]);
      if(dt>=-.34&&dt<=.36)
        peak=Math.max(peak,100*ease((dt+.095)/.076)*ease((.145-dt)/.125));
    }
    if(peak>=0)joints.blink=peak;
  }
  function dialoguePose(L,line,t,J,action){
    if(!line||line.gestureStyle==='manual'||!line.audioId)return;
    const p=t-line.start-(+L.lipOffset||0)/1000;
    const keyed=k=>L.joints?.[k]?.length;
    const env=ease(p/.16)*ease((line.dur-p)/.19);
    if(!env)return;
    // Blink in the gap, before eye contact resumes. Avoid a second blink
    // from the idle loop around the same pause.
    if(L.filmAct&&L.autoGesture&&L.eyeAct!==false&&!keyed('blink')&&line.lip?.length){
      let last=-2;
      for(const [a,b] of phrasing(line).pauses){
        const mid=a+Math.min(.24,(b-a)*.34);
        if(mid-last<1.4)continue;
        last=mid;
        const dt=p-mid;
        if(dt>=-.36&&dt<=.38){
          const blink=100*ease((dt+.095)/.076)*ease((.145-dt)/.125);
          J.blink=Math.max(J.blink||0,blink);
        }
      }
    }
    const keys=wordActions(line);
    if(!keys.length)return;
    const rows=wordTrack(line)||estimateWords(line);
    const pulse=(x,lead,hold,tail)=>env*ease((x+lead)/lead)*ease((hold+tail-x)/tail);
    let nod=0,brow=0;
    const hands={L:0,R:0};
    for(const key of keys){
      if(!Number.isInteger(key?.i)||!['L','R','nod'].includes(key.mode))continue;
      const row=rows[key.i];if(!row)continue;
      const x=p-row.t-Math.min(.16,row.d*.38);
      if(x<-.65||x>.86)continue;
      if(key.mode==='nod')nod=Math.max(nod,pulse(x-.055,.19,.035,.31));
      else hands[key.mode]=Math.max(hands[key.mode],pulse(x,.48,.09,.62));
      brow=Math.max(brow,pulse(x+.11,.19,.07,.33));
    }
    if(brow&&L.eyeAct!==false&&!keyed('browLift'))J.browLift=clamp((J.browLift||0)+.78*brow,-2,3);
    if(nod&&!keyed('headPitch'))J.headPitch=clamp((J.headPitch||0)+9*nod,-30,30);
    if(!['idle','talk'].includes(action))return;
    const lt=t-L.start,{grips,gripReach}=gripState(L,lt);
    for(const s of ['L','R']){
      const f=hands[s];
      if(!f||grips?.[s]||gripReach?.[s]||['arm','reach','bend'].some(k=>keyed(s+k)))continue;
      for(const [k,rest,goal] of [['arm',0,92],['reach',0,0],['bend',18,58],['twist',0,40],['wrist',0,-54],['palm',0,1],['curl',0,0]]){
        if(keyed(s+k)||(k==='palm'&&keyed(s+'curl')))continue;
        J[s+k]=lerp(J[s+k]??rest,goal,f);
      }
    }
  }
  // Opt-in. Only shorten a trailing overhang when a recorded quiet run
  // corroborates the boundary. Keep onset, manual timing and pose keys.
  function pauseEnds(l){
    const track=l?.lipDetail;
    if(!l?.audioId||track?.id!==l.audioId||!Array.isArray(track.data)||
      !Number.isFinite(track.dt)||track.dt<.005||track.dt>.04||
      !Array.isArray(l.lip)||!l.lip.length||!Number.isFinite(l.dur)||
      l.lip.some((cue,k)=>!Array.isArray(cue)||!Number.isFinite(cue[0])||
        cue[0]<0||cue[0]>l.dur||k&&cue[0]<l.lip[k-1][0]))return null;
    const rows=wordTrack(l)||estimateWords(l);
    if(!rows.length)return null;
    const copy=rows.map(r=>({...r})),changes=[];
    let i=0;
    for(let j=1;j<l.lip.length&&i<rows.length;j++){
      const [at,v]=l.lip[j],until=l.lip[j+1]?.[0]??l.dur;
      if(v!=='X'||!Number.isFinite(at)||!Number.isFinite(until)||until-at<.05999)continue;
      while(i<rows.length&&rows[i].t+rows[i].d<=at+.005)i++;
      const r=copy[i];
      if(!r||r.manualEnd||at-r.t<.06||r.t+r.d-at>.065001||until<r.t+r.d-1e-6)continue;
      let low=0,peak=0;
      for(let n=Math.ceil(Math.max(r.t,at-.08)/track.dt);n*track.dt<at;n++)
        peak=Math.max(peak,track.data[n]||0);
      // A single analysis window may straddle the release. A second loud
      // window or a missing sample is evidence against this boundary.
      const first=Math.ceil(at/track.dt-1e-8);
      for(let n=first;n*track.dt<Math.min(until,at+.1)-1e-8;n++){
        const x=track.data[n];
        if(!Number.isFinite(x)||x<0)break;
        if(x>18){
          if(n===first&&track.dt<=.02&&x<=45)continue;
          break;
        }
        low+=track.dt;
        if(low>=.03)break;
      }
      if(peak<35||low<.03)continue;
      changes.push({i,from:r.t+r.d,to:at});
      r.d=+(at-r.t).toFixed(8);
    }
    const sync={id:l.audioId,text:l.text,rows:copy};
    return changes.length&&wordTrack({...l,wordSync:sync})?{sync,changes}:null;
  }
  function moveWord(l,i,t,edge='start'){
    const rows=wordTrack(l)||estimateWords(l);
    if(!Number.isInteger(i)||!Number.isFinite(t)||!rows[i]||t<0||t>l.dur+.000001)return null;
    const copy=rows.map(r=>({...r})),r=copy[i],prev=copy[i-1],end=r.t+r.d;
    if(edge==='end'){
      // Keep the following onset and any intervening pause intact.
      if(t>(copy[i+1]?.t??l.dur)+1e-7)return null;
      r.d=+(Math.min(t,l.dur)-r.t).toFixed(8);
      r.manualEnd=true;
    }else if(edge==='start'){
      if(prev&&prev.t+prev.d>t){prev.d=t-prev.t;prev.manualEnd=true}
      r.d=end-t;r.t=t;
    }else return null;
    const wordSync={id:l.audioId,text:l.text,rows:copy};
    return wordTrack({...l,wordSync})?wordSync:null;
  }
  function phrasing(l){
    const cues=l.lip, cached=speechCache.get(cues),timed=wordTrack(l);
    if(cached&&cached.timed===timed&&cached.text===l.text&&cached.duration===l.dur)return cached;
    // Keep one continuous interval per voiced run. A change in raw
    // viseme is not a new syllable or a reason to split a lip closure.
    const runs=[],pauses=[],hints=[];
    cues.forEach(([a,v],i)=>{
      const b=Math.min(l.dur,cues[i+1]?.[0]??l.dur);
      if(b<=a||v==='X')return;
      if(runs.at(-1)?.b===a)runs.at(-1).b=b;
      else runs.push({a,b});
    });
    for(let i=1;i<runs.length;i++)if(runs[i].a-runs[i-1].b>.48)pauses.push([runs[i-1].b,runs[i].a]);
    const text=spoken(l.text||'').normalize('NFC');
    // Only use commas if the recording has matching audible breaks.
    // Otherwise fall back to sentence boundaries or one continuous line.
    let phrases=[text],groups=[runs];
    for(const [sep,threshold] of [[/[।!?,،]+/,.26],[/[।!?]+/,.48]]){
      const units=text.split(sep).map(x=>x.trim()).filter(Boolean);
      if(units.length<2)continue;
      const cuts=new Set(runs.filter((run,i)=>i&&run.a-runs[i-1].b>threshold));
      if(cuts.size!==units.length-1)continue;
      phrases=units;groups=[[]];
      for(const run of runs){
        if(cuts.has(run))groups.push([]);
        groups.at(-1).push(run);
      }
      break;
    }
    if(timed){
      phrases=timed.map(r=>r.w.normalize('NFC'));
      groups=timed.map(r=>[{a:r.t,b:r.t+r.d}]);
    }
    groups.forEach((spans,i)=>{
      if(timed&&typeof timed[i].shapes==='string'&&/^[A-H]+$/.test(timed[i].shapes||'')&&timed[i].shapes.length<=24){
        const {t,d,shapes}=timed[i],weights=[...shapes].map(v=>v==='A'?.48:1);
        // For a word starting with म after silence, the lips have already
        // met before voicing. Give the first vowel the remaining time.
        if(shapes.startsWith('A')&&shapes.length>1&&/^म/u.test(timed[i].w)&&
           (!i||t-timed[i-1].t-timed[i-1].d>=.16)&&d>.048){
          const rest=weights.slice(1).reduce((a,b)=>a+b,0);
          weights[0]=Math.min(weights[0],.048*rest/(d-.048));
        }
        const scale=d/weights.reduce((a,b)=>a+b,0);
        let a=t;
        for(let k=0;k<shapes.length;k++){
          const b=a+weights[k]*scale;
          hints.push({a,b,shape:shapes[k]});a=b;
        }
        return;
      }
      const units=[...phrases[i].matchAll(/[अ-हळ-ॹ]़?[ािीुूेैोौ्]?/gu)];
      if(units.length<(timed?1:2))return;
      let sounds=[];
      // Word-by-word Hindi rules (schwa deletion, clusters, फ़/व lip-teeth, anusvara before labials).
      const rules=HV();
      if(rules&&l.hindiRules!==false)for(const word of phrases[i].split(/\s+/u)){
        const segments=rules.visemes(word);
        for(const v of segments){
          const finalF=!timed&&v.shape==='G'&&v===segments.at(-1)&&/फ़[।,?!….”]*$/u.test(word);
          sounds.push([v.shape,v.shape==='A'?Math.min(.42,v.w):v.w,finalF]);
        }
      }
      else for(const match of units){
        const u=match[0];
        const bilabial=/^[मबपभफ]/.test(u)&&!u.startsWith('फ़');
        if(bilabial)sounds.push(['A',.42]);
        // Word-final ब and म in अब and हम seal without a following vowel.
        if(u.endsWith('्')||(bilabial&&u.length===1&&match.index>0&&
           /[अ-हािीुूेैोौ]/.test(phrases[i][match.index-1])&&
           !/[\u0900-\u0963]/.test(phrases[i][match.index+1]||'')))continue;
        const v=/[ऊउुू]/.test(u)?'F':/[ओऔोौ]/.test(u)?'E':/[आा]/.test(u)?'D':/[इईिीएेऐै]/.test(u)?'C':u==='फ़'?'G':'H';
        sounds.push([v,/[आईऊएऐओऔाीूेैोौ]/.test(u)?1.35:.86]);
      }
      const seconds=spans.reduce((sum,r)=>sum+r.b-r.a,0);
      const scale=seconds/sounds.reduce((sum,r)=>sum+r[1],0);
      if(!(scale>.045&&scale<.38))return;
      let index=0,pos=0;
      for(const [shape,w,finalF] of sounds){
        let left=w*scale;
        while(left>1e-7&&index<spans.length){
          const {a,b}=spans[index],n=Math.min(left,b-a-pos);
          const hint={a:a+pos,b:a+pos+n,shape};
          if(finalF)hint.finalF=true;
          hints.push(hint);
          pos+=n;left-=n;
          if(pos>=b-a-1e-7){index++;pos=0}
        }
      }
    });
    const result={text:l.text,duration:l.dur,hints,pauses,timed};
    speechCache.set(cues,result);return result;
  }
  const alignedCache=new WeakMap()
  function alignedHints(line,track){
    const {hints:src,timed}=phrasing(line)
    if(!track?.bands?.length||!(track.dt>0))return src
    const cache=alignedCache.get(track)
    if(cache?.src===src)return cache.list
    // Move a predicted bilabial to a nearby measured dip, within its voiced phrase.
    const list=src.map(h=>({...h}))
    for(let i=0;i<list.length;i++){
      const h=list[i],prev=list[i-1],next=list[i+1]
      if(h.shape!=='A'||!prev||!next||prev.shape==='A'||next.shape==='A'||Math.abs(prev.b-h.a)>.001||Math.abs(next.a-h.b)>.001)continue
      const mid=(h.a+h.b)/2,dt=track.dt,k=Math.round(mid/dt)
      // Preserve word boundaries and user edits. Require two voiced shoulders
      // inside the same word before shifting a medial closure.
      const word=timed&&timed.find(r=>h.a>r.t+1e-5&&h.b<r.t+r.d-1e-5)
      const level=j=>track.bands[j]?.[0]
      if(timed&&(!word||!Number.isFinite(level(k))||level(k)<20))continue
      const shoulder=(j,dir)=>{
        for(let n=1;n<=4&&n*dt<=.081;n++){
          const u=j+n*dir
          if(u*dt<word.t||u*dt>word.t+word.d)break
          if(level(u)>=level(j)+12)return true
        }
        return false
      }
      let score=level(k)??100,move=0
      for(let j=Math.max(1,k-4);j<=k+4&&j<track.bands.length-1;j++){
        const delta=j*dt-mid
        if(Math.abs(delta)>.081||h.a+delta<prev.a+.02||h.b+delta>next.b-.02)continue
        if(timed&&(h.a+delta<prev.a+.045||h.b+delta>next.b-.045||
          !(level(j)>=5&&level(j)<=level(j-1)&&level(j)<=level(j+1))||
          !shoulder(j,-1)||!shoulder(j,1)))continue
        const cost=level(j)+Math.abs(delta)*(timed?120:220)+(timed?5:7)
        if(cost<score){score=cost;move=delta}
      }
      prev.b=h.a+=move;next.a=h.b+=move
    }
    // A terminal फ़ can extend beyond the voiced vowel. Only use a
    // measured burst beside this word, never a later consonant or व.
    if(track.data&&track.dt>=.005&&track.dt<=.03){
      for(let i=1;i<list.length;i++){
        const h=list[i],prev=list[i-1];
        if(h.shape!=='G'||prev.shape==='A'||Math.abs(prev.b-h.a)>.001)continue;
        let boundary=list[i+1]?.a??line.dur;
        if(timed){
          const k=timed.findIndex(r=>Math.abs(r.t+r.d-h.b)<.001&&r.t<=prev.a+.001);
          if(k<0||!/फ़[।,?!….”]*$/u.test(timed[k].w.normalize('NFC')))continue;
          boundary=timed[k+1]?.t??line.dur;
        }else if(!h.finalF||boundary-h.b<.055)continue;
        const limit=Math.min(h.b+.09,boundary-.015,line.dur);
        const dt=track.dt,burst=j=>{
          const [level,bright,noise]=track.bands[j]||[];
          return level>=3&&bright>=55&&noise>=32&&track.data[j]>=6;
        };
        let start,end;
        for(let j=Math.ceil((h.b-.055)/dt);j*dt<limit;j++){
          if(!burst(j))continue;
          if(!burst(j+1)||(j+1)*dt>=limit)continue;
          start=j*dt;
          while((j+1)*dt<limit&&burst(j+1))j++;
          end=Math.min(limit,(j+.6)*dt);
          break;
        }
        if(start==null||start-h.a<.045||start-h.a>.14)continue;
        const a=start-.036;
        if(a<=prev.a+.035||end-a<.05)continue;
        prev.b=h.a=a;h.b=end;h.frication=true;
      }
    }
    alignedCache.set(track,{src,list})
    return list
  }
  function lipHints(line,L,detail){
    if(L.hindiLip===false)return null;
    if(L.alignClosures===false)detail=null;
    return alignedHints(line,detail);
  }
  function frictionTimes(line,L){
    if(!line?.audioId||!line.lip?.length||!line.dur||L.smoothLip===false||
       L.softLips===false||L.fineLip===false||L.alignClosures===false||
       (L.lipMode||'auto')!=='auto'||line.lipDetail?.id!==line.audioId)return [];
    return (lipHints(line,L,line.lipDetail)||[]).filter(h=>h.frication)
      .map(h=>(h.a+h.b)/2).filter(t=>t>=0&&t<line.dur);
  }
  function closureTimes(line,L){
    if(!line?.audioId||!line.lip?.length||!line.dur||L.smoothLip===false||
       (L.lipMode||'auto')!=='auto')return [];
    const detail=L.fineLip!==false&&line.lipDetail?.id===line.audioId?line.lipDetail:null;
    return (lipHints(line,L,detail)||[]).filter(h=>h.shape==='A'&&h.b-h.a>=.015)
      .map(h=>(h.a+h.b)/2).filter(t=>t>=0&&t<line.dur);
  }
  // Held props over time. L.gripTrack=[{t, R:'doodh_can'}, {t:8, R:''}] (layer-local seconds) changes what
  // each hand holds: '' puts it down / hands it over. Around each change the arm reaches out (pick up,
  // put down, hand over) for ~1 s, peaking at the change. Static L.grips still works.
  // Modify just one hand. A saved key may also contain the other hand.
  function editGrip(L,side,at,item,mode='key'){
    if(!L||L.locked||!['R','L','T'].includes(side)||typeof item!=='string'||
       !['key','all','remove'].includes(mode)||!Number.isFinite(at)||at<0||at>L.dur)return false;
    const track=Array.isArray(L.gripTrack)?L.gripTrack:[];
    const next=[];
    let found=false;
    for(const k of track){
      if(!k||!Number.isFinite(k.t))continue;
      if(!(side in k)||(mode!=='all'&&Math.abs(k.t-at)>.00051)){next.push(k);continue}
      const copy={...k};delete copy[side];found=true;
      if(['R','L','T'].some(s=>s in copy))next.push(copy);
    }
    if(mode==='remove'&&!found)return false;
    if(mode==='all')L.grips={...L.grips,[side]:item};
    if(mode==='key')next.push({t:+at.toFixed(4),[side]:item});
    if(next.length)L.gripTrack=next.sort((a,b)=>a.t-b.t);else delete L.gripTrack;
    return true;
  }
  function gripState(L,lt){
    const track=Array.isArray(L.gripTrack)?L.gripTrack.filter(k=>k&&Number.isFinite(k.t)).sort((a,b)=>a.t-b.t):null;
    if(!track?.length)return {grips:L.grips};
    const grips={...(L.grips||{})},reach={};
    for(const side of ['R','L','T']){
      let prev=grips[side]||'';
      for(const k of track){
        if(!(side in k))continue;
        const next=k[side]||'';
        if(next!==prev){
          const u=(lt-k.t)/(lt<k.t?.6:.5);
          if(Math.abs(u)<1)reach[side]=Math.max(reach[side]||0,.5+.5*Math.cos(Math.PI*u));
        }
        if(k.t<=lt+1e-7)grips[side]=next;
        prev=next;
      }
    }
    return {grips,gripReach:Object.keys(reach).length?reach:undefined};
  }
  // Sample the same recorded line on either side of this frame. This stays
  // deterministic across seeks, chunk boundaries and timeline splits.
  function smoothMouth(scene,L,t,ts,art) {
    const pose=mouthAt(scene,L,t,ts,art);
    const line=ts.line;
    if(L.steadyJaw!==true||L.smoothLip===false||ts.manual||!ts.talking||
       !line?.audioId||!line.lip?.length||!(pose[0]>.09)||L.joints?.jaw?.length)return pose;
    const neighbour=u=>{
      const state=talkState(scene,L,u);
      if(state.line!==line)return 0;
      // The key itself stays exact. Its influence on the approach is bounded.
      return Math.min(.6,mouthAt(scene,L,u,state)[0]);
    };
    const before=neighbour(t-.04),after=neighbour(t+.04);
    const value=pose[0],mean=(before+after)*.5;
    // Preserve the opening of short vowels and never lift a closing lip.
    const correction=clamp((mean-value)*.48,-Math.min(.095,.22*value),0);
    let opening=value+correction;
    // A small mid-range lift after smoothing keeps brief vowels legible.
    // Leave the approach to a seal and already wide poses unchanged.
    if(L.clearVowels===true && opening>.11 && opening<.4){
      const x=clamp(Math.min((opening-.11)/.105,(.4-opening)/.15),0,1);
      const near=(neighbour(t-1/60)+neighbour(t+1/60))*.5;
      const lift=.036*clamp(mean/.125,0,1)+.35*(near-value)+.15*(mean-opening);
      // Recover a weak release only once the mouth has begun to open.
      // A closing lip or an isolated peak cannot trigger this ramp.
      const rise=clamp((after-value)/.10,0,1)*clamp(1-before/.10,0,1);
      const start=clamp((opening-.11)/.055,0,1);
      const rested=opening<.25&&rise>0&&neighbour(t-.08)<.04&&neighbour(t-.12)<.04;
      const release=rested ? .036*clamp((.25-opening)/.04,0,1)*rise*start*start*(3-2*start) : 0;
      // A voiced म at word onset can be loud while the lips still meet.
      // Fade the optional boost in after the seal, in the line's own clock.
      const at=t-line.start-(+L.lipOffset||0)/1000;
      const word=L.hindiLip!==false&&L.alignClosures!==false&&L.fineLip!==false&&
        line.lipDetail?.id===line.audioId&&wordTrack(line)?.find(w=>at>=w.t&&at<w.t+Math.min(.08,w.d));
      const fade=word&&/^म/.test(word.w) ? clamp(((at-word.t)/Math.min(.08,word.d)-.5)*2,0,1) : 1;
      opening+=fade*fade*(3-2*fade)*Math.max(release,x*x*(3-2*x)*clamp(lift,0,.05));
    }
    return opening!==value?[opening,pose[1],pose[2]]:pose;
  }
  function mouthAt(scene,L,t,ts,art) {
    if(art)art.teeth=0;
    const kit=PUP().KIT.MOUTH, rest=kit.X;
    if(!ts.talking)return rest;
    const line=ts.line, own=line?.audioId&&line.lip?.length;
    const cues=own?line.lip:L.lipMode==='voice'?scene.lipAudio:scene.lip?.[L.castId]||scene.lipAudio;
    if(!cues?.length||L.lipMode==='test')return kit[ts.vis||PUP().procViseme(t-L.start,2)]||rest;
    const at=t-(+L.lipOffset||0)/1000-(own?line.start:0);
    if(ts.manual)return kit[ts.vis]||rest;
    const detail=own&&L.fineLip!==false&&line.lipDetail?.id===line.audioId?line.lipDetail:null;
    const hints=own?lipHints(line,L,detail):null;
    const timed=hints&&wordTrack(line);
    const bands=detail?.bands;
    const features=u=>bands?.[Math.round(u/detail.dt)];
    // A voiced म may have strong energy while both lips are touching.
    // Preserve one frame at 24/25 fps, even for cues split across a gap.
    let seal=0;
    if(hints&&bands){
      for(const h of hints){
        if(h.shape!=='A'||h.b-h.a<.015||at<h.a-.055||at>h.b+.055)continue;
        const mid=(h.a+h.b)*.5;
        const j=Math.round(mid/detail.dt),energy=detail.data;
        // At a phrase restart the lips are already closed in the pause.
        // Don't suppress the first vowel of a strong attack.
        if(energy?.[j]>85&&energy[j-3]<5&&energy[j-4]<5)continue;
        const d=Math.abs(at-mid);
        const edge=Math.max(.021,(h.b-h.a)*.38);
        if(energy?.[j-3]<5&&energy[j-4]<5&&at>h.b)continue;
        const x=clamp((edge+.038-d)/.038,0,1);
        seal=Math.max(seal,x*x*(3-2*x));
      }
      if(seal>=.999)return kit.A;
    }
    const value=u=>{
      const raw=kit[PUP().visemeAt(cues,u)]||rest;
      // Sample short closures at the nearest visible frame even in fast Hindi.
      const h=hints?.find(k=>u>=k.a&&u<k.b);
      // A weak unvoiced consonant can be labelled X by the amplitude
      // gate. Keep only the confirmed noise interval, and no trailing vowel.
      if(h?.frication&&L.softLips!==false&&features(u)?.[2]>=32)return kit.G;
      if(hints&&raw!==rest&&h?.shape!=='A'){
        const closure=hints.find(k=>k.shape==='A'&&k.b-k.a>=.015&&k.b-k.a<.05&&Math.abs(u-(k.a+k.b)/2)<.025);
        if(closure&&(!bands||features(u)?.[0]<72))return kit.A;
      }
      if(h?.shape==='A'&&(!bands||features(u)?.[0]<72))return kit.A;
      let base=raw,energy=null;
      if(detail?.data?.length&&detail.dt>0){
        if(u<0)return rest;
        const pos=u/detail.dt,j=Math.floor(pos),a=detail.data;
        energy=lerp(a[j]||0,a[j+1]||0,pos-j)/100;
        if(energy<.045)return rest;
        if(!raw[0]&&energy>=(raw===rest?.27:.34))base=kit.B;
      }
      if(!base[0])return base;
      const band=features(u);
      const weight=h?.shape==='H'?.22:h?.shape==='A'&&band?0:timed ? .86 : .68;
      const out=h?base.map((v,i)=>lerp(v,kit[h.shape][i],weight)):base.slice();
      if(energy!=null){
        const opening=.07+.5*energy;
        out[0]=Math.min(.61,out[0]*.64+opening*(1-.5*out[2])*.36);
      }
      if(band&&hints){
        const [strength,bright,noise]=band
        const roll=(h?.shape==='F'||h?.shape==='E')*(1-bright/100)
        out[2]=clamp(out[2]+.21*roll-.11*bright/100,0,1)
        out[1]=clamp(out[1]+.09*bright/100-.055*roll,.12,.95)
        out[0]*=1-.29*noise/100
        if(strength<3)return rest
      }
      return out;
    };
    const a=value(at-.028),b=value(at),c=value(at+.032);
    // Protect a bilabial closure and the quiet centre of a pause.
    if(b===kit.A||b===rest)return b;
    const pose=b.map((v,i)=>lerp(a[i]*.19+v*.57+c[i]*.24,kit.A[i],seal));
    if(hints && bands && detail.dt>0 && !seal){
      const next=value(at+.064), prev=value(at-.056);
      if(c[0] && next[0]){
        const lead=Math.max(0,next[2]-pose[2])*.24;
        pose[2]+=lead;
        pose[1]=Math.max(.12,pose[1]-.22*lead);
      }
      if(a[0] && prev[0])pose[0]=.88*pose[0]+.12*prev[0];
      if(!c[0])pose[0]*=.8;
    }
    // Ease into and out of a timed lip seal. Do not create a vowel in
    // silence, move the closure, or override a hand-keyed shape.
    if((timed||hints?.some(h=>h.frication&&at>=h.a-.025&&at<=h.b+.022))&&L.softLips!==false&&pose[0]>.085){
      let near=0,teeth=0;
      for(const h of hints){
        if(h.a>at+.068)break;
        if(h.b<at-.068)continue;
        if(timed&&h.shape==='A'&&h.b-h.a>=.015){
          const dist=Math.max(0,h.a-at,at-h.b);
          near=Math.max(near,1-ease(dist/.068));
        }
        if(h.shape==='G'){
          teeth=Math.max(teeth,ease((at-h.a+.025)/.05)*ease((h.b+.022-at)/.05));
        }
      }
      pose[0]=lerp(pose[0],Math.min(.115,pose[0]),.61*near);
      if(teeth){
        pose[0]=lerp(pose[0],Math.min(.146,pose[0]),teeth);
        pose[2]*=1-teeth;
        if(art)art.teeth=teeth;
      }
    }
    // Ease jaw acceleration over short attacks and releases without shifting
    // the centre frame. Never open a pause, manual hold or a labial seal.
    if(timed && bands && detail.dt>0 && L.softLips!==false && pose[0]>.075){
      const prev=value(at-.044),next=value(at+.044);
      const before=.55*a[0]+.45*prev[0],after=.55*c[0]+.45*next[0];
      const target=.50*pose[0]+.25*(before+after);
      // Do not reopen a partially closed lip or erase a brief consonant.
      const cap=Math.min(pose[0],prev[0]+.32,next[0]+.33);
      pose[0]=Math.max(.075,Math.min(cap,lerp(pose[0],target,.8)));
    }
    return pose;
  }
  // Detect a few separated speech accents, preserving long pauses.
  const accentCache=new WeakMap();
  function speechBeats(line){
    const track=line.lipDetail;
    if(!line.audioId||track?.id!==line.audioId||!track?.data?.length||!(track.dt>0))return [];
    const prior=accentCache.get(track);
    if(prior?.duration===line.dur)return prior.beats;
    const {dt,data}=track,scores=[];
    let sum=0,r=Math.max(1,Math.round(.07/dt));
    for(let i=-r;i<data.length;i++){
      sum+=(data[i+r]||0)-(data[i-r-1]||0);
      if(i>=0)scores.push(sum/(2*r+1));
    }
    const candidates=[];
    for(let i=1;i<scores.length-1;i++){
      if(i*dt>=line.dur-.08)break;
      if(scores[i]>35&&scores[i]>scores[i-1]&&scores[i]>=scores[i+1])
        candidates.push({time:i*dt,power:Math.min(1,scores[i]/80)});
    }
    const beats=[];
    for(const b of candidates){
      const prev=beats.at(-1);
      if(!prev||b.time-prev.time>=.66)beats.push(b);
      else if(b.power>prev.power+.12)beats[beats.length-1]=b;
    }
    accentCache.set(track,{duration:line.dur,beats});return beats;
  }
  function speechPulse(beats,p,lead,tail){
    let value=0;
    for(const b of beats){
      const x=p-b.time;
      if(x < -lead)break;
      if(x<tail)value=Math.max(value,b.power*ease(1-Math.abs(x)/(x<0?lead:tail)));
    }
    return value;
  }
  // All reaction timing is relative to the line, so moving it carries the shot.
  function reactionAt(scene,t){
    const line=activeLine(scene,t),r=line?.reaction;
    if(!r?.actor||r.actor===line.castId)return null;
    const start=line.start+clamp(+r.at||0,0,line.dur);
    const end=Math.min(line.start+line.dur,start+clamp(+r.duration||1.2,.16,30));
    if(t<start||t>=end)return null;
    const target=scene.layers.find(l=>l.kind==='char'&&l.castId===r.actor&&isActive(l,t));
    if(!target||scene.lines.some(l=>l.castId===r.actor&&t>=l.start&&t<l.start+l.dur))return null;
    return {target,start,end,progress:(t-start)/(end-start),mood:r.mood||'thinking',cut:!!r.cut};
  }
  function actingFace(scene,L,t,ts,cue,reaction){
    const line=ts.line;
    if(line?.endMood&&t-line.start-(+L.lipOffset||0)/1000>=(line.moodAt??line.dur*.6))return line.endMood;
    if(!line&&reaction?.target===L)return reaction.mood;
    return cue?.expr||lineExpr(line)||L.expr||'neutral';
  }
  // Facial accents follow the word index even after its timing is corrected.
  // Keep these independent of hand gestures, jaw keys and listener reactions.
  const faceMoods=['happy','sad','angry','surprised','thinking','neutral'];
  function wordFaces(line){
    const track=line?.wordFaces;
    if(!line?.audioId||track?.id!==line.audioId||track.text!==line.text||!Array.isArray(track.keys))return [];
    return track.keys.filter(k=>Number.isInteger(k?.i)&&k.i>=0&&faceMoods.includes(k.mood));
  }
  function faceAmount(key){
    return [25,50,75].includes(key?.amount)?key.amount:100;
  }
  function setWordFace(line,i,mood,amount=100,hold){
    if(hold!==undefined&&typeof hold!=="boolean")return false;
    if(![25,50,75,100].includes(amount))return false;
    if(!line?.audioId||!Number.isInteger(i)||!(wordTrack(line)||estimateWords(line))[i])return false;
    if(mood!=='clear'&&!faceMoods.includes(mood))return false;
    const existing=wordFaces(line),keys=existing.filter(k=>k.i!==i);
    if(mood!=='clear'){
      const key=amount===100?{i,mood}:{i,mood,amount};
      if(hold??(existing.find(k=>k.i===i)?.hold===true))key.hold=true;
      keys.push(key);
    }
    if(keys.length)line.wordFaces={id:line.audioId,text:line.text,keys:keys.sort((a,b)=>a.i-b.i)};
    else delete line.wordFaces;
    return true;
  }
  // Centre the existing 200 ms blend on each word boundary. Sample within
  // the active line so an accent never anticipates a different speaker.
  function faceIntervals(line){
    const keys=wordFaces(line);
    if(!keys.length)return [];
    const rows=wordTrack(line)||estimateWords(line);
    return keys.filter(k=>rows[k.i]).sort((a,b)=>a.i-b.i).map((k,index,valid)=>{
      const r=rows[k.i];
      // Stay through pauses, stopping at the next explicit cue. A new
      // cue always replaces the hold, even when it lasts a single word.
      const next=valid[index+1];
      const end=k.hold===true?(next?rows[next.i].t-.1:line.dur):r.t+r.d-.1;
      return {start:r.t-.1,end,mood:k.mood,mix:faceAmount(k)/100};
    });
  }
  // Integral of a symmetric triangular kernel. Blend authored word cues
  // inside one line only. Leave lip timing and the base reaction clock alone.
  function faceRamp(delta){
    const x=Math.max(-1,Math.min(1,delta/.12));
    return x<0 ? .5*(1+x)**2 : 1-.5*(1-x)**2;
  }
  function blendWords(intervals,at,add){
    let edge=at-.12,total=0;
    for(const r of intervals){
      if(r.start>=at+.12)break;
      const start=Math.max(edge,r.start);
      if(r.end<=start)continue;
      const mix=(faceRamp(r.end-at)-faceRamp(start-at))*r.mix;
      add(r.mood,mix);
      total+=mix;
      edge=r.end;
      if(edge>=at+.12)break;
    }
    return Math.min(total,1);
  }
  // A short trailing window keeps keyed moods causal and seek-independent.
  // A cue can change while the previous expression is still settling.
  function faceWeights(scene,L,t){
    const weights={joy:0,sorrow:0,anger:0,surprise:0,thought:0};
    // Fade each word into the underlying performance, including a reaction
    // or mood change inside the word. Preserve the old full-strength path.
    function add(mood,w){
      const k=['happy','love','laugh'].includes(mood)?'joy':
        ['sad','cry','shy'].includes(mood)?'sorrow':
        ['scared','surprised'].includes(mood)?'surprise':
        mood==='angry'?'anger':mood==='thinking'?'thought':null;
      if(k)weights[k]+=w;
    }
    const soft=L.softWordFaces===true&&L.humanMotion&&L.eyeAct!==false;
    // Preserve the filter history across an unedited split. A gap, a new
    // actor, or a change of lip clock or blend mode starts a fresh sample.
    let parts,part=L,idx;
    if(soft&&L.trackRoot&&t<L.start+.2&&scene.layers&&talkState(scene,L,t).line?.wordFaces){
      parts=motionParts(scene,L);
      idx=parts.indexOf(L);
    }
    let previous,intervals;
    for(let i=0;i<11;i++){
      const sample=t-.02*i;
      while(idx>0&&sample<part.start){
        const p=parts[idx-1];
        if(p.softWordFaces!==true||!p.humanMotion||p.eyeAct===false||
           p.lipMode!==L.lipMode||p.lipOffset!==L.lipOffset){idx=0;break}
        part=p;idx--;
      }
      const u=Math.max(part.start,sample),ts=talkState(scene,part,u);
      const w=(6-Math.abs(i-5))/36;
      let mix=0;
      if(ts.line?.wordFaces&&L.eyeAct!==false){
        if(previous!==ts.line){previous=ts.line;intervals=faceIntervals(previous)}
        const at=u-previous.start-(+L.lipOffset||0)/1000;
        if(soft){
          mix=blendWords(intervals,at,(mood,amount)=>add(mood,w*amount));
        }else{
          const accent=intervals.find(r=>at>=r.start&&at<r.end);
          if(accent){mix=accent.mix;add(accent.mood,w*mix)}
        }
      }
      if(mix<1)
        add(actingFace(scene,part,u,ts,cueAt(part,u-part.start),reactionAt(scene,u)),w*(1-mix));
    }
    return weights;
  }
  function reactPose(joints,r,base=null){
    const p=r.progress;
    const w=ease(p/.24)*ease((1-p)/.29);
    const startled=['surprised','scared'].includes(r.mood);
    const lowered=['sad','shy','cry'].includes(r.mood);
    if(startled)joints.jaw??=34*w;
    joints.tilt??=(lowered?-10:startled?7:5)*w;
    joints.lean??=(startled?-9:lowered?9:3+3*Math.sin(p*2*Math.PI))*w;
    // Blend from the moving listener pose, not a zero-angle rest pose.
    // Each frame is sampled independently, including after a timeline seek.
    if(base)for(const key of ['tilt','lean']){
      if(base[key]!=null)joints[key]+=base[key]*(1-w);
    }
    if(!startled&&p>.22&&p<.54)joints.blink??=98*ease((p-.22)/.13)*ease((.54-p)/.16);
  }
  // A recording can contain a statement followed by a question. Restrict
  // the questioning pose to its own clause and lead the head with the brows.
  function questionPose(line,p,env){
    const rows=wordTrack(line);
    if(!rows)return null;
    let start=0,focus=null,weight=0,brow=0,nod=0,found=false;
    for(const [index,row] of rows.entries()){
      if(!focus&&/^(क्या|क्यों|क्यूँ|कैसे|कैसी|कैसा|कब|कहाँ|कहां|कौन|किसे|किसका|किसने|किस|कितन[ेीा])$/u.test(row.w.replace(/[^\p{L}\p{M}]/gu,'')))focus=row;
      if(/[?？]/u.test(row.w)){
        found=true;
        const begin=rows[start].t,stop=row.t+row.d;
        const mark=focus||row,center=mark.t+Math.min(.16,mark.d*.4);
        const w=env*ease((p-begin+.13)/.24)*ease((stop+.18-p)/.27);
        weight=Math.max(weight,w);
        brow=Math.max(brow,w*ease((p-center+.27)/.19)*ease((center+.36-p)/.32));
        nod=Math.max(nod,w*ease((p-center+.12)/.26)*ease((center+.59-p)/.4));
      }
      if(/[?？।.!]/u.test(row.w)){start=index+1;focus=null;}
    }
    return found?{weight,brow,nod}:null;
  }
  function expressiveJoints(scene,L,ts,t,yaw,J,articulated=false) {
    const ln=ts.line||activeLine(scene,t);
    if(!ln)return;
    const style=ts.line?.gestureStyle||'auto';
    if(style==='manual'||(!L.autoGesture&&style==='auto'))return;
    const beats=style==='classic'?[]:speechBeats(ln);
    const p=t-ln.start-(ts.line?(+L.lipOffset||0)/1000:0), d=ln.dur;
    const arc=(a,b,c,e)=>ease((p-a)/b)*ease((e-p)/c);
    const env=arc(0,.33,.38,d);
    const mood=lineExpr(ln),ask=/[?？]/.test(ln.text);
    if(!ts.line){
      if(!ln.castId||ln.castId===L.castId||L.listen===false||ln.gestureStyle==='manual')return;
      const other=scene.layers.find(l=>l.castId===ln.castId&&isActive(l,t));
      if(!other)return;
      const dx=interpKeys(other.keys,t-other.start).x-interpKeys(L.keys,t-L.start).x;
      const direction=Math.sign(dx)*(L.flip?-1:1);
      if(L.filmAct&&L.eyeAct!==false){
        const shift=arc(.04,.14,.27,Math.min(d,.96))
        J.browLift??=env*(.16*shift+.22*speechPulse(beats,p-.2,.16,.32)+(ask?.13:0))
        J.gaze??=direction*(13*env+14*shift)
        J.headPitch??=env*(ask?-3:2)+2.6*speechPulse(beats,p-.26,.17,.28)
        J.sway??=direction*env*(1.4+1.25*Math.sin(2.1*p))
      }
      J.turn??=env*clamp(direction*35-yaw,-17,17);
      // Delay the listener's response, then settle before the next line.
      const urgent=/जल्दी|भागो|रुको|खतरा|बचाओ|हटो/.test(ln.text);
      const follow=speechPulse(beats,p-(urgent?.12:.29),.16,.29);
      const reply=ask?arc(Math.max(0,d-.94),.32,.28,d):0;
      const recoil=urgent?arc(.08,.16,.38,1):0;
      J.tilt??=direction*(2.8*env+5*arc(.43,.22,.34,1.01)-2*arc(.96,.19,.28,1.46)+env*(3*follow-5*reply));
      J.lean??=env*(2.2+2.4*follow+3*reply-8*recoil);
      return;
    }
    const sorry=['sad','shy','cry'].includes(mood),shock=['scared','surprised'].includes(mood);
    const pause=ln.lip?.length&&phrasing(ln).pauses[0];
    const hold=arc(.11,.45,.49,pause?pause[0]+.14:Math.min(d,2.45));
    const answer=pause?arc(pause[1]-.11,.42,.47,d):d>2.65?arc(2.03,.48,.47,d):0;
    if(sorry&&L.useRig)J.blink??=93*arc(.31,.13,.19,.66)+65*arc(d-.59,.14,.17,d-.26);
    const beat=beats.length?speechPulse(beats,p+.055,.22,.34)*env:arc(.42,.17,.28,.97)+arc(d-.95,.23,.32,d-.3);
    const wrist=beats.length?speechPulse(beats,p-.045,.24,.38)*env:0;
    const nod=beats.length?speechPulse(beats,p-.09,.15,.30)*env:0;
    const lift=beats.length?speechPulse(beats,p,.34,.48)*env:0;
    const {grips={},gripReach={}}=gripState(L,t-L.start);
    const busy=s=>grips?.[s]||gripReach[s]>0;
    const near=yaw+(J.turn||0)<0?'R':'L';
    const side=articulated&&busy(near)?(near==='R'?'L':'R'):near,alt=side==='L'?'R':'L';
    const question=ask&&L.filmAct&&style==='auto'?questionPose(ln,p,env):null;
    const asking=question?.weight??(ask?env:0);
    const accent=question?.nod||0;
    if(L.filmAct){
      const sign=L.flip?-1:1
      J.headPitch??=1.3*env-4.9*asking+nod*3.4-1.8*beat-4*accent
      J.turn??=sign*env*(3.8*Math.sin(2.1*p)+2*lift)
      if(L.eyeAct!==false)J.browLift??=env*((shock?.31:sorry&&!ask?-.08:0)+.17*beat-.09*nod)+(shock?0:.19*asking)+1.15*(question?.brow||0)
      if(L.eyeAct!==false)J.gaze??=sign*(8*env-13*beat+6*nod)
    }
    const amplitude=clamp(L.gestureGain??1,0,1.5);
    J.tilt??=amplitude*((sorry?-10*env:ask?7*asking+4*accent-4*beat:shock?-6*hold:3*hold-4*answer)+(side==='R'?-1:1)*(nod*4-beat*2));
    J.lean??=amplitude*((sorry?10*env:shock?-7*hold:3*env+2*beat)+nod*(style==='nod'?8:3));
    if(style==='nod')return;
    J.sway??=amplitude*(side==='R'?-1:1)*(2.6*hold-1.5*answer);
    function gesture(s,extension,fold,angle){
      if(busy(s)||['arm','reach','bend'].some(k=>J[s+k]!=null))return;
      // Rest the free forearm between phrases rather than pumping on each syllable.
      const carried=articulated&&busy(s==='L'?'R':'L')&&style==='auto';
      const support=carried&&beats.length?speechPulse(beats,p+.06,.52,.69)*env:0;
      const w=clamp((carried&&beats.length?.57*extension+.43*support:extension)*amplitude,0,articulated?1:1.3);
      J[s+'arm']=8+w*angle;
      J[s+'bend']=10+w*fold;
      J[s+'reach']=w*(22+beat*10);
      if(articulated){
        // Rotate the free hand palm-up. Preserve keyed wrist rotation.
        J[s+'wrist']??=-w*(43+wrist*12);
        J[s+'twist']??=w*(40+16*wrist);
      }else J[s+'wrist']??=w*(53+wrist*14);
      const keyed=J[s+'curl']!=null;
      J[s+'curl']??=14*(1-Math.min(w,1));
      if(!articulated||!keyed){
        J[s+'palm']??=Math.min(w*(1+wrist*.2),1);
        J[s+'roll']??=clamp((beat-wrist)*2,-1,1);
      }
    }
    const present=beats.length?.27*env+.75*lift:hold+.78*answer;
    if(style==='left'||style==='right'){
      gesture(style==='left'?'L':'R',present,68,39);return;
    }
    if(style==='both'){
      gesture(side,present,68,38);
      gesture(alt,.77*present+.16*wrist,72,33);return;
    }
    if(beats.length){
      const intensity=sorry?.54:shock?1.04:1;
      gesture(side,present*intensity,ask?78:shock?81:64,ask?39:shock?44:36);
      gesture(alt,(shock?.65:ask?.46:sorry?.26:.34)*(.2*env+.8*wrist),73,24);
      return;
    }
    gesture(side,sorry?.43*env:hold+.78*answer+.1*beat,ask?80:shock?91:60,ask?38:shock?49:36);
    gesture(alt,sorry?.25*hold:shock?.78*hold:ask?.54*answer:.50*answer,76,17);
  }
  // Ease the unoccupied trunk out of the way before dialogue and settle after.
  function trunkSpeech(scene,L,t,ts){
    if(L.lipMode==='off')return 0;
    const at=t-(+L.lipOffset||0)/1000;
    let strength=0;
    for(const line of scene.lines||[]){
      if(!line.castId||line.castId!==L.castId)continue;
      const near=Math.min((at-line.start+.48)/.48,(line.start+line.dur+.62-at)/.62);
      if(near>=1)return 1;
      if(near>0)strength=Math.max(strength,near*near*(3-2*near));
    }
    return strength||Number(ts.talking);
  }
  // Lip keys use clip-local seconds. Legacy projects had a fixed 120 ms window.
  function lipHold(key){
    return [40,80,120,160,200,240].includes(key?.ms)?key.ms:120;
  }
  function lipKeyAt(line,at){
    if(!line?.audioId||!Array.isArray(line.lipKeys)||!Number.isFinite(at))return;
    let best,distance=Infinity;
    for(const k of line.lipKeys){
      if(!k||k.id!==line.audioId||!Number.isFinite(k.t))continue;
      const d=Math.abs(k.t-at),radius=lipHold(k)/2000;
      // Half-open for new intervals: a 40 ms key centered halfway between
      // two 25 fps frames is visible on exactly one. Keep old edge behavior.
      const hit=k.ms==null?d<.05999:at>=k.t-radius-1e-8&&at<k.t+radius-1e-8;
      if(hit&&(d<distance-1e-8||(Math.abs(d-distance)<1e-8&&k.t>best.t))){
        best=k;distance=d;
      }
    }
    return best;
  }
  function setLipKey(line,at,v,ms){
    if(!line?.audioId||!Number.isFinite(at)||at<0||at>=line.dur||
       !['A','B','C','D','E','F','G','H','X','reset'].includes(v))return false;
    const keys=Array.isArray(line.lipKeys)?line.lipKeys:[];
    if(v==='reset'){
      const key=lipKeyAt(line,at);
      if(!key)return false;
      line.lipKeys=keys.filter(k=>k!==key);
    }else{
      // A correction at an adjacent frame must not erase another sound.
      line.lipKeys=keys.filter(k=>k?.id!==line.audioId||Math.abs(k.t-at)>.00001);
      line.lipKeys.push({id:line.audioId,t:at,v,ms:lipHold({ms})});
    }
    if(!line.lipKeys.length)delete line.lipKeys;
    return true;
  }
  function talkState(scene, L, t) {
    if(L.lipMode==='off')return {talking:false,vis:'X'};
    t-=(+L.lipOffset||0)/1000;
    if(L.lipMode==='voice'&&scene.lipAudio?.length){
      const vis=PUP().visemeAt(scene.lipAudio,t);
      return {talking:vis!=='X',vis};
    }
    if(L.lipMode==='test')return {talking:true,vis:PUP().procViseme(t,2)};
    const line = (scene.lines || []).find(l => l.castId && l.castId === L.castId && t >= l.start && t < l.start + l.dur);
    if (line) {
      const P = PUP(), own = scene.lip && scene.lip[L.castId];
      const key=lipKeyAt(line,t-line.start);
      if(key)return {talking:true,manual:true,vis:key.v,line};
      if(line.lip?.length && line.audioId) return {talking:true,vis:P.visemeAt(line.lip,t-line.start),line};
      if (own && own.length) return { talking: true, vis: P.visemeAt(own, t), line };
      if (scene.lipAudio && scene.lipAudio.length) return { talking: true, vis: P.visemeAt(scene.lipAudio, t), line };
      return { talking: true, vis: null, line };
    }
    if (!(scene.lines || []).some(l => l.castId) && L.action === 'talk') return { talking: true, vis: null };
    return { talking: false, vis: 'X' };
  }
  // B3: a line's face = its own 🙂 भाव, else its tag "(हँसते हुए) …"/emoji; spoken/subtitle text drops the tag
  function lineExpr(l) { if (!l) return ''; if (l.expr) return l.expr; const P = PUP(); return P && P.tagExpr ? P.tagExpr(l.text).expr : ''; }
  function spoken(text) { const P = PUP(); return P && P.tagExpr ? P.tagExpr(text).text : String(text || ''); }
  // Use audio time for captions. A visual lip offset belongs only to the rig.
  function captionGroups(line){
    const rows=wordTrack(line)||estimateWords(line);
    const text=spoken(line.text).trim().replace(/\s+/gu,' ');
    if(!rows.length||rows.map(r=>r.w).join(' ')!==text)return null;
    const groups=[];
    // Never cross a long pause or a sentence boundary with a caption.
    for(let i=0;i<rows.length;){
      let end=i+1;
      while(end<rows.length&&end-i<4){
        const prev=rows[end-1],next=rows[end];
        if(next.t-prev.t-prev.d>.32||/[।!?]$/u.test(prev.w)||
           (end-i>=2&&/[,，]$/u.test(prev.w)))break;
        end++;
      }
      const last=rows[end-1],stop=Math.min(rows[end]?.t??line.dur,last.t+last.d+.16);
      groups.push({from:rows[i].t,to:stop,rows:rows.slice(i,end)});
      i=end;
    }
    return groups;
  }
  function captionPhrase(line,t){
    const groups=captionGroups(line);
    if(!groups)return null;
    const at=t-line.start;
    const words=groups.find(g=>at>=g.from&&at<g.to)?.rows||[];
    return {words:words.map(w=>w.w),active:words.findIndex(w=>at>=w.t&&at<w.t+w.d)};
  }
  function drawPhrase(ctx,phrase,W,H,style){
    const {words,active}=phrase;
    if(!words.length)return;
    ctx.save();
    let fs=(H>W?.034:.047)*clamp(+style.size||1,.7,1.5)*H;
    const font=()=>{ctx.font='700 '+fs+'px "Noto Sans Devanagari", system-ui, sans-serif'};
    font();
    const width=s=>ctx.measureText(s).width;
    const max=W*.85;
    const rows=[[]];
    for(const [i,w] of words.entries()){
      const row=rows.at(-1);
      if(row.length&&width([...row,i].map(k=>words[k]).join(' '))>max)rows.push([i]);
      else row.push(i);
    }
    const size=row=>row.reduce((sum,i)=>sum+width(words[i]),0)+(row.length-1)*width(' ');
    const widest=()=>Math.max(...rows.map(size));
    fs*=Math.min(1,max/Math.max(1,widest()),H*.135/((rows.length*1.35+.52)*fs));
    font();
    const h=(rows.length*1.35+.52)*fs,w=widest()+fs*.88;
    const y=H*(style.top?.135:H>W?(style.lowBand?.90:.807):.88);
    if(style.box!==false){
      ctx.fillStyle='rgba(12,20,33,.87)';
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect((W-w)/2,y-h/2,w,h,fs*.36);
      else ctx.rect((W-w)/2,y-h/2,w,h);
      ctx.fill();
    }
    ctx.textAlign='left';ctx.textBaseline='middle';
    for(const [j,row] of rows.entries()){
      let x=(W-size(row))/2;
      const cy=y+(j-(rows.length-1)/2)*fs*1.35;
      for(const i of row){
        ctx.fillStyle=i===active?'#ffdd65':style.color||'#fff';
        if(style.box===false){ctx.lineWidth=.1*fs;ctx.strokeStyle='#132337';ctx.strokeText(words[i],x,cy)}
        ctx.fillText(words[i],x,cy);
        x+=width(words[i])+width(' ');
      }
    }
    ctx.restore();
  }
  function drawSubtitle(ctx, text, W, H, vert, style = {}) {
    const s = (vert ? 0.03 : 0.045) * clamp(+style.size || 1, .7, 1.5), L = { text, color: style.color || '#fff', box: style.box };
    drawText(ctx, L, { x: W / 2, y: H * (style.top ? .14 : vert ? .8 : .88), s, alpha: 1 }, W, H);
  }
  function camOf(L, t) { // background camera: pan left/right + slow zoom
    const p = clamp((t - L.start) / Math.max(L.dur, 0.1), 0, 1), e = p * p * (3 - 2 * p);
    const pan = L.cam === 'lr' ? -1 + 2 * e : L.cam === 'rl' ? 1 - 2 * e : (L.pan || 0);
    return { pan, zoom: (L.zoom || 1) * (L.kenburns ? 1 + 0.08 * e : 1) };
  }

  // ---- per-scene camera: none | in (slow zoom in) | out | punch (quick zoom at start) | speaker (follows who talks) | pan (slide L→R)
  const CAMS = { speechClose:'🎙️ संवाद का क्लोज़-अप', follow:'🚶 पात्र के साथ चलें', track: '🎯 अपने कीफ़्रेम', none: '— कोई नहीं (वाइड शॉट)', ensemble: '👥 पूरे समूह को फ़्रेम में रखें', medium: '🧍 मीडियम शॉट (कैरेक्टर पास)', in: '🔍 धीरे ज़ूम-इन (पुश)', out: '🔭 ज़ूम-आउट (पुल बैक)', punch: '⚡ झटके से ज़ूम (ड्रामा)', speaker: '🗣️ बोलने वाले पर ज़ूम (क्लोज़-अप)', dialogue: '🎬 डायलॉग मोड (बोलने वाले पर कट)', pan: '↔️ पैन (बाएँ→दाएँ)', panr: '↔️ पैन (दाएँ→बाएँ)', drift: '🌊 हल्का बहाव (ड्रिफ़्ट)', shake: '📳 झटका / भूकंप' };
  // ---- transitions between scenes (drawn in canvas → same in editor and server MP4)
  const TRANS = { none: '— सीधा कट', fade: '⚫ काले से फ़ेड', dissolve: '🌫️ डिज़ॉल्व', wipe: '➡️ वाइप', slide: '⏩ स्लाइड', zoom: '🔍 ज़ूम', whip: '💨 व्हिप पैन', circle: '⭕ गोल (आइरिस)' };
  const ease = p => { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); };
  // One stable shot across entrances and cuts. Linear, smooth and held
  // position keys never leave the envelope of their endpoints. Use the
  // canvas aspect ratio: scales are fractions of height, x is in widths.
  function visitPath(layer,start,end,include){
    const keys=layer.keys;
    if(!keys?.length||end<start)return;
    if(keys.length===1){include(keys[0]);return;}
    const a=start-layer.start,b=end-layer.start;
    for(const k of keys)if(k.t>=a&&k.t<=b)include(k);
    include(interpKeys(keys,a));include(interpKeys(keys,b));
  }
  function groupFrame(scene,W,H,limit){
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    const protect=scene.cam?.frameProps===true;
    const add=(x,y,side,up,down)=>{
      if(![x,y,side,up,down].every(Number.isFinite))return;
      left=Math.min(left,x-side);right=Math.max(right,x+side);
      top=Math.min(top,y-up);bottom=Math.max(bottom,y+down);
    };
    for(const l of scene.layers){
      if(l.hidden||!l.keys?.length||l.dur<=0||l.start>=scene.dur||l.start+l.dur<=0)continue;
      const start=Math.max(0,l.start),end=Math.min(scene.dur,l.start+l.dur);
      if(l.kind==='char'){
        visitPath(l,start,end,k=>{
          if(k.s>0)add(k.x,k.y,(protect ? .48 : .38)*k.s*H/W,(protect?1.27:1.16)*k.s,.06*k.s);
        });
      }else if(protect&&l.kind==='prop'){
        // Position and size may be keyed independently on different tracks.
        // Bound the largest size along the carrier path, including clip cuts.
        let scale=0;
        visitPath(l,start,end,k=>{if(Number.isFinite(k.s))scale=Math.max(scale,k.s)});
        const box=propBox(l),half=box.w/2,high=box.h+.08;
        const anim=(!l.anim||l.anim==='auto')?PROPS()?.LIB[l.prop]?.anim:l.anim;
        const spin=anim==='spin',rotated=!!l.rot||spin||['walk','run'].includes(l.action)||l.cues?.length;
        const extent=spin ? .5+Math.hypot(half,Math.max(.5,high-.5)):Math.hypot(half,high);
        const size=scale*1.04;
        const side=(rotated?extent:half+.05*high+.04)*size*H/W;
        const up=(rotated?extent:high)*size,down=(rotated?extent:.08+.06*box.w)*size;
        const anchor=l.follow?.layer&&scene.layers.find(a=>a.id===l.follow.layer);
        if(!anchor){
          const lift=(l.action==='jump'||l.cues?.length) ? .12 : l.action==='run' ? .03 : l.action==='walk' ? .018 : 0;
          visitPath(l,start,end,k=>add(k.x,k.y,side+.004,up+lift,down));
          continue;
        }
        const dx=Number.isFinite(+l.follow.dx)?+l.follow.dx:0;
        const dy=Number.isFinite(+l.follow.dy)?+l.follow.dy:0;
        const carry=k=>add(k.x+dx,k.y+dy,side,up,down);
        if(anchor.trackRoot&&anchor.kind==='char'){
          for(const part of scene.layers)if(part.kind==='char'&&!part.hidden&&part.trackRoot===anchor.trackRoot)
            visitPath(part,Math.max(start,part.start),Math.min(end,part.start+part.dur),carry);
          // trackAt holds an endpoint over gaps or beyond the last slice.
          for(const t of [start,end]){
            const pos=followPos(scene,l,t,1,1);
            if(pos)add(pos.x,pos.y,side,up,down);
          }
        }else if(anchor.keys?.length)visitPath(anchor,start,end,carry);
        else carry(interpKeys([],0));
      }
    }
    if(left===Infinity)return null;
    // Keep framing inside the source image even for off-stage walks.
    const z=Math.max(1,Math.min(limit,.94/(right-left),.84/(bottom-top)));
    return {z,x:(left+right)/2,y:(top+bottom)/2+.025/z};
  }
  function camAt(scene, t, W, H, getSpec) {
    const cm = scene.cam || {}, mode = cm.mode || 'none', Z = clamp(+cm.zoom || 1.3, 1, 2.5), d = Math.max(0.1, scene.dur || 1), p = t / d;
    let z = 1, fx = cm.x ?? 0.5, fy = cm.y ?? 0.55;
    if(mode==='speechClose'){
      // Fit from the current pose every time, including after a split or seek.
      // Do not lead the next speaker or leave early on a trailing syllable.
      const line=activeLine(scene,t),reaction=reactionAt(scene,t);
      // Store a framing override with the line so it follows timeline edits.
      // A deliberate listener cut retains priority and the scene's framing.
      const override=reaction?.cut ? null : line?.dialogueShot;
      if(override==='wide')return null;
      const shot=['face','bust','hands'].includes(override)?override:cm.speechShot;
      const actor=reaction?.cut ? reaction.target : line?.castId&&scene.layers.find(l=>
        l.kind==='char'&&l.castId===line.castId&&isActive(l,t)&&l.keys?.length);
      if(actor?.keys?.length&&W>0&&H>0){
        const {x,y,s}=interpKeys(actor.keys,t-actor.start);
        if([x,y,s].every(Number.isFinite)&&s>0){
          // Dimensions are fractions of actor height. Allow more horizontal
          // room on vertical canvases when a gesture is important.
          const hands=shot==='hands';
          const bust=shot==='bust';
          const size=hands ? .85 : bust ? 1.08 : 1.45;
          const span=hands ? 1.12 : bust ? .52 : .38;
          z=clamp(Math.min(size,.94*W/(H*span))/s,1,4.5);
          fx=x;
          fy=y-s*(hands ? .59 : bust ? .76 : .79);
        }
      }
    }else if(mode==='ensemble'){
      const box=groupFrame(scene,W,H,Z);
      if(box){z=box.z;fx=box.x;fy=box.y;}
    }else if(mode==='follow'){
      const actors=scene.layers.filter(l=>l.kind==='char'&&isActive(l,t)&&l.keys?.length);
      const tracked=cm.target&&trackAt(scene,cm.target,t);
      const actor=actors.find(l=>l===tracked)||actors.find(l=>l.action==='walk'||l.action==='run')||actors[0];
      if(actor){
        const local=t-actor.start,pos=interpKeys(actor.keys,local);
        // Symmetric look-ahead keeps seeking, offline rendering and playback identical.
        const path=motionPath(scene,actor),u=t-path.start;
        const ahead=interpKeys(path.keys,u+.42),behind=interpKeys(path.keys,u-.42);
        z=Math.min(Z,Math.max(1,.82/Math.max(.05,pos.s)));
        fx=pos.x+clamp((ahead.x-behind.x)*.62,-.06,.06);
        // Leave room below the shoes for captions in newly staged takes.
        fy=Number.isFinite(cm.footLine)?pos.y-(clamp(cm.footLine,.6,.94)-.5)/z:pos.y-.46*pos.s;
      }
    } else if (mode === 'track' && cm.keys?.length) {
      const key = interpKeys(cm.keys, t);
      z = clamp(key.s, 1, 2.5); fx = key.x; fy = key.y;
    } else if (mode === 'in') z = 1 + (Z - 1) * ease(p);
    else if (mode === 'out') z = Z - (Z - 1) * ease(p);
    else if (mode === 'punch') z = 1 + (Z - 1) * ease(t / 0.35);
    else if (mode === 'pan') { z = Z; fx = 0.3 + 0.4 * ease(p); }
    else if (mode === 'panr') { z = Z; fx = 0.7 - 0.4 * ease(p); }
    else if (mode === 'drift') { z = 1 + (Z - 1) * 0.6; fx = 0.5 + 0.08 * Math.sin(t * 0.5); fy = 0.55 + 0.04 * Math.sin(t * 0.37 + 1); }
    else if (mode === 'medium') { const cs = scene.layers.filter(x => x.kind === 'char' && isActive(x, t)); z = Z; if (cs.length) { const xs = cs.map(x => interpKeys(x.keys, t - x.start).x); fx = (Math.min(...xs) + Math.max(...xs)) / 2; fy = 0.6; } }
    else if(mode==='dialogue'&&cm.portrait&&H>W){
      // Frame from the current line, even after the user moves a voice clip.
      const lines=(scene.lines||[]).filter(l=>l.castId&&l.dur>0).sort((a,b)=>a.start-b.start);
      const line=lines.find(l=>t>=l.start&&t<l.start+l.dur)||
        lines.filter(l=>t>=l.start+l.dur&&t<l.start+l.dur+.35).at(-1);
      const actor=line&&scene.layers.find(l=>l.kind==='char'&&l.castId===line.castId&&isActive(l,t)&&l.keys?.length);
      // A short establishing shot over the first syllables hides labial
      // closures. Start close if there is too little recorded lead-in.
      // Evaluate current cues, never cache the cut across timing edits.
      const speech=actor?.humanMotion&&cm.voiceFrame&&line.audioId&&line.lip?.length;
      let intro=line?Math.min(1.12,line.dur*.32):0;
      if(speech&&line===lines[0]){
        const word=wordTrack(line)?.[0]?.t;
        const cue=line.lip.find(k=>k[1]&&k[1]!=='X')?.[0];
        const onset=Math.min(word??Infinity,cue??Infinity);
        if(Number.isFinite(onset)){
          const lead=onset+clamp((+actor.lipOffset||0)/1000,-1,1)-.16;
          intro=lead<.55?0:Math.min(lead,intro);
        }
      }
      // Show both actors across a long silent beat, never across speech.
      // Remain on the speaker if there is no visible listener, the
      // viseme offset is large, or the editor has keyed a mouth pose.
      const u=line?t-line.start:0;
      const twoShot=speech&&Math.abs(+actor.lipOffset||0)<=100&&
        !line.lipKeys?.length&&line.gestureStyle!=='manual'&&
        scene.layers.some(l=>l.kind==='char'&&l.castId!==actor.castId&&isActive(l,t))&&
        phrasing(line).pauses.some(([a,b])=>b-a>=.96&&a>=.65&&line.dur-b>=.55&&
          u>=a+.12&&u<b-.16&&!wordTrack(line)?.some(r=>r.t<b-.16&&r.t+r.d>a+.12));
      if(actor&&!twoShot&&(line!==lines[0]||t>=line.start+intro)){
        const pos=interpKeys(actor.keys,t-actor.start);
        z=Math.min(Z+.045*ease((t-line.start)/line.dur),Math.max(1,.75/Math.max(.05,pos.s)),2.5);
        fx=pos.x+(pos.x<.5?.012:-.012);
        fy=pos.y-(cm.humanFrame ? .236 : .195)/z;
      }
    }
    else if (mode === 'dialogue') { // hard cut to whoever speaks; wide between lines
      const ln = (scene.lines || []).find(l => l.castId && t >= l.start - 0.1 && t < l.start + l.dur + 0.2);
      const L = ln && scene.layers.find(x => x.kind === 'char' && x.castId === ln.castId && isActive(x, t));
      if (L) { const st = interpKeys(L.keys, t - L.start); z = Z; fx = st.x; fy = Math.max(0.3, st.y - st.s * 0.55); }
    }
    else if (mode === 'speaker') {
      const ln = (scene.lines || []).find(l => l.castId && t >= l.start - 0.35 && t < l.start + l.dur + 0.35);
      const L = ln && scene.layers.find(x => x.kind === 'char' && x.castId === ln.castId && isActive(x, t));
      if (ln && L) { const k = Math.min(ease((t - ln.start + 0.35) / 0.45), ease((ln.start + ln.dur + 0.35 - t) / 0.45)); const st = interpKeys(L.keys, t - L.start); z = 1 + (Z - 1) * k; fx = 0.5 + (st.x - 0.5) * k; fy = 0.5 + (Math.max(0.3, st.y - st.s * 0.55) - 0.5) * k; }
    }
    const reaction=reactionAt(scene,t);
    if(reaction?.cut&&mode!=='ensemble'&&mode!=='speechClose'){
      const l=reaction.target,k=interpKeys(l.keys,t-l.start);
      z=clamp(1.42/Math.max(.1,k.s),1.25,2.46)+.035*ease(reaction.progress);
      fx=k.x;fy=k.y-.65*k.s;
    }
    const shake = mode === 'ensemble' || mode === 'speechClose' ? 0 : mode === 'shake' ? (cm.shake ?? 0.6) : (+cm.shake || 0);
    if (shake > 0) { z = Math.max(z, 1 + 0.04 * shake + 0.02); }
    if (z <= 1.0001) return null;
    let tx = clamp(W / 2 - fx * W * z, W - W * z, 0), ty = clamp(H / 2 - fy * H * z, H - H * z, 0);
    if (shake > 0) { const a = shake * W * 0.012; tx = clamp(tx + a * (Math.sin(t * 37) + Math.sin(t * 23.3)) / 2, W - W * z, 0); ty = clamp(ty + a * (Math.sin(t * 31.7 + 1) + Math.sin(t * 19.1)) / 2, H - H * z, 0); }
    return { z, tx, ty };
  }

  // getImg(layer) -> HTMLImageElement/ImageBitmap or null ; getName(layer) -> label for placeholders ; getSpec(layer) -> vector character spec or null
  // 🎨 आर्ट लुक: whole-frame grading with plain canvas blend modes (same in browser preview, WebM and server MP4)
  const LOOKS = { '': '🎬 सामान्य', watercolor: '🎨 जलरंग (वॉटरकलर)', anime: '✨ एनीमे चमक', sketch: '✏️ व्हाइटबोर्ड / स्केच', vintage: '📜 पुरानी फ़िल्म', comic: '💥 कॉमिक पॉप' };
  function grain(ctx, W, H, n, col, seed) { ctx.fillStyle = col; const s = Math.max(1, Math.round(W / 640)); for (let i = 0; i < n; i++) ctx.fillRect(hash(i + seed) * W, hash(i * 1.7 + seed + 3) * H, s, s); }
  function applyLook(ctx, look, W, H, t) {
    if (!look || !LOOKS[look]) return false;
    ctx.save();
    if (look === 'watercolor') {
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = '#fff3e0'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(255,250,240,0.22)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'multiply'; for (let i = 0; i < 9; i++) { const cx = hash(i + 11) * W, cy = hash(i + 23) * H, r = Math.max(W, H) * (0.15 + hash(i + 5) * 0.2), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(230,200,170,0.18)'); g.addColorStop(1, 'rgba(230,200,170,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      ctx.globalCompositeOperation = 'source-over'; grain(ctx, W, H, Math.round(W * H / 2600), 'rgba(120,90,60,0.10)', 7);
    } else if (look === 'anime') {
      ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = 'rgba(120,120,140,0.35)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'screen'; const g = ctx.createLinearGradient(0, 0, 0, H * 0.6); g.addColorStop(0, 'rgba(255,240,250,0.28)'); g.addColorStop(1, 'rgba(255,240,250,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(80,140,255,0.25)'; ctx.fillRect(0, 0, W, H);
    } else if (look === 'sketch') {
      ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(150,150,150,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = 'rgba(90,90,100,0.10)'; ctx.lineWidth = Math.max(1, W / 1200); ctx.beginPath(); for (let i = 0; i < 70; i++) { const x = hash(i + 2) * W, y = hash(i + 9) * H, l = W * 0.05; ctx.moveTo(x, y); ctx.lineTo(x + l, y - l * 0.6); } ctx.stroke();
    } else if (look === 'vintage') {
      ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,0.7)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(170,120,60,0.35)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over'; const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(30,15,0,0)'); v.addColorStop(1, 'rgba(30,15,0,0.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      grain(ctx, W, H, Math.round(W * H / 3000), 'rgba(40,25,10,0.18)', Math.floor(t * 12) * 97);
    } else if (look === 'comic') {
      ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = 'rgba(128,128,128,0.5)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(0,0,0,0.12)'; const d = Math.max(4, Math.round(W / 220)); for (let y = 0; y < H; y += d * 2) for (let x = (y / d) % 2 ? d : 0; x < W; x += d * 2) ctx.fillRect(x, y, d * 0.6, d * 0.6);
    }
    ctx.restore(); return true;
  }
  // Scene artwork is transformed by the camera. Overlay text stays in viewport space.
  function screenBox(box,L,cam){
    if(!cam||L.kind==='text')return box;
    return {x:box.x*cam.z+cam.tx,y:box.y*cam.z+cam.ty,w:box.w*cam.z,h:box.h*cam.z};
  }
  function drawScene(ctx, scene, t, opt) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.save(); ctx.clearRect(0, 0, W, H); if (!opt.transparent) {ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);}
    const cam = camAt(scene, t, W, H), style = scene.charStyle || opt.charStyle || '';
    if (cam) { ctx.save(); ctx.translate(cam.tx, cam.ty); ctx.scale(cam.z, cam.z); }
    let camOn = !!cam;
    // A face preview isolates the drawing, not the acting context.
    // Keep original scene positions for partner gaze and stride calculations.
    const focus=opt.actorPreview;
    const order = focus ? [focus.actor] : cam ? [...scene.layers.filter(l => l.kind !== 'text'), ...scene.layers.filter(l => l.kind === 'text')] : scene.layers;
    for (const L of order) {
      if (!isActive(L, t)) continue;
      if (camOn && L.kind === 'text') { ctx.restore(); camOn = false; }
      if (L.kind === 'bg') {
        const img = opt.getImg(L), a = fadeAlpha(L, t);
        ctx.save(); ctx.globalAlpha = a;
        if (img) { // cover
          const iw = img.width, ih = img.height, sc = Math.max(W / iw, H / ih) * (L.zoom || 1);
          const z = L.kenburns ? 1 + 0.06 * ((t - L.start) / Math.max(L.dur, 0.1)) : 1;
          const dw = iw * sc * z, dh = ih * sc * z; ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
        } else if (BG()) BG().draw(ctx, L.proc || 'village', W, H, t, L.tod ? Object.assign(camOf(L, t), { tod: L.tod }) : camOf(L, t));
        else drawProc(ctx, L.proc || 'village', W, H, t);
        ctx.restore(); continue;
      }
      if (L.kind === 'prop') { // vector prop from props.js — same drawing in editor, WebM and server MP4
        const st = propState(scene, L, t, W, H);
        if (PROPS()) PROPS().draw(ctx, L.prop, st.x, st.y, st.h, { flip: L.flip, alpha: st.alpha, rot: (L.rot || 0) + st.rot * 57.3, t: t - L.start + (Number.isFinite(L.animOrigin)?L.animOrigin:0), anim: L.anim, H, seed: Number.isFinite(L.animSeed)?L.animSeed:(L.id || '').length, col: L.col, text: L.text });
        continue;
      }
      if (L.kind === 'photo') { // 📸 photo puppet: 2.5D depth, head turn/nod, breathing, blink, lip-sync (photo.js)
        const img = opt.getImg(L);
        if (img && PHOTO()) {
          const st = layerState(L, t, W, H, img.width / img.height, true), ts = talkState(scene, L, t);
          PHOTO().draw(ctx, img, L, st, { lt: t - L.start, talking: ts.talking, visAt: tt => { const s2 = talkState(scene, L, tt + L.start); return s2.talking ? s2.vis : 'X'; } });
        }
        continue;
      }
      const spec = L.kind === 'char' && opt.getSpec ? opt.getSpec(L) : null;
      if (spec && PUP()) {
        const st = layerState(focus?.portrait||L, t, W, H, 0.5, true), ts = talkState(scene, L, t);
        const cue = cueAt(L, t - L.start), action = cue?.action || L.action || 'idle';
        const act = ts.talking && !L.autoGesture && action === 'idle' ? 'talk' : action;
        const baseYaw = Number.isFinite(+L.yaw) ? +L.yaw : spec.kind === 'human' ? 19 : 54;
        const yaw = baseYaw + (L.spin ? 360 : Number.isFinite(+L.yawTo) ? L.yawTo-baseYaw : 0) * clamp((t-L.start)/Math.max(.01,L.dur),0,1);
        const view=sampleView(L,t-L.start,yaw);
        const joints=Motion().sample(L,t-L.start);
        const reaction=reactionAt(scene,t);
        // Carry the listening face across a step without overwriting the leg
        // solver or authored keys. Head and gaze follow the conversation clock.
        const trackFace=L.partnerLook&&L.humanMotion&&spec.acc?.premium3dId&&L.listen!==false&&
          !ts.line&&L.eyeAct!==false&&L.autoGesture&&activeLine(scene,t)?.gestureStyle!=='manual';
        const walkingListener=trackFace&&action==='walk';
        const responding=!ts.talking&&reaction?.target===L&&L.listen!==false&&(action==='idle'||walkingListener);
        const follow=responding&&L.humanMotion&&spec.acc?.premium3dId&&L.autoGesture;
        if(responding&&!follow)reactPose(joints,reaction);
        if(action==="idle"||action==="talk"||walkingListener){
          const automatic={...joints};
          expressiveJoints(scene,L,ts,t,view.yaw,automatic,
            ['tara_v1','kesar_v1','sheru_v1','moti_v1'].includes(spec.preset));
          if(follow){
            const pose={};
            reactPose(pose,reaction,automatic);
            for(const [key,value] of Object.entries(pose)){
              if(joints[key]==null&&(key!=='blink'||L.eyeAct!==false))automatic[key]=value;
            }
          }
          // A walk may end halfway through a spoken line. Ease into its
          // gesture from the resting rig, preserving hand-keyed tracks.
          const blend=cue?ease((t-L.start-cue.t)/.38):1;
          for(const [joint,value] of Object.entries(automatic)){
            if(joints[joint]!=null)continue;
            if(trackFace&&['turn','headPitch','tilt','browLift','gaze','blink'].includes(joint)){
              joints[joint]=value;
              continue;
            }
            if(walkingListener)continue;
            const rest=joint.endsWith('arm')?8:joint.endsWith('bend')?10:0;
            joints[joint]=lerp(rest,value,blend);
          }
        }
        if(action==='walk'&&L.walkDialogue&&L.autoGesture&&ts.line&&ts.line.gestureStyle!=='manual'){
          // Only the head follows speech here. Keep the walking arm swing and keyed poses.
          const performance={};
          expressiveJoints(scene,L,ts,t,view.yaw,performance);
          const local=t-L.start,stop=(L.cues||[]).find(k=>k.t>local&&k.action==='idle')?.t??L.dur;
          const p=t-ts.line.start-(+L.lipOffset||0)/1000;
          const env=ease(local/.32)*ease((stop-local)/.35)*ease(p/.34)*ease((ts.line.dur-p)/.36);
          // Release eye contact before the head turns and find the listener
          // again just ahead of the next phrase. Preserve all authored channels.
          let look=0,turnAway=0;
          if(L.eyeAct!==false&&ts.line.lip?.length){
            for(const [a,b] of phrasing(ts.line).pauses){
              look=Math.max(look,ease((p-a+.06)/.14)*ease((b-p-.12)/.16));
              turnAway=Math.max(turnAway,ease((p-a-.035)/.23)*ease((b-p+.05)/.25));
            }
          }
          for(const key of ['browLift','gaze','headPitch','tilt','turn']){
            if(performance[key]==null||joints[key]!=null)continue;
            const glance=key==='turn'?clamp(-view.yaw*.28,-15,15)*(1-.75*turnAway):
              key==='gaze'?Math.sign(view.yaw)*25*look:key==='headPitch'?-4.2*turnAway:0;
            joints[key]=env*(performance[key]*.78+glance);
          }
        }
        if(spec.acc?.premium3dId||['tara_v1','sheru_v1','moti_v1','kesar_v1'].includes(spec.preset))
          dialoguePose(L,ts.line,t,joints,action);
        if(spec.acc?.premium3dId&&L.humanMotion&&activeLine(scene,t)?.gestureStyle!=='manual')
          verticalLook(L,ts.line,reaction,t,joints);
        if(spec.acc?.premium3dId){
          blinkPose(ts.line,L,t,joints);
          partnerLook(scene,L,t,view.yaw,joints);
          wordHead(ts.line,L,t,joints);
          glancePose(scene,ts.line,L,t,joints,view.yaw,W/H);
          propAccent(scene,ts.line,L,t,joints);
        }
        const art={},vis=ts.vis||PUP().procViseme(t-L.start,2),shape=L.smoothLip===false?(PUP().KIT.MOUTH[vis]||PUP().KIT.MOUTH.X):smoothMouth(scene,L,t,ts,art);
        const mouth=[joints.jaw!=null?joints.jaw*.006:shape[0]*clamp(L.lipPower??1,0,1.6),shape[1],shape[2]];
        if(!ts.talking&&reaction?.target===L&&reaction.mood==='surprised'&&joints.jaw>0)mouth[2]=.72;
        if(spec.atlas && !L.useRig){
          const img=opt.getImg(L);
          let angle=yaw;
          if(!L.spin && L.angles?.length)for(const k of L.angles)if(k.t<=t-L.start)angle=k.yaw;
          if(img)Palace().draw(ctx,img,spec.atlas,st.x,st.y,st.h,angle,L.flip,st.alpha,!opt.transparent,{mouth:ts.talking||joints.jaw!=null?mouth:null,blink:PUP().blinkAt(t,3)});
          continue;
        }
        const path=(action==='walk'||action==='run')?motionPath(scene,L):L;
        const phaseTime=t-path.start,begin=cueAt(path,phaseTime)?.t||0;
        const end=(path.cues||[]).find(k=>k.t>phaseTime+1e-7)?.t??path.dur;
        const {stride,travel,placement}=walkState(path,spec,action,phaseTime,begin,end,focus?.width||W,focus?.height||H);
        PUP().draw(ctx, spec, { humanMotion:L.humanMotion,speechDetail:L.speechDetail,gripMode:L.gripMode,travel,placement,lipTeeth:joints.jaw!=null?0:ts.manual&&vis==='G'?1:art.teeth||0,faceWeights:(spec.acc?.premium3dId&&L.humanMotion)||['sheru_v1','tara_v1','kesar_v1','moti_v1','deepu_v1'].includes(spec.preset)?faceWeights(scene,L,t):null,trunkSpeech:spec.preset==='golu_v1'?trunkSpeech(scene,L,t,ts):0,portraitMood:reaction?.target===L||ts.line?.endMood?actingFace(scene,L,t,ts,cue,reaction):null,eyeAct:L.autoGesture&&L.eyeAct!==false,stride,yaw:view.yaw,pitch:view.pitch,joints,mouth,...gripState(L,t-L.start),portrait:spec.atlas?opt.getImg(L):null, x: st.x, y: st.y, h: st.h, flip: L.flip, alpha: st.alpha, action: act, actDur: Math.max(0, end - begin), lt: phaseTime - begin + (L.phase || 0), expr: actingFace(scene,L,t,ts,cue,reaction), micro: opt.micro !== false && L.micro !== false, talking: ts.talking, vis: ts.talking ? ts.vis : 'X', seed: PUP().strHash(L.castId || L.id) % 97 + 1, style:L.useRig?'volume':style });
        continue;
      }
      const img = L.kind === 'text' ? null : opt.getImg(L);
      const ar = img ? img.width / img.height : 0.45;
      const st = layerState(L, t, W, H, ar);
      if (L.kind === 'text') { drawText(ctx, L, st, W, H); continue; }
      if (!img) { ctx.save(); ctx.globalAlpha = st.alpha; drawPlaceholder(ctx, st, opt.getName ? opt.getName(L) : L.name, L.flip); ctx.restore(); continue; }
      ctx.save(); ctx.globalAlpha = st.alpha; ctx.translate(st.x, st.y); ctx.rotate(st.rot); if (L.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, -st.w / 2, -st.h, st.w, st.h); ctx.restore();
    }

    if (camOn) ctx.restore();
    if(scene.fx?.butterfly&&!opt.transparent)Palace().butterfly(ctx,t,W,H);
    drawEffects(ctx, scene.fx, W, H, t);
    applyLook(ctx, scene.look || opt.look || '', W, H, t);
    if(opt.subtitles!==false){
      const ln=activeLine(scene,t);
      if(ln?.text&&ln.sub!==false){
        const phrase=scene.captionStyle?.phrases&&captionPhrase(ln,t);
        if(phrase)drawPhrase(ctx,phrase,W,H,scene.captionStyle);
        else drawSubtitle(ctx,spoken(ln.text),W,H,H>W,scene.captionStyle);
      }
    }
    if (opt.selected) {
      const L = scene.layers.find(l => l.id === opt.selected);
      if (L && L.kind !== 'bg' && isActive(L, t)) {
        const sp = L.kind === 'char' && opt.getSpec ? opt.getSpec(L) : null, pr = L.kind === 'prop' ? propBox(L) : null;
        const img = L.kind === 'text' || sp || pr ? null : opt.getImg(L), st = pr ? propState(scene, L, t, W, H) : layerState(L, t, W, H, img ? img.width / img.height : 0.45, !!sp);
        const b = screenBox(layerBox(L, st, ctx, pr || (sp && PUP().box(sp))),L,cam);
        ctx.strokeStyle = '#ffeb3b'; ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h); ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  // top-most hit at canvas point (px)
  function hitTest(ctx, scene, t, px, py, getImg, getSpec) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const cam=camAt(scene,t,W,H);
    const order=cam?[...scene.layers.filter(l=>l.kind!=='text'),...scene.layers.filter(l=>l.kind==='text')]:scene.layers;
    for (let i = order.length - 1; i >= 0; i--) {
      const L = order[i]; if (L.kind === 'bg' || L.locked || !isActive(L, t)) continue;
      const sp = L.kind === 'char' && getSpec ? getSpec(L) : null, pr = L.kind === 'prop' ? propBox(L) : null;
      const img = L.kind === 'text' || sp || pr ? null : getImg(L), st = pr ? propState(scene, L, t, W, H) : layerState(L, t, W, H, img ? img.width / img.height : 0.45, !!sp);
      const b = screenBox(layerBox(L, st, ctx, pr || (sp && PUP().box(sp))),L,cam);
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return L;
    }
    return null;
  }

  // Whole-timeline frame with scene transitions. scene.trans = {type, dur} = how THIS scene comes in (over the previous scene's last frame).
  // mk(W,H) → offscreen canvas (browser: document.createElement; node: createCanvas). Audio timing is unchanged.
  function transAt(scenes, starts, T) {
    const i=sceneIndexAt(starts,T);
    const sc = scenes[i], tr = sc.trans || {}, td = clamp(+tr.dur || 0.6, 0.1, 3), t = T - starts[i];
    if (i > 0 && tr.type && tr.type !== 'none' && t < td) return { i, t, type: tr.type, p: t / td };
    return { i, t, type: null, p: 1 };
  }
  let _off = {};
  function drawFrame(ctx, scenes, starts, T, opt, mk) {
    const W = ctx.canvas.width, H = ctx.canvas.height, a = transAt(scenes, starts, T), sc = scenes[a.i];
    const tIn = Math.min(a.t, sceneLength(sc) - 1e-3);
    if (!a.type || !mk) return drawScene(ctx, sc, tIn, opt);
    const prev = scenes[a.i - 1], key = W + 'x' + H;
    if (!_off[key]) _off = { [key]: [mk(W, H), mk(W, H)] };
    const [A, B] = _off[key], ax = A.getContext('2d'), bx = B.getContext('2d');
    drawScene(ax, prev, Math.max(0, sceneLength(prev) - 1e-3), opt); drawScene(bx, sc, tIn, opt);
    const p = ease(a.p);
    ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    switch (a.type) {
      case 'fade': if (p < 0.5) { ctx.globalAlpha = 1 - p * 2; ctx.drawImage(A, 0, 0); } else { ctx.globalAlpha = (p - 0.5) * 2; ctx.drawImage(B, 0, 0); } break;
      case 'wipe': ctx.drawImage(A, 0, 0); ctx.beginPath(); ctx.rect(0, 0, W * p, H); ctx.clip(); ctx.drawImage(B, 0, 0); break;
      case 'slide': ctx.drawImage(A, -W * p, 0); ctx.drawImage(B, W * (1 - p), 0); break;
      case 'whip': { const off = W * p; ctx.globalAlpha = 1; ctx.drawImage(A, -off, 0); ctx.drawImage(B, W - off, 0); const blur = Math.sin(Math.PI * p); if (blur > 0.05) { ctx.globalAlpha = 0.35 * blur; for (let k = 1; k <= 4; k++) { ctx.drawImage(A, -off - k * W * 0.03, 0); ctx.drawImage(B, W - off - k * W * 0.03, 0); } } break; }
      case 'zoom': { ctx.drawImage(A, 0, 0); const z = 0.6 + 0.4 * p; ctx.globalAlpha = p; ctx.drawImage(B, W * (1 - z) / 2, H * (1 - z) / 2, W * z, H * z); break; }
      case 'circle': ctx.drawImage(A, 0, 0); ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.hypot(W, H) / 2 * p, 0, 2 * Math.PI); ctx.clip(); ctx.drawImage(B, 0, 0); break;
      default: ctx.drawImage(A, 0, 0); ctx.globalAlpha = p; ctx.drawImage(B, 0, 0); // dissolve
    }
    ctx.restore();
  }
  function camFromScript(c) { c = String(c || '');
    if (/dialog|डायलॉग|कट/i.test(c)) return { mode: 'dialogue', zoom: 1.45 };
    if (/close|क्लोज़|क्लोज/i.test(c)) return { mode: 'speaker', zoom: 1.45 };
    if (/medium|मीडियम/i.test(c)) return { mode: 'medium', zoom: 1.25 };
    if (/shake|झटका|भूकंप/i.test(c)) return { mode: 'shake', zoom: 1.1, shake: 0.7 };
    if (/zoom.?out|ज़ूम.?आउट|pull/i.test(c)) return { mode: 'out', zoom: 1.25 };
    if (/zoom|ज़ूम|push/i.test(c)) return { mode: 'in', zoom: 1.25 };
    if (/pan|पैन/i.test(c)) return { mode: 'pan', zoom: 1.2 };
    if (/drift|बहाव/i.test(c)) return { mode: 'drift', zoom: 1.15 };
    return { mode: 'none', zoom: 1.3 }; }
  function captionFile(scenes, format = 'srt') {
    const vtt = format === 'vtt', rows = [];
    const pad = (n, w = 2) => String(n).padStart(w, '0');
    const stamp = ms => pad(Math.floor(ms / 3600000)) + ':' + pad(Math.floor(ms / 60000) % 60) + ':' +
      pad(Math.floor(ms / 1000) % 60) + (vtt ? '.' : ',') + pad(ms % 1000, 3);
    let offset = 0;
    for (const scene of scenes) {
      const length = sceneLength(scene);
      for (const l of [...(scene.lines || [])].sort((a,b) => a.start - b.start)) {
        const start = +l.start || 0;
        if(l.sub===false)continue;
        const phrases=scene.captionStyle?.phrases&&captionGroups(l);
        const cues=phrases||[{from:0,to:+l.dur||0,rows:[{w:spoken(l.text)}]}];
        for(const cue of cues){
          const a=Math.round((offset+Math.max(0,start+cue.from))*1000);
          const b=Math.round((offset+Math.min(length,start+cue.to))*1000);
          const text=cue.rows.map(r=>r.w).join(' ').replace(/\s+/g,' ').trim();
          if(!text||b<=a)continue;
          const safe=text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
          rows.push((rows.length+1)+'\n'+stamp(a)+' --> '+stamp(b)+'\n'+safe);
        }
      }
      offset += length;
    }
    return rows.length ? (vtt ? 'WEBVTT\n\n' : '') + rows.join('\n\n') + '\n' : '';
  }
  const R = { glanceWords,glanceRanges,setGlance,propWords,propAtWord,setPropWord,lipKeyAt,lipHold,setLipKey,captionPhrase,wordActions,markWord,wordFaces,faceAmount,setWordFace,blinkWords,blinkTime,setBlinkWord,dialoguePose,editGrip,gripState,wordTrack,estimateWords,phraseWords,moveWord,faceWeights,alignedHints,closureTimes,frictionTimes, reactionAt,actingFace,speechBeats,walkState,walkTravel,smoothMouth,expressiveJoints,MAX_PROJECT_SECONDS,timelineStarts,sceneIndexAt,timecode,realtimeFrame,sampleView,chapterAudioPlan,sceneWindow,validateProjectDuration,sliceProject,captionFile, cueAt, trackAt, followPos, propState, lineExpr, spoken, LOOKS, applyLook, propBox, CAMS, TRANS, transAt, drawFrame, camFromScript, camAt, activeLine, talkState, camOf, clamp, lerp, interpKeys, setKey, isActive, actionFx, fadeAlpha, layerState, layerBox, sceneLength, projectLength, locate, colorKey, procFor, drawScene, drawProc, hitTest, measureText };
  R.pauseEnds=pauseEnds;
  if (NODE) module.exports = R; else root.SVSRender = R;
})(this);
