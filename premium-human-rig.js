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
 const clips={};for(const a of g.animations||[]){const tracks=[];let end=0,begin=Infinity;for(const c of a.channels){const i=joints.indexOf(c.target.node);if(i<0)continue;const s=a.samplers[c.sampler],time=read(s.input),val=read(s.output);begin=Math.min(begin,time[0]);end=Math.max(end,time.at(-1));tracks.push({i,path:c.target.path==='rotation'?'q':c.target.path==='translation'?'t':'s',time,val,n:val.length/time.length})}clips[a.name.toLowerCase()]={tracks,begin,end}}
 return {groups,bases,ib,restQ,clips,minY,maxY}
}
function baseFor(id){if(!Number.isInteger(+id)||id<1||id>2000)throw Error('3D पात्र क्रमांक 1–2000');return Math.floor((id-1)/100)}
function label(id){return roles[baseFor(id)].name+' 3D '+String(id).padStart(4,'0')}
function rigFor(id,P){let role=roles[baseFor(id)];return {name:label(id),rig:P.normalize({...P.autoSpec(role.name,''),kind:'human',body:['boy','girl'].includes(role.type)?'child':'man',fem:['woman','girl','elderwoman'].includes(role.type),style:'volume',acc:{premium3dId:+id}})}}
function load(id){const i=baseFor(id),a=A[i];if(a.model)return Promise.resolve(a.model);if(!a.pending)a.pending=fetch('premium3d-'+roles[i].id+'.glb').then(r=>{if(!r.ok)throw Error('3D model load failed');return r.arrayBuffer()}).then(b=>a.model=decode(b)).finally(()=>a.pending=null);return a.pending}
function get(id){const i=baseFor(id),a=A[i];if(!a.model&&node){const f=require('fs').readFileSync(require('path').join(__dirname,'premium3d-'+roles[i].id+'.glb'));a.model=decode(f.buffer.slice(f.byteOffset,f.byteOffset+f.length))}return a.model}
function sample(track,t){let {time,val,n}=track,i=0;while(i+1<time.length&&time[i+1]<=t)i++;let j=Math.min(i+1,time.length-1),u=Math.max(0,Math.min(1,(t-time[i])/(time[j]-time[i]||1))),p=Array.from(val.subarray(i*n,(i+1)*n)),q=Array.from(val.subarray(j*n,(j+1)*n));if(n===4&&p.reduce((s,x,i)=>s+x*q[i],0)<0)q=q.map(x=>-x);let v=p.map((x,i)=>x+(q[i]-x)*u);return n===4?norm(v):v}
function pose(model,st){
 const {bases,ib,restQ}=model,ps=bases.map(b=>({t:b.t,q:b.q,s:b.s})),j=st.joints||{};
 const clip=model.clips[st.action==='walk'||st.action==='run'?'walk':st.action==='wave'?'wave':st.talking?'speak':''];
 if(clip){let t=clip.begin+((st.lt||0)*(st.action==='run'?1.5:1))%(clip.end-clip.begin||1);for(const tr of clip.tracks)ps[tr.i][tr.path]=sample(tr,t)}
 function manual(name,xyz){let i=bases.findIndex(b=>b.name===name);if(i<0||xyz.every(v=>v==null))return;let q=[0,0,0,1],rest=restQ[i];for(let k=0;k<3;k++)if(xyz[k]!=null){const axis=[0,0,0];axis[k]=1;const v=Q(Q(inv(rest),[...axis,0]),rest);q=Q(qrot(v.slice(0,3),+xyz[k]),q)}ps[i].q=norm(Q(bases[i].q,q))}
 manual('Head',[j.headPitch,j.turn,j.tilt]);manual('Spine',[j.lean,null,j.sway]);manual('Jaw',[j.jaw!=null?j.jaw*.25:12-(st.talking?(st.mouth?.[0]||0):0)*38,null,null]);
 for(const s of ['L','R']){const d=s==='L'?1:-1;manual('UpperArm'+s,[j[s+'reach'],null,j[s+'arm']!=null?d*j[s+'arm']:null]);manual('Forearm'+s,[j[s+'bend'],null,null]);manual('Hand'+s,[j[s+'wrist'],j[s+'twist'],null]);manual('Thigh'+s,[j[s+'hip'],null,j[s+'hipOut']!=null?d*j[s+'hipOut']:null]);manual('Shin'+s,[j[s+'knee']!=null?-j[s+'knee']:null,null,null]);manual('Foot'+s,[j[s+'ankle'],null,null]);for(const n of ['Thumb','Index','Middle','Ring','Little'])manual(n+s,[j[s+'curl']!=null?j[s+'curl']*.7:null,null,null]);}
 if(st.boneOverride)for(const [name,xyz] of Object.entries(st.boneOverride))manual(name,xyz);
 let world=[],skin=[];for(let i=0;i<bases.length;i++){let b=bases[i],p=ps[i],m=mtx(p.t,p.q,p.s);world[i]=b.parent<0?m:mul(world[b.parent],m);skin[i]=mul(world[i],ib.subarray(i*16,i*16+16))}return skin
}
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function material(g,id){const n=(id-1)%100,c=Math.floor(n/10),s=n%5;return g.mat==='FabricMain'?hex(fabrics[c]):g.mat==='FabricAccent'?hex(accents[c]):g.mat==='FabricBottom'?hex(c%2?'#3d4c60':'#dfd0b2'):g.mat==='Skin'?hex(skins[s]):g.mat==='SkinDetail'?hex(skins[s]).map(v=>v*.85):g.mat==='Hair'&&!roles[baseFor(id)].type.startsWith('elder')?hex(hair[s]):g.rgb}
function project(m,id,st){
 const skin=pose(m,st),n=(id-1)%100,build=Math.floor(n%10/5),sx=build?1.065:.96,sy=build?.99:1.015,sz=build?1.055:.975,yaw=(Number.isFinite(+st.yaw)?+st.yaw:20)*rad,pitch=(+st.pitch||0)*rad,ct=Math.cos(yaw),sn=Math.sin(yaw),up=Math.cos(pitch),dn=Math.sin(pitch);
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity,lists=[];
 for(const g of m.groups){const {pos,normal,ji,w,out:O}=g,color=material(g,id);
 for(let k=0;k<pos.length/3;k++){let p=3*k,o=6*k,a=pos[p],b=pos[p+1],c=pos[p+2],x=0,y=0,z=0,nx=0,ny=0,nz=0;
 if((g.mat==='Lips'||g.mat==='Mouth')&&st.joints?.jaw==null&&!st.boneOverride?.Jaw&&m.bases[ji[4*k]]?.name==='Jaw'){
  const [opening,width,round]=st.talking&&st.mouth?st.mouth:[0,.46,0],o=Math.max(0,Math.min(1,opening)),r=Math.max(0,Math.min(1,round)),w=Math.max(.2,Math.min(.65,width));
  a*=Math.max(.44,Math.min(1.22,(w/.46)*(1-.23*r)));
  if(g.mat==='Mouth')b=g.centerY+(b-g.centerY)*Math.max(.04,Math.min(1.85,o*2.4+r*.6));
  else b=g.centerY+(b-g.centerY)*(1+.3*r);
  c+=r*.009;
 }
 if(['EyeWhite','Iris','Pupil'].includes(g.mat)){let blink=st.joints?.blink!=null?1-st.joints.blink/100:st.blink??1;b=g.centerY+(b-g.centerY)*Math.max(.06,Math.min(1,blink));if(g.mat!=='EyeWhite')a+=(st.joints?.gaze||0)*.000095;}
 for(let q=0;q<4;q++){let f=w[4*k+q];if(f<1e-7)continue;let M=skin[ji[4*k+q]],u=normal[p],v=normal[p+1],r=normal[p+2];x+=f*(M[0]*a+M[4]*b+M[8]*c+M[12]);y+=f*(M[1]*a+M[5]*b+M[9]*c+M[13]);z+=f*(M[2]*a+M[6]*b+M[10]*c+M[14]);nx+=f*(M[0]*u+M[4]*v+M[8]*r);ny+=f*(M[1]*u+M[5]*v+M[9]*r);nz+=f*(M[2]*u+M[6]*v+M[10]*r)}
 x*=sx;y=(y-m.minY)*sy+Math.max(0,Math.min(30,st.joints?.lift||0))*.004;z*=sz;let dep=ct*z-sn*x;O[o]=ct*x+sn*z;O[o+1]=up*y-dn*dep;O[o+2]=dn*y+up*dep;left=Math.min(left,O[o]);right=Math.max(right,O[o]);bottom=Math.min(bottom,O[o+1]);top=Math.max(top,O[o+1]);let nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;let light=.67+.40*Math.max(0,-.38*nx+.72*ny+.58*nz);for(let j=0;j<3;j++)O[o+3+j]=color[j]*light;
 }lists.push({out:O,tri:g.tri,name:'mesh',points:g.pos});
 }return {left,right,bottom,top,list:lists,open:1}
}
let surface=null;
function draw(ctx,id,st){let m=get(id);if(!m){load(id).catch(()=>{});return false}let mesh=project(m,id,st),scale=st.h/((m.maxY-m.minY)*1.015),tr=ctx.getTransform(),density=Math.max(.5,Math.hypot(tr.a,tr.b)||1),units=Math.min(1100,scale*density),l=Math.floor(mesh.left*units)-2,t=Math.ceil(mesh.top*units)+2,w=Math.ceil(mesh.right*units)-l+2,h=t-Math.floor(mesh.bottom*units)+2;
 if(w<1||h<1||w*h>6000000)return false;if(!surface||surface.w!==w||surface.h!==h){let c=node?new ctx.canvas.constructor(w,h):document.createElement('canvas');c.width=w;c.height=h;let pen=c.getContext('2d');surface={c,pen,w,h,img:pen.createImageData(w,h),depth:new Float32Array(w*h)}}surface.img.data.fill(0);surface.depth.fill(-Infinity);
 // paint all triangles double-sided; winding can differ on procedural cloth sections.
 for(const g of mesh.list){const T=g.out,F=g.tri;for(let j=0;j<T.length;j+=6){T[j]=T[j]*units-l;T[j+1]=t-T[j+1]*units}
 for(let j=0;j<F.length;j+=3){const a=F[j]*6,b=F[j+1]*6,c=F[j+2]*6,x=T[a],y=T[a+1],bx=T[b]-x,by=T[b+1]-y,cx=T[c]-x,cy=T[c+1]-y,det=bx*cy-by*cx;if(Math.abs(det)<1e-7)continue;
 const x0=Math.max(0,Math.ceil(Math.min(x,T[b],T[c]))),x1=Math.min(w-1,Math.floor(Math.max(x,T[b],T[c]))),y0=Math.max(0,Math.ceil(Math.min(y,T[b+1],T[c+1]))),y1=Math.min(h-1,Math.floor(Math.max(y,T[b+1],T[c+1])));
 for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){let u=((ix-x)*cy-(iy-y)*cx)/det,v=(bx*(iy-y)-by*(ix-x))/det,q=1-u-v;if(u<0||v<0||q<0)continue;let z=q*T[a+2]+u*T[b+2]+v*T[c+2],k=iy*w+ix;if(z<=surface.depth[k])continue;surface.depth[k]=z;for(let d=0;d<3;d++)surface.img.data[k*4+d]=q*T[a+d+3]+u*T[b+d+3]+v*T[c+d+3];surface.img.data[k*4+3]=255}}
 }surface.pen.putImageData(surface.img,0,0);ctx.save();ctx.globalAlpha=st.alpha??1;ctx.translate(st.x,st.y);if(!st.noShadow){ctx.fillStyle='rgba(28,15,7,.19)';ctx.beginPath();ctx.ellipse(0,0,st.h*.135,st.h*.025,0,0,Math.PI*2);ctx.fill()}if(st.flip)ctx.scale(-1,1);if(st.rot)ctx.rotate(st.rot);ctx.drawImage(surface.c,l/density,-t/density,w/density,h/density);ctx.restore();return true}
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
