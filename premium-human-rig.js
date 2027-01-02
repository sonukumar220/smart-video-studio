// Shared GLB human skin renderer, for normal Canvas2D timeline and PC render kit.
(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports,rad=Math.PI/180;
const roles=[{"id": "mohan", "name": "मोहन किसान", "type": "man", "hair": "turban", "costume": "kurta", "height": 1.78}, {"id": "gauri", "name": "गौरी ग्रामीण महिला", "type": "woman", "hair": "braid", "costume": "salwar", "height": 1.62}, {"id": "ramesh", "name": "रमेश दुकानदार", "type": "man", "hair": "side", "costume": "vest", "height": 1.69}, {"id": "radha", "name": "राधा शिक्षिका", "type": "woman", "hair": "bun", "costume": "dress", "height": 1.69}, {"id": "chandan", "name": "चंदन विद्यार्थी", "type": "boy", "hair": "short", "costume": "school", "height": 1.38}, {"id": "kiran", "name": "किरण छात्रा", "type": "girl", "hair": "twintail", "costume": "school", "height": 1.34}, {"id": "dada", "name": "दयालु दादाजी", "type": "elder", "hair": "bald", "costume": "kurta", "height": 1.66}, {"id": "dadi", "name": "दयालु दादीजी", "type": "elderwoman", "hair": "bun", "costume": "dress", "height": 1.57}, {"id": "raja", "name": "राजा वीरेंद्र", "type": "man", "hair": "crown", "costume": "royal", "height": 1.86}, {"id": "rani", "name": "रानी देविका", "type": "woman", "hair": "crown", "costume": "royal", "height": 1.72}, {"id": "yuva", "name": "युवा राजकुमार", "type": "man", "hair": "side", "costume": "royal", "height": 1.79}, {"id": "rajakumari", "name": "राजकुमारी तारा", "type": "woman", "hair": "braid", "costume": "royal", "height": 1.66}, {"id": "vaidya", "name": "गाँव की वैद्या", "type": "woman", "hair": "bun", "costume": "salwar", "height": 1.68}, {"id": "doctor", "name": "डॉक्टर अर्जुन", "type": "man", "hair": "short", "costume": "coat", "height": 1.8}, {"id": "teacher", "name": "मास्टर दिनेश", "type": "man", "hair": "side", "costume": "shirt", "height": 1.76}, {"id": "craft", "name": "शिल्पकार भोलू", "type": "man", "hair": "turban", "costume": "apron", "height": 1.7}, {"id": "musician", "name": "सुरों की मीरा", "type": "woman", "hair": "braid", "costume": "salwar", "height": 1.64}, {"id": "sage", "name": "वन के ऋषि", "type": "elder", "hair": "long", "costume": "robe", "height": 1.81}, {"id": "guard", "name": "महल का रक्षक", "type": "man", "hair": "turban", "costume": "royal", "height": 1.92}, {"id": "mystic", "name": "रहस्य कथा की जादूगरनी", "type": "woman", "hair": "long", "costume": "robe", "height": 1.76}];
const fabrics=['#8b3c27','#295c75','#367252','#9d2852','#554180','#b66a27','#38404e','#245e66','#af943b','#785337'];
const accents=['#e5cd8e','#f0e0c5','#dccaa2','#e7bf63','#c4b2df','#f0cf88','#8fb3cf','#a3d5be','#8d3532','#f0d9a1'];
const skins=['#f0c5a0','#dba071','#bd8159','#a46646','#835035'],hair=['#30231e','#2a2320','#4a352b','#201e20','#473831'];
const A=Array.from({length:20},()=>({})),I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];return o};
const Q=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const norm=q=>{const n=Math.hypot(...q)||1;return q.map(x=>x/n)},inv=q=>[-q[0],-q[1],-q[2],q[3]];
function qrot(axis,deg){const a=deg*rad/2,s=Math.sin(a);return [axis[0]*s,axis[1]*s,axis[2]*s,Math.cos(a)]}
function mtx(t=[0,0,0],q=[0,0,0,1],s=[1,1,1]){let [x,y,z,w]=q,xx=x*x,yy=y*y,zz=z*z;return [(1-2*(yy+zz))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(xx+zz))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(xx+yy))*s[2],0,...t,1]}
function decode(buffer){
 const dv=new DataView(buffer);if(dv.getUint32(0,true)!==0x46546c67)throw Error('GLB format');
 const n=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n))),start=28+n;
 const read=id=>{const a=g.accessors[id],v=g.bufferViews[a.bufferView],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],k={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type];if(!C||v.byteStride)throw Error('Unsupported GLB layout');return new C(buffer,start+(v.byteOffset||0)+(a.byteOffset||0),a.count*k)}
 const joints=g.skins[0].joints;const parents=new Map();g.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parents.set(c,i)));
 const ib=read(g.skins[0].inverseBindMatrices),bases=joints.map(i=>{const n=g.nodes[i];return {n:i,name:n.name,t:n.translation||[0,0,0],q:n.rotation||[0,0,0,1],s:n.scale||[1,1,1],parent:joints.indexOf(parents.get(i))}});
 const restQ=[];for(let i=0;i<bases.length;i++){const b=bases[i];restQ[i]=norm(b.parent<0?b.q:Q(restQ[b.parent],b.q))}
 let minY=Infinity,maxY=-Infinity;
 const groups=[];for(const m of g.meshes)for(const p of m.primitives){const a=p.attributes,pos=read(a.POSITION),normal=read(a.NORMAL),ji=read(a.JOINTS_0),w=read(a.WEIGHTS_0),tri=read(p.indices),mat=g.materials[p.material],rgb=mat.pbrMetallicRoughness.baseColorFactor.slice(0,3).map(c=>Math.round(255*Math.pow(c,1/2.2)));for(let k=1;k<pos.length;k+=3){minY=Math.min(minY,pos[k]);maxY=Math.max(maxY,pos[k])};let centerY=0;for(let z=1;z<pos.length;z+=3)centerY+=pos[z];centerY/=pos.length/3;groups.push({pos,normal,ji,w,tri,mat:mat.name,centerY,rgb,out:new Float32Array(pos.length*2)})}
 // Cache head-local eye coordinates once. The two tiny white meshes
 // are catchlights, so use the larger whites as the aperture reference.
 function extent(g,axis){
  let lo=Infinity,hi=-Infinity;
  for(let i=axis;i<g.pos.length;i+=3){lo=Math.min(lo,g.pos[i]);hi=Math.max(hi,g.pos[i])}
  return [(lo+hi)/2,(hi-lo)/2]
 }
 for(const g of groups){
  if((g.mat==='Lips'||g.mat==='Mouth')&&bases[g.ji[0]]?.name==='Jaw'){
   const [x,w]=extent(g,0),[y,h]=extent(g,1);
   if(w&&h){
    if(g.mat==='Lips')g.lipSpace={x,y,w,h};
    else g.cavity={x,y,w,h};
   }
  }
  if(!['EyeWhite','Iris','Pupil'].includes(g.mat))continue;
  const side=Math.sign(extent(g,0)[0]);
  const ref=groups.filter(t=>t.mat==='EyeWhite'&&Math.sign(extent(t,0)[0])===side)
    .sort((a,b)=>extent(b,1)[1]-extent(a,1)[1])[0];
  if(!ref)continue;
  const [x,w]=extent(ref,0),[y,h]=extent(ref,1);
  if(w&&h)g.eyeSpace={x,y,w,h,moves:g!==ref};
 }
 const clips={};for(const a of g.animations||[]){const tracks=[];let end=0,begin=Infinity;for(const c of a.channels){const i=joints.indexOf(c.target.node);if(i<0)continue;const s=a.samplers[c.sampler],time=read(s.input),val=read(s.output);begin=Math.min(begin,time[0]);end=Math.max(end,time.at(-1));tracks.push({i,path:c.target.path==='rotation'?'q':c.target.path==='translation'?'t':'s',time,val,n:val.length/time.length})}clips[a.name.toLowerCase()]={tracks,begin,end}}
 // Existing human GLBs have paired brow strips above the eyes. Never
 // move the hair cap, moustache or the forehead ornament with a brow.
 const eye=groups.find(g=>g.mat==='EyeWhite');
 if(eye){
  const brows=groups.filter(g=>g.mat==='Hair'&&g.centerY>eye.centerY&&g.centerY-eye.centerY<.07&&g.pos.length===108);
  if(brows.length===2)for(const g of brows){
   const x=g.pos.filter((_,k)=>k%3===0);
   g.browCenter=(Math.min(...x)+Math.max(...x))/2;
  }
 }
 // Shape the paired cheeks as part of the skinned face surface. Only
 // apply to the known head topology, preserving the original vertex data.
 const skinHead=groups.filter(g=>g.mat==='Skin'&&bases[g.ji[0]]?.name==='Head');
 const shell=skinHead.find(g=>g.pos.length===3561);
 const cheeks=skinHead.filter(g=>g.pos.length===1647&&shell&&g.centerY<shell.centerY-.02);
 if(shell&&cheeks.length===2&&groups.filter(g=>g.browCenter!=null).length===2){
   const span=(g,d)=>Math.max(...g.pos.filter((_,i)=>i%3===d));
   const rx=span(shell,0),ry=span(shell,1)-shell.centerY,rz=span(shell,2);
   for(const g of cheeks)g.cheekPatch=true;
   const p=shell.facePos=shell.pos.slice(),n=shell.faceNormal=shell.normal.slice();
   for(let i=0;i<p.length;i+=3){
     const x=p[i]/rx,y=(p[i+1]-shell.centerY)/ry,z=p[i+2]/rz;
     if(z<=0)continue;
     // Local smooth displacement and its gradient for continuous lighting.
     const dx=Math.abs(x)-.52,dy=y+.25;
     const cheek=.105*rz*Math.exp(-9*dx*dx-14*dy*dy)*z*z;
     const chin=.186*rz*Math.exp(-4*x*x-18*(y+.67)**2)*z*z;
     const dz=cheek+chin;
     const nz=n[i+2]/(1+2*dz/(rz*z));
     n[i]+=(18*dx*Math.sign(x)*cheek+8*x*chin)*nz/rx;n[i+1]+=(28*dy*cheek+36*(y+.67)*chin)*nz/ry;n[i+2]=nz;
     p[i+2]+=dz;
   }
   for(const g of groups.filter(g=>g.browCenter!=null)){
     g.forehead={rx,ry,rz,cy:shell.centerY};
     const b=g.facePos=g.pos.slice();
     for(let i=0;i<b.length;i+=3){
       const f=Math.abs(b[i])/rx;
       b[i+1]=g.centerY+(b[i+1]-g.centerY)*(.74-.42*f)-.13*(g.centerY-shell.centerY);
       b[i+2]=(b[i+2]-rz*(1.045-.35*f*f))*.56;
     }
   }
 }
 // Record the middle ring of each finger and the matching tip mesh.
 // The proximal joint still comes from the GLB skeleton.
 for(const g of groups){
  if(g.pos.length!==90||!/^Hand[LR]$/.test(bases[g.ji[0]]?.name))continue;
  const bone=g.ji[40],name=bases[bone]?.name;
  if(!/^(Index|Middle|Ring|Little)[LR]$/.test(name)||g.ji[80]!==bone)continue;
  const ring=g.pos.slice(30,60);
  const center=k=>ring.reduce((sum,x,i)=>sum+(i%3===k?x:0),0)/10;
  const hinge={side:name.at(-1),y:center(1),z:center(2),name};
  g.hinge={...hinge,from:20};
  for(const tip of groups)if(tip.ji[0]===bone)tip.hinge={...hinge,from:0};
 }
 return {groups,bases,ib,restQ,clips,minY,maxY}
}
function baseFor(id){if(!Number.isInteger(+id)||id<1||id>2000)throw Error('3D पात्र क्रमांक 1–2000');return Math.floor((id-1)/100)}
function label(id){return roles[baseFor(id)].name+' 3D '+String(id).padStart(4,'0')}
function rigFor(id,P){let role=roles[baseFor(id)];return {name:label(id),rig:P.normalize({...P.autoSpec(role.name,''),kind:'human',body:['boy','girl'].includes(role.type)?'child':'man',fem:['woman','girl','elderwoman'].includes(role.type),style:'volume',acc:{premium3dId:+id}})}}
function load(id){const i=baseFor(id),a=A[i];if(a.model)return Promise.resolve(a.model);if(!a.pending)a.pending=fetch('premium3d-'+roles[i].id+'.glb').then(r=>{if(!r.ok)throw Error('3D model load failed');return r.arrayBuffer()}).then(b=>a.model=decode(b)).finally(()=>a.pending=null);return a.pending}
function get(id){const i=baseFor(id),a=A[i];if(!a.model&&node){const f=require('fs').readFileSync(require('path').join(__dirname,'premium3d-'+roles[i].id+'.glb'));a.model=decode(f.buffer.slice(f.byteOffset,f.byteOffset+f.length))}return a.model}
function sample(track,t){let {time,val,n}=track,i=0;while(i+1<time.length&&time[i+1]<=t)i++;let j=Math.min(i+1,time.length-1),u=Math.max(0,Math.min(1,(t-time[i])/(time[j]-time[i]||1))),p=Array.from(val.subarray(i*n,(i+1)*n)),q=Array.from(val.subarray(j*n,(j+1)*n));if(n===4&&p.reduce((s,x,i)=>s+x*q[i],0)<0)q=q.map(x=>-x);let v=p.map((x,i)=>x+(q[i]-x)*u);return n===4?norm(v):v}
// Recover the bind-space joint centre from its rigid inverse bind matrix.
function pivot(m,name){
 const i=m.bases.findIndex(b=>b.name===name)*16,b=m.ib;
 return [0,4,8].map(k=>-b[i+k]*b[i+12]-b[i+k+1]*b[i+13]-b[i+k+2]*b[i+14]);
}
// Ankle rotation moves the lowest point of the sole. Solve the offset from
// the actual shoe vertices before solving the hip and knee, on every seek.
function soleOffset(m,side,foot,angle){
 if(!angle)return 0;
 const c=Math.cos(angle),s=Math.sin(angle);
 let flat=Infinity,rolled=Infinity;
 for(const g of m.groups){
  if(g.mat!=='Shoes'||m.bases[g.ji[0]].name!=='Foot'+side)continue;
  for(let k=0;k<g.pos.length;k+=3){
   const y=g.pos[k+1]-foot[1],z=g.pos[k+2]-foot[2];
   flat=Math.min(flat,y);
   rolled=Math.min(rolled,y*c-z*s);
  }
 }
 return Number.isFinite(flat)?flat-rolled:0;
}
function footfall(m,st,id){
 const path=st.placement;
 if(st.action==='walk'&&path?.hold)return {joints:{},lower:0};
 if(st.action!=='walk'||!path||!Number.isFinite(path.projection))return null;
 const V=node?require('./volume.js'):root.SVSVolume;
 const build=(id-1)%10>=5,sz=build?1.055:.975;
 const step=V?.plant?.(path,path.projection*sz/1.015);
 if(!step)return null;
 // Resolve shallow-view travel into forward and lateral components.
 // A pure profile uses only the forward solver. A front view side-steps.
 const view=(st.yaw||0)*rad,front=Math.sin(view),across=Math.cos(view);
 const sideWalk=path.lateral&&Math.abs(front)<.55;
 const forward=sideWalk?Math.abs(front)/.55:1;
 const cross=sideWalk?(path.lateral*path.projection-front*step.sign*forward)*sz/((build?1.065:.96)*across):0;
 const lead=cross<0?-1:1;
 const j=st.joints||{},legs=[],unit=(m.maxY-m.minY)/105;
 let lower=0;
 for(const s of ['L','R']){
  const d=s==='L'?1:-1;
  if(['hip','hipOut','knee','ankle'].some(k=>j[s+k]!=null)||
     ['Thigh','Shin','Foot'].some(k=>st.boneOverride?.[k+s]))continue;
  const hip=pivot(m,'Thigh'+s),knee=pivot(m,'Shin'+s),foot=pivot(m,'Foot'+s);
  const a=hip[1]-knee[1],b=knee[1]-foot[1];
  const swing=d===step.side*lead;
  // Bring the lifted foot toward the centre line, preserving both landings.
  // Keep side steps and keyed legs on their existing trajectories.
  const inward=swing&&path.narrowSwing===true&&!path.lateral
    ? step.arc*step.amount : 0;
  const reach=step.reach+(step.stance-step.reach)*.2*inward*(1-step.arc);
  const travel=unit*(swing?reach:step.stance);
  const z=travel*forward;
  const dx=travel*step.sign*cross-d*2.25*unit*inward,restX=foot[0]-hip[0];
  const extra=dx*(2*restX+dx);
  // Ease into toe-off, cross neutral in mid-swing and lead with the heel.
  const u=step.u,early=u<.52;
  const phase=early?u/.52:(u-.52)/.48;
  const pitch=swing?(early?14:-8)*forward*step.sign*step.amount*Math.sin(Math.PI*phase)**2:0;
  const rise=swing?step.arc*step.amount*unit*3.2+soleOffset(m,s,foot,pitch*rad):0;
  lower=Math.max(lower,a+b-Math.sqrt(Math.max(0,(a+b)**2-z*z-extra))-rise);
  legs.push({s,d,a,b,z,rise,pitch,extra,restX,dx});
 }
 if(!legs.length)return null;
 // Share the vertical load across both legs. The planted sole stays level.
 const ramp=step.envelope;
 lower+=unit*.46*(st.humanMotion?ramp*ramp*(2-ramp*ramp):ramp);
 const joints={},rolls={};
 for(const {s,d,a,b,z,rise,pitch,extra,restX,dx} of legs){
  const drop=a+b-lower-rise;
  const h=Math.sqrt(Math.max(0,drop*drop+extra)),dist=Math.hypot(h,z);
  if(dx){
   // Account for a non-zero hip-to-ankle bind offset on each GLB.
   const angle=(Math.atan2(restX+dx,drop)-Math.atan2(restX,h))/rad;
   joints[s+'hipOut']=angle*d;
   rolls[s]={angle,pitch};
  }
  const acos=x=>Math.acos(Math.max(-1,Math.min(1,x)));
  const hip=Math.atan2(z,h)+acos((a*a+dist*dist-b*b)/(2*a*dist));
  const bend=acos((dist*dist-a*a-b*b)/(2*a*b));
  joints[s+'hip']=-hip/rad;
  joints[s+'knee']=-bend/rad;
  joints[s+'ankle']=(hip-bend)/rad+pitch;
  if(!st.grips?.[s]){
   // Keep the arm moving smoothly through toe-off and heel strike.
   const strength=st.humanMotion?(path.armSwing??1):1;
   const cycle=-Math.cos((step.p-.075)*Math.PI)*d*lead*step.sign;
   joints[s+'reach']=st.humanMotion?strength*cycle*forward*Math.min(16,path.total/(path.projection*sz/1.015)/(step.steps-1)*1.25)*ramp:Math.max(-20,Math.min(20,z/unit*2.1));
   joints[s+'bend']=-(12+strength*4*Math.cos((step.p-.12)*Math.PI)*d*step.sign)*step.envelope;
  }
 }
 const weight=lead*step.side*step.arc*step.envelope;
 joints.sway=1.6*weight;
 joints.lean=2*step.envelope;
 const turn=4.2*lead*forward*step.envelope*step.sign*Math.cos((step.p-.08)*Math.PI);
 joints.shoulderTurn=turn;
 joints.turn=-.7*turn;
 return {joints,lower,rolls};
}
function wrapWeight(st,s){
 if(!['auto','level','hand'].includes(st.gripMode?.[s]))return 0;
 return st.grips?.[s]?1:st.gripReach?.[s]||0;
}
// Signed offsets from the current grip. A zero offset must preserve
// animation clips and automatic pickup/release, including an unset curl.
function adjustFinger(j,side,digit,base){
 const v=j?.[side+'Adjust'+digit];
 return Number.isFinite(v)&&v!==0?Math.max(0,Math.min(100,(base??0)+v)):base;
}
function pose(model,st,id=1){
 const gait=footfall(model,st,id);
 const {bases,ib,restQ}=model,ps=bases.map(b=>({t:b.t,q:b.q,s:b.s})),j={...gait?.joints,...st.joints};
 if(gait){ps[0].t=ps[0].t.slice();ps[0].t[1]-=gait.lower}
 const clip=!gait&&model.clips[st.action==='walk'||st.action==='run'?'walk':st.action==='wave'?'wave':st.talking?'speak':''];
 if(clip){let t=clip.begin+((st.lt||0)*(st.action==='run'?1.5:1))%(clip.end-clip.begin||1);for(const tr of clip.tracks)ps[tr.i][tr.path]=sample(tr,t)}
 function manual(name,xyz,order=[0,1,2]){let i=bases.findIndex(b=>b.name===name);if(i<0||xyz.every(v=>v==null))return;let q=[0,0,0,1],rest=restQ[i];for(let k=0;k<3;k++)if(xyz[k]!=null){const axis=[0,0,0];axis[order[k]]=1;const v=Q(Q(inv(rest),[...axis,0]),rest);q=Q(qrot(v.slice(0,3),+xyz[k]),q)}ps[i].q=norm(Q(bases[i].q,q))}
 manual('Head',[j.headPitch,j.turn,j.tilt]);manual('Spine',[j.lean,j.shoulderTurn,j.sway]);manual('Jaw',[j.jaw!=null?j.jaw*.25:12-(st.talking?(st.mouth?.[0]||0):0)*38,null,null]);
 for(const s of ['L','R']){const d=s==='L'?1:-1;
  // Actor-relative positive reach is forward. Leave old authored angles
  // intact on legacy layers. Blend both sides of a pickup to one pose.
  const held=!!st.grips?.[s],take=st.gripReach?.[s]||0;
  const towards=(start,end)=>start+(end-start)*take;
  if(held||take||st.humanMotion){
   for(const [key,rest,contact] of [['reach',22,46],['bend',52,34]]){
    const name=s+key;
    if(st.joints?.[name]!=null)j[name]=-st.joints[name];
    else if(held||take)j[name]=towards(held?-rest:(j[name]??0),-contact);
   }
   if(held||take){
    j[s+'arm']??=towards(held?14:0,18);
    j[s+'curl']??=towards(held?65:0,36);
   }
  }
  // Roll the palm in advance of contact. Match both sides of a grip
  // transition, even when swapping objects or scrubbing backwards.
  const weight=wrapWeight(st,s);
  const roll=weight?d*104*weight+(j[s+'twist']??0):j[s+'twist'];
  manual('UpperArm'+s,[j[s+'reach'],null,j[s+'arm']!=null?d*j[s+'arm']:null]);manual('Forearm'+s,[j[s+'bend'],null,null]);manual('Hand'+s,[j[s+'wrist'],roll,null]);manual('Thigh'+s,[j[s+'hip'],null,j[s+'hipOut']!=null?d*j[s+'hipOut']:null]);manual('Shin'+s,[j[s+'knee']!=null?-j[s+'knee']:null,null,null]);
  // Undo hip roll in the foot's local frame before pitching the toe.
  const balance=gait?.rolls?.[s];
  if(balance)manual('Foot'+s,[balance.pitch,-balance.angle,j[s+'ankle']-balance.pitch],[0,2,0]);
  else manual('Foot'+s,[j[s+'ankle'],null,null]);
  for(const n of ['Thumb','Index','Middle','Ring','Little']){
   const curl=adjustFinger(j,s,n,j[s+'curl']);
   const angle=n==='Thumb'?.36:.83;
   manual(n+s,[curl!=null?curl*(.7+weight*(angle-.7)):null,null,null]);
  }
 }
 if(st.boneOverride)for(const [name,xyz] of Object.entries(st.boneOverride))manual(name,xyz);
 let world=[],skin=[];for(let i=0;i<bases.length;i++){let b=bases[i],p=ps[i],m=mtx(p.t,p.q,p.s);world[i]=b.parent<0?m:mul(world[b.parent],m);skin[i]=mul(world[i],ib.subarray(i*16,i*16+16))}return skin
}
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function material(g,id){const n=(id-1)%100,c=Math.floor(n/10),s=n%5;return g.mat==='FabricMain'?hex(fabrics[c]):g.mat==='FabricAccent'?hex(accents[c]):g.mat==='FabricBottom'?hex(c%2?'#3d4c60':'#dfd0b2'):g.mat==='Skin'?hex(skins[s]):g.mat==='SkinDetail'?hex(skins[s]).map(v=>v*.85):g.mat==='Hair'&&!roles[baseFor(id)].type.startsWith('elder')?hex(hair[s]):g.rgb}
// Use the same 3D prop definitions as the other actors. Tessellate in body
// space before camera rotation so fingers and props share the skin z-buffer.
const sphere=(()=>{
 const p=[],tri=[],cols=12,rows=8;
 for(let y=0;y<=rows;y++)for(let x=0;x<cols;x++){
  const a=x*2*Math.PI/cols,b=(y/rows-.5)*Math.PI;
  p.push([Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)]);
  if(y<rows){
   const i=y*cols+x,j=y*cols+(x+1)%cols;
   tri.push(i,j,i+cols,j,j+cols,i+cols);
  }
 }
 return {p,tri};
})();
// Transform grip offsets and normals from a neutral carrying pose to the
// current skinned hand. Translation is already supplied by the palm anchor.
const handRest=new WeakMap();
function gripRotation(model,side,hand){
 let base=handRest.get(model);
 if(!base){
   base=pose(model,{action:'idle',humanMotion:1,gripMode:{L:'hand',R:'hand'},grips:{L:'wand',R:'wand'}});
   handRest.set(model,base);
 }
 const ref=base[model.bases.findIndex(b=>b.name==='Hand'+side)];
 // Skin contains tiny numeric scale errors. Build orthonormal frames
 // from the two axes to avoid scaling an object during a joint turn.
 function basis(a){
   const x=norm([a[0],a[1],a[2]]),v=[a[4],a[5],a[6]];
   const dot=v.reduce((sum,n,i)=>sum+n*x[i],0);
   const y=norm(v.map((n,i)=>n-dot*x[i]));
   return [x,y,[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]];
 }
 const a=basis(hand),b=basis(ref);
 const r=[0,1,2].map(i=>[0,1,2].map(j=>a[0][i]*b[0][j]+a[1][i]*b[1][j]+a[2][i]*b[2][j]));
 return v=>r.map(row=>row[0]*v[0]+row[1]*v[1]+row[2]*v[2]);
}
function props(m,skin,st,emit){
 if(!st.grips)return;
 const M=node?require('./motion.js'):root.SVSMotion;
 const unit=(m.maxY-m.minY)/105,axes=[[1,0,0],[0,1,0],[0,0,1]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 for(const s of ['L','R']){
  const item=st.grips[s];if(!item||!M?.items[item])continue;
  const hand=skin[m.bases.findIndex(b=>b.name==='Hand'+s)];
  const wrist=pivot(m,'Hand'+s),finger=pivot(m,'Middle'+s);
  const mode=st.gripMode?.[s]||'classic';
  const wrapped=['hand','level','auto'].includes(mode);
  const [x,y,z]=wrist.map((u,i)=>wrapped?finger[i]+unit*[0,-.18,-2.05][i]:u+.86*(finger[i]-u));
  const anchor=[0,1,2].map(i=>(hand[i]*x+hand[i+4]*y+hand[i+8]*z+hand[i+12])/unit);
  const follow=mode==='hand'||(mode==='auto'&&!['cup','staff','torch'].includes(item));
  const rotate=follow?gripRotation(m,s,hand):null;
  const joints=st.joints||{};
  // The hand frame already contains wrist tilt and twist. Apply only
  // the item's pitch in that frame. Upright mode also keeps manual pitch.
  const controls=follow||mode==='level'||mode==='auto'?{[s+'propPitch']:joints[s+'propPitch']}:joints;
  function oval(center,basis,radii,col){
   if(rotate){
     center=rotate(center.map((n,i)=>n-anchor[i])).map((n,i)=>n+anchor[i]);
     basis=basis.map(rotate);
   }
   const rgb=hex(col),out=new Float32Array(sphere.p.length*6);
   for(let k=0;k<sphere.p.length;k++){
    const p=sphere.p[k],point=center.slice(),n=[0,0,0];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     const v=p[i]*basis[i][j];
     point[j]+=v*radii[i];n[j]+=v/radii[i];
    }
    emit(out,6*k,point.map(v=>v*unit),n,rgb);
   }
   emit(null,{out,tri:sphere.tri,name:item,side:s,anchor});
  }
  function rod(a,b,r,col){
   const delta=b.map((v,i)=>v-a[i]),len=Math.hypot(...delta);
   if(len<1e-6)return;
   const along=delta.map(v=>v/len);
   const u=norm(cross(along,Math.abs(along[0])<.9?axes[0]:axes[1]));
   oval(a.map((v,i)=>(v+b[i])/2),[u,along,cross(u,along)],[r,len/2+r*.45,r],col);
  }
  M.grip({oval,rod,modeled:true,dot:(p,r,col)=>oval(p,axes,[r,r,r],col)},s==='L'?1:-1,anchor,s,controls,item,'');
 }
}
function project(m,id,st){
 const mood=st.eyeAct===false?'neutral':st.expr;
 const lift=Math.max(-2,Math.min(3,st.joints?.browLift??0))*.006;
 // Blend only the expression offsets. Jaw, blink and manual keys keep
 // their original timing, including a closed mouth during Hindi म/प/ब.
 const mix=st.eyeAct!==false&&st.faceWeights;
 const arch=mix?-.32*mix.sorrow+.42*mix.anger+.09*mix.joy-.26*mix.surprise-.18*mix.thought:
   ({sad:-.32,angry:.42,happy:.09,scared:-.26,thinking:-.18})[mood]||0;
 const curve=mix?-.006*mix.sorrow+.009*mix.joy-.004*mix.anger:
   ({sad:-.006,happy:.009,angry:-.004})[mood]||0;
 const thought=mix?mix.thought:(mood==='thinking'?1:0);
 const manualBlink=st.joints?.blink;
 const opening=manualBlink!=null?1-manualBlink/100:st.blink??1;
 const squint=manualBlink==null&&mix ? .10*(mix.joy||0)+.13*(mix.sorrow||0)+.16*(mix.anger||0)+.06*(mix.thought||0) : 0;
 const openness=Math.min(1,Math.max(0,opening*(1-squint)));
 const lidColor=hex(skins[(id-1)%5]);
 const contact=st.humanMotion&&st.talking&&st.mouth?.[0]>.06&&st.joints?.jaw==null&&!st.boneOverride?.Jaw?
   Math.max(0,Math.min(1,st.lipTeeth||0)):0;
 // Work in the skinned mouth surface's own coordinates. Preserve closed
 // consonants, manually posed jaws and the existing lower-lip contact for फ़.
 const detail=st.speechDetail&&st.humanMotion&&st.talking&&st.joints?.jaw==null&&!st.boneOverride?.Jaw;
 const gap=detail?Math.min(1,Math.max(0,((st.mouth?.[0]||0)-.065)/.28)):0;
 const flare=gap*gap*(3-2*gap)*(1-contact);
 const spread=1-Math.min(1,Math.max(0,st.mouth?.[2]||0));
 const lower=detail&&m.groups.find(g=>g.lipSpace)?.lipSpace;
 const skin=pose(m,st,id),n=(id-1)%100,build=Math.floor(n%10/5),sx=build?1.065:.96,sy=build?.99:1.015,sz=build?1.055:.975,yaw=(Number.isFinite(+st.yaw)?+st.yaw:20)*rad,pitch=(+st.pitch||0)*rad,ct=Math.cos(yaw),sn=Math.sin(yaw),up=Math.cos(pitch),dn=Math.sin(pitch);
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity,lists=[];
 function put(O,o,x,y,z,nx,ny,nz,color){
 x*=sx;y=(y-m.minY)*sy+Math.max(0,Math.min(30,st.joints?.lift||0))*.004;z*=sz;let dep=ct*z-sn*x;O[o]=ct*x+sn*z;O[o+1]=up*y-dn*dep;O[o+2]=dn*y+up*dep;left=Math.min(left,O[o]);right=Math.max(right,O[o]);bottom=Math.min(bottom,O[o+1]);top=Math.max(top,O[o+1]);let nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;let light=.67+.40*Math.max(0,-.38*nx+.72*ny+.58*nz);for(let j=0;j<3;j++)O[o+3+j]=color[j]*light;
 }
 props(m,skin,st,(out,offset,p,n,color)=>{
  if(!out)lists.push(offset);else put(out,offset,...p,...n,color);
 });
 for(const g of m.groups){const {ji,w,out:O}=g,color=material(g,id);
 const aperture=st.humanMotion&&g.eyeSpace;
 // Move the pupil, iris and catchlight together inside the white.
 // Constrain diagonals so their outer rim stays inside the eye socket.
 const gx=aperture?.moves?Math.max(-1,Math.min(1,(st.joints?.gaze||0)/100)):0;
 const gy=aperture?.moves?Math.max(-1,Math.min(1,(st.joints?.gazeY||0)/100)):0;
 const radius=Math.max(1,Math.hypot(gx,gy));
 const gaze=gx?gx/radius*aperture.w*.31:0;
 const gazeY=gy?gy/radius*aperture.h*.30:0;
 const h=g.hinge;
 let flex=0;
 if(h&&!st.boneOverride?.[h.name]){
   const take=st.gripReach?.[h.side]||0;
   const curl=st.joints?.[h.side+'curl']??((st.grips?.[h.side]?65:0)*(1-take)+36*take);
   const digit=h.name.slice(0,-1);
   const bent=adjustFinger(st.joints,h.side,digit,curl);
   const wrap=wrapWeight(st,h.side);
   const extra=Math.max(0,bent-curl);
   flex=wrap*Math.max(0,Math.min(1,bent/65))*rad*62+(1-wrap)*extra*rad*.46;
 }
 const cs=Math.cos(flex),snFlex=Math.sin(flex);
 const shaped=st.humanMotion&&g.facePos;
 const pos=shaped||g.pos,normal=shaped?g.faceNormal||g.normal:g.normal;
 for(let k=0;k<pos.length/3;k++){let p=3*k,o=6*k,a=pos[p],b=pos[p+1],c=pos[p+2],x=0,y=0,z=0,nx=0,ny=0,nz=0;
 const bend=flex&&k>=h.from;
 if(bend){
   const dy=b-h.y,dz=c-h.z;
   b=h.y+cs*dy-snFlex*dz;c=h.z+snFlex*dy+cs*dz;
 }
 // Extend the trouser cuff into the shoe collar. The rigged shin
 // retains its own weights, including when the ankle bends.
 if(g.mat==='FabricBottom'){
  const height=m.maxY-m.minY;
  b-=height*.023*Math.max(0,Math.min(1,(.17-(b-m.minY)/height)/.108));
 }
 if(g.browCenter!=null){
  const side=Math.sign(g.browCenter);
  b+=lift+arch*side*(a-g.browCenter)+(side>0?.01*thought:0);
  if(shaped){
    // Keep both ends attached when the eyebrows rise or rotate.
    const {rx,ry,rz,cy}=g.forehead;
    c+=rz*(.092+.943*Math.sqrt(Math.max(.02,1-(a/rx)**2-((b-cy)/ry)**2)));
  }
 }
 if((g.mat==='Lips'||g.mat==='Mouth')&&st.joints?.jaw==null&&!st.boneOverride?.Jaw&&m.bases[ji[4*k]]?.name==='Jaw'){
  const [opening,width,round]=st.talking&&st.mouth?st.mouth:[0,.46,0],o=Math.max(0,Math.min(1,opening)),r=Math.max(0,Math.min(1,round)),w=Math.max(.2,Math.min(.65,width));
  b+=curve*Math.min(1,(a/.042)**2);
  a*=Math.max(.44,Math.min(1.22,(w/.46)*(1-.23*r)));
  if(g.mat==='Mouth')b=g.centerY+(b-g.centerY)*Math.max(.04,Math.min(1.85,o*2.4+r*.6));
  else b=g.centerY+(b-g.centerY)*(1+.3*r);
  // Raise the lower lip into contact without moving the bindi or the head.
  if(g.lipSpace&&contact){
    b+=g.lipSpace.h*.36*contact;
    c-=.0018*contact;
  }
  if(lower&&g.cavity&&o>0){
    // Some child rigs have a larger rest gap. Keep the lower edge
    // tucked behind the lip on narrow syllables.
    const gapY=Math.max(0,g.cavity.y-lower.y-.73*lower.h);
    b-=gapY*Math.min(1,o*10)*(1-o)*(1-contact);
  }
  if(flare){
    // Keep the upper edge under the nose as the mouth opens. Relax
    // the centre of the lower lip farther than its anchored corners.
    const frame=g.lipSpace||g.cavity;
    if(frame){
      const u=(pos[p]-frame.x)/frame.w;
      const bow=Math.max(0,1-u*u);
      const fall=g.lipSpace ? .74 : .32;
      b-=frame.h*fall*bow*flare*(.56+.44*spread);
    }
  }
  c+=r*.009;
 }
 if(aperture){a+=gaze;b+=gazeY;}
 else if(['EyeWhite','Iris','Pupil'].includes(g.mat)){let blink=st.joints?.blink!=null?1-st.joints.blink/100:st.blink??1;b=g.centerY+(b-g.centerY)*Math.max(.06,Math.min(1,blink));if(g.mat!=='EyeWhite')a+=(st.joints?.gaze||0)*.000095;}
 for(let q=0;q<4;q++){let f=w[4*k+q];if(f<1e-7)continue;let M=skin[ji[4*k+q]],u=normal[p],v=normal[p+1],r=normal[p+2];if(bend){const y0=v;v=cs*y0-snFlex*r;r=snFlex*y0+cs*r}x+=f*(M[0]*a+M[4]*b+M[8]*c+M[12]);y+=f*(M[1]*a+M[5]*b+M[9]*c+M[13]);z+=f*(M[2]*a+M[6]*b+M[10]*c+M[14]);nx+=f*(M[0]*u+M[4]*v+M[8]*r);ny+=f*(M[1]*u+M[5]*v+M[9]*r);nz+=f*(M[2]*u+M[6]*v+M[10]*r)}
 put(O,o,x,y,z,nx,ny,nz,color);
 }
 const lid=aperture&&openness<1?{...aperture,openness,gaze,gazeY,lidColor}:null;
 const lip=contact&&g.lipSpace?{...g.lipSpace,contact}:null;
 const cavity=g.cavity&&flare?{...g.cavity,flare,spread}:null;
 lists.push({lid,lip,cavity,out:O,tri:st.humanMotion&&g.cheekPatch?[]:g.tri,name:'mesh',points:g.pos});
 }return {left,right,bottom,top,list:lists,open:1}
}
// Interpolate in the undeformed face, so the iris stays round as the
// upper lid travels down and the lower one rises. Depth testing happens
// first: hands, glasses and props can still occlude the eyes.
function detailPixel(g,a,b,c,q,u,v,data,offset){
 const p=g.points,frame=g.lid||g.lip||g.cavity;
 a/=2;b/=2;c/=2;
 const x=(q*p[a]+u*p[b]+v*p[c]+(frame.gaze||0)-frame.x)/frame.w;
 const y=(q*p[a+1]+u*p[b+1]+v*p[c+1]+(frame.gazeY||0)-frame.y)/frame.h;
 if(g.cavity){
  // Soft enamel arc and tongue are shaded inside the visible oral
  // cavity only. The mesh depth buffer handles profile views and props.
  const {flare,spread}=frame;
  const edge=Math.max(0,1-x*x*1.6);
  const arch=.20+.34*x*x;
  const enamel=flare*spread*Math.min(1,edge*4,Math.max(0,(y-arch)*9),Math.max(0,(.84-y)*10));
  const tongue=flare*Math.min(1,edge*2,Math.max(0,(-y-.1-.5*x*x)*3));
  if(enamel>0){
    const shade=enamel*(.97-.23*x*x-.15*y);
    data[offset]+=shade*(249-data[offset]);
    data[offset+1]+=shade*(233-data[offset+1]);
    data[offset+2]+=shade*(212-data[offset+2]);
  }else if(tongue>0){
    data[offset]+=78*tongue;data[offset+1]+=32*tongue;data[offset+2]+=35*tongue;
  }
 }else if(g.lid){
  const {openness:o,lidColor}=frame,arc=Math.sqrt(Math.max(0,1-x*x));
  const seam=-.17*arc*arc;
  const top=seam+(arc-seam)*o,low=seam-(arc+seam)*o;
  const lash=.066*(1-o)*arc;
  if(y>low&&y<top-lash)return;
  const rim=Math.abs(y-top)<lash&&Math.abs(x)<.985;
  const shade=rim ? .27 : Math.max(.53,.89+.105*y-.08*x*x-.065*x);
  for(let k=0;k<3;k++)data[offset+k]=shade*lidColor[k];
 }else{
  // The upper incisor edge meets the lower lip on फ़ and व.
  const r=x/.56;
  const weight=frame.contact*Math.min(1,Math.max(0,(1-r*r)*6))*Math.max(0,1-Math.max(0,Math.abs(y-.47-.13*r*r)-.15)*7);
  if(weight>0)for(let k=0;k<3;k++)data[offset+k]+=weight*([248,232,206][k]-data[offset+k]);
 }
}
let surface=null;
function draw(ctx,id,st){let m=get(id);if(!m){load(id).catch(()=>{});return false}
 // Keep the mobile camera composition when exporting at HD and UHD.
 // Limit working memory per pass, not the size of the character on screen.
 const factor=Math.max(1,Math.max(ctx.canvas.width,ctx.canvas.height)/1280);
 let mesh=project(m,id,st),scale=st.h/((m.maxY-m.minY)*1.015),tr=ctx.getTransform(),density=Math.max(.5,Math.hypot(tr.a,tr.b)||1),units=Math.min(1100*factor,scale*density),l=Math.floor(mesh.left*units)-2,t=Math.ceil(mesh.top*units)+2,w=Math.ceil(mesh.right*units)-l+2,h=t-Math.floor(mesh.bottom*units)+2;
 if(!Number.isFinite(w*h)||w<1||h<1||!(units>0))return false;
 ctx.save();ctx.globalAlpha=st.alpha??1;ctx.translate(st.x,st.y);if(!st.noShadow){ctx.fillStyle='rgba(28,15,7,.19)';ctx.beginPath();ctx.ellipse(0,0,st.h*.135,st.h*.025,0,0,Math.PI*2);ctx.fill()}if(st.flip)ctx.scale(-1,1);if(st.rot)ctx.rotate(st.rot);
 try{
  // Cull invisible pixels in axis-aligned shots, including mirrored actors.
  // Keep a two-pixel border for sampling at fractional camera positions.
  if(factor>1){
   const m=ctx.getTransform();
   if(!m.b&&!m.c&&m.a&&m.d){
    const x0=-m.e*density/m.a,x1=(ctx.canvas.width-m.e)*density/m.a;
    const y0=m.f*density/m.d,y1=(m.f-ctx.canvas.height)*density/m.d;
    const r=Math.min(l+w,Math.ceil(Math.max(x0,x1))+2);
    const bottom=Math.max(t-h,Math.floor(Math.min(y0,y1))-2);
    l=Math.max(l,Math.floor(Math.min(x0,x1))-2);
    t=Math.min(t,Math.ceil(Math.max(y0,y1))+2);
    w=r-l;h=t-bottom;
    if(w<1||h<1)return true;
   }
  }
  for(const g of mesh.list){
   const T=g.out;
   for(let j=0;j<T.length;j+=6){T[j]=T[j]*units-l;T[j+1]=t-T[j+1]*units}
  }
  if(w*h<=6000000){
   raster(ctx,mesh,w,h,0,0);
   ctx.drawImage(surface.c,l/density,-t/density,w/density,h/density);
  }else{
   // Each pass has an independent depth buffer. Adjacent tiles share
   // a sampling border, but only their interiors are composited.
   for(let y=0;y<h;y+=1536)for(let x=0;x<w;x+=1536){
    const tw=Math.min(1536,w-x),th=Math.min(1536,h-y);
    raster(ctx,mesh,tw+4,th+4,x-2,y-2);
    ctx.drawImage(surface.c,2,2,tw,th,(l+x)/density,(y-t)/density,tw/density,th/density);
   }
  }
 }finally{ctx.restore()}
 return true;
}
function raster(ctx,mesh,w,h,ox,oy){
 if(!surface||surface.w!==w||surface.h!==h){let c=node?new ctx.canvas.constructor(w,h):document.createElement('canvas');c.width=w;c.height=h;let pen=c.getContext('2d');surface={c,pen,w,h,img:pen.createImageData(w,h),depth:new Float32Array(w*h)}}surface.img.data.fill(0);surface.depth.fill(-Infinity);
 // paint all triangles double-sided; winding can differ on procedural cloth sections.
 for(const g of mesh.list){const T=g.out,F=g.tri;
 for(let j=0;j<F.length;j+=3){const a=F[j]*6,b=F[j+1]*6,c=F[j+2]*6,x=T[a]-ox,y=T[a+1]-oy,bx=T[b]-T[a],by=T[b+1]-T[a+1],cx=T[c]-T[a],cy=T[c+1]-T[a+1],det=bx*cy-by*cx;if(Math.abs(det)<1e-7)continue;
 const x0=Math.max(0,Math.ceil(Math.min(x,T[b]-ox,T[c]-ox))),x1=Math.min(w-1,Math.floor(Math.max(x,T[b]-ox,T[c]-ox))),y0=Math.max(0,Math.ceil(Math.min(y,T[b+1]-oy,T[c+1]-oy))),y1=Math.min(h-1,Math.floor(Math.max(y,T[b+1]-oy,T[c+1]-oy)));
 for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){let u=((ix-x)*cy-(iy-y)*cx)/det,v=(bx*(iy-y)-by*(ix-x))/det,q=1-u-v;if(u<0||v<0||q<0)continue;let z=q*T[a+2]+u*T[b+2]+v*T[c+2],k=iy*w+ix;if(z<=surface.depth[k])continue;surface.depth[k]=z;for(let d=0;d<3;d++)surface.img.data[k*4+d]=q*T[a+d+3]+u*T[b+d+3]+v*T[c+d+3];if(g.lid||g.lip||g.cavity)detailPixel(g,a,b,c,q,u,v,surface.img.data,k*4);surface.img.data[k*4+3]=255}}
 }surface.pen.putImageData(surface.img,0,0);
}
async function exportVariant(id){
 const n=(id-1)%100,c=Math.floor(n/10),si=n%5,build=Math.floor(n%10/5),role=roles[baseFor(id)];
 const b=await fetch('premium3d-'+role.id+'.glb').then(r=>{if(!r.ok)throw Error('GLB download');return r.arrayBuffer()});
 const dv=new DataView(b),len=dv.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,len)));
 const linear=h=>hex(h).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});
 const cols={FabricMain:fabrics[c],FabricAccent:accents[c],FabricBottom:c%2?'#3d4c60':'#dfd0b2',Skin:skins[si],SkinDetail:skins[si]};
 if(!role.type.startsWith('elder'))cols.Hair=hair[si];
 for(const m of g.materials)if(cols[m.name])m.pbrMetallicRoughness.baseColorFactor=[...linear(cols[m.name]),1];
 for(const index of g.scenes[g.scene||0].nodes){const n=g.nodes[index],s=n.scale||[1,1,1];n.scale=[s[0]*(build?1.065:.96),s[1]*(build?.99:1.015),s[2]*(build?1.055:.975)]}
 const js=new TextEncoder().encode(JSON.stringify(g)),padded=(js.length+3)&~3,bin=new Uint8Array(b,20+len),out=new Uint8Array(20+padded+bin.length),o=new DataView(out.buffer);o.setUint32(0,0x46546c67,true);o.setUint32(4,2,true);o.setUint32(8,out.length,true);o.setUint32(12,padded,true);o.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+padded);out.set(js,20);out.set(bin,20+padded);return out;
}
const api={roles,label,rigFor,load,get,decode,pose,project,draw,exportVariant};if(node)module.exports=api;else root.SVSPremiumHuman=api;
})(globalThis);
