/* Village sets for Smart Video Studio. Uses the editor's standard scene, rig and speech data. */
(() => {
'use strict';
const B=window.SVSBg,P=window.SVSPuppet,S=window.SVSStore,target=document.querySelector('#filmMaker');
if(!B||!P||!S||!target||document.querySelector('#gaon'))return;
const places=['घर का आँगन','तालाब','घर के अंदर','शाम के खेत','हाट बाज़ार','गाँव का कुआँ','चाँदनी रात','घना जंगल','गौशाला','रसोई','स्कूल','पुरानी हवेली'];
const maps=['gaon-abc94.webp','gaon-24e00.webp','kp-yard.webp'].map(src=>{const im=new Image();im.src=src;return im});
const homeArt=new Image();homeArt.src='kp-home.webp';
function paint(c,i,w,h){
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(i===0&&homeArt.naturalWidth){c.drawImage(homeArt,0,0,w,h);return}
 const im=maps[i>>2];if(!im.naturalWidth)return;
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
].map(([name,body,style,top,bottom,acc],i)=>{
 const fem=[2,4,5,9].includes(i);
 const rig=P.normalize({kind:'human',style:'desi2d',skin:['#efae73','#efa96b','#f4b67d','#cd8756'][i%4],body,fem,wide:i<2?1.22:1.04,waist:i<2?1.08:1,head:1.08,
 hair:{style,color:body==='elder'?'#fff9e7':'#25160f'},outfit:{style:fem?'saree':i===7?'shirt_pant':'kurta_dhoti',top,bottom,accent:fem?'#ffca54':top},acc});
 rig.gaonInk=i;return {name,rig,useImage:false,voice:{...P.defaultVoice(rig),pitch:['+0','-8','+5','+4','-6','+1','-4','+2','-5','+3'][i]+'Hz'}};
});
// Art comes from three original character sheets. Coordinates refer to their native pixels.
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
 [2,1430,63,1706,860,1562,1542,200,1517,158,1565,158,-1]
];
const poses=[0,3,4,8,6,9,5,7,10,11];
const sheets=[];
const artReady=Promise.all(['lead','cast','more','walk'].map(async(name,n)=>{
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
const originalDraw=P.draw;
function oval(c,x,y,w,h,fill){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill()}
function speech(c,x,y,m,fem){
 const a=Math.min(1,Math.max(0,m[0])),round=m[2]||0;
 if(a<.045)return;
 const w=(11+13*m[1])*(1-.32*round),h=2+14*a;
 c.save();c.translate(x,y+1+h*.44);
 oval(c,0,0,w+1,h+1,fem?'#ac3027':'#733225');oval(c,0,0,w,h,'#50181c');c.clip();
 oval(c,0,h*.88,w*.77,h*.56,'#e96661');
 if(round<.55){c.fillStyle='#fff6e5';c.fillRect(-w,-h,w*2,h*.54)}
 c.restore();
}
function portrait(c,id,st){
 const t=st.lt||0,speaks=!!st.talking,walking=id===1&&st.action==='walk';
 const pose=id===0&&speaks?1:id===1&&speaks?2:poses[id];
 const [sheet,l,u,r,b,px,mx,my,ex,ey,fx,fy,dir]=model[pose];
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.globalAlpha*=st.alpha??1;c.translate(st.x,st.y);
 const scale=st.h/(b-u);
 c.scale(scale*(st.flip?-1:1),scale);
 if(!st.noShadow)oval(c,0,-5,147,16,'rgba(75,37,12,.26)');
 if(walking){
   const k=Math.floor(t*9)%8,offset=[231,640,1048,1460][k%4];
   c.scale(-1,1);c.drawImage(sheets[3],offset-175,k<4?12:482,350,439,-346,-864,692,864);
   c.restore();return;
 }
 c.scale(dir,1);c.translate(-px,-b+5);
 c.drawImage(sheets[sheet],l,u,r-l,b-u,l,u,r-l,b-u);
 const blink=P.blinkAt(t,st.seed||id+7);
 if(blink<.52){
   for(const [x,y,rx] of [[ex,ey,pose<4?12:12],[fx,fy,pose<4?12:14]]){
    oval(c,x,y,rx,10,'#f2ae76');c.strokeStyle='#48271b';c.lineWidth=2.6;c.beginPath();c.moveTo(x-rx,y);c.quadraticCurveTo(x,y+7,x+rx,y);c.stroke();
   }
 }
 if(pose===2){c.drawImage(sheets[0],1402,216,37,27,1037,216,37,27)}
 if(speaks)speech(c,mx,my,st.mouth||P.KIT.MOUTH[st.vis]||P.KIT.MOUTH.X,people[id].rig.fem);
 c.restore();
}
P.draw=function(c,spec,st){
 const id=spec?.gaonInk;
 if(Number.isInteger(id)&&people[id]&&sheets.length>=4&&sheets.filter(Boolean).length===4&&st.style!=='volume'&&
 (['idle','talk','none','explain'].includes(st.action||'idle')||(st.action==='walk'&&id===1)))return portrait(c,id,st);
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
#gaon details{grid-column:1/-1;border-top:1px solid #527a71;padding-top:12px}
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
<div><canvas width="1280" height="720" aria-label="गाँव का कार्टून प्रीव्यू"></canvas><div class="gs-row"></div></div>
<div><h2>गाँव की कहानी · 2D</h2><p>12 जगहें · 10 किरदार · 540 चित्र</p>
<label>जगह<select></select></label><div class="gs-grid"><label>बायाँ पात्र<select></select></label><label>दायाँ पात्र<select></select></label></div>
<div class="gs-grid"><button type="button" class="gs-stop">▶ एनीमेशन</button><button type="button" class="gs-open">सीन बनाएँ →</button></div>
<div class="gs-grid"><button type="button" class="kp-audio">🔊 हिंदी संवाद</button><button type="button" class="kp-save">चित्र सेव करें ↓</button></div><p role="status"></p><a class="kp-cover" href="kp-cover.webp" target="_blank" rel="noopener">किशनलाल और सरपंच का मूल चित्र ↗</a></div>
<details><summary>चित्र गैलरी खोलें · हर जगह पर 45 जोड़ियाँ</summary><div class="kp-nav"><button type="button" class="kp-prev">← पिछला</button><span class="kp-page"></span><button type="button" class="kp-next">अगला →</button></div><div class="kp-grid"></div></details>`;
target.before(el);
const [place,left,right]=el.querySelectorAll('select'),canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d'),row=el.querySelector('.gs-row'),open=el.querySelector('.gs-open'),play=el.querySelector('.gs-stop'),status=el.querySelector('[role=status]');
for(const sel of [left,right])people.forEach((a,i)=>sel.add(new Option(a.name,i)));
right.value='1';
places.forEach((a,i)=>{
 place.add(new Option(a,i));const btn=document.createElement('button'),pic=document.createElement('canvas');
 btn.type='button';btn.title=a;btn.setAttribute('aria-label',a);pic.width=192;pic.height=108;btn.append(pic);row.append(btn);
 btn.onclick=()=>{place.value=String(i);refresh()};
});
const actors=()=>[people[left.value],people[right.value]];

const layout=[.256,.786],ground=.932,height=.741;
const library=el.querySelector('details'),grid=el.querySelector('.kp-grid'),sound=el.querySelector('.kp-audio'),download=el.querySelector('.kp-save'),label=el.querySelector('.kp-page');
const pairs=[];
for(let i=0;i<10;i++)for(let j=i+1;j<10;j++)pairs.push([i,j]);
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
 const walk=j===1&&id===1&&t<1.05;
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
function gallery(){
 if(!ready||!library.open)return;
 const i=+place.value;grid.replaceChildren();
 label.textContent=places[i]+' · '+(page*9+1)+'–'+(page*9+9)+' / 45';
 for(const [a,b] of pairs.slice(page*9,page*9+9)){
  const btn=document.createElement('button'),pic=document.createElement('canvas');
  btn.type='button';pic.width=384;pic.height=216;sceneArt(pic.getContext('2d'),i,a,b);
  btn.append(pic,people[a].name+' • '+people[b].name);grid.append(btn);
  btn.onclick=()=>{left.value=String(a);right.value=String(b);refresh();canvas.scrollIntoView({block:'center',behavior:'smooth'})};
 }
}
library.ontoggle=gallery;
el.querySelector('.kp-prev').onclick=()=>{page=(page+4)%5;gallery()};
el.querySelector('.kp-next').onclick=()=>{page=(page+1)%5;gallery()};
download.onclick=()=>{
 const out=document.createElement('canvas');out.width=1920;out.height=1080;
 const state=playback,dt=state?(state.clips?ac.currentTime-state.start:(performance.now()-state.start)/1000):2.1;
 sceneArt(out.getContext('2d'),+place.value,+left.value,+right.value,Math.max(0,dt),state?.clips);
 const name='Gaon-'+place.value+'-'+left.value+'-'+right.value+'.png';
 out.toBlob(blob=>{if(!blob)return;const link=document.createElement('a');link.download=name;link.href=URL.createObjectURL(blob);document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)});
};
function refresh(){
 stop();if(left.value===right.value)right.value=String((+left.value+1)%people.length);
 Array.from(row.children).forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===+place.value));paint(b.firstChild.getContext('2d'),i,192,108)});
 sound.hidden=!milk();if(!ready)return;show();gallery();statusText();
}
for(const sel of [place,left,right])sel.onchange=()=>{if(sel===right&&left.value===right.value)left.value=String((+right.value+1)%people.length);refresh()};
for(const b of [play,open,download,sound])b.disabled=true;
status.textContent='चित्र खुल रहे हैं…';
Promise.all([artReady,homeArt.decode(),...maps.map(im=>im.decode())]).then(()=>{
 ready=true;if(location.hash.endsWith("/editor"))document.querySelector(".ed [data-preview-size]")?.dispatchEvent(new Event("change"));for(const b of [play,open,download,sound])b.disabled=false;refresh();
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
 const scene={id:uid(),text:"",location:places[i],prompt:"",music:null,voice:null,name:places[i],dur,lines,layers,style:'village',fx:{},cam:{mode:'none',keys:[]}};
 SVSTTS.lipTracks(scene,SVSLip);
 await S.saveDoc(id,{v:1,ratio:'16:9',charStyle:'desi2d',cast,media:[],scenes:[scene],subtitles:false,autoFit:false});
 putP({id,title,type:'cartoon',charStyle:'desi2d',ratio:'16:9',minutes:dur/60,idea:'',status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
 statusText();go('p/'+id+'/editor');
 }catch(e){status.textContent='सीन नहीं खुला। '+e.message}finally{locked.forEach(n=>n.disabled=false)}
};
})();
