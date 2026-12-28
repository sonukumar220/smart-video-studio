/* Village sets for Smart Video Studio. Uses the editor's standard scene, rig and speech data. */
(() => {
'use strict';
const B=window.SVSBg,P=window.SVSPuppet,S=window.SVSStore,target=document.querySelector('#filmMaker');
if(!B||!P||!S||!target||document.querySelector('#gaon'))return;
const places=['घर का आँगन','तालाब','घर के अंदर','शाम के खेत','हाट बाज़ार','गाँव का कुआँ','चाँदनी रात','घना जंगल'];
const maps=['gaon-abc94.webp','gaon-24e00.webp'].map(src=>{const im=new Image();im.src=src;return im});
function paint(c,i,w,h){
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
 ['मास्टर जी','man','side','#99c2df','#41425a',{glasses:true,mustache:'thin'}]
].map(([name,body,style,top,bottom,acc],i)=>{
 const fem=[2,4,5].includes(i);
 const rig=P.normalize({kind:'human',style:'desi2d',skin:['#efae73','#efa96b','#f4b67d','#cd8756'][i%4],body,fem,wide:i<2?1.22:1.04,waist:i<2?1.08:1,head:1.08,
 hair:{style,color:body==='elder'?'#fff9e7':'#25160f'},outfit:{style:fem?'saree':i===7?'shirt_pant':'kurta_dhoti',top,bottom,accent:fem?'#ffca54':top},acc});
 return {name,rig,useImage:false,voice:{...P.defaultVoice(rig),pitch:['+0','-8','+5','+4','-6','+1','-4','+2'][i]+'Hz'}};
});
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
#gaon .gs-row{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin-top:6px}
#gaon .gs-row button{min-height:0;padding:0;border:2px solid transparent;background:none;border-radius:6px}
#gaon .gs-row canvas{border-radius:4px;aspect-ratio:1.3;object-fit:cover}
#gaon button[aria-pressed=true]{border-color:#ffd47b}
@media(max-width:800px){#gaon{grid-template-columns:1fr;gap:10px}}
</style>
<div><canvas width="960" height="540" aria-label="गाँव का कार्टून प्रीव्यू"></canvas><div class="gs-row"></div></div>
<div><h2>गाँव की कहानी · 2D</h2><p>आठ जगहों और आठ किरदारों में से अपनी जोड़ी चुनें।</p>
<label>जगह<select></select></label><div class="gs-grid"><label>बायाँ पात्र<select></select></label><label>दायाँ पात्र<select></select></label></div>
<div class="gs-grid"><button type="button" class="gs-stop">▶ चाल देखें</button><button type="button" class="gs-open">सीन बनाएँ →</button></div>
<p role="status">प्रीव्यू बिना आवाज़ का है। एडिटर में संवाद बदलें और आवाज़ जोड़ें।</p></div>`;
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
const cow=P.fromPreset('gaay',{style:'desi2d'});
const layout=[.286,.714],ground=.91,height=.715;
let start=0,raf;
function show(t){
 const i=+place.value;
 ctx.fillStyle='#214e43';ctx.fillRect(0,0,960,540);paint(ctx,i,960,540);
 if(i===0)P.draw(ctx,cow,{x:500,y:375,h:119,flip:true,lt:t,action:"idle",style:"desi2d"});
 actors().forEach(({rig},j)=>{
 const walking=j===1&&t<1.05,talking=j===1?t>=1.25&&t<4.4:t>=4.8&&t<8;
 P.draw(ctx,rig,{x:960*(walking?.91-(.91-layout[j])*t/1.05:layout[j]),y:540*ground,h:540*height,lt:t,seed:8+j,flip:!!j,action:walking?'walk':talking?'talk':'idle',talking,expr:talking?'happy':'neutral',style:'desi2d'});
 });
}
function stop(){cancelAnimationFrame(raf);start=0;play.textContent='▶ चाल देखें'}
function loop(now){const t=(now-start)/1000;show(t);if(t<8.4&&el.offsetWidth)raf=requestAnimationFrame(loop);else stop()}
play.onclick=()=>{if(start){stop();return}start=performance.now();play.textContent='रोकें';raf=requestAnimationFrame(loop)};
function refresh(){
 stop();if(left.value===right.value)right.value=String((+left.value+1)%people.length);
 Array.from(row.children).forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===+place.value));paint(b.firstChild.getContext('2d'),i,192,108)});
 show(2.1);
}
for(const sel of [place,left,right])sel.onchange=()=>{if(sel===right&&left.value===right.value)left.value=String((+right.value+1)%people.length);refresh()};
refresh();
maps.forEach(im=>im.decode().then(refresh).catch(()=>{status.textContent='कुछ चित्र लोड नहीं हुए। पेज दोबारा खोलें।'}));
open.onclick=async()=>{
 stop();open.disabled=true;
 try{
 const i=+place.value,title=places[i]+' • '+actors().map(a=>a.name).join(' और '),uid=S.uid,id=uid();
 if(!maps[i>>2].naturalWidth)throw Error('पहले चित्र लोड होने दें।');
 const cast=actors().map(a=>({...structuredClone(a),id:uid()}));
 const milk=left.value==='0'&&right.value==='1';
 const texts=milk?['किशनलाल, तुम्हारे दूध से तो लाजवाब चाय बनती है!','सरपंच जी, शुद्ध दूध देना तो मेरा काम है।','इसीलिए पूरा गाँव तुम पर भरोसा करता है।']:['सुनो, आज गाँव में क्या हुआ, पता है?','नहीं, बताओ तो सही। क्या हुआ?','बरसों बाद पुराने कुएँ में पानी लौट आया!'];
 let end=1.25;
 const lines=texts.map((text,n)=>{const c=cast[1-n%2],start=end,dur=text.length/13+.32;end+=dur+.37;return {id:uid(),castId:c.id,speaker:c.name,text,start,dur,sub:true,expr:'happy'}});
 const dur=end+.45,layers=[{id:uid(),kind:'bg',name:places[i],proc:'gaon_v1_'+i,locked:true,start:0,dur,keys:[{t:0,x:.5,y:1,s:1}]}];
 const art=document.createElement('canvas');art.width=832;art.height=468;
 paint(art.getContext('2d'),i,832,468);
 const blob=await new Promise(resolve=>art.toBlob(resolve,'image/png'));
 layers[0].assetId=await S.addAsset(blob,{name:'gaon-'+i+'.png'});
 await S.imgAsync(layers[0].assetId);
 if(i===0){
 const animal={id:uid(),name:'गाय',rig:cow,useImage:false,voice:P.defaultVoice(cow)};
 cast.push(animal);layers.push({id:uid(),kind:'char',castId:animal.id,name:animal.name,flip:true,start:0,dur,action:'idle',keys:[{t:0,x:500/960,y:375/540,s:119/540}]});
 }
 cast.slice(0,2).forEach((c,j)=>{
 const k={x:layout[j],y:ground,s:height};
 layers.push({id:uid(),kind:'char',name:c.name,castId:c.id,start:0,dur,action:'idle',flip:!!j,keys:j?[{...k,t:0,x:.91},{...k,t:1.05}]:[{...k,t:0}],cues:j?[{t:0,action:'walk'},{t:1.05,action:'idle'}]:[]});
 });
 const scene={id:uid(),text:"",location:places[i],prompt:"",music:null,voice:null,name:places[i],dur,lines,layers,style:'village',fx:{},cam:{mode:'none',keys:[]}};
 await S.saveDoc(id,{v:1,ratio:'16:9',charStyle:'desi2d',cast,media:[],scenes:[scene],subtitles:false,autoFit:false});
 putP({id,title,type:'cartoon',charStyle:'desi2d',ratio:'16:9',minutes:dur/60,idea:'',status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
 go('p/'+id+'/editor');
 }catch(e){status.textContent='सीन नहीं खुला। '+e.message}finally{open.disabled=false}
};
})();
