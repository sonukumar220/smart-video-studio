// Timeline skin for the studio's own fixed, single-weight Kesar and Moti GLBs.
// Positions and normals are in model space, with 40 studio units per metre.
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const catalog=new Map([['tara_v1',{file:'tara-v1.glb',count:17610}],['sheru_v1',{file:'sheru-v1.glb',count:23144}],['kesar_v1',{file:'kesar-v1.glb',count:27448}],['moti_v1',{file:'moti-v1.glb',count:17748}]]);
  function entry(key){
    if(!catalog.has(key))throw Error('Unknown timeline rig');
    return catalog.get(key);
  }
  // These GLBs bind all the separate digit shells to one Fingers bone.
  // Partition by triangle connectivity once. No coordinate threshold or mesh edits.
  function splitDigits(bin,bones){
    if(!/^Fingers[LR]$/.test(bin.name))return [bin];
    const {points,tri}=bin,side=bin.name.at(-1),sign=side==='L'?1:-1;
    const parent=Array.from({length:points.length/6},(_,i)=>i);
    function find(i){
      while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
      return i;
    }
    for(let i=0;i<tri.length;i+=3){
      const a=find(tri[i]);
      for(let j=1;j<=2;j++)parent[find(tri[i+j])]=a;
    }
    const shells=new Map();
    for(const id of tri){
      const k=find(id);
      if(!shells.has(k))shells.set(k,{points:[],tri:[],ids:new Map(),lo:Infinity,hi:-Infinity});
      const q=shells.get(k);
      if(!q.ids.has(id)){
        q.ids.set(id,q.points.length/6);
        q.points.push(...points.slice(6*id,6*id+6));
        q.lo=Math.min(q.lo,points[6*id]);q.hi=Math.max(q.hi,points[6*id]);
      }
      q.tri.push(q.ids.get(id));
    }
    if(![2,3].includes(shells.size))return [bin];
    const ordered=[...shells.values()].sort((a,b)=>sign*(a.lo+a.hi-b.lo-b.hi));
    return ordered.map((q,i)=>{
      q.name=['Index','Middle','Outer'][i===ordered.length-1?2:i]+side;
      bones[q.name]=[bin.name,[(q.lo+q.hi)/2,22,6]];
      return q;
    });
  }
  function read(buffer,expected){
    const bytes=new DataView(buffer),u=i=>bytes.getUint32(i,true);
    if(u(0)!==0x46546c67||u(4)!==2||u(8)!==buffer.byteLength||u(12)>200000)throw Error('Invalid Kesar model');
    const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u(12)))),start=28+u(12);
    const names=g.skins[0].joints.map(i=>g.nodes[i].name),bones={},groups=[];
    if(names.length!==28||!names.includes('ThumbL'))throw Error('Kesar rig version');
    function visit(n,parent='',pos=[0,0,0]){
      const bone=g.nodes[n],p=pos.map((v,i)=>v+40*(bone.translation?.[i]||0));
      bones[bone.name]=[parent,p];
      for(const child of bone.children||[])visit(child,bone.name,p);
    }
    visit(g.skins[0].joints[0]);
    function array(id){
      const a=g.accessors[id],v=g.bufferViews[a.bufferView],C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
      if(!C||v.byteStride)throw Error('Kesar layout');
      return new C(buffer,start+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC3:3,VEC4:4,SCALAR:1}[a.type]));
    }
    let count=0;
    for(const p of g.meshes[0].primitives){
      const a=p.attributes,xyz=array(a.POSITION),normal=array(a.NORMAL),j=array(a.JOINTS_0),w=array(a.WEIGHTS_0),indices=array(p.indices);
      const material=g.materials[p.material],rgb=material.pbrMetallicRoughness.baseColorFactor.slice(0,3).map(q=>255*Math.pow(q,1/2.2));
      const bins=new Map();
      for(let i=0;i<indices.length;i+=3){
        const k=j[4*indices[i]],name=names[k];
        if(!bins.has(k))bins.set(k,{name,points:[],ids:new Map(),tri:[]});
        const bin=bins.get(k);
        for(let h=i;h<i+3;h++){
          const v=indices[h];
          if(j[4*v]!==k||w[4*v]<.999||!bones[name])throw Error('Kesar skin weights');
          if(!bin.ids.has(v)){
            bin.ids.set(v,bin.points.length/6);
            for(let d=0;d<3;d++)bin.points.push(40*xyz[3*v+d]);
            for(let d=0;d<3;d++)bin.points.push(normal[3*v+d]);
          }
          bin.tri.push(bin.ids.get(v));
        }
        count++;
      }
      for(const bin of bins.values())for(const v of splitDigits(bin,bones))groups.push({name:v.name,points:new Float32Array(v.points),tri:new Uint32Array(v.tri),out:new Float32Array(v.points.length),rgb,mat:material.name});
    }
    if(count!==expected)throw Error('Wrong Kesar geometry');
    return {bones,groups,count};
  }
  function load(key='kesar_v1'){
    const slot=entry(key);
    if(slot.model)return Promise.resolve(slot.model);
    if(!slot.pending)slot.pending=fetch(slot.file).then(r=>{if(!r.ok)throw Error('3D download');return r.arrayBuffer()})
      .then(b=>slot.model=read(b,slot.count)).finally(()=>{slot.pending=null});
    return slot.pending;
  }
  function get(key='kesar_v1'){
    const slot=entry(key);
    if(!slot.model&&node){
      const f=require('fs').readFileSync(require('path').join(__dirname,slot.file));
      slot.model=read(f.buffer.slice(f.byteOffset,f.byteOffset+f.length),slot.count);
    }
    if(!slot.model)throw Error('पहले 3D मॉडल लोड करें।');
    return slot.model;
  }
  function project(pose,view,open,gaze,closed,key='kesar_v1',curve=0){
    let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
    const list=[],basis={};
    for(const g of get(key).groups){
      const {name,points:P,out:O,mat,rgb}=g,eye=name.startsWith('Eye');
      if((eye&&open<=.17)||(name==='Jaw'&&closed))continue;
      if(!basis[name]){
        const fn=pose[name]||pose[get(key).bones[name][0]],origin=view(fn(0,0,0));
        const axis=(...p)=>view(fn(...p)).map((x,i)=>x-origin[i]);
        basis[name]=[origin,axis(1,0,0),axis(0,1,0),axis(0,0,1)];
      }
      const [o,a,b,c]=basis[name],shine=['iris','eye','nose','gold'].includes(mat)?.43:.045;
      const offset=eye&&!['white','ink'].includes(mat)?gaze*.011:0;
      for(let i=0;i<P.length;i+=6){
        const x=P[i]+offset,y=P[i+1]+(name==='Jaw'?curve*(x/5.1)**2:0),z=P[i+2],u=P[i+3],v=P[i+4],w=P[i+5];
        const X=O[i]=o[0]+a[0]*x+b[0]*y+c[0]*z,Y=O[i+1]=o[1]+a[1]*x+b[1]*y+c[1]*z;
        O[i+2]=o[2]+a[2]*x+b[2]*y+c[2]*z;
        if(X<left)left=X;if(X>right)right=X;if(Y<bottom)bottom=Y;if(Y>top)top=Y;
        const nx=a[0]*u+b[0]*v+c[0]*w,ny=a[1]*u+b[1]*v+c[1]*w,nz=a[2]*u+b[2]*v+c[2]*w;
        const light=.64+.47*Math.max(0,-.43*nx+.69*ny+.58*nz)+.08*ny;
        const high=255*shine*Math.max(0,-.23*nx+.37*ny+.89*nz)**23+42*Math.max(0,.72*nx+.49*ny-.35*nz)**3;
        O[i+3]=rgb[0]*light+high+4;O[i+4]=rgb[1]*light+high;O[i+5]=rgb[2]*(light+.03)+high+3;
      }
      list.push(g);
    }
    return {left,right,top,bottom,list,open};
  }
  // Draw into the same depth buffer as held objects and lash strokes.
  function paint(mesh,pixels,depth,left,top,scale,width,height,stride){
    for(const {out:T,points:P,tri:F,name} of mesh.list){
      const eye=mesh.open<1&&name.startsWith('Eye'),open=mesh.open;
      for(let j=0;j<T.length;j+=6){T[j]=T[j]*scale-left-.5;T[j+1]=top-T[j+1]*scale-.5}
      for(let j=0;j<F.length;j+=3){
        const a=6*F[j],b=6*F[j+1],c=6*F[j+2],x=T[a],y=T[a+1];
        const bx=T[b]-x,by=T[b+1]-y,cx=T[c]-x,cy=T[c+1]-y,det=bx*cy-by*cx;
        if(det>=-1e-7)continue;
        const x0=Math.max(0,Math.ceil(Math.min(x,T[b],T[c]))),x1=Math.min(width-1,Math.floor(Math.max(x,T[b],T[c])));
        const y0=Math.max(0,Math.ceil(Math.min(y,T[b+1],T[c+1]))),y1=Math.min(height-1,Math.floor(Math.max(y,T[b+1],T[c+1])));
        for(let iy=y0;iy<=y1;iy++){
          let k=iy*stride+x0;
          for(let ix=x0;ix<=x1;ix++,k++){
            const u=((ix-x)*cy-(iy-y)*cx)/det,v=(bx*(iy-y)-by*(ix-x))/det,w=1-u-v;
            if(u<0||v<0||w<0)continue;
            const z=w*T[a+2]+u*T[b+2]+v*T[c+2];
            if(z<=depth[k])continue;
            if(eye){
              const h=(Math.abs(w*P[a]+u*P[b]+v*P[c])-10.2)/6.65;
              const f=(w*P[a+1]+u*P[b+1]+v*P[c+1]-64.3)/7.47;
              if(Math.abs(f-(1-open)*(-.15+.2*h*h))>open*Math.sqrt(Math.max(0,1-h*h*(1-open*open))))continue;
            }
            depth[k]=z;const i=4*k;
            for(let d=0;d<3;d++)pixels[i+d]=w*T[a+3+d]+u*T[b+3+d]+v*T[c+3+d];
            pixels[i+3]=255;
          }
        }
      }
    }
  }
  const api={load,get,project,paint};
  if(node)module.exports=api;else root.SVSKesar=api;
})(globalThis);
