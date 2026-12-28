// Royal props. Draw geometry at the destination resolution, including previews.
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
 const rim='#79390d',dark='#321735',silk=grad(-90,-30,90,35,'#510b34','#e12746','#7f002d','#ff5152','#680e3d');
 const ruby=['#ffe1bb','#fb3654','#990732','#420f3e'],blue=['#98fffb','#25b7ff','#3132b6','#221559'],mint=['#d9ffdb','#32eeab','#097467','#002e50'];
 function bead(x,y,r,pearl=true){
  const g=c.createRadialGradient(x-.35*r,y-.48*r,0,x,y,r);
  (pearl?['#fff','#fffee7','#e2cee1','#79628d']:['#fff','#ffde71','#cf7225','#812911']).forEach((v,i)=>g.addColorStop(i/3,v));
  dot(x,y,r,r,g,pearl?'#82728d':rim,r*.07)
 }
 function gem(x,y,r,h,pal=blue){
  at(x,y,0,1,()=>{dot(0,0,r+3,h+3,gold,rim,1);
   let pts=[];for(let i=0;i<8;i++){let a=i*pi/4;pts.push(r*Math.sin(a),-h*Math.cos(a))}
   path(pts,grad(0,-h,0,h,...pal));for(let i=0;i<8;i++){let j=(i+1)%8;path([pts[2*i],pts[2*i+1],pts[2*j],pts[2*j+1],-r*.18,-h*.21],pal[[0,1,3,2,3,2,1,0][i]]+'aa')}
   dot(-r*.3,-h*.43,.20*r,.13*h,'#fffd')
  })
 }
 function loop(n,r,fn){for(let i=0;i<n;i++)at(0,0,i*tau/n,1,()=>fn(r,i))}
 function pearls(x,y,w,h,n,r){
  for(let i=0;i<n;i++){let a=pi*i/(n-1);bead(x-w*Math.cos(a),y+h*Math.sin(a),r)}
 }
 function flame(x,y){
  at(x,y,0,1,()=>{c.beginPath();c.moveTo(0,-38);c.bezierCurveTo(0,-23,-23,-9,0,2);c.bezierCurveTo(18,-1,6,-32,0,-38);paint(grad(0,-36,0,0,'#fff390','#ff9c00','#e33716'),'#ea6911');dot(0,-7,4,8,'#fffab8')})
 }
 function band(y,w,h){box(-w,y,w*2,h,h*.4,gold,rim,1.5);line([-w+5,y+2,w-5,y+2],paper,1)}
 function lotus(y,n,scale,dir){
  for(let i of Array.from({length:2*n+1},(_,j)=>j-n).sort((a,b)=>Math.abs(b)-Math.abs(a)))at(0,y,i*.24*dir,scale,()=>{
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-30,-17*dir,-23,-51*dir,0,-85*dir);
   c.bezierCurveTo(23,-51*dir,30,-17*dir,0,0);paint(grad(0,0,0,-85*dir,'#a1144f','#eb457c','#ffd8b4'),'#a52350',1.8);line([0,-10*dir,0,-68*dir],'#ffe5b8bb',1)
  })
 }
 switch(id){
 case 232:
  for(let i=0;i<3;i++)pearls(0,-69,104-i*9,125-i*15,33-i*2,6);
  gem(0,55,19,22,mint);bead(0,88,10);for(let d of [-1,1]){gem(88*d,-8,10,13,ruby);bead(87*d,15,7)}break;
 case 233:case 234:{
  let queen=id===234;
  if(!queen){box(-90,-56,180,104,48,silk,rim,3);for(let d of [-1,1])line([d*53,30,d*62,-28,d*34,-55,0,-59],gold,6)}
  for(let i=-2;i<=2;i++){
   const x=i*38,y=-78+Math.abs(i)*19;
   path([x-21,31,x-23,-1,x*1.33,y,x+23,-1,x+21,31],queen?metal:gold,rim,2);bead(x*1.33,y,8,queen);
   gem(x,0,12,23-Math.abs(i)*4,queen?blue:ruby)
  }
  band(22,101,26);for(let i=-5;i<=5;i++)bead(i*17,35,5,queen);
  if(queen){for(let i=-4;i<=4;i++){let n=4-Math.abs(i);line([21*i,47,21*i,59+n*6],gold,2);bead(21*i,59+n*6,6)}}else{band(46,100,9);gem(0,26,19,24,mint)}
  break}
 case 235:
  at(0,0,-.18,1,()=>{
   box(-73,-96,146,182,5,grad(-73,0,73,0,'#bd773b','#fee89b','#fff8c7','#cb9145'),rim,2);box(-62,-85,124,160,2,null,rim,1.4);
   for(let i=0;i<7;i++)for(let j=0;j<3;j++){let y=-58+i*14,x=-51+j*34;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+9,y-10+j,x+15,y+10-i,x+28,y-2);paint(null,'#813927',1.8)}
   for(let y of [-99,81]){wood(-83,y,166,13);for(let d of [-1,1])bead(d*86,y+6,9,false)}
   path([16,50,19,111,32,101,46,112,40,50],silk,rim);dot(28,56,20,20,'#b91327',rim);gem(28,56,10,11,ruby)
  });break;
 case 236:
  box(-91,-70,182,91,30,silk,rim,6);box(-80,-58,160,72,25,dark,gold,4);
  for(let i=0;i<26;i++)gem((i%8)*22-76,-22+Math.floor(i/8)*10+8*Math.sin(8*i),10,11,[ruby,blue,mint][i%3]);
  box(-94,9,188,75,8,grad(0,0,0,90,'#c77736','#7a2615','#451318'),rim,3);band(8,97,10);band(74,96,10);
  for(let x of [-73,73])box(x-7,12,14,66,4,gold,rim);gem(0,46,17,19,mint);pearls(48,14,35,44,15,5);break;
 case 237:
  for(let d of [-1,1])wood(d*63-8,52,16,56);
  box(-67,-102,134,157,58,silk,rim,8);box(-60,-93,120,142,50,null,gold,4);
  for(let j=0;j<4;j++)for(let i=-1;i<=1;i++)bead(i*33+(j%2?10:-10),-53+j*20,3,false);
  gem(0,-95,15,19,ruby);box(-83,19,166,41,15,silk,rim,4);band(58,89,14);
  for(let d of [-1,1]){wood(d*80-10,-6,20,71);bead(d*80,-9,15,false);gem(d*80,-9,7,7,ruby)}break;
 case 238:
  box(-5,-100,10,209,4,metal,ink);bead(0,-104,8);
  for(let i=-4;i<4;i++){
   let x=28*i;c.beginPath();c.moveTo(0,-91);c.quadraticCurveTo(x*.83,-78,x,-23);c.quadraticCurveTo(x+14,-2,x+28,-23);c.quadraticCurveTo((x+28)*.83,-78,0,-91);paint(i%2?metal:'#e5f4ff',ink,1.4)
  }
  for(let i=-4;i<=4;i++){line([28*i,-23,28*i,4],ink);bead(28*i,7,6)}gem(0,-90,9,10,blue);break;
 case 239:
  box(-12,-79,24,177,8,gold,rim,2);
  for(let i=0;i<3;i++){let y=-67+i*55,w=58-i*9;for(let d of [-1,0,1])flame(d*(w-14),y);dot(0,y,w,10,gold,rim,2);band(y+6,w*.71,8);bead(0,y+19,10,false)}
  band(79,32,17);band(94,53,13);break;
 case 240:
  lotus(14,6,1.25,1);lotus(26,5,.88,1);lotus(20,6,.92,-1);dot(0,10,74,12,gold,rim);gem(0,25,14,17,mint);break;
 case 241:
  for(let i=0;i<12;i++)at(0,0,pi*i/6,1,()=>path([-5,-75,0,-111,5,-75],'#f7a526'));
  gem(0,0,65,79,blue);path([-33,-62,-28,-48,-15,-45,-28,-41,-33,-27,-36,-41,-51,-45,-36,-48],'white');break;
 case 242:
  dot(0,-105,21,21,null,rim,9);dot(0,-105,21,21,null,gold,6);dot(0,0,95,95,gold,rim,3);dot(0,0,82,82,paper,rim,2);
  loop(72,80,(r,i)=>line([0,-r,0,-r+(i%3?5:12)],rim,i%3?1:2));
  loop(8,64,(r,i)=>path([0,-r,10,0,-10,0],i%2?metal:gold,rim));
  at(0,0,.42,1,()=>{path([0,-77,10,0,-10,0],'#ce2626',rim);path([0,77,10,0,-10,0],ink)});bead(0,0,10,false);break;
 case 243:
  dot(0,0,106,106,gold,rim,3);dot(0,0,93,93,grad(-90,-70,80,80,'#215b88','#161734','#43113a'),rim,2);
  loop(36,99,r=>bead(0,-r,3,false));loop(16,83,r=>path([0,-r,8,-43,-8,-43],gold,rim));loop(4,64,r=>gem(0,-r,10,13,ruby));
  bead(0,0,44,false);gem(0,0,23,23,blue);break;
 case 244:
  at(0,0,-.15,1,()=>{box(-113,-48,226,114,15,silk,rim,2);for(let j=0;j<3;j++)box(-111,-61+j*12,222,97,13,silk,rim,1.5);box(-111,-67,222,98,13,silk,rim,2);for(let i=-4;i<=4;i++){line([i*23,32,i*23,73],gold,3);bead(i*23,74,5,false);gem(i*23,11,6,8,ruby)}band(-63,109,9)});break;
 case 245:
  for(let d of [-1,1])at(56*d,0,0,1,()=>{gem(0,-71,13,18,mint);bead(0,-44,9);dot(0,10,43,46,gold,rim,2);band(22,47,13);for(let i=-2;i<=2;i++){gem(i*16,8,5,8,ruby);line([i*17,34,i*17,63-Math.abs(i)*6],gold,3);bead(i*17,66-Math.abs(i)*6,8)}});break;
 case 247:
  at(0,0,.35,1,()=>{c.beginPath();c.moveTo(-119,-4);c.bezierCurveTo(-65,-2,-44,-85,29,-70);c.bezierCurveTo(83,-69,105,-12,96,47);c.quadraticCurveTo(9,89,-119,12);c.closePath();paint(grad(0,-77,0,63,'#aba1be','#fff8e5','#ffe1b4','#b8785a'),rim,2);
   for(let j=0;j<6;j++){let x=-94+25*j;c.beginPath();c.moveTo(x,-10-j*10);c.quadraticCurveTo(x+30,9,x+8,21+j*8);paint(null,'#a35a4766',2)}
   dot(64,2,40,60,paper,rim,2);dot(65,4,29,48,grad(34,0,96,0,'#78333b','#e98c6d','#ffdcac'))});break;
 default:throw Error('Unknown royal prop')
 }
}
const catalog={"232":["premium-dot-fivehundred-props-h-01","शाही मोती का हार","शाही मोती का हार ornate royal pearl necklace"],"233":["premium-dot-fivehundred-props-h-02","राजा का लाल मुकुट","राजा का लाल मुकुट red gold Indian royal crown"],"234":["premium-dot-fivehundred-props-h-03","महारानी का नीलम मुकुट","महारानी का नीलम मुकुट silver sapphire queen crown"],"235":["premium-dot-fivehundred-props-h-04","शाही हस्तलिखित पत्र","शाही हस्तलिखित पत्र rolled parchment with red seal"],"236":["premium-dot-fivehundred-props-h-05","कीमती रत्नों का छोटा संदूक","कीमती रत्नों का छोटा संदूक open treasure chest full of gemstones"],"237":["premium-dot-fivehundred-props-h-06","सजावटी लकड़ी सिंहासन","सजावटी लकड़ी सिंहासन carved small throne with red velvet"],"238":["premium-dot-fivehundred-props-h-07","शाही चाँदी का छत्र","शाही चाँदी का छत्र ornate ceremonial parasol"],"239":["premium-dot-fivehundred-props-h-08","राजमहल का दीप स्तंभ","राजमहल का दीप स्तंभ ornate brass standing oil lamp"],"240":["premium-dot-fivehundred-props-h-09","पौराणिक कमल आसन","पौराणिक कमल आसन large pink lotus pedestal"],"241":["premium-dot-fivehundred-props-h-10","जादुई चमकदार मणि","जादुई चमकदार मणि glowing purple gemstone on small pedestal"],"242":["premium-dot-fivehundred-props-h-11","प्राचीन पीतल कंपास","प्राचीन पीतल कंपास old brass navigation compass"],"243":["premium-dot-fivehundred-props-h-12","सजावटी शाही ढाल","सजावटी शाही ढाल ornate round ceremonial shield without marks"],"244":["premium-dot-fivehundred-props-h-13","मखमली रेशमी चादर","मखमली रेशमी चादर folded embroidered red velvet cloth"],"245":["premium-dot-fivehundred-props-h-14","राजकुमारी के झुमके","राजकुमारी के झुमके pair gold ruby earrings"],"247":["premium-dot-fivehundred-props-h-16","पौराणिक शंख","पौराणिक शंख white pearly sacred conch shell"]};
const node=typeof module!=='undefined'&&module.exports;
const entries=Object.entries(catalog).map(([k,[source,name,search]])=>{
 const code=Number(k),portrait=[235,237,239,241,242].includes(code);
 return {id:'uhd-'+source,source,code,kind:'prop',name,category:'मूल 4K • राजमहल और पौराणिक कथाएँ',search:source+" "+search,rect:[0,0,portrait?2160:3840,portrait?3840:2160]};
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
if(node)module.exports=api;else root.SVSRoyal=api;
})(globalThis);
