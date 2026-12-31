// Painted village characters (shared browser + render-kit). Sheets kp-*.webp, chroma-keyed by caller.
(function(root){
'use strict';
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

const SHEET_NAMES=['lead','cast','more','walk','family','royal','town','village','castle','magic','f70','f71','f72','f73','f74'];
let sheets=[],P=null;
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
 if(speaks||env>.02)speech(c,mx,my,speaks?mo:[0,mo[1],mo[2]],[2,4,5,9,11,13,15,20,23,25,27,31,33].includes(id)||(id>=34&&id%2===1),t,st.seed||id+7);
 c.restore();
}

function install(pup,loaded){P=pup;sheets=loaded;const orig=P.draw;
 P.draw=function(c,spec,st){const id=spec?.gaonInk;
  if(Number.isInteger(id)&&sheets[model[poses[id]][0]]&&sheets[3]&&st.style!=='volume'&&['idle','talk','none','explain','walk','pickup','give'].includes(st.action||'idle'))return portrait(c,id,st);
  return orig.call(P,c,spec,st);};}
const BG_MAPS=['gaon-abc94.webp','gaon-24e00.webp','kp-yard.webp','kp-palace.webp','kp-city.webp','kp-night.webp','ks4-0.webp','ks4-1.webp','ks4-2.webp','ks4-3.webp','ks4-4.webp','ks4-5.webp','b6-0.webp','b6-1.webp','b6-2.webp','b6-3.webp','b6-4.webp','b6-5.webp','b6-6.webp'];
function paintBg(c,i,w,h,maps,home){c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';if(i===0&&home&&(home.naturalWidth||home.width)){c.drawImage(home,0,0,w,h);return}const im=maps[i>>2];if(!im||!(im.naturalWidth||im.width))return;if(i===72){c.drawImage(im,0,0,w,h);return}const a=(im.naturalWidth||im.width)/2,b=(im.naturalHeight||im.height)/2;c.drawImage(im,(i%2)*a+2,((i>>1)%2)*b+2,a-4,b-4,0,0,w,h)}
const API={model,poses,SHEET_NAMES,BG_MAPS,paintBg,speech,speechMotion,actionMotion,portrait,install,setSheets:v=>sheets=v};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SVSGaonArt=API;
})(this);
