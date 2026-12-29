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
// Only rewrite stage directions at the start of a speaker's line.
// Leave quoted speech, hand cues, duration and punctuation intact.
function setPace(raw,pace){
 if(!['धीरे','सामान्य','तेज़'].includes(pace))throw Error('चाल चुनें।');
 return raw.replace(/^([ \t]*[\p{L}\p{M}][\p{L}\p{M} .०-९0-9_-]{0,39}[:：][ \t]*(?:\[(?:दाएँ|दाएं|बाएँ|बाएं)\s+हाथ में [^\]\n]+\][ \t]*)*\[(?:दाएँ|दाएं|बाएँ|बाएं)\s+)(?:(?:धीरे|सामान्य|तेज़|तेज)\s+)?((?:लगातार|[०-९0-9]+(?:[.][०-९0-9]+)?\s+सेकंड)\s+चलें\])/gmu,
  (_,prefix,end)=>prefix+pace+' '+end);
}
function sameScript(raw,original){
 try{
  const spoken=value=>plan(value).map(scene=>scene.rows.map(r=>[r.name,r.text]));
  return JSON.stringify(spoken(raw))===JSON.stringify(spoken(original));
 }catch{return false}
}
function directions(text){
 const stage={};
 while(true){
  const m=text.match(/^\s*\[(दाएँ|दाएं|बाएँ|बाएं)\s+((?:(?:(धीरे|सामान्य|तेज़|तेज)\s+)?(?:लगातार|[०-९0-9]+(?:[.][०-९0-9]+)?\s+सेकंड)\s+)?चलें|हाथ में ([^\]]+))\]\s*/u);
  if(!m)break;
  const side=m[1].startsWith('द')?'R':'L';
  if(!m[4]){
   stage.walk=side;
   if(m[2]!=='चलें'){
    if(m[3])stage.pace=m[3]==='तेज'?'तेज़':m[3];
    const n=m[2].split(/\s+/)[m[3]?1:0].replace(/[०-९]/g,v=>String(v.charCodeAt(0)-2406));
    stage.follow=n==='लगातार'?'full':Number(n);
    if(stage.follow!=='full'&&!(stage.follow>=1))throw Error('कम से कम एक सेकंड की चाल चुनें।');
   }
  }
  else{
   const item=props.get(m[4].trim());
   if(!item)throw Error('हाथ की वस्तु उपलब्ध नहीं है • '+m[4]);
   stage[side]=item;
  }
  text=text.slice(m[0].length);
 }
 return {stage,text};
}
function stageActor(x,stage,ratio,count,rig,P){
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
  const scale=aspect<1?.34:.455;
  // Match volume.plant's stride lengths. Keep the same beat count on
  // narrower canvases and preserve the old reach for long speeches.
  const planted=['sheru_v1','tara_v1','moti_v1','kesar_v1'].includes(rig.preset);
  // The foot solver divides travel by the projected model height.
  // Include that factor here too, or smaller rigs take extra steps.
  const height=planted?P.box(rig).h:1;
  const period=stage.pace==='धीरे'?.55:stage.pace==='तेज़'?.32:planted?.42:.39;
  const edge=Math.min(.19,end*.18);
  const steps=Math.max(2,Math.round((end-edge)/period));
  const choices=planted?[['long',13.5,56],['normal',9.2,49],['short',6.8,49]]:
    [aspect<1?['short',6.8,49]:['normal',9.2,49]];
  const distance=([,unit,angle])=>steps*height*scale*Math.sin(angle*Math.PI/180)*unit/(105*aspect);
  const choice=choices.find(m=>distance(m)<=.64)||choices[choices.length-1];
  const [style,,yaw]=choice,dist=distance(choice);
  if(dist>.64)throw Error('इस फ़्रेम में चलने की जगह कम है। कम सेकंड चुनें या नया सीन बनाएँ।');
  const start=.5-dir*dist/2;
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
   const motion11=cast.find(c=>c.id===x.castId)?.rig?.acc?.pose11;
   if(motion11){x.action=motion11;x.autoGesture=false;if(motion11==='walk'){
    const k=x.keys[0],step=Math.min(.18,.52/people.length,x.flip?.9-k.x:k.x-.1);
    x.keys=[{...k,t:0,x:k.x+(x.flip?1:-1)*step},{...k,t:x.dur}]
   }}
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
   stageActor(x,stage,ratio,people.length,rig,P);
  }
  if(timed&&lines.length===2&&lines[1].castId!==lines[0].castId&&lines[1].castId){
   lines[0].reaction={actor:lines[1].castId,at:.55,duration:1.4,mood:'thinking'};
  }
  sc.cam=lines.some(l=>l.castId)&&people.length>1?{mode:'dialogue',zoom:1.24}:{mode:'in',zoom:1.09};
  const portrait=ratio==='9:16';
  if(portrait){
   if(buf)sc.captionStyle={phrases:true};
   // Only restage newly generated stationary layers. Authored motion keeps its path.
   const fixed=people.length&&people.length<=2&&people.every(l=>l.keys.length===1&&l.action==='idle'&&models.has(l.name)&&l.name!=='गोलू हाथी');
   if(fixed){
    people.forEach((l,i)=>{
     const wings=cast.find(c=>c.id===l.castId)?.rig.preset==='deepu_v1';
     const size=people.length===1?.52:.332;
     Object.assign(l.keys[0],{x:people.length===1?.5:i?.75:.25,y:.689,s:wings?size*.86:size});
    });
    if(people.length===2&&lines.some(l=>l.castId))sc.cam={mode:'dialogue',portrait:true,zoom:2.1};
    else sc.cam={mode:'in',zoom:1.055};
   }
  }
  if(timed&&(ratio==='16:9'||portrait)){
   const shot=(t,x,y,s,curve='smooth')=>({t,x,y,s,curve});
   if(!portrait&&people.length===1&&lines.length===1&&!people[0].walkDialogue){
    for(const key of people[0].keys)key.y=.796;
    sc.cam={mode:'track',keys:[shot(0,.5,.5,1,'hold'),shot(2.3,.5,.548,1.67),shot(sc.dur,.5,.548,1.84)]};
   }
   if(people.length===2&&lines.length===2){
    const cut=lines[1].start;
    if(!portrait)sc.cam={mode:'track',keys:[shot(0,.5,.5,1.08,'hold'),shot(1.36,.276,.632,1.86),shot(cut-.24,.276,.632,1.94,'hold'),shot(cut,.724,.632,1.86),shot(sc.dur,.724,.632,1.94)]};
    // Keep captions off the feet when both speakers stay in place.
    if(people.every(l=>l.keys.length===1&&l.keys[0].s===.62&&l.keys[0].y===.88)){
     people.forEach((l,i)=>Object.assign(l.keys[0],{x:i?.707:.293,y:.77}));
     sc.cam.keys=[shot(0,.5,.5,1.08,'hold'),shot(1.36,.297,.602,1.68),shot(cut-.24,.297,.602,1.74,'hold'),shot(cut,.703,.602,1.68),shot(sc.dur,.703,.602,1.74)];
    }
    const actor=people[1],line=lines[1];
    const motion=typeof module!=='undefined'&&module.exports?require('./motion.js'):root.SVSMotion;
    for(const side of ['R','L'])if(actor.grips?.[side]==='flower'){
     const word=R.wordTrack(line)?.find(x=>x.w.includes('फूल'));
     const duration=Math.min(line.dur,sc.dur-cut);
     const accent=word?(word.t+word.d*.38+(actor.lipOffset||0)/1000)/duration:.43;
     const pose=motion?.presentItem?.(actor,side,cut-actor.start,duration,accent);
     if(pose?.joints)actor.joints=pose.joints;
     const free=side==='R'?'L':'R';
     const together=R.wordTrack(line)?.findIndex(r=>/^दोनों/u.test(r.w));
     if(!actor.grips[free]&&together>=0&&['tara_v1','sheru_v1','moti_v1','kesar_v1'].includes(cast.find(c=>c.id===actor.castId)?.rig?.preset))
      R.markWord?.(line,together,free);
    }
   }
  }
  const walker=people.find(l=>l.walkDialogue);
  // Hold the question accent on the spoken word, independent of the scenery.
  if(timed&&walker&&lines.length===1&&lines[0].castId===walker.castId){
   const question=R.wordTrack(lines[0])?.findIndex(word=>/^कैसे(?:[?!।,]|$)/u.test(word.w));
   if(question>=0)R.markWord?.(lines[0],question,'nod');
  }
  if(walker)sc.cam={mode:'follow',target:walker.id,zoom:ratio==='9:16'?1.92:1.55,footLine:ratio==='9:16'?.697:.768};
  for(const actor of people)if(cast.find(c=>c.id===actor.castId)?.rig.villageId)actor.useRig=false;
  scenes.push(sc);
 }
 if(cast.some(c=>c.rig.villageId)){
 d.charStyle='desi2d';for(const sc of scenes)sc.charStyle='desi2d'
 }
 R.validateProjectDuration(d);return {doc:d,assets};
}
if(typeof module!=='undefined'){module.exports={build,plan,cuts,setPace,sameScript,village};return}
root.StoryVideo={build,plan,cuts,setPace,sameScript,village,extraRoles,villageRoles};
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
 const pose11=spec?.acc?.pose11;
 if(pose11&&!st.posePass11){
  const t=st.lt||0,walk=pose11==='walk',wave=pose11==='wave',phase=t*(walk?8:wave?8.4:4.5),beat=Math.sin(phase);
  const lift=walk?Math.abs(beat)*.016:0,tilt=walk?.021*beat:wave?-.025+.018*beat:.038*Math.sin(phase);
  ctx.save();ctx.translate(st.x,st.y);ctx.rotate(tilt*(st.flip?-1:1));ctx.translate(-st.x,-st.y);
  try{return P.draw(ctx,spec,{...st,posePass11:true,h:st.h*(1+lift),action:pose11})}finally{ctx.restore()}
 }
 const uid10=spec?.acc?.original10;
 if(uid10){const o=originals[uid10-66],im=images10.get(o.file);
 if(im?.naturalWidth){drawArt10(ctx,o,im,st);return}
 fetchArt10(uid10).catch(()=>{});return}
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
 // Original cast • [full name, female, x, y, width, height, mouth x, mouth y]
 const library10=[["हुनरमंद","50ef0b19",[["अंश वर्मा",0,32,35,159,266,84,52],["अमर शर्मा",0,260,35,151,266,66,51],["आशा चौधरी",1,493,40,134,261,57,48],["विशाल पाल",0,707,35,153,266,63,42],["कमल दास",0,943,33,129,268,56,50],["किरण शेखर",1,1151,50,161,251,64,47],["जतिन द्विवेदी",0,23,349,178,256,91,46],["ज्योति सैनी",1,263,353,146,252,51,45],["तरुण कपूर",0,482,347,156,258,70,45],["वैदेही शुक्ला",1,716,345,136,260,72,55],["राजन नायक",0,925,353,165,252,87,48],["तेजस सिंह",0,1140,343,183,262,78,51],["माधव राय",0,44,640,136,269,62,51],["दीपक चौधरी",0,238,652,195,257,93,52],["विनय शेखर",0,486,640,147,269,83,54],["मनोज सैनी",0,689,644,190,265,86,46],["राघव शुक्ला",0,937,652,141,257,62,47],["रवि मेहरा",0,1155,642,154,267,68,52],["केशव गुप्ता",0,29,951,166,262,60,44],["मोहित आनंद",0,243,952,185,261,73,43],["शिवानी मेहरा",1,487,949,145,264,47,52],["शेखर राणा",0,694,967,179,246,71,48],["अभय तिवारी",0,931,957,153,256,77,42],["आरव सेन",0,1142,952,180,261,83,49],["अजीत सिन्हा",0,33,1248,157,269,72,53],["गौरी गुप्ता",1,274,1245,124,272,54,46],["निशांत मिश्रा",0,483,1260,154,257,58,54],["निखिल कुमार",0,684,1255,199,262,115,50],["रमेश जोशी",0,933,1253,150,264,63,46],["हेमंत पाटिल",0,1129,1249,205,268,92,50]]],["वनलोक","8d925c4d",[["समीर पटेल",0,41,38,141,263,73,55],["अनन्या आनंद",1,269,63,134,238,56,44],["नीरज जैन",0,496,43,127,258,62,47],["रितिका राणा",1,720,34,127,267,55,60],["गरिमा तिवारी",1,925,57,165,244,99,47],["हर्ष रावत",0,1161,33,142,268,62,51],["सुमित मल्होत्रा",0,58,350,108,255,50,46],["आरती सेन",1,267,348,137,257,69,49],["प्रीति सिन्हा",1,496,342,128,263,61,54],["मधु मिश्रा",1,723,354,121,251,72,46],["आकाश चौहान",0,931,354,154,251,67,46],["जीत भट्ट",0,1155,347,153,258,77,52],["करण वर्मा",0,38,641,147,268,66,50],["मीना कुमार",1,263,665,146,244,65,47],["नीरा जोशी",1,484,644,152,265,82,49],["तारा पाटिल",1,703,665,161,244,85,46],["विवेक शर्मा",0,932,642,152,267,74,58],["गीतिका पटेल",1,1154,644,155,265,86,50],["रश्मि जैन",1,30,963,163,250,79,51],["उषा रावत",1,272,954,127,259,57,53],["राजीव पाल",0,494,953,131,260,72,50],["नरेश दास",0,707,959,154,254,84,53],["रीना मल्होत्रा",1,930,964,156,249,86,49],["नमन द्विवेदी",0,1153,958,158,255,74,50],["गौतम कपूर",0,29,1262,165,255,70,48],["मीरा चौहान",1,284,1260,103,257,49,48],["नितिन नायक",0,485,1253,149,264,64,48],["हरीश सिंह",0,724,1254,120,263,55,51],["लता भट्ट",1,946,1252,124,265,59,49],["अंजलि वर्मा",1,1146,1260,172,257,69,48]]],["नगरसेवा","687300cc",[["दीपेश राय",0,61,27,102,274,45,63],["राधिका शर्मा",1,263,41,145,260,62,50],["पवन चौधरी",0,491,29,138,272,67,49],["सौम्या पाल",1,728,30,111,271,52,54],["अशोक शेखर",0,932,28,152,273,73,47],["रूपा दास",1,1175,31,113,270,47,47],["आदित्य सैनी",0,41,336,141,269,68,52],["सपना द्विवेदी",1,274,334,123,271,57,49],["वसंत शुक्ला",0,497,334,125,271,69,51],["आशीष मेहरा",0,708,335,151,270,85,52],["सोनल कपूर",1,931,339,154,266,60,48],["देवेश गुप्ता",0,1150,332,163,273,58,52],["सागर आनंद",0,34,641,155,268,71,52],["सुनीता नायक",1,274,641,124,268,68,50],["अर्जुन राणा",0,483,638,153,271,81,50],["दिव्या सिंह",1,730,653,107,256,56,49],["सूरज तिवारी",0,946,640,123,269,55,50],["वाणी राय",1,1156,645,151,264,62,49],["भरत सेन",0,47,942,130,271,62,51],["नवल सिन्हा",0,264,942,143,271,74,51],["कुसुम चौधरी",1,488,952,144,261,61,50],["सुरेश मिश्रा",0,729,943,109,270,43,46],["वीर कुमार",0,931,943,153,270,84,55],["अदिति शेखर",1,1161,951,142,262,63,51],["निशा सैनी",1,50,1246,124,271,59,47],["रोशन जोशी",0,263,1247,145,270,72,55],["अनिल पाटिल",0,483,1247,154,270,67,48],["सोनाली शुक्ला",1,707,1256,154,261,54,49],["अमन पटेल",0,942,1251,132,266,45,49],["हरि जैन",0,1147,1247,170,270,65,50]]],["सागरयात्री","41d6f444",[["चिराग रावत",0,42,25,140,276,70,55],["कविता मेहरा",1,282,28,108,273,53,53],["रोहित मल्होत्रा",0,489,29,142,272,74,53],["उदय चौहान",0,710,41,148,260,71,53],["रिया गुप्ता",1,929,34,157,267,73,50],["विक्रम भट्ट",0,1156,29,151,272,57,52],["यश वर्मा",0,32,338,160,267,96,56],["आर्या आनंद",1,256,356,159,249,81,45],["वरुण शर्मा",0,503,350,114,255,58,46],["रेखा राणा",1,728,346,111,259,51,47],["धीरज पाल",0,929,339,158,266,75,52],["दर्पण दास",0,1164,339,136,266,75,54],["साधना तिवारी",1,37,649,150,260,58,48],["चंदन द्विवेदी",0,243,652,185,257,105,52],["विश्वजीत कपूर",0,487,649,146,260,70,49],["आर्यन नायक",0,737,647,93,262,40,52],["सुनैना सेन",1,945,649,126,260,58,50],["भास्कर सिंह",0,1151,651,162,258,79,46],["सौरभ राय",0,34,952,155,261,70,53],["प्रशांत चौधरी",0,261,945,149,268,94,55],["अनुपमा सिन्हा",1,476,957,167,256,87,50],["तपन शेखर",0,721,948,126,265,58,54],["ममता मिश्रा",1,939,948,138,265,55,50],["रंजन सैनी",0,1159,941,146,272,55,52],["मीनाक्षी कुमार",1,14,1256,196,261,79,51],["धनराज शुक्ला",0,260,1255,152,262,64,54],["शिवम मेहरा",0,497,1264,126,253,53,50],["राधा जोशी",1,717,1260,134,257,56,48],["गिरिश गुप्ता",0,922,1252,172,265,87,54],["भुवन आनंद",0,1157,1250,149,267,60,51]]],["हिमालय","0e47a3d6",[["गोविंद राणा",0,33,30,157,271,86,57],["दीया पाटिल",1,264,43,143,258,99,50],["मनन तिवारी",0,480,32,159,269,78,49],["प्रवीण सेन",0,704,54,159,247,106,53],["संगीता पटेल",1,935,39,146,262,74,49],["नंदन सिन्हा",0,1147,39,169,262,79,49],["शीतल जैन",1,49,345,125,260,72,50],["वंदना रावत",1,248,349,175,256,95,50],["सत्यम मिश्रा",0,476,337,168,268,78,49],["सुमन मल्होत्रा",1,710,340,148,265,83,48],["शरद कुमार",0,950,340,116,265,52,45],["दिवाकर जोशी",0,1158,342,148,263,71,48],["सुनील पाटिल",0,16,639,192,270,80,47],["काजल चौहान",1,256,643,159,266,55,48],["कुणाल पटेल",0,484,637,151,272,81,52],["नैना भट्ट",1,720,643,127,266,76,54],["हर्षित जैन",0,928,640,160,269,82,48],["श्याम रावत",0,1153,636,158,273,73,54],["गौरव मल्होत्रा",0,55,952,113,261,54,44],["सीमा वर्मा",1,253,948,165,265,85,50],["दक्ष चौहान",0,488,952,143,261,89,51],["अजय भट्ट",0,703,947,161,266,79,53],["नीलम शर्मा",1,928,948,160,265,80,43],["भावना पाल",1,1142,952,180,261,80,48],["संदीप वर्मा",0,19,1274,186,243,90,47],["काव्या दास",1,287,1250,97,267,49,49],["शौर्य शर्मा",0,477,1267,166,250,96,44],["कल्पना द्विवेदी",1,705,1252,158,265,56,49],["वर्षा कपूर",1,915,1255,185,262,87,54],["कार्तिक पाल",0,1142,1252,179,265,82,51]]],["जललोक","0793ab2d",[["रणवीर दास",0,25,32,174,269,93,50],["तन्वी नायक",1,270,34,132,267,76,50],["पायल सिंह",1,484,33,152,268,72,49],["सुहानी राय",1,713,45,141,256,76,49],["नंदिनी चौधरी",1,931,45,154,256,66,49],["सुशील द्विवेदी",0,1160,32,143,269,75,51],["स्वाति शेखर",1,35,343,154,262,61,49],["ध्रुव कपूर",0,254,341,163,264,74,49],["यामिनी सैनी",1,483,342,154,263,78,48],["रानी शुक्ला",1,711,341,146,264,86,49],["अद्विका मेहरा",1,936,346,144,259,71,50],["आलोक नायक",0,1135,336,193,269,84,47],["सुबोध सिंह",0,31,651,161,258,106,48],["संध्या गुप्ता",1,256,650,159,259,66,47],["अनूप राय",0,463,648,193,261,85,52],["ईशा आनंद",1,725,653,117,256,62,48],["कन्हैया चौधरी",0,929,672,158,237,88,49],["पल्लवी राणा",1,1149,645,165,264,88,49],["अनु तिवारी",1,41,957,141,256,68,51],["बलवीर शेखर",0,261,960,149,253,78,47],["श्रेया सेन",1,463,959,194,254,97,49],["माया सिन्हा",1,694,960,180,253,98,47],["हिमानी मिश्रा",1,937,956,142,257,56,38],["अर्पिता कुमार",1,1148,960,167,253,86,49],["रतन सैनी",0,32,1244,160,273,95,54],["चित्रा जोशी",1,262,1243,148,274,79,49],["शिल्पा पाटिल",1,487,1243,145,274,76,51],["सुरेंद्र शुक्ला",0,696,1255,175,262,80,52],["बिंदु पटेल",1,917,1245,182,272,80,51],["जयंत मेहरा",0,1141,1249,182,268,82,43]]],["विज्ञान","2e3f6f94",[["मयंक गुप्ता",0,41,42,142,259,80,50],["कामिनी जैन",1,273,37,126,264,47,49],["मंजरी रावत",1,504,36,111,265,57,52],["मानसी मल्होत्रा",1,711,35,146,266,84,46],["नवीन आनंद",0,929,35,157,266,83,50],["राकेश राणा",0,1163,34,138,267,57,43],["स्वरा चौहान",1,39,345,145,260,66,50],["टीना भट्ट",1,259,339,153,266,61,52],["अतुल तिवारी",0,486,341,147,264,62,49],["साक्षी वर्मा",1,685,345,198,260,68,46],["विकास सेन",0,934,346,147,259,71,46],["बृजेश सिन्हा",0,1170,338,123,267,59,47],["रूही शर्मा",1,37,642,150,267,61,52],["संजय मिश्रा",0,245,643,181,266,78,45],["महेश कुमार",0,488,641,143,268,66,48],["सविता पाल",1,706,646,155,263,69,53],["रघु जोशी",0,917,641,182,268,109,49],["रजनी दास",1,1156,641,151,268,64,49],["शंकर पाटिल",0,38,945,148,268,58,48],["सुनंदा द्विवेदी",1,258,946,155,267,71,50],["विजय पटेल",0,463,947,194,266,67,44],["शशांक जैन",0,710,945,148,268,66,52],["पिंकी कपूर",1,923,950,169,263,67,51],["साहिल रावत",0,1135,946,194,267,75,47],["संजीव मल्होत्रा",0,31,1252,161,265,61,50],["बेला नायक",1,251,1259,169,258,72,48],["आदर्श चौहान",0,481,1252,158,265,67,46],["सुरभि सिंह",1,716,1261,135,256,50,47],["राजेश भट्ट",0,921,1250,174,267,74,51],["सुधा राय",1,1152,1261,159,256,72,47]]],["दरबारी","fcfacb64",[["प्रतीक वर्मा",0,44,30,135,271,61,49],["सचिन शर्मा",0,266,27,139,274,70,52],["अक्षय पाल",0,484,51,151,250,57,44],["दीपा चौधरी",1,715,30,137,271,63,58],["कमला शेखर",1,921,47,173,254,79,50],["गगन दास",0,1177,30,109,271,51,56],["मृदुला सैनी",1,40,351,144,254,58,48],["वैभव द्विवेदी",0,275,340,121,265,63,49],["ऋषभ कपूर",0,488,344,144,261,45,47],["अनिता शुक्ला",1,705,351,157,254,52,51],["चेतन नायक",0,945,344,126,261,62,51],["जानकी मेहरा",1,1158,337,147,268,80,53],["आनंद सिंह",0,47,643,129,266,55,48],["नीलिमा गुप्ता",1,278,658,115,251,39,46],["उमेश राय",0,496,646,128,263,59,46],["जय चौधरी",0,712,645,144,264,70,46],["ललित शेखर",0,935,645,145,264,81,51],["प्रतिमा आनंद",1,1154,646,155,263,60,54],["संकल्प सैनी",0,32,948,159,265,46,45],["प्रीतम शुक्ला",0,256,951,159,262,78,47],["गुंजन राणा",1,495,953,129,260,45,51],["शुभम मेहरा",0,699,946,169,267,84,54],["अनमोल गुप्ता",0,931,952,154,261,71,51],["निहाल आनंद",0,1163,946,137,267,51,49],["मोहिनी तिवारी",1,40,1264,143,253,58,47],["दिशांत राणा",0,266,1261,140,256,61,47],["पराग तिवारी",0,474,1262,171,255,70,48],["पुलकित सेन",0,707,1258,153,259,82,48],["आराध्या सेन",1,936,1268,144,249,47,45],["निरंजन सिन्हा",0,1148,1250,167,267,82,46]]],["मरुभूमि","cf148e71",[["गोपाल मिश्रा",0,40,42,143,259,87,51],["अमृता सिन्हा",1,262,36,147,265,79,44],["नीरव कुमार",0,488,38,143,263,71,54],["प्रकाश जोशी",0,703,39,162,262,69,52],["अंश पाटिल",0,934,64,147,237,90,45],["शोभा मिश्रा",1,1157,52,150,249,68,46],["अमर पटेल",0,21,338,182,267,65,55],["विशाल जैन",0,252,354,167,251,101,48],["चंपा कुमार",1,475,361,169,244,76,45],["कमल रावत",0,700,358,168,247,71,44],["जतिन मल्होत्रा",0,924,344,167,261,94,48],["शांति जोशी",1,1157,362,150,243,70,46],["तरुण चौहान",0,32,648,160,261,63,54],["राजन भट्ट",0,255,650,162,259,88,50],["शुभ्रा पाटिल",1,484,649,152,260,77,51],["तेजस वर्मा",0,699,646,169,263,89,49],["माधव शर्मा",0,925,655,165,254,73,50],["दीपक पाल",0,1156,647,152,262,86,45],["विशाखा पटेल",1,28,963,167,250,82,46],["विनय दास",0,260,958,151,255,83,51],["वसुधा जैन",1,477,953,165,260,62,52],["मनोज द्विवेदी",0,701,953,166,260,88,53],["चारु रावत",1,923,963,169,250,84,49],["राघव कपूर",0,1143,960,177,253,97,52],["रवि नायक",0,34,1256,156,261,77,47],["तुलसी मल्होत्रा",1,260,1261,152,256,61,47],["केशव सिंह",0,485,1250,150,267,72,54],["मोहित राय",0,705,1257,157,260,68,47],["शेखर चौधरी",0,941,1272,133,245,63,48],["बबिता चौहान",1,1149,1264,166,253,86,45]]],["करतब","4c5d4f61",[["अभय शेखर",0,22,33,180,268,95,59],["ईरा भट्ट",1,264,34,143,267,76,63],["आरव सैनी",0,479,44,161,257,61,46],["अजीत शुक्ला",0,701,29,166,272,67,54],["मेघा वर्मा",1,913,88,189,213,108,41],["निशांत मेहरा",0,1151,51,161,250,78,56],["निखिल गुप्ता",0,28,333,167,272,72,60],["रोशनी शर्मा",1,248,340,176,265,73,54],["रमेश आनंद",0,500,334,119,271,59,54],["हेमंत राणा",0,710,336,147,269,49,56],["समीर तिवारी",0,919,339,177,266,89,53],["नीरज सेन",0,1140,356,183,249,78,45],["प्रिया पाल",1,21,663,182,246,85,48],["हर्ष सिन्हा",0,266,644,139,265,63,47],["सुमित मिश्रा",0,463,654,193,255,71,48],["आकाश कुमार",0,704,644,159,265,78,57],["जीत जोशी",0,919,644,178,265,91,54],["करण पाटिल",0,1135,637,193,272,123,51],["वसंतिका दास",1,34,963,155,250,64,48],["सुजाता द्विवेदी",1,263,952,146,261,89,52],["ललिता कपूर",1,465,956,190,257,88,53],["विवेक पटेल",0,716,944,136,269,48,50],["राजीव जैन",0,917,990,181,223,89,47],["आरोही नायक",1,1154,957,156,256,60,48],["नरेश रावत",0,31,1241,162,276,84,57],["कोमल सिंह",1,260,1243,152,274,74,44],["नमन मल्होत्रा",0,485,1245,150,272,73,52],["बिंदिया राय",1,701,1248,166,269,60,56],["गौतम चौहान",0,939,1244,137,273,61,49],["परी चौधरी",1,1132,1241,199,276,82,56]]],["खिलाड़ी","b3cd29f4",[["नितिन भट्ट",0,47,18,130,283,60,56],["तृप्ति शेखर",1,260,34,151,267,66,51],["हरीश वर्मा",0,497,14,126,287,61,59],["मधुरिमा सैनी",1,716,19,136,282,54,59],["दीपेश शर्मा",0,938,24,140,277,65,56],["रेवती शुक्ला",1,1171,45,122,256,55,48],["रंजना मेहरा",1,248,311,176,294,77,63],["पवन पाल",0,675,325,218,280,98,62],["अशोक दास",0,929,320,157,285,86,58],["पूनम गुप्ता",1,1154,340,155,265,74,53],["प्राची आनंद",1,52,618,120,291,51,59],["आदित्य द्विवेदी",0,279,615,114,294,59,63],["पुष्पा राणा",1,940,627,135,282,62,48],["वसंत कपूर",0,1153,636,157,273,89,56],["आशीष नायक",0,14,947,195,266,116,57],["संजना तिवारी",1,227,993,218,220,173,46],["देवेश सिंह",0,945,929,125,284,67,64],["जया सेन",1,1176,957,112,256,48,47],["सागर राय",0,934,1221,147,296,73,61],["नम्रता सिन्हा",1,1174,1241,116,276,64,54]]],["असुरलोक","6131a87b",[["अर्जुन चौधरी",0,16,39,191,262,98,43],["अनामिका मिश्रा",1,267,45,138,256,73,47],["सूरज शेखर",0,468,38,183,263,93,51],["भरत सैनी",0,704,36,160,265,85,53],["नवल शुक्ला",0,914,35,188,266,105,50],["पावनी कुमार",1,1136,41,191,260,101,50],["सुरेश मेहरा",0,30,348,163,257,65,41],["वीर गुप्ता",0,251,350,169,255,87,45],["विद्या जोशी",1,471,347,178,258,100,51],["रोशन आनंद",0,692,351,184,254,93,41],["चाँदनी पाटिल",1,918,352,179,253,86,39],["धरा पटेल",1,1142,341,179,264,79,50],["अनिल राणा",0,22,656,180,253,96,50],["आशा पाल",1,258,650,155,259,86,49],["अमन तिवारी",0,458,659,204,250,123,48],["किरण दास",1,703,645,162,264,83,51],["ज्योति द्विवेदी",1,916,667,184,242,97,41],["हरि सेन",0,1150,646,163,263,88,47],["चिराग सिन्हा",0,20,961,184,252,80,40],["वैदेही कपूर",1,259,955,153,258,80,47],["शिवानी नायक",1,473,955,174,258,88,50],["रोहित मिश्रा",0,711,956,145,257,70,49],["उदय कुमार",0,900,955,216,258,95,55],["गौरी सिंह",1,1140,956,184,257,95,40],["विक्रम जोशी",0,30,1247,164,270,80,47],["अनन्या राय",1,258,1249,155,268,69,49],["यश पाटिल",0,465,1253,190,264,85,44],["रितिका चौधरी",1,697,1247,173,270,69,50],["वरुण पटेल",0,927,1245,161,272,80,49],["गरिमा शेखर",1,1153,1253,158,264,71,46]]],["खेतिहर","b423c265",[["धीरज जैन",0,23,38,177,263,89,54],["आरती सैनी",1,269,57,133,244,47,47],["दर्पण रावत",0,495,40,129,261,63,49],["चंदन मल्होत्रा",0,711,45,145,256,90,51],["प्रीति शुक्ला",1,950,61,115,240,48,46],["विश्वजीत चौहान",0,1131,42,202,259,84,52],["मधु मेहरा",1,54,340,115,265,57,53],["आर्यन भट्ट",0,253,347,165,258,65,46],["मीना गुप्ता",1,477,357,165,248,70,46],["नीरा आनंद",1,699,347,169,258,95,48],["भास्कर वर्मा",0,927,341,161,264,65,45],["तारा राणा",1,1148,348,168,257,78,47],["सौरभ शर्मा",0,28,663,167,246,68,47],["गीतिका तिवारी",1,270,662,131,247,53,45],["प्रशांत पाल",0,477,666,165,243,73,46],["रश्मि सेन",1,702,665,164,244,71,47],["तपन दास",0,943,656,130,253,57,44],["रंजन द्विवेदी",0,1144,669,175,240,64,48],["उषा सिन्हा",1,54,970,115,243,44,45],["धनराज कपूर",0,268,967,136,246,66,45],["रीना मिश्रा",1,496,969,128,244,94,43],["शिवम नायक",0,717,968,134,245,68,47],["मीरा कुमार",1,949,969,118,244,58,46],["गिरिश सिंह",0,1156,967,151,246,72,46],["भुवन राय",0,35,1250,154,267,86,51],["लता जोशी",1,259,1257,154,260,73,49],["गोविंद चौधरी",0,481,1249,157,268,69,54],["अंजलि पाटिल",1,709,1260,149,257,68,50],["मनन शेखर",0,946,1250,123,267,56,47],["राधिका पटेल",1,1140,1259,183,258,84,46]]],["दिव्यकला","e544d12d",[["प्रवीण सैनी",0,32,30,160,271,100,52],["सौम्या जैन",1,262,32,148,269,65,54],["नंदन शुक्ला",0,486,30,148,271,73,48],["रूपा रावत",1,703,33,162,268,76,56],["सत्यम मेहरा",0,928,35,160,266,71,51],["सपना मल्होत्रा",1,1153,45,157,256,68,48],["शरद गुप्ता",0,28,340,168,265,78,50],["दिवाकर आनंद",0,260,339,152,266,65,58],["सोनल चौहान",1,484,346,152,259,78,51],["सुनील राणा",0,702,332,163,273,84,51],["सुनीता भट्ट",1,924,353,168,252,94,49],["कुणाल तिवारी",0,1151,332,162,273,80,50],["हर्षित सेन",0,26,644,172,265,71,52],["दिव्या वर्मा",1,243,636,186,273,70,54],["श्याम सिन्हा",0,492,646,135,263,62,52],["वाणी शर्मा",1,704,634,160,275,72,55],["गौरव मिश्रा",0,923,651,169,258,84,49],["कुसुम पाल",1,1140,642,184,267,76,49],["दक्ष कुमार",0,34,944,156,269,67,50],["अदिति दास",1,248,947,176,266,92,51],["अजय जोशी",0,477,943,165,270,95,49],["निशा द्विवेदी",1,702,947,164,266,75,49],["संदीप पाटिल",0,926,945,164,268,88,53],["सोनाली कपूर",1,1139,943,185,270,98,53],["शौर्य पटेल",0,28,1252,168,265,97,49],["कविता नायक",1,251,1261,170,256,78,47],["कार्तिक जैन",0,491,1249,137,268,70,49],["रणवीर रावत",0,705,1247,158,270,70,49],["सुशील मल्होत्रा",0,934,1250,148,267,78,50],["रिया सिंह",1,1143,1260,177,257,88,48]]],["बुज़ुर्ग","276ddc0c",[["ध्रुव चौहान",0,44,35,135,266,69,49],["आर्या राय",1,265,43,141,258,66,48],["आलोक भट्ट",0,506,33,107,268,43,48],["रेखा चौधरी",1,709,33,150,268,68,47],["सुबोध वर्मा",0,934,33,148,268,69,49],["साधना शेखर",1,1147,35,169,266,79,52],["अनूप शर्मा",0,29,337,165,268,68,53],["सुनैना सैनी",1,249,342,173,263,73,49],["कन्हैया पाल",0,494,337,132,268,55,49],["अनुपमा शुक्ला",1,699,350,170,255,80,50],["बलवीर दास",0,932,342,152,263,77,46],["ममता मेहरा",1,1163,343,138,262,80,46],["रतन द्विवेदी",0,33,641,157,268,86,54],["मीनाक्षी गुप्ता",1,255,646,162,263,88,48],["सुरेंद्र कपूर",0,467,646,186,263,67,57],["राधा आनंद",1,704,648,159,261,67,50],["जयंत नायक",0,942,641,131,268,76,51],["दीया राणा",1,1144,647,176,262,90,55],["मयंक सिंह",0,20,944,184,269,92,54],["संगीता तिवारी",1,264,949,143,264,69,47],["नवीन राय",0,470,947,180,266,86,47],["शीतल सेन",1,723,947,122,266,63,49],["राकेश चौधरी",0,928,948,159,265,81,47],["वंदना सिन्हा",1,1156,950,152,263,63,52],["अतुल शेखर",0,25,1254,173,263,78,44],["सुमन मिश्रा",1,243,1260,185,257,75,50],["विकास सैनी",0,493,1254,134,263,62,44],["काजल कुमार",1,696,1259,175,258,78,48],["बृजेश शुक्ला",0,926,1251,164,266,70,58],["नैना जोशी",1,1157,1254,150,263,75,49]]],["बचपन","d6065f58",[["संजय मेहरा",0,36,36,152,265,80,56],["सीमा पाटिल",1,269,39,133,262,76,50],["महेश गुप्ता",0,501,35,118,266,50,56],["नीलम पटेल",1,718,34,131,267,72,54],["रघु आनंद",0,935,38,146,263,81,54],["भावना जैन",1,1154,35,156,266,65,49],["शंकर राणा",0,38,341,147,264,65,47],["विजय तिवारी",0,268,342,136,263,69,46],["शशांक सेन",0,484,344,152,261,74,57],["काव्या रावत",1,716,345,136,260,59,52],["साहिल सिन्हा",0,942,346,132,259,61,52],["कल्पना मल्होत्रा",1,1152,355,160,250,79,52],["संजीव मिश्रा",0,32,645,160,264,84,53],["वर्षा चौहान",1,273,646,125,263,56,51],["आदर्श कुमार",0,478,644,163,265,75,54],["तन्वी भट्ट",1,709,649,150,260,65,52],["राजेश जोशी",0,926,646,164,263,85,54],["पायल वर्मा",1,1154,648,156,261,72,52],["प्रतीक पाटिल",0,41,956,142,257,52,56],["सुहानी शर्मा",1,257,963,158,250,65,48],["सचिन पटेल",0,473,960,174,253,79,55],["नंदिनी पाल",1,715,959,137,254,65,48],["अक्षय जैन",0,922,954,172,259,82,49],["स्वाति दास",1,1163,959,138,254,66,51],["गगन रावत",0,26,1261,172,256,87,56],["यामिनी द्विवेदी",1,265,1252,142,265,60,50],["वैभव मल्होत्रा",0,491,1251,138,266,59,56],["रानी कपूर",1,709,1253,150,264,70,51],["ऋषभ चौहान",0,940,1258,135,259,69,52],["अद्विका नायक",1,1142,1251,179,266,91,56]]],["लोकनृत्य","8f6303fd",[["संध्या सिंह",1,29,32,165,269,78,60],["ईशा राय",1,247,33,178,268,91,48],["चेतन भट्ट",0,478,36,164,265,64,59],["पल्लवी चौधरी",1,684,36,200,265,83,52],["आनंद वर्मा",0,931,37,154,264,79,57],["उमेश शर्मा",0,1144,34,176,267,84,51],["जय पाल",0,33,345,158,260,88,51],["अनु शेखर",1,255,346,161,259,77,55],["श्रेया सैनी",1,469,338,182,267,110,60],["ललित दास",0,701,344,166,261,92,51],["संकल्प द्विवेदी",0,913,343,190,262,97,56],["प्रीतम कपूर",0,1152,345,159,260,65,47],["माया शुक्ला",1,39,640,145,269,75,53],["शुभम नायक",0,260,643,152,266,57,51],["अनमोल सिंह",0,492,641,136,268,80,64],["हिमानी मेहरा",1,697,668,173,241,75,46],["निहाल राय",0,936,636,143,273,70,57],["अर्पिता गुप्ता",1,1150,638,163,271,86,47],["दिशांत चौधरी",0,19,963,185,250,82,42],["पराग शेखर",0,268,958,135,255,67,51],["पुलकित सैनी",0,470,957,180,256,78,46],["चित्रा आनंद",1,720,956,127,257,62,52],["निरंजन शुक्ला",0,941,952,133,261,62,56],["शिल्पा राणा",1,1150,957,163,256,71,47],["बिंदु तिवारी",1,38,1251,148,266,79,52],["गोपाल मेहरा",0,245,1251,181,266,96,59],["नीरव गुप्ता",0,485,1248,149,269,75,47],["कामिनी सेन",1,698,1263,171,254,99,47],["प्रकाश आनंद",0,933,1247,150,270,72,54],["अंश राणा",0,1139,1242,185,275,103,68]]],["पशुनगरी","52e30fd6",[["अमर तिवारी",0,43,31,138,270,72,52],["मंजरी सिन्हा",1,258,38,155,263,71,52],["विशाल सेन",0,498,30,124,271,70,58],["मानसी मिश्रा",1,705,36,157,265,83,53],["कमल सिन्हा",0,927,40,161,261,87,52],["जतिन मिश्रा",0,1147,31,169,270,72,52],["तरुण कुमार",0,32,333,160,272,75,57],["स्वरा कुमार",1,274,333,124,272,61,48],["राजन जोशी",0,465,340,189,265,92,52],["टीना जोशी",1,704,334,160,271,71,52],["तेजस पाटिल",0,921,335,174,270,94,54],["माधव पटेल",0,1149,349,166,256,87,53],["दीपक जैन",0,41,640,142,269,60,52],["विनय रावत",0,254,648,163,261,81,48],["साक्षी पाटिल",1,478,641,163,268,79,49],["मनोज मल्होत्रा",0,708,639,151,270,83,46],["राघव चौहान",0,914,637,188,272,101,50],["रूही पटेल",1,1158,641,147,268,77,48],["सविता जैन",1,41,943,142,270,68,59],["रवि भट्ट",0,253,942,166,271,68,52],["केशव वर्मा",0,490,943,140,270,58,54],["मोहित शर्मा",0,710,954,147,259,89,48],["शेखर पाल",0,929,952,158,261,94,46],["अभय दास",0,1152,946,159,267,78,38],["रजनी रावत",1,29,1254,165,263,77,46],["आरव द्विवेदी",0,261,1249,149,268,75,50],["अजीत कपूर",0,484,1256,151,261,89,49],["निशांत नायक",0,708,1256,152,261,60,46],["सुनंदा मल्होत्रा",1,923,1262,170,255,82,49],["पिंकी चौहान",1,1144,1259,176,258,77,46]]],["गुरुकुल","b3df88c5",[["निखिल सिंह",0,40,27,143,274,67,50],["रमेश राय",0,282,65,107,236,41,41],["बेला भट्ट",1,486,36,147,265,49,49],["हेमंत चौधरी",0,721,55,126,246,60,49],["समीर शेखर",0,935,26,146,275,55,47],["सुरभि वर्मा",1,1159,45,145,256,62,48],["नीरज सैनी",0,34,330,155,275,74,51],["हर्ष शुक्ला",0,286,352,100,253,37,43],["सुमित मेहरा",0,487,332,146,273,67,44],["सुधा शर्मा",1,721,359,126,246,61,42],["आकाश गुप्ता",0,948,334,120,271,59,46],["जीत आनंद",0,1167,369,129,236,64,41],["करण राणा",0,35,642,153,267,73,46],["दीपा पाल",1,275,654,122,255,58,56],["विवेक तिवारी",0,474,644,172,265,78,46],["कमला दास",1,723,658,121,251,59,50],["राजीव सेन",0,942,642,131,267,57,50],["मृदुला द्विवेदी",1,1169,662,125,247,65,46],["नरेश सिन्हा",0,40,943,143,270,73,48],["अनिता कपूर",1,274,968,123,245,54,45],["जानकी नायक",1,469,941,182,272,93,53],["नमन मिश्रा",0,723,973,121,240,43,44],["गौतम कुमार",0,938,948,140,265,69,46],["नितिन जोशी",0,1170,972,123,241,43,46],["हरीश पाटिल",0,43,1244,138,273,58,50],["नीलिमा सिंह",1,287,1269,98,248,46,45],["दीपेश पटेल",0,481,1249,158,268,81,47],["पवन जैन",0,721,1273,126,244,59,45],["अशोक रावत",0,931,1247,153,270,46,47],["प्रतिमा राय",1,1184,1262,96,255,42,46]]],["अस्पताल","65a3a4c1",[["आदित्य मल्होत्रा",0,63,24,97,277,42,53],["गुंजन चौधरी",1,273,31,126,270,50,54],["वसंत चौहान",0,500,25,119,276,49,54],["मोहिनी शेखर",1,727,35,114,266,53,51],["आशीष भट्ट",0,941,26,133,275,43,54],["आराध्या सैनी",1,1168,33,127,268,59,50],["देवेश वर्मा",0,39,322,145,283,84,52],["अमृता शुक्ला",1,270,331,131,274,58,51],["सागर शर्मा",0,490,330,139,275,57,53],["शोभा मेहरा",1,708,334,151,271,66,51],["अर्जुन पाल",0,937,326,142,279,66,56],["चंपा गुप्ता",1,1165,336,133,269,54,52],["सूरज दास",0,37,658,149,251,69,47],["शांति आनंद",1,257,666,157,243,59,46],["भरत द्विवेदी",0,488,657,143,252,58,46],["शुभ्रा राणा",1,727,661,113,248,49,47],["नवल कपूर",0,928,660,160,249,70,48],["विशाखा तिवारी",1,1159,661,146,248,67,47],["वसुधा सेन",1,40,974,144,239,74,48],["सुरेश नायक",0,257,969,158,244,85,40],["वीर सिंह",0,495,974,130,239,56,46],["रोशन राय",0,713,969,142,244,66,47],["अनिल चौधरी",0,927,969,161,244,49,46],["अमन शेखर",0,1152,968,160,245,67,48],["हरि सैनी",0,55,1237,114,280,51,51],["चारु सिन्हा",1,266,1249,140,268,69,51],["चिराग शुक्ला",0,499,1243,122,274,42,51],["रोहित मेहरा",0,711,1242,145,275,57,53],["उदय गुप्ता",0,936,1242,143,275,56,49],["तुलसी मिश्रा",1,1154,1245,156,272,66,51]]],["चटपटाबाज़ार","d9749d35",[["विक्रम आनंद",0,28,29,168,272,99,54],["बबिता कुमार",1,252,51,167,250,72,48],["यश राणा",0,492,32,136,269,70,54],["वरुण तिवारी",0,706,43,155,258,70,51],["धीरज सेन",0,925,34,166,267,71,52],["ईरा जोशी",1,1154,29,155,272,66,52],["मेघा पाटिल",1,32,341,160,264,62,50],["दर्पण सिन्हा",0,254,338,164,267,73,45],["चंदन मिश्रा",0,477,338,165,267,69,53],["रोशनी पटेल",1,691,341,186,264,78,52],["विश्वजीत कुमार",0,934,341,147,264,60,47],["आर्यन जोशी",0,1156,337,152,268,78,56],["भास्कर पाटिल",0,28,638,167,271,80,56],["प्रिया जैन",1,253,649,165,260,65,52],["सौरभ पटेल",0,481,643,158,266,68,48],["प्रशांत जैन",0,703,638,162,271,54,53],["वसंतिका रावत",1,924,649,167,260,77,50],["तपन रावत",0,1138,642,187,267,66,52],["रंजन मल्होत्रा",0,28,945,168,268,54,51],["सुजाता मल्होत्रा",1,252,949,167,264,63,50],["धनराज चौहान",0,468,948,183,265,71,51],["शिवम भट्ट",0,700,945,168,268,56,52],["ललिता चौहान",1,928,949,159,264,68,50],["गिरिश वर्मा",0,1141,947,182,266,72,53],["भुवन शर्मा",0,24,1243,175,274,55,48],["आरोही भट्ट",1,249,1250,173,267,82,53],["गोविंद पाल",0,476,1240,168,277,69,54],["कोमल वर्मा",1,702,1258,163,259,73,53],["मनन दास",0,927,1245,162,272,50,54],["प्रवीण द्विवेदी",0,1147,1245,169,272,67,57]]],["यंत्रनगर","d949a4f9",[["नंदन कपूर",0,50,35,124,266,64,47],["बिंदिया शर्मा",1,270,47,132,254,63,47],["सत्यम नायक",0,470,36,179,265,87,51],["शरद सिंह",0,711,35,145,266,63,44],["दिवाकर राय",0,932,36,151,265,62,63],["परी पाल",1,1166,39,132,262,60,47],["सुनील चौधरी",0,47,340,129,265,62,50],["तृप्ति दास",1,267,350,137,255,67,48],["कुणाल शेखर",0,480,351,160,254,64,48],["मधुरिमा द्विवेदी",1,710,347,148,258,62,46],["हर्षित सैनी",0,936,342,143,263,66,52],["रेवती कपूर",1,1148,345,167,260,79,47],["रंजना नायक",1,33,645,158,264,81,50],["श्याम शुक्ला",0,259,646,153,263,81,50],["गौरव मेहरा",0,480,645,160,264,82,48],["पूनम सिंह",1,699,647,170,262,79,48],["दक्ष गुप्ता",0,934,647,148,262,70,48],["अजय आनंद",0,1138,641,187,268,86,54],["संदीप राणा",0,35,952,153,261,65,53],["प्राची राय",1,262,961,147,252,66,46],["शौर्य तिवारी",0,501,951,118,262,54,47],["कार्तिक सेन",0,717,948,134,265,71,52],["रणवीर सिन्हा",0,941,954,133,259,67,48],["पुष्पा चौधरी",1,1161,951,142,262,67,49],["संजना शेखर",1,53,1253,118,264,57,51],["सुशील मिश्रा",0,253,1252,166,265,71,51],["जया सैनी",1,477,1255,165,262,84,50],["ध्रुव कुमार",0,711,1254,146,263,74,47],["आलोक जोशी",0,952,1260,111,257,49,48],["नम्रता शुक्ला",1,1159,1263,146,254,68,47]]],["पर्वतारोही","5e9c5994",[["सुबोध पाटिल",0,41,37,142,264,80,50],["अनामिका मेहरा",1,273,41,126,260,72,46],["अनूप पटेल",0,488,34,143,267,78,53],["पावनी गुप्ता",1,727,42,114,259,70,47],["कन्हैया जैन",0,947,34,122,267,63,49],["विद्या आनंद",1,1159,44,146,257,85,44],["बलवीर रावत",0,51,342,121,263,62,47],["चाँदनी राणा",1,273,343,125,262,62,45],["रतन मल्होत्रा",0,488,343,144,262,74,52],["सुरेंद्र चौहान",0,720,344,127,261,64,45],["धरा तिवारी",1,948,342,119,263,66,45],["जयंत भट्ट",0,1153,348,157,257,86,49],["मयंक वर्मा",0,30,652,163,257,68,47],["आशा जैन",1,274,654,124,255,57,44],["नवीन शर्मा",0,498,645,124,264,65,49],["राकेश पाल",0,718,646,132,263,74,48],["अतुल दास",0,937,648,141,261,75,44],["विकास द्विवेदी",0,1146,646,172,263,64,48],["बृजेश कपूर",0,44,950,136,263,63,48],["किरण रावत",1,273,961,126,252,63,44],["संजय नायक",0,489,951,141,262,68,53],["महेश सिंह",0,714,951,139,262,64,47],["ज्योति मल्होत्रा",1,936,958,143,255,74,44],["रघु राय",0,1165,953,134,260,69,53],["वैदेही चौहान",1,54,1251,116,266,70,51],["शंकर चौधरी",0,265,1248,141,269,70,43],["विजय शेखर",0,489,1252,142,265,64,53],["शिवानी भट्ट",1,714,1261,140,256,63,46],["शशांक सैनी",0,935,1247,146,270,64,41],["साहिल शुक्ला",0,1146,1250,172,267,96,48]]],["भूतलोक","e0069f77",[["गौरी वर्मा",1,28,44,168,257,77,52],["संजीव मेहरा",0,247,40,177,261,99,51],["आदर्श गुप्ता",0,481,40,158,261,85,46],["राजेश आनंद",0,711,44,145,257,73,44],["अनन्या शर्मा",1,927,58,162,243,77,46],["रितिका पाल",1,1145,43,173,258,84,48],["गरिमा दास",1,26,344,171,261,95,48],["आरती द्विवेदी",1,266,369,140,236,79,47],["प्रतीक राणा",0,474,354,171,251,82,48],["सचिन तिवारी",0,701,344,166,261,110,62],["अक्षय सेन",0,925,347,165,258,94,35],["प्रीति कपूर",1,1145,351,174,254,85,48],["मधु नायक",1,25,653,174,256,74,33],["मीना सिंह",1,264,653,143,256,73,52],["गगन सिन्हा",0,467,648,185,261,96,57],["नीरा राय",1,700,653,168,256,70,48],["वैभव मिश्रा",0,932,639,151,270,36,54],["ऋषभ कुमार",0,1154,652,155,257,78,44],["तारा चौधरी",1,53,953,117,260,39,41],["चेतन जोशी",0,255,957,161,256,82,50],["आनंद पाटिल",0,461,954,197,259,97,53],["उमेश पटेल",0,697,959,174,254,90,45],["जय जैन",0,938,954,140,259,88,32],["गीतिका शेखर",1,1145,953,174,260,87,63],["ललित रावत",0,31,1252,162,265,98,41],["रश्मि सैनी",1,258,1257,156,260,85,51],["संकल्प मल्होत्रा",0,477,1255,166,262,74,46],["प्रीतम चौहान",0,684,1254,200,263,84,42],["शुभम भट्ट",0,951,1255,113,262,64,47],["उषा शुक्ला",1,1147,1251,169,266,86,45]]],["वानरसेना","32b53127",[["अनमोल वर्मा",0,30,30,163,271,88,52],["निहाल शर्मा",0,255,32,162,269,86,49],["रीना मेहरा",1,489,49,142,252,69,50],["दिशांत पाल",0,690,34,187,267,116,48],["पराग दास",0,928,34,159,267,95,46],["मीरा गुप्ता",1,1148,52,167,249,97,50],["पुलकित द्विवेदी",0,22,340,179,265,77,53],["निरंजन कपूर",0,257,337,158,268,86,51],["गोपाल नायक",0,492,356,136,249,74,50],["लता आनंद",1,715,340,138,265,68,49],["नीरव सिंह",0,920,342,176,263,81,55],["प्रकाश राय",0,1146,342,172,263,96,49],["अंजलि राणा",1,31,656,162,253,88,45],["अंश चौधरी",0,257,642,158,267,73,50],["राधिका तिवारी",1,485,654,149,255,80,50],["अमर शेखर",0,701,644,166,265,78,49],["विशाल सैनी",0,925,655,165,254,74,49],["सौम्या सेन",1,1142,641,179,268,92,58],["कमल शुक्ला",0,24,950,175,263,71,48],["रूपा सिन्हा",1,254,944,164,269,58,51],["सपना मिश्रा",1,468,965,183,248,99,44],["जतिन मेहरा",0,691,946,186,267,85,51],["सोनल कुमार",1,930,963,156,250,78,47],["तरुण गुप्ता",0,1136,957,192,256,86,49],["राजन आनंद",0,48,1243,128,274,67,51],["तेजस राणा",0,261,1256,150,261,83,49],["माधव तिवारी",0,464,1256,191,261,94,52],["दीपक सेन",0,694,1256,180,261,88,50],["सुनीता जोशी",1,924,1253,168,264,95,51],["विनय सिन्हा",0,1144,1249,175,268,89,49]]],["प्राचीनयोद्धा","873aa0bd",[["मनोज मिश्रा",0,44,41,135,260,66,52],["राघव कुमार",0,262,32,147,269,79,51],["दिव्या पाटिल",1,492,54,136,247,61,47],["रवि जोशी",0,715,32,137,269,63,51],["केशव पाटिल",0,945,36,125,265,60,49],["वाणी पटेल",1,1173,33,118,268,56,66],["मोहित पटेल",0,30,347,164,258,75,49],["कुसुम जैन",1,275,342,121,263,64,46],["शेखर जैन",0,487,349,145,256,74,52],["अभय रावत",0,712,352,144,253,61,47],["आरव मल्होत्रा",0,954,342,108,263,58,50],["अदिति रावत",1,1164,356,135,249,60,45],["अजीत चौहान",0,45,644,133,265,71,54],["निशा मल्होत्रा",1,267,659,137,250,69,46],["निशांत भट्ट",0,480,643,159,266,90,50],["सोनाली चौहान",1,729,654,109,255,63,49],["निखिल वर्मा",0,935,647,146,262,60,47],["रमेश शर्मा",0,1161,644,142,265,62,50],["हेमंत पाल",0,51,950,122,263,50,47],["समीर दास",0,269,942,134,271,62,52],["कविता भट्ट",1,490,957,139,256,70,49],["नीरज द्विवेदी",0,705,948,158,265,86,50],["रिया वर्मा",1,938,958,140,255,82,49],["हर्ष कपूर",0,1160,949,143,264,89,47],["आर्या शर्मा",1,36,1243,151,274,74,53],["रेखा पाल",1,269,1243,133,274,53,49],["सुमित नायक",0,498,1255,123,262,55,53],["आकाश सिंह",0,719,1248,130,269,71,50],["जीत राय",0,940,1252,135,265,56,50],["साधना दास",1,1164,1253,136,264,75,48]]],["विवाह","c6f22a00",[["करण चौधरी",0,45,3,133,298,81,58],["सुनैना द्विवेदी",1,254,31,163,270,88,51],["विवेक शेखर",0,498,15,124,286,63,57],["अनुपमा कपूर",1,706,42,155,259,70,48],["राजीव सैनी",0,934,9,148,292,68,62],["ममता नायक",1,1150,16,164,285,92,59],["नरेश शुक्ला",0,54,310,116,295,57,53],["मीनाक्षी सिंह",1,291,320,90,285,45,55],["नमन मेहरा",0,489,319,141,286,63,54],["गौतम गुप्ता",0,722,312,124,293,72,55],["राधा राय",1,928,327,159,278,62,51],["नितिन आनंद",0,1171,309,121,296,60,55],["हरीश राणा",0,58,628,108,281,57,49],["दीया चौधरी",1,248,636,175,273,90,49],["दीपेश तिवारी",0,501,630,117,279,52,52],["संगीता शेखर",1,715,639,138,270,73,50],["पवन सेन",0,930,628,155,281,76,54],["शीतल सैनी",1,1155,634,154,275,76,51],["अशोक सिन्हा",0,45,956,133,257,70,48],["वंदना शुक्ला",1,284,965,103,248,45,46],["आदित्य मिश्रा",0,512,947,96,266,48,52],["सुमन मेहरा",1,710,955,148,258,80,53],["वसंत कुमार",0,933,960,150,253,53,51],["काजल गुप्ता",1,1157,969,150,244,52,46],["आशीष जोशी",0,54,1295,115,222,56,44],["नैना आनंद",1,287,1308,97,209,60,42],["देवेश पाटिल",0,512,1294,96,223,53,44],["सीमा राणा",1,723,1300,121,217,52,42],["सागर पटेल",0,963,1312,90,205,38,41],["नीलम तिवारी",1,1157,1306,149,211,68,43]]],["पुष्पलोक","432a8374",[["भावना सेन",1,24,62,176,239,87,44],["अर्जुन जैन",0,264,52,143,249,62,46],["काव्या सिन्हा",1,481,48,158,253,84,49],["सूरज रावत",0,712,47,144,254,66,44],["कल्पना मिश्रा",1,927,56,161,245,95,55],["भरत मल्होत्रा",0,1139,55,186,246,91,41],["नवल चौहान",0,29,349,165,256,80,46],["वर्षा कुमार",1,260,353,151,252,81,46],["सुरेश भट्ट",0,488,349,144,256,69,45],["तन्वी जोशी",1,707,350,154,255,83,51],["पायल पाटिल",1,926,350,164,255,84,47],["सुहानी पटेल",1,1142,351,179,254,94,48],["वीर वर्मा",0,37,658,149,251,78,50],["नंदिनी जैन",1,247,661,177,248,72,45],["स्वाति रावत",1,477,663,166,246,95,46],["यामिनी मल्होत्रा",1,700,658,168,251,82,48],["रानी चौहान",1,924,659,168,250,96,46],["अद्विका भट्ट",1,1149,664,165,245,77,52],["संध्या वर्मा",1,40,964,143,249,78,51],["रोशन शर्मा",0,249,960,173,253,92,48],["ईशा शर्मा",1,473,962,173,251,86,47],["अनिल पाल",0,705,959,157,254,75,52],["पल्लवी पाल",1,922,962,172,251,101,47],["अमन दास",0,1148,956,168,257,77,46],["अनु दास",1,34,1257,156,260,74,49],["श्रेया द्विवेदी",1,241,1249,190,268,91,51],["माया कपूर",1,474,1254,172,263,91,47],["हरि द्विवेदी",0,696,1259,175,258,92,52],["चिराग कपूर",0,911,1255,193,262,107,48],["हिमानी नायक",1,1131,1258,202,259,98,49]]],["पड़ोसी","50a0d43a",[["रोहित नायक",0,56,18,112,283,64,50],["अर्पिता सिंह",1,284,33,104,268,60,50],["उदय सिंह",0,502,24,116,277,59,49],["चित्रा राय",1,720,41,127,260,54,49],["विक्रम राय",0,949,32,118,269,59,48],["शिल्पा चौधरी",1,1174,41,116,260,52,48],["यश चौधरी",0,56,365,112,240,59,48],["बिंदु शेखर",1,289,366,94,239,53,44],["वरुण शेखर",0,493,341,133,264,54,47],["कामिनी सैनी",1,727,354,113,251,63,48],["धीरज सैनी",0,935,345,145,260,70,51],["दर्पण शुक्ला",0,1174,342,116,263,63,47],["चंदन मेहरा",0,41,637,141,272,72,49],["मंजरी शुक्ला",1,262,651,147,258,49,50],["विश्वजीत गुप्ता",0,506,632,107,277,49,51],["मानसी मेहरा",1,733,640,102,269,48,48],["आर्यन आनंद",0,943,637,130,272,65,50],["स्वरा गुप्ता",1,1172,639,120,270,69,48],["भास्कर राणा",0,31,952,162,261,63,55],["टीना आनंद",1,267,964,137,249,60,46],["सौरभ तिवारी",0,497,943,125,270,63,52],["साक्षी राणा",1,724,945,119,268,73,52],["प्रशांत सेन",0,922,954,172,259,64,49],["रूही तिवारी",1,1161,957,142,256,65,47],["तपन सिन्हा",0,45,1252,134,265,63,45],["रंजन मिश्रा",0,271,1256,130,261,74,45],["सविता सेन",1,511,1262,98,255,44,48],["धनराज कुमार",0,721,1245,125,272,50,46],["शिवम जोशी",0,940,1254,136,263,53,48],["रजनी सिन्हा",1,1179,1245,106,272,59,54]]],["शक्तिरक्षक","5a8c0f74",[["गिरिश पाटिल",0,30,47,164,254,85,55],["सुनंदा मिश्रा",1,261,60,150,241,82,50],["भुवन पटेल",0,480,46,160,255,68,54],["पिंकी कुमार",1,698,61,172,240,85,49],["गोविंद जैन",0,919,46,178,255,90,49],["बेला जोशी",1,1148,40,167,261,89,59],["मनन रावत",0,30,364,163,241,71,49],["सुरभि पाटिल",1,252,359,167,246,89,52],["प्रवीण मल्होत्रा",0,490,349,140,256,69,48],["नंदन चौहान",0,702,351,164,254,88,52],["सुधा पटेल",1,930,346,155,259,74,56],["सत्यम भट्ट",0,1160,348,144,257,60,53],["दीपा जैन",1,25,652,174,257,87,54],["शरद वर्मा",0,269,639,133,270,64,57],["कमला रावत",1,483,657,154,252,81,52],["मृदुला मल्होत्रा",1,689,651,189,258,111,50],["दिवाकर शर्मा",0,928,652,160,257,87,51],["सुनील पाल",0,1141,649,181,260,113,42],["अनिता चौहान",1,52,973,120,240,59,49],["कुणाल दास",0,250,969,172,244,98,49],["हर्षित द्विवेदी",0,476,967,168,246,91,52],["जानकी भट्ट",1,706,968,156,245,83,51],["श्याम कपूर",0,924,967,167,246,72,51],["नीलिमा वर्मा",1,1140,968,184,245,112,48],["गौरव नायक",0,48,1248,128,269,67,54],["प्रतिमा शर्मा",1,258,1246,156,271,76,54],["दक्ष सिंह",0,490,1244,140,273,82,59],["गुंजन पाल",1,703,1248,162,269,82,70],["अजय राय",0,918,1245,179,272,66,58],["मोहिनी दास",1,1138,1249,187,268,106,56]]],["व्यापारी","70cab795",[["संदीप चौधरी",0,18,52,188,249,93,46],["आराध्या द्विवेदी",1,257,44,158,257,75,49],["शौर्य शेखर",0,476,37,167,264,85,55],["कार्तिक सैनी",0,704,47,159,254,79,46],["अमृता कपूर",1,919,44,178,257,83,49],["रणवीर शुक्ला",0,1147,43,170,258,80,51],["सुशील मेहरा",0,24,343,176,262,83,57],["ध्रुव गुप्ता",0,250,350,171,255,83,53],["आलोक आनंद",0,467,357,186,248,81,47],["सुबोध राणा",0,694,347,179,258,73,48],["शोभा नायक",1,915,350,186,255,86,49],["अनूप तिवारी",0,1148,346,167,259,70,52],["कन्हैया सेन",0,22,642,180,267,79,55],["बलवीर सिन्हा",0,254,634,164,275,70,51],["रतन मिश्रा",0,475,638,169,271,82,55],["सुरेंद्र कुमार",0,684,634,200,275,85,47],["जयंत जोशी",0,914,640,187,269,81,54],["मयंक पाटिल",0,1135,641,194,268,93,52],["नवीन पटेल",0,18,964,187,249,95,49],["चंपा सिंह",1,247,967,178,246,92,47],["राकेश जैन",0,468,965,183,248,82,43],["अतुल रावत",0,694,966,179,247,95,48],["विकास मल्होत्रा",0,920,969,176,244,89,45],["शांति राय",1,1138,971,187,242,97,46],["बृजेश चौहान",0,24,1249,176,268,87,62],["संजय भट्ट",0,258,1256,156,261,72,52],["शुभ्रा चौधरी",1,475,1262,170,255,68,47],["महेश वर्मा",0,699,1261,170,256,92,51],["रघु शर्मा",0,918,1263,179,254,92,47],["विशाखा शेखर",1,1134,1257,195,260,101,50]]],["निर्माण","1ed76fa2",[["शंकर पाल",0,41,28,141,273,69,52],["वसुधा सैनी",1,280,33,111,268,44,51],["विजय दास",0,480,28,160,273,78,52],["शशांक द्विवेदी",0,701,34,165,267,80,55],["चारु शुक्ला",1,939,36,138,265,72,49],["साहिल कपूर",0,1156,33,152,268,79,48],["संजीव नायक",0,57,335,110,270,49,52],["आदर्श सिंह",0,273,340,125,265,55,46],["तुलसी मेहरा",1,504,337,111,268,50,54],["राजेश राय",0,698,338,172,267,74,53],["प्रतीक चौधरी",0,950,334,116,271,54,47],["बबिता गुप्ता",1,1160,336,143,269,57,49],["सचिन शेखर",0,18,643,188,266,91,46],["अक्षय सैनी",0,264,641,143,268,57,50],["गगन शुक्ला",0,491,638,138,271,54,50],["वैभव मेहरा",0,695,644,178,265,83,47],["ईरा आनंद",1,956,645,103,264,46,49],["ऋषभ गुप्ता",0,1158,637,147,272,59,56],["चेतन आनंद",0,33,950,157,263,74,57],["मेघा राणा",1,276,951,119,262,63,47],["आनंद राणा",0,485,951,150,262,77,49],["रोशनी तिवारी",1,725,955,118,258,47,47],["उमेश तिवारी",0,952,946,111,267,53,51],["प्रिया सेन",1,1150,957,164,256,85,50],["जय सेन",0,37,1241,150,276,65,52],["ललित सिन्हा",0,262,1246,148,271,75,55],["वसंतिका सिन्हा",1,493,1246,133,271,64,49],["संकल्प मिश्रा",0,709,1246,150,271,62,50],["प्रीतम कुमार",0,949,1243,117,274,60,49],["सुजाता मिश्रा",1,1145,1247,174,270,66,50]]],["मायालोक","24b4ed9a",[["ललिता कुमार",1,29,35,166,266,78,48],["आरोही जोशी",1,262,42,148,259,83,47],["शुभम जोशी",0,479,35,162,266,89,48],["अनमोल पाटिल",0,715,33,138,268,68,52],["कोमल पाटिल",1,938,40,140,261,65,48],["बिंदिया पटेल",1,1149,39,166,262,88,48],["निहाल पटेल",0,31,328,162,277,80,51],["परी जैन",1,255,343,162,262,82,48],["दिशांत जैन",0,487,332,146,273,60,42],["तृप्ति रावत",1,716,341,136,264,70,49],["पराग रावत",0,935,334,145,271,78,47],["मधुरिमा मल्होत्रा",1,1144,340,175,265,95,48],["रेवती चौहान",1,40,643,144,266,68,49],["रंजना भट्ट",1,259,645,153,264,66,51],["पूनम वर्मा",1,482,653,155,256,90,47],["प्राची शर्मा",1,710,649,147,260,75,49],["पुलकित मल्होत्रा",0,949,639,118,270,69,49],["पुष्पा पाल",1,1143,645,177,264,91,48],["निरंजन चौहान",0,41,947,142,266,61,48],["संजना दास",1,264,951,143,262,69,48],["गोपाल भट्ट",0,504,946,111,267,56,51],["जया द्विवेदी",1,693,956,181,257,95,48],["नीरव वर्मा",0,920,945,176,268,84,51],["नम्रता कपूर",1,1168,948,127,265,56,48],["प्रकाश शर्मा",0,47,1248,129,269,60,49],["अनामिका नायक",1,260,1255,152,262,77,50],["अंश पाल",0,485,1253,150,264,81,49],["पावनी सिंह",1,712,1258,144,259,55,49],["अमर दास",0,939,1256,137,261,75,49],["विद्या राय",1,1146,1254,172,263,70,50]]],["पशुरक्षक","5bbcd65f",[["विशाल द्विवेदी",0,30,33,163,268,78,59],["कमल कपूर",0,252,36,168,265,95,45],["जतिन नायक",0,494,35,131,266,91,64],["तरुण सिंह",0,706,36,155,265,76,51],["राजन राय",0,933,36,150,265,90,54],["तेजस चौधरी",0,1154,35,155,266,86,50],["माधव शेखर",0,34,338,155,267,68,46],["चाँदनी चौधरी",1,253,337,165,268,82,49],["धरा शेखर",1,485,339,149,266,80,47],["आशा सेन",1,698,337,171,268,86,53],["किरण सिन्हा",1,928,339,159,266,74,48],["दीपक सैनी",0,1156,337,152,268,70,50],["विनय शुक्ला",0,23,651,178,258,86,51],["मनोज मेहरा",0,248,644,175,265,83,41],["ज्योति मिश्रा",1,487,643,145,266,57,46],["वैदेही कुमार",1,706,643,156,266,71,53],["शिवानी जोशी",1,918,642,180,267,82,57],["राघव गुप्ता",0,1142,642,179,267,80,51],["गौरी पाटिल",1,24,953,176,260,74,46],["रवि आनंद",0,258,956,155,257,79,48],["केशव राणा",0,480,952,160,261,93,46],["मोहित तिवारी",0,692,953,184,260,99,48],["अनन्या पटेल",1,926,951,164,262,77,47],["रितिका जैन",1,1150,952,163,261,75,44],["शेखर सेन",0,26,1247,172,270,80,52],["गरिमा रावत",1,265,1241,141,276,69,54],["अभय सिन्हा",0,472,1246,176,271,90,49],["आरती मल्होत्रा",1,703,1248,162,269,91,52],["आरव मिश्रा",0,931,1248,154,269,79,35],["अजीत कुमार",0,1149,1249,166,268,76,53]]],["संगीत","8b3e1b7a",[["निशांत जोशी",0,26,16,171,285,70,59],["प्रीति चौहान",1,277,15,117,286,67,62],["निखिल पाटिल",0,474,28,172,273,79,53],["रमेश पटेल",0,726,38,116,263,37,47],["मधु भट्ट",1,927,34,161,267,86,51],["हेमंत जैन",0,1154,15,155,286,65,58],["समीर रावत",0,33,336,157,269,61,49],["नीरज मल्होत्रा",0,251,345,169,260,83,50],["मीना वर्मा",1,485,351,149,254,82,49],["हर्ष चौहान",0,687,346,194,259,88,52],["सुमित भट्ट",0,939,347,137,258,69,49],["नीरा शर्मा",1,1160,340,144,265,64,48],["आकाश वर्मा",0,48,641,127,268,65,51],["तारा पाल",1,247,650,178,259,75,51],["जीत शर्मा",0,461,628,197,281,72,56],["गीतिका दास",1,716,648,135,261,58,49],["करण पाल",0,917,637,181,272,70,52],["विवेक दास",0,1153,637,157,272,74,54],["राजीव द्विवेदी",0,17,972,189,241,89,43],["रश्मि द्विवेदी",1,273,974,125,239,62,45],["नरेश कपूर",0,464,968,192,245,92,48],["नमन नायक",0,722,958,123,255,60,48],["उषा कपूर",1,930,971,156,242,78,46],["रीना नायक",1,1166,976,132,237,57,47],["गौतम सिंह",0,26,1266,172,251,77,47],["मीरा सिंह",1,271,1267,129,250,64,46],["नितिन राय",0,476,1269,167,248,71,43],["लता राय",1,706,1265,155,252,66,49],["हरीश चौधरी",0,910,1270,196,247,79,46],["दीपेश शेखर",0,1170,1264,123,253,58,51]]],["साधुसंत","95707f06",[["पवन सैनी",0,40,27,144,274,82,53],["अंजलि चौधरी",1,273,47,126,254,60,47],["अशोक शुक्ला",0,493,33,134,268,61,49],["आदित्य मेहरा",0,724,60,120,241,57,41],["वसंत गुप्ता",0,938,27,139,274,71,51],["राधिका शेखर",1,1159,54,145,247,69,43],["आशीष आनंद",0,23,347,177,258,82,50],["देवेश राणा",0,266,348,140,257,74,47],["सागर तिवारी",0,487,348,146,257,60,46],["सौम्या सैनी",1,716,356,136,249,55,46],["अर्जुन सेन",0,926,338,163,267,63,46],["सूरज सिन्हा",0,1166,350,132,255,66,46],["भरत मिश्रा",0,35,641,153,268,69,48],["रूपा शुक्ला",1,273,655,126,254,59,46],["नवल कुमार",0,492,640,135,269,59,53],["सुरेश जोशी",0,696,646,175,263,92,50],["वीर पाटिल",0,938,643,139,266,71,44],["सपना मेहरा",1,1152,637,159,272,68,54],["रोशन पटेल",0,43,947,138,266,63,51],["अनिल जैन",0,266,944,139,269,69,45],["सोनल गुप्ता",1,503,942,113,271,58,49],["अमन रावत",0,708,949,151,264,64,51],["हरि मल्होत्रा",0,942,947,132,266,66,52],["सुनीता आनंद",1,1145,962,173,251,97,47],["चिराग चौहान",0,13,1258,197,259,99,51],["रोहित भट्ट",0,260,1254,152,263,67,52],["दिव्या राणा",1,496,1252,128,265,75,47],["उदय वर्मा",0,714,1251,140,266,72,47],["वाणी तिवारी",1,936,1258,143,259,77,46],["विक्रम शर्मा",0,1154,1257,155,260,74,49]]],["कालयात्री","b7c11236",[["यश पाल",0,41,42,142,259,74,51],["कुसुम सेन",1,265,54,142,247,70,45],["वरुण दास",0,485,44,150,257,56,45],["धीरज द्विवेदी",0,728,86,111,215,47,44],["दर्पण कपूर",0,933,39,150,262,73,46],["अदिति सिन्हा",1,1164,43,136,258,61,52],["चंदन नायक",0,27,347,170,258,76,46],["निशा मिश्रा",1,258,351,155,254,88,50],["विश्वजीत सिंह",0,490,345,140,260,73,55],["सोनाली कुमार",1,706,353,156,252,71,57],["आर्यन राय",0,936,339,144,266,79,48],["कविता जोशी",1,1149,346,166,259,70,55],["रिया पाटिल",1,48,654,127,255,55,48],["भास्कर चौधरी",0,264,657,143,252,54,47],["सौरभ शेखर",0,476,647,167,262,67,49],["प्रशांत सैनी",0,732,643,104,266,33,75],["तपन शुक्ला",0,943,649,130,260,73,46],["रंजन मेहरा",0,1145,647,174,262,74,46],["धनराज गुप्ता",0,31,956,161,257,93,50],["शिवम आनंद",0,278,961,116,252,49,48],["गिरिश राणा",0,492,994,136,219,81,57],["भुवन तिवारी",0,725,955,117,258,49,47],["आर्या पटेल",1,951,955,114,258,66,46],["गोविंद सेन",0,1148,966,167,247,82,51],["रेखा जैन",1,23,1254,177,263,85,52],["मनन सिन्हा",0,278,1255,115,262,52,46],["प्रवीण मिश्रा",0,481,1253,157,264,124,53],["साधना रावत",1,718,1274,131,243,65,45],["सुनैना मल्होत्रा",1,924,1264,168,253,73,46],["नंदन कुमार",0,1151,1255,162,262,81,44]]],["रहस्य","cc0d8e3f",[["सत्यम जोशी",0,46,28,131,273,71,52],["अनुपमा चौहान",1,277,36,118,265,65,48],["शरद पाटिल",0,500,32,120,269,57,45],["दिवाकर पटेल",0,713,25,142,276,75,48],["ममता भट्ट",1,946,32,123,269,54,48],["सुनील जैन",0,1152,30,159,271,83,54],["कुणाल रावत",0,48,332,127,273,62,54],["हर्षित मल्होत्रा",0,269,340,134,265,64,53],["मीनाक्षी वर्मा",1,498,339,123,266,59,51],["श्याम चौहान",0,713,335,141,270,83,46],["गौरव भट्ट",0,944,339,127,266,66,48],["दक्ष वर्मा",0,1158,336,148,269,74,49],["राधा शर्मा",1,50,637,123,272,63,49],["अजय शर्मा",0,270,644,132,265,56,50],["संदीप पाल",0,492,634,135,275,74,47],["दीया पाल",1,707,643,153,266,72,47],["शौर्य दास",0,947,641,121,268,62,44],["कार्तिक द्विवेदी",0,1168,642,127,267,61,49],["रणवीर कपूर",0,44,949,135,264,59,43],["संगीता दास",1,272,949,127,264,63,47],["सुशील नायक",0,489,951,141,262,79,45],["ध्रुव सिंह",0,725,942,117,271,58,51],["शीतल द्विवेदी",1,934,948,148,265,77,50],["आलोक राय",0,1160,947,143,266,70,56],["वंदना कपूर",1,48,1249,128,268,61,53],["सुबोध चौधरी",0,282,1249,107,268,53,48],["सुमन नायक",1,482,1252,156,265,67,47],["अनूप शेखर",0,711,1248,146,269,65,49],["कन्हैया सैनी",0,942,1252,131,265,74,51],["बलवीर शुक्ला",0,1162,1251,140,266,61,52]]],["लोककथा","e7a262ec",[["काजल सिंह",1,27,38,170,263,91,49],["रतन मेहरा",0,259,34,153,267,75,50],["सुरेंद्र गुप्ता",0,478,40,164,261,81,50],["नैना राय",1,714,41,140,260,70,49],["जयंत आनंद",0,931,36,154,265,67,45],["सीमा चौधरी",1,1161,46,141,255,75,47],["मयंक राणा",0,25,342,174,263,91,38],["नीलम शेखर",1,264,346,143,259,68,41],["नवीन तिवारी",0,474,347,172,258,87,51],["भावना सैनी",1,698,349,171,256,68,47],["काव्या शुक्ला",1,927,349,162,256,80,48],["कल्पना मेहरा",1,1158,345,148,260,63,51],["वर्षा गुप्ता",1,26,656,171,253,66,46],["तन्वी आनंद",1,255,652,161,257,89,49],["राकेश सेन",0,473,647,174,262,85,53],["पायल राणा",1,707,650,153,259,77,51],["सुहानी तिवारी",1,915,649,186,260,85,46],["नंदिनी सेन",1,1158,649,148,260,62,50],["स्वाति सिन्हा",1,27,960,170,253,88,44],["यामिनी मिश्रा",1,253,969,165,244,88,47],["रानी कुमार",1,476,959,168,254,83,47],["अद्विका जोशी",1,707,963,154,250,65,49],["संध्या पाटिल",1,925,962,165,251,75,48],["ईशा पटेल",1,1146,963,172,250,102,47],["पल्लवी जैन",1,27,1246,169,271,86,53],["अनु रावत",1,262,1256,148,261,72,49],["अतुल सिन्हा",0,475,1245,170,272,74,53],["श्रेया मल्होत्रा",1,702,1246,164,271,86,52],["माया चौहान",1,924,1251,167,266,82,49],["हिमानी भट्ट",1,1148,1245,167,272,78,51]]],["ग्रामीणमहिलाएँ","ec6e8269",[["अर्पिता वर्मा",1,44,32,136,269,61,50],["चित्रा शर्मा",1,282,54,108,247,72,46],["शिल्पा पाल",1,485,27,149,274,76,46],["बिंदु दास",1,735,41,97,260,46,48],["कामिनी द्विवेदी",1,945,40,126,261,50,48],["मंजरी कपूर",1,1146,57,172,244,102,45],["मानसी नायक",1,29,352,165,253,84,50],["स्वरा सिंह",1,279,341,114,264,62,45],["टीना राय",1,488,356,144,249,54,48],["साक्षी चौधरी",1,700,350,167,255,75,48],["रूही शेखर",1,910,364,195,241,76,48],["सविता सैनी",1,1147,350,170,255,88,48],["रजनी शुक्ला",1,40,644,143,265,71,47],["सुनंदा मेहरा",1,285,645,102,264,49,51],["पिंकी गुप्ता",1,489,653,141,256,58,49],["बेला आनंद",1,687,686,194,223,98,47],["सुरभि राणा",1,955,644,105,265,48,49],["सुधा तिवारी",1,1175,644,113,265,59,49],["दीपा सेन",1,58,957,108,256,55,47],["कमला सिन्हा",1,265,954,141,259,78,46],["मृदुला मिश्रा",1,499,966,121,247,54,48],["अनिता कुमार",1,705,971,157,242,74,50],["जानकी जोशी",1,933,953,150,260,76,49],["नीलिमा पाटिल",1,1168,955,128,258,51,47],["प्रतिमा पटेल",1,36,1257,152,260,82,49],["गुंजन जैन",1,260,1284,151,233,79,47],["मोहिनी रावत",1,505,1246,110,271,54,51],["आराध्या मल्होत्रा",1,701,1266,166,251,82,47],["अमृता चौहान",1,946,1267,124,250,75,46],["शोभा भट्ट",1,1158,1262,147,255,46,47]]],["बचावदल","f3d987b3",[["विकास मिश्रा",0,63,29,97,272,43,52],["चंपा वर्मा",1,280,34,112,267,64,54],["बृजेश कुमार",0,492,31,135,270,72,47],["शांति शर्मा",1,718,45,132,256,59,46],["संजय जोशी",0,944,29,128,272,64,51],["शुभ्रा पाल",1,1161,38,141,263,75,45],["महेश पाटिल",0,57,338,109,267,47,45],["विशाखा दास",1,262,352,148,253,78,51],["रघु पटेल",0,497,339,125,266,60,53],["वसुधा द्विवेदी",1,728,337,111,268,55,54],["चारु कपूर",1,945,339,125,266,51,46],["शंकर जैन",0,1151,340,161,265,73,44],["विजय रावत",0,37,640,149,269,60,47],["तुलसी नायक",1,286,641,100,268,58,48],["शशांक मल्होत्रा",0,477,639,165,270,95,50],["बबिता सिंह",1,716,646,135,263,71,46],["साहिल चौहान",0,933,640,149,269,77,44],["संजीव भट्ट",0,1171,641,122,268,71,45],["आदर्श वर्मा",0,43,954,137,259,66,49],["ईरा राय",1,280,952,111,261,50,51],["राजेश शर्मा",0,490,952,139,261,69,43],["मेघा चौधरी",1,723,954,121,259,68,45],["प्रतीक पाल",0,943,954,129,259,76,47],["रोशनी शेखर",1,1167,954,129,259,60,45],["सचिन दास",0,46,1244,132,273,57,47],["प्रिया सैनी",1,277,1255,117,262,57,44],["अक्षय द्विवेदी",0,504,1244,111,273,55,52],["वसंतिका शुक्ला",1,704,1251,159,266,54,52],["गगन कपूर",0,939,1247,138,270,60,49],["सुजाता मेहरा",1,1167,1247,130,270,51,46]]],["संगीतकार","341206a0",[["वैभव नायक",0,36,3,151,298,83,63],["ललिता गुप्ता",1,265,30,142,271,67,53],["ऋषभ सिंह",0,481,14,157,287,72,55],["आरोही आनंद",1,706,26,155,275,76,54],["चेतन राय",0,929,14,157,287,81,62],["कोमल राणा",1,1148,18,168,283,81,55],["आनंद चौधरी",0,28,309,168,296,82,63],["बिंदिया तिवारी",1,261,318,149,287,87,61],["उमेश शेखर",0,470,309,180,296,86,59],["परी सेन",1,702,326,163,279,82,54],["जय सैनी",0,928,311,159,294,76,59],["तृप्ति सिन्हा",1,1147,320,169,285,89,57],["ललित शुक्ला",0,40,629,144,280,70,59],["मधुरिमा मिश्रा",1,255,641,162,268,86,53],["संकल्प मेहरा",0,479,632,161,277,86,56],["रेवती कुमार",1,695,640,177,269,85,53],["प्रीतम गुप्ता",0,917,632,182,277,80,57],["रंजना जोशी",1,1156,637,152,272,71,52],["शुभम आनंद",0,28,961,168,252,79,52],["पूनम पाटिल",1,258,969,155,244,83,48],["अनमोल राणा",0,492,959,135,254,64,52],["प्राची पटेल",1,701,976,166,237,77,45],["निहाल तिवारी",0,918,959,179,254,81,49],["पुष्पा जैन",1,1142,977,180,236,74,47],["दिशांत सेन",0,35,1297,154,220,73,50],["संजना रावत",1,246,1305,179,212,76,42],["पराग सिन्हा",0,487,1294,146,223,63,44],["जया मल्होत्रा",1,703,1304,161,213,77,42],["पुलकित मिश्रा",0,923,1297,170,220,83,46],["नम्रता चौहान",1,1148,1305,168,212,81,42]]],["बरसात","e0a64cbe",[["निरंजन कुमार",0,21,25,182,276,96,69],["अनामिका भट्ट",1,273,47,125,254,58,51],["गोपाल जोशी",0,486,28,147,273,79,58],["पावनी वर्मा",1,721,44,126,257,62,56],["नीरव पाटिल",0,922,35,171,266,64,56],["विद्या शर्मा",1,1177,30,109,271,54,59],["प्रकाश पटेल",0,26,333,172,272,98,58],["चाँदनी पाल",1,280,344,111,261,59,52],["अंश जैन",0,470,340,180,265,89,52],["धरा दास",1,716,337,136,268,64,57],["अमर रावत",0,943,332,130,273,69,59],["आशा सैनी",1,1173,340,117,265,59,52],["विशाल मल्होत्रा",0,37,618,149,291,74,57],["किरण शुक्ला",1,250,625,171,284,102,71],["कमल चौहान",0,484,614,152,295,73,62],["ज्योति मेहरा",1,714,624,140,285,60,56],["जतिन भट्ट",0,924,618,167,291,75,52],["वैदेही गुप्ता",1,1157,625,150,284,76,61],["तरुण वर्मा",0,20,945,184,268,97,71],["शिवानी आनंद",1,265,965,141,248,74,49],["राजन शर्मा",0,484,947,152,266,66,55],["गौरी राणा",1,721,951,126,262,59,52],["तेजस पाल",0,924,943,168,270,82,56],["अनन्या तिवारी",1,1150,952,164,261,75,51],["माधव दास",0,41,1269,141,248,71,56],["रितिका सेन",1,253,1267,165,250,94,60],["दीपक द्विवेदी",0,468,1269,183,248,82,53],["गरिमा सिन्हा",1,712,1276,144,241,69,52],["विनय कपूर",0,921,1264,174,253,90,51],["आरती मिश्रा",1,1131,1260,201,257,91,52]]],["मंदिररक्षक","0fc0e902",[["मनोज नायक",0,41,21,142,280,73,57],["प्रीति कुमार",1,273,30,126,271,70,56],["राघव सिंह",0,478,21,163,280,78,57],["मधु जोशी",1,711,24,146,277,82,57],["रवि राय",0,916,20,184,281,90,57],["मीना पाटिल",1,1159,24,145,277,68,56],["केशव चौधरी",0,45,331,133,274,75,57],["नीरा पटेल",1,270,333,131,272,71,55],["मोहित शेखर",0,478,327,164,278,82,56],["तारा जैन",1,726,333,116,272,59,56],["शेखर सैनी",0,920,330,176,275,90,54],["गीतिका रावत",1,1172,338,119,267,61,53],["अभय शुक्ला",0,21,647,181,262,87,51],["रश्मि मल्होत्रा",1,261,645,149,264,75,55],["आरव मेहरा",0,481,647,158,262,83,51],["उषा चौहान",1,730,654,107,255,59,50],["अजीत गुप्ता",0,914,642,188,267,85,56],["रीना भट्ट",1,1172,652,120,257,64,50],["निशांत आनंद",0,31,947,162,266,80,54],["मीरा वर्मा",1,268,956,136,257,78,52],["निखिल राणा",0,479,949,161,264,77,51],["लता शर्मा",1,702,955,163,258,78,53],["रमेश तिवारी",0,920,949,175,264,87,48],["अंजलि पाल",1,1153,955,158,258,72,53],["हेमंत सेन",0,44,1248,136,269,73,55],["राधिका दास",1,266,1250,139,267,76,52],["समीर सिन्हा",0,477,1249,165,268,77,55],["सौम्या द्विवेदी",1,716,1253,136,264,74,53],["नीरज मिश्रा",0,908,1248,200,269,83,50],["रूपा कपूर",1,1162,1249,139,268,61,54]]],["पक्षीलोक","2d141579",[["हर्ष कुमार",0,28,30,168,271,87,58],["सपना नायक",1,248,47,175,254,87,52],["सुमित जोशी",0,477,30,166,271,85,62],["सोनल सिंह",1,700,45,167,256,84,51],["आकाश पाटिल",0,916,27,184,274,93,55],["सुनीता राय",1,1148,52,167,249,86,50],["जीत पटेल",0,28,332,168,273,86,58],["दिव्या चौधरी",1,251,353,170,252,95,51],["करण जैन",0,470,335,180,270,93,55],["वाणी शेखर",1,702,345,163,260,83,55],["विवेक रावत",0,919,331,178,274,87,54],["कुसुम सैनी",1,1147,340,170,265,85,54],["राजीव मल्होत्रा",0,25,653,174,256,90,54],["अदिति शुक्ला",1,256,659,160,250,80,52],["नरेश चौहान",0,468,644,184,265,92,54],["निशा मेहरा",1,702,661,164,248,85,51],["नमन भट्ट",0,914,649,187,260,92,51],["सोनाली गुप्ता",1,1143,662,177,247,89,50],["गौतम वर्मा",0,27,951,169,262,84,53],["कविता आनंद",1,249,957,173,256,83,51],["नितिन शर्मा",0,476,947,168,266,82,55],["रिया राणा",1,701,954,165,259,73,51],["हरीश पाल",0,917,948,182,265,91,55],["आर्या तिवारी",1,1147,965,169,248,90,47],["दीपेश दास",0,26,1242,172,275,87,57],["रेखा सेन",1,253,1254,166,263,83,53],["पवन द्विवेदी",0,471,1240,178,277,106,54],["साधना सिन्हा",1,697,1245,173,272,93,56],["अशोक कपूर",0,918,1240,180,277,96,59],["सुनैना मिश्रा",1,1141,1245,182,272,93,53]]],["रसोई","549bd5c9",[["आदित्य नायक",0,29,23,166,278,84,72],["अनुपमा कुमार",1,273,45,126,256,64,49],["वसंत सिंह",0,475,32,169,269,82,56],["ममता जोशी",1,706,59,155,242,73,48],["आशीष राय",0,955,27,106,274,55,71],["मीनाक्षी पाटिल",1,1159,43,146,258,82,49],["देवेश चौधरी",0,36,334,152,271,75,58],["राधा पटेल",1,273,340,125,265,61,54],["सागर शेखर",0,477,337,166,268,83,62],["दीया जैन",1,706,331,155,274,74,66],["अर्जुन सैनी",0,928,331,160,274,83,57],["संगीता रावत",1,1153,342,158,263,77,51],["सूरज शुक्ला",0,15,637,193,272,100,64],["शीतल मल्होत्रा",1,269,644,133,265,63,64],["भरत मेहरा",0,470,654,179,255,83,46],["वंदना चौहान",1,712,645,143,264,71,50],["नवल गुप्ता",0,933,637,150,272,76,62],["सुमन भट्ट",1,1146,653,172,256,89,50],["सुरेश आनंद",0,22,947,180,266,80,58],["काजल वर्मा",1,265,958,141,255,66,49],["वीर राणा",0,471,951,178,262,82,57],["नैना शर्मा",1,702,946,163,267,75,64],["रोशन तिवारी",0,941,949,133,264,65,58],["सीमा पाल",1,1154,955,155,258,68,50],["अनिल सेन",0,16,1249,191,268,96,63],["नीलम दास",1,260,1250,151,267,73,66],["अमन सिन्हा",0,473,1250,174,267,74,54],["भावना द्विवेदी",1,699,1260,170,257,79,49],["हरि मिश्रा",0,939,1248,138,269,58,55],["काव्या कपूर",1,1153,1254,158,263,78,52]]],["रोबोटसाथी","3b158823",[["चिराग कुमार",0,33,26,158,275,80,61],["कल्पना नायक",1,262,31,148,270,78,54],["रोहित जोशी",0,496,23,128,278,61,58],["वर्षा सिंह",1,714,30,139,271,73,54],["उदय पाटिल",0,935,25,145,276,75,59],["तन्वी राय",1,1144,27,175,274,80,56],["विक्रम पटेल",0,19,323,185,282,95,65],["पायल चौधरी",1,262,323,147,282,68,56],["यश जैन",0,482,320,156,285,69,58],["सुहानी शेखर",1,691,325,185,280,83,56],["वरुण रावत",0,919,323,177,282,84,53],["नंदिनी सैनी",1,1154,328,155,277,70,54],["धीरज मल्होत्रा",0,37,642,150,267,70,61],["स्वाति शुक्ला",1,261,644,150,265,81,52],["दर्पण चौहान",0,468,640,184,269,86,48],["यामिनी मेहरा",1,724,638,120,271,58,46],["चंदन भट्ट",0,926,639,163,270,71,59],["रानी गुप्ता",1,1175,637,113,272,64,62],["विश्वजीत वर्मा",0,23,948,177,265,84,61],["अद्विका आनंद",1,261,954,150,259,75,57],["आर्यन शर्मा",0,474,953,172,260,79,53],["संध्या राणा",1,704,953,159,260,70,51],["भास्कर पाल",0,934,955,148,258,73,54],["ईशा तिवारी",1,1148,950,167,263,95,55],["सौरभ दास",0,34,1261,155,256,76,48],["पल्लवी सेन",1,254,1266,163,251,85,51],["प्रशांत द्विवेदी",0,482,1256,155,261,73,57],["अनु सिन्हा",1,702,1260,164,257,82,56],["तपन कपूर",0,907,1267,202,250,88,57],["श्रेया मिश्रा",1,1143,1263,177,254,88,52]]],["वनजासूस","9cf066fe",[["रंजन नायक",0,40,29,143,272,77,60],["माया कुमार",1,263,38,145,263,83,53],["धनराज सिंह",0,475,32,170,269,81,49],["हिमानी जोशी",1,717,35,133,266,63,54],["शिवम राय",0,940,28,136,273,74,63],["अर्पिता पाटिल",1,1159,34,145,267,79,49],["गिरिश चौधरी",0,29,329,165,276,85,52],["चित्रा पटेल",1,267,341,138,264,77,54],["भुवन शेखर",0,481,335,157,270,85,60],["शिल्पा जैन",1,705,342,158,263,84,52],["गोविंद सैनी",0,938,329,139,276,67,57],["बिंदु रावत",1,1150,340,164,265,79,53],["मनन शुक्ला",0,26,656,171,253,85,50],["कामिनी मल्होत्रा",1,256,657,160,252,88,52],["प्रवीण मेहरा",0,486,637,147,272,63,50],["मंजरी चौहान",1,709,651,149,258,68,45],["नंदन गुप्ता",0,930,638,156,271,77,64],["मानसी भट्ट",1,1155,645,154,264,78,52],["सत्यम आनंद",0,38,937,147,276,75,61],["स्वरा वर्मा",1,254,944,164,269,96,63],["शरद राणा",0,477,938,166,275,87,52],["टीना शर्मा",1,706,945,156,268,81,54],["दिवाकर तिवारी",0,927,938,161,275,79,58],["साक्षी पाल",1,1157,945,149,268,79,54],["सुनील सेन",0,28,1244,168,273,86,56],["रूही दास",1,260,1251,152,266,83,53],["कुणाल सिन्हा",0,484,1244,152,273,77,58],["सविता द्विवेदी",1,703,1249,162,268,87,54],["हर्षित मिश्रा",0,917,1244,182,273,86,51],["रजनी कपूर",1,1156,1245,151,272,77,56]]],["जादूगर","70389813",[["श्याम कुमार",0,25,35,174,266,95,60],["सुनंदा नायक",1,260,46,151,255,82,50],["गौरव जोशी",0,480,41,159,260,93,57],["पिंकी सिंह",1,703,47,162,254,86,51],["दक्ष पाटिल",0,919,35,177,266,94,64],["बेला राय",1,1144,47,176,254,84,51],["अजय पटेल",0,30,339,164,266,89,53],["सुरभि चौधरी",1,249,348,174,257,94,52],["संदीप जैन",0,476,338,167,267,86,55],["सुधा शेखर",1,701,348,166,257,85,51],["शौर्य रावत",0,914,350,188,255,89,48],["दीपा सैनी",1,1150,350,163,255,78,49],["कार्तिक मल्होत्रा",0,24,650,176,259,92,61],["कमला शुक्ला",1,259,647,154,262,83,57],["रणवीर चौहान",0,463,643,193,266,98,56],["मृदुला मेहरा",1,706,657,155,252,76,51],["सुशील भट्ट",0,925,648,166,261,77,58],["अनिता गुप्ता",1,1145,654,174,255,86,50],["ध्रुव वर्मा",0,29,939,166,274,78,63],["जानकी आनंद",1,245,953,182,260,90,53],["आलोक शर्मा",0,471,944,177,269,102,60],["नीलिमा राणा",1,697,949,174,264,86,51],["सुबोध पाल",0,916,946,183,267,88,59],["प्रतिमा तिवारी",1,1136,945,191,268,95,55],["अनूप दास",0,31,1258,161,259,82,52],["गुंजन सेन",1,255,1266,161,251,81,50],["कन्हैया द्विवेदी",0,479,1261,161,256,92,56],["मोहिनी सिन्हा",1,707,1267,153,250,84,49],["बलवीर कपूर",0,918,1270,180,247,84,50],["आराध्या मिश्रा",1,1147,1264,170,253,91,49]]],["रेलयात्री","d806e825",[["रतन नायक",0,32,26,160,275,95,63],["अमृता कुमार",1,274,35,123,266,64,55],["सुरेंद्र सिंह",0,486,18,148,283,78,45],["शोभा जोशी",1,719,42,130,259,61,51],["जयंत राय",0,947,28,122,273,60,60],["चंपा पाटिल",1,1156,40,151,261,85,52],["मयंक चौधरी",0,26,351,171,254,83,52],["शांति पटेल",1,259,352,154,253,87,49],["नवीन शेखर",0,483,345,154,260,79,54],["शुभ्रा जैन",1,710,354,147,251,77,50],["राकेश सैनी",0,926,352,163,253,69,57],["विशाखा रावत",1,1149,355,165,250,72,49],["अतुल शुक्ला",0,33,631,158,278,87,63],["वसुधा मल्होत्रा",1,261,645,149,264,65,51],["विकास मेहरा",0,486,624,147,285,71,66],["चारु चौहान",1,717,641,134,268,65,53],["बृजेश गुप्ता",0,927,630,162,279,95,56],["तुलसी भट्ट",1,1146,644,171,265,73,54],["संजय आनंद",0,39,945,145,268,78,60],["बबिता वर्मा",1,264,950,143,263,65,52],["महेश राणा",0,472,948,176,265,96,52],["ईरा शर्मा",1,703,947,162,266,92,55],["रघु तिवारी",0,927,941,161,272,99,58],["मेघा पाल",1,1147,948,169,265,99,52],["शंकर सेन",0,24,1250,176,267,68,54],["रोशनी दास",1,251,1258,169,259,85,50],["विजय सिन्हा",0,487,1261,145,256,73,55],["प्रिया द्विवेदी",1,721,1265,126,252,68,50],["शशांक मिश्रा",0,925,1256,166,261,76,46],["वसंतिका कपूर",1,1155,1257,154,260,85,52]]],["महलसेवा","f65fa87f",[["साहिल कुमार",0,46,20,131,281,64,58],["सुजाता नायक",1,279,31,114,270,50,55],["संजीव जोशी",0,498,18,123,283,63,53],["ललिता सिंह",1,721,31,125,270,60,54],["आदर्श पाटिल",0,933,22,150,279,70,54],["आरोही राय",1,1163,32,138,269,51,55],["राजेश पटेल",0,61,340,101,265,44,52],["कोमल चौधरी",1,271,352,129,253,56,50],["प्रतीक जैन",0,487,339,145,266,73,49],["बिंदिया शेखर",1,731,349,105,256,46,53],["सचिन रावत",0,943,342,129,263,61,52],["परी सैनी",1,1169,350,126,255,60,51],["अक्षय मल्होत्रा",0,25,652,174,257,79,51],["तृप्ति शुक्ला",1,270,653,132,256,60,51],["गगन चौहान",0,509,643,101,266,50,50],["मधुरिमा मेहरा",1,724,655,120,254,59,52],["वैभव भट्ट",0,944,644,127,265,59,51],["रेवती गुप्ता",1,1162,653,140,256,59,50],["ऋषभ वर्मा",0,48,946,127,267,57,51],["रंजना आनंद",1,280,953,112,260,57,52],["चेतन शर्मा",0,487,952,145,261,61,52],["पूनम राणा",1,714,956,139,257,63,51],["आनंद पाल",0,948,944,120,269,51,53],["प्राची तिवारी",1,1165,957,134,256,59,52],["उमेश दास",0,59,1247,105,270,50,53],["पुष्पा सेन",1,266,1254,139,263,62,53],["जय द्विवेदी",0,501,1252,118,265,58,50],["संजना सिन्हा",1,730,1258,108,259,56,51],["ललित कपूर",0,935,1253,146,264,67,53],["जया मिश्रा",1,1172,1258,119,259,55,53]]],["फ़िल्मदल","da07d0a1",[["संकल्प नायक",0,20,34,184,267,83,55],["नम्रता कुमार",1,266,39,139,262,65,52],["प्रीतम सिंह",0,475,31,170,270,66,53],["अनामिका जोशी",1,721,34,125,267,62,59],["शुभम राय",0,924,36,168,265,71,54],["पावनी पाटिल",1,1152,38,160,263,71,53],["अनमोल चौधरी",0,21,336,182,269,86,53],["विद्या पटेल",1,266,344,140,261,60,52],["निहाल शेखर",0,480,336,159,269,80,56],["चाँदनी जैन",1,713,345,142,260,72,52],["दिशांत सैनी",0,914,336,187,269,69,57],["धरा रावत",1,1164,344,135,261,67,51],["पराग शुक्ला",0,27,636,169,273,87,56],["आशा द्विवेदी",1,253,647,166,262,77,53],["पुलकित मेहरा",0,487,643,145,266,58,52],["किरण कपूर",1,708,647,152,262,68,52],["निरंजन गुप्ता",0,919,638,177,271,84,60],["ज्योति नायक",1,1146,650,171,259,83,51],["गोपाल आनंद",0,14,946,196,267,85,51],["वैदेही सिंह",1,265,949,141,264,67,57],["नीरव राणा",0,470,946,179,267,59,53],["शिवानी राय",1,699,953,170,260,61,51],["प्रकाश तिवारी",0,926,947,164,266,72,51],["गौरी चौधरी",1,1152,948,160,265,70,55],["अंश सेन",0,26,1253,172,264,82,56],["अनन्या शेखर",1,258,1256,155,261,78,52],["अमर सिन्हा",0,470,1248,180,269,84,55],["रितिका सैनी",1,696,1259,176,258,83,50],["विशाल मिश्रा",0,923,1252,170,265,76,55],["गरिमा शुक्ला",1,1145,1254,173,263,87,52]]],["अंतरिक्ष","1b6a5b5c",[["कमल कुमार",0,42,38,140,263,73,59],["आरती मेहरा",1,259,36,154,265,82,59],["जतिन जोशी",0,488,40,143,261,73,56],["प्रीति गुप्ता",1,718,41,132,260,63,55],["तरुण पाटिल",0,949,34,118,267,63,62],["मधु आनंद",1,1153,36,157,265,79,63],["राजन पटेल",0,24,338,176,267,98,58],["मीना राणा",1,275,340,121,265,65,60],["तेजस जैन",0,475,338,170,267,85,55],["नीरा तिवारी",1,696,338,175,267,93,61],["माधव रावत",0,942,341,131,264,65,55],["तारा सेन",1,1158,334,148,271,81,60],["दीपक मल्होत्रा",0,23,645,178,264,86,59],["गीतिका सिन्हा",1,247,643,178,266,87,58],["विनय चौहान",0,471,642,177,267,88,61],["रश्मि मिश्रा",1,688,643,192,266,98,60],["मनोज भट्ट",0,929,644,158,265,77,60],["उषा कुमार",1,1156,645,152,264,79,53],["राघव वर्मा",0,36,957,151,256,78,52],["रीना जोशी",1,251,957,169,256,99,53],["रवि शर्मा",0,469,954,182,259,95,53],["मीरा पाटिल",1,712,955,143,258,75,47],["केशव पाल",0,923,955,170,258,85,53],["लता पटेल",1,1147,958,169,255,78,56],["मोहित दास",0,35,1248,154,269,86,60],["अंजलि जैन",1,256,1249,160,268,83,66],["शेखर द्विवेदी",0,484,1249,151,268,72,54],["राधिका रावत",1,696,1248,175,269,85,56],["अभय कपूर",0,928,1247,159,270,78,62],["सौम्या मल्होत्रा",1,1156,1250,152,267,67,64]]],["मछुआरे","8c028854",[["आरव नायक",0,48,25,128,276,64,64],["रूपा चौहान",1,271,29,129,272,67,54],["अजीत सिंह",0,467,24,185,277,88,56],["सपना भट्ट",1,710,33,147,268,68,53],["निशांत राय",0,939,20,138,281,69,51],["सोनल वर्मा",1,1175,27,113,274,55,59],["निखिल चौधरी",0,32,321,159,284,81,56],["सुनीता शर्मा",1,267,335,137,270,72,55],["रमेश शेखर",0,487,325,146,280,76,62],["दिव्या पाल",1,705,319,157,286,86,67],["हेमंत सैनी",0,923,327,170,278,87,58],["वाणी दास",1,1160,337,144,268,71,53],["समीर शुक्ला",0,30,638,164,271,94,60],["कुसुम द्विवेदी",1,271,646,130,263,72,52],["नीरज मेहरा",0,474,641,172,268,84,55],["अदिति कपूर",1,713,649,141,260,72,51],["हर्ष गुप्ता",0,935,641,146,268,87,62],["निशा नायक",1,1157,649,149,260,72,52],["सुमित आनंद",0,38,936,147,277,80,60],["सोनाली सिंह",1,268,950,135,263,76,52],["आकाश राणा",0,482,936,155,277,70,54],["कविता राय",1,706,951,155,262,72,51],["जीत तिवारी",0,935,943,146,270,82,60],["रिया चौधरी",1,1148,948,167,265,75,53],["करण सेन",0,30,1278,164,239,77,41],["आर्या शेखर",1,263,1287,146,230,78,45],["विवेक सिन्हा",0,469,1271,182,246,89,43],["रेखा सैनी",1,705,1284,157,233,83,45],["राजीव मिश्रा",0,942,1272,132,245,59,53],["साधना शुक्ला",1,1173,1279,117,238,60,50]]],["मुखौटाउत्सव","502bebab",[["नरेश कुमार",0,24,30,175,271,98,53],["सुनैना मेहरा",1,258,31,155,270,77,52],["नमन जोशी",0,475,32,170,269,96,52],["अनुपमा गुप्ता",1,710,42,147,259,76,45],["गौतम पाटिल",0,923,32,169,269,88,61],["ममता आनंद",1,1146,45,172,256,81,48],["नितिन पटेल",0,38,340,148,265,84,58],["मीनाक्षी राणा",1,252,346,168,259,91,47],["हरीश जैन",0,471,338,177,267,78,53],["राधा तिवारी",1,707,349,153,256,79,45],["दीपेश रावत",0,916,336,184,269,99,54],["दीया सेन",1,1151,346,161,259,80,47],["पवन मल्होत्रा",0,25,640,174,269,75,54],["संगीता सिन्हा",1,254,645,163,264,73,49],["अशोक चौहान",0,473,642,174,267,82,55],["शीतल मिश्रा",1,702,638,163,271,84,59],["आदित्य भट्ट",0,911,641,194,268,99,51],["वंदना कुमार",1,1152,648,160,261,86,48],["वसंत वर्मा",0,22,944,179,269,90,56],["सुमन जोशी",1,252,954,168,259,94,50],["आशीष शर्मा",0,475,948,170,265,93,54],["काजल पाटिल",1,679,956,209,257,101,48],["देवेश पाल",0,932,949,152,264,79,49],["नैना पटेल",1,1150,956,163,257,77,47],["सागर दास",0,29,1242,165,275,80,53],["सीमा जैन",1,244,1245,184,272,94,50],["अर्जुन द्विवेदी",0,472,1248,175,269,96,59],["नीलम रावत",1,702,1248,164,269,80,50],["सूरज कपूर",0,933,1242,149,275,87,56],["भावना मल्होत्रा",1,1142,1250,180,267,109,49]]],["वनवैद्य","72a23db1",[["भरत नायक",0,35,34,154,267,80,56],["काव्या चौहान",1,273,42,125,259,66,51],["नवल सिंह",0,475,45,170,256,90,47],["कल्पना भट्ट",1,709,44,149,257,77,54],["सुरेश राय",0,926,34,163,267,89,55],["वर्षा वर्मा",1,1152,45,159,256,85,50],["वीर चौधरी",0,34,334,155,271,84,58],["तन्वी शर्मा",1,256,339,159,266,93,55],["रोशन शेखर",0,476,336,167,269,94,57],["पायल पाल",1,710,340,148,265,72,52],["अनिल सैनी",0,935,336,145,269,89,59],["सुहानी दास",1,1164,348,136,257,74,52],["अमन शुक्ला",0,26,642,171,267,104,57],["नंदिनी द्विवेदी",1,263,652,145,257,75,50],["हरि मेहरा",0,482,640,155,269,79,56],["स्वाति कपूर",1,703,654,161,255,91,51],["चिराग गुप्ता",0,925,643,165,266,83,48],["यामिनी नायक",1,1161,651,142,258,80,51],["रोहित आनंद",0,29,952,166,261,91,54],["रानी सिंह",1,259,954,154,259,79,52],["उदय राणा",0,476,953,168,260,83,48],["अद्विका राय",1,710,956,148,257,77,50],["विक्रम तिवारी",0,921,950,173,263,95,43],["संध्या चौधरी",1,1164,953,136,260,74,52],["यश सेन",0,37,1247,149,270,81,59],["ईशा शेखर",1,257,1254,157,263,86,51],["वरुण सिन्हा",0,474,1248,172,269,89,55],["पल्लवी सैनी",1,719,1254,129,263,67,53],["धीरज मिश्रा",0,925,1251,166,266,78,49],["अनु शुक्ला",1,1152,1257,159,260,75,52]]],["आज़ादी","3db465b2",[["दर्पण कुमार",0,41,30,141,271,73,59],["श्रेया मेहरा",1,276,41,120,260,69,52],["चंदन जोशी",0,495,30,129,271,63,52],["माया गुप्ता",1,716,41,136,260,61,52],["विश्वजीत पाटिल",0,942,29,131,272,69,56],["हिमानी आनंद",1,1169,37,126,264,62,54],["आर्यन पटेल",0,26,341,171,264,87,54],["अर्पिता राणा",1,269,343,133,262,67,51],["भास्कर जैन",0,507,338,105,267,52,56],["चित्रा तिवारी",1,710,345,148,260,74,51],["सौरभ रावत",0,947,341,122,264,61,44],["शिल्पा सेन",1,1160,342,144,263,72,52],["प्रशांत मल्होत्रा",0,40,642,144,267,83,52],["बिंदु सिन्हा",1,247,647,177,262,83,52],["तपन चौहान",0,489,638,141,271,66,56],["कामिनी मिश्रा",1,724,642,119,267,58,52],["रंजन भट्ट",0,941,638,133,271,62,55],["मंजरी कुमार",1,1165,641,134,268,72,54],["धनराज वर्मा",0,54,946,115,267,59,51],["मानसी जोशी",1,255,948,162,265,82,42],["शिवम शर्मा",0,484,947,151,266,75,57],["स्वरा पाटिल",1,710,955,147,258,71,50],["गिरिश पाल",0,931,952,153,261,71,56],["टीना पटेल",1,1174,953,115,260,59,51],["भुवन दास",0,28,1250,167,267,96,56],["साक्षी जैन",1,269,1252,133,265,68,51],["गोविंद द्विवेदी",0,496,1251,127,266,62,47],["रूही रावत",1,710,1251,148,266,73,52],["मनन कपूर",0,946,1251,123,266,58,56],["सविता मल्होत्रा",1,1151,1254,162,263,77,53]]],["आपातसेवा","8aa338ff",[["प्रवीण नायक",0,49,31,125,270,64,56],["रजनी चौहान",1,263,50,145,251,81,52],["नंदन सिंह",0,487,31,145,270,71,48],["सुनंदा भट्ट",1,734,39,99,262,48,45],["सत्यम राय",0,922,34,172,267,100,57],["पिंकी वर्मा",1,1155,38,153,263,80,57],["शरद चौधरी",0,30,332,164,273,79,49],["बेला शर्मा",1,273,345,126,260,71,58],["दिवाकर शेखर",0,471,335,178,270,88,58],["सुरभि पाल",1,707,349,153,256,77,51],["सुनील सैनी",0,948,335,119,270,57,61],["सुधा दास",1,1152,339,159,266,75,62],["कुणाल शुक्ला",0,36,646,152,263,73,57],["दीपा द्विवेदी",1,277,650,118,259,55,45],["हर्षित मेहरा",0,471,643,178,266,66,58],["कमला कपूर",1,715,645,138,264,70,58],["श्याम गुप्ता",0,921,641,173,268,78,54],["मृदुला नायक",1,1158,650,147,259,81,58],["गौरव आनंद",0,31,946,162,267,77,64],["अनिता सिंह",1,255,955,161,258,73,51],["दक्ष राणा",0,487,946,146,267,72,53],["जानकी राय",1,716,948,136,265,72,49],["अजय तिवारी",0,921,949,173,264,94,55],["नीलिमा चौधरी",1,1155,953,153,260,82,53],["संदीप सेन",0,23,1251,178,266,76,54],["प्रतिमा शेखर",1,277,1256,117,261,57,58],["शौर्य सिन्हा",0,479,1254,162,263,77,46],["गुंजन सैनी",1,718,1252,132,265,75,57],["कार्तिक मिश्रा",0,929,1247,158,270,76,48],["मोहिनी शुक्ला",1,1152,1265,160,252,82,52]]],["बौनालोक","d0a80a1c",[["रणवीर कुमार",0,34,29,156,272,76,67],["आराध्या मेहरा",1,270,44,132,257,70,45],["सुशील जोशी",0,470,48,179,253,88,41],["अमृता गुप्ता",1,712,35,144,266,72,48],["ध्रुव पाटिल",0,940,31,135,270,114,47],["शोभा आनंद",1,1157,32,150,269,84,44],["आलोक पटेल",0,18,340,187,265,46,59],["चंपा राणा",1,255,362,161,243,94,53],["सुबोध जैन",0,485,349,149,256,71,46],["शांति तिवारी",1,706,352,156,253,83,41],["अनूप रावत",0,934,356,147,249,77,44],["शुभ्रा सेन",1,1148,356,167,249,75,39],["कन्हैया मल्होत्रा",0,24,631,176,278,88,50],["विशाखा सिन्हा",1,259,639,154,270,75,42],["बलवीर चौहान",0,474,643,171,266,90,68],["वसुधा मिश्रा",1,693,643,181,266,103,54],["रतन भट्ट",0,925,640,166,269,86,53],["चारु कुमार",1,1146,653,171,256,83,47],["सुरेंद्र वर्मा",0,25,963,174,250,96,43],["तुलसी जोशी",1,252,974,168,239,80,36],["जयंत शर्मा",0,475,963,169,250,83,50],["बबिता पाटिल",1,702,960,164,253,78,54],["मयंक पाल",0,909,961,197,252,106,63],["ईरा पटेल",1,1151,964,161,249,76,44],["नवीन दास",0,40,1251,143,266,77,44],["मेघा जैन",1,252,1253,168,264,72,39],["राकेश द्विवेदी",0,465,1245,189,272,98,54],["रोशनी रावत",1,695,1259,178,258,82,43],["अतुल कपूर",0,934,1252,148,265,83,66],["प्रिया मल्होत्रा",1,1147,1248,169,269,107,46]]],["विद्यालय","4c38691c",[["विकास नायक",0,41,19,141,282,75,56],["वसंतिका चौहान",1,279,22,113,279,55,54],["बृजेश सिंह",0,503,29,114,272,65,58],["सुजाता भट्ट",1,715,39,137,262,71,52],["संजय राय",0,936,20,144,281,64,50],["ललिता वर्मा",1,1166,21,132,280,67,55],["महेश चौधरी",0,40,307,143,298,73,64],["आरोही शर्मा",1,271,319,130,286,66,56],["रघु शेखर",0,489,307,142,298,62,53],["कोमल पाल",1,714,316,140,289,70,56],["शंकर सैनी",0,941,309,133,296,78,67],["बिंदिया दास",1,1164,317,135,288,68,57],["विजय शुक्ला",0,35,638,154,271,73,54],["परी द्विवेदी",1,272,643,128,266,61,52],["शशांक मेहरा",0,499,646,121,263,57,55],["तृप्ति कपूर",1,720,653,127,256,72,51],["साहिल गुप्ता",0,931,639,153,270,60,54],["मधुरिमा नायक",1,1160,649,143,260,66,51],["संजीव आनंद",0,57,965,110,248,58,56],["रेवती सिंह",1,260,971,152,242,76,47],["आदर्श राणा",0,506,956,107,257,51,50],["रंजना राय",1,717,964,133,249,64,49],["राजेश तिवारी",0,934,973,147,240,73,49],["पूनम चौधरी",1,1164,975,136,238,70,47],["प्रतीक सेन",0,36,1266,152,251,74,45],["प्राची शेखर",1,265,1270,141,247,64,48],["सचिन सिन्हा",0,497,1268,126,249,64,56],["पुष्पा सैनी",1,717,1278,133,239,69,47],["अक्षय मिश्रा",0,931,1264,154,253,75,50],["संजना शुक्ला",1,1157,1272,150,245,62,49]]],["खोजीदल","2a670433",[["गगन कुमार",0,35,28,153,273,84,62],["जया मेहरा",1,267,38,137,263,78,52],["वैभव जोशी",0,491,31,138,270,68,50],["नम्रता गुप्ता",1,726,38,116,263,64,53],["ऋषभ पाटिल",0,943,29,130,272,69,57],["अनामिका आनंद",1,1159,30,145,271,74,50],["चेतन पटेल",0,43,331,138,274,74,58],["पावनी राणा",1,259,335,154,270,91,58],["आनंद जैन",0,480,340,159,265,79,49],["विद्या तिवारी",1,710,339,148,266,72,54],["उमेश रावत",0,931,330,153,275,85,60],["चाँदनी सेन",1,1165,337,133,268,64,53],["जय मल्होत्रा",0,33,641,157,268,79,53],["धरा सिन्हा",1,263,649,145,260,88,52],["ललित चौहान",0,486,647,147,262,73,47],["आशा मल्होत्रा",1,710,654,147,255,65,48],["संकल्प भट्ट",0,914,645,188,264,103,56],["किरण चौहान",1,1167,650,130,259,71,51],["प्रीतम वर्मा",0,41,947,141,266,74,56],["ज्योति भट्ट",1,252,958,168,255,85,52],["शुभम शर्मा",0,471,950,178,263,95,54],["वैदेही वर्मा",1,719,957,130,256,73,51],["अनमोल पाल",0,919,947,178,266,82,57],["शिवानी शर्मा",1,1160,956,143,257,72,51],["निहाल दास",0,37,1255,150,262,79,54],["गौरी पाल",1,256,1259,159,258,80,51],["दिशांत द्विवेदी",0,469,1245,181,272,94,53],["अनन्या दास",1,718,1256,132,261,66,48],["पराग कपूर",0,922,1254,172,263,90,57],["रितिका द्विवेदी",1,1151,1262,162,255,80,51]]],["शिल्पकार","66851652",[["पुलकित नायक",0,39,3,145,298,72,63],["गरिमा कपूर",1,270,7,131,294,66,62],["निरंजन सिंह",0,483,3,154,298,76,64],["आरती नायक",1,708,15,152,286,79,59],["गोपाल राय",0,934,3,147,298,78,70],["प्रीति सिंह",1,1154,8,156,293,86,62],["नीरव चौधरी",0,30,342,163,263,79,55],["मधु राय",1,263,339,145,266,71,55],["प्रकाश शेखर",0,481,336,157,269,75,51],["मीना चौधरी",1,711,348,145,257,73,50],["अंश सैनी",0,925,334,165,271,77,56],["नीरा शेखर",1,1164,343,136,262,64,54],["अमर शुक्ला",0,27,617,170,292,80,62],["तारा सैनी",1,267,641,137,268,66,53],["विशाल मेहरा",0,477,639,166,270,76,50],["गीतिका शुक्ला",1,707,639,154,270,74,54],["कमल गुप्ता",0,926,622,163,287,72,56],["रश्मि मेहरा",1,1158,632,147,277,78,57],["जतिन आनंद",0,30,954,163,259,78,54],["उषा गुप्ता",1,264,966,144,247,69,50],["तरुण राणा",0,472,950,176,263,69,50],["रीना आनंद",1,709,964,149,249,73,49],["राजन तिवारी",0,939,957,138,256,66,53],["मीरा राणा",1,1157,958,150,255,78,52]]],["परीलोक","87029e6b",[["तेजस सेन",0,32,40,159,261,84,54],["लता तिवारी",1,253,48,165,253,90,52],["माधव सिन्हा",0,478,38,164,263,81,59],["अंजलि सेन",1,702,54,163,247,83,49],["दीपक मिश्रा",0,926,44,163,257,87,56],["राधिका सिन्हा",1,1147,45,169,256,81,52],["विनय कुमार",0,29,342,165,263,86,58],["सौम्या मिश्रा",1,254,358,163,247,84,50],["मनोज जोशी",0,475,337,169,268,84,58],["रूपा कुमार",1,703,353,162,252,80,50],["राघव पाटिल",0,925,340,165,265,82,55],["सपना जोशी",1,1149,353,165,252,84,52],["रवि पटेल",0,27,648,170,261,85,55],["सोनल पाटिल",1,251,653,169,256,89,54],["केशव जैन",0,479,651,161,258,79,56],["सुनीता पटेल",1,704,654,160,255,83,52],["मोहित रावत",0,922,647,172,262,87,57],["दिव्या जैन",1,1149,657,165,252,82,51],["शेखर मल्होत्रा",0,27,956,169,257,88,56],["वाणी रावत",1,252,959,168,254,94,51],["अभय चौहान",0,480,951,160,262,81,56],["कुसुम मल्होत्रा",1,698,959,172,254,91,52],["आरव भट्ट",0,922,950,172,263,87,56],["अदिति चौहान",1,1150,962,164,251,84,50],["अजीत वर्मा",0,27,1259,169,258,87,56],["निशा भट्ट",1,250,1268,171,249,86,49],["निशांत शर्मा",0,478,1258,164,259,79,52],["सोनाली वर्मा",1,700,1265,167,252,83,54],["निखिल पाल",0,920,1259,175,258,82,54],["कविता शर्मा",1,1145,1266,174,251,86,51]]],["बिल्लीपुर","9c8164d6",[["रमेश दास",0,31,15,162,286,83,61],["रिया पाल",1,263,31,146,270,69,52],["हेमंत द्विवेदी",0,488,24,144,277,63,46],["आर्या दास",1,716,35,135,266,71,50],["समीर कपूर",0,927,26,161,275,82,50],["रेखा द्विवेदी",1,1141,25,182,276,76,52],["नीरज नायक",0,13,329,197,276,105,54],["साधना कपूर",1,256,336,159,269,80,55],["हर्ष सिंह",0,485,331,150,274,66,49],["सुनैना नायक",1,712,335,144,270,70,56],["सुमित राय",0,928,329,159,276,75,49],["अनुपमा सिंह",1,1148,331,167,274,77,52],["आकाश चौधरी",0,32,637,159,272,87,58],["ममता राय",1,251,644,169,265,76,53],["जीत शेखर",0,481,640,158,269,100,51],["मीनाक्षी चौधरी",1,711,658,146,251,68,45],["करण सैनी",0,932,644,151,265,77,53],["राधा शेखर",1,1153,649,157,260,70,53],["विवेक शुक्ला",0,35,964,154,249,75,45],["दीया सैनी",1,265,973,141,240,68,45],["राजीव मेहरा",0,478,963,164,250,77,49],["संगीता शुक्ला",1,708,967,151,246,74,46],["नरेश गुप्ता",0,916,959,184,254,83,48],["शीतल मेहरा",1,1160,964,144,249,66,48],["नमन आनंद",0,27,1257,170,260,80,54],["वंदना गुप्ता",1,262,1261,147,256,72,51],["गौतम राणा",0,480,1266,159,251,67,43],["सुमन आनंद",1,703,1273,162,244,73,48],["नितिन तिवारी",0,926,1266,164,251,85,49],["काजल राणा",1,1157,1271,150,246,73,49]]],["डिलीवरी","5c87528f",[["हरीश सेन",0,31,28,162,273,98,57],["नैना तिवारी",1,255,38,162,263,86,54],["दीपेश सिन्हा",0,478,35,164,266,82,55],["सीमा सेन",1,713,37,141,264,86,55],["पवन मिश्रा",0,926,27,163,274,92,60],["नीलम सिन्हा",1,1148,36,167,265,94,56],["अशोक कुमार",0,21,336,181,269,89,54],["भावना मिश्रा",1,260,338,152,267,83,57],["आदित्य जोशी",0,488,336,144,269,80,58],["काव्या कुमार",1,711,342,146,263,84,53],["वसंत पाटिल",0,919,340,178,265,88,56],["कल्पना जोशी",1,1147,339,170,266,95,54],["आशीष पटेल",0,33,637,158,272,74,57],["वर्षा पाटिल",1,263,646,146,263,81,57],["देवेश जैन",0,481,638,158,271,84,54],["तन्वी पटेल",1,708,642,152,267,89,53],["सागर रावत",0,927,637,162,272,89,57],["पायल जैन",1,1154,640,156,269,87,58],["अर्जुन मल्होत्रा",0,18,947,187,266,87,40],["सुहानी रावत",1,266,948,139,265,83,55],["सूरज चौहान",0,493,948,134,265,70,57],["नंदिनी मल्होत्रा",1,706,953,156,260,86,54],["भरत भट्ट",0,911,947,193,266,93,57],["स्वाति चौहान",1,1165,950,134,263,71,52],["नवल वर्मा",0,30,1244,164,273,81,59],["यामिनी भट्ट",1,263,1248,146,269,79,54],["सुरेश शर्मा",0,473,1248,174,269,87,55],["रानी वर्मा",1,708,1249,151,268,82,54],["वीर पाल",0,923,1247,169,270,82,56],["अद्विका शर्मा",1,1151,1248,161,269,89,56]]]];
 const originals=[],images10=new Map(),requests10=new Map();
 for(const [category,file,rows] of library10){
 const group=groups9[category]??=[];
 for(const [name,female,x,y,w,h,mx,my] of rows){
 group.push(names9.length);names9.push(name);originals.push({name,female,category,file,x,y,w,h,mx,my})
 }
 }
 const list9=Object.values(groups9).flat();
 // Show a cross-section of the new cast first, then continue by theme.
 const samples=library10.slice(0,2).flatMap(([c])=>groups9[c].slice(0,5)),featured=new Set(samples);
 list9.splice(0,list9.length,...samples,...list9.filter(n=>!featured.has(n)));
 function fetchArt10(i){
 const k=originals[i-66].file;
 if(images10.has(k))return Promise.resolve(images10.get(k));
 if(requests10.has(k))return requests10.get(k);
 const pic=new Image();pic.src='people-'+k+'.webp';
 const job=pic.decode().then(()=>{images10.set(k,pic);return pic}).finally(()=>requests10.delete(k));
 requests10.set(k,job);return job;
 }
 function drawArt10(c,o,p,st){
 c.save();c.globalAlpha*=st.alpha??1;c.translate(st.x,st.y);
 const k=st.h/o.h*(st.noShadow?Math.min(1,.60*o.h/o.w):1);
 c.scale(st.flip?-k:k,k);if(st.rot)c.rotate(st.rot);
 if(!st.noShadow){c.fillStyle='#341e163d';c.beginPath();c.ellipse(0,-1,o.w*.42,4,0,0,2*Math.PI);c.fill()}
 c.translate(-o.w/2,-o.h);
 const act=st.posePass11&&st.action;
 if(!act)c.drawImage(p,o.x,o.y,o.w,o.h,0,0,o.w,o.h);
 else{
  const walk=act==='walk',wave=act==='wave',period=(st.lt||0)*(walk?8:wave?8.4:4.5),swing=Math.sin(period),w=o.w,h=o.h;
  const at=walk?.68:.39,end=walk?1:.74;
  c.drawImage(p,o.x,o.y,w,h*at,0,0,w,h*at);
  
  for(let j=0;j<24;j++){
   const dx=w*j/24,mid=(j+.5)/24,outer=Math.pow(Math.max(0,(Math.abs(mid-.5)-.13)/.37),1.35);
   const strength=walk?Math.tanh((mid-.5)*11):outer*(wave&&mid<.5?0:1);
   const move=walk?Math.min(0,strength*swing)*.045:-strength*(1+swing)*(wave?.046:.024);
   const top=at,bot=end+move; if(!walk)c.drawImage(p,o.x+dx,o.y+h*end,w/24,h*(1-end),dx,h*bot,w/24+.18,h*(1-bot));
   c.drawImage(p,o.x+dx,o.y+h*at,w/24,h*(end-at),dx,h*top,w/24+.18,h*(bot-top));
  }
 }
 c.restore()
 }

 function actor9(i,moving='art'){
 const name=names9[i];
 let rig;
 if(i>=66){
 const f=originals[i-66];rig=C.human((f.female?0:1)*40).rig;rig.acc.original10=i
 }else if(i===26||i===27)rig=StoryVideo.village(2001+i-26,C,P).rig;
 else if(i>=54){rig=C.human(roles9[i-54][1]*40).rig;rig.acc.royalArt=5001+i-54}
 else {rig=structuredClone(villageArt.people[i].rig);delete rig.gaonInk;rig.acc.storyInk=i}
 rig.style='desi2d';rig.villageId=6001+i;
 if(moving!=='art')rig.acc.pose11=moving
 return {rig,name,label:name+({walk:' चल',wave:' अभिवादन',explain:' समझाना'}[moving]||'')}
 }
 function ready9(rig){
 if(rig.acc?.original10)return fetchArt10(rig.acc.original10);return rig.acc?.royalArt?illustration(rig.acc.royalArt):Number.isInteger(rig.acc?.storyInk)?villageArt.ready:Promise.resolve()
 }
 function gallery(){
 const panel=document.createElement('details');
 panel.style.cssText='margin:14px 0;padding:12px;border:1px solid #5886a1;border-radius:14px;background:#102136;color:white';
 panel.innerHTML=`<summary style="font-weight:700;cursor:pointer">देसी 2D • ${list9.length} अलग-अलग किरदार</summary>
 <div style="display:grid;gap:8px;margin:12px 0;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))">
 <label>श्रेणी<select style="width:100%"><option>सभी</option></select></label>
 <label>नाम से खोजें<input type="search" placeholder="नाम या श्रेणी" style="width:100%"></label>
 <label>रूप<select style="width:100%"><option value="art">मूल चित्र</option><option value="walk">चाल • मूल चित्र</option><option value="wave">हाथ हिलाना • मूल चित्र</option><option value="explain">समझाना • मूल चित्र</option></select></label></div>
 <small>चारों रूपों में वही मूल चित्र है। हावभाव हल्के हैं। PNG में स्थिर चित्र मिलेगा।</small>
 <p role="status"></p>
 <div class="unique9" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(154px,100%),1fr));gap:10px"></div>
 <div style="display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:12px"><button type="button">‹ पिछला</button><span></span><button type="button">अगला ›</button></div>`;
 el('story-local').prepend(panel);
 const [group,pose]=panel.querySelectorAll('select'),search=panel.querySelector('input'),grid=panel.querySelector('.unique9'),[prev,next]=panel.querySelectorAll('button'),status=panel.querySelector('p');
 Object.keys(groups9).forEach(k=>group.add(new Option(k,k)));
 let page=0;
 function show(){
 const moving=pose.value!=='art';
 const pool=(groups9[group.value]||list9),q=search.value.trim().normalize(),exact=pool.find(i=>names9[i].normalize()===q);
 const ids=exact!==undefined?[exact]:pool.filter(i=>(names9[i]+" "+(originals[i-66]?.category||"")).normalize().includes(q));
 const pages=Math.ceil(ids.length/10);
 grid.replaceChildren();prev.disabled=!page;next.disabled=page+1>=pages;
 status.textContent=ids.length?((page*10+1)+'–'+Math.min(page*10+10,ids.length)+' / '+ids.length+' किरदार'):'कोई किरदार नहीं मिला। श्रेणी या नाम बदलें।';
 jump.max=Math.max(1,pages);jump.value=page+1;jump.disabled=!pages;pager.textContent=pages?'/ '+pages:'';
 for(const i of ids.slice(page*10,page*10+10)){
 const a=actor9(i,pose.value),card=document.createElement('div'),cv=document.createElement('canvas');
 card.style.cssText='min-width:0;background:#233951;text-align:center;border-radius:12px;padding:6px';
 cv.width=720;cv.height=1200;cv.style.cssText='width:100%;display:block;border-radius:8px;background:radial-gradient(ellipse at center,#fffcf1,#ffe8c9);margin-bottom:6px';
 cv.title=a.name;const title=document.createElement('strong');title.textContent=a.name;
 card.append(cv,title,document.createElement('br'));if(i>=66){const sub=document.createElement('small');sub.textContent=originals[i-66].category;sub.style.cssText='color:#a7d9ee;display:block';card.append(sub)}grid.append(card);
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
 const frame={x:360,y:1152,h:1090,noShadow:true};
 const kind=pose.value;
 const draw11=t=>{const pen=cv.getContext('2d');pen.clearRect(0,0,720,1200);P.draw(pen,a.rig,{...frame,style:'desi2d',action:kind,lt:t,expr:'happy',yaw:32})};
 draw11(0);
 if(moving&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const timer=setInterval(()=>{if(!card.isConnected){clearInterval(timer);return}
 const r=card.getBoundingClientRect();if(panel.open&&r.bottom>0&&r.top<innerHeight&&!document.hidden)draw11(performance.now()/1000)
 },80)
 }
 button('संवाद जोड़ें',()=>{
 const text=input.value.trimEnd()+(input.value.trim()?'\n':'')+a.label+': ';
 if(text.length>12000){status.textContent='कहानी की सीमा पूरी हुई।';return}
 input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();input.setSelectionRange(text.length,text.length);input.scrollTop=input.scrollHeight;
 });
 button('पारदर्शी PNG',()=>download(false));button('हरा PNG',()=>download(true));
 }).catch(()=>{if(card.isConnected){cv.remove();button('फिर खोलें',show)}})
 }
 }
 const jump=document.createElement('input');jump.type='number';jump.min=1;jump.setAttribute('aria-label','पेज नंबर');jump.style.cssText='width:68px;padding:7px;text-align:center';const pager=panel.querySelector('span');pager.before(jump);jump.onchange=()=>{page=Math.max(0,Math.min(+jump.max-1,Math.floor(Number(jump.value)||1)-1));show();group.scrollIntoView({block:'center'})};
 search.oninput=group.onchange=()=>{page=0;show()};pose.onchange=()=>{show()};
 prev.onclick=()=>{page--;show();group.scrollIntoView({block:'center'})};next.onclick=()=>{page++;show();group.scrollIntoView({block:'center'})};
 panel.ontoggle=()=>{if(panel.open&&!grid.childElementCount)show()};
 if(['unique','2000'].includes(new URLSearchParams(location.search).get('cast'))){panel.open=true;requestAnimationFrame(()=>panel.scrollIntoView({block:'center'}))}
 }
 gallery();
 const backdrops11=[["गाँव","76c40204",[[5,5,241,164],[256,5,241,164],[507,5,240,164],[757,5,241,164],[1008,5,241,164],[5,179,241,156],[256,179,241,156],[507,179,240,156],[757,179,241,156],[1008,179,241,156],[5,345,241,153],[256,345,241,153],[507,345,240,153],[757,345,241,153],[1008,345,241,153],[5,508,241,150],[256,508,241,150],[507,508,240,150],[757,508,241,150],[1008,508,241,150],[5,668,241,148],[256,668,241,148],[507,668,240,148],[757,668,241,148],[1008,668,241,148],[5,826,241,142],[256,826,241,142],[507,826,240,142],[757,826,241,142],[1008,826,241,142],[5,978,241,139],[256,978,241,139],[507,978,240,139],[757,978,241,139],[1008,978,241,139],[5,1127,241,122],[256,1127,241,122],[507,1127,240,122],[757,1127,241,122],[1008,1127,241,122]]],["आँगन","4f58efb4",[[5,5,241,146],[256,5,241,146],[507,5,241,146],[758,5,240,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,241,147],[758,161,240,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,241,147],[758,318,240,147],[1008,318,241,147],[5,475,241,146],[256,475,241,146],[507,475,241,146],[758,475,240,146],[1008,475,241,146],[5,631,241,147],[256,631,241,147],[507,631,241,147],[758,631,240,147],[1008,631,241,147],[5,788,241,147],[256,788,241,147],[507,788,241,147],[758,788,240,147],[1008,788,241,147],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["कच्चा घर","0c7ac845",[[5,5,240,147],[255,5,241,147],[506,5,242,147],[758,5,240,147],[1008,5,241,147],[5,162,240,146],[255,162,241,146],[506,162,242,146],[758,162,240,146],[1008,162,241,146],[5,318,240,147],[255,318,241,147],[506,318,242,147],[758,318,240,147],[1008,318,241,147],[5,475,240,147],[255,475,241,147],[506,475,242,147],[758,475,240,147],[1008,475,241,147],[5,632,240,147],[255,632,241,147],[506,632,242,147],[758,632,240,147],[1008,632,241,147],[5,789,240,146],[255,789,241,146],[506,789,242,146],[758,789,240,146],[1008,789,241,146],[5,945,240,147],[255,945,241,147],[506,945,242,147],[758,945,240,147],[1008,945,241,147],[5,1102,240,147],[255,1102,241,147],[506,1102,242,147],[758,1102,240,147],[1008,1102,241,147]]],["रसोई","4cb22513",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,240,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,241,146],[758,162,240,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,241,147],[758,318,240,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,240,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,241,147],[758,632,240,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,241,146],[758,789,240,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["खेत","cf32f66f",[[5,5,240,158],[255,5,242,158],[507,5,240,158],[757,5,241,158],[1008,5,241,158],[5,173,240,160],[255,173,242,160],[507,173,240,160],[757,173,241,160],[1008,173,241,160],[5,343,240,154],[255,343,242,154],[507,343,240,154],[757,343,241,154],[1008,343,241,154],[5,507,240,144],[255,507,242,144],[507,507,240,144],[757,507,241,144],[1008,507,241,144],[5,661,240,139],[255,661,242,139],[507,661,240,139],[757,661,241,139],[1008,661,241,139],[5,810,240,144],[255,810,242,144],[507,810,240,144],[757,810,241,144],[1008,810,241,144],[5,964,240,138],[255,964,242,138],[507,964,240,138],[757,964,241,138],[1008,964,241,138],[5,1112,240,137],[255,1112,242,137],[507,1112,240,137],[757,1112,241,137],[1008,1112,241,137]]],["तालाब","62e5b84a",[[5,5,241,159],[256,5,240,159],[506,5,241,159],[757,5,242,159],[1009,5,240,159],[5,174,241,152],[256,174,240,152],[506,174,241,152],[757,174,242,152],[1009,174,240,152],[5,336,241,146],[256,336,240,146],[506,336,241,146],[757,336,242,146],[1009,336,240,146],[5,492,241,148],[256,492,240,148],[506,492,241,148],[757,492,242,148],[1009,492,240,148],[5,650,241,140],[256,650,240,140],[506,650,241,140],[757,650,242,140],[1009,650,240,140],[5,800,241,139],[256,800,240,139],[506,800,241,139],[757,800,242,139],[1009,800,240,139],[5,949,241,137],[256,949,240,137],[506,949,241,137],[757,949,242,137],[1009,949,240,137],[5,1096,241,153],[256,1096,240,153],[506,1096,241,153],[757,1096,242,153],[1009,1096,240,153]]],["नदी","fb010491",[[5,5,241,146],[256,5,240,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,240,147],[506,161,241,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,240,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,240,147],[506,475,241,147],[757,475,241,147],[1008,475,241,147],[5,632,241,146],[256,632,240,146],[506,632,241,146],[757,632,241,146],[1008,632,241,146],[5,788,241,147],[256,788,240,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,241,147],[256,945,240,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,240,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["स्कूल","0a040757",[[5,5,241,157],[256,5,241,157],[507,5,241,157],[758,5,240,157],[1008,5,241,157],[5,172,241,157],[256,172,241,157],[507,172,241,157],[758,172,240,157],[1008,172,241,157],[5,339,241,156],[256,339,241,156],[507,339,241,156],[758,339,240,156],[1008,339,241,156],[5,505,241,149],[256,505,241,149],[507,505,241,149],[758,505,240,149],[1008,505,241,149],[5,664,241,146],[256,664,241,146],[507,664,241,146],[758,664,240,146],[1008,664,241,146],[5,820,241,144],[256,820,241,144],[507,820,241,144],[758,820,240,144],[1008,820,241,144],[5,974,241,137],[256,974,241,137],[507,974,241,137],[758,974,240,137],[1008,974,241,137],[5,1121,241,128],[256,1121,241,128],[507,1121,241,128],[758,1121,240,128],[1008,1121,241,128]]],["चौपाल","1df91071",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,146],[256,161,241,146],[507,161,240,146],[757,161,241,146],[1008,161,241,146],[5,317,241,148],[256,317,241,148],[507,317,240,148],[757,317,241,148],[1008,317,241,148],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,146],[256,632,241,146],[507,632,240,146],[757,632,241,146],[1008,632,241,146],[5,788,241,147],[256,788,241,147],[507,788,240,147],[757,788,241,147],[1008,788,241,147],[5,945,241,146],[256,945,241,146],[507,945,240,146],[757,945,241,146],[1008,945,241,146],[5,1101,241,148],[256,1101,241,148],[507,1101,240,148],[757,1101,241,148],[1008,1101,241,148]]],["बाग","d87b2d04",[[5,5,240,146],[255,5,241,146],[506,5,241,146],[757,5,242,146],[1009,5,240,146],[5,161,240,146],[255,161,241,146],[506,161,241,146],[757,161,242,146],[1009,161,240,146],[5,317,240,147],[255,317,241,147],[506,317,241,147],[757,317,242,147],[1009,317,240,147],[5,474,240,147],[255,474,241,147],[506,474,241,147],[757,474,242,147],[1009,474,240,147],[5,631,240,147],[255,631,241,147],[506,631,241,147],[757,631,242,147],[1009,631,240,147],[5,788,240,146],[255,788,241,146],[506,788,241,146],[757,788,242,146],[1009,788,240,146],[5,944,240,147],[255,944,241,147],[506,944,241,147],[757,944,242,147],[1009,944,240,147],[5,1101,240,148],[255,1101,241,148],[506,1101,241,148],[757,1101,242,148],[1009,1101,240,148]]],["राजमहल","5a4b8a93",[[5,5,241,147],[256,5,240,147],[506,5,242,147],[758,5,241,147],[1009,5,240,147],[5,162,241,146],[256,162,240,146],[506,162,242,146],[758,162,241,146],[1009,162,240,146],[5,318,241,147],[256,318,240,147],[506,318,242,147],[758,318,241,147],[1009,318,240,147],[5,475,241,147],[256,475,240,147],[506,475,242,147],[758,475,241,147],[1009,475,240,147],[5,632,241,147],[256,632,240,147],[506,632,242,147],[758,632,241,147],[1009,632,240,147],[5,789,241,146],[256,789,240,146],[506,789,242,146],[758,789,241,146],[1009,789,240,146],[5,945,241,147],[256,945,240,147],[506,945,242,147],[758,945,241,147],[1009,945,240,147],[5,1102,241,147],[256,1102,240,147],[506,1102,242,147],[758,1102,241,147],[1009,1102,240,147]]],["दरबार","dafe8409",[[5,5,240,146],[255,5,242,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,240,147],[255,161,242,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,240,146],[255,318,242,146],[507,318,240,146],[757,318,241,146],[1008,318,241,146],[5,474,240,147],[255,474,242,147],[507,474,240,147],[757,474,241,147],[1008,474,241,147],[5,631,240,147],[255,631,242,147],[507,631,240,147],[757,631,241,147],[1008,631,241,147],[5,788,240,147],[255,788,242,147],[507,788,240,147],[757,788,241,147],[1008,788,241,147],[5,945,240,147],[255,945,242,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,240,147],[255,1102,242,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["किला","e94cb8fc",[[5,5,241,146],[256,5,240,146],[506,5,242,146],[758,5,240,146],[1008,5,241,146],[5,161,241,147],[256,161,240,147],[506,161,242,147],[758,161,240,147],[1008,161,241,147],[5,318,241,147],[256,318,240,147],[506,318,242,147],[758,318,240,147],[1008,318,241,147],[5,475,241,147],[256,475,240,147],[506,475,242,147],[758,475,240,147],[1008,475,241,147],[5,632,241,146],[256,632,240,146],[506,632,242,146],[758,632,240,146],[1008,632,241,146],[5,788,241,147],[256,788,240,147],[506,788,242,147],[758,788,240,147],[1008,788,241,147],[5,945,241,147],[256,945,240,147],[506,945,242,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,240,147],[506,1102,242,147],[758,1102,240,147],[1008,1102,241,147]]],["राजकक्ष","d250481b",[[5,5,240,147],[255,5,241,147],[506,5,241,147],[757,5,241,147],[1008,5,241,147],[5,162,240,146],[255,162,241,146],[506,162,241,146],[757,162,241,146],[1008,162,241,146],[5,318,240,147],[255,318,241,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,240,147],[255,475,241,147],[506,475,241,147],[757,475,241,147],[1008,475,241,147],[5,632,240,146],[255,632,241,146],[506,632,241,146],[757,632,241,146],[1008,632,241,146],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["मंदिर","b9aa8f01",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,240,147],[1008,5,241,147],[5,162,241,147],[256,162,241,147],[507,162,241,147],[758,162,240,147],[1008,162,241,147],[5,319,241,146],[256,319,241,146],[507,319,241,146],[758,319,240,146],[1008,319,241,146],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,240,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,241,147],[758,632,240,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,241,146],[758,789,240,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["आश्रम","c418c2f1",[[5,5,240,146],[255,5,242,146],[507,5,240,146],[757,5,242,146],[1009,5,240,146],[5,161,240,147],[255,161,242,147],[507,161,240,147],[757,161,242,147],[1009,161,240,147],[5,318,240,147],[255,318,242,147],[507,318,240,147],[757,318,242,147],[1009,318,240,147],[5,475,240,147],[255,475,242,147],[507,475,240,147],[757,475,242,147],[1009,475,240,147],[5,632,240,146],[255,632,242,146],[507,632,240,146],[757,632,242,146],[1009,632,240,146],[5,788,240,147],[255,788,242,147],[507,788,240,147],[757,788,242,147],[1009,788,240,147],[5,945,240,147],[255,945,242,147],[507,945,240,147],[757,945,242,147],[1009,945,240,147],[5,1102,240,147],[255,1102,242,147],[507,1102,240,147],[757,1102,242,147],[1009,1102,240,147]]],["देवलोक","e14e66f4",[[5,5,270,147],[285,5,218,147],[513,5,232,147],[755,5,247,147],[1012,5,237,147],[5,162,270,146],[285,162,218,146],[513,162,232,146],[755,162,247,146],[1012,162,237,146],[5,318,270,147],[285,318,218,147],[513,318,232,147],[755,318,247,147],[1012,318,237,147],[5,475,270,147],[285,475,218,147],[513,475,232,147],[755,475,247,147],[1012,475,237,147],[5,632,270,145],[285,632,218,145],[513,632,232,145],[755,632,247,145],[1012,632,237,145],[5,787,270,147],[285,787,218,147],[513,787,232,147],[755,787,247,147],[1012,787,237,147],[5,944,270,147],[285,944,218,147],[513,944,232,147],[755,944,247,147],[1012,944,237,147],[5,1101,270,148],[285,1101,218,148],[513,1101,232,148],[755,1101,247,148],[1012,1101,237,148]]],["पाताल","e4e48dcc",[[5,5,240,146],[255,5,242,146],[507,5,240,146],[757,5,242,146],[1009,5,240,146],[5,161,240,147],[255,161,242,147],[507,161,240,147],[757,161,242,147],[1009,161,240,147],[5,318,240,146],[255,318,242,146],[507,318,240,146],[757,318,242,146],[1009,318,240,146],[5,474,240,147],[255,474,242,147],[507,474,240,147],[757,474,242,147],[1009,474,240,147],[5,631,240,147],[255,631,242,147],[507,631,240,147],[757,631,242,147],[1009,631,240,147],[5,788,240,147],[255,788,242,147],[507,788,240,147],[757,788,242,147],[1009,788,240,147],[5,945,240,147],[255,945,242,147],[507,945,240,147],[757,945,242,147],[1009,945,240,147],[5,1102,240,147],[255,1102,242,147],[507,1102,240,147],[757,1102,242,147],[1009,1102,240,147]]],["खजाना","f0a0134a",[[5,5,240,146],[255,5,242,146],[507,5,242,146],[759,5,239,146],[1008,5,241,146],[5,161,240,146],[255,161,242,146],[507,161,242,146],[759,161,239,146],[1008,161,241,146],[5,317,240,147],[255,317,242,147],[507,317,242,147],[759,317,239,147],[1008,317,241,147],[5,474,240,147],[255,474,242,147],[507,474,242,147],[759,474,239,147],[1008,474,241,147],[5,631,240,147],[255,631,242,147],[507,631,242,147],[759,631,239,147],[1008,631,241,147],[5,788,240,146],[255,788,242,146],[507,788,242,146],[759,788,239,146],[1008,788,241,146],[5,944,240,147],[255,944,242,147],[507,944,242,147],[759,944,239,147],[1008,944,241,147],[5,1101,240,148],[255,1101,242,148],[507,1101,242,148],[759,1101,239,148],[1008,1101,241,148]]],["युद्धभूमि","6bc5769e",[[5,5,240,146],[255,5,241,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,240,146],[255,161,241,146],[506,161,241,146],[757,161,241,146],[1008,161,241,146],[5,317,240,147],[255,317,241,147],[506,317,241,147],[757,317,241,147],[1008,317,241,147],[5,474,240,147],[255,474,241,147],[506,474,241,147],[757,474,241,147],[1008,474,241,147],[5,631,240,147],[255,631,241,147],[506,631,241,147],[757,631,241,147],[1008,631,241,147],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["जंगल","f474a1cd",[[5,5,240,147],[255,5,241,147],[506,5,241,147],[757,5,240,147],[1007,5,242,147],[5,162,240,146],[255,162,241,146],[506,162,241,146],[757,162,240,146],[1007,162,242,146],[5,318,240,147],[255,318,241,147],[506,318,241,147],[757,318,240,147],[1007,318,242,147],[5,475,240,147],[255,475,241,147],[506,475,241,147],[757,475,240,147],[1007,475,242,147],[5,632,240,146],[255,632,241,146],[506,632,241,146],[757,632,240,146],[1007,632,242,146],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,240,147],[1007,788,242,147],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,240,147],[1007,945,242,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,240,147],[1007,1102,242,147]]],["झरना","68ae90d0",[[5,5,240,146],[255,5,241,146],[506,5,242,146],[758,5,241,146],[1009,5,240,146],[5,161,240,147],[255,161,241,147],[506,161,242,147],[758,161,241,147],[1009,161,240,147],[5,318,240,147],[255,318,241,147],[506,318,242,147],[758,318,241,147],[1009,318,240,147],[5,475,240,146],[255,475,241,146],[506,475,242,146],[758,475,241,146],[1009,475,240,146],[5,631,240,148],[255,631,241,148],[506,631,242,148],[758,631,241,148],[1009,631,240,148],[5,789,240,145],[255,789,241,145],[506,789,242,145],[758,789,241,145],[1009,789,240,145],[5,944,240,148],[255,944,241,148],[506,944,242,148],[758,944,241,148],[1009,944,240,148],[5,1102,240,147],[255,1102,241,147],[506,1102,242,147],[758,1102,241,147],[1009,1102,240,147]]],["हिमालय","b9c9ed05",[[5,5,240,146],[255,5,241,146],[506,5,241,146],[757,5,242,146],[1009,5,240,146],[5,161,240,146],[255,161,241,146],[506,161,241,146],[757,161,242,146],[1009,161,240,146],[5,317,240,147],[255,317,241,147],[506,317,241,147],[757,317,242,147],[1009,317,240,147],[5,474,240,147],[255,474,241,147],[506,474,241,147],[757,474,242,147],[1009,474,240,147],[5,631,240,147],[255,631,241,147],[506,631,241,147],[757,631,242,147],[1009,631,240,147],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,242,147],[1009,788,240,147],[5,945,240,146],[255,945,241,146],[506,945,241,146],[757,945,242,146],[1009,945,240,146],[5,1101,240,148],[255,1101,241,148],[506,1101,241,148],[757,1101,242,148],[1009,1101,240,148]]],["पहाड़","2f09b7eb",[[5,5,241,146],[256,5,241,146],[507,5,241,146],[758,5,240,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,241,147],[758,161,240,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,241,147],[758,318,240,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,240,147],[1008,475,241,147],[5,632,241,146],[256,632,241,146],[507,632,241,146],[758,632,240,146],[1008,632,241,146],[5,788,241,147],[256,788,241,147],[507,788,241,147],[758,788,240,147],[1008,788,241,147],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["रेगिस्तान","20f26aa9",[[5,5,241,146],[256,5,240,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,240,147],[506,161,241,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,240,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,241,146],[256,475,240,146],[506,475,241,146],[757,475,241,146],[1008,475,241,146],[5,631,241,148],[256,631,240,148],[506,631,241,148],[757,631,241,148],[1008,631,241,148],[5,789,241,146],[256,789,240,146],[506,789,241,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,240,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,240,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["समुद्र","ed8fca02",[[5,5,240,146],[255,5,241,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,240,147],[255,161,241,147],[506,161,241,147],[757,161,241,147],[1008,161,241,147],[5,318,240,147],[255,318,241,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,240,146],[255,475,241,146],[506,475,241,146],[757,475,241,146],[1008,475,241,146],[5,631,240,147],[255,631,241,147],[506,631,241,147],[757,631,241,147],[1008,631,241,147],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["परीलोक","54e50c39",[[5,5,240,145],[255,5,241,145],[506,5,243,145],[759,5,240,145],[1009,5,240,145],[5,160,240,147],[255,160,241,147],[506,160,243,147],[759,160,240,147],[1009,160,240,147],[5,317,240,147],[255,317,241,147],[506,317,243,147],[759,317,240,147],[1009,317,240,147],[5,474,240,147],[255,474,241,147],[506,474,243,147],[759,474,240,147],[1009,474,240,147],[5,631,240,147],[255,631,241,147],[506,631,243,147],[759,631,240,147],[1009,631,240,147],[5,788,240,147],[255,788,241,147],[506,788,243,147],[759,788,240,147],[1009,788,240,147],[5,945,240,146],[255,945,241,146],[506,945,243,146],[759,945,240,146],[1009,945,240,146],[5,1101,240,148],[255,1101,241,148],[506,1101,243,148],[759,1101,240,148],[1009,1101,240,148]]],["जललोक","adb54f3b",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,146],[256,161,241,146],[507,161,240,146],[757,161,241,146],[1008,161,241,146],[5,317,241,148],[256,317,241,148],[507,317,240,148],[757,317,241,148],[1008,317,241,148],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,146],[256,632,241,146],[507,632,240,146],[757,632,241,146],[1008,632,241,146],[5,788,241,147],[256,788,241,147],[507,788,240,147],[757,788,241,147],[1008,788,241,147],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["आकाश","b83b8f0f",[[5,5,243,150],[258,5,240,150],[508,5,240,150],[758,5,240,150],[1008,5,241,150],[5,165,243,143],[258,165,240,143],[508,165,240,143],[758,165,240,143],[1008,165,241,143],[5,318,243,147],[258,318,240,147],[508,318,240,147],[758,318,240,147],[1008,318,241,147],[5,475,243,148],[258,475,240,148],[508,475,240,148],[758,475,240,148],[1008,475,241,148],[5,633,243,146],[258,633,240,146],[508,633,240,146],[758,633,240,146],[1008,633,241,146],[5,789,243,146],[258,789,240,146],[508,789,240,146],[758,789,240,146],[1008,789,241,146],[5,945,243,146],[258,945,240,146],[508,945,240,146],[758,945,240,146],[1008,945,241,146],[5,1101,243,148],[258,1101,240,148],[508,1101,240,148],[758,1101,240,148],[1008,1101,241,148]]],["काली रात","3ba00512",[[5,5,240,147],[255,5,241,147],[506,5,241,147],[757,5,242,147],[1009,5,240,147],[5,162,240,146],[255,162,241,146],[506,162,241,146],[757,162,242,146],[1009,162,240,146],[5,318,240,147],[255,318,241,147],[506,318,241,147],[757,318,242,147],[1009,318,240,147],[5,475,240,147],[255,475,241,147],[506,475,241,147],[757,475,242,147],[1009,475,240,147],[5,632,240,147],[255,632,241,147],[506,632,241,147],[757,632,242,147],[1009,632,240,147],[5,789,240,146],[255,789,241,146],[506,789,241,146],[757,789,242,146],[1009,789,240,146],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,242,147],[1009,945,240,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,242,147],[1009,1102,240,147]]],["भूतिया हवेली","1b2f881e",[[5,5,241,147],[256,5,241,147],[507,5,240,147],[757,5,241,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,240,146],[757,162,241,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["खंडहर","c9db2f55",[[5,5,242,158],[257,5,240,158],[507,5,241,158],[758,5,241,158],[1009,5,240,158],[5,173,242,142],[257,173,240,142],[507,173,241,142],[758,173,241,142],[1009,173,240,142],[5,325,242,147],[257,325,240,147],[507,325,241,147],[758,325,241,147],[1009,325,240,147],[5,482,242,141],[257,482,240,141],[507,482,241,141],[758,482,241,141],[1009,482,240,141],[5,633,242,141],[257,633,240,141],[507,633,241,141],[758,633,241,141],[1009,633,240,141],[5,784,242,153],[257,784,240,153],[507,784,241,153],[758,784,241,153],[1009,784,240,153],[5,947,242,146],[257,947,240,146],[507,947,241,146],[758,947,241,146],[1009,947,240,146],[5,1103,242,146],[257,1103,240,146],[507,1103,241,146],[758,1103,241,146],[1009,1103,240,146]]],["कब्रिस्तान","83c73729",[[5,5,240,146],[255,5,241,146],[506,5,242,146],[758,5,241,146],[1009,5,240,146],[5,161,240,147],[255,161,241,147],[506,161,242,147],[758,161,241,147],[1009,161,240,147],[5,318,240,147],[255,318,241,147],[506,318,242,147],[758,318,241,147],[1009,318,240,147],[5,475,240,147],[255,475,241,147],[506,475,242,147],[758,475,241,147],[1009,475,240,147],[5,632,240,146],[255,632,241,146],[506,632,242,146],[758,632,241,146],[1009,632,240,146],[5,788,240,147],[255,788,241,147],[506,788,242,147],[758,788,241,147],[1009,788,240,147],[5,945,240,147],[255,945,241,147],[506,945,242,147],[758,945,241,147],[1009,945,240,147],[5,1102,240,147],[255,1102,241,147],[506,1102,242,147],[758,1102,241,147],[1009,1102,240,147]]],["बरसात","50e3c162",[[5,5,244,166],[259,5,238,166],[507,5,240,166],[757,5,239,166],[1006,5,243,166],[5,181,244,159],[259,181,238,159],[507,181,240,159],[757,181,239,159],[1006,181,243,159],[5,350,244,157],[259,350,238,157],[507,350,240,157],[757,350,239,157],[1006,350,243,157],[5,517,244,135],[259,517,238,135],[507,517,240,135],[757,517,239,135],[1006,517,243,135],[5,662,244,137],[259,662,238,137],[507,662,240,137],[757,662,239,137],[1006,662,243,137],[5,809,244,140],[259,809,238,140],[507,809,240,140],[757,809,239,140],[1006,809,243,140],[5,959,244,138],[259,959,238,138],[507,959,240,138],[757,959,239,138],[1006,959,243,138],[5,1107,244,142],[259,1107,238,142],[507,1107,240,142],[757,1107,239,142],[1006,1107,243,142]]],["बर्फ़ीली रात","05cd7b91",[[5,5,240,146],[255,5,240,146],[505,5,244,146],[759,5,240,146],[1009,5,240,146],[5,161,240,146],[255,161,240,146],[505,161,244,146],[759,161,240,146],[1009,161,240,146],[5,317,240,147],[255,317,240,147],[505,317,244,147],[759,317,240,147],[1009,317,240,147],[5,474,240,147],[255,474,240,147],[505,474,244,147],[759,474,240,147],[1009,474,240,147],[5,631,240,147],[255,631,240,147],[505,631,244,147],[759,631,240,147],[1009,631,240,147],[5,788,240,147],[255,788,240,147],[505,788,244,147],[759,788,240,147],[1009,788,240,147],[5,945,240,146],[255,945,240,146],[505,945,244,146],[759,945,240,146],[1009,945,240,146],[5,1101,240,148],[255,1101,240,148],[505,1101,244,148],[759,1101,240,148],[1009,1101,240,148]]],["बाज़ार","867f1fb6",[[5,5,241,147],[256,5,241,147],[507,5,240,147],[757,5,241,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,240,146],[757,162,241,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["शहर","ca7d742d",[[5,5,241,147],[256,5,241,147],[507,5,240,147],[757,5,241,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,240,146],[757,162,241,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["बैठक","2c35b422",[[5,5,240,147],[255,5,242,147],[507,5,240,147],[757,5,241,147],[1008,5,241,147],[5,162,240,148],[255,162,242,148],[507,162,240,148],[757,162,241,148],[1008,162,241,148],[5,320,240,148],[255,320,242,148],[507,320,240,148],[757,320,241,148],[1008,320,241,148],[5,478,240,149],[255,478,242,149],[507,478,240,149],[757,478,241,149],[1008,478,241,149],[5,637,240,149],[255,637,242,149],[507,637,240,149],[757,637,241,149],[1008,637,241,149],[5,796,240,148],[255,796,242,148],[507,796,240,148],[757,796,241,148],[1008,796,241,148],[5,954,240,146],[255,954,242,146],[507,954,240,146],[757,954,241,146],[1008,954,241,146],[5,1110,240,139],[255,1110,242,139],[507,1110,240,139],[757,1110,241,139],[1008,1110,241,139]]],["शयनकक्ष","79a3deb9",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,241,147],[1009,5,240,147],[5,162,241,146],[256,162,241,146],[507,162,241,146],[758,162,241,146],[1009,162,240,146],[5,318,241,150],[256,318,241,150],[507,318,241,150],[758,318,241,150],[1009,318,240,150],[5,478,241,147],[256,478,241,147],[507,478,241,147],[758,478,241,147],[1009,478,240,147],[5,635,241,144],[256,635,241,144],[507,635,241,144],[758,635,241,144],[1009,635,240,144],[5,789,241,148],[256,789,241,148],[507,789,241,148],[758,789,241,148],[1009,789,240,148],[5,947,241,145],[256,947,241,145],[507,947,241,145],[758,947,241,145],[1009,947,240,145],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,241,147],[1009,1102,240,147]]],["अस्पताल","15273d1f",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,146],[256,475,241,146],[507,475,240,146],[757,475,241,146],[1008,475,241,146],[5,631,241,147],[256,631,241,147],[507,631,240,147],[757,631,241,147],[1008,631,241,147],[5,788,241,147],[256,788,241,147],[507,788,240,147],[757,788,241,147],[1008,788,241,147],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["रेलवे स्टेशन","c963717a",[[5,5,240,147],[255,5,241,147],[506,5,242,147],[758,5,241,147],[1009,5,240,147],[5,162,240,146],[255,162,241,146],[506,162,242,146],[758,162,241,146],[1009,162,240,146],[5,318,240,147],[255,318,241,147],[506,318,242,147],[758,318,241,147],[1009,318,240,147],[5,475,240,147],[255,475,241,147],[506,475,242,147],[758,475,241,147],[1009,475,240,147],[5,632,240,147],[255,632,241,147],[506,632,242,147],[758,632,241,147],[1009,632,240,147],[5,789,240,146],[255,789,241,146],[506,789,242,146],[758,789,241,146],[1009,789,240,146],[5,945,240,147],[255,945,241,147],[506,945,242,147],[758,945,241,147],[1009,945,240,147],[5,1102,240,147],[255,1102,241,147],[506,1102,242,147],[758,1102,241,147],[1009,1102,240,147]]],["बस अड्डा","090508c3",[[5,5,241,169],[256,5,241,169],[507,5,241,169],[758,5,240,169],[1008,5,241,169],[5,184,241,161],[256,184,241,161],[507,184,241,161],[758,184,240,161],[1008,184,241,161],[5,355,241,164],[256,355,241,164],[507,355,241,164],[758,355,240,164],[1008,355,241,164],[5,529,241,153],[256,529,241,153],[507,529,241,153],[758,529,240,153],[1008,529,241,153],[5,692,241,140],[256,692,241,140],[507,692,241,140],[758,692,240,140],[1008,692,241,140],[5,842,241,142],[256,842,241,142],[507,842,241,142],[758,842,240,142],[1008,842,241,142],[5,994,241,129],[256,994,241,129],[507,994,241,129],[758,994,240,129],[1008,994,241,129],[5,1133,241,116],[256,1133,241,116],[507,1133,241,116],[758,1133,240,116],[1008,1133,241,116]]],["मेला","25d05fee",[[5,5,241,146],[256,5,240,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,240,147],[506,161,241,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,240,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,240,147],[506,475,241,147],[757,475,241,147],[1008,475,241,147],[5,632,241,146],[256,632,240,146],[506,632,241,146],[757,632,241,146],[1008,632,241,146],[5,788,241,147],[256,788,240,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,241,147],[256,945,240,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,240,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["विवाह","4fe09fc2",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,240,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,241,146],[758,162,240,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,241,147],[758,318,240,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,240,147],[1008,475,241,147],[5,632,241,148],[256,632,241,148],[507,632,241,148],[758,632,240,148],[1008,632,241,148],[5,790,241,145],[256,790,241,145],[507,790,241,145],[758,790,240,145],[1008,790,241,145],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["दीपावली","49f9c3e3",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,242,147],[1010,5,239,147],[5,162,241,147],[256,162,241,147],[507,162,241,147],[758,162,242,147],[1010,162,239,147],[5,319,241,146],[256,319,241,146],[507,319,241,146],[758,319,242,146],[1010,319,239,146],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,242,147],[1010,475,239,147],[5,632,241,147],[256,632,241,147],[507,632,241,147],[758,632,242,147],[1010,632,239,147],[5,789,241,147],[256,789,241,147],[507,789,241,147],[758,789,242,147],[1010,789,239,147],[5,946,241,146],[256,946,241,146],[507,946,241,146],[758,946,242,146],[1010,946,239,146],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,242,147],[1010,1102,239,147]]],["पार्क","ea27d209",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["दफ़्तर","ec62f1d0",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["थाना","cea175ec",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["प्रयोगशाला","627c1d59",[[5,5,240,146],[255,5,241,146],[506,5,243,146],[759,5,241,146],[1010,5,239,146],[5,161,240,147],[255,161,241,147],[506,161,243,147],[759,161,241,147],[1010,161,239,147],[5,318,240,147],[255,318,241,147],[506,318,243,147],[759,318,241,147],[1010,318,239,147],[5,475,240,147],[255,475,241,147],[506,475,243,147],[759,475,241,147],[1010,475,239,147],[5,632,240,147],[255,632,241,147],[506,632,243,147],[759,632,241,147],[1010,632,239,147],[5,789,240,147],[255,789,241,147],[506,789,243,147],[759,789,241,147],[1010,789,239,147],[5,946,240,146],[255,946,241,146],[506,946,243,146],[759,946,241,146],[1010,946,239,146],[5,1102,240,147],[255,1102,241,147],[506,1102,243,147],[759,1102,241,147],[1010,1102,239,147]]],["अंतरिक्ष","85faa361",[[5,5,241,145],[256,5,241,145],[507,5,240,145],[757,5,241,145],[1008,5,241,145],[5,160,241,148],[256,160,241,148],[507,160,240,148],[757,160,241,148],[1008,160,241,148],[5,318,241,146],[256,318,241,146],[507,318,240,146],[757,318,241,146],[1008,318,241,146],[5,474,241,106],[256,474,241,106],[507,474,240,106],[757,474,241,106],[1008,474,241,106],[5,590,241,189],[256,590,241,189],[507,590,240,189],[757,590,241,189],[1008,590,241,189],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]]],choice11=el('work-bg');
 const places11=new Map();
 for(const [title,file,rects] of backdrops11)rects.forEach((rect,i)=>places11.set('paint-'+file+'-'+i,{file,rect,name:title+' '+(i+1)}));
 let recent11,selected11='';
 function paint11(canvas,img,[x,y,w,h]){
  const a=canvas.width,b=canvas.height,k=Math.max(a/w,b/h);
  canvas.getContext('2d').drawImage(img,x+(w-a/k)/2,y+(h-b/k)/2,a/k,b/k,0,0,a,b)
 }
 async function get11(file){
  if(recent11?.file===file)return recent11.job;
  const im=new Image();im.src='place-'+file+'.webp';
  const job=im.decode().then(()=>im).catch(e=>{if(recent11?.file===file)recent11=null;throw e});
  recent11={file,job};return job
 }
 async function install11(key,doc,assets,S){
  const bg=places11.get(key);if(!bg)return;
  const cv=document.createElement('canvas');cv.width=960;cv.height=540;
  paint11(cv,await get11(bg.file),bg.rect);
  const id=S.uid(),blob=await new Promise(ok=>cv.toBlob(ok,'image/png'));
  if(!blob)throw Error('बैकग्राउंड फिर चुनें।');
  assets.set(id,{name:bg.name+'.png',type:blob.type,kind:'image',blob,at:Date.now()});
  doc.media.push({id:S.uid(),kind:'image',assetId:id,name:bg.name});
  for(const scene of doc.scenes)for(const layer of scene.layers)if(layer.kind==='bg'){layer.assetId=id;layer.illus=false;layer.name=bg.name}
 }
 function scenery11(){
  const panel=document.createElement('details');panel.style.cssText='margin:12px 0;border:1px solid #5886a1;border-radius:14px;padding:12px;background:#102136;color:white';
  panel.innerHTML='<summary style="font-weight:bold;cursor:pointer">चित्र बैकग्राउंड • '+places11.size+' दृश्य</summary><p>चुना हुआ चित्र इस कहानी के सभी सीन में लगेगा।</p><select aria-label="जगह चुनें" style="width:100%"></select><div style="display:flex;align-items:center;justify-content:space-between;margin:10px 0"><button type="button">‹ पिछला</button><span></span><button type="button">अगला ›</button></div><div class="places11" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(175px,100%),1fr));gap:10px"></div>';
  const bar=document.createElement('div'),clear=document.createElement('button'),info=document.createElement('strong');
  clear.type='button';clear.textContent='चयन हटाएँ';bar.append(info,clear);bar.hidden=true;
  el('story-local').querySelector('details').after(bar,panel);
  const sel=panel.querySelector('select'),grid=panel.querySelector('.places11'),[prev,next]=panel.querySelectorAll('button'),status=panel.querySelector('span');
  backdrops11.forEach(([title,file,rects],i)=>sel.add(new Option(title+' · '+rects.length,i)));
  let page=0,seq=0;
  function reset(){selected11='';bar.hidden=true;for(const b of grid.children)b.style.borderColor='transparent'}
  clear.onclick=()=>{reset();choice11.dispatchEvent(new Event('input'))};
  choice11.addEventListener('input',reset);
  el('work-examples')?.addEventListener('click',()=>{if(selected11)reset()});
  function preview(){
   const item=places11.get(selected11);if(!item)return;
   get11(item.file).then(im=>{if(places11.get(selected11)!==item)return;paint11(el('work-screen'),im,item.rect);el('work-label').textContent=item.name+' · '+el('work-size').value}).catch(()=>{})
  }
  for(const el11 of [input,el('work-size')])el11.addEventListener('input',()=>queueMicrotask(preview));
  async function show(){
   const ticket=++seq,[title,file,rects]=backdrops11[+sel.value],pages=Math.ceil(rects.length/8);
   prev.disabled=!page;next.disabled=page===pages-1;status.textContent=(page+1)+' / '+pages;
   grid.textContent='चित्र खुल रहे हैं…';
   try{
    const im=await get11(file);if(ticket!==seq)return;
    grid.replaceChildren();
    for(let i=page*8;i<Math.min(page*8+8,rects.length);i++){
     const key='paint-'+file+'-'+i,b=document.createElement('button'),cv=document.createElement('canvas');
     b.type='button';b.style.cssText='min-width:0;padding:4px;border-radius:9px;background:#233951;color:white;border:2px solid '+(key===selected11?'#56f0ca':'transparent');
     cv.width=320;cv.height=180;cv.style.cssText='display:block;width:100%;border-radius:6px;margin-bottom:5px';
     paint11(cv,im,rects[i]);b.append(cv,places11.get(key).name);grid.append(b);
     b.onclick=()=>{reset();selected11=key;b.style.borderColor='#56f0ca';info.textContent='✓ '+places11.get(key).name+' ';bar.hidden=false;preview();bar.scrollIntoView({block:'nearest'})}
    }
   }catch(e){if(ticket===seq){grid.textContent='चित्र नहीं खुला। ';const retry=document.createElement('button');retry.type='button';retry.textContent='फिर खोलें';retry.onclick=show;grid.append(retry)}}
  }
  sel.onchange=()=>{page=0;show()};prev.onclick=()=>{page--;show()};next.onclick=()=>{page++;show()};
  panel.ontoggle=()=>{if(panel.open&&!grid.children.length)show()};
  if(new URLSearchParams(location.search).get('cast')==='bg'){panel.open=true;requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}))}
 }
 scenery11();
 el("work-form").addEventListener("submit",e=>{if(!el("work-script").hidden&&(selected11||useDemo()||input.value.split("\n").some(line=>names9.includes(line.split(":")[0].trim().replace(/ (चल|अभिवादन|समझाना)$/,""))))){e.preventDefault();e.stopImmediatePropagation();create(false)}},true);


 const buttons=[el('story-edit'),el('story-mp4')];
 let pending=null,busy=false;
 const demo="दृश्य 1: जंगल\nशेरू शेर: [बाएँ लगातार चलें] मैंने दोनों बीज उबाल दिए थे। उनसे फूल कैसे खिलता?\n\nदृश्य 2: गाँव\nदीपू जुगनू: मुझे माफ़ कर दो, तारा। मैंने बीज बदल दिया था।\nतारा चुहिया: [दाएँ हाथ में फूल] चलो, अब इस फूल की देखभाल हम दोनों करेंगे।";
 const useDemo=()=>!audio.files.length&&StoryVideo.sameScript(input.value,demo);
 const fieldDemo=demo.replace('दृश्य 1: जंगल','दृश्य 1: खेतों के बीच गाँव की पगडंडी')
  .replace('बाएँ लगातार चलें','बाएँ धीरे लगातार चलें').replace('दृश्य 2: गाँव','दृश्य 2: गेहूँ की पगडंडी');
 for(const b of document.querySelectorAll('[data-story-pace]'))b.onclick=()=>{
  const raw=input.value,pace=b.dataset.storyPace,next=StoryVideo.setPace(raw,pace);
  const status=el('story-pace-status');
  if(!raw.trim() || (next===raw&&StoryVideo.setPace(raw,pace==='धीरे'?'सामान्य':'धीरे')===raw)){
   status.textContent='पहले पात्र के नाम के बाद [बाएँ लगातार चलें] या [दाएँ २ सेकंड चलें] लगाएँ।';return;
  }
  if(next!==raw){
   input.setRangeText(next,0,raw.length,'end');
   input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  status.textContent='कैमरे के साथ चलने वाले सभी संवादों की चाल अब '+pace+' है।';
 };
 function loadField(vertical){

  if((selected11||input.value.trim()||audio.files.length)&&!confirm('मौजूदा पाठ, चित्र और रिकॉर्डिंग की जगह चुना हुआ नमूना रखें?'))return;
  choice11.value='b_wheat_lane';
  choice11.dispatchEvent(new Event('input',{bubbles:true}));
  if(vertical){
   el('work-size').value='9:16';
   el('work-size').dispatchEvent(new Event('input',{bubbles:true}));
  }
  input.value=vertical?fieldDemo.replace('दृश्य 2: गेहूँ की पगडंडी','दृश्य 2: नदी पर पुल'):fieldDemo;
  audio.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
 }
 el('story-field-demo').onclick=()=>loadField(false);
 el('story-short-demo').onclick=()=>loadField(true);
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
  jobs.push({raw,title:title.trim()||raw.slice(0,36),file,demo,count,ratio:el('work-size').value,bg:selected11||el('work-bg').value});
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
   const {doc,assets}=StoryVideo.build(raw,ratio,places11.has(bg)?"village":bg,buf,{uid:S.uid,P:SVSPuppet,R:SVSRender,A:SVSAuto,B:SVSBg,L:SVSLip,role:n=>{
 const match=n.match(/ (\d{4})$/);
 if(match&&+match[1]>=1&&+match[1]<=4000){
 const c=StoryVideo.village(+match[1],C,P);if(c.label===n)return c
 if(royalID(+match[1])&&n===c.name+' चल '+c.code){delete c.rig.acc.royalArt;return c}
 }
 const tag11=n.match(/ (चल|अभिवादन|समझाना)$/),idx=names9.indexOf(tag11?n.slice(0,-tag11[0].length):n);if(idx>=0)return actor9(idx,tag11?({'चल':'walk','अभिवादन':'wave','समझाना':'explain'})[tag11[1]]:'art');
 return C.roleByName(n)
}});
   note.textContent='सीन और पात्र तैयार हो रहे हैं…';
   await install11(bg,doc,assets,S);await Promise.all(doc.cast.map(c=>ready9(c.rig)));
   for(const c of doc.cast)if(['sheru_v1','tara_v1','kesar_v1','moti_v1'].includes(c.rig.preset))await SVSKesar.load(c.rig.preset);
   if(changed())throw Error('कहानी बदली है। फिर बनाएँ।');
   const p={id,title,type:'cartoon',ratio,minutes:SVSRender.projectLength(doc)/60,charStyle:doc.charStyle,idea:raw,created:new Date().toISOString(),status:'ड्राफ़्ट',step:'editor',script:null,seed:{kind:'story',bg}};
   await S.installSample(id,doc,assets);
   putP(p);
   return id;
 }
 async function create(exportNow){
  if(busy)return;
  const raw=input.value.trim(),file=audio.files[0],ratio=el('work-size').value,bg=selected11||el('work-bg').value,route=location.hash;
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
