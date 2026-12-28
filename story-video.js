// Local screenplay and audio builder. No network speech requests.
(function(root){
'use strict';
const villageRoles=[5,0,4,1,24,8,9,7,20,40,6,36,37,39,23,19,10,11,2,3];
const fabrics=['#e4a01c','#bd1e35','#1689b4','#852f91','#29468e','#ec761c','#236d57','#785040','#586270','#d4417e'];
// Five groups, eight roles each. Keep the original village ID mapping stable.
const extraRoles=[12,13,25,26,27,28,29,84,14,30,31,32,33,34,75,76,15,16,17,18,60,61,62,64,21,22,50,51,52,53,54,65,35,38,41,42,43,44,45,49];
function extraCast(id,C){
 const i=id-2001,slot=i%40,r=extraRoles[slot],look=Math.floor(i/40),face=look%10,cloth=Math.floor(look/10);
 const {rig,name}=C.human(40*r+8*(face%5)+cloth);
 const {acc,hair,outfit:o}=rig,elder=rig.body==='elder',kid=rig.body==='child';
 rig.style='desi2d';rig.villageId=id;
 const palette=['#334194','#e55246','#df871e','#733691','#098283','#607441','#a02149','#26689d','#992e29','#138358'];
 const base=[0,1,6,9,8,3,5,7,2,9,2,8,2,1,2,7,3,8,5,6,8,3,5,0,7,4,0,1,4,2,3,9,5,6,4,5,8,7,6,3][slot];
 o.top=palette[(base+cloth*3)%10];o.accent=['#ffcb51','#ffe5b2','#84e4d2','#ffd297','#ffd952'][(slot+face+cloth)%5];
 o.bottom=['saree','frock'].includes(o.style)?o.top:['shirt_pant','school'].includes(o.style)?['#25365b','#484138','#253745','#333051','#673927'][cloth]:['#fff2cd','#fff4e1','#f1dfbd','#fae3cb','#ffdfa0'][cloth];
 rig.skin=rig.horror?['#c3cadb','#b6c8ad','#d5bbdc','#badbd9','#c7ac96'][face%5]:['#efb986','#db925f','#b2734a','#955531','#ffcd99'][face%5];
 rig.head=.91+.038*((face+slot)%5)+.012*(face>=5);
 rig.wide=.84+.063*((face*3+slot)%5)+.065*(face>=5);
 rig.waist=.88+.054*((slot+face*2)%5);
 hair.style=elder?(rig.fem?['bun','braid','long']:['bald','short','side'])[face%3]:rig.horror&&rig.fem?'long':(rig.fem?['braid','bun','long',kid?'twotails':'side','side']:['short','side','spiky','short','side'])[face%5];
 hair.color=elder?['#eee4d8','#aaa6a4','#d2c9bd'][face%3]:['#271b20','#482924','#171722','#392426','#291722'][face%5];
 acc.glasses=face>=5;
 if(acc.turban)acc.turban=palette[(base+cloth*3+face+2)%10];
 if(acc.crown)acc.crown=face%2?'silver':'gold';
 if(rig.fem){acc.earrings=true;acc.bangles=!kid;acc.gajra=face%2===0;acc.bindi=!kid&&face%3!==1;acc.nosering=!kid&&face%3===2}
 else if(!kid){acc.mustache=elder?'white':['thick','thin','','thin','thick'][face%5];if(!elder&&face%5===4)acc.beard=true}
 if(r===61){acc.crown="silver";hair.style="bun";rig.wide+=.085;o.top=o.bottom=["#4c216b","#6e246c","#273567","#183e48","#732136"][cloth]}
 if(r===45){hair.style="long";acc.nosering=true;rig.head+=.045;o.top=o.bottom=["#bc245b","#5441a1","#af3928","#287a77","#135196"][cloth]}
 if([21,22,52].includes(r))acc.bag=true;
 if([35,43,84].includes(r)){acc.gamchha=o.accent;acc.gamchhaStyle=face%2?'neck':'shoulder'}
 if(slot<2)acc.royalArt=id;
 const code=String(id);
 return {name,code,label:name+' '+code,rig}
}
function village(id,C,P){
 if(!Number.isInteger(id)||id<1||id>4000)throw Error('पात्र कोड 0001–4000 रखें।');
 if(id>2000)return extraCast(id,C);
 const n=id-1,r=villageRoles[n%20],v=Math.floor(n/20),a=v%10,b=Math.floor(v/10);
 const {rig,name}=C.human(r*40+(b%5)*8+a%8);
 const woman=rig.fem,old=rig.body==='elder',child=rig.body==='child';
 rig.style='desi2d';rig.villageId=id;
 rig.skin=['#f7c598','#e8ab75','#ce8e61','#b7774d','#975434'][b%5];rig.skin='#'+(parseInt(rig.skin.slice(1),16)+(id-1)%20*0x000101).toString(16);rig.wide=.8+.072*(b%5)+.009*((id-1)%20);rig.head=.88+.042*((b+2)%5)+.006*((id-1)%20);rig.waist=.89+.055*((b+1)%5);
 rig.hair.style=old?(woman?'bun':b%2?'short':'bald'):woman?['braid','bun','long','braid','side'][b%5]:['side','short','spiky','side','short'][b%5];
 rig.hair.color=old?'#d1ccc7':b%2?'#371e19':'#201818';
 rig.acc.glasses=b>=5||[4,20,40].includes(r);if(b>=5)rig.wide+=.065;
 if(!woman&&!child)rig.acc.mustache=old?'white':['thick','thin','','thick','thin'][b%5];
 if(woman&&!child){rig.acc.earrings=true;rig.acc.bangles=true;rig.acc.bindi=true}
 const o=rig.outfit;
 o.top=fabrics[(a+r*3)%10];o.accent=['#ffc440','#f6de91','#ffbf43','#ffdc71','#ecad36'][b%5];
 o.bottom=o.style==='saree'?o.top:o.style==='shirt_pant'?['#263653','#393045','#60422f'][b%3]:'#fff4dc';
 if(r===5||r===8)rig.acc.turban=fabrics[(a+1+b)%10];
 if(r===5)o.style=b%2?'kurta_dhoti':'kurta_pajama';
 if(r===40){o.bottom=fabrics[a];o.top='#fffdfa'}
 const code=String(id).padStart(4,'0');
 return {name,code,label:name+' '+code,rig}
}
const models=new Map(Object.entries({'शेरू शेर':'sheru_v1','दीपू जुगनू':'deepu_v1','तारा चुहिया':'tara_v1','मोती खरगोश':'moti_v1','केसर':'kesar_v1','गोलू हाथी':'golu_v1','चीकू':'chiku_v1'}));
const props=new Map(Object.entries({'फूल':'flower','कप':'cup','चम्मच':'spoon','माइक':'mic','गेंद':'ball','लाठी':'staff','मशाल':'torch','छड़ी':'wand','चाकू':'knife'}));
const demoWords=[["a_my4c7sx2o8kpw","मैंने दोनों बीज उबाल दिए थे। उनसे फूल कैसे खिलता?",0.91,[{"t":0.22,"d":0.39,"w":"मैंने","shapes":"ACC"},{"t":0.63,"d":0.38,"w":"दोनों","shapes":"EE"},{"t":1.01,"d":0.36,"w":"बीज","shapes":"AC"},{"t":1.45,"d":0.37,"w":"उबाल","shapes":"FAD"},{"t":1.83,"d":0.3,"w":"दिए","shapes":"CC"},{"t":2.18,"d":0.23,"w":"थे।","shapes":"C"},{"t":3.59,"d":0.34,"w":"उनसे","shapes":"FC"},{"t":3.95,"d":0.33,"w":"फूल","shapes":"AF"},{"t":4.33,"d":0.35,"w":"कैसे","shapes":"CC"},{"t":4.71,"d":0.42,"w":"खिलता?","shapes":"CD"}]],["a_my4c83mmxjhw1","मुझे माफ़ कर दो, तारा। मैंने बीज बदल दिया था।",6.28,[{"t":0.19,"d":0.31,"w":"मुझे","shapes":"AFC"},{"t":0.5,"d":0.31,"w":"माफ़","shapes":"ADG"},{"t":0.88,"d":0.16,"w":"कर","shapes":"H"},{"t":1.04,"d":0.24,"w":"दो,","shapes":"E"},{"t":1.41,"d":0.32,"w":"तारा।","shapes":"DD"},{"t":2.78,"d":0.37,"w":"मैंने","shapes":"ACC"},{"t":3.15,"d":0.32,"w":"बीज","shapes":"AC"},{"t":3.47,"d":0.34,"w":"बदल","shapes":"AHH"},{"t":3.82,"d":0.26,"w":"दिया","shapes":"CD"},{"t":4.13,"d":0.18,"w":"था।","shapes":"D"}]],["a_my4c85dlgc9n5","चलो, अब इस फूल की देखभाल हम दोनों करेंगे।",10.84,[{"t":0.35,"d":0.38,"w":"चलो,","shapes":"HE"},{"t":1.09,"d":0.15,"w":"अब","shapes":"HA"},{"t":1.24,"d":0.18,"w":"इस","shapes":"C"},{"t":1.47,"d":0.35,"w":"फूल","shapes":"AF"},{"t":1.89,"d":0.13,"w":"की","shapes":"C"},{"t":2.02,"d":0.65,"w":"देखभाल","shapes":"CAD"},{"t":2.67,"d":0.25,"w":"हम","shapes":"HA"},{"t":2.92,"d":0.34,"w":"दोनों","shapes":"EE"},{"t":3.29,"d":0.46,"w":"करेंगे।","shapes":"HCC"}]]];
// Stage directions belong to the actor for this scene and never enter the transcript.
function directions(text){
 const stage={};
 while(true){
  const m=text.match(/^\s*\[(दाएँ|दाएं|बाएँ|बाएं)\s+((?:(?:लगातार|[०-९0-9]+(?:[.][०-९0-9]+)?\s+सेकंड)\s+)?चलें|हाथ में ([^\]]+))\]\s*/u);
  if(!m)break;
  const side=m[1].startsWith('द')?'R':'L';
  if(!m[3]){
   stage.walk=side;
   if(m[2]!=='चलें'){
    const n=m[2].split(/\s+/)[0].replace(/[०-९]/g,v=>String(v.charCodeAt(0)-2406));
    stage.follow=n==='लगातार'?'full':Number(n);
    if(stage.follow!=='full'&&!(stage.follow>=1))throw Error('कम से कम एक सेकंड की चाल चुनें।');
   }
  }
  else{
   const item=props.get(m[3].trim());
   if(!item)throw Error('हाथ की वस्तु उपलब्ध नहीं है • '+m[3]);
   stage[side]=item;
  }
  text=text.slice(m[0].length);
 }
 return {stage,text};
}
function stageActor(x,stage,ratio,count){
 const k=x.keys[0];
 for(const side of ['L','R'])if(stage[side]){
  x.grips={...x.grips,[side]:stage[side]};
  // Keep the occupied wrist stable while the free arm swings.
  x.joints??={};
  for(const [joint,v] of Object.entries({arm:20,reach:28,bend:48,wrist:0,curl:60})){
   x.joints[side+joint]=[{t:0,v}];
  }
 }
 if(!stage.walk){
  if(x.flip){x.flip=false;x.yaw=-(x.yaw||19)}
  return;
 }
 if(x.dur<.9)throw Error('चलने के लिए थोड़ा लंबा संवाद चुनें।');
 const aspect=ratio==='9:16'?9/16:ratio==='1:1'?1:16/9;
 const dir=stage.walk==='R'?1:-1;
 if(stage.follow){
  if(count!==1)throw Error('कैमरे के साथ चलने के लिए सीन में एक पात्र रखें।');
  const full=stage.follow==='full',end=full?x.dur:Math.min(stage.follow,x.dur);
  const yaw=49,projection=Math.sin(yaw*Math.PI/180);
  const scale=aspect<1?.34:.455;
  const steps=Math.max(2,Math.round(end/.39)-1);
  const style=aspect<1?'short':'normal',unit=style==='short'?6.8:9.2;
  const dist=steps*scale*projection*unit/(105*aspect);
  if(dist>.64)throw Error('इस फ़्रेम में चलने की जगह कम है। कम सेकंड चुनें या नया सीन बनाएँ।');
  const start=.5-dir*dist/2,edge=Math.min(.19,end*.18);
  const point=(t,f)=>({t,x:start+dir*dist*f,y:.72,s:scale});
  const ramp=edge/(2*(end-edge));
  x.keys=[point(0,0),point(edge,ramp),point(end-edge,1-ramp),point(end,1)];
  x.stepSync=true;x.stepStyle=style;x.action='walk';x.flip=false;x.walkDialogue=true;
  x.angles=[{t:0,yaw:dir*yaw}];
  if(end<x.dur){
   x.cues=[{t:end,action:'idle'}];
   x.angles.push({t:end,yaw:dir*yaw},{t:Math.min(x.dur,end+.38),yaw:dir*9});
  }
  return;
 }
 const yaw=52,unit=k.s*Math.sin(yaw*Math.PI/180)*9.2/(105*aspect);
 const room=Math.min(.44/(count+1),dir>0?k.x-.14:.86-k.x);
 const steps=Math.min(5,Math.floor(room/unit),Math.floor((x.dur-.22)/.34)-1);
 if(steps<1)throw Error('चलने की जगह या समय कम है। इस पात्र को अलग या लंबे सीन में रखें।');
 const end=(steps+1)*.34,dist=steps*unit;
 const start=k.x-dir*dist;
 const key=(t,f)=>({...k,x:start+dir*dist*f,t});
 x.keys=[key(0,0),key(.17,.10/steps),key(end-.17,1-.10/steps),key(end,1)];
 x.stepSync=true;x.stepStyle='normal';x.action='walk';
 x.cues=[{t:end,action:'idle'}];
 const turn=x.yaw||16;
 x.angles=[{t:0,yaw:dir*yaw},{t:end-.24,yaw:dir*yaw},{t:Math.min(x.dur,end+.21),yaw:x.flip?-turn:turn}];
 x.flip=false;
}
function plan(raw){
 const scenes=[];let rows=[],place='';
 function flush(){if(rows.length)scenes.push({place,rows});rows=[]}
 function add(name,txt){
  name=/^(कथावाचक|सूत्रधार|narrator)$/i.test(name)?'':name;
  const d=name?directions(txt):{text:txt,stage:{}};
  txt=d.text;
  if(name&&!txt.trim())throw Error('संवाद खाली है • '+name);
  const chunks=txt.match(/[^।?!…]+[।?!…]*|[।?!…]+/gu)||[];
  let buf='';
  function push(){
   if(!buf)return;
   if(rows.length>=4||rows.reduce((n,r)=>n+r.text.length,0)+buf.length>220)flush();
   rows.push({name,text:buf,...(Object.keys(d.stage).length?{stage:d.stage}:{})});buf='';
  }
  for(const part of chunks){
   if(!name&&buf)push();
   for(const word of part.trim().split(/\s+/u)){
    if(!word)continue;
    if(buf.length+word.length>86)push();
    buf+=(buf?' ':'')+word;
   }
  }
  push();
 }
 for(const row of raw.replace(/\r\n?/g,'\n').split('\n')){
  const line=row.trim();if(!line){flush();place='';continue}
  const title=line.match(/^(?:दृश्य|सीन|scene)\s*[०-९0-9]*\s*[:：–—-]\s*(.+)$/i);
  if(title){flush();place=title[1];continue}
  const label=line.match(/^([\p{L}\p{M}][\p{L}\p{M} .०-९0-9_-]{0,39})[:：]\s*(.*)$/u);
  if(label&&!/(?:कहा|पूछा|बोला|बोली|बोले|दिया)$/.test(label[1])){if(!label[2])throw Error('संवाद खाली है • '+label[1]);add(label[1].trim(),label[2]);continue}
  let pos=0;
  const quotes=/(?:^|(?<=[।!?”"])\s*)([\p{L}\p{M}]+(?: [\p{L}\p{M}]+)?)\s+(?:ने कहा|ने पूछा|बोला|बोली|बोले|ने जवाब दिया)\s*[,।:–—-]?\s*["“]([^"”]+)["”]/gu;
  for(const m of line.matchAll(quotes)){
   add('',line.slice(pos,m.index));add(m[1],m[2]);pos=m.index+m[0].length;
  }
  add('',line.slice(pos).replace(/^।/,''));
 }
 flush();
 if(!scenes.length)throw Error('पहले कहानी या संवाद लिखें।');
 return scenes;
}
// Partition one recording without dropping or duplicating samples. Prefer quiet gaps.
function cuts(rows,s,sr){
 const weights=rows.map(r=>Math.max(4,r.text.replace(/[\s।!?,]/g,'').length)+3);
 const sum=weights.reduce((a,b)=>a+b,0),min=Math.ceil(sr*.55);
 if(s.length<min*rows.length)throw Error('रिकॉर्डिंग बहुत छोटी है। कहानी से मेल खाती आवाज़ चुनें।');
 const step=Math.round(sr*.02),levels=[];
 for(let i=0;i<s.length;i+=step){
  let e=0;for(let j=i;j<Math.min(s.length,i+step);j++)e+=s[j]*s[j];
  levels.push(Math.sqrt(e/step));
 }
 const peak=levels.reduce((a,b)=>Math.max(a,b),0);
 if(peak<.0001)throw Error('रिकॉर्डिंग में आवाज़ नहीं मिली।');
 const edges=[0];let elapsed=0;
 for(let i=1;i<rows.length;i++){
  elapsed+=weights[i-1];
  const goal=s.length*elapsed/sum,lo=edges.at(-1)+min,hi=s.length-(rows.length-i)*min;
  const center=Math.max(lo,Math.min(hi,goal)),rad=Math.min(2*sr,s.length/rows.length*.65);
  let best=Math.round(center),score=Infinity;
  for(let j=Math.ceil(Math.max(lo,center-rad)/step);j*step<=Math.min(hi,center+rad);j++){
   let cost=Math.abs(j*step-center)/rad;
   for(let k=-6;k<6;k++)cost+=Math.min(1,(levels[j+k]||0)/peak*22)*(Math.abs(k+.5)<2?2:.22);
   if(cost<score){score=cost;best=j*step}
  }
  edges.push(best);
 }
 return edges.concat(s.length);
}
function wav(samples,sr){
 const bytes=new ArrayBuffer(44+samples.length*2),v=new DataView(bytes);
 const str=(i,s)=>[...s].forEach((c,k)=>v.setUint8(i+k,c.charCodeAt(0)));
 const u=(i,n)=>v.setUint32(i,n,true),h=(i,n)=>v.setUint16(i,n,true);
 str(0,'RIFF');u(4,bytes.byteLength-8);str(8,'WAVEfmt ');u(16,16);h(20,1);h(22,1);u(24,sr);u(28,sr*2);h(32,2);h(34,16);str(36,'data');u(40,bytes.byteLength-44);
 samples.forEach((x,i)=>v.setInt16(44+2*i,Math.max(-32768,Math.min(32767,Math.round(x*32768))),true));
 return new Blob([bytes],{type:'audio/wav'});
}
function build(raw,ratio,bg,buf,api){
 const {uid,P,R,A,B,L,role}=api;
 const blocks=plan(raw),all=blocks.flatMap(x=>x.rows),s=buf&&L.mono(buf),sr=buf?.sampleRate;
 const timed=buf?.demoIds?.length===3&&all.length===3&&sr===24000&&s.length===15*sr&&
  demoWords.every(([id,text],i)=>id===buf.demoIds[i]&&text===P.tagExpr(all[i].text).text);
 const edges=timed?[0,6.28*sr,10.84*sr,s.length].map(Math.round):buf&&cuts(all,s,sr),assets=new Map(),cast=[],scenes=[];
 const d={v:1,ratio,cast,scenes,media:[],charStyle:'volume',styleDefault:'village',subtitles:true};
 function actor(name){
  let c=cast.find(c=>c.name===name);
  if(!c){
   const preset=models.get(name);
   const rig=preset?P.normalize({kind:'human',body:'child',preset,style:'volume'}):role(name)?.rig||P.autoSpec(name,'');
   c={id:uid(),name,rig,voice:rig.voice,look:'',assetId:null};cast.push(c)
  }
  return c.id
 }
 let n=0;
 for(const block of blocks){
  const text=block.rows.map(r=>r.text).join(' '),loc=block.place||text;
  const picked=B.pick(loc);
  const proc=picked==='village'&&!block.place&&!/गाँव|गांव|village/i.test(loc)?bg||picked:picked;
  const lines=[],layers=[],sc={id:uid(),name:block.place||'सीन '+(scenes.length+1),location:block.place,text,lines,layers,style:'village',fx:{},voice:null,music:null};
  const ids=new Set();let time=buf?0:.32;
  for(const row of block.rows){
   const castId=row.name?actor(row.name):null;if(castId)ids.add(castId);
   const tag=P.tagExpr(row.text),t=tag.text||row.text;
   const expr=tag.expr||(/माफ़|माफ|उदास|दुख|रोने/.test(t)?'sad':/डर|बचाओ/.test(t)?'scared':/खुश|धन्यवाद|वाह|मुस्कुरा/.test(t)?'happy':/[?]/.test(t)?'thinking':/!/.test(t)?'surprised':'neutral');
   const l={id:uid(),text:t,expr,castId,speaker:row.name||'कथावाचक',sub:true,start:time,dur:Math.max(1.5,t.length/13+.4)};
   if(buf){
    const a=s.subarray(edges[n],edges[n+1]),id=uid(),clip={numberOfChannels:1,sampleRate:sr,getChannelData:()=>a};
    l.audioId=id;l.audioDur=l.dur=a.length/sr;l.voiceSrc='record';l.lip=L.fromAudioBuffer(clip);l.lipDetail=L.detail(clip,id);
    if(timed){
     const [,text,origin,words]=demoWords[n];
     l.wordSync={id,text,rows:words.map(w=>({...w,t:+(w.t+origin-edges[n]/sr).toFixed(4)}))};
     if(!R.wordTrack(l))delete l.wordSync;
     if(n===2){l.expr='thinking';l.endMood='happy';l.moodAt=1.15}
    }
    assets.set(id,{name:'voice-'+(n+1)+'.wav',blob:wav(a,sr),type:'audio/wav',kind:'audio',at:Date.now()});
   }
   lines.push(l);time+=l.dur+(buf?0:.25);n++;
  }
  sc.dur=time+(buf?0:.15);
  layers.push({id:uid(),kind:'bg',name:'बैकग्राउंड',proc,start:0,dur:sc.dur,locked:true,keys:[]});
  const layer=(id,name,x)=>({id:uid(),kind:'char',castId:id,name,start:0,dur:sc.dur,action:'idle',autoGesture:true,filmAct:true,listen:true,eyeAct:true,lipOffset:buf?-30:0,keys:[{t:0,x,y:.88,s:.58}]});
  if(!ids.size)for(const name of ['राजा','रानी','किसान','दादी','माँ','बच्चा','बच्ची','लड़का','लड़की','मंत्री','जादूगर','शिक्षक']){
   if(ids.size<3&&new RegExp('(^|\\s)'+name+'(?=\\s|[।,!?]|$)','u').test(text))ids.add(actor(name));
  }
  for(const id of ids)layers.push(layer(id,cast.find(c=>c.id===id).name,.5));
  A.decorate(sc,{narration:text.replace(/(बदल|बता|कर|दे|ले|दिखा|समझा|बना) दिया/gu,'$1')},{uid,ratio,castId:actor,cast,charLayer:layer,maxAnimals:Math.max(0,3-ids.size),maxProps:3});
  const people=layers.filter(x=>x.kind==='char');
  people.forEach((x,i)=>{
   const k=x.keys[0];k.x=(i+1)/(people.length+1);k.s=Math.min(ratio==='9:16'?.42:.62,(ratio==='9:16'?.78:ratio==='1:1'?1.45:2.3)/people.length);
   x.flip=k.x>.5;
   if(models.has(x.name)){x.useRig=true;x.yaw=people.length===1?5:22}
   if(!ids.has(x.castId)||!lines.some(l=>l.castId===x.castId)){
    x.expr=lines[0].expr;
    if(/चल|दौड़|पहुंच|पहुँच/.test(text)){x.action='walk';x.keys.push({...k,t:sc.dur});k.x+=x.flip?.13:-.13}
   }
  });
  for(const x of people){
   const stage={};
   for(const row of block.rows)if(row.name===x.name&&row.stage){
    for(const [key,value] of Object.entries(row.stage)){
     if(stage[key]&&stage[key]!==value)throw Error('दिशा या वस्तु बदलने के लिए नया सीन लिखें • '+x.name);
     stage[key]=value;
    }
   }
   if(!Object.keys(stage).length)continue;
   const rig=cast.find(c=>c.id===x.castId).rig;
   if(rig.kind!=='human'||rig.preset==='golu_v1')throw Error('इस पात्र का हाथ या चाल एडिटर में चुनें • '+x.name);
   x.useRig=true;
   stageActor(x,stage,ratio,people.length);
  }
  if(timed&&lines.length===2&&lines[1].castId!==lines[0].castId&&lines[1].castId){
   lines[0].reaction={actor:lines[1].castId,at:.55,duration:1.4,mood:'thinking'};
  }
  sc.cam=lines.some(l=>l.castId)&&people.length>1?{mode:'dialogue',zoom:1.24}:{mode:'in',zoom:1.09};
  if(timed&&ratio==='16:9'){
   const shot=(t,x,y,s,curve='smooth')=>({t,x,y,s,curve});
   if(people.length===1&&lines.length===1&&!people[0].walkDialogue){
    for(const key of people[0].keys)key.y=.796;
    sc.cam={mode:'track',keys:[shot(0,.5,.5,1,'hold'),shot(2.3,.5,.548,1.67),shot(sc.dur,.5,.548,1.84)]};
   }
   if(people.length===2&&lines.length===2){
    const cut=lines[1].start;
    sc.cam={mode:'track',keys:[shot(0,.5,.5,1.08,'hold'),shot(1.36,.276,.632,1.86),shot(cut-.24,.276,.632,1.94,'hold'),shot(cut,.724,.632,1.86),shot(sc.dur,.724,.632,1.94)]};
    const actor=people[1],line=lines[1];
    const motion=typeof module!=='undefined'&&module.exports?require('./motion.js'):root.SVSMotion;
    for(const side of ['R','L'])if(actor.grips?.[side]==='flower'){
     const word=R.wordTrack(line)?.find(x=>x.w.includes('फूल'));
     const duration=Math.min(line.dur,sc.dur-cut);
     const accent=word?(word.t+word.d*.38+(actor.lipOffset||0)/1000)/duration:.43;
     const pose=motion?.presentItem?.(actor,side,cut-actor.start,duration,accent);
     if(pose?.joints)actor.joints=pose.joints;
    }
   }
  }
  const walker=people.find(l=>l.walkDialogue);
  if(walker)sc.cam={mode:'follow',target:walker.id,zoom:ratio==='9:16'?1.92:1.55};
  for(const actor of people)if(cast.find(c=>c.id===actor.castId)?.rig.villageId)actor.useRig=false;
  scenes.push(sc);
 }
 if(cast.some(c=>c.rig.villageId)){
 d.charStyle='desi2d';for(const sc of scenes)sc.charStyle='desi2d'
 }
 R.validateProjectDuration(d);return {doc:d,assets};
}
if(typeof module!=='undefined'){module.exports={build,plan,cuts,village};return}
root.StoryVideo={build,plan,cuts,village,extraRoles,villageRoles};
})(globalThis);
;(function(){
 if(typeof document==='undefined')return;
 const el=id=>document.getElementById(id),input=el('work-text'),audio=el('story-track'),note=el('story-progress');
 const C=window.SVSCollection,P=window.SVSPuppet;
 // Source sheet, crop, mouth centre and smile width in native pixels.
 const artFrames=[
 [0,0,384,212,168,31],[0,384,384,584,167,32],[0,768,384,963,167,31],[0,1152,384,1342,166,33],
 [1,0,428,247,192,35],[1,428,404,657,198,26],[1,832,422,1092,206,37],
 [2,0,421,251,213,26],[2,421,420,650,210,35],[2,792,462,1060,215,35],
 ...[0,384,768,1152].map(x=>[3,x,384,x+207,161,34])];
 const sheets=[],painted=new Map(),nativeDraw=P.draw;
 function royalID(id){return id>2000&&id<=4000&&(id-2001)%40<2}
 function artFor(id){
 if(id>=5001)return [roles9[id-5001].slice(2),0];
 const n=Math.floor((id-2001)/40),girl=(id-2001)%40===1;
 return [artFrames[girl?10+n%4:n%10],Math.floor(n/(girl?4:10))];
 }
 function loadSheet(k){
 if(!sheets[k]){
 const img=new Image();
 sheets[k]=new Promise((resolve,reject)=>{
 img.onload=()=>resolve(img);img.onerror=()=>{sheets[k]=null;reject(Error('चित्र लोड नहीं हुआ। फिर कोशिश करें।'))};
 img.src='roy8-'+k+'.webp';
 });
 }
 return sheets[k]
 }
 async function illustration(id){
 if(painted.has(id))return painted.get(id);
 const [[k,x,w,mx,my,mw],variant]=artFor(id),img=await loadSheet(k);
 if(painted.has(id))return painted.get(id);
 const cv=document.createElement('canvas');cv.width=w;cv.height=img.height;
 const ctx=cv.getContext('2d');ctx.drawImage(img,x,0,w,img.height,0,0,w,img.height);
 if(k===5&&x===345)ctx.clearRect(375,337,w,1024);
 if(k===5&&x===730)ctx.clearRect(0,0,64,343);
 // Diagonal boundary between the green tunic and the sweeping blue cape.
 if(k===2&&x>0){
 ctx.beginPath();ctx.moveTo(830-x,0);ctx.lineTo(827-x,700);ctx.lineTo(800-x,900);ctx.lineTo(800-x,1254);
 const edge=x===421?w:0;ctx.lineTo(edge,1254);ctx.lineTo(edge,0);ctx.closePath();ctx.globalCompositeOperation='destination-out';ctx.fill();ctx.globalCompositeOperation='source-over';
 }
 if(variant){
 const pixels=ctx.getImageData(0,0,w,img.height),d=pixels.data;
 const theta=variant*2.39996,co=Math.cos(theta),si=Math.sin(theta)/Math.sqrt(3);
 for(let j=4*w*Math.round(img.height*.20);j<d.length;j+=4){
 if(!d[j+3])continue;
 const r=d[j],g=d[j+1],b=d[j+2],mean=(r+g+b)/3;
 if(r>=g&&g>=b&&g-b>(r-b)*.16||Math.max(r,g,b)-Math.min(r,g,b)<15)continue;
 d[j]=mean+(r-mean)*co+(b-g)*si;d[j+1]=mean+(g-mean)*co+(r-b)*si;d[j+2]=mean+(b-mean)*co+(g-r)*si;
 }
 ctx.putImageData(pixels,0,0)
 }
 const item={cv,mx:mx-x,my,mw};painted.set(id,item);return item
 }
 const pendingArt=new Set();
 P.draw=function(ctx,spec,st){
 const ink=spec?.acc?.storyInk;
 if(Number.isInteger(ink)&&villageArt.loaded)return villageArt.portrait(ctx,ink,st);
 const id=spec?.acc?.royalArt;
 if(!id)return nativeDraw(ctx,spec,st);
 const a=painted.get(id);
 if(!a){
 if(!pendingArt.has(id)){pendingArt.add(id);illustration(id).then(()=>pendingArt.delete(id)).catch(()=>{})}
 return nativeDraw(ctx,spec,st)
 }
 const {cv,mx,my,mw}=a,h=st.h*(spec.size||1),scale=h/cv.height;
 ctx.save();ctx.globalAlpha=st.alpha??1;ctx.translate(st.x,st.y);ctx.scale(st.flip?-scale:scale,scale);
 if(st.rot)ctx.rotate(st.rot);
 const foot=id>=5001?[30,30,44,33,27,32,21,29,51,55,47,48][id-5001]:14;ctx.translate(0,foot-14);if(!st.noShadow){ctx.fillStyle='rgba(49,25,16,.18)';ctx.beginPath();ctx.ellipse(0,-foot+8,cv.width*.41,15,0,0,2*Math.PI);ctx.fill()}
 ctx.translate(-cv.width/2,-cv.height);ctx.drawImage(cv,0,0);
 if(st.talking){
 const [open,width,round]=st.mouth||P.KIT.MOUTH[st.vis||P.procViseme(st.lt||0,1)]||[0,.45,0];
 if(open>.055){
 ctx.translate(mx,my);ctx.rotate(.085);
 const rx=mw*(.35+width*.22-round*.16),ry=mw*(.05+open*.5);
 ctx.fillStyle='#561c20';ctx.beginPath();ctx.ellipse(0,1,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.clip();
 ctx.fillStyle='#fff3df';ctx.fillRect(-rx,1-ry,2*rx,ry*.51);
 ctx.fillStyle='#ea7771';ctx.beginPath();ctx.ellipse(0,ry,rx*.72,ry*.44,0,0,Math.PI*2);ctx.fill()
 }
 }
 ctx.restore();
 };
 const villageArt=window.SVSStoryArt;
 villageArt.ready.then(()=>villageArt.loaded=true).catch(()=>{});
 const roles9=[
 ['सेनापति',27,4,0,398,243,178,29],['राजमाता',28,4,398,386,616,184,30],['जासूस',17,4,784,354,974,179,30],['वनरक्षक',62,4,1138,398,1368,161,27],
 ['छात्र',21,5,0,345,193,196,43],['गायिका',45,5,345,448,546,158,40],['दूधवाला',5,5,730,450,976,150,37],['चित्रकार',49,5,1180,356,1367,175,40],
 ['तांत्रिक',16,6,0,395,208,179,22],['वनदेवी',77,6,395,365,625,198,26],['सूर्यदेव',75,6,760,405,1009,173,27],['साध्वी',31,6,1165,371,1379,210,27]];
 const names9=[...villageArt.people.map(a=>a.name),...roles9.map(a=>a[0])];
 const groups9={
 'राजदरबार':[26,27,14,15,54,55,16,28,42,43],
 'गाँव और परिवार':[6,2,10,11,0,1,3,4,5,8,12,13,19,21,22,23,24,32,38,39,40,60],
 'रहस्य और भक्ति':[20,29,17,31,44,45,46,47,48,49,62,63,64,65],
 'शहर और कामकाज':[7,9,18,25,30,33,34,35,36,37,41,50,51,52,53,56,57,58,59,61]
 };
 const list9=Object.values(groups9).flat();
 function actor9(i,moving=false){
 const name=names9[i];
 let rig;
 if(i===26||i===27)rig=StoryVideo.village(2001+i-26,C,P).rig;
 else if(i>=54){rig=C.human(roles9[i-54][1]*40).rig;rig.acc.royalArt=5001+i-54}
 else {rig=structuredClone(villageArt.people[i].rig);delete rig.gaonInk;rig.acc.storyInk=i}
 rig.style='desi2d';rig.villageId=6001+i;
 if(moving){delete rig.acc.storyInk;delete rig.acc.royalArt}
 return {rig,name,label:name+(moving?' चल':'')}
 }
 function ready9(rig){
 return rig.acc?.royalArt?illustration(rig.acc.royalArt):Number.isInteger(rig.acc?.storyInk)?villageArt.ready:Promise.resolve()
 }
 function gallery(){
 const panel=document.createElement('details');
 panel.style.cssText='margin:14px 0;padding:12px;border:1px solid #5886a1;border-radius:14px;background:#102136;color:white';
 panel.innerHTML=`<summary style="font-weight:700;cursor:pointer">देसी 2D • ${list9.length} अलग-अलग किरदार</summary>
 <div style="display:grid;gap:8px;margin:12px 0;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))">
 <label>श्रेणी<select style="width:100%"><option>सभी</option></select></label>
 <label>नाम से खोजें<input type="search" placeholder="जैसे किसान" style="width:100%"></label>
 <label>रूप<select style="width:100%"><option value="art">मूल चित्र</option><option value="walk">चाल • पपेट</option><option value="wave">हाथ हिलाना • पपेट</option><option value="explain">समझाना • पपेट</option></select></label></div>
 <small>मूल चित्र संवाद में बोलते हैं। शरीर की गति के लिए पपेट चुनें।</small>
 <p role="status"></p>
 <div class="unique9" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(154px,100%),1fr));gap:10px"></div>
 <div style="display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:12px"><button type="button">‹ पिछला</button><span></span><button type="button">अगला ›</button></div>`;
 el('story-local').prepend(panel);
 const [group,pose]=panel.querySelectorAll('select'),search=panel.querySelector('input'),grid=panel.querySelector('.unique9'),[prev,next]=panel.querySelectorAll('button'),status=panel.querySelector('p');
 Object.keys(groups9).forEach(k=>group.add(new Option(k,k)));
 let page=0;
 function show(){
 const moving=pose.value!=='art';
 const pool=groups9[group.value]||list9,q=search.value.trim().normalize(),exact=pool.find(i=>names9[i].normalize()===q);
 const ids=exact!==undefined?[exact]:(groups9[group.value]||list9).filter(i=>names9[i].normalize().includes(search.value.trim().normalize()));
 const pages=Math.ceil(ids.length/10);
 grid.replaceChildren();prev.disabled=!page;next.disabled=page+1>=pages;
 status.textContent=ids.length?((page*10+1)+'–'+Math.min(page*10+10,ids.length)+' / '+ids.length+' किरदार'):'कोई किरदार नहीं मिला। श्रेणी या नाम बदलें।';
 panel.querySelector('span').textContent=pages?(page+1)+' / '+pages:'';
 for(const i of ids.slice(page*10,page*10+10)){
 const a=actor9(i,moving),card=document.createElement('div'),cv=document.createElement('canvas');
 card.style.cssText='min-width:0;background:#233951;text-align:center;border-radius:12px;padding:6px';
 cv.width=720;cv.height=1200;cv.style.cssText='width:100%;display:block;border-radius:8px;background:radial-gradient(ellipse at center,#fffcf1,#ffe8c9);margin-bottom:6px';
 cv.title=a.name;const title=document.createElement('strong');title.textContent=a.name;
 card.append(cv,title,document.createElement('br'));grid.append(card);
 function button(label,fn){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;b.style.cssText='margin:3px 1px;max-width:100%;font-size:13px;padding:7px';card.append(b)
 }
 function download(green){
 const pic=green?document.createElement('canvas'):cv;
 if(green){pic.width=cv.width;pic.height=cv.height;const ctx=pic.getContext('2d');ctx.fillStyle='#00ff00';ctx.fillRect(0,0,pic.width,pic.height);ctx.drawImage(cv,0,0)}
 const link=document.createElement('a');link.href=pic.toDataURL();link.download=a.label+(green?'-green':'')+'.png';link.click()
 }
 ready9(a.rig).then(()=>{
 if(!card.isConnected)return;
 const frame=moving?P.frame(a.rig,'full',720,1200,'desi2d'):{x:360,y:1152,h:1090,noShadow:true};
 P.draw(cv.getContext('2d'),a.rig,{...frame,style:'desi2d',action:moving?pose.value:'idle',lt:.42,expr:'happy',yaw:32});
 button('संवाद जोड़ें',()=>{
 const text=input.value.trimEnd()+(input.value.trim()?'\n':'')+a.label+': ';
 if(text.length>12000){status.textContent='कहानी की सीमा पूरी हुई।';return}
 input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();input.setSelectionRange(text.length,text.length);input.scrollTop=input.scrollHeight;
 });
 button('पारदर्शी PNG',()=>download(false));button('हरा PNG',()=>download(true));
 }).catch(()=>{if(card.isConnected){cv.remove();button('फिर खोलें',show)}})
 }
 }
 search.oninput=group.onchange=()=>{page=0;show()};pose.onchange=show;
 prev.onclick=()=>{page--;show();group.scrollIntoView({block:'center'})};next.onclick=()=>{page++;show();group.scrollIntoView({block:'center'})};
 panel.ontoggle=()=>{if(panel.open&&!grid.childElementCount)show()};
 if(new URLSearchParams(location.search).get('cast')==='unique'){panel.open=true;requestAnimationFrame(()=>panel.scrollIntoView({block:'center'}))}
 }
 gallery();

 const buttons=[el('story-edit'),el('story-mp4')];
 let pending=null,busy=false;
 const demo="दृश्य 1: जंगल\nशेरू शेर: [बाएँ लगातार चलें] मैंने दोनों बीज उबाल दिए थे। उनसे फूल कैसे खिलता?\n\nदृश्य 2: गाँव\nदीपू जुगनू: मुझे माफ़ कर दो, तारा। मैंने बीज बदल दिया था।\nतारा चुहिया: [दाएँ हाथ में फूल] चलो, अब इस फूल की देखभाल हम दोनों करेंगे।";
 const useDemo=()=>!audio.files.length&&input.value.trim()===demo;
 el('story-voice-demo').onclick=()=>{
  if((input.value.trim()||audio.files.length)&&!confirm('मौजूदा पाठ और चुनी हुई रिकॉर्डिंग की जगह नमूना रखें?'))return;
  input.value=demo;audio.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
 };
 async function demoTrack(){
  const response=await fetch('chiku-take-v1.json');
  if(!response.ok)throw Error('नमूने की आवाज़ लोड नहीं हुई।');
  const pack=await response.json(),Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const ctx=new Offline(1,1,24000),samples=new Float32Array(15*24000);
  for(const l of pack.chiku.scenes[0].lines){
   const bytes=Uint8Array.from(atob(pack.assets[l.audioId].data),x=>x.charCodeAt(0));
   const clip=await ctx.decodeAudioData(bytes.buffer);
   samples.set(SVSLip.mono(clip).subarray(0,Math.round(l.dur*24000)),Math.round(l.start*24000));
  }
  return {demoIds:pack.chiku.scenes[0].lines.map(l=>l.audioId),sampleRate:24000,numberOfChannels:1,getChannelData:()=>samples};
 }
 function summary(){
  if(busy)return;
  try{
   const blocks=StoryVideo.plan(input.value),lines=blocks.flatMap(s=>s.rows);
   note.textContent=blocks.length+' सीन · '+lines.length+' पंक्तियाँ · '+new Set(lines.map(l=>l.name).filter(Boolean)).size+' वक्ता · '+(audio.files.length?'अपनी रिकॉर्डिंग':useDemo()?'नमूने की हिंदी आवाज़':'केवल कैप्शन');
  }catch(e){note.textContent=e.message}
 }
 input.addEventListener('input',summary);
 audio.addEventListener('change',summary);
 el('work-examples').addEventListener('click',summary);
 el('story-demo').onclick=()=>{
  if((input.value.trim()||audio.files.length)&&!confirm('पाठ और रिकॉर्डिंग की जगह नमूना रखें?'))return;
  input.value='दृश्य 1: जंगल\nएक किसान जंगल में चल रहा था।\nकिसान: अरे, यह घड़ा किसका है?\n\nदृश्य 2: गाँव\nदादी: बेटा, इसमें चिड़ियों के लिए पानी भर दो।\nकिसान: वाह! आज से मैं रोज़ पानी रखूँगा।';
  audio.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
 };
 const box=document.createElement('section');
 box.style.cssText='margin-top:16px;border-top:1px solid #54718c;padding-top:14px;overflow-wrap:anywhere';
 box.innerHTML='<b>कई वीडियो बनाएँ</b><p>ऊपर नाम, कहानी, आकार और आवाज़ चुनकर सूची में जोड़ें। अगली कहानी के लिए फ़ॉर्म खाली हो जाएगा। या कई TXT फ़ाइलें चुनें।</p><button type="button">सूची में जोड़ें</button> <label>कहानियाँ लाएँ (.txt)<input type="file" multiple accept=".txt" style="width:100%"></label><small>सूची इसी टैब में है। पेज बंद करने से पहले प्रोजेक्ट सेव करें। बिना आवाज़ वाले ड्राफ़्ट में कैप्शन होंगे। हर वीडियो का MP4 उसके एडिटर से निकालें।</small><ol style="padding-left:22px"></ol><button type="button" class="primary">सभी प्रोजेक्ट सेव करें</button> <button type="button" hidden>इस कहानी के बाद रोकें</button><p role="status"></p>';
 el('story-local').append(box);
 const [add,run,stop]=box.querySelectorAll('button'),files=box.querySelector('input'),list=box.querySelector('ol'),status=box.lastElementChild;
 const jobs=[];
 let running=false,halt=false;
 function draw(){
  list.replaceChildren();
  for(const job of jobs){
   const row=document.createElement('li');
   row.style.margin='12px 0';
   row.textContent=job.title+' · '+job.count+' सीन · '+job.ratio+' · '+(job.track||job.file?.name||(job.demo?'नमूना':'कैप्शन'))+' · '+(job.error||job.state||'बाकी')+' ';
   if(job.id){
    const link=document.createElement('a');link.href='#p/'+job.id+'/editor';link.textContent='एडिटर खोलें';link.style.color='#82e7ff';row.append(link);
   }
   if(!busy){
    const remove=document.createElement('button');remove.type='button';remove.textContent='सूची से हटाएँ';
    remove.onclick=()=>{if(!job.id&&!confirm('यह कहानी अभी सेव नहीं हुई। सूची से हटाएँ?'))return;jobs.splice(jobs.indexOf(job),1);draw()};row.append(remove);
   }
   list.append(row);
  }
  run.disabled=busy||!jobs.some(j=>!j.id);files.disabled=add.disabled=busy;
  stop.hidden=!running;stop.disabled=halt;
 }
 function enqueue(raw,title,file,demo){
  raw=raw.trim();
  if(!raw||raw.length>12000)throw Error('1 से 12,000 अक्षर लिखें।');
  if(file&&file.size>48*1024*1024)throw Error('रिकॉर्डिंग 48 MB तक रखें।');
  const count=StoryVideo.plan(raw).length;
  if(!count)throw Error('संवाद जोड़ें।');
  jobs.push({raw,title:title.trim()||raw.slice(0,36),file,demo,count,ratio:el('work-size').value,bg:el('work-bg').value});
 }
 add.onclick=()=>{
  if(busy)return;
  try{
   enqueue(input.value,el('work-name').value,audio.files[0],useDemo());
   input.value=audio.value=el('work-name').value='';
   input.dispatchEvent(new Event('input',{bubbles:true}));status.textContent='सूची में जोड़ा।';draw();
  }catch(e){status.textContent=e.message}
 };
 files.onchange=async()=>{
  if(busy)return;
  busy=true;draw();const errors=[];
  try{
   for(const f of Array.from(files.files)){
    try{
     if(f.size>48000)throw Error('फ़ाइल बड़ी है।');
     enqueue(await f.text(),f.name.replace(/\.txt$/i,''),null,false);
    }catch(e){errors.push(f.name+' • '+e.message)}
   }
  }finally{files.value='';busy=false;status.textContent=errors.join(' | ')||'कहानियाँ जोड़ी गईं।';draw()}
 };
 stop.onclick=()=>{halt=true;stop.disabled=true};
 run.onclick=async()=>{
  if(busy)return;
  busy=running=true;halt=false;buttons.forEach(b=>b.disabled=true);
  try{
   for(const j of jobs){
    if(halt)break;
    if(j.id)continue;
    j.error='';j.state='बन रहा है';draw();
    try{
     j.id=await saveStory(j,status);
     j.state='सेव हुआ';j.raw='';j.track=j.file?.name;j.file=null;
    }catch(e){j.error=e.message||'फिर प्रयास करें';j.state=''}
   }
  }finally{
   running=busy=false;buttons.forEach(b=>b.disabled=false);draw();
   const left=jobs.filter(j=>!j.id).length;
   status.textContent=(jobs.length-left)+' प्रोजेक्ट सेव हुए। '+(left?left+' बाकी। दोबारा सेव करने पर केवल बाकी कहानियाँ बनेंगी।':'');
  }
 };
 draw();
 async function saveStory({raw,title,file,ratio,bg,demo},note,changed=()=>false){
   let buf;
   if(demo){note.textContent='नमूने की आवाज़ तैयार हो रही है…';buf=await demoTrack()}
   if(file){
    if(file.size>48*1024*1024)throw Error('रिकॉर्डिंग को 48 MB तक के हिस्से में दें।');
    note.textContent='आवाज़ में ठहराव खोज रहे हैं…';
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Offline)throw Error('यह ब्राउज़र रिकॉर्डिंग नहीं खोल पा रहा।');
    try{buf=await new Offline(1,1,24000).decodeAudioData(await file.arrayBuffer())}
    catch{throw Error('आवाज़ नहीं खुली। MP3 या WAV आज़माएँ।')}
   }
   const S=SVSStore,id=S.uid();
   const {doc,assets}=StoryVideo.build(raw,ratio,bg,buf,{uid:S.uid,P:SVSPuppet,R:SVSRender,A:SVSAuto,B:SVSBg,L:SVSLip,role:n=>{
 const match=n.match(/ (\d{4})$/);
 if(match&&+match[1]>=1&&+match[1]<=4000){
 const c=StoryVideo.village(+match[1],C,P);if(c.label===n)return c
 if(royalID(+match[1])&&n===c.name+' चल '+c.code){delete c.rig.acc.royalArt;return c}
 }
 const idx=names9.indexOf(n.replace(/ चल$/,''));if(idx>=0)return actor9(idx,n.endsWith(' चल'));
 return C.roleByName(n)
}});
   note.textContent='सीन और पात्र तैयार हो रहे हैं…';
   await Promise.all(doc.cast.map(c=>ready9(c.rig)));
   for(const c of doc.cast)if(['sheru_v1','tara_v1','kesar_v1','moti_v1'].includes(c.rig.preset))await SVSKesar.load(c.rig.preset);
   if(changed())throw Error('कहानी बदली है। फिर बनाएँ।');
   const p={id,title,type:'cartoon',ratio,minutes:SVSRender.projectLength(doc)/60,charStyle:doc.charStyle,idea:raw,created:new Date().toISOString(),status:'ड्राफ़्ट',step:'editor',script:null,seed:{kind:'story',bg}};
   await S.installSample(id,doc,assets);
   putP(p);
   return id;
 }
 async function create(exportNow){
  if(busy)return;
  const raw=input.value.trim(),file=audio.files[0],ratio=el('work-size').value,bg=el('work-bg').value,route=location.hash;
  const title=el('work-name').value.trim()||'मेरी कहानी '+(load().length+1);
  if(!raw){input.focus();return summary()}
  if(raw.length>12000){note.textContent='12,000 अक्षरों तक का हिस्सा चुनें।';return}
  busy=true;draw();buttons.forEach(b=>b.disabled=true);
  try{
   const id=await saveStory({raw,title,file,ratio,bg,demo:useDemo()},note,()=>route!==location.hash||input.value.trim()!==raw||audio.files[0]!==file);
   note.textContent='अलग प्रोजेक्ट सेव हुआ।';
   if(route!==location.hash)return;
   pending={id,exportNow};go('p/'+id+'/editor');
  }catch(e){note.textContent='वीडियो नहीं बना। '+e.message}
  finally{busy=false;draw();buttons.forEach(b=>b.disabled=false)}
 }
 buttons[0].onclick=()=>create(false);
 buttons[1].onclick=()=>create(true);
 document.addEventListener('movie-open',e=>{
  if(!pending||e.detail!==pending.id||Editor.projectId!==pending.id)return;
  const {exportNow}=pending;pending=null;
  if(!exportNow)return;
  const btn=el('filmLocal');
  btn.closest('details').open=true;el('filmRes').value='720';el('filmFPS').value='25';
  el('filmDesk').scrollIntoView({block:'start'});
  if(window.MediaRecorder?.isTypeSupported('video/mp4')&&HTMLCanvasElement.prototype.captureStream)btn.click();
  else el('filmNote').textContent='कहानी सेव है। यहाँ MP4 रिकॉर्डिंग उपलब्ध नहीं है। PC जॉब या डाउनलोड पैनल से WebM चुनें।';
 });
})();
