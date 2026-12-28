// Farm props. Draw geometry at the destination resolution, including previews.
(function(root){
'use strict';
function illustration(c,id){
 const ink='#283451',paper='#fff6cf',pi=Math.PI,tau=2*pi,colors=['#dd3544','#ff9135','#f4c431','#27a385','#147eca','#7046b6'];
 const grad=(x,y,X,Y,...a)=>{const g=c.createLinearGradient(x,y,X,Y);a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g};
 const gold=grad(-80,0,80,0,'#97561e','#ffd676','#fff3b3','#db8737','#a46428'),metal=grad(-58,0,58,0,'#374560','#e1f5fe','#7a95aa','#ebfaff','#485c74');
 function paint(f,s,w=1){if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}}
 function box(x,y,w,h,r,f,s,d){c.beginPath();c.roundRect(x,y,w,h,r);paint(f,s,d)}
 function dot(x,y,r,h,f,s,w){c.beginPath();c.ellipse(x,y,r,h,0,0,tau);paint(f,s,w)}
 function path(a,f,s,w){c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);paint(f,s,w)}
 const line=(a,s=ink,w=2)=>path(a,null,s,w);
 function at(x,y,r,k,fn){c.save();c.translate(x,y);c.rotate(r);c.scale(k,k);fn();c.restore()}
 c.lineJoin=c.lineCap='round';
 function wood(x,y,w,h,r=4){
 box(x,y,w,h,r,grad(x,y,x,y+h,'#ffcf83','#ce7836','#a55025','#713519'),'#633320',1.6);
 for(let i=1;i<5;i++){const t=y+h*i/5;line([x+5,t,x+w*.4,t+Math.sin(i)*1.2,x+w-5,t],'#fff6ce44',.8)}
 }
 const soil='#63311e',green='#285f3d',steel=grad(-40,0,40,0,'#192840','#849eb0','#495d71','#dcebf0','#233647');
 let seed=id;
 function rand(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
 function leaf(x,y,a,size,brown=false){
  at(x,y,a,size,()=>{
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-26,-18,0,-44);c.quadraticCurveTo(21,-21,0,0);
   paint(grad(-12,0,12,0,...(brown?['#953a21','#fca735','#aa5921']:['#216442','#9dcc3b','#367635'])),brown?soil:green,1);
   line([0,1,0,-37],brown?'#954626':green,1.5);
   for(let d of [-1,1])for(let n=0;n<3;n++)line([0,-8-n*7,d*(8-n),-16-n*7],brown?'#954626':green,.7)
  })
 }
 function sprout(x,y,k){
  at(x,y,0,k,()=>{line([0,0,2,-21],green,3);leaf(0,-8,-1,.8);leaf(2,-15,.8,.72);leaf(1,-21,-.15,.58)})
 }
 function basket(){
  c.save();c.beginPath();c.moveTo(-101,-3);c.quadraticCurveTo(-89,80,0,76);c.quadraticCurveTo(89,80,101,-3);c.quadraticCurveTo(0,26,-101,-3);
  paint(grad(-95,0,95,0,'#753218','#ffbc53','#d08530','#672b15'),soil,3);c.clip();
  for(let j=-16;j<=16;j++)for(let d of [-1,1])line([j*11,0,j*11+d*63,84],d>0?'#fff3ac99':'#723819aa',2);
  c.restore();c.beginPath();c.moveTo(-102,-3);c.quadraticCurveTo(0,26,102,-3);paint(null,soil,10);paint(null,'#e7a345',6);
 }
 function grain(rice){
  const col=rice?'#999033':'#b66617';
  line([0,44,0,-48],col,1.8);
  for(let n=0;n<8;n++)for(let d of [-1,1]){
   at(0,-10-n*5.5,d*(.67-n*.055),1,()=>{
    line([0,0,0,-21],col,.7);dot(0,-6,2.6,6,rice?'#ecd461':'#ffbd39',col,.85)
   })
  }
 }
 function tool(small){
  wood(-6,-87,12,118);box(-8,10,16,27,3,steel,ink);
  c.beginPath();c.moveTo(-33,30);c.lineTo(33,30);c.quadraticCurveTo(38,75,0,101);c.quadraticCurveTo(-38,75,-33,30);paint(steel,ink,2);
  line([-29,35,29,35],'#f5fbff',1.5);line([0,34,0,78],'#d4e5e8',2);
  if(!small){path([-6,-77,-21,-103,21,-103,6,-77,-6,-77],null,ink,6);wood(-25,-109,50,11)}
 }
 function weave(x,y,w,h,step,dy){
  c.save();c.translate(x,y);c.transform(1,0,dy,1,0,0);
  box(0,0,w,h,3,'#bb6522',soil,2);
  for(let i=1;i<h;i+=step)line([1,i,w-1,i],'#ffc05b',step*.56);
  for(let j=1;j<w;j+=step)for(let i=1;i<h;i+=step){
   const even=(Math.floor(i/step)+Math.floor(j/step))%2;
   line([j,i,j,Math.min(h,i+step*(even?.7:.2))],even?'#ffeb91':'#9e481e',step*.52)
  }
  c.restore()
 }
 function jewel(x,y,k){
  at(x,y,0,k,()=>{
   for(let i=0;i<8;i++)at(0,0,i*pi/4,1,()=>dot(0,-9,3.6,7,'#ffdf78',soil,.65));
   dot(0,0,5,5,'#149294',paper,1.5)
  })
 }
 function hoop(x,y,rx,ry){
  c.beginPath();c.ellipse(x,y,rx,ry,0,pi,2*pi);paint(null,soil,9);paint(null,'#e9ab55',5);
 }
 function wheel(x,y,r){
  at(x,y,0,r/44,()=>{
   for(let i=0;i<12;i++)at(0,0,i*pi/6,1,()=>wood(0,-3,44,6,2));
   dot(0,0,44,44,null,ink,10);dot(0,0,44,44,null,'#cf7032',6);
   dot(0,0,10,10,gold,soil,2);dot(0,0,4,4,steel,ink)
  })
 }
 const red=grad(-60,0,65,0,'#7a1728','#f94b41','#b51e31','#680f25');
 const sea=grad(0,-102,0,80,'#3fcbbe','#097a82','#0a4158');
 const enamel=grad(0,-80,0,80,'#5a6685','#232945','#11182f');
 function dial(x,y,r){
  dot(x,y,r,r,enamel,soil,2);dot(x,y,r*.78,r*.78,metal,ink,1.2);
  line([x,y-r*.6,x,y-r*.27],paper,2)
 }
 function gleam(x,y,r){
  line([x-r,y+r,x+r,y-r],'#ffffff88',6);
  line([x-r+12,y+r,x+r+7,y-r+5],'#ffffffaa',2)
 }
 function cushion(x,y,k){
  at(x,y,-.11,k,()=>{
   c.beginPath();c.moveTo(-48,-48);
   c.bezierCurveTo(-26,-37,22,-56,48,-48);
   c.bezierCurveTo(37,-26,56,22,48,48);
   c.bezierCurveTo(26,37,-22,56,-48,48);
   c.bezierCurveTo(-37,26,-56,-22,-48,-48);
   c.closePath();paint(red,soil,3);c.save();c.clip();
   for(let i=-9;i<10;i++)for(let d of [-1,1])line([i*10,-52,i*10+52*d,52],'#ffda6877',1.2);
   c.restore();
   path([-35,0,0,-36,35,0,0,36,-35,0],sea,paper,2);
   jewel(0,0,1.3)
  })
 }
 function keyhole(x,y){
  dot(x,y,8,8,ink,soil);path([x,y-3,x+7,y+21,x-7,y+21,x,y-3],ink)
 }
 function pump(x,y,w,h){box(x,y,w,h,4,grad(x,y,x+w,y,'#8d1223','#ff7562','#d82336','#790c20'),soil,2)}
 switch(id){
 case 61:
  pump(-32,-76,42,185);pump(-49,103,77,12);pump(-40,91,58,16);
  pump(-39,-52,55,39);pump(-34,-89,46,46);pump(-40,-93,59,13);
  for(let y of [-16,8,75])pump(-36,y,49,7);
  line([-31,-34,-86,-34,-86,-15],soil,21);line([-31,-34,-86,-34,-86,-15],'#de273a',16);
  line([-35,-38,-89,-38,-89,-18],'#ff9171',3);
  pump(-99,-17,26,8);
  line([-10,-69,26,-95,72,-60,96,35],ink,12);line([-10,-69,26,-95,72,-60,96,35],'#db4338',8);
  at(95,28,-.23,1,()=>box(-7,-21,14,49,5,enamel,ink,2));
  for(let [x,y] of [[-11,-69],[25,-95],[-11,-34]])dial(x,y,8);
  break;
 case 65:
  at(-34,-1,.1,1,()=>{
   line([-37,-2,-37,-45],ink,19);line([37,-2,37,-45],ink,19);
   c.beginPath();c.arc(0,-45,37,pi,tau);paint(null,ink,19);paint(null,metal,14);
   for(let x of [-37,37])line([x,0,x,-45],metal,14);
   box(-62,-20,124,101,17,gold,soil,3);
   box(-53,-10,106,81,11,null,soil,1);
   for(let x of [-44,44])for(let y of [0,61])dot(x,y,4,4,gold,soil);
   dot(0,30,30,30,gold,soil,2);keyhole(0,25)
  });
  at(78,-18,.46,1,()=>{
   box(-6,-15,12,98,5,gold,soil,2);
   for(let y of [51,69])box(1,y,18,11,2,gold,soil);
   dot(0,-34,24,24,null,soil,15);dot(0,-34,24,24,null,'#e5a539',11);box(-12,-4,24,8,2,gold,soil)
  });break;
 case 74:
  c.beginPath();c.moveTo(-112,-8);c.quadraticCurveTo(-107,-72,-76,-72);c.lineTo(76,-72);c.quadraticCurveTo(107,-72,112,-8);c.closePath();
  paint(grad(0,-72,0,-7,'#ebaa55','#9d411d','#64220e'),soil,3);
  for(let j=0;j<4;j++)wood(-111,j*19-7,222,19,2);
  for(let y of [-48,-31])line([-100,y,100,y],soil,2);
  for(let x of [-78,78]){
   box(x-11,-73,22,145,5,enamel,ink,2);
   for(let y of [-60,-38,11,33,56])dot(x,y,4,4,gold,soil)
  }
  for(let y of [-14,64])box(-115,y,230,11,3,gold,soil,2);
  box(-21,-22,42,63,8,gold,soil,2);keyhole(0,3);
  for(let x of [-95,95])box(x-15,73,30,7,2,soil);
  break;
 case 75:
  path([-110,67,-74,-44,74,-44,110,67,-110,67],enamel,ink,3);
  box(-113,58,226,19,9,steel,ink,3);
  for(let i=0;i<12;i++)dot(-86-i*2,-34+8*i,10,6,null,ink,4);
  line([-97,-39,-76,-68,76,-68,97,-39],ink,30);
  line([-91,-60,-78,-73,76,-73,91,-60],'#607082',4);
  for(let d of [-1,1])at(d*91,-42,-d*.34,1,()=>{box(-21,-24,42,40,16,enamel,ink,2);box(-27,2,54,14,6,steel,ink,2)});
  at(0,10,0,1,()=>{c.scale(1,.79);dot(0,0,58,58,gold,ink,3);dot(0,0,29,29,paper,soil,3);
   for(let i=0;i<10;i++)at(0,0,i*.554+.28,1,()=>dot(0,-44,9,9,ink,soil));
   line([-43,-36,-22,-16],metal,7);line([-16,-5,16,-5],soil,2);line([-13,6,13,6],soil,2)
  });break;
 case 78:
  at(0,0,-.32,1,()=>{
   box(-143,-13,286,26,6,grad(0,-13,0,13,'#a05619','#ffdb65','#b05d14'),soil,2);
   dot(-141,0,4,12,soil,'#ebad3a',2);
   for(let i of [-128,-119,-87,94,103,131]){box(i,-14,7,28,1,'#b62025',soil);line([i+4,-13,i+4,13],paper,.8)}
   for(let i of [-102,-47,-29,-11,7,25,43,61])dot(i,-2,5,5,'#311e19','#b4651d');
   for(let i=0;i<4;i++){line([108,13,101-i*8,43+i*2],colors[i],2);dot(101-i*8,43+i*2,6,6,colors[i],soil)}
  });break;
 case 97:
  line([0,-104,0,83],ink,8);line([0,-104,0,83],metal,4);
  c.beginPath();c.arc(18,82,18,0,pi);paint(null,soil,12);paint(null,'#cb5525',7);
  for(let j=-3;j<3;j++){
   const edge=i=>[42*i,-15-7*Math.abs(i)];
   c.beginPath();c.moveTo(0,-95);c.quadraticCurveTo(42*j,-90,...edge(j));
   c.quadraticCurveTo(42*j+21,-41-5*Math.abs(j),...edge(j+1));
   c.quadraticCurveTo(42*(j+1),-90,0,-95);paint(j%2?red:grad(0,-96,0,-15,'#fffbe6','#d7c6bb'),soil,1.5);
   dot(...edge(j),3,3,soil)
  }
  dot(126,-36,3,3,soil);dot(0,-96,6,6,gold,soil);break;
 case 99:
  for(let d of [-1,1]){at(50*d,-66,d*.62,1,()=>{box(-5,-32,10,58,4,gold,soil);box(-36,-23,72,31,16,red,soil,3);box(-38,0,76,9,4,gold,soil)});line([d*36,52,d*53,90],soil,10)}
  box(-6,-95,12,35,4,gold,soil);box(-18,-103,36,11,5,gold,soil);
  dot(0,0,82,82,red,soil,3);dot(0,0,70,70,paper,soil,3);
  for(let i=0;i<60;i++)at(0,0,i*pi/30,1,()=>line([0,-65,0,-(i%5?62:55)],ink,i%5?1:4));
  line([-31,-20,0,0,37,-31],ink,6);line([0,0,-16,48],'#ce2d33',2);dot(0,0,6,6,gold,soil);break;
 case 100:
  hoop(0,-72,23,37);
  for(let i=-6;i<=6;i++)line([i*1.3,57,i*3,111-Math.abs(i)],colors[i%2?0:1],3);
  dot(0,-3,81,78,grad(-81,0,81,0,'#94283c','#ff6a27','#ffe78b','#fe6327','#9b1833'),soil,2);
  for(let j=-6;j<7;j++){let w=80*Math.sqrt(1-(j/7)**2);c.beginPath();c.moveTo(-w,11*j-3);c.quadraticCurveTo(0,11*j+11,w,11*j-3);paint(null,'#a12e2099',1.6)}
  for(let y of [-84,67])box(-36,y,72,14,4,gold,soil,2);
  jewel(0,0,1.8);break;
 case 184:
  box(-71,-95,142,57,11,null,soil,10);box(-71,-95,142,57,11,null,'#de9d44',3);
  wood(-120,-65,240,140,17);box(-109,-55,218,119,11,ink,gold,4);
  dot(-47,4,53,53,soil,gold,4);
  for(let i=-6;i<=6;i++){const w=Math.sqrt(2401-64*i*i);line([-47-w,4+i*8,-47+w,4+i*8],'#e3b880',4)}
  box(16,-40,80,42,4,paper,soil,2);
  for(let j=0;j<14;j++)line([23+5*j,-35,23+5*j,j%3?-26:-17],soil,1.4);
  line([51,-36,51,-1],colors[0],3);
  for(let x of [34,79])dial(x,33,18);
  break;
 case 185:
  dot(0,94,69,15,gold,soil,2);box(-8,-46,16,143,5,gold,soil,2);
  for(let y of [23,71])dot(0,y,16,10,gold,soil);
  line([47,-35,47,51],soil,2);dot(47,52,5,7,gold,soil);
  dot(0,-105,9,12,gold,soil);
  path([-52,-101,52,-101,93,1,-93,1,-52,-101],grad(-86,0,86,0,'#91491c','#ffcf58','#fff8bf','#ee8b22','#a04819'),soil,2);
  for(let i=-6;i<=6;i++)line([i*8,-99,i*14,0],'#9c491366',2);
  box(-95,-4,190,9,4,gold,soil);box(-55,-105,110,9,4,gold,soil);break;
 case 186:
  for(let x of [-115,88])wood(x,-78,27,156);
  for(let y of [-78,51])wood(-115,y,230,27);
  box(-98,-62,196,124,1,null,'#ffdb7f',5);box(-90,-52,180,104,1,null,soil,4);
  for(let x of [-101,101])for(let y of [-64,64])jewel(x,y,.84);
  break;
 case 187:cushion(0,0,2.22);break;
 case 188:
  for(let x of [-78,63])wood(x,71,15,37);
  box(-84,-111,168,191,38,sea,ink,3);box(-72,-98,144,128,32,null,'#ffd785',2);
  for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)dot(i*43,-72+j*35,4,4,'#075165','#84ded0');
  for(let x of [-85,85]){box(x-20,-11,40,91,18,sea,ink,3);dot(x,-7,21,21,sea,ink,2);dot(x,-7,12,12,null,paper,2)}
  box(-70,21,140,44,14,sea,ink,2);line([-61,46,61,46],paper,1);wood(-89,71,178,14);break;
 case 190:
  wood(-122,-48,244,14);for(let i=-5;i<=5;i++)wood(i*20-4,-39,8,57);
  for(let x of [-118,104]){wood(x,-63,14,133);dot(x+7,-60,10,10,gold,soil)}
  box(-110,-4,220,35,12,sea,ink,2);wood(-124,27,248,20);
  for(let i of [-85,-43,0,43,85])jewel(i,36,.53);
  for(let d of [-1,1])at(90*d,-19,.18*d,.45,()=>cushion(0,0,1));break;
 case 197:
  box(-11,31,22,95,10,gold,soil,2);dot(0,120,16,10,gold,soil,2);
  dot(0,-34,83,97,gold,soil,3);dot(0,-34,69,82,grad(-60,-122,43,56,'#9fc5da','#effaff','#a4b6dc'),soil,3);
  gleam(-20,-63,21);gleam(21,-11,14);
  for(let i=0;i<32;i++)dot(76*Math.cos(i*pi/16),-34+90*Math.sin(i*pi/16),3,3,gold,soil);
  jewel(0,61,1.08);break;
 case 199:
  path([-116,42,-71,-24,91,-24,111,42,-116,42],steel,ink,3);
  box(-122,41,237,16,4,metal,ink,2);box(-82,-33,187,11,5,enamel,ink,2);
  line([-50,-32,-39,-74,62,-74,73,-32],ink,11);wood(-49,-88,122,24,10);
  for(let i=-3;i<=3;i++)dot(24*i,12,8,8,'#101529','#d59d66',2);
  box(94,-48,15,38,4,gold,soil);break;

 case 12:case 93:{
  const cot=id===12,w=cot?211:154,x=-w/2;
  for(let j of [0,1])for(let i of [0,1]){
   const u=x+i*w+(j?-16:16),v=j?14:-44;
   wood(u-7,v-13,14,65);dot(u,v-14,8,6,gold,soil);
   for(let d of [9,34,42])box(u-8,v+d,16,5,2,cot?'#b82e27':green,soil);
   dot(u,v+52,8,5,soil);
  }
  weave(x+16,-44,w,58,cot?5:8,-32/58);
  for(let j of [0,1]){
   const u=x+(j?-16:16),v=j?14:-44;
   wood(u,v-5,w,10);
   for(let i=9;i<w-5;i+=8)line([u+i,v-5,u+i-1,v+5],paper,2)
  }
  if(cot)at(60,-14,.22,1,()=>{box(-22,-25,44,50,10,'#e04438',soil,2);jewel(0,0,1);for(let x of [-16,16])line([x,-20,x,20],paper,2)});
  break}
 case 13:
  at(0,0,.27,1,()=>{
   for(let i=-37;i<=37;i++){
    const y=116-rand()*15;
    line([i*.24,-87,i*.39,9,i*1.32,y],['#914422','#f6b740','#c97822','#ffdb8c'][Math.floor(rand()*4)],2.8)
   }
   box(-13,-122,26,119,9,grad(-13,0,13,0,'#144163','#27bebd','#144163'),ink,2);
   for(let i of [-110,-98,-30,-22,-14])box(-14,i,28,6,1,gold,soil);
   dot(0,-115,4,4,ink,paper)
  });break;
 case 14:
  at(0,0,-.12,1,()=>{
   for(let i=-55;i<56;i+=4)line([-124,i,122,i],soil,1.8);
   weave(-99,-57,209,114,4,0);
   for(let i of [-91,-80,87,98])box(i,-57,6,114,2,'#ad2830',soil);
   for(let y of [-46,46])for(let i=-65;i<74;i+=14)path([i-6,y,i,y-6,i+6,y,i,y+6,i-6,y],green);
   box(-111,-62,33,124,12,gold,soil,2);
   for(let i of [-52,-43,39,48])box(-111,i,33,5,1,'#c23828');
   for(let i=0;i<4;i++)dot(-94,55,16-i*4,9-i*2,i%2?'#e8a338':soil)
  });break;
 case 16:
  hoop(0,-32,74,85);box(-26,-123,52,12,6,steel,ink);
  dot(0,-31,82,21,soil,'#eca750',4);
  for(let i=-5;i<=5;i++){
   const x=i*14.8,b=1-i*i/30,y=-32+18*b;
   path([x-8,y-3,x+8,y-3,x*.76+6,75+b*16,x*.76-6,75+b*16,x-8,y-3],grad(x-8,0,x+8,0,'#a55020','#fabb62','#b55320'),soil,1)
  }
  for(let y of [1,61]){let w=y===1?76:64;c.beginPath();c.moveTo(-w,y);c.quadraticCurveTo(0,y+34,w,y);paint(null,ink,13);paint(null,steel,10);for(let x of [-.9,-.45,0,.45,.9])dot(w*x,y+17*(1-x*x),2,2,paper,ink)}
  break;
 case 19:hoop(0,-3,91,96);dot(0,-3,102,16,soil,'#e5a03a',6);basket();jewel(0,36,1.1);break;
 case 20:
  for(let j of [-1,1])for(let i of [-1,1])at(i*(j===1?59:38),j*15-43,-i*.16,1,()=>{wood(-9,0,18,116);for(let y of [22,79,106])box(-10,y,20,6,2,gold,soil)});
  wood(-74,27,148,11);box(-99,-65,198,37,16,grad(-99,0,99,0,'#78301b','#f39541','#64261a'),soil,2);
  dot(0,-63,98,28,grad(0,-92,0,-34,'#ffc16a','#b95826'),soil,2);dot(0,-63,85,22,null,paper,1.5);at(0,-63,0,1,()=>{c.scale(1.66,.8);jewel(0,0,1)});break;
 case 39:
  wheel(-13,16,39);
  for(let i of [0,1]){wood(-119,-21,155,12);at(22,-20+i*14,-.2,1,()=>wood(0,0,120,9))}
  for(let i=0;i<6;i++)at(-112+i*26,-21,-.13,1,()=>wood(-4,-53,8,55));
  for(let y of [-63,-39]){wood(-128,y,159,11);for(let i=0;i<6;i++)dot(-117+i*26,y+5,2,2,metal,ink)}
  wood(-123,-12,160,12);wheel(-65,23,49);at(136,-40,.18,1,()=>wood(-6,-24,12,57));break;
 case 40:
  for(let x of [-88,88])dot(x,-37,23,19,null,soil,7);
  weave(-91,-38,182,103,7,0);
  for(let y of [-16,46])box(-92,y,184,8,2,'#972b20',soil);
  dot(0,-39,95,21,grad(0,-63,0,-18,'#411d17','#c5752a'),soil,7);dot(0,-39,95,21,null,'#f6ba5a',4);
  for(let i=-2;i<=2;i++)jewel(i*34,19,.79);break;
 case 44:
  dot(0,21,108,57,'#76371b',soil,3);
  for(let i=0;i<4;i++)dot(0,8,108-i*7,57-i*4,grad(0,-53,0,66,'#f9b457','#b65f25','#ffcf72'),soil,1.4);
  for(let i=0;i<14;i++)line([-59+rand()*30,i*4-20,44+rand()*18,i*4-21],'#9c441c66',1.1);
  at(0,-26,-.3,1,()=>{wood(-132,-7,264,14,7);wood(-79,-17,158,34,13);for(let x of [-86,80,-120,114])box(x,-9,6,18,2,'#d02b20',soil)});break;
 case 64:
  for(let x of [-94,94])wood(x-8,-88,16,157);
  for(let y of [-82,-18,41])wood(-111,y,222,13);
  for(let i=-18;i<=18;i++)line([i*4,-75,i*4,-12,i*5,71],colors[(i+18)%6],2.9);
  wood(-104,-42,208,12);
  for(let i=0;i<16;i++){const y=23+3*i;line([-80-i*.65,y,80+i*.65,y],colors[Math.floor(i/3)],2.8)}
  wood(-109,68,218,16,7);
  at(-18,4,-.1,1,()=>{path([-54,0,-31,-8,31,-8,54,0,31,8,-31,8,-54,0],gold,soil,2);box(-22,-5,44,10,5,'#a6312d',soil)});break;
 case 69:
  box(-105,-71,210,143,12,soil,ink,3);for(let i=-3;i<=2;i++)wood(-102,i*23,204,23);
  for(let x of [-93,78])box(x,-70,15,141,3,gold,soil);
  box(-108,-27,216,11,2,gold,soil);box(-14,-37,28,47,6,gold,ink,2);dot(0,-15,5,5,ink);line([0,-15,0,-6],ink,4);
  for(let x of [-51,51]){jewel(x,22,1.68);jewel(x,-47,.92);box(x-22,66,44,13,4,gold,soil)}
  for(let y=-59;y<69;y+=21)for(let x of [-86,86])dot(x,y,3,3,soil,paper);break;
 case 96:
  at(0,0,.38,1,()=>{
   wood(-7,-113,14,239);box(-11,62,22,54,8,'#bc3432',soil,2);
   for(let i=0;i<36;i++)at(0,-38,i*pi/18,1,()=>path([0,0,-9,-84,0,-89,9,-84,0,0],i%2?'#f8c552':'#d27621',soil,.7));
   for(let r of [28,44,61,69,80])dot(0,-38,r,r,null,r===69?'#b02a28':green,r===69?8:3);
   jewel(0,-38,1.4)
  });break;
 case 101:
  at(0,0,-.12,1,()=>{box(-114,-72,228,144,10,'#ad2933',soil,3);
   for(let j=-3;j<3;j++)for(let i=-5;i<5;i++){const x=21*i,y=21*j;
    box(x,y,21,21,3,colors[(i+2*j+12)%6],soil,.85);
    if((i+j)%2)jewel(x+10,y+10,.55);else path([x+10,y+2,x+19,y+10,x+10,y+19,x+2,y+10,x+10,y+2],paper)
   }
  });break;
 case 102:
  at(0,-29,0,1,()=>{c.scale(1.32,1.46);dot(0,-4,102,26,soil,'#e4af42',6);basket();for(let i=-3;i<=3;i++)line([i*27,5,i*21,61-i*i*2],'#512c1c',3)});
  break;
 case 168:
  dot(0,-5,101,21,soil,'#edb65b',6);
  for(let j=0;j<6;j++)at(rand()*14-7,-j*7,rand()*.1-.05,1,()=>{
   dot(0,0,85,29,grad(0,-28,0,27,'#d98431','#ffe39b','#e99637'),soil,1.5);
   for(let i=0;i<58;i++){const a=rand()*tau,r=rand();dot(74*r*Math.cos(a),23*r*Math.sin(a),rand()*4+.6,rand()*1.6+.7,'#95421aaa')}
  });basket();break;
 case 171:
  at(0,0,.25,1,()=>{
   wood(-8,-127,16,219,8);for(let y of [-108,-90,40,50])box(-10,y,20,9,3,gold,soil);
   for(let i of [-1,1]){at(0,84,i*.34,1,()=>wood(-50,-9,100,18,5));wood(i*42-8,53,16,69)}
   wood(-13,62,26,65,6);box(-16,78,32,12,3,gold,soil)
  });break;

 case 216:at(-26,11,-.17,1,()=>{wood(-86,24,142,14);wood(-71,-76,14,111);wood(-88,-80,42,10);line([-65,-46,24,29],soil,6);path([48,21,109,55,39,42],steel,ink,2)});at(60,-9,.41,1,()=>{wood(-6,-85,12,151);path([-12,56,13,56,24,86,-54,82,-12,56],steel,ink,2)});break;
 case 217:dot(0,0,91,91,null,ink,19);dot(0,0,89,89,null,'#a25621',13);for(let i=0;i<12;i++)at(0,0,pi*i/6,1,()=>{wood(-5,9,10,77);dot(0,89,3,3,gold,ink)});dot(0,0,24,24,gold,soil,3);dot(0,0,11,11,ink,soil);break;
 case 218:at(0,0,.44,1,()=>tool(false));break;
 case 219:at(0,0,.93,1,()=>{wood(-10,-90,20,78,8);line([0,-13,0,26,-14,38],ink,10);path([-14,29,10,37,21,81,-37,81,-14,29],steel,ink,2);line([-34,77,17,77],paper,2)});break;
 case 220:for(let d of [-1,1])at(0,0,d*.26,1,()=>{
  c.beginPath();c.moveTo(0,12);c.quadraticCurveTo(-d*28,-33,d*9,-86);c.quadraticCurveTo(d*10,-44,d*7,10);paint(steel,ink,2);
  line([0,0,0,79],ink,13);box(-10,28,20,65,8,d>0?'#bb3232':'#ff7132',ink,2)
 });dot(0,0,11,11,gold,ink,2);dot(0,0,4,4,ink);break;
 case 221:{
  const te=grad(-78,0,35,0,'#124146','#15ac98','#68debb','#14645c');
  dot(-71,-3,37,36,null,green,11);dot(-21,-29,44,48,null,'#177b70',10);
  path([12,24,96,-38,106,-29,20,62],te,ink,2);at(101,-37,.78,1,()=>{box(-23,-9,46,19,5,'#218b79',ink);dot(0,-8,23,9,gold,ink);for(let j=-3;j<=3;j++)dot(j*5,-8,1,1,ink)});
  box(-79,-29,114,97,13,te,ink,2);dot(-22,-28,56,13,te,ink);dot(-22,-28,32,8,'#12353f');dot(-22,23,31,31,paper);sprout(-22,45,.73);break}
 case 222:case 228:{
  const seedBag=id===222;
  c.beginPath();c.moveTo(-28,-53);c.bezierCurveTo(-69,-19,-87,75,-38,79);c.lineTo(43,79);c.bezierCurveTo(86,76,64,-23,28,-53);c.closePath();paint(grad(-65,0,65,0,'#935328','#f1c681','#fce5b3','#a85c29'),soil,2);
  if(seedBag){path([-26,-46,-45,-84,-16,-77,0,-90,18,-78,40,-86,24,-46],'#e3a653',soil,2);for(let i=0;i<3;i++)box(-34,-55+i*5,68,6,3,'#ae332c',soil)}
  else{dot(0,-53,43,16,'#bd8d57',soil,2);for(let n=0;n<80;n++)dot((rand()-.5)*60,-59+10*rand(),5,6,['#432c26','#704022','#503320'][n%3]);box(-45,-51,90,13,5,'#cd9650',soil)}
  dot(0,19,39,39,paper,green,2);sprout(0,48,1);for(let i=0;i<16;i++)dot(53+rand()*46,60+rand()*21,4+2*rand(),3,seedBag?gold:soil,soil,.7);break}
 case 223:dot(0,0,111,73,'#d79c47',soil,3);c.save();c.clip();for(let n=-30;n<=30;n++)for(let d of [-1,1])line([n*8,-80,n*8+d*112,80],d===1?'#864923':'#ffdd91',2);c.restore();dot(0,0,108,69,null,soil,11);dot(0,0,108,69,null,'#f7c363',7);break;
 case 224:case 230:
  dot(0,-2,101,25,soil);
  for(let n=0;n<50;n++){let x=rand()*162-81,y=-rand()*(58-.005*x*x);
   if(id===230)leaf(x,y,rand()*2.9-1.45,.6+rand()*.51,true);
   else{dot(x,y,17,16,'#eee2ce','#a98974',1);dot(x-3,y-3,14,12,'#fffdfa')}}
  basket();break;
 case 225:case 227:
  for(let n=0;n<24;n++)at(0,23,(rand()-.5)*1.09,1,()=>{let h=62+rand()*37;line([0,67,0,-h],id===225?'#bd7b26':'#9c9631',2);at(0,-h+17,id===225?0:1.18,.86,()=>grain(id===227))});
  for(let i=0;i<4;i++)box(-17,11+i*5,36,6,3,'#bd4426',soil);break;
 case 226:
  line([0,95,-8,14,8,-74],green,4);
  for(let n=0;n<7;n++){let d=n%2?1:-1;leaf(-4,82-12*n,d*.95,.85+rand()*.6);let x=d*(18+rand()*33),y=-17-10*n;line([-3,20,x,y],green,2);
  for(let j=0;j<4;j++){let a=x+rand()*25-12,b=y-23*rand();line([x,y,a,b],green,1);for(let m=0;m<4;m++)at(a,b,m*pi/2,1,()=>dot(0,4,4,5,'#ffdf20','#d78516',.6));dot(a,b,2,2,soil)}}break;
 case 229:
  path([-84,-33,84,-33,129,63,-129,63,-84,-33],grad(0,-32,0,67,'#633322','#c8753c','#77401b'),soil,2);
  for(let j=0;j<130;j++)dot(164*rand()-82,90*rand()-31,2,1,'#ffc675');
  for(let y=0;y<3;y++)for(let i=-2;i<=2;i++)sprout(i*(32+5*y),y*32-19,.72+y*.19);break;
 case 231:for(let y of [-26,25])wood(-125,y,250,19);for(let i=-2;i<=2;i++)at(i*48,0,i*.016,1,()=>{path([-18,-52,0,-77,18,-52],gold,soil,2);wood(-18,-54,36,125,2);for(let y of [-16,35])dot(0,y,3,3,steel,ink)});break;
 default:throw Error('Unknown farm prop')
 }
}
const catalog={"216":["premium-dot-fivehundred-props-g-01","गाँव की हल कुदाल","गाँव की हल कुदाल traditional wooden plow with iron tip"],"217":["premium-dot-fivehundred-props-g-02","लकड़ी की बैलगाड़ी पहिया","लकड़ी की बैलगाड़ी पहिया old large wooden cart wheel"],"218":["premium-dot-fivehundred-props-g-03","छोटा खेती का फावड़ा","छोटा खेती का फावड़ा garden spade with wooden handle"],"219":["premium-dot-fivehundred-props-g-04","खुरपी औजार","खुरपी औजार Indian hand weeding tool"],"220":["premium-dot-fivehundred-props-g-05","पौधे काटने की कैंची","पौधे काटने की कैंची garden pruning shears closed"],"221":["premium-dot-fivehundred-props-g-06","खेत की पानी कैन","खेत की पानी कैन metal watering can"],"222":["premium-dot-fivehundred-props-g-07","बीज की कपड़े थैली","बीज की कपड़े थैली small cloth seed bag with spilling grain"],"223":["premium-dot-fivehundred-props-g-08","बाँस की अनाज छलनी","बाँस की अनाज छलनी traditional flat winnowing basket"],"224":["premium-dot-fivehundred-props-g-09","कपास से भरी टोकरी","कपास से भरी टोकरी basket of white cotton"],"225":["premium-dot-fivehundred-props-g-10","सूखे गेहूँ की पूली","सूखे गेहूँ की पूली bundle of wheat stalks"],"226":["premium-dot-fivehundred-props-g-11","सरसों फसल की डाली","सरसों फसल की डाली bundle of mustard flowers"],"227":["premium-dot-fivehundred-props-g-12","धान की छोटी पूली","धान की छोटी पूली bundle of paddy stalks"],"228":["premium-dot-fivehundred-props-g-13","मिट्टी खाद का छोटा बोरा","मिट्टी खाद का छोटा बोरा sack of potting soil"],"229":["premium-dot-fivehundred-props-g-14","पौधों की कतार क्यारी","पौधों की कतार क्यारी small rectangular seedling tray"],"230":["premium-dot-fivehundred-props-g-15","सूखे पत्तों की टोकरी","सूखे पत्तों की टोकरी wicker basket of dry leaves"],"231":["premium-dot-fivehundred-props-g-16","खेत की लकड़ी बाड़ का हिस्सा","खेत की लकड़ी बाड़ का हिस्सा short section rustic wooden fence"]};
const node=typeof module!=='undefined'&&module.exports;
const home={"12":["premium-charpoy","चारपाई","charpoy cot bed khaat"],"13":["premium-broom","झाड़ू","broom jhadu straw"],"14":["premium-woven-mat","चटाई","mat chatai sleeping roll"],"16":["premium-wood-bucket","लकड़ी की बाल्टी","wood bucket balti"],"19":["premium-wicker-basket","बाँस की टोकरी","wicker basket tokri"],"20":["premium-wood-stool","लकड़ी का स्टूल","stool baithak wooden chair"],"39":["premium-bullock-cart","खाली लकड़ी की बैलगाड़ी","bullock cart bailgadi wooden बैलगाड़ी गाड़ी"],"40":["premium-bamboo-basket","बाँस की टोकरी","basket bamboo tokri टोकरी बांस"],"44":["premium-wooden-chakla-belan","लकड़ी का चकला-बेलन","rolling pin board chakla belan चकला बेलन रसोई बर्तन"],"64":["premium-dot-village-handloom","गाँव का लकड़ी का करघा","village handloom wooden weaving cloth kargha"],"69":["premium-dot-v7-wooden-trunk","नक्काशीदार पुराना लकड़ी का संदूक","wooden trunk chest sandook संदूक बक्सा पुराना विरासत सामान"],"93":["premium-dot-twohundred-props-a-06","रस्सी की छोटी खाट","small woven rope cot foldable wooden frame रस्सी की छोटी खाट"],"96":["premium-dot-twohundred-props-a-09","बाँस का हाथ पंखा","bamboo hand fan semicircle red border बाँस का हाथ पंखा"],"101":["premium-dot-twohundred-props-a-14","रंगीन रजाई","folded colorful patchwork quilt with neat stack रंगीन रजाई"],"102":["premium-dot-twohundred-props-a-15","किसान की बड़ी टोकरी","large straw farming basket with leather strap किसान की बड़ी टोकरी"],"168":["premium-dot-fivehundred-props-d-01","रोटी की टोकरी","रोटी की टोकरी covered wicker roti basket"],"171":["premium-dot-fivehundred-props-d-04","लकड़ी का दही मथानी","लकड़ी का दही मथानी traditional wood churner tool"]};
const room={"61": ["premium-dot-v4-red-hand-pump", "लाल हैंडपंप", "hand pump water village हैंडपंप चापाकल"], "65": ["premium-dot-v5-antique-lock", "पुराना पीतल का ताला और चाबी", "brass padlock key tala chabi ताला चाबी"], "74": ["premium-dot-hundred-props-03", "बंद लकड़ी का खजाना संदूक", "rustic wooden treasure chest closed बंद लकड़ी का खजाना संदूक"], "75": ["premium-dot-hundred-props-04", "पुराना गोल डायल वाला टेलीफोन", "vintage black rotary telephone पुराना गोल डायल वाला टेलीफोन"], "78": ["premium-dot-hundred-props-07", "बाँसुरी", "bamboo flute natural wood color बाँसुरी"], "97": ["premium-dot-twohundred-props-a-10", "लाल सफेद छाता", "open checked cloth umbrella red and white लाल सफेद छाता"], "99": ["premium-dot-twohundred-props-a-12", "टेबल घड़ी", "white desk clock with roman-free simple marks टेबल घड़ी"], "100": ["premium-dot-twohundred-props-a-13", "कागज की लालटेन", "old paper lantern with red flower motif कागज की लालटेन"], "184": ["premium-dot-fivehundred-props-e-01", "पुराना लकड़ी रेडियो", "पुराना लकड़ी रेडियो vintage wooden tabletop radio no lettering"], "185": ["premium-dot-fivehundred-props-e-02", "पीतल की टेबल लैंप", "पीतल की टेबल लैंप traditional brass table lamp with cream shade"], "186": ["premium-dot-fivehundred-props-e-03", "तस्वीर का लकड़ी फ्रेम", "तस्वीर का लकड़ी फ्रेम empty carved wooden standing frame"], "187": ["premium-dot-fivehundred-props-e-04", "बुना हुआ रँगीन सोफा तकिया", "बुना हुआ रँगीन सोफा तकिया colorful embroidered cushion"], "188": ["premium-dot-fivehundred-props-e-05", "बड़ी गद्देदार कुर्सी", "बड़ी गद्देदार कुर्सी vintage upholstered armchair"], "190": ["premium-dot-fivehundred-props-e-07", "लकड़ी का दीवान", "लकड़ी का दीवान small wooden divan with cushion"], "197": ["premium-dot-fivehundred-props-e-14", "पुराना पीतल आईना", "पुराना पीतल आईना handheld brass mirror"], "199": ["premium-dot-fivehundred-props-e-16", "धातु का कोयला इस्त्री", "धातु का कोयला इस्त्री old iron charcoal clothes iron"]};
const entries=[...Object.entries(catalog),...Object.entries(home),...Object.entries(room)].map(([k,[source,name,search]])=>{
 const code=Number(k),portrait=[61,99,100,185,188,197,13,16,96,171,218,220,222,225,226,227,228].includes(code);
 return {id:'uhd-'+source,source,code,kind:'prop',name,category:'मूल 4K • गाँव और खेती',search:source+" "+search,rect:[0,0,portrait?2160:3840,portrait?3840:2160]};
});
const cache=new Map();
function bounds(code){
 if(cache.has(code))return cache.get(code);
 const c=node?require('@napi-rs/canvas').createCanvas(320,320):document.createElement('canvas');
 c.width=c.height=320;
 const ctx=c.getContext('2d');ctx.translate(160,160);illustration(ctx,code);
 const p=ctx.getImageData(0,0,320,320).data;
 let l=320,r=0,t=320,b=0;
 for(let i=3;i<p.length;i+=4)if(p[i]){const x=(i>>2)%320,y=Math.floor(i/1280);l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)}
 if(l<1||t<1||b>=319||r>=319||r<=l)throw Error('चित्र की सीमा अमान्य है');
 const box={x:160-(l+r+1)/2,y:160-(t+b+1)/2,w:r-l+1,h:b-t+1};cache.set(code,box);return box;
}
function draw(canvas,code){
 const {x,y,w,h}=bounds(code),ctx=canvas.getContext('2d'),s=.91*Math.min(canvas.width/w,canvas.height/h);
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.scale(s,s);ctx.translate(x,y);
 try{illustration(ctx,code)}finally{ctx.restore()}
}
const api={entries,draw};
if(node)module.exports=api;else root.SVSFarm=api;
})(globalThis);
