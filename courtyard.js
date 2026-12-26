// Editable Hindi story. The camera follows decoded speech durations, including pauses.
(function(root){
 const title='खाली गमले का इनाम';
 function create(P,ids,uid){
   const cast=['king','boy','girl'].map((key,i)=>({id:uid(),...P.actor(key),assetId:ids[key],useImage:false,
     voice:{name:i===2?'hi-IN-SwaraNeural':'hi-IN-MadhurNeural',rate:['-5%','+5%','-2%'][i],pitch:['-7Hz','+26Hz','+10Hz'][i]}}));
   const lines=[
     [0,'एक महीने पहले मैंने तुम दोनों को एक-एक बीज दिया था।'],
     [1,'महाराज, देखिए! मेरे गमले में फूल भी खिल गया।'],
     [0,'और तारा, तुम्हारा गमला खाली क्यों है?'],
     [2,'मैंने रोज़ पानी दिया। धूप में भी रखा।'],
     [2,'माँ ने कहा, दूसरा बीज लगा लो। पर वो आपका बीज थोड़ी था!'],
     [0,'तो फिर ये इनाम तारा का हुआ!'],
     [1,'लेकिन महाराज, फूल तो मेरे गमले में है!'],
     [0,'मैंने दोनों बीज उबाल दिए थे। उनसे फूल कैसे खिलता?'],
     [1,'मुझे माफ़ कर दो, तारा। मैंने बीज बदल दिया था।'],
     [2,'चलो, अब इस फूल की देखभाल हम दोनों करेंगे।']
   ].map(([i,text])=>({id:uid(),text,speaker:cast[i].name,castId:cast[i].id,sub:true,dur:text.length/13+.55}));
   const sc={id:uid(),name:title,lines,layers:[],music:{assetId:ids.theme,vol:.105,loop:true},captionStyle:{size:.84,box:true}};
   const layer=(kind,name,x,y,s,more)=>sc.layers.push({id:uid(),kind,name,start:0,keys:[{t:0,x,y,s}],action:'none',...more});
   layer('bg','गाँव का आँगन',.5,1,1,{assetId:ids.yard,locked:true});
   cast.forEach((c,i)=>{
     const x=[.5,.184,.816][i],s=[.74,.574,.57][i];
     layer('char',c.name,x,.813,s,{castId:c.id,action:'idle',useRig:true,autoGesture:true,lipPower:1.14,yaw:[-8,43,-43][i],
       ...(i?{keys:[{t:0,x:i===1?.055:.945,y:.813,s},{t:1.58,x,y:.813,s}],cues:[{t:0,action:'walk'},{t:1.58,action:'idle'}]}:{})});
   });
   layer('prop','गुलाबी फूल',.29,.844,.255,{prop:'bloomPot'});
   layer('prop','खाली गमला',.71,.844,.126,{prop:'seedPot'});
   const doc={v:1,ratio:'16:9',charStyle:'volume',cast,scenes:[sc],media:[],autoFit:false,subtitles:true};
   time(doc);return doc;
 }
 function time(doc){
   const sc=doc.scenes[0],king=sc.layers.find(l=>l.kind==='char'&&doc.cast.find(c=>c.id===l.castId)?.rig?.atlas==='king');
   if(!king||sc.lines.length!==10)return false;
   const old=sc.dur, cam=sc.cam={mode:'track',keys:[]};
   const shot=(t,x,y,s)=>cam.keys.push({t,x,y,s,curve:'smooth'});
   let t=1.76;shot(0,.5,.5,1);shot(1.72,.5,.5,1.035);
   const frames=[[.5,.5,1.05],[.20,.449,2.27],[.5,.30,2.06],[.80,.445,2.27],[.80,.435,2.38],[.5,.308,2.03],[.208,.455,2.24],[.5,.301,2.09],[.20,.436,2.38],[.797,.44,2.29]];
   king.joints={...king.joints,turn:[]};
   sc.lines.forEach((l,i)=>{
     l.start=+t.toFixed(3);l.dur=l.audioDur||l.dur;
     // Keep a safety tail after the last audible syllable. Never cut the audio file.
     const lastCue=l.lip?.at(-1);
     if(lastCue?.[1]==='X'&&lastCue[0]>.4&&l.audioDur)l.dur=Math.min(l.audioDur,lastCue[0]+.22);
     const [x,y,z]=frames[i];
     if(!l.expr)l.expr=['thinking','proud','confused','sad','shy','happy','surprised','thinking','sad','happy'][i];
     // Wide, speaker and listener cuts align with the pause, rather than panning across the set.
     const cut=(a,b,u,v,zoom,delta=.045)=>{shot(a,u,v,zoom);shot(b,u,v,zoom+delta)};
     const start=t-.03, end=t+l.dur+.08;
     const pause=l.lip?.find(([a,v],j,c)=>v==='X'&&a>.65&&c[j+1]?.[0]-a>.6);
     if((i===1||i===3)&&pause){
       const a=t+pause[0],b=t+l.lip[l.lip.indexOf(pause)+1][0];
       cut(start,a-.012,x,y,z);
       cut(a,b-.012,i===1?.29:.71,.752,2.39,.085);
       if(i===3)cut(b,end,.5,.5,1.02);else cut(b,end,x,y,z);
     }else if(i===3||i===5)cut(start,end,.5,.5,1.02);
     else if(i===7&&l.dur>3){
       const mark=t+l.dur*.60;
       cut(start,mark-.012,x,y,z);
       cut(mark,end,.201,.429,2.38);
     }else if(i===9&&l.dur>2){
       const mark=t+l.dur*.53;
       cut(start,mark-.012,x,y,z);cut(mark,end,.5,.50,1.055,-.05);
     }else cut(start,end,x,y,z);
     if(i<9)shot(t+l.dur+(i===4||i===7?.65:.34)-.041,...(i===7?[.201,.429,2.425]:i===3||i===5?[.5,.5,1.065]:[x,y,z+.045]));
     king.joints.turn.push({t:Math.max(0,t-.46),v:king.joints.turn.at(-1)?.v||0},{t,v:[-15,-26,34,36,36,22,-25,-24,-28,27][i]});
     t+=l.dur+(i===4||i===7?.65:.34);
   });
   const boy=sc.layers.find(l=>l.kind==='char'&&doc.cast.find(c=>c.id===l.castId)?.rig?.atlas==='boy');
   if(boy&&(!boy.cues||boy.cues.every(c=>c.autoAct||c.t<=1.58))){
     boy.cues=[...(boy.cues||[]).filter(c=>!c.autoAct),
       {t:sc.lines[7].start+sc.lines[7].dur*.55,action:'idle',expr:'sad',autoAct:true},
       {t:sc.lines[9].start+sc.lines[9].dur*.40,action:'idle',expr:'happy',autoAct:true}];
   }
   shot(t-.18,.5,.5,1.005);shot(t+1.18,.5,.5,1);
   sc.dur=Math.ceil((t+1.18)*25)/25;
   for(const l of sc.layers)if(!old||Math.abs(l.start+l.dur-old)<.08)l.dur=Math.max(.1,sc.dur-l.start);
   return true;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={create,time};return}
 root.SVSCourtyard={time};
 const b=document.getElementById('yard-story');
 b.onclick=async()=>{
   const S=root.SVSStore,P=root.SVSPalace,T=root.SVSTTS,ids={},status=document.getElementById('yard-status');
   let ac,missing=0;b.disabled=true;
   try{
     ac=new AudioContext();status.textContent='गाँव और पात्र तैयार हो रहे हैं…';
     for(const k of ['king','boy','girl','theme','yard']){
       const name=k==='yard'?'story-yard.jpg':P.file(k),r=await fetch(name);
       if(!r.ok)throw Error(name+' नहीं मिला');
       ids[k]=await S.addAsset(await r.blob(),{name});
       if(k!=='theme'&&!await S.imgAsync(ids[k]))throw Error(name+' नहीं खुला');
     }
     const doc=create(P,ids,S.uid),sc=doc.scenes[0];
     for(const [i,l] of sc.lines.entries()){
       status.textContent='हिंदी आवाज़ और लिप-सिंक · '+(i+1)+' / '+sc.lines.length;
       const v=doc.cast.find(c=>c.id===l.castId).voice;
       try{
         const r=await T.synth(l.text,v,{engine:'smart',direct:false,fallback:false,retries:1});
         const buf=await ac.decodeAudioData(await r.blob.arrayBuffer());
         l.audioId=await S.addAsset(r.blob,{name:l.speaker+' '+(i+1),kind:'audio'});
         l.lip=root.SVSLip.fromAudioBuffer(buf);l.audioDur=buf.duration;l.voiceSrc='tts';l.words=r.words;
         l.voiceKey=JSON.stringify([T.clean(l.text),T.normVoice(v),'']);
       }catch(e){missing++;if(missing===3&&i===2){missing=sc.lines.length;break}}
     }
     time(doc);T.lipTracks(sc,root.SVSLip);
     const id=S.uid();await S.saveDoc(id,doc);
     putP({id,title,type:'cartoon',charStyle:'volume',minutes:sc.dur/60,ratio:'16:9',idea:'',status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
     status.textContent='';
     if(missing)alert(missing+' संवाद की आवाज़ नहीं बनी। डायलॉग में फिर कोशिश करें।');
     go('p/'+id+'/editor');
   }catch(e){status.textContent=e.message}
   finally{b.disabled=false;ac?.close().catch(()=>{})}
 };
})(globalThis);
