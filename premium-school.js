// School props. Draw geometry at the destination resolution, including previews.
(function(root){
'use strict';
const catalog={"30":["premium-open-book","खुली किताब","open book kitab textbook"],"31":["premium-notebook","कॉपी","notebook copy exercise,(blank)"],"32":["premium-slate","स्लेट","slate chalkboard patiya"],"33":["premium-pencil-eraser","पेंसिल और रबर","pencil eraser rubber"],"34":["premium-schoolbag","स्कूल का बस्ता","school bag satchel basta"],"35":["premium-tiffin","स्टील का टिफिन","steel tiffin lunchbox dabba"],"36":["premium-pen","कलम","pen ballpoint kalam"],"37":["premium-chalk-duster","चॉक और डस्टर","chalk duster eraser"],"76":["premium-dot-hundred-props-05","लाल स्कूल बैग और किताबें","red school satchel with notebooks लाल स्कूल बैग और किताबें"],"77":["premium-dot-hundred-props-06","चमड़े की डायरी और कलम","brown leather-bound diary with fountain pen चमड़े की डायरी और कलम"],"98":["premium-dot-twohundred-props-a-11","लकड़ी का ब्लैकबोर्ड","traditional blue school blackboard with wooden frame blank लकड़ी का ब्लैकबोर्ड"],"103":["premium-dot-twohundred-props-a-16","लकड़ी का अबेकस","wooden abacus with red and blue beads लकड़ी का अबेकस"],"169":["premium-dot-fivehundred-props-d-02","स्टील का तीन मंजिला टिफिन","स्टील का तीन मंजिला टिफिन stacked steel tiffin lunch box with handle"],"200":["premium-dot-fivehundred-props-f-01","स्कूल का लाल बस्ता","स्कूल का लाल बस्ता red school backpack"],"201":["premium-dot-fivehundred-props-f-02","नीली पेंसिल बॉक्स","नीली पेंसिल बॉक्स blue pencil case with pencils"],"202":["premium-dot-fivehundred-props-f-03","पुरानी स्लेट पाटी","पुरानी स्लेट पाटी traditional black slate with chalk"],"203":["premium-dot-fivehundred-props-f-04","ज्यामिति का डिब्बा","ज्यामिति का डिब्बा geometry set in metal tin"],"204":["premium-dot-fivehundred-props-f-05","खुली विज्ञान किताब","खुली विज्ञान किताब open illustrated science textbook no readable text"],"205":["premium-dot-fivehundred-props-f-06","हिंदी की कॉपी","हिंदी की कॉपी lined notebook no readable text"],"206":["premium-dot-fivehundred-props-f-07","काठ की फुटरूल","काठ की फुटरूल wood ruler"],"207":["premium-dot-fivehundred-props-f-08","कंपास और चांदा","कंपास और चांदा geometry compass and protractor set"],"208":["premium-dot-fivehundred-props-f-09","डेस्कटॉप ग्लोब","डेस्कटॉप ग्लोब blue ochre desktop globe"],"209":["premium-dot-fivehundred-props-f-10","स्कूल का छोटा बेंच","स्कूल का छोटा बेंच wooden school bench with desk"],"211":["premium-dot-fivehundred-props-f-12","फाइलों का ढेर","फाइलों का ढेर stack of folder files"],"212":["premium-dot-fivehundred-props-f-13","वर्णमाला लकड़ी ब्लॉक","वर्णमाला लकड़ी ब्लॉक wooden alphabet learning blocks with simple abstract symbols"],"213":["premium-dot-fivehundred-props-f-14","रंगीन क्रेयॉन बॉक्स","रंगीन क्रेयॉन बॉक्स box of colorful crayons"],"214":["premium-dot-fivehundred-props-f-15","गणित गिनती की माला","गणित गिनती की माला bead counting strand with colored beads"]};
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
 function star(x,y,r){let pts=[];for(let i=0;i<10;i++){const a=i*pi/5-pi/2,k=r*(i%2?.46:1);pts.push(x+k*Math.cos(a),y+k*Math.sin(a))}path(pts,'#ffdf61','#aa5426',1)}
 function letter(i,x,y,s){
 at(x,y,0,s,()=>{line([-18,-16,18,-16],ink,3);if(i!==1)line([12,-16,12,18],ink,3);
 if(!i){c.beginPath();c.moveTo(-12,-10);c.bezierCurveTo(2,-16,4,-1,-8,0);c.bezierCurveTo(8,0,-3,25,-15,9);paint(null,ink,3);line([-3,1,12,1],ink,3)}
 if(i===1){line([0,-16,0,18],ink,3);dot(-7,2,7,7,null,ink,3);c.beginPath();c.moveTo(0,3);c.bezierCurveTo(4,-12,21,-4,12,10);paint(null,ink,3)}
 if(i===2){line([-12,-16,-5,-7,-5,8],ink,3);dot(-7,8,3,3,ink)}
 })}
 function pen(pencil=false){
 box(-8,-73,16,132,3,grad(-8,0,8,0,pencil?'#cb5624':'#171d42',pencil?'#ffdf54':'#4278b0',pencil?'#e47524':'#162346'),ink,1);
 path([-8,58,0,82,8,58],pencil?'#ffdaa0':gold,ink,1);path([-3,73,0,82,3,73],ink);
 if(pencil){box(-8,-84,16,16,4,'#ff7b87',ink);box(-9,-72,18,9,1,metal,ink)}
 else{box(-10,-80,20,63,5,grad(-10,0,10,0,'#161735','#365786','#11132b'),ink);box(-11,-23,22,5,1,gold);box(3,-75,4,48,2,gold);box(-8,38,16,6,1,gold)}
 }
 function book(science){
 box(-117,-62,234,136,7,'#a7412e',ink,2);
 for(const side of [-1,1]){
 c.save();c.scale(side,1);
 for(let j=4;j>=0;j--){
 const y=j*3;c.beginPath();c.moveTo(0,-57+y);c.quadraticCurveTo(42,-83+y,109,-63+y);c.lineTo(109,55+y);c.quadraticCurveTo(50,37+y,0,60+y);c.closePath();paint(grad(0,0,109,0,'#c3a279','#fff6d3','#fffefa',paper),'#ad8b60',.9)}
 if(science&&side===1){for(let k=0;k<3;k++)at(55,-14,k*pi/3,1,()=>dot(0,0,37,13,null,colors[k+2],2));dot(55,-14,7,7,colors[0]);dot(92,-14,3,3,ink)}
 else if(science){path([45,-51,45,-25,24,9,85,9,64,-25,64,-51],null,ink,3);path([36,-7,29,6,80,6,72,-7],'#19aea9');line([39,-51,70,-51],ink,4);for(let t=0;t<4;t++)dot(50+t*3,-13-t*7,2,2,colors[4])}
 for(let i=science?8:0;i<11;i++){const y=-47+8*i;c.beginPath();c.moveTo(14,y+7);c.quadraticCurveTo(47,y-6,i===10?65:95,y);paint(null,i?'#8294a8':'#c34b36',i?1.4:4)}
 c.restore()}
 path([8,58,18,54,18,87,13,81,8,87],'#cb3739')
 }
 function journal(k){
 box(-58,-78,116,162,7,ink);box(-56,-72,111,152,6,paper);box(-58,-85,116,158,6,grad(-58,-85,60,76,...(k===77?['#c96c3c','#6e2d1b']:k===205?['#169ab6','#233670']:['#ffbc46','#db4925'])),ink,2);
 box(-55,-83,10,154,2,'#361a3066');box(-40,-74,89,136,4,null,'#ffe7ac',1);
 if(k===77){box(9,-6,53,20,5,'#84381d','#e69c4b');dot(21,4,5,5,gold);at(65,0,.14,.9,pen)}
 else{box(-31,-56,73,48,4,paper);if(k===205)letter(0,6,-32,.85);else for(let y=-43;y<=-18;y+=10)line([-22,y,31,y],'#637d99',1.5);star(5,25,19)}
 }
 function board(k){
 const big=k===98;
 if(big)for(let x of [-68,68])wood(x-7,-8,14,105);
 wood(-109,-73,218,146,9);box(-99,-63,198,125,4,grad(-90,-65,92,63,'#386961',k===202?'#191f2c':'#103834'),ink,2);
 for(let x of [-103,103])for(let y of [-67,67])dot(x,y,2,2,gold);
 if(k===202){for(let i=-48;i<60;i+=16)line([-97,i,97,i],'#e3f2ef55',.8);line([-69,-62,-69,59],'#f7a89e',1.4)}
 else if(!big){line([-70,29,-41,-31,-9,29,-70,29],paper,3);dot(44,0,31,31,null,paper,3)}
 else{wood(-116,57,232,9);box(34,50,36,7,2,paper);box(-84,42,50,15,3,'#d09961',ink)}
 }
 function bag(k){
 const b=k===34?['#3fbdd6','#204d97']:k===76?['#ff6446','#b81632']:['#f0404b','#831633'];
 box(-26,-101,52,39,13,null,ink,10);box(-77,-10,154,76,15,ink);
 box(-62,-84,124,170,34,grad(-55,-80,49,55,...b),ink,3);
 box(-52,-72,104,143,25,null,'#fff7d299',2);
 if(k===200){box(-63,-71,126,76,18,'#bf2436',ink,2);for(let x of [-37,37]){box(x-7,-10,14,63,4,'#733122',ink);box(x-10,13,20,17,3,null,gold,4)}}
 else{box(-50,-2,100,73,16,grad(0,0,0,72,b[0],b[1]),ink,2);line([-43,15,43,15],ink,4);box(27,13,7,16,2,gold);star(0,43,18)}
 box(-28,-50,56,21,5,paper,ink);line([-16,-39,16,-39],'#798ca1',2)
 }
 function bead(x,y,r,col){let g=c.createRadialGradient(x-r*.33,y-r*.5,0,x,y,r);g.addColorStop(0,'#fff6d4');g.addColorStop(.44,col);g.addColorStop(1,'#361731');dot(x,y,r,r,g)}
 function compass(){
 for(const d of [-1,1])at(0,-60,d*.32,1,()=>{box(-5,0,10,118,2,d>0?'#e35e31':metal,ink);path([-5,118,0,142,5,118],ink)});
 box(-6,-86,12,32,2,ink);dot(0,-60,14,14,metal,ink);dot(0,-60,6,6,'#2a74a9',ink);line([-26,3,26,3],ink,3)
 }
 function protractor(){
 c.beginPath();c.arc(0,0,87,pi,tau);c.closePath();paint('#f2d99abb',ink,2);c.beginPath();c.arc(0,-8,53,pi,tau);c.closePath();paint(null,ink,1.4);
 for(let k=0;k<=90;k++)at(0,0,k*pi/90,1,()=>line([-86,0,k%5?-80:-73,0],ink,1))
 }
 function ruler(){wood(-115,-18,230,36);for(let k=0;k<=100;k++){let x=k*2.12-106;line([x,-16,x,k%10?(k%5?-10:-6):1],ink,1)}dot(102,8,4,4,'#67341c')}
 switch(id){
 case 30:case 204:book(id===204);break;
 case 31:case 77:case 205:at(0,0,-.12,1,()=>journal(id));break;
 case 32:case 98:case 202:board(id);break;
 case 33:at(-20,-8,.87,1,()=>pen(true));at(42,37,-.21,1,()=>{box(-34,-18,68,36,6,'#ef7077',ink,2);box(-9,-18,35,36,1,'#3582a5',ink);line([-3,-16,-3,16],paper,3)});break;
 case 34:case 200:bag(id);break;
 case 76:at(-25,0,0,.96,()=>bag(id));at(62,43,.16,.65,()=>journal(31));at(40,52,-.13,.62,()=>journal(205));break;
 case 35:case 169:{
 const n=id===35?2:3;box(-34,-90,68,36,15,null,ink,9);
 for(let i=0;i<n;i++){let y=-60+i*55;box(-71,y,142,54,13,metal,ink,2);box(-72,y,144,9,4,metal,ink);box(-61,y+37,122,4,2,'#fff9')}
 for(let x of [-59,59])box(x-5,-63,10,n*55,3,ink,'#bbced3',2);
 box(-23,-58,46,24,5,id===35?'#379197':metal,ink,2);break}
 case 36:at(0,0,.56,1,pen);break;
 case 37:at(-10,-20,-.18,1,()=>{box(-76,-20,152,54,9,'#394157',ink,2);wood(-76,-27,152,39,8)});for(let i=0;i<3;i++)at(-51+i*51,48,-.28,1,()=>box(-24,-6,48,12,4,[paper,'#ed8c84','#91dad4'][i],ink));break;
 case 103:for(let y of [-80,80])wood(-114,y-6,228,12);for(let x of [-104,104])wood(x-6,-79,12,158);for(let k=0;k<5;k++){let y=k*30-60;line([-98,y,98,y],ink,3);for(let j=0;j<10;j++)bead(-88+j*17+(j>k?22:0),y,8.4,colors[k])}break;
 case 201:box(-117,-42,234,84,20,grad(0,-42,0,42,'#76dafa','#1956a2','#112e60'),ink,3);line([-114,-12,114,-12],ink,4);box(77,-14,11,24,3,gold,ink);star(-71,13,19);box(-42,3,82,20,4,paper);break;
 case 203:box(-115,-88,230,179,14,'#327987',ink,3);for(let y of [-80,8])box(-106,y,212,74,9,'#bedad7',ink,2);at(-49,-22,0,.55,protractor);at(55,-46,pi/2,.57,compass);at(0,27,0,.84,ruler);at(0,60,pi/2,1.1,()=>pen(true));break;
 case 206:at(0,0,-.21,1,ruler);break;
 case 207:at(25,65,0,1,protractor);at(-60,-16,.2,1,compass);break;
 case 208:wood(-47,93,94,14);box(-9,44,18,51,4,gold,ink);at(0,-12,.34,1,()=>{
 c.beginPath();c.arc(0,0,91,-pi/2,pi/2);paint(null,gold,8);line([0,-97,0,96],ink,5);
 dot(0,0,79,79,grad(-60,-60,50,62,'#70ece4','#2d9bd7','#172d75'),ink,2);c.clip();
 for(let i of [23,52,70]){dot(0,0,i,79,null,'#fff7',.8);dot(0,0,79,i,null,'#fff7',.8)}
 path([-78,-49,-44,-61,-38,-49,-24,-44,-49,-13,-42,1,-63,-9,-78,-35],'#9fbd54');
 path([-50,-3,-19,3,-14,17,-32,58,-43,42,-38,24,-56,10],'#a9d262');
 path([-1,-31,22,-62,56,-53,85,-24,65,-18,49,1,34,-17,21,-9,6,-22],'#9bca67');
 path([3,-15,21,-11,38,8,23,40,13,45,11,19,-6,13,-12,-4],'#e1c65a');dot(60,34,14,9,'#d4a751');
 dot(-29,-42,25,12,'#ffffff29')});break;
 case 209:for(let x of [-87,79]){wood(x,-62,15,106);wood(x-8,10,15,59)}wood(-110,-55,220,35);path([-104,-3,104,-3,119,17,-119,17,-104,-3],'#e8a461',ink,2);wood(-119,17,238,14);break;
 case 211:for(let i=0;i<5;i++)at(0,45-i*23,(i%3-1)*.03,1,()=>{box(-90,-14,180,27,3,colors[i],ink);box(-80,-10,164,19,1,paper);for(let j=0;j<4;j++)line([-76,-7+4*j,81,-7+4*j],'#b49563',.6);box(17*i-30,-16,37,11,2,colors[i],ink)});break;
 case 212:for(let k=0;k<3;k++)at(k===0?0:k===1?-43:43,k===0?-41:42,0,1,()=>{box(-41,-41,82,82,9,colors[k*2],ink,2);box(-34,-34,68,68,6,paper,ink);letter(k,0,0,1.5)});break;
 case 213:box(-90,-25,180,110,12,'#bd5029',ink,2);colors.forEach((v,i)=>{let x=i*28-70,y=-62+(i%3)*8;box(x-12,y,24,113,4,v,ink);path([x-10,y,x-4,y-22,x+4,y-22,x+10,y],v,ink);line([x-10,y+14,x+10,y+14],ink,4)});box(-90,5,180,85,8,grad(0,5,0,90,'#ffd75d','#e05a24'),ink,2);star(0,49,36);break;
 case 214:dot(0,0,104,68,null,'#643218',3);for(let j=0;j<20;j++){let a=tau*j/20;bead(104*Math.cos(a),68*Math.sin(a),11,colors[Math.floor(j/5)])}break;
 default:throw Error('Unknown school prop')
 }
}
const node=typeof module!=='undefined'&&module.exports;
const entries=Object.entries(catalog).map(([k,[source,name,search]])=>{
 const code=Number(k),portrait=[31,34,35,36,77,169,200,205,208].includes(code);
 return {id:'uhd-'+source,source,code,kind:'prop',name,category:'मूल 4K • स्कूल और पढ़ाई',search:source+" "+search,rect:[0,0,portrait?2160:3840,portrait?3840:2160]};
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
if(node)module.exports=api;else root.SVSSchool=api;
})(globalThis);
