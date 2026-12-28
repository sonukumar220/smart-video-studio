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
 switch(id){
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
const entries=Object.entries(catalog).map(([k,[source,name,search]])=>{
 const code=Number(k),portrait=[218,220,222,225,226,227,228].includes(code);
 return {id:'uhd-'+source,source,code,kind:'prop',name,category:'मूल 4K • खेती और बागवानी',search:source+" "+search,rect:[0,0,portrait?2160:3840,portrait?3840:2160]};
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
