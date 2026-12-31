/* Village sets for Smart Video Studio. Uses the editor's standard scene, rig and speech data. */
(() => {
'use strict';
const B=window.SVSBg,P=window.SVSPuppet,S=window.SVSStore,target=document.querySelector('#filmMaker');
if(!B||!P||!S||!target||document.querySelector('#gaon'))return;
const places=['घर का आँगन','तालाब','घर के अंदर','शाम के खेत','हाट बाज़ार','गाँव का कुआँ','चाँदनी रात','घना जंगल','गौशाला','रसोई','स्कूल','पुरानी हवेली','राजदरबार','महल का बाग','आश्रम','खजाने की गुफा','कक्षा','रेलवे स्टेशन','अस्पताल','पुलिस थाना','रात का जंगल','हवेली के अंदर','पहाड़ी पुल','नदी का घाट',"गाँव का मेला","शादी का मंडप","होली का चौक","दीपावली की रात","रेगिस्तान","बर्फीला गाँव","समुद्र का किनारा","बारिश की गली","चाय की दुकान","कुम्हार का घर","लोहार की भट्ठी","मिठाई की दुकान","सेठ की बैठक","झोपड़ी के अंदर","शाही शयनकक्ष","अनाज का गोदाम","झरना","आम का बाग","बाँस का जंगल","जादुई वन","प्राचीन मंदिर","किले का दरवाज़ा","कालकोठरी","स्वर्गलोक","बरगद की पंचायत","सरसों का खेत","पनचक्की","दूध की डेयरी","बस अड्डा","डाकघर","पुस्तकालय","खेल का मैदान","खंडहर मंदिर","चुड़ैल की झोपड़ी","कब्रिस्तान","सुनसान सुरंग","जलमहल","हिम गुफा","पाताल लोक","सूर्य रथ","महल की छत","हाथीशाला","धनुर्विद्या मैदान","राजकोष","मछली बाज़ार","समुद्री प्रकाशस्तंभ","जहाज़ का डेक","गुप्त द्वीप","प्राचीन बावड़ी"];
const maps=['gaon-abc94.webp','gaon-24e00.webp','kp-yard.webp','kp-palace.webp','kp-city.webp','kp-night.webp',"ks4-0.webp","ks4-1.webp","ks4-2.webp","ks4-3.webp","ks4-4.webp","ks4-5.webp","b6-0.webp","b6-1.webp","b6-2.webp","b6-3.webp","b6-4.webp","b6-5.webp","b6-6.webp"].map(src=>{const im=new Image();im.src=src;return im});
const homeArt=new Image();homeArt.src='kp-home.webp';
function paint(c,i,w,h){
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(i===0&&homeArt.naturalWidth){c.drawImage(homeArt,0,0,w,h);return}
 const im=maps[i>>2];if(!im.naturalWidth)return;
 if(i===72){c.drawImage(im,0,0,w,h);return}
 const a=im.naturalWidth/2,b=im.naturalHeight/2;
 c.drawImage(im,(i%2)*a+2,((i>>1)%2)*b+2,a-4,b-4,0,0,w,h);
}
places.forEach((name,i)=>{
 const key='gaon_v1_'+i;
 B.KINDS[key]='🎨 '+name+' · 2D';
 B.SCENES[key]=t=>maps[i>>2].naturalWidth?[{d:0,draw:c=>paint(c,i,B.DW,B.DH)}]:B.SCENES.village(t);
});
const people=[
 ['किशनलाल','man','side','#73777e','#fffaf2',{mustache:'thick'}],
 ['सरपंच','elder','bald','#f3830b','#fffaf2',{mustache:'white',gamchha:'#087c80',gamchhaStyle:'shoulder',tilak:true}],
 ['गौरी','woman','bun','#bb1934','#c71d31',{bindi:true,earrings:true}],
 ['मोहन','man','short','#147e7a','#f8e8ca',{gamchha:'#d84f28',gamchhaStyle:'neck'}],
 ['दादी','elder','bun','#6749a8','#5936a4',{bindi:true,earrings:true,glasses:true}],
 ['राधा','woman','long','#087e92','#0b7d88',{bindi:true,earrings:true}],
 ['किसान','man','short','#fff4da','#fff9e4',{turban:'#c6361d',mustache:'thick'}],
 ['मास्टर जी','man','side','#99c2df','#41425a',{glasses:true,mustache:'thin'}],
 ['सेठ जी','man','bald','#9c2020','#fff7e5',{mustache:'thick'}],
 ['डॉक्टर','woman','bun','#fffdf9','#ed5883',{glasses:true}]
,...['छोटू','मीरा','दादाजी','माँ','राजा','रानी','मंत्री','साधु','दरोगा','कुम्हार','चुड़ैल','अमन','लकड़हारा','पनिहारिन','हलवाई','शिक्षिका','राजकुमार','राजकुमारी','पहरेदार','जादूगर','चोर','परी','लोहार','इंस्पेक्टर',"डाकिया","नर्स","कंडक्टर","पत्रकार","मछुआरा","मालिन","बढ़ई","दर्जिन","धनुर्धर","वीरांगना","असुरराज","अप्सरा","ज्योतिषी","वैद्य दादी","पुजारी","तीर्थयात्री","वकील","न्यायाधीश","इंजीनियर","वैज्ञानिक"].map((name,j)=>[name,(j>=24?j%2===1:[1,3,5,10,13,15,17,21,23].includes(j))?'woman':[2,7,19,36].includes(j)?'elder':'man','short','#c34424','#fff7dd',{}])
].map(([name,body,style,top,bottom,acc],i)=>{
 const fem=i>=34?i%2===1:[2,4,5,9,11,13,15,20,23,25,27,31,33].includes(i);
 const rig=P.normalize({kind:'human',style:'desi2d',skin:['#efae73','#efa96b','#f4b67d','#cd8756'][i%4],body,fem,wide:i<2?1.22:1.04,waist:i<2?1.08:1,head:1.08,
 hair:{style,color:body==='elder'?'#fff9e7':'#25160f'},outfit:{style:fem?'saree':i===7?'shirt_pant':'kurta_dhoti',top,bottom,accent:fem?'#ffca54':top},acc});
 rig.gaonInk=i;return {name,rig,useImage:false,voice:{...P.defaultVoice(rig),pitch:['+0','-8','+5','+4','-6','+1','-4','+2','-5','+3','+13','+16','-9','+2','-7','+4','-4','-9','-5','+3','-8','+7','-3','+5','-5','+1','+2','+6','-6','-10','+3','+8','-8','-2','-2','+3','-5','+4','-4','+5','-1','+2','+2','+1','-10','+6','-7','-5','+2','+4','-3','-2','+3','+1'][i]+'Hz'}};
});
// Art comes from original character sheets. Coordinates refer to their native pixels.
// sheet, bounds, foot pivot, mouth, eyes, facing
const model=[
 [0,45,42,366,899,208,238,194,210,145,258,145,1],
 [0,410,42,828,899,573,603,194,576,145,622,145,1],
 [0,829,51,1256,899,1102,1054,224,1030,163,1085,164,-1],
 [0,1300,51,1625,899,1467,1419,223,1396,164,1449,164,-1],
 [1,50,42,457,881,188,231,193,202,151,250,146,1],
 [1,486,10,780,881,636,677,185,645,137,692,133,1],
 [1,900,58,1302,881,1074,1051,206,1024,157,1081,164,-1],
 [1,1306,15,1740,881,1555,1531,185,1513,131,1567,136,-1],
 [2,65,33,353,860,215,245,181,224,139,265,137,1],
 [2,491,59,749,860,622,649,195,626,157,672,153,1],
 [2,834,68,1316,860,1111,1090,201,1080,147,1126,153,-1],
 [2,1430,63,1706,860,1562,1542,200,1517,158,1565,158,-1],
 [4,90,74,428,878,207,246,237,219,195,265,189,1],
 [4,470,78,782,878,640,680,233,650,191,699,186,1],
 [4,890,12,1325,878,1057,1100,202,1064,153,1110,147,1],
 [4,1385,45,1734,878,1570,1523,207,1501,159,1550,164,-1],
 [5,26,6,460,880,193,236,192,205,147,246,143,1],
 [5,505,8,798,880,653,686,202,659,165,699,161,1],
 [5,899,8,1299,880,1127,1103,212,1090,162,1133,166,-1],
 [5,1342,12,1738,880,1590,1550,211,1536,158,1580,161,-1],
 [6,52,14,445,878,208,243,196,215,150,258,145,1],
 [6,500,9,797,878,653,686,194,660,145,700,140,1],
 [6,876,12,1299,873,1125,1084,202,1059,156,1109,161,-1],
 [6,1338,6,1735,878,1570,1541,187,1519,140,1565,144,-1],
 [7,18,4,440,883,202,254,162,230,123,273,117,1],
 [7,443,32,846,878,610,667,175,639,141,685,131,1],
 [7,847,8,1343,878,1094,1102,182,1095,124,1142,135,-1],
 [7,1346,16,1760,881,1565,1543,169,1522,120,1575,130,-1],
 [8,14,3,436,872,183,237,186,211,150,253,145,1],
 [8,399,32,861,867,604,676,204,646,173,690,166,1],
 [8,904,4,1309,867,1112,1137,191,1108,149,1150,144,1],
 [8,1348,5,1756,870,1541,1526,207,1518,158,1562,165,-1],
 [9,17,2,430,885,198,249,171,219,127,263,120,1],
 [9,386,12,876,873,621,682,164,654,130,697,123,1],
 [9,877,2,1352,887,1096,1141,158,1108,112,1153,105,1],
 [9,1353,2,1743,885,1588,1540,175,1522,133,1567,137,-1],
[10,12,4,439,881,232,275,185,243,137,286,129,1],
[10,451,11,878,879,655,689,190,659,149,708,142,1],
[10,895,25,1350,878,1108,1083,188,1068,132,1122,142,-1],
[10,1372,18,1760,881,1554,1517,182,1498,131,1551,143,-1],
[11,12,4,439,880,233,289,169,256,123,307,117,1],
[11,451,21,878,876,656,680,170,648,132,698,121,1],
[11,895,7,1350,878,1090,1068,174,1054,121,1104,130,-1],
[11,1372,21,1760,876,1543,1520,175,1496,126,1548,135,-1],
[12,12,3,439,873,210,240,161,219,124,259,122,1],
[12,451,28,878,869,632,659,181,636,147,676,143,1],
[12,895,4,1350,872,1126,1114,166,1096,123,1138,126,-1],
[12,1372,11,1760,870,1560,1547,183,1526,148,1567,148,-1],
[13,12,0,439,887,231,265,205,222,153,282,143,1],
[13,451,52,878,887,665,686,222,655,174,715,166,1],
[13,895,20,1350,887,1112,1086,182,1057,130,1118,136,-1],
[13,1372,33,1760,887,1539,1499,205,1474,154,1530,163,-1],
[14,12,10,439,881,212,254,167,225,118,273,114,1],
[14,451,25,878,880,650,679,176,654,135,703,130,1],
[14,895,4,1350,881,1103,1090,174,1066,130,1116,134,-1],
[14,1372,20,1760,880,1548,1526,175,1502,130,1555,134,-1]
];
const poses=[0,3,4,8,6,9,5,7,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55];
const sheets=[];
const artReady=Promise.all(['lead','cast','more','walk','family','royal','town','village','castle','magic','f70','f71','f72','f73','f74'].map(async(name,n)=>{
 const im=new Image();im.src='kp-'+name+'.webp';await im.decode();
 const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;
 const c=cv.getContext('2d');c.drawImage(im,0,0);
 const pixels=c.getImageData(0,0,cv.width,cv.height),d=pixels.data;
 for(let k=0;k<d.length;k+=4){
   const mx=Math.max(d[k],d[k+2]),spill=d[k+1]-mx;
   if(spill>32){d[k+3]=Math.max(0,255-(spill-32)*2.45);d[k+1]=mx+9}
 }
 c.putImageData(pixels,0,0);sheets[n]=cv;
}));
window.SVSStoryArt={people,portrait,ready:artReady};
const originalDraw=P.draw;
function oval(c,x,y,w,h,fill){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill()}
// Low-pass smoothing: viseme/amplitude steps must never snap the body or
// mouth in one frame (that read as jerks/shocks). State resets on scrub.
const smoothState=new Map();
function smooth(key,t,target,tau){
 let s=smoothState.get(key);
 if(!s||t<s.t||t-s.t>.5){s={t,v:target};smoothState.set(key,s);return target}
 s.v+=(target-s.v)*(1-Math.exp(-(t-s.t)/tau));s.t=t;return s.v;
}
function speech(c,x,y,m,fem,t,seed){
 // Mouth anchored by its TOP edge just under the moustache/lip line, drawn
 // inside the head transform, so it moves with the head and never floats.
 const a=smooth((seed||7)+'mo',t||0,Math.min(1,Math.max(0,m[0])),.05);
 const wide=smooth((seed||7)+'mw',t||0,m[1]||0,.09);
 const round=smooth((seed||7)+'mr',t||0,m[2]||0,.09);
 if(a<.03)return;
 const w=(13+13*wide)*(1-.3*round),h=2+15*a;
 c.save();c.translate(x,y+2+h);
 oval(c,0,0,w+1,h+1,fem?'#ac3027':'#733225');oval(c,0,0,w,h,'#50181c');c.clip();
 oval(c,0,h*.88,w*.77,h*.56,'#e96661');
 if(round<.55){c.fillStyle='#fff6e5';c.fillRect(-w,-h,w*2,h*.54)}
 c.restore();
}
// Joint positions measured in the native lead and cast sheets. Feet use
// distance in stage coordinates, independent of camera zoom and frame rate.
function villageLead(c,id,st){
 const female=id===2,t=st.lt||0,walk=st.action==='walk',speak=!!st.talking;
 const pose=female?4:speak&&!walk?1:0;
 const [sheet,l,u,r,b,px,mx,my,ex,ey,fx,fy]=model[pose],img=sheets[sheet];
 const h=b-u,scale=st.h/h,hand=pose===1?365:0,dir=st.flip?-1:1;
 const draw=()=>c.drawImage(img,l,u,r-l,b-u,l,u,r-l,b-u);
 const path=points=>{c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath()};
 function pivot(x,y,a){c.translate(x,y);c.rotate(a);c.translate(-x,-y)}
 const mouth=st.mouth||P.KIT.MOUTH[st.vis]||P.KIT.MOUTH.X;
 const beat=Math.sin(t*2.4+.26*Math.sin(t*1.6)),accent=smooth('lead'+id+'a',t,speak?Math.min(1,mouth[0]*1.65):0,.16),env=smooth('lead'+id+'env',t,speak?1:0,.24);
 const place=st.placement;
 let swing=0,step=0,lift=0,stance=0,side=0;
 if(walk){
  const dist=place?place.total*h/105:0;
  const count=place?Math.max(2,Math.round(dist/(h*.086))):2;
  const length=place?dist/count:61,progress=place?count*place.at/place.total:1+(t*2.6%2);
  const i=Math.floor(progress+.5),lo=place?Math.max(0,i-.5):i-.5,hi=place?Math.min(count,i+.5):i+.5;
  const f=Math.max(0,Math.min(1,(progress-lo)/(hi-lo))),a=f*f*(3-2*f);
  const anchor=j=>place?Math.min(count,Math.max(0,j)):j;
  side=i%2;stance=(i-progress)*length;
  step=(anchor(i-1)*(1-a)+anchor(i+1)*a-progress)*length;
  lift=(female?18:32)*Math.sin(Math.PI*f)**2;
  swing=(side?1:-1)*(step-stance)/72;
 }
 c.save();c.globalAlpha*=st.alpha??1;c.translate(st.x,st.y);c.scale(dir*scale,scale);
 if(!st.noShadow)oval(c,0,-3,151,13,'rgba(62,32,11,.27)');
 if(!walk){const bm=speechMotion(t,mouth,speak,st.seed||7);c.rotate(bm.sway);c.translate(bm.dx,bm.bob);c.scale(1,bm.squash)}
 c.translate(-px,-b+5);
 // Each shoe stays rigid. Its shin joins the moving ankle to the garment.
 if(walk){
  const ankles=female?[[106,173,845,138],[190,302,842,245]]:[[104,201,835,145],[204,326,827,242]];
  for(const j of [1,0]){
   const [left,right,y,x]=ankles[j],dx=j===side?step:stance,dy=j===side?-lift:0;
   const knee=female?790:735;
   c.save();c.beginPath();c.rect(left+dx,knee-1,right-left,y+dy-knee+3);c.clip();
   c.translate(x,knee);c.transform(1,0,dx/(y-knee),1+dy/(y-knee),0,0);c.translate(-x,-knee);
   c.drawImage(img,left,knee,right-left,y-knee+2,left,knee,right-left,y-knee+2);c.restore();
   c.drawImage(img,left,y,right-left,b-y,left+dx,y+dy,right-left,b-y);
  }
 }
 const neck=female?226:218;
 const pendulum=!female&&walk;
 const arm=pendulum?[[52,377],[124,377],[122,482],[154,552],[125,591],[48,591]]:female?[[291,362],[320,340],[331,237],[452,221],[452,405],[305,408],[291,390]]:
 pose===1?[[676,314],[701,286],[728,244],[827,241],[827,416],[680,416]]:null;
 const drawArm=arm&&(speak||female||pendulum);
 // Neck and forearm rotate independently. The torso and silhouette remain anchored.
 c.save();
 if(walk){c.beginPath();c.rect(l,u,r-l,(female?832:770)-u);c.clip()}
 c.beginPath();c.rect(l,neck,r-l,b-neck);
 if(drawArm){c.moveTo(...arm[0]);for(const [x,y] of arm)c.lineTo(x,y)}
 if(drawArm)c.closePath();
 c.clip('evenodd');draw();c.restore();
 if(drawArm){
  c.save();
  if(female)oval(c,307,365,20,20,'#ffc383');
  if(pose===1)oval(c,682,350,13,26,'#666a71');
  if(pendulum){
   c.fillStyle='#686b72';c.beginPath();c.moveTo(85,373);c.lineTo(124,373);c.lineTo(163,551);c.lineTo(94,588);c.closePath();c.fill();
  }
  const angle=pendulum?.16*swing:female?(walk?.37+.17*swing:.36*(1-env)+env*(.035+.07*beat-.03*accent)+.012*beat):env*(.06*beat-.035*accent);
  pivot(pendulum?92:female?310:680,pendulum?386:female?366:346,angle);
  path(arm);c.clip();draw();c.restore();
 }
 c.save();
 const nod=env*(.016*Math.sin(t*2.3)+.014*accent)+.007*Math.sin(t*1.6+(st.seed||0));
 pivot(px,neck,nod+(st.expr==='sad'?.065:st.expr==='surprised'?-.048:0));
 c.beginPath();c.rect(l,u,r-l,neck+5-u);c.clip();draw();
 const blink=P.blinkAt(t,st.seed||7);
 if(blink<.7){
  for(const [x,y] of [[ex,ey],[fx,fy]]){
   oval(c,x,y,16,13,female?'#ffbe81':'#f2ae76');
   c.strokeStyle='#42201c';c.lineWidth=3;c.beginPath();c.moveTo(x-14,y);c.quadraticCurveTo(x,y+7,x+14,y);c.stroke();
  }
 }
 speech(c,mx,my,speak?mouth:[0,mouth[1],mouth[2]],female,t,(st.seed||7)+id*31);
 c.restore();c.restore();
}


// Speech-driven body motion: gestures follow voice amplitude (mouth opening),
// settle in pauses; listener keeps only a subtle breathing idle. Deterministic
// in t so preview, WebM export and render-kit MP4 match frame for frame.
function speechMotion(t,mouth,talking,seed){
 // Smooth phrase-based motion only: amplitude and talk envelope are
 // low-passed, frequencies/amplitudes lowered, no constant lift on speech
 // start/stop, so the body eases in/out instead of jerking.
 const s=seed||7;
 const a=smooth(s+'a',t,talking?Math.min(1,Math.max(0,(mouth?.[0]||0)*1.7)):0,.16);
 const env=smooth(s+'env',t,talking?1:0,.24);
 const phrase=Math.sin(t*1.7+s*.7),beat=Math.sin(t*2.6+s);
 const gesture=env*(.5+.5*Math.sin(t*1.9+s*1.3))**2;
 // Gesture variety for every painted character (not just the two leads):
 // each seed gets its own tempo and emphasis mix, so one character talks
 // with big hand beats, another with head tilts, another leaning in.
 // arm is one-sided (>=0, outward/up only): rotating the painted arm slice
 // inward would open a wedge hole beside the torso. All terms carry env,
 // so listeners settle to the breathing idle and pauses ease out smoothly.
 const f1=1.55+((s*7)%5)*.22,f2=1.05+((s*11)%4)*.19;
 const wArm=.72+((s*13)%5)*.14,wHead=.7+((s*17)%5)*.15;
 const wave=.5+.5*Math.sin(t*f1+s*1.7),wave2=.5+.5*Math.sin(t*f2+s*3.1);
 const arm=Math.min(.11,env*wArm*(.018+.045*wave*wave+.026*wave2+.034*a));
 const tilt=env*wHead*(.016*Math.sin(t*(f2+.45)+s*2.3)+.009*a*beat);
 const lean=env*.007*Math.sin(t*f2+s*.9);
 // Listener alive-idle (Drive style): never a frozen statue. Breathing,
 // small head nods/tilts toward the speaker, occasional tiny hand shift.
 // All terms scale with (1-env) so speaking motion takes over smoothly;
 // blinking is drawn separately (blinkAt) for speaker and listener alike.
 const li=1-env,breath=Math.sin(t*1.45+s);
 const nodPulse=Math.pow(Math.max(0,Math.sin(t*.55+s*1.9)),8);
 const handShift=.02*Math.pow(.5+.5*Math.sin(t*.5+s*3.1),3);
 return {accent:a,env,gesture,arm:Math.max(arm,li*handShift),
  tilt:tilt+li*.011*Math.sin(t*.7+s*2.1),lean,
  sway:.0042*li*Math.sin(t*.9+s)+env*.005*phrase+.002*a*beat+lean,
  bob:-2.4*li*breath-.8*env*Math.sin(t*1.3+s)-env*1.4*gesture,
  dx:env*3*phrase+li*1.6*Math.sin(t*.6+s),
  nod:env*(.008*Math.sin(t*2.2+s)+.006*gesture)+li*(.012*Math.sin(t*.85+s*2)+.02*nodPulse),
  squash:1+.005*li*breath+.0015*env*Math.sin(t*1.3+s)+env*.002*Math.sin(t*2.6+s)};
}

// Painted action motion (walk / pickup / give) for EVERY gaonInk id. Pure in
// cue-local time lt (+ optional cue length dur from render.js actDur), so
// preview, WebM and MP4 match. All curves start/end at zero velocity: no
// jerk/snap at cue boundaries. lean/bend/dx are toward the facing side
// (caller multiplies by the art dir); bob/dx in native sheet units (~880
// tall), arm is the extra one-sided arm-slice rotation in radians.
const sstep=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
function actionMotion(lt,action,dur,seed){
 const t=Math.max(0,lt||0),D=Number.isFinite(dur)&&dur>0?dur:null;
 const o={bob:0,sway:0,lean:0,dx:0,squash:1,arm:0,bend:0,extend:0,amt:0,shadow:1};
 if(action==='walk'){
  // Step rhythm while layer keys move x: bob twice per sway cycle, gentle
  // forward lean, arm swing. Ramps in/out over .35s when the cue length is
  // known, so arriving/leaving never snaps.
  const amp=sstep(t/.35)*(D?sstep((D-t)/.35):1),ph=t*1.7;
  o.amt=amp;o.bob=-5*amp*(.5-.5*Math.cos(ph*Math.PI*2));
  o.sway=.016*amp*Math.sin(ph*Math.PI);o.lean=.022*amp;
  o.dx=2.5*amp*Math.sin(ph*Math.PI);
  o.squash=1+.006*amp*Math.sin(ph*Math.PI*2);
  o.arm=amp*(.045+.035*Math.sin(ph*Math.PI+((seed||0)%2)*Math.PI));
  o.shadow=1+.05*amp*Math.sin(ph*Math.PI*2);
 }else if(action==='pickup'){
  // Bend down, brief hold at the bottom, rise back up (~1.6s; a shorter or
  // slightly longer cue length stretches the same curve).
  const d=D&&D<=2.6?Math.max(.8,D):1.6,p=Math.min(1,t/d);
  const bend=sstep(p/.42)*(1-sstep((p-.62)/.38));
  o.amt=bend;o.bend=.13*bend;o.bob=9*bend;o.dx=14*bend;
  o.squash=1-.02*bend;o.arm=.24*bend;
 }else if(action==='give'){
  // Lean/extend toward the facing side with the arm slice rotated out;
  // rises in .45s, holds (cue length up to 4s), eases back in the last .45s.
  const d=D&&D<=4?Math.max(.9,D):1.8;
  const ext=sstep(t/.45)*(1-sstep((t-(d-.45))/.45));
  o.amt=ext;o.extend=ext;o.lean=.08*ext;o.dx=10*ext;o.bob=3*ext;
  o.squash=1-.01*ext;o.arm=.26*ext;
 }
 return o;
}

function portrait(c,id,st){
 if(st.storyMotion&&(id===0||id===2))return villageLead(c,id,st);
 const t=st.lt||0,mo=st.mouth||P.KIT.MOUTH[st.vis]||P.KIT.MOUTH.X,speaks=!!st.talking&&mo[0]>.03,act=st.action||'idle';
 const bm=speechMotion(t,mo,!!st.talking,st.seed||id+7);
 const am=actionMotion(t,act,st.actDur,st.seed||id+7);
 bm.arm=Math.min(.42,(bm.arm||0)+am.arm);
 // Talk pose crossfades with the smoothed envelope — no one-frame arm snap.
 const idlePose=poses[id],talkPose=id===0?1:id===1?2:idlePose,env=bm.env;
 const pose=env>.5?talkPose:idlePose;
 const [sheet,l,u,r,b,px,mx0,my0,ex,ey,fx,fy,dir]=model[pose];
 const tm=model[talkPose],im=model[idlePose];
 const mx=(im[6]+px-im[5])*(1-env)+(tm[6]+px-tm[5])*env,my=im[7]+(tm[7]-im[7])*env;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.globalAlpha*=st.alpha??1;c.translate(st.x,st.y);
 const scale=st.h/(b-u)*([10,11].includes(id)?.76:1);
 c.scale(scale*(st.flip?-1:1),scale);
 if(!st.noShadow)oval(c,0,-5,147*(am.shadow||1),16,'rgba(75,37,12,.26)');
 // id 1 keeps its walk-cycle sheet while silent; once talking, crossfade to
 // the painted portrait walk so the lip-sync mouth stays on the face.
 if(act==='walk'&&id===1&&env<.98){
   const k=Math.floor(t*9)%8,offset=[231,640,1048,1460][k%4];
   c.save();c.globalAlpha*=1-env;c.scale(-1,1);
   c.drawImage(sheets[3],offset-175,k<4?12:482,350,439,-346,-864,692,864);c.restore();
   if(env<=.02){c.restore();return}
   c.globalAlpha*=env;
 }
 // Whole-body action transform pivots at the feet (origin): bend/lean move
 // head+mouth together, so the mouth never detaches from the face.
 c.rotate(bm.sway+dir*(am.lean+am.bend));c.translate(bm.dx+dir*am.dx,bm.bob+am.bob);c.scale(1,bm.squash*am.squash);
 c.scale(dir,1);c.translate(-px,-b+5);
 const drawPose=(pp,alpha)=>{
  const [sh,ll,uu,rr,bb,ppx,mmx,mmy]=model[pp];
  const ox=ll-px+(ppx-px)*0,dx=ll+(px-ppx); // align foot pivots across poses
  c.save();c.globalAlpha*=alpha;
  if([28,29,32,33].includes(pp)){
   const boundary=sh===8?445:431;
   c.beginPath();
   if(pp%2===0){c.rect(dx,uu,rr-ll,500-uu);c.rect(dx,500,370-ll,bb-500)}
   else{c.rect(boundary+(px-ppx),uu,rr-boundary,500-uu);c.rect(dx,500,rr-ll,bb-500)}
   c.clip();
  }
  if(![28,29,32,33].includes(pp)){
   // Speaking gesture for every painted character: the gesture-side arm
   // (raised forearm or hanging arm, side = facing dir) is cut as a polygon
   // slice and rotated outward/up around the shoulder by bm.arm, tied to
   // speech envelope+accent; head nods/tilts in the same transform family
   // so eyes/mouth stay attached to the face. Listener: arm=0, exact art.
   const neck=mmy+34,headRot=bm.nod+(bm.tilt||0),sgn=model[pp][12]||1,edgeX=sgn>0?rr:ll,off=px-ppx;
   const armPts=[[ppx+sgn*60,mmy+40],[edgeX+sgn*6,mmy+40],[edgeX+sgn*6,mmy+335],[ppx+sgn*104,mmy+335],[ppx+sgn*97,mmy+232],[ppx+sgn*85,mmy+152]];
   const armPath=begin=>{if(begin!==false)c.beginPath();armPts.forEach(([x,y],i)=>i?c.lineTo(x+off,y):c.moveTo(x+off,y));c.closePath()};
   c.save();c.beginPath();c.rect(dx,neck-8,rr-ll,bb-neck+8);armPath(false);c.clip('evenodd');
   c.drawImage(sheets[sh],ll,uu,rr-ll,bb-uu,dx,uu,rr-ll,bb-uu);c.restore();
   if(bm.arm>0.0005){
    c.save();const pivX=ppx+sgn*82+off,pivY=mmy+95;
    c.translate(pivX,pivY);c.rotate(-sgn*bm.arm);c.translate(-pivX,-pivY);
    armPath();c.clip();c.drawImage(sheets[sh],ll,uu,rr-ll,bb-uu,dx,uu,rr-ll,bb-uu);c.restore();
   }else{c.save();armPath();c.clip();c.drawImage(sheets[sh],ll,uu,rr-ll,bb-uu,dx,uu,rr-ll,bb-uu);c.restore()}
   c.save();c.translate(px,neck);c.rotate(headRot);c.translate(-px,-neck);
   c.beginPath();c.rect(dx,uu,rr-ll,neck+8-uu);c.clip();c.drawImage(sheets[sh],ll,uu,rr-ll,bb-uu,dx,uu,rr-ll,bb-uu);c.restore();
  }else c.drawImage(sheets[sh],ll,uu,rr-ll,bb-uu,dx,uu,rr-ll,bb-uu);
  c.restore();
 };
 if(talkPose!==idlePose&&env>0&&env<1){drawPose(idlePose,1);drawPose(talkPose,env)}
 else drawPose(pose,1);
 // Head transform: eyes + mouth drawn inside it, anchored to the face.
 if(![28,29,32,33].includes(pose)){const neck=my+34;c.translate(px,neck);c.rotate(bm.nod+(bm.tilt||0));c.translate(-px,-neck)}
 const blink=P.blinkAt(t,st.seed||id+7);
 if(blink<.52){
   for(const [x,y,rx] of [[ex,ey,12],[fx,fy,pose<4?12:14]]){
    oval(c,x,y,rx,10,id===20?'#d6ecff':'#f2ae76');c.strokeStyle='#48271b';c.lineWidth=2.6;c.beginPath();c.moveTo(x-rx,y);c.quadraticCurveTo(x,y+7,x+rx,y);c.stroke();
   }
 }
 if(pose===2){c.drawImage(sheets[0],1402,216,37,27,1037,216,37,27)}
 if(speaks||env>.02)speech(c,mx,my,speaks?mo:[0,mo[1],mo[2]],people[id].rig.fem,t,st.seed||id+7);
 c.restore();
}
P.draw=function(c,spec,st){
 const id=spec?.gaonInk;
 if(Number.isInteger(id)&&people[id]&&sheets[model[poses[id]][0]]&&sheets[3]&&st.style!=='volume'&&
 ['idle','talk','none','explain','walk','pickup','give'].includes(st.action||'idle'))return portrait(c,id,st);
 return originalDraw.call(P,c,spec,st);
};

const el=document.createElement('section');el.id='gaon';
el.innerHTML=`<style>
#gaon{margin:16px 0;padding:clamp(12px,2vw,24px);border-radius:20px;background:#0b3231;color:#fff9e7;border:1px solid #326159;display:grid;grid-template-columns:1.35fr 1fr;gap:18px;align-items:center;min-width:0}
#gaon *{box-sizing:border-box;min-width:0}
#gaon canvas{display:block;width:100%;height:auto;border-radius:12px}
#gaon h2{margin:0 0 8px;color:#fff6da;font-size:1.35rem}
#gaon p{font-size:14px;line-height:1.55;color:#ceece1;margin:6px 0}
#gaon .gs-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#gaon label{display:block;margin:4px 0;color:#ffdf94;font-size:14px}
#gaon select,#gaon button{font:inherit;font-size:15px;border-radius:10px;padding:8px;width:100%;min-height:42px;cursor:pointer}
#gaon select{margin-top:3px;background:#164541;border:1px solid #508079;color:white}
#gaon button{background:#ffcd69;color:#2d2415;border:none;font-weight:bold;margin-top:6px}
#gaon button:disabled{opacity:.65}
#gaon button.gs-stop{background:transparent;color:#fff;border:1px solid #67948a}
#gaon .gs-row{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:6px}
#gaon .gs-row button{min-height:0;padding:0;border:2px solid transparent;background:none;border-radius:6px}
#gaon .gs-row canvas{border-radius:4px;aspect-ratio:1.3;object-fit:cover}
#gaon button[aria-pressed=true]{border-color:#ffd47b}
@media(max-width:800px){#gaon{grid-template-columns:1fr;gap:10px}}

#gaon button[hidden]{display:none}
#gaon details{scroll-margin-top:85px;grid-column:1/-1;border-top:1px solid #527a71;padding-top:12px}
#gaon summary{cursor:pointer;color:#ffd283;font-size:17px}
#gaon .kp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#gaon .kp-grid button{padding:4px;color:#fff7ea;background:#164541;font-size:14px}
#gaon .kp-nav{display:flex;align-items:center;justify-content:space-between;margin:10px 0}
#gaon .kp-nav button{width:auto;padding-inline:16px}
#gaon .kp-audio{background:#c0f7d8}
#gaon .kp-cover{color:#ffeecc;font-size:14px;display:inline-block;padding-top:8px}
#gaon .gs-row canvas{aspect-ratio:1.78}
@media(max-width:580px){#gaon .kp-grid{grid-template-columns:repeat(2,1fr)}}
</style>
<div><canvas width="1280" height="720" aria-label="गाँव का कार्टून प्रीव्यू"></canvas><div class="gs-grid"><button class="old-set" type="button">पहली 24 जगहें</button><button class="new-set" type="button">जगहें 25–48</button></div><button class="latest" type="button">✨ जगहें 49–73 · 35,775 दृश्य</button><div class="gs-row"></div></div>
<div><h2>गाँव की कहानी · 2D</h2><p>73 जगहें · 54 किरदार · 1,04,463 चित्र संयोजन</p>
<button class="new-actors" type="button">✨ 20 नए किरदार · 63,510 दृश्य</button><label>जगह<select></select></label><div class="gs-grid"><label>बायाँ पात्र<select></select></label><label>दायाँ पात्र<select></select></label></div>
<div class="gs-grid"><button type="button" class="gs-stop">▶ एनीमेशन</button><button type="button" class="gs-open">सीन बनाएँ →</button></div>
<div class="gs-grid"><button type="button" class="kp-audio">🔊 हिंदी संवाद</button><button type="button" class="kp-save">चित्र सेव करें ↓</button></div><p role="status"></p><a class="kp-cover" href="kp-cover.webp" target="_blank" rel="noopener">किशनलाल और सरपंच का मूल चित्र ↗</a></div>
<details><summary>चित्र गैलरी खोलें · हर जगह पर 1,431 जोड़ियाँ</summary><div class="gs-grid"><label>पात्र खोजें<select class="filter"><option value="">सभी</option><option value="new">20 नए किरदार</option><option value="previous">पिछले 12 किरदार</option></select></label><label>पन्ना<select class="jump"></select></label></div><div class="kp-nav"><button type="button" class="kp-prev">← पिछला</button><span class="kp-page"></span><button type="button" class="kp-next">अगला →</button></div><div class="kp-grid"></div></details>`;
target.before(el);
const [place,left,right]=el.querySelectorAll('select'),canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d'),row=el.querySelector('.gs-row'),open=el.querySelector('.gs-open'),play=el.querySelector('.gs-stop'),status=el.querySelector('[role=status]');
for(const sel of [left,right])people.forEach((a,i)=>sel.add(new Option((i>=34?"✨ ":"")+a.name,i)));
right.value='1';
places.forEach((a,i)=>{
 place.add(new Option(i>=48?"✨ "+a:a,i));const btn=document.createElement('button'),pic=document.createElement('canvas');
 btn.type='button';btn.title=a;btn.setAttribute('aria-label',a);pic.width=192;pic.height=108;btn.append(pic);row.append(btn);
 btn.onclick=()=>{place.value=String(i);refresh()};
});
el.querySelector(".old-set").onclick=()=>row.children[0].click();
el.querySelector(".new-set").onclick=()=>row.children[24].click();
el.querySelector(".latest").onclick=()=>{page=0;library.open=true;row.children[48].click()};
const actors=()=>[people[left.value],people[right.value]];

const layout=[.256,.786],ground=.932,height=.741;
const library=el.querySelector('details'),grid=el.querySelector('.kp-grid'),sound=el.querySelector('.kp-audio'),download=el.querySelector('.kp-save'),label=el.querySelector('.kp-page');
const pairs=[];
for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++)pairs.push([i,j]);
let ready=false,raf,playback=null,ac,tracks=[],seq=0,page=0;
const milk=()=>left.value==='0'&&right.value==='1';
const dialogue=['किशनलाल, तुम्हारे दूध से तो लाजवाब चाय बनती है!','सरपंच जी, शुद्ध दूध देना तो मेरा काम है।','इसीलिए पूरा गाँव तुम पर भरोसा करता है।'];
function statusText(){status.textContent=milk()?'आवाज़ सुनने के लिए “हिंदी संवाद” दबाएँ।':'एडिटर में अपने संवाद और आवाज़ जोड़ें।'}
function talkAt(t,j,clips){
 const line=clips.find(a=>a.who===j&&t>=a.at&&t<a.at+a.duration);
 if(!line)return {talking:false};
 const u=t-line.at,p=u/.02,k=Math.floor(p),band=line.detail.data;
 const v=P.visemeAt(line.lip,u),m=P.KIT.MOUTH[v]||P.KIT.MOUTH.X;
 const power=((band[k]||0)*(1-p+k)+(band[k+1]||0)*(p-k))/100;
 const strength=(v==='A'||v==='X'||power<.055)?0:Math.min(.98,.88*m[0]+.49*power);
 return {talking:true,vis:v,mouth:[strength,m[1],m[2]]};
}
function sceneArt(c,i,a,b,t=2.1,clips=null){
 c.save();c.scale(c.canvas.width/960,c.canvas.height/540);
 paint(c,i,960,540);
 [a,b].forEach((id,j)=>{
 const walk=!clips?.[0]?.story&&j===1&&id===1&&t<1.05;
 const speaking=j?t>=1.25&&t<4.4:t>=4.8&&t<8;
 const face=clips?talkAt(t,j,clips):{talking:speaking,vis:P.procViseme(t,3)};
 portrait(c,id,{x:960*(walk?.875-(.875-layout[j])*t/1.05:layout[j]),y:540*ground,h:540*height,lt:t,seed:8+j,flip:!!j,action:walk?'walk':face.talking?'talk':'idle',...face});
 });
 c.restore();
}
function show(t=2.1,clips=null){
 if(ready)sceneArt(ctx,+place.value,+left.value,+right.value,t,clips);
}
function stop(){
 seq++;cancelAnimationFrame(raf);
 for(const a of tracks){try{a.stop()}catch{}a.disconnect()}tracks=[];
 playback=null;play.textContent='▶ एनीमेशन';sound.textContent='🔊 हिंदी संवाद';
}
function loop(){
 if(!playback)return;
 const t=playback.clips?ac.currentTime-playback.start:(performance.now()-playback.start)/1000;
 show(Math.max(0,t),playback.clips);
 if(t<playback.end&&el.offsetWidth)raf=requestAnimationFrame(loop);else stop();
}
play.onclick=()=>{if(playback&&!playback.clips){stop();return}stop();statusText();play.textContent='रोकें';playback={start:performance.now(),end:8.4};loop()};
let cached;
async function voices(){
 ac??=new AudioContext();
 if(cached)return cached;
 cached=Promise.all(dialogue.map(async(text,n)=>{
   const response=await fetch('kp-'+n+'.mp3');
   if(!response.ok)throw Error('आवाज़ नहीं मिली');
   const blob=await response.blob(),buf=await ac.decodeAudioData(await blob.arrayBuffer());
   return {text,blob,buf,who:1-n%2,duration:buf.duration,lip:SVSLip.fromAudioBuffer(buf),detail:SVSLip.detail(buf,'demo')};
 })).then(arr=>{let t=1.25;for(const clip of arr){clip.at=t;t+=clip.duration+.19}return arr}).catch(e=>{cached=null;throw e});
 return cached;
}
sound.onclick=async()=>{
 if(playback?.clips){stop();return}
 stop();const token=seq;
 try{
  ac??=new AudioContext();await ac.resume();if(token!==seq)return;
  sound.textContent='आवाज़ लोड हो रही है…';
  const clips=await voices();if(token!==seq)return;
  const start=ac.currentTime+.09;
  for(const clip of clips){
   const node=ac.createBufferSource();node.buffer=clip.buf;node.connect(ac.destination);tracks.push(node);node.start(start+clip.at);
  }
  playback={clips,start,end:clips[2].at+clips[2].duration+.3};sound.textContent='■ रोकें';loop();
 }catch(e){if(token===seq){stop();status.textContent='आवाज़ नहीं खुली। दोबारा कोशिश करें।'}}
};
window.addEventListener('hashchange',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
const filter=library.querySelector('.filter'),jump=library.querySelector('.jump');
people.forEach((a,i)=>filter.add(new Option((i>=34?"✨ ":"")+a.name,i)));
filter.onchange=()=>{page=0;gallery()};
jump.onchange=()=>{page=+jump.value;gallery()};
const latestPairs=pairs.filter(([a,b])=>b>=34).sort((a,b)=>Number(b[0]>=34)-Number(a[0]>=34));
const previousPairs=pairs.filter(([a,b])=>b>=22&&b<34);
function gallery(){
 if(!ready||!library.open)return;
 const i=+place.value;grid.replaceChildren();
 const list=filter.value===''?pairs:filter.value==='new'?latestPairs:filter.value==='previous'?previousPairs:pairs.filter(pair=>pair.includes(+filter.value));
 jump.replaceChildren();
 for(let n=0;n<Math.ceil(list.length/9);n++)jump.add(new Option(n+1,n));
 jump.value=page;
 label.textContent=places[i]+' · '+(page*9+1)+'–'+Math.min(page*9+9,list.length)+' / '+list.length;
 for(const [a,b] of list.slice(page*9,page*9+9)){
  const btn=document.createElement('button'),pic=document.createElement('canvas');
  btn.type='button';pic.width=384;pic.height=216;sceneArt(pic.getContext('2d'),i,a,b);
  btn.append(pic,people[a].name+' • '+people[b].name);grid.append(btn);
  btn.onclick=()=>{left.value=String(a);right.value=String(b);refresh();canvas.scrollIntoView({block:'center',behavior:'smooth'})};
 }
}
library.ontoggle=gallery;
const newActors=el.querySelector('.new-actors');
newActors.disabled=true;
newActors.onclick=()=>{
 stop();filter.value='new';page=0;library.open=true;gallery();
 library.scrollIntoView({block:'start',behavior:'smooth'});
};
el.querySelector('.kp-prev').onclick=()=>{page=(page+jump.length-1)%jump.length;gallery()};
el.querySelector('.kp-next').onclick=()=>{page=(page+1)%jump.length;gallery()};
download.onclick=()=>{
 const out=document.createElement('canvas');out.width=1920;out.height=1080;
 const state=playback,dt=state?(state.clips?ac.currentTime-state.start:(performance.now()-state.start)/1000):2.1;
 sceneArt(out.getContext('2d'),+place.value,+left.value,+right.value,Math.max(0,dt),state?.clips);
 const name='Gaon-'+place.value+'-'+left.value+'-'+right.value+'.png';
 out.toBlob(blob=>{if(!blob)return;const link=document.createElement('a');link.download=name;link.href=URL.createObjectURL(blob);document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)});
};
function refresh(){
 stop();if(left.value===right.value)right.value=String((+left.value+1)%people.length);
 const group=i=>i>=48?2:i>=24?1:0,active=group(+place.value);
 ['.old-set','.new-set','.latest'].forEach((key,k)=>{const btn=el.querySelector(key);btn.classList.toggle('gs-stop',active!==k);btn.setAttribute('aria-pressed',String(active===k))});
 Array.from(row.children).forEach((b,i)=>{b.hidden=group(i)!==active;if(b.hidden)return;b.setAttribute('aria-pressed',String(i===+place.value));paint(b.firstChild.getContext('2d'),i,192,108)});
 sound.hidden=!milk();if(!ready)return;show();gallery();statusText();
}
for(const sel of [place,left,right])sel.onchange=()=>{if(sel===right&&left.value===right.value)left.value=String((+right.value+1)%people.length);refresh()};
for(const b of [play,open,download,sound])b.disabled=true;
status.textContent='चित्र खुल रहे हैं…';
Promise.all([artReady,homeArt.decode(),...maps.map(im=>im.decode())]).then(()=>{
 ready=true;newActors.disabled=false;if(location.hash.endsWith("/editor"))document.querySelector(".ed [data-preview-size]")?.dispatchEvent(new Event("change"));for(const b of [play,open,download,sound])b.disabled=false;refresh();
}).catch(()=>{status.textContent='चित्र लोड नहीं हुए। इंटरनेट जाँचकर पेज दोबारा खोलें।'});

open.onclick=async()=>{
 stop();open.disabled=true;const locked=el.querySelectorAll('select,button');locked.forEach(n=>n.disabled=true);status.textContent='सीन खुल रहा है…';
 try{
 const i=+place.value,title=places[i]+' • '+actors().map(a=>a.name).join(' और '),uid=S.uid,id=uid();
 if(!maps[i>>2].naturalWidth)throw Error('पहले चित्र लोड होने दें।');
 const cast=actors().map(a=>({...structuredClone(a),id:uid()}));
 const milk=left.value==='0'&&right.value==='1';
 const texts=milk?['किशनलाल, तुम्हारे दूध से तो लाजवाब चाय बनती है!','सरपंच जी, शुद्ध दूध देना तो मेरा काम है।','इसीलिए पूरा गाँव तुम पर भरोसा करता है।']:['सुनो, आज गाँव में क्या हुआ, पता है?','नहीं, बताओ तो सही। क्या हुआ?','बरसों बाद पुराने कुएँ में पानी लौट आया!'];
 let end=1.25;
 const lines=texts.map((text,n)=>{const c=cast[1-n%2],start=end,dur=text.length/13+.32;end+=dur+.37;return {id:uid(),castId:c.id,speaker:c.name,text,start,dur,sub:true,expr:'happy'}});
 if(milk){
  let clips;
  try{clips=await voices()}catch{clips=null}
  if(clips){
   for(const [n,clip] of clips.entries()){
    const audioId=await S.addAsset(clip.blob,{kind:'audio',name:'gaon-'+n+'.mp3'});
    Object.assign(lines[n],{audioId,audioDur:clip.duration,start:clip.at,dur:clip.duration,lip:clip.lip,lipDetail:{...clip.detail,id:audioId},voiceSrc:'tts',voiceKey:JSON.stringify([SVSTTS.clean(clip.text),SVSTTS.normVoice(cast[clip.who].voice),''])});
    end=clip.at+clip.duration;
   }
  }
 }
 const dur=end+.45,layers=[{id:uid(),kind:'bg',name:places[i],proc:'gaon_v1_'+i,locked:true,start:0,dur,keys:[{t:0,x:.5,y:1,s:1}]}];
 const art=document.createElement('canvas');art.width=i===0?1600:832;art.height=i===0?900:468;
 paint(art.getContext('2d'),i,art.width,art.height);
 const blob=await new Promise(resolve=>art.toBlob(resolve,'image/webp',.94));
 layers[0].assetId=await S.addAsset(blob,{name:'gaon-'+i+'.webp'});
 await S.imgAsync(layers[0].assetId);
 cast.slice(0,2).forEach((c,j)=>{
 const enter=j===1&&c.rig.gaonInk===1;const k={x:layout[j],y:ground,s:height};
 layers.push({id:uid(),kind:'char',name:c.name,castId:c.id,start:0,dur,action:'idle',flip:!!j,smoothLip:true,lipPower:1.28,keys:enter?[{...k,t:0,x:.875},{...k,t:1.05}]:[{...k,t:0}],cues:enter?[{t:0,action:'walk'},{t:1.05,action:'idle'}]:[]});
 });
 const scene={id:uid(),text:"",location:places[i],prompt:"",music:null,voice:null,name:places[i],dur,lines,layers,style:'village',fx:{},cam:{mode:'drift',zoom:1.08,keys:[]},trans:{type:'dissolve',dur:0.5}};
 SVSTTS.lipTracks(scene,SVSLip);
 await S.saveDoc(id,{v:1,ratio:'16:9',charStyle:'desi2d',cast,media:[],scenes:[scene],subtitles:false,autoFit:false});
 putP({id,title,type:'cartoon',charStyle:'desi2d',ratio:'16:9',minutes:dur/60,idea:'',status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
 statusText();go('p/'+id+'/editor');
 }catch(e){status.textContent='सीन नहीं खुला। '+e.message}finally{locked.forEach(n=>n.disabled=false)}
};
const studio=document.createElement('div');
studio.style.gridColumn='1/-1';
library.before(studio);
studio.innerHTML='<style>#gaon textarea{width:100%;padding:12px;background:#082826;color:white;border:1px solid #508079;border-radius:10px;font:16px/1.55 sans-serif}#gaon .shot{background:#154540;padding:10px;margin:10px 0;border-radius:12px;display:grid;grid-template-columns:1fr 1.2fr;align-items:center;gap:10px}#gaon video{width:100%}#gaon .get{display:block;background:#ffcd69;color:#152520;padding:12px;border-radius:10px;text-align:center;font-weight:bold}#gaon [hidden]{display:none!important}@media(max-width:600px){#gaon .shot{grid-template-columns:1fr}}</style>'+
 '<h2>कहानी से वीडियो</h2><p>हर पंक्ति एक सीन है। चाहें तो शुरू में [जगह] और पात्र का नाम लिखें। बिना नाम की पंक्ति कथावाचक पढ़ेगा।</p>'+
 '<textarea rows="4" aria-label="कहानी"></textarea><button class="plan">सीन और बैकग्राउंड चुनें ↓</button><div class="shots"></div>'+
 '<div class="options" hidden><label>आवाज़<select><option>हिंदी आवाज़ + संगीत (Drive जैसा)</option><option>हिंदी आवाज़ और सबटाइटल</option><option>सिर्फ़ सबटाइटल</option></select></label><p>नए संवाद की आवाज़ बनाने पर टेक्स्ट Smart Awaaz को भेजा जाएगा। वीडियो बनाते समय पेज खुला रखें।</p><button class="make">वीडियो बनाएँ · HD</button></div>'+
 '<p role="status"></p><canvas hidden width="1280" height="720"></canvas><video hidden controls playsinline></video><a hidden class="get">वीडियो डाउनलोड करें ↓</a>';
const $=s=>studio.querySelector(s),script=$('textarea'),plan=$('.plan'),cards=$('.shots'),options=$('.options'),mode=$('select'),make=$('.make'),note=$('p[role]'),screen=$('canvas'),movie=$('video'),get=$('.get');
script.value=dialogue.map((d,i)=>'['+places[[8,0,1][i]]+'] '+people[1-i%2].name+': '+d).join('\n');
const hints=[
 [48,/पंचायत|चौपाल|बरगद|panchayat|banyan/i],
 [49,/सरसों|सरसो|mustard/i],
 [50,/पनचक्की|जलचक्की|watermill/i],
 [51,/डेयरी|डेरी|dairy/i],
 [52,/बस अड्ड|बस स्टैंड|बस स्टॉप|bus stop|bus stand/i],
 [53,/डाकघर|डाक घर|post office/i],
 [54,/पुस्तकालय|लाइब्रेरी|library/i],
 [55,/खेल का मैदान|खेल के मैदान|playground/i],
 [56,/खंडहर|उजड़ा मंदिर|ruined temple/i],
 [57,/चुड़ैल की|डायन की|witch hut/i],
 [58,/कब्रिस्तान|क़ब्रिस्तान|graveyard/i],
 [59,/सुरंग|tunnel/i],
 [60,/जलमहल|जल महल|समुद्र के अंदर|जललोक|underwater/i],
 [61,/हिम गुफा|बर्फ की गुफा|बर्फीली गुफा|ice cave/i],
 [62,/पाताल|ज्वालामुखी|underworld/i],
 [63,/सूर्य रथ|सूर्यदेव का रथ|सूर्य का रथ|sun chariot/i],
 [64,/महल की छत|महल के छज्जे|palace roof/i],
 [65,/हाथीशाला|हाथीखाना|elephant stable/i],
 [66,/धनुर्विद्या|तीरंदाजी|तीरंदाज़ी|archery/i],
 [67,/राजकोष|शाही खजाना|शाही ख़ज़ाना|treasury/i],
 [68,/मछली बाजार|मछली बाज़ार|fish market/i],
 [69,/प्रकाशस्तंभ|लाइटहाउस|lighthouse/i],
 [70,/जहाज|जहाज़|ship deck/i],
 [71,/टापू|द्वीप|island/i],
 [72,/बावड़ी|बावली|बावड़ी|stepwell/i],
 [24,/मेला|मेले|झूला|mela|fair/i],
 [25,/विवाह|शादी|मंडप|बारात|wedding|shaadi/i],
 [26,/होली|गुलाल|holi/i],
 [27,/दीपावली|दिवाली|दीवाली|diwali/i],
 [28,/रेगिस्तान|मरुभूमि|desert/i],
 [29,/बर्फ|बर्फ़|snow|barf/i],
 [30,/समुद्र|समंदर|सागर|beach|ocean/i],
 [31,/बारिश|वर्षा|बरसात|rain|barish/i],
 [32,/चाय की|चायवाला|tea stall|chai ki/i],
 [33,/कुम्हार|मटके|pottery/i],
 [34,/लोहार|भट्ठी|blacksmith/i],
 [35,/मिठाई|हलवाई|जलेबी|sweet shop/i],
 [36,/बैठक|सेठ का घर|सेठ के घर|living room/i],
 [37,/झोपड़ी|झोपडी|झोंपड़ी|hut interior/i],
 [38,/शयनकक्ष|शयन कक्ष|bedroom/i],
 [39,/गोदाम|भंडार|granary|warehouse/i],
 [40,/झरना|झरने|waterfall/i],
 [41,/आम के बाग|आम का बाग|अमराई|बगीचा|orchard/i],
 [42,/बांस|बाँस|bamboo/i],
 [43,/जादुई|जादू का जंगल|magic forest/i],
 [44,/मंदिर|मन्दिर|mandir|temple/i],
 [45,/किला|किले|क़िला|क़िले|fort gate/i],
 [46,/कालकोठरी|कारागार|dungeon/i],
 [47,/स्वर्ग|देवलोक|इंद्रलोक|इन्द्रलोक|heaven/i],
 [20,/((रात|डराव|भूत|night|raat).*(जंगल|forest|jungle)|(जंगल|forest|jungle).*(रात|night|raat))/i],
 [21,/हवेली.*अंदर|भूतिया|haunted/i],[11,/हवेली|haveli/i],[15,/गुफा|खजान|ख़जान|gufa|cave/i],
 [12,/दरबार|सिंहासन|darbar|throne/i],[13,/महल|mahal|palace/i],[14,/आश्रम|कुटिया|ashram/i],
 [19,/थाना|थाने|जेल|पुलिस|police/i],[17,/स्टेशन|रेल|ट्रेन|train|station/i],[18,/अस्पताल|हॉस्पिटल|hospital/i],
 [16,/कक्षा|क्लास|class/i],[10,/स्कूल|विद्यालय|school/i],[22,/पहाड़|पुल\b|पुल |हिमालय|bridge|mountain/i],[23,/नदी|घाट|गंगा|river|ghat/i],
 [7,/जंगल|वन में|forest|jungle|jangal/i],[8,/गौशाला|गोशाला|गाय|gaushala/i],[9,/रसोई|किचन|kitchen/i],
 [1,/तालाब|सरोवर|पोखर|pond|talab/i],[5,/कुआ|कुआँ|कुए|कुँए|कुंए|kuan/i],[3,/खेत|फसल|khet|field/i],[4,/बाज़?ार|हाट|market|bazar/i],[6,/रात|चाँद|night|raat/i],[2,/कमरे|कमरा|घर के अंदर|room/i],[0,/आँगन|आंगन|घर|गाँव|गांव|gaon|village/i]
];
let shots=[],cancel=null;
function clearMovie(){
 movie.pause();if(get.hasAttribute('href'))URL.revokeObjectURL(get.href);
 movie.removeAttribute('src');get.removeAttribute('href');movie.hidden=get.hidden=true;
}
script.oninput=()=>{cards.replaceChildren();options.hidden=true;note.textContent='';clearMovie()};
mode.onchange=clearMovie;
plan.onclick=()=>{
 if(!ready){note.textContent=status.textContent;return}
 script.oninput();
 const rows=script.value.split(/\n/).map(x=>x.trim()).filter(Boolean);
 if(!rows.length){note.textContent='पहले कहानी लिखें।';return}
 let bg=+place.value,a=+left.value,b=+right.value;
 const lines=rows.map(line=>{
  const m=line.match(/^\[([^\]]+)\]\s*/);if(m)line=line.slice(m[0].length);
  const speaker=line.match(/^([^:：]{1,40})[:：]\s*/);
  const id=speaker?people.findIndex(p=>p.name===speaker[1].trim()):-1;
  if(id>=0||speaker?.[1]==='कथावाचक')line=line.slice(speaker[0].length);
  return {tag:m?.[1].trim(),id,text:line};
 });
 if(lines.some(l=>!l.text)){note.textContent='हर सीन में संवाद लिखें।';return}
 const cast=[...new Set(lines.map(l=>l.id).filter(id=>id>=0))];
 if(cast.length&&!cast.includes(a)&&!cast.includes(b))a=cast[0];
 if(cast.length>1&&!(cast.slice(0,2).includes(a)&&cast.slice(0,2).includes(b)))[a,b]=cast;
 shots=lines.map(({tag,id,text},i)=>{
  const explicit=places.indexOf(tag);
  bg=explicit>=0?explicit:(hints.find(([,re])=>re.test(tag||text))?.[0]??bg);
  if(id>=0&&id!==a&&id!==b){if(i%2)b=id;else a=id}
  const shot={bg,a,b,who:id===a?0:id===b?1:-1,text};
  const div=document.createElement('div');div.className='shot';
  div.innerHTML='<canvas width="480" height="270"></canvas><div><p></p><div class="gs-grid"></div></div>';
  div.querySelector('p').textContent=(i+1)+'. '+text;
  const draw=()=>sceneArt(div.firstChild.getContext('2d'),shot.bg,shot.a,shot.b,2,[]);
  const names=people.map(p=>p.name),inputs={};
  for(const [key,title,list] of [['bg','बैकग्राउंड',places],['who','आवाज़',['बायाँ','दायाँ','कथावाचक']],['a','बायाँ पात्र',names],['b','दायाँ पात्र',names]]){
   const lab=document.createElement('label'),sel=inputs[key]=document.createElement('select');
   lab.append(title,sel);div.querySelector('.gs-grid').append(lab);
   list.forEach((name,n)=>sel.add(new Option(name,n===2&&key==='who'?-1:n)));
   sel.value=shot[key];sel.onchange=()=>{
    clearMovie();const old=shot[key];shot[key]=+sel.value;
    if(shot.a===shot.b){const other=key==='a'?'b':'a';inputs[other].value=shot[other]=old}
    draw();
   };
  }
  cards.append(div);draw();return shot;
 });
 options.hidden=false;note.textContent=shots.length+' सीन तैयार हैं।';
};
function caption(c,s,t){
 c.save();c.font='bold 32px sans-serif';c.textAlign='center';
 const lines=[''];
 for(const word of s.text.split(/\s+/)){
  const str=(lines.at(-1)+' '+word).trim();
  if(lines.at(-1)&&c.measureText(str).width>1180)lines.push(word);else lines[lines.length-1]=str;
 }
 const k=2*Math.min(Math.ceil(lines.length/2)-1,Math.floor(Math.max(0,t-.15)/s.duration*Math.ceil(lines.length/2)));
 const part=lines.slice(k,k+2),y=710-part.length*46;
 c.fillStyle='rgba(4,14,22,.78)';c.fillRect(24,y-5,1232,part.length*46+8);
 c.fillStyle='white';part.forEach((l,i)=>c.fillText(l,640,y+31+i*46,1180));c.restore();
}
async function prepare(s,mute){
 const index=dialogue.indexOf(s.text),id=s.who===0?s.a:s.who===1?s.b:-1;
 if(mute)return {duration:Math.max(2,s.text.length/12),who:-1};
 if(index>=0&&id===1-index%2)return (await voices())[index];
 const r=await SVSTTS.synth(s.text,people[id<0?0:id].voice,{engine:'smart',direct:false,fallback:false,retries:1});
 const buf=await ac.decodeAudioData(await r.blob.arrayBuffer());
 return {buf,duration:buf.duration,lip:SVSLip.fromAudioBuffer(buf),detail:SVSLip.detail(buf,'story')};
}
make.onclick=async()=>{
 if(cancel){cancel();return}
 if(!window.MediaRecorder||!screen.captureStream){note.textContent='वीडियो के लिए Chrome में खोलें।';return}
 stop();clearMovie();
 const mute=mode.selectedIndex===2,subs=mode.selectedIndex>0,locked=[...el.querySelectorAll('select,textarea,button')].filter(n=>n!==make&&!n.disabled);
 locked.forEach(n=>n.disabled=true);make.textContent='■ रोकें';
 let aborted=false,rec,stream,dest,frame,finish,failed=false;
 const nodes=[],chunks=[],c=screen.getContext('2d');
 cancel=()=>{aborted=true;finish?.()};
 const hide=()=>{if(document.hidden)cancel?.()};
 document.addEventListener('visibilitychange',hide);window.addEventListener('hashchange',cancel);
 try{
  ac??=new AudioContext();await ac.resume();
  let total=0;
  const timeline=[];
  for(const [n,s] of shots.entries()){
   note.textContent='सीन तैयार हो रहा है '+(n+1)+' / '+shots.length;
   const clip=await prepare(s,mute);if(aborted)return;
   timeline.push({...s,...clip,who:mute?-1:s.who,at:.15,story:true,start:total});
   total+=clip.duration+.42;
  }
  screen.hidden=false;
  stream=screen.captureStream(24);
  if(!mute){dest=ac.createMediaStreamDestination();stream.addTrack(dest.stream.getAudioTracks()[0])}
  const mimeType=[mute?'video/mp4;codecs=avc1.42001f':'video/mp4;codecs=avc1.42001f,mp4a.40.2',mute?'video/webm;codecs=vp8':'video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
  rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:4000000});
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const done=new Promise(resolve=>rec.onstop=resolve);
  rec.onerror=()=>{failed=true;finish?.()};
  const prev=document.createElement('canvas');prev.width=1280;prev.height=720;
  const render=(s,t,idx=0)=>{ // Drive-style: dissolve between scenes, captions only if chosen
   if(idx>0&&t<0.5){const p=timeline[idx-1];sceneArt(prev.getContext('2d'),p.bg,p.a,p.b,p.duration+.42,[p]);}
   sceneArt(c,s.bg,s.a,s.b,t,[s]);
   if(idx>0&&t<0.5){c.save();c.globalAlpha=1-t/0.5;c.drawImage(prev,0,0);c.restore();}
   if(subs)caption(c,s,t)};
  render(timeline[0],0,0);rec.start(1000);
  const start=ac.currentTime+.1;
  for(const s of timeline)if(s.buf){
   const node=ac.createBufferSource();node.buffer=s.buf;node.connect(dest);node.connect(ac.destination);nodes.push(node);node.start(start+s.start+s.at);
  }
  if(!mute)try{ // soft continuous music bed under dialogue
   const mb=await ac.decodeAudioData(await (await fetch('marigold.mp3')).arrayBuffer());
   const mn=ac.createBufferSource();mn.buffer=mb;mn.loop=true;
   const g=ac.createGain();g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(.07,start+.6);
   g.gain.setValueAtTime(.07,start+Math.max(.6,total-.8));g.gain.linearRampToValueAtTime(0,start+total);
   mn.connect(g);g.connect(dest);nodes.push(mn);mn.start(start);mn.stop(start+total+.1);
  }catch{}
  await new Promise(resolve=>{
   finish=resolve;let i=0;
   function tick(){
    const t=Math.max(0,ac.currentTime-start);
    if(t>=total||aborted||failed)return resolve();
    while(i+1<timeline.length&&timeline[i+1].start<=t)i++;
    const s=timeline[i];render(s,t-s.start,i);
    note.textContent='वीडियो बन रहा है · '+Math.floor(t/total*100)+'% · सीन '+(i+1)+' / '+timeline.length;
    frame=requestAnimationFrame(tick);
   }tick();
  });
  if(rec.state!=='inactive')rec.stop();await done;
  if(aborted)return;
  if(failed||!chunks.length)throw Error('रिकॉर्डिंग नहीं बनी।');
  const type=chunks[0].type||rec.mimeType;
  movie.src=get.href=URL.createObjectURL(new Blob(chunks,{type}));
  get.download='Kahani.'+(type.includes('mp4')?'mp4':'webm');
  movie.hidden=get.hidden=false;note.textContent='वीडियो तैयार है · '+get.download;
 }catch(e){note.textContent=(mute?'वीडियो नहीं बना। ':'आवाज़ या वीडियो नहीं बना। सिर्फ़ सबटाइटल चुनकर फिर कोशिश करें। ')+e.message}
 finally{
  cancelAnimationFrame(frame);
  if(rec?.state==='recording')rec.stop();
  nodes.forEach(n=>{n.stop();n.disconnect()});stream?.getTracks().forEach(t=>t.stop());
  document.removeEventListener('visibilitychange',hide);window.removeEventListener('hashchange',cancel);
  if(aborted)note.textContent='वीडियो रोक दिया गया।';
  cancel=null;screen.hidden=true;locked.forEach(n=>n.disabled=false);make.textContent='वीडियो बनाएँ · HD';
 }
};
})();
