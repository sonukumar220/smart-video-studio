// A fully local story template. Split the continuous takes into editable audio layers.
(()=>{
'use strict';
const script=[
 "गौरी, ये घड़ा फिर आधा खाली! पानी कौन चुरा रहा है?",
 "ज़रा नीचे देखो मोहन, तुम्हारे पैर भी तो भीगे हैं।",
 "अरे! इसमें तो दरार है। अब इसे फेंकना पड़ेगा।",
 "रुको! कल कुएँ से लौटते वक्त रास्ते को ध्यान से देखना।",
 "कमाल है! पगडंडी के एक ही तरफ़ इतने सारे फूल?",
 "याद है, पिछले महीने मैंने यहाँ गेंदे के बीज डाले थे?",
 "अच्छा! तो रोज़ इन्हें पानी देने तुम यहाँ आती थी?",
 "मैं नहीं, तुम्हारा ये टूटा घड़ा आता था, तुम्हारे कंधे पर!",
 "अरे वाह! मैं तो अपने माली को कूड़े में फेंकने चला था।",
 "अब बताओ, इस माली की तनख़्वाह क्या तय करें?",
 "रोज़ दो घड़े पानी, और रविवार को भी छुट्टी नहीं!",
 "फिर कल से घड़ा मैं उठाऊँगी, और पानी तुम भरोगे!"
];
const title='फूटा घड़ा और फूलों की पगडंडी';
const key=(t,x,y,s,curve='smooth')=>({t,x,y,s,curve});
const track=(...pairs)=>pairs.map(([t,v])=>({t,v}));
function build(ids,uid){
 const cast=['potter','mother'].map((k,i)=>({...SVSPalace.actor(k),id:uid(),name:i?'गौरी':'मोहन',assetId:ids[k],useImage:false,voice:{name:i?'hi-IN-SwaraNeural':'hi-IN-MadhurNeural',rate:'+0%',pitch:'+0Hz'}}));
 const scenes=['आँगन का रहस्य','अगली सुबह','अनोखा माली'].map((name,j)=>{
   const layers=[],lines=[],dur=20;
   function layer(kind,name,x,y,s,more){
     const l={id:uid(),kind,name,start:0,dur,keys:[key(0,x,y,s)],action:'none',...more};
     layers.push(l);return l;
   }
   layer('bg',name,.5,1,1,{assetId:ids[j],locked:true});
   const flower=(x,y,s)=>layer('prop','गेंदे की क्यारी',x,y,s,{prop:'genda'});
   if(j)for(const x of [.05,.18,.30,.42,.54,.66,.78,.90,1.02])flower(x,.738+.03*Math.sin(x*20),.118);
   const spots=j===1?[.27,.725]:[.265,.713];
   cast.forEach((c,i)=>{
     const x=spots[i],y=.812,s=i?.72:.758,yaw=i?-37:37;
     const L=layer('char',c.name,x,y,s,{castId:c.id,action:'idle',useRig:true,autoGesture:true,lipPower:1.06,gestureGain:.85,yaw,phase:i*.54,joints:{}});
     const start=j===1?0:j===0&&i===0?0:null;
     if(start!==null){
       const dx=i?.155:-.16;
       L.keys=[key(0,x+dx,y,s),key(.21,x+dx*.92,y,s,'linear'),key(1.27,x+dx*.08,y,s),key(1.48,x,y,s)];
       L.cues=[{t:0,action:'walk'},{t:1.48,action:'idle'}];
       L.angles=[{t:0,yaw:i?-53:53},{t:1.48,yaw}];
     }
     if(!j&&!i)L.joints.lean=track([0,0],[7,0],[8,14],[11,17],[12.5,1],[20,0]);
     if(j===1&&!i)L.joints.tilt=track([0,0],[2,-9],[4,5],[6,0],[9,-4],[11,6],[15,0],[19,4]);
     if(j===2&&i){
       L.grips={R:'flower'};
       L.joints.Rreach=track([0,15],[4,18],[6,30],[8,22],[10,16],[14,18],[16,31],[19,17],[20,16]);
       L.joints.Rbend=track([0,48],[4,53],[6,69],[8,58],[10,49],[14,54],[16,65],[19,58],[20,54]);
     }
   });
   layer('prop','टपकता पानी',.467,.813,.212,{prop:'leakyPot'});
   if(j){flower(.045,.996,.235);flower(.944,.997,.22)}
   for(let n=0;n<4;n++){
     const i=n%2,c=cast[i],k=j*4+n;
     lines.push({id:uid(),speaker:c.name,castId:c.id,text:script[k],start:n*5,dur:5,audioDur:5,sub:true,expr:['thinking','happy','surprised','neutral','surprised','happy','thinking','happy','surprised','happy','happy','happy'][k]});
   }
   const wide=[.5,.5,1],m=[.355,.356,1.81],g=[.652,.388,1.87],p=[.465,.764,2.5];
   const shots=[
    [[0,wide],[2,m],[5,g],[7.8,p],[10.1,m],[13,wide],[15.1,g],[18.7,wide]],
    [[0,wide],[2.4,[.55,.60,2.26]],[5,g],[8,wide],[10,m],[13.7,wide],[15,g],[17.7,p],[19,wide]],
    [[0,m],[3.4,wide],[5.1,g],[8.4,wide],[10,m],[14,wide],[15,g],[18,wide]]
   ][j];
   const keys=shots.flatMap(([t,[x,y,z]],i)=>[key(t,x,y,z),key((shots[i+1]?.[0]||20)-.04,x,y,z+(z<2?.055:0),'hold')]);
   return {id:uid(),name,dur,layers,lines,trans:{type:'none'},cam:{mode:'track',keys},captionStyle:{box:true,size:.84}};
 });
 return {v:1,ratio:'16:9',cast,scenes,charStyle:'volume',subtitles:true,autoFit:false,media:[]};
}
const b=document.getElementById('pot-demo'),status=document.getElementById('pot-status');
b.onclick=async()=>{
 const S=SVSStore,ids={};let ac;
 b.disabled=true;
 try{
   status.textContent='पात्र और आवाज़ें लोड हो रही हैं…';
   ac=new AudioContext({sampleRate:48000});
   async function file(url){const r=await fetch(url);if(!r.ok)throw Error(url+' नहीं मिला');return r.blob()}
   const [voice,score]=await Promise.all(['potter.mp3','marigold.mp3'].map(async url=>ac.decodeAudioData(await (await file(url)).arrayBuffer())));
   if(Math.min(voice.duration,score.duration)<59.96)throw Error('रिकॉर्डिंग अधूरी है');
   for(const [k,url] of Object.entries({potter:'palace-potter.webp',mother:'palace-mother.webp',0:'village-courtyard-day.webp',1:'village-sunrise.webp',2:'village-neem.webp'})){
     ids[k]=await S.addAsset(await file(url),{kind:'image',name:url});await S.imgAsync(ids[k]);
   }
   const d=build(ids,S.uid);
   for(const [j,sc] of d.scenes.entries()){
     sc.music={name:'गेंदे की धुन',assetId:await S.addAsset(Editor.takeWav(score,j*20,j*20+20,false),{name:sc.name,kind:'audio'}),vol:.136,loop:false};
     for(const [n,l] of sc.lines.entries()){
       const t=20*j+5*n;
       const blob=Editor.takeWav(voice,t,t+5,false);
       l.audioId=await S.addAsset(blob,{name:l.speaker+' · '+l.text,kind:'audio'});
       l.lip=SVSLip.fromAudioBuffer(await ac.decodeAudioData(await blob.arrayBuffer()));l.voiceSrc='recorded';
     }
     SVSTTS.lipTracks(sc,SVSLip);
   }
   const id=S.uid();await S.saveDoc(id,d);
   putP({id,title,type:'cartoon',charStyle:'volume',minutes:1,ratio:'16:9',idea:title,status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
   status.textContent='';go('p/'+id+'/editor');
 }catch(e){status.textContent='प्रोजेक्ट नहीं खुला। '+e.message}finally{b.disabled=false;if(ac)ac.close().catch(()=>{})}
};
})();
