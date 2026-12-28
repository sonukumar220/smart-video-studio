// Original spun forms. Project each profile at output resolution, with a depth
// buffer and smooth vertex illumination. No texture sheets or image inputs.
(function(root){
'use strict';
const catalog={"8":["premium-matka","मिट्टी का मटका"],"9":["premium-lota","पीतल का लोटा"],"10":["premium-thali","स्टील की थाली"],"11":["premium-cooking-pot","ढक्कन वाला बर्तन"],"38":["premium-water-bottle","पानी की बोतल"],"41":["premium-engraved-lota","नक्काशी वाला पीतल का लोटा"],"42":["premium-painted-matka","चित्रित मिट्टी का घड़ा"],"56":["premium-v3-brass-meal-thali","पीतल की भोजन थाली"],"57":["premium-v3-copper-water-lota","ताँबे का नक्काशीदार लोटा"],"73":["premium-dot-hundred-props-02","पीतल की मंदिर घंटी"],"86":["premium-dot-hundred-props-15","मिट्टी का तंदूर"],"91":["premium-dot-twohundred-props-a-04","अचार की बरनी"],"95":["premium-dot-twohundred-props-a-08","स्टील का थर्मस"],"120":["premium-dot-fivehundred-props-a-01","पीतल की सुराही"],"122":["premium-dot-fivehundred-props-a-03","तांबे की छोटी कटोरी"],"123":["premium-dot-fivehundred-props-a-04","मिट्टी की ढक्कन वाली हांडी"],"128":["premium-dot-fivehundred-props-a-09","पीतल का पूजा घंटा"],"129":["premium-dot-fivehundred-props-a-10","चाँदी का जल कलश"],"133":["premium-dot-fivehundred-props-a-14","मिट्टी की छोटी कुल्हड़ जोड़ी"],"135":["premium-dot-fivehundred-props-a-16","पारंपरिक पीतल परात"],"172":["premium-dot-fivehundred-props-d-05","पीतल का दूध माप"],"174":["premium-dot-fivehundred-props-d-07","तांबे की पानी बोतल"],"175":["premium-dot-fivehundred-props-d-08","स्टील का गिलास सेट"],"178":["premium-dot-fivehundred-props-d-11","बड़े भोजन का भगोना"],"182":["premium-dot-fivehundred-props-d-15","पीतल का चावल माप"],"193":["premium-dot-fivehundred-props-e-10","बाँस का फूलदान"],"210":["premium-dot-fivehundred-props-f-11","शिक्षक की मेज घंटी"],"215":["premium-dot-fivehundred-props-f-16","पानी की छोटी स्कूल बोतल"],"246":["premium-dot-fivehundred-props-h-15","प्राचीन मंदिर का छोटा घंटा"]};
const {sin,cos,PI,sqrt,hypot,abs,max,min}=Math,TAU=2*PI;
const paints={
 gold:[230,154,47,.94],copper:[213,101,55,.87],silver:[183,193,206,.94],iron:[56,61,69,.74],
 bronze:[150,94,42,.82],clay:[191,76,37,.06],sand:[229,144,81,.07],earth:[117,44,30,.08],
 cream:[250,226,180,.26],blue:[21,105,158,.4],red:[187,31,33,.31],jade:[11,137,128,.33],
 dark:[51,32,29,.11],wood:[137,70,27,.15],bamboo:[208,143,69,.19],soot:[39,26,25,.05]
};
function model(code){
 const parts=[];let angle=.225,dx=0,dz=0;
 function shell(color,points,pattern=null,smooth=2){
  let a=points;
  for(let i=0;i<smooth;i++){
   const b=[a[0]];
   for(let j=1;j<a.length;j++){
    const [x,y]=a[j-1],[u,v]=a[j];
    b.push([.75*x+.25*u,.75*y+.25*v],[.25*x+.75*u,.25*y+.75*v]);
   }
   b.push(a[a.length-1]);a=b;
  }
  parts.push({a,color,dx,dz,pattern});
 }
 function rim(c,r,h,w=1,depth=w){
  shell(c,Array.from({length:25},(_,i)=>[r+w*cos(TAU*i/24),h+depth*sin(TAU*i/24)]),null,0)
 }
 function bead(c,w,h,v=w,x=0){
  dx+=x;shell(c,Array.from({length:25},(_,i)=>[w*sin(PI*i/24),h-v*cos(PI*i/24)]),null,0);dx-=x;
 }
 function foot(c,r,h=0){shell(c,[[0,h],[r-1,h],[r,h+1],[r,h+3],[r-2,h+4],[0,h+4]])}
 function pot(c,base,maxR,mid,neck,shoulder,top,lip,design){
  foot(c,base);
  shell(c,[[0,1],[base,2],[maxR,mid*.48],[maxR,mid],[maxR*.98,mid+(shoulder-mid)*.46],[neck,shoulder],[neck,top-4],[lip,top],[lip-2,top+1],[neck-3,top-3],[neck-3,shoulder],[maxR-4,mid+4],[base-2,6],[0,5]],design,3);
  rim(c,lip-1,top,1.9);rim(c,base-1,3,1);
 }
 function cylinder(c,r,s,h,p){
  foot(c,r);shell(c,[[0,1],[r,1],[r,5],[s,h-3],[s,h],[s-2,h],[s-2,h-3],[r-2,5],[0,4]],p,1);rim(c,s-1,h,1.2);
 }
 function cap(c,r,y,h,accent=c){
  shell(c,[[0,y],[r,y],[r,y+2],[r*.9,y+h*.62],[r*.44,y+h],[0,y+h]]);
  rim(accent,r,y+1,1.2);foot(accent,5,y+h-1);bead(c,6,y+h+5,4)
 }
 function plate(c,r,h,b,p){
  angle=.49;foot(c,b);
  shell(c,[[0,2],[b,2],[r-4,4],[r-2,h],[r,h+1],[r-1,h+2],[r-4,h+1],[r-6,6],[b,5],[0,5]],p,2);
  rim(c,r-1,h+1,1.35);rim(c,b,5,.8);
 }
 function bell(c,r,h,style){
  angle=-.14;
  bead('bronze',r*.17,2,r*.26);
  shell('dark',[[0,0],[2,0],[2,h],[0,h]]);
  shell(c,[[r-2,0],[r,1],[r,4],[r*.68,h*.24],[r*.62,h*.76],[r*.45,h],[0,h],[0,h-4],[r*.48,h-5],[r*.57,h*.25],[r-5,1],[r-2,0]],style);
  rim(c,r-1,2,1.4);rim(c,r*.656,h*.53,.95);rim(c,r*.646,h*.57,.7);foot(c,r*.26,h-1);
 }
 switch(code){
 case 8:pot('clay',20,49,38,22,67,79,31,[38,8,16,'earth','sand',1]);rim('earth',23,70,1.4);break;
 case 9:pot('gold',22,41,32,24,53,64,34);rim('gold',26,55,1);break;
 case 10:plate('silver',62,12,38);rim('silver',55,5.5,.7);break;
 case 11:cylinder('silver',39,41,43);rim('iron',40,36,1.8);cap('silver',43,43,9,'iron');bead('iron',6.3,57,4.5);break;
 case 38:cylinder('jade',22,22,74,[37,12,12,'cream','blue',2]);shell('jade',[[0,72],[22,72],[22,81],[12,91],[12,98],[0,98]]);foot('cream',14,96);shell('blue',[[0,99],[14,99],[14,112],[0,112]]);rim('cream',13,109,.6);break;
 case 41:pot('gold',19,43,35,20,60,71,33,[35,12,20,'bronze','cream',2]);rim('gold',21,63,2);rim('bronze',21,60,.85);break;
 case 42:pot('clay',17,42,39,17,71,88,25,[39,18,14,'jade','cream',3]);rim('cream',19,77,1.3);rim('jade',24,88,2);rim('cream',18,80,1);break;
 case 56:plate('gold',55,10,35);rim('bronze',44,5.5,.6);rim('gold',46,5.7,1);rim('gold',49,6.1,.7);break;
 case 57:pot('copper',26,44,27,28,45,57,35,[27,8,24,'earth','gold',1]);rim('gold',29.4,49,1.3);rim('gold',34,57,1.7);break;
 case 73:bell('gold',33,52,[17,5,21,'bronze','gold',1]);rim('gold',9,62,3);bead('gold',6,59);shell('gold',[[0,59],[4,59],[4,75],[0,75]]);bead('gold',5,76);break;
 case 86:angle=.36;pot('sand',33,47,37,34,65,73,37);rim('earth',36,73,3);rim('clay',46,39,2);rim('clay',43,21,1.5);shell('soot',[[0,49],[35,49],[35,50],[0,50]]);break;
 case 91:cylinder('cream',31,34,63,[28,6,14,'blue','gold',1]);shell('wood',[[0,57],[35,57],[35,64],[25,71],[25,74],[0,74]]);cap('wood',29,74,8,'dark');rim('wood',32,9,1.9);break;
 case 95:cylinder('silver',22,21,93);rim('iron',21,5,2,4);shell('iron',[[0,88],[22,88],[22,96],[19,99],[19,104],[0,104]]);shell('silver',[[0,98],[21,98],[20,124],[0,124]]);rim('iron',20,102,1);rim('iron',20,106,.6);break;
 case 120:pot('gold',20,39,35,10,80,121,18,[35,11,18,'bronze','cream',3]);rim('gold',12,84,2);rim('bronze',10.5,104,1.6);rim('gold',11,110,2);rim('gold',11,96,1);break;
 case 122:angle=.415;foot('copper',19);shell('copper',[[0,1],[20,2],[37,9],[42,35],[40,35],[35,12],[19,5],[0,5]],null,3);rim('gold',41,35,1.25);break;
 case 123:pot('clay',24,49,27,33,45,51,43,[25,5,24,'earth','sand',1]);cap('clay',43,52,12,'earth');break;
 case 128:bell('gold',26,38);shell('gold',[[0,38],[8,38],[4,54],[5,70],[9,77],[0,77]]);rim('gold',7,47,2);rim('gold',7,69,1.4);bead('gold',7,81,9);break;
 case 129:pot('silver',20,37,34,21,56,73,32,[34,11,20,'iron','silver',3]);rim('silver',23,62,2);rim('silver',24,66,1);foot('silver',23,-3);break;
 case 133:for(let i of [-1,1]){dx=i*22;dz=i*6;cylinder('clay',13,21,41);rim('sand',20,41,1.65);rim('earth',19,33,.85);rim('earth',18.6,31,.6)}break;
 case 135:angle=.44;foot('gold',40);shell('gold',[[0,1],[41,2],[51,7],[62,22],[59,22],[50,10],[40,5],[0,4]]);rim('gold',61,22,2);rim('gold',42,5.5,.9);break;
 case 172:cylinder('gold',23,26,62);rim('gold',25,48,1.25);rim('bronze',24,25,.8);rim('gold',24,8,1.2);break;
 case 174:pot('copper',21,23,40,14,87,96,15);shell('copper',[[0,94],[16,94],[16,108],[15,110],[0,110]]);rim('dark',15,95,1);rim('gold',15.6,105,.6);break;
 case 175:for(let i of [-1,0,1]){dx=i*31;dz=i===0?26:-10;cylinder('silver',13,17,49);rim('silver',16.5,40,.7);rim('silver',16.5,37,.5)}break;
 case 178:angle=.33;cylinder('silver',43,44,55);rim('silver',46,55,4,1.5);rim('iron',43.6,48,.7);rim('silver',44,46,1);break;
 case 182:cylinder('gold',32,37,30);rim('gold',32,3,2);rim('bronze',35,19,.75);rim('gold',36,24,.8);break;
 case 193:cylinder('bamboo',18,19,98,[52,20,14,'wood','sand',3]);for(const h of [9,14,84,89])rim('wood',18.6,h,1.6);rim('wood',18,97,1.7);break;
 case 210:angle=.18;foot('iron',42);shell('iron',[[0,3],[43,3],[42,11],[35,13],[0,13]]);rim('gold',41,9,1);
 shell('silver',[[0,14],[36,14],[36,22],[28,39],[14,47],[0,47]],null,3);rim('silver',35,16,1.8);foot('iron',6,46);bead('silver',9,52,3);break;
 case 215:cylinder('red',24,25,62,[30,14,9,'cream','blue',2]);shell('red',[[0,60],[25,60],[24,72],[17,73],[0,73]]);shell('blue',[[0,69],[24,69],[22,83],[13,86],[0,86]]);rim('cream',24,72,2);bead('cream',8,86,6);break;
 case 246:bell('bronze',28,32,[12,4,13,'dark','gold',3]);bead('gold',7,38,6);bead('bronze',4.5,46);rim('gold',19,20,.85);break;
 }
 return {parts,angle};
}
const models=new Map();
function shape(code){
 if(models.has(code))return models.get(code);
 const m=model(code),s=sin(m.angle),c=cos(m.angle);
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(const {a,dx,dz} of m.parts)for(const [r,y] of a){
  x0=min(x0,dx-r);x1=max(x1,dx+r);
  y0=min(y0,-y*c+dz*s-abs(s)*r);y1=max(y1,-y*c+dz*s+abs(s)*r);
 }
 const out={...m,s,c,w:x1-x0,h:y1-y0,x:(x0+x1)/2,y:(y0+y1)/2};
 models.set(code,out);return out;
}
const entries=Object.entries(catalog).map(([key,[source,name]])=>{
 const code=+key,m=shape(code),portrait=m.h>m.w;
 return {id:'uhd-'+source,source,code,name,kind:'prop',category:'मूल 4K • बर्तन और सजावट',search:source,rect:[0,0,portrait?2160:3840,portrait?3840:2160]};
});
function draw(canvas,code){
 const W=canvas.width,H=canvas.height,ctx=canvas.getContext('2d'),m=shape(code);
 const k=.89*min(W/m.w,H/m.h),w=min(W,Math.ceil(k*m.w)+4),h=min(H,Math.ceil(k*m.h)+4);
 const img=ctx.createImageData(w,h),pixels=img.data,z=new Float32Array(w*h);z.fill(-Infinity);
 const cx=w*.5-k*m.x,cy=h*.5-k*m.y,hi=max(W,H)>1024;
 // Rasterize both sides of every ring into one depth-tested surface.
 let motif;
 function tri(a,b,c){
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-vx*uy;
  if(abs(det)<1e-9)return;
  const left=max(0,Math.ceil(min(a[0],b[0],c[0]))),right=min(w-1,Math.floor(max(a[0],b[0],c[0])));
  const bottom=min(h-1,Math.floor(max(a[1],b[1],c[1])));
  for(let y=max(0,Math.ceil(min(a[1],b[1],c[1])));y<=bottom;y++){
   const dy=y-a[1];
   for(let x=left;x<=right;x++){
    const dx=x-a[0],u=(dx*vy-dy*vx)/det,v=(ux*dy-uy*dx)/det,t=1-u-v;
    if(u<-.00001||v<-.00001||t<-.00001)continue;
    const depth=t*a[2]+u*b[2]+v*c[2],ix=y*w+x;
    if(depth<=z[ix])continue;
    z[ix]=depth;const p=ix*4;
    if(motif&&a[10]>0){
     const band=(t*a[7]+u*b[7]+v*c[7]-motif[0])/motif[1];
     if(abs(band)<=1){
      const theta=t*a[6]+u*b[6]+v*c[6],wave=cos(theta*motif[2]),bnd=abs(band);
      const tile=abs(bnd*1.45+Math.acos(wave)/PI-1);
      const kind=motif[5],ink=motif[4],base=motif[3];
      let paint;
      if(bnd>.86)paint=ink;
      else if(bnd>.74)paint=base;
      else if(kind===1){if(tile<.12||bnd<.13&&wave>.82)paint=base}
      else if(kind===2){if(abs(band-.37*wave)<.105||abs(band+.42*wave)<.085||bnd<.11&&abs(wave)>.72)paint=ink}
      else paint=abs(band-.46*wave)<.08||tile<.10||bnd<.12&&wave>.65?ink:base;
      if(paint){
       const col=paints[paint],light=t*a[8]+u*b[8]+v*c[8],shine=(t*a[9]+u*b[9]+v*c[9])*.63;
       pixels[p]=light*col[0]+shine;pixels[p+1]=light*col[1]+shine;pixels[p+2]=light*col[2]+shine;pixels[p+3]=255;
       continue;
      }
     }
    }
    pixels[p]=t*a[3]+u*b[3]+v*c[3];pixels[p+1]=t*a[4]+u*b[4]+v*c[4];pixels[p+2]=t*a[5]+u*b[5]+v*c[5];pixels[p+3]=255;
   }
  }
 }
 function glow(t){return 1/(1+t*t)}
 for(const {a,color,pattern,dx,dz} of m.parts){
  motif=pattern;const n=hi?480:112;
  const rings=[];
  for(let i=0;i<a.length;i++){
   const [r,y]=a[i],[r1,y1]=a[i+1]||a[i];
   const count=max(1,Math.ceil(hypot(r1-r,y1-y)/(hi?1.4:2.0)));
   for(let j=0;j<count;j++){
    const f=j/count;
    rings.push([r+(r1-r)*f,y+(y1-y)*f,i,f]);
   }
  }
  let last;
  const normals=a.map(([r,y],i)=>{
   const [x1,y1]=a[i-1]||a[i],[x2,y2]=a[i+1]||a[i];
   const len=hypot(x2-x1,y2-y1)||1;
   return [(y2-y1)/len,(x1-x2)/len]
  });
  for(const [r,y,i,f] of rings){
   const [p,q]=normals[i],[p2,q2]=normals[i+1]||normals[i];
   const nr=p+(p2-p)*f,ny=q+(q2-q)*f;
   const row=[];
   for(let j=0;j<=n;j++){
    const theta=TAU*j/n,x=sin(theta),d=cos(theta);
    const [red,green,blue,metal]=paints[color];
    let dim=1;
    const nx=x*nr,nz=d*nr;
    const light=max(0,-.53*nx+.65*ny+.54*nz);
    const front=abs(nz*m.c+ny*m.s);
    const edge=(1-min(1,front))**3;
    const key=glow((nx+.43)*7)*glow((ny-.28)*5);
    const strip=glow((nx+.62)*15)+.68*glow((nx-.87)*20);
    const shine=glow((ny-.41)*18)+.45*glow((ny+.23)*12);
    const sky=.88+.2*ny+.17*cos(9*nx+.6)-.20*glow((ny+.08)*19);
    const intensity=(.39+.73*light)*(1-metal)+metal*(sky*.64+.27*light+strip*.52+.28*shine);
    const spec=(key*(.18+metal*.56)+strip*.16*metal+shine*.21*metal+edge*.23)*244;
    if(nr<-.52)dim=.47+.29*max(0,x);
    const br=dim*intensity;
    const vertex=[cx+k*(dx+x*(r)),cy+k*((dz+d*(r))*m.s-y*m.c),y*m.s+(dz+d*(r))*m.c,
     br*red+spec*dim,br*green+spec*dim,br*blue+spec*dim*(.83+.24*x)+edge*21,theta,y,br,spec*dim,nr];
    row.push(vertex);
    if(last&&j){tri(last[j-1],last[j],vertex);tri(last[j-1],vertex,row[j-1])}
   }
   last=row;
  }
 }
 ctx.clearRect(0,0,W,H);ctx.putImageData(img,Math.floor((W-w)/2),Math.floor((H-h)/2));
}
const api={entries,draw,shape};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SVSVessels=api;
})(globalThis);
