// Studio fruit and vegetable drawings. Paths are evaluated at the final pixel size.
(function(root){
'use strict';
const catalog={"0":["premium-tomato","टमाटर"],"1":["premium-eggplant","बैंगन"],"2":["premium-carrot","गाजर"],"3":["premium-gourd","लौकी"],"4":["premium-mango","आम"],"5":["premium-apple","सेब"],"21":["premium-grapes","अंगूर"],"22":["premium-orange","संतरा"],"23":["premium-guava","अमरूद"],"27":["premium-pumpkin","कद्दू"],"28":["premium-cucumber","खीरा"],"29":["premium-pomegranate","अनार"],"45":["premium-red-tomatoes","लाल टमाटर"],"46":["premium-purple-brinjal","बैंगनी बैंगन"],"47":["premium-green-lauki","हरी लंबी लौकी"],"48":["premium-fresh-carrot","पत्तों वाली गाजर"],"49":["premium-red-onions","लाल प्याज़"],"50":["premium-potatoes","आलू"],"51":["premium-green-peas","हरी मटर"],"54":["premium-chili-lime","हरी मिर्च और नींबू"],"59":["premium-v3-brinjal-tomato","बैंगन और टमाटर"],"62":["premium-dot-v4-red-radish","लाल मूली की गड्डी"],"67":["premium-dot-v5-pomegranate-pile","पके अनार का ढेर"],"81":["premium-dot-hundred-props-10","कटे सफेद नारियल"],"82":["premium-dot-hundred-props-11","बैंगनी अंगूर का गुच्छा"],"105":["premium-dot-twohundred-props-b-02","चुकंदर"],"108":["premium-dot-twohundred-props-b-05","लहसुन"],"110":["premium-dot-twohundred-props-b-07","सफेद मशरूम"],"111":["premium-dot-twohundred-props-b-08","लाल पीली शिमला मिर्च"],"112":["premium-dot-twohundred-props-b-09","पका पपीता"],"114":["premium-dot-twohundred-props-b-11","तरबूज"],"115":["premium-dot-twohundred-props-b-12","आड़ू"],"116":["premium-dot-twohundred-props-b-13","स्ट्रॉबेरी"],"117":["premium-dot-twohundred-props-b-14","चीकू फल"],"119":["premium-dot-twohundred-props-b-16","खजूर"],"137":["premium-dot-fivehundred-props-b-02","जामुन फल"],"138":["premium-dot-fivehundred-props-b-03","फालसा फल"],"140":["premium-dot-fivehundred-props-b-05","आंवला"],"141":["premium-dot-fivehundred-props-b-06","करौंदा"],"143":["premium-dot-fivehundred-props-b-08","लोकाट फल"],"144":["premium-dot-fivehundred-props-b-09","शहतूत फल"],"145":["premium-dot-fivehundred-props-b-10","काले अंगूर"],"146":["premium-dot-fivehundred-props-b-11","लाल अमरूद"],"147":["premium-dot-fivehundred-props-b-12","कागजी नींबू"],"148":["premium-dot-fivehundred-props-b-13","संतरे का टुकड़ा"],"149":["premium-dot-fivehundred-props-b-14","मौसंबी फल"],"156":["premium-dot-fivehundred-props-c-05","तिंडा सब्जी"],"157":["premium-dot-fivehundred-props-c-06","परवल जोड़ी"],"159":["premium-dot-fivehundred-props-c-08","लाल मूली"],"160":["premium-dot-fivehundred-props-c-09","बैंगनी गाजर"],"161":["premium-dot-fivehundred-props-c-10","सफेद शलजम"],"162":["premium-dot-fivehundred-props-c-11","सफेद प्याज"],"164":["premium-dot-fivehundred-props-c-13","हरी मटर की फली"],"165":["premium-dot-fivehundred-props-c-14","फ्रेंच बीन्स"],"167":["premium-dot-fivehundred-props-c-16","सूखी लाल मिर्च"]};
const {PI,sin,cos,sqrt}=Math,TAU=2*PI;
function illustration(c,id){
 let seed=239+id;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pal={red:'ffab62 fa3027 b80623 5a0821',apple:'ffe093 eb2b24 a50026 5d0620',orange:'fff795 ffa718 e45a03 a73003',lemon:'fffec3 ffd82f e9a51e 9d6411',green:'e8ff83 8cce29 408e21 155725',jade:'b6ed62 41ae48 067135 073b28',purple:'ce9ceb 854bbb 482067 1b103a',black:'aaa3ca 524171 261433 130b23',pink:'ffb189 dd4173 93224c 531037',ivory:'fffef5 f8ebcf cda879 74482f',brown:'facc89 b57538 844322 4e2011',white:'ffffff fffbee d4cac0 918281',peach:'fff2ac ffab55 f25b43 b62431',wine:'fd8586 b62552 75133c 380e2d'};
 const colors=k=>(pal[k]||k).split(' ').map(s=>'#'+s);
 const shade=(k,x,y,w,h)=>{
  const g=c.createRadialGradient(x-w*.33,y-h*.43,0,x-w*.16,y-h*.22,Math.max(w,h)*1.42);
  colors(k).forEach((v,i)=>g.addColorStop([0,.39,.76,1][i],v));return g;
 };
 function at(x,y,a,s,fn){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore()}
 function e(x,y,w,h,col,a=0){c.beginPath();c.ellipse(x,y,w,h,a,0,2*PI);c.fillStyle=col;c.fill()}
 function line(d,col,width){c.beginPath();c.moveTo(d[0],d[1]);c.bezierCurveTo(...d.slice(2));c.lineWidth=width;c.lineCap='round';c.strokeStyle=col;c.stroke()}
 function gloss(x,y,w,h){e(x-w*.44,y-h*.51,w*.22,h*.085,'#ffffff53',-.7);e(x-w*.21,y-h*.68,w*.06,h*.042,'#ffffff9e')}
 function dust(x,y,w,h,n){
  for(let j=0;j<n;j++){let a=rand()*PI*2,b=sqrt(rand())*.97,r=.18+rand()*.64;
   e(x+w*b*cos(a),y+h*b*sin(a),r,r*.77,j%3?'#50110929':'#ffffd967')}
 }
 function fruit(x,y,w,h,k,n=0){e(x,y,w,h,shade(k,x,y,w,h));if(n)dust(x,y,w,h,n);else gloss(x,y,w,h)}
 function leaf(x,y,a,s,k='green'){
  at(x,y,a,s,()=>{
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(9,-21,32,-16,57,-7);c.bezierCurveTo(34,10,19,14,0,0);c.fillStyle=shade(k,25,-3,31,18);c.fill();
   line([0,0,19,-6,39,-4,54,-7],'#e1ff8f99',1.05);
   for(let i=1;i<=6;i++){let x=i*6;line([x,-3,x+3,-4,x+5,-7,x+7,-10],'#f3ffad61',.51)}
  })
 }
 function stem(x,y){line([x,y,x-4,y-10,x+5,y-18,x+7,y-22],'#643319',5);line([x-1,y,x-5,y-10,x+4,y-18,x+6,y-22],'#d39543',1.2);leaf(x+2,y-13,-.07,.93)}
 function star(x,y,s,k='jade',n=6){for(let j=0;j<n;j++)leaf(x,y,PI*2*j/n,s,k);e(x,y,s*9,s*9,'#648415')}
 function tomato(){fruit(0,6,57,48,'red');e(0,-24,25,7,'#980e174d');at(0,-26,0,1,()=>{c.scale(1,.49);star(0,0,.78)});line([0,-26,-4,-30,-4,-35,6,-42],'#30652b',5)}
 function rootVeg(k,round=false,long=false){
  const bottom=round?36:83;
  c.beginPath();c.moveTo(-27,-23);c.bezierCurveTo(-29,-50,29,-48,28,-23);c.bezierCurveTo(29,round?28:4,round?10:5,bottom-12,0,bottom);c.bezierCurveTo(-9,bottom-8,-28,round?25:0,-27,-23);
  c.fillStyle=shade(k,0,-10,38,56);c.fill();
  line([0,bottom,2,bottom+4,-4,bottom+7,-3,bottom+12],colors(k)[2],1.3);
  for(let j=0;j<7;j++){let y=-25+j*(round?7:11),x=(j%2?-1:1)*(22-j*2.6);line([x,y,x*.9,y+1,x*.76,y+2,x*.48,y+1],'#6d2a1544',1.25)}
  for(let j=-2;j<=2;j++)leaf(j,-37,-1.55+j*.41,(long?1.23:.78)-Math.abs(j)*.092,j%2?'jade':'green')
 }
 function eggplant(){c.beginPath();c.moveTo(-16,-44);c.bezierCurveTo(-11,-5,-53,17,-32,49);c.bezierCurveTo(-13,76,43,60,32,19);c.bezierCurveTo(26,-4,14,-20,15,-44);c.closePath();c.fillStyle=shade('purple',-4,7,42,64);c.fill();e(-20,11,5,16,'#ffffff4d',.38);star(0,-38,.41);line([0,-40,-4,-53,4,-61,12,-63],'#3c8123',6)}
 function squash(k,tip){
  c.beginPath();c.moveTo(-9,-59);c.bezierCurveTo(-6,-16,-32,1,-29,40);c.bezierCurveTo(-27,70,27,70,29,40);c.bezierCurveTo(32,2,8,-17,10,-59);c.closePath();c.fillStyle=shade(k,0,2,34,70);c.fill();line([-4,-55,-3,0,-31,22,-14,49],'#ffffbe69',3);line([0,-58,0,-63,-5,-66,tip,-70],'#45832c',5)
 }
 function berry(k,w,h){fruit(0,0,w,h,k);e(0,-h*.85,w*.12,h*.05,'#330c2188')}
 function bunch(k,rows,r,spread,tall){
  line([0,-18,-11,-52,2,-68,19,-83],'#6a5519',4);leaf(-1,-59,0,.99);leaf(-2,-63,-2.8,.78,'jade');
  for(let j=rows-1;j>=0;j--){
   const n=Math.max(1,Math.round(spread-j*(spread-1)/(rows-1)));
   for(let i=0;i<n;i++){let x=(i-(n-1)/2)*1.62*r+(rand()-.5)*r*.44,y=-37+j*r*1.29*tall+(rand()-.5)*r*.42;
    at(x,y,rand()*.38,r/16,()=>berry(k,16,16*tall))}
  }
 }
 function onion(k){line([0,-36,-2,-50,-7,-55,-6,-64],'#b07e49',6);
  if(id!==108)for(let j=0;j<16;j++)line([0,46,rand()*20-10,51,rand()*15-9,56,rand()*29-15,60+rand()*6],'#bb9452',1);
  for(let j of [1,.8,.52,.24]){
   c.beginPath();c.moveTo(-5,-52);c.bezierCurveTo(-12*j,-28,-57*j,-31,-53*j,9);c.bezierCurveTo(-49*j,59,49*j,59,53*j,9);c.bezierCurveTo(57*j,-30,12*j,-28,3,-52);c.closePath();c.fillStyle=shade(k,0,3,49,55);c.fill();c.strokeStyle='#9f5e493e';c.lineWidth=1;c.stroke()
  }
 }
 function chilli(k){c.beginPath();c.moveTo(-10,-37);c.bezierCurveTo(-23,26,35,47,48,49);c.bezierCurveTo(28,35,17,9,13,-34);c.closePath();c.fillStyle=shade(k,1,-12,20,49);c.fill();star(1,-34,.26);line([1,-34,4,-49,-5,-57,-13,-55],'#467021',4);line([-5,-26,-7,-5,0,9,9,15],'#fff7bc88',2)}
 function citrus(k,n){fruit(0,4,51,49,k,1700);e(-9,-37,6,3,'#647915');leaf(-9,-37,-.39,n)}
 function pomegranate(){fruit(0,4,51,51,'apple',280);at(-5,-39,0,1,()=>{c.beginPath();c.moveTo(-10,3);for(let j=0;j<=6;j++)c.lineTo(-15+5*j,j%2?-7:-18);c.lineTo(10,3);c.fillStyle=shade('red',1,-9,16,12);c.fill();e(0,-10,9,3,'#5e1018')})}
 function peas(open){at(0,0,-.55,1,()=>{
  c.beginPath();c.moveTo(-88,4);c.bezierCurveTo(-50,-28,19,-35,88,2);c.bezierCurveTo(41,11,-16,36,-88,4);c.fillStyle=shade('green',1,0,74,29);c.fill();
  if(open)for(let j=-2;j<=2;j++)fruit(j*24,-3+1.4*j*j,12,12,'green');
  line([-81,5,-46,21,4,31,86,3],'#39842e',5);leaf(-75,4,3,.35,'jade')})}
 function beans(k,n){for(let j=0;j<n;j++)at(j*10,10*j,.04*j,1,()=>{line([-61,48,-16,12,7,-42,38,-60],colors(k)[2],10);line([-61,47,-16,11,7,-43,38,-61],colors(k)[1],6);line([36,-61,40,-64,42,-65,41,-70],'#526b12',3)})}
 function mushroom(){c.beginPath();c.moveTo(-10,-7);c.bezierCurveTo(-9,24,-25,43,-8,46);c.bezierCurveTo(24,52,17,29,10,-6);c.fillStyle=shade('ivory',1,12,23,37);c.fill();e(0,-5,42,10,'#8e6747');c.beginPath();c.moveTo(-42,-5);c.bezierCurveTo(-45,-58,45,-58,42,-5);c.bezierCurveTo(20,5,-21,7,-42,-5);c.fillStyle=shade('white',0,-18,42,30);c.fill()}
 function group(fn){at(-34,5,-.31,.76,fn);at(33,6,.27,.82,fn);at(2,30,-.12,.64,fn)}
 switch(id){
 case 0:tomato();break;case 45:group(tomato);break;
 case 1:at(0,0,.5,1,eggplant);break;case 46:at(-18,1,.21,1,eggplant);at(27,16,.64,.82,eggplant);break;
 case 59:at(-28,0,-.66,1,eggplant);at(38,21,.12,.78,tomato);break;
 case 2:at(0,0,.88,1,()=>rootVeg('orange'));break;
 case 48:case 62:case 160:for(let j=-1;j<=1;j++)at(j*23,j*5,.36+j*.29,.88,()=>rootVeg(id===48?'orange':id===62?'pink':'purple',id===62,true));break;
 case 3:at(0,0,.48,1,()=>squash('green',-4));break;
 case 47:at(0,0,.77,1,()=>{c.scale(.74,1.5);squash('b7fb80 83d66f 439548 2f631c',-11)});break;
 case 4:at(0,0,.48,1,()=>{c.beginPath();c.moveTo(-40,-11);c.bezierCurveTo(-45,-68,50,-64,48,-12);c.bezierCurveTo(48,28,4,73,-33,57);c.bezierCurveTo(-18,38,-40,19,-40,-11);c.fillStyle=shade('fff988 ffc31c eb620b 99511b',0,-3,48,52);c.fill();leaf(-1,-48,-.5,1);gloss(0,0,44,47)});break;
 case 115:fruit(0,0,52,46,'peach',850);line([0,-40,-23,-30,-18,26,-4,45],'#ac352888',2.6);leaf(0,-38,-.6,.9);leaf(-2,-37,-2.7,.64,'jade');break;
 case 5:fruit(-15,4,36,46,id===5?'apple':'peach');fruit(14,4,36,46,id===5?'apple':'peach');stem(0,-30);break;
 case 21:bunch('green',6,14,5,1.1);break;case 82:bunch('purple',5,16,5,1.16);break;
 case 145:bunch('black',6,13,6,1.28);break;
 case 22:citrus('orange',.85);break;
 case 23:at(0,0,-.2,1,()=>{fruit(0,9,50,51,'green',450);leaf(-5,-38,-.47,1);star(0,51,.17,'brown')});break;
 case 27:for(let i=2;i>=0;i--)for(let sign of i?[1,-1]:[1])fruit(sign*i*24,5,30-i*2,48-i*4,'orange',95);line([0,-38,-2,-45,0,-58,13,-61],'#406b1d',10);break;
 case 28:case 157:for(const i of id===157?[-1,1]:[0])at(i*27,0,.58+i*.16,1,()=>{fruit(0,0,21,65,id===28?'jade':'green',460);for(let j=-1;j<=1;j++)line([j*8,-55,j*19,-25,j*19,28,j*8,55],'#efff985c',1.9)});break;
 case 29:pomegranate();break;case 67:group(pomegranate);break;
 case 49:case 162:onion(id===49?'pink':'ivory');break;
 case 50:for(let i=0;i<3;i++)at((i-1)*36,i===1?-19:17,i*.73,.85,()=>fruit(0,0,32,47,'fce49d d6994f a05e2c 603b1f',470));break;
 case 51:peas(true);for(let i=0;i<4;i++)fruit(-6+17*i,42-9*i,10,10,'green');break;
 case 54:at(-15,0,-.64,1,()=>chilli('jade'));at(14,-17,1.5,.8,()=>chilli('green'));fruit(-29,25,30,29,'lemon',300);break;
 case 81:for(let i of [-1,1])at(i*34,i*15,i*.47,1,()=>{fruit(0,0,42,39,'brown',1000);e(0,-7,40,30,'#422317');e(0,-7,38,28,'#fffdf2');fruit(0,-10,29,20,'white',100)});break;
 case 105:case 159:case 161:at(0,0,.36,1,()=>rootVeg(id===105?'wine':id===159?'red':'ivory',id!==159,true));break;
 case 108:for(let i=-6;i<=6;i++)line([0,46,i,49,i*1.4,52,i*2,58],'#bf8748',1.5);for(const j of [-2,2,-1,1,0])at(j*15,0,-j*.21,1,()=>{c.scale(.38,1);onion('white')});break;
 case 110:group(mushroom);break;
 case 111:for(let i of [-1,1])at(i*42,0,i*.2,.78,()=>{for(let j of [-1,1,0])fruit(j*23,0,24,j?48:53,i===1?'lemon':'red');star(0,-42,.43);line([0,-42,3,-50,-6,-56,2,-65],'#286424',8)});break;
 case 112:fruit(-26,0,36,65,'lemon',440);at(26,9,.59,1,()=>{fruit(0,0,35,64,'orange',350);e(0,1,19,39,'#ac4307');for(let i=0;i<110;i++){const a=rand()*TAU,b=sqrt(rand());fruit(15*b*cos(a),35*b*sin(a),2.5,2.5,'black')}});break;
 case 114:fruit(0,0,69,52,'green',420);for(let j=-3;j<=3;j++)line([j*4,-46,j*25,-30,j*24,30,j*4,46],'#0e671cc0',5);break;
 case 116:for(let j=0;j<3;j++)at((j-1)*36,j===1?22:-9,(j-1)*.55,.87,()=>{c.beginPath();c.moveTo(0,43);c.bezierCurveTo(-72,-6,-36,-39,0,-32);c.bezierCurveTo(36,-39,72,-6,0,43);c.fillStyle=shade('red',0,-4,40,42);c.fill();for(let y=-21;y<35;y+=9)for(let x=-26;x<=26;x+=9)if(Math.abs(x)<29-(y+18)*.38)e(x,y,1.5,2.3,'#ffe69d');at(0,-29,0,1,()=>{c.scale(1,.44);star(0,0,.59)})});break;
 case 117:group(()=>{fruit(0,0,39,44,'brown',800);star(0,-34,.2,'brown')});break;
 case 119:case 137:case 138:case 141:case 143:{
 const k={119:'brown',137:'black',138:'purple',141:'pink',143:'orange'}[id];
 leaf(-22,-13,-2.3,1.13,'jade');leaf(-7,-18,-.93,1.24);
 const n={119:7,137:6,138:17,141:5,143:4}[id];
 for(let i=0;i<n;i++){let x=sin(i*2.4)*sqrt(i)*17,y=cos(i*2.4)*sqrt(i)*11;at(x,y,i*1.72,1,()=>{let w=50/sqrt(n),h=w*({119:1.97,137:1.55,138:1,141:1.18,143:1.29}[id]);berry(k,w,h);if(id===143)star(0,h*.86,.11,'brown');if(id===119)line([0,-h*.85,-w*.4,1,w*.4,3,0,h*.84],'#42120b88',2)})}break}
 case 140:case 156:fruit(0,0,51,50,id===140?'f5ffad d6de60 9caf23 558027':'green',460);if(id===140){for(let i=-2;i<=2;i++)line([i*5,-47,i*29,-30,i*29,30,i*5,47],'#62730977',1);leaf(-4,-46,-.41,.82)}else star(0,-35,.32);break;
 case 144:for(let j of [-1,1])at(23*j,0,.19*j,.71,()=>bunch('black',9,9,4,1));break;
 case 146:fruit(-23,-10,46,47,'green',500);leaf(-22,-52,-.4,1);fruit(26,13,46,42,'green',420);e(26,11,43,39,'#ffe4ae');fruit(26,11,39,35,'pink',160);for(let i=0;i<25;i++)e(26+23*cos(i),11+19*sin(i),1.8,2.6,'#ffe9a7',i);break;
 case 147:fruit(-20,0,37,32,'lemon',550);leaf(-17,-30,-.4,1);at(34,18,0,.65,()=>slice('lemon'));break;
 case 148:c.save();c.rotate(-.32);c.beginPath();c.rect(-60,-1,120,62);c.clip();slice('orange');c.restore();break;case 149:fruit(-29,-15,46,45,'green',730);at(29,14,0,.86,()=>slice('lemon'));break;
 case 164:at(5,-22,-.34,.82,()=>peas(false));peas(true);break;
 case 165:beans('jade',5);break;
 case 167:for(let j=0;j<3;j++)at(j*23,0,j*.44,.92,()=>chilli('apple'));break
 }
 function slice(k){e(0,0,54,54,colors(k)[1]);e(0,0,50,50,'#fffee0');for(let i=0;i<10;i++)at(0,0,i*PI/5,1,()=>{
  c.beginPath();c.moveTo(5,1);c.arc(0,0,46,.018,.605);c.closePath();c.fillStyle=shade(k,20,9,31,22);c.fill();
  for(let j=0;j<16;j++){let a=.04+rand()*.52;e(30*cos(a),30*sin(a),11*rand(),.56,'#fffac980',a)}
 })}
}
const node=typeof module!=='undefined'&&module.exports;
const entries=Object.entries(catalog).map(([k,[source,name]])=>{
 const code=Number(k),portrait=[1,3,4,5,23,29,42,48,49,82,105,108,112,145,159,161,162].includes(code);
 return {id:'uhd-'+source,source,code,kind:'prop',name,category:'मूल 4K • फल और सब्ज़ियाँ',search:source,rect:[0,0,portrait?2160:3840,portrait?3840:2160]};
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
if(node)module.exports=api;else root.SVSHarvest=api;
})(globalThis);
