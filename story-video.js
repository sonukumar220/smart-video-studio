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
 return raw.replace(/^([ \t]*(?:\[\d+:[\d.]+\][ \t]*)?[\p{L}\p{M}][\p{L}\p{M} .०-९0-9_-]{0,39}[:：][ \t]*(?:\[(?:दाएँ|दाएं|बाएँ|बाएं)\s+हाथ में [^\]\n]+\][ \t]*)*\[(?:दाएँ|दाएं|बाएँ|बाएं)\s+)(?:(?:धीरे|सामान्य|तेज़|तेज)\s+)?((?:लगातार|[०-९0-9]+(?:[.][०-९0-9]+)?\s+सेकंड)\s+चलें\])/gmu,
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
  const edge=Math.min(rig.acc?.premium3dId ? .34 : .19,end*.18);
  const steps=Math.max(2,Math.round((end-edge)/period));
  const choices=rig.acc?.premium3dId?[['long',13.5,56],['normal',9.2,49],['short',6.8,49]]:planted?[['long',13.5,56],['normal',9.2,49],['short',6.8,49]]:
    [aspect<1?['short',6.8,49]:['normal',9.2,49]];
  const distance=([,unit,angle])=>steps*height*scale*Math.sin(angle*Math.PI/180)*unit/(105*aspect);
  const choice=choices.find(m=>distance(m)<=.64)||choices[choices.length-1];
  const [style,,yaw]=choice,dist=distance(choice);
  if(dist>.64)throw Error('इस फ़्रेम में चलने की जगह कम है। कम सेकंड चुनें या नया सीन बनाएँ।');
  const start=.5-dir*dist/2;
  const point=(t,f)=>({t,x:start+dir*dist*f,y:.72,s:scale});
  const ramp=edge/(2*(end-edge));
  x.keys=[point(0,0),point(edge,ramp),point(end-edge,1-ramp),point(end,1)];
  if(rig.acc?.premium3dId){
   const sample=t=>t<edge?t*t/(2*edge):t>end-edge?end-edge-(end-t)**2/(2*edge):t-edge/2;
   x.keys=[0,.25,.5,.75,1].flatMap(f=>[f*edge,end-f*edge]).sort((a,b)=>a-b).map(t=>point(t,sample(t)/(end-edge)));
  }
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
  let line=row.trim();if(!line){flush();place='';continue}
  const title=line.match(/^(?:दृश्य|सीन|scene)\s*[०-९0-9]*\s*[:：–—-]\s*(.+)$/i);
  if(title){flush();place=title[1];continue}
  const cue=line.match(/^\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.+)$/u);
  let startRow;
  if(cue){
   if(+cue[2]>=60)throw Error('समय में सेकंड 00 से 59 रखें।');
   line=cue[4];startRow=rows.length;
  }else if(/^\[\d+:/.test(line))throw Error('समय के बाद संवाद दें, जैसे [00:12] राजा: आओ।');
  const mark=()=>{if(cue){
   const r=scenes.length===before?rows[startRow]:scenes.slice(before).flatMap(b=>b.rows).concat(rows)[startRow];
   if(!r)throw Error('समय के बाद संवाद दें।');
   r.at=60*Number(cue[1])+Number(cue[2])+Number('0.'+(cue[3]||0));
  }};
  const before=scenes.length;
  const label=line.match(/^([\p{L}\p{M}][\p{L}\p{M} .०-९0-9_-]{0,39})[:：]\s*(.*)$/u);
  if(label&&!/(?:कहा|पूछा|बोला|बोली|बोले|दिया)$/.test(label[1])){if(!label[2])throw Error('संवाद खाली है • '+label[1]);add(label[1].trim(),label[2]);mark();continue}
  let pos=0;
  const quotes=/(?:^|(?<=[।!?”"])\s*)([\p{L}\p{M}]+(?: [\p{L}\p{M}]+)?)\s+(?:ने कहा|ने पूछा|बोला|बोली|बोले|ने जवाब दिया)\s*[,।:–—-]?\s*["“]([^"”]+)["”]/gu;
  for(const m of line.matchAll(quotes)){
   add('',line.slice(pos,m.index));add(m[1],m[2]);pos=m.index+m[0].length;
  }
  add('',line.slice(pos).replace(/^।/,''));mark();
 }
 flush();
 if(!scenes.length)throw Error('पहले कहानी या संवाद लिखें।');
 let last=-1;
 scenes.flatMap(b=>b.rows).forEach((r,i)=>{
  if(r.at===undefined)return;
  if(!i&&r.at!==0)throw Error('पहली पंक्ति का समय [00:00] रखें या समय हटाएँ।');
  if(r.at<=last)throw Error('संवाद का समय पिछले समय के बाद रखें।');
  last=r.at;
 });
 return scenes;
}
// Partition one recording without dropping or duplicating samples. Prefer quiet gaps.
function cuts(rows,s,sr){
 const anchors=[[0,0]];
 rows.forEach((r,i)=>{if(i&&r.at!=null)anchors.push([i,Math.round(r.at*sr)])});
 if(anchors.length>1){
  anchors.push([rows.length,s.length]);
  const result=[0];
  for(let k=1;k<anchors.length;k++){
   const [i,a]=anchors[k-1],[j,b]=anchors[k];
   if(b>s.length||b-a<Math.ceil(.55*sr)*(j-i))throw Error('पंक्ति '+(i+1)+' से समय जाँचें। हर संवाद को कम से कम 0.55 सेकंड दें और रिकॉर्डिंग की अवधि में रखें।');
   const part=cuts(rows.slice(i,j),s.subarray(a,b),sr);
   for(let n=1;n<part.length;n++)result.push(a+part[n]);
  }
  return result;
 }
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
 // Voice-free drafts need visible dialogue; recordings keep the clean-screen default.
 const d={v:1,ratio,cast,scenes,media:[],charStyle:'volume',styleDefault:'village',subtitles:!buf};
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
   if(cast.find(c=>c.id===x.castId)?.rig?.acc?.premium3dId){
    x.humanMotion=1;
    x.speechDetail=true;
    x.gripMode={L:'auto',R:'auto'};
   }
   if(models.has(x.name)||x.humanMotion){x.useRig=true;x.yaw=people.length===1?5:22}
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
   const fixed=people.length&&people.length<=2&&people.every(l=>l.keys.length===1&&l.action==='idle'&&(models.has(l.name)||cast.find(c=>c.id===l.castId)?.rig?.acc?.premium3dId)&&l.name!=='गोलू हाथी');
   if(fixed){
    people.forEach((l,i)=>{
     const wings=cast.find(c=>c.id===l.castId)?.rig.preset==='deepu_v1';
     const size=people.length===1?.52:.332;
     Object.assign(l.keys[0],{x:people.length===1?.5:i?.75:.25,y:.689,s:wings?size*.86:size});
    });
    if(people.length===2&&lines.some(l=>l.castId)){
     const humanFrame=people.some(l=>cast.find(c=>c.id===l.castId)?.rig?.acc?.premium3dId);
     sc.cam={mode:'dialogue',portrait:true,zoom:humanFrame?2:2.1,...(humanFrame?{humanFrame:true,voiceFrame:!!buf}:{})};
    }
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
  // Only pair newly built two-person conversations. Saved projects opt in.
  if(people.length===2&&people.every(l=>l.humanMotion&&lines.some(q=>q.castId===l.castId))){
   for(const actor of people)actor.partnerLook=true;
  }
  const walker=people.find(l=>l.walkDialogue);
  // New solo portrait walks only. Walk in front of the fountain rim at
  // y=.876, leaving room for the feet above the caption. Ignore saved paths.
  if(portrait&&walker&&people.length===1&&sc.layers.some(l=>l.kind==='bg'&&l.proc==='g_royal_garden')){
   for(const k of walker.keys)k.y=.912;
   if(sc.captionStyle?.phrases)sc.captionStyle.lowBand=true;
  }
  // Hold the question accent on the spoken word, independent of the scenery.
  if(timed&&walker&&lines.length===1&&lines[0].castId===walker.castId){
   const question=R.wordTrack(lines[0])?.findIndex(word=>/^कैसे(?:[?!।,]|$)/u.test(word.w));
   if(question>=0)R.markWord?.(lines[0],question,'nod');
  }
  if(walker)sc.cam={mode:'follow',target:walker.id,zoom:ratio==='9:16'?1.92:1.55,footLine:ratio==='9:16'?.697:.768};
  for(const actor of people)if(cast.find(c=>c.id===actor.castId)?.rig.villageId){
   const r=cast.find(c=>c.id===actor.castId).rig;
   actor.useRig=Number.isInteger(r.acc?.cast20)&&actor.action==='walk';
   if(actor.useRig){actor.stepSync=true;actor.stepStyle||='normal'}
  }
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
 if(Number.isInteger(spec?.acc?.cast20)&&spec.acc.cast20>=0&&spec.acc.cast20<2000)return nativeDraw(ctx,spec,st);
 if(spec?.acc?.original10>=offset20 && !st.posePass11 && !spec.acc.pose11 && ['walk','wave','explain'].includes(st.action)){
   return P.draw(ctx,{...spec,acc:{...spec.acc,pose11:st.action}},st)
 }
 if(st.style==='volume'&&spec?.acc?.motionRig18&&!(spec.acc.original10>=offset20)){
  return nativeDraw(ctx,spec,st);
 }
 const motion=spec?.acc?.storyMotion,lead=spec?.acc?.storyInk;
 if(motion&&villageArt.loaded&&(lead===0||lead===2)&&!st.grips){
  const moving=st.action==='walk';
  return villageArt.portrait(ctx,lead,{...st,storyMotion:true,flip:moving&&st.placement?((st.yaw<0)!==!!st.flip):st.flip});
 }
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
 const library10=window.SVSPaintedCast.library10;
 const originals=[],images10=new Map(),requests10=new Map();
 for(const [category,file,rows] of library10){
 const group=groups9[category]??=[];
 for(const [name,female,x,y,w,h,mx,my] of rows){
 group.push(names9.length);names9.push(name);originals.push({name,female,category,file,x,y,w,h,mx,my})
 }
 }
 // The index is permanent. Drawing and animation are deterministic on timeline seek.
 const cast20=[],offset20=names9.length,used20=new Set(names9.map(n=>n.normalize()));
 const jobs20='कृषक शिल्पकार राजपरिवार संगीतकार शिक्षक पहरेदार चिकित्सक खोजकर्ता व्यापारी विद्यार्थी खिलाड़ी रसोइया वैज्ञानिक पर्यटक जादूगर बुज़ुर्ग वनरक्षक नाविक कलाकार इंजीनियर'.split(' ');
 const first20=[
 'अभिमन्यु प्रखर अमितेश विहान हेमंत वरुण निखिल सूर्यांश तेजस उदित प्रणव मनीष अरविंद राघव हरिशंकर ओंकार कुशल शैलेश उदयवीर मयंक सारंग देवांश तरुणेश विक्रम देवेंद्र लोकेश मुकुंद बालेश शुभांश यशवीर शरद नंदन सुयश मधुसूदन भागीरथ चिराग राजीव हिमांशु समीर पुष्कर ईशान निशांत भरत गौरव नवीन नीरज गोपाल रोहन कुमार कार्तिक'.split(' '),
 'माधवी रोशनी पद्मजा सौम्या निवेदिता कादंबरी कविता वंदना इला शोभा मानसी यशोदा देविका सोनाली मंजरी जया रत्ना चेतना नीलिमा अर्चना अनन्या शैलजा प्रिया प्रतीक्षा निहारिका गार्गी हरिणी वाणी कुमुद उर्मिला सुलेखा चारुलता लीला सुधा सुमेधा शीतल संयुक्ता मंजू सुरभि ममता सुजाता कंचन कमला जानकी ऋचा श्रुति ललिता महिमा पूर्णिमा स्नेहा'.split(' ')];
 const last20='कश्यप मेहरा सक्सेना बिष्ट त्रिपाठी राणा राठौर सोनी भाटी नायर देसाई महाजन घोष देशमुख पांडे जोशी उपाध्याय ठाकुर खत्री साहू मिश्रा दास कुलकर्णी चतुर्वेदी त्यागी पाटिल वर्मा अवस्थी चौधरी दीक्षित ओझा गुप्ता पाठक अवस्थे सिन्हा गोस्वामी बेदी चौहान बहल आनंद भंडारी शुक्ला जैन प्रधान वशिष्ठ व्यास मौर्य भट्ट माथुर शिंदे'.split(' ');
 function dice20(i){let z=Math.imul(i+419,2654435761);return n=>{z^=z<<13;z^=z>>>17;z^=z<<5;return (z>>>0)%n}}
 const all20=[];
 for(let i=0;i<2000;i++){
  const slot=i%20,series=Math.floor(i/20),female=(slot+series*3+Math.floor(series/4)*2)%2===1;
  const rand=dice20(i),pool=first20[+female],idx=offset20+i;
  let name;
  do{name=pool[rand(pool.length)]+' '+last20[rand(last20.length)]}while(used20.has(name.normalize()));
  used20.add(name.normalize());
  const category='नए • '+jobs20[slot];
  // Legacy cast20 rigs remain available only to saved projects.
  cast20.push({name,female,slot,category});
 }
 function rig20(i){
  const {female,slot}=cast20[i],body=slot===9?'child':slot===15?'elder':female?'woman':'man';
  const rig=P.normalize({kind:'human',body,fem:female,style:'desi2d',acc:{cast20:i}});
  rig.villageId=8001+i;
  return rig
 }


 const picture21=window.SVSPaintedCast.picture21;
 for(const [category,file,rows] of picture21){
  const group=groups9[category]??=[];
  for(const [female,x,y,w,h,mx,my] of rows){
   const i=names9.length, pool=first20[+female],rnd=dice20(i+83016);
   let name;
   do{name=pool[rnd(pool.length)]+' '+last20[rnd(last20.length)]}while(used20.has(name.normalize()));
   used20.add(name.normalize());group.push(i);all20.push(i);names9.push(name);
   originals.push({name,female,category,file,x,y,w,h,mx,my});
  }
 }
 const list9=Object.values(groups9).flat();
 groups9['नए 2D • 2000']=all20;
 groups9['पहले के 2,000']=list9.filter(i=>i<offset20);
 // Show a cross-section of the new cast first, then continue by theme.
 const samples=picture21.flatMap(([category])=>groups9[category].slice(0,2)),featured=new Set(samples);
 list9.splice(0,list9.length,...samples,...list9.filter(n=>!featured.has(n)));
 function fetchArt10(i){
 const k=originals[i-66].file;
 if(images10.has(k))return Promise.resolve(images10.get(k));
 if(requests10.has(k))return requests10.get(k);
 const pic=new Image();pic.src='people-'+k+'.webp';
 const job=pic.decode().then(()=>{images10.set(k,pic);return pic}).finally(()=>requests10.delete(k));
 requests10.set(k,job);return job;
 }
 function drawArt10(c,o,p,st){return window.SVSPaintedCast.drawArt10(P,c,o,p,st)}

 function actor9(i,moving='art'){
 const name=names9[i];
 let rig;
 if(i>=66){
 const f=originals[i-66];rig=C.human((f.female?0:1)*40).rig;rig.acc.original10=i
 }else if(i===26||i===27)rig=StoryVideo.village(2001+i-26,C,P).rig;
 else if(i>=54){rig=C.human(roles9[i-54][1]*40).rig;rig.acc.royalArt=5001+i-54}
 else {rig=structuredClone(villageArt.people[i].rig);delete rig.gaonInk;rig.acc.storyInk=i}
 rig.style='desi2d';rig.villageId=i>=offset20?10001+i-offset20:6001+i;
 if(moving!=='art')rig.acc.pose11=moving
 return {rig,name,label:name+({walk:' चल',wave:' अभिवादन',explain:' समझाना'}[moving]||'')}
 }
 function ready9(rig){
 if(rig.acc?.original10)return fetchArt10(rig.acc.original10);return rig.acc?.royalArt?illustration(rig.acc.royalArt):Number.isInteger(rig.acc?.storyInk)?villageArt.ready:Promise.resolve()
 }
 function gallery(){
 const panel=document.createElement('details');
 panel.style.cssText='margin:14px 0;padding:12px;border:1px solid #5886a1;border-radius:14px;background:#102136;color:white';
 panel.innerHTML=`<summary style="font-weight:700;cursor:pointer">देसी 2D • ${list9.length} किरदार · 2,000 नए</summary>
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
 const newGroup='नए 2D • 2000';
 group.add(new Option(newGroup,newGroup));
 Object.keys(groups9).filter(k=>k!==newGroup).forEach(k=>group.add(new Option(k,k)));
 if(new URLSearchParams(location.search).get('cast')==='new')group.value=newGroup;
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
 if(text.length>36000){status.textContent='कहानी की सीमा पूरी हुई।';return}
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
 if(['unique','2000','new'].includes(new URLSearchParams(location.search).get('cast'))){panel.open=true;requestAnimationFrame(()=>panel.scrollIntoView({block:'center'}))}
 }
 gallery();
 if(window.SVSPremiumHuman){
  const HP=window.SVSPremiumHuman,section=document.createElement('details');section.style.cssText='margin:14px 0;padding:12px;border:1px solid #d9a84a;border-radius:12px';
  section.innerHTML='<summary>असली 360° 3D मानव • 2,000 पात्र रूप</summary><p>पात्र क्रमांक चुनें और संवाद में जोड़ें। 20 मूल GLB × 100 रूप; शरीर की हड्डियाँ वास्तविक हैं। <a href="premium-3d-collection.html" target="_blank" rel="noopener">360° गैलरी खोलें</a></p><label>क्रमांक <input type="number" min="1" max="2000" value="1"></label> <button type="button">3D पात्र संवाद में जोड़ें</button><p role="status"></p>';
  el('story-local').prepend(section);const id=section.querySelector('input'),btn=section.querySelector('button'),note3=section.lastElementChild;
  function pick(){const n=Math.max(1,Math.min(2000,Math.round(+id.value)||1));id.value=n;note3.textContent=HP.label(n);return n}
  id.onchange=pick;btn.onclick=()=>{const text=input.value.trimEnd()+(input.value.trim()?'\n':'')+HP.label(pick())+': ';if(text.length>36000){note3.textContent='कहानी की सीमा पूरी हुई';return}input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()};const selected3=new URLSearchParams(location.search).get('premium3d');if(selected3){id.value=selected3;section.open=true}pick()
 }
 const backdrops11=[["गाँव","76c40204",[[5,5,241,164],[256,5,241,164],[507,5,240,164],[757,5,241,164],[1008,5,241,164],[5,179,241,156],[256,179,241,156],[507,179,240,156],[757,179,241,156],[1008,179,241,156],[5,345,241,153],[256,345,241,153],[507,345,240,153],[757,345,241,153],[1008,345,241,153],[5,508,241,150],[256,508,241,150],[507,508,240,150],[757,508,241,150],[1008,508,241,150],[5,668,241,148],[256,668,241,148],[507,668,240,148],[757,668,241,148],[1008,668,241,148],[5,826,241,142],[256,826,241,142],[507,826,240,142],[757,826,241,142],[1008,826,241,142],[5,978,241,139],[256,978,241,139],[507,978,240,139],[757,978,241,139],[1008,978,241,139],[5,1127,241,122],[256,1127,241,122],[507,1127,240,122],[757,1127,241,122],[1008,1127,241,122]]],["आँगन","4f58efb4",[[5,5,241,146],[256,5,241,146],[507,5,241,146],[758,5,240,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,241,147],[758,161,240,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,241,147],[758,318,240,147],[1008,318,241,147],[5,475,241,146],[256,475,241,146],[507,475,241,146],[758,475,240,146],[1008,475,241,146],[5,631,241,147],[256,631,241,147],[507,631,241,147],[758,631,240,147],[1008,631,241,147],[5,788,241,147],[256,788,241,147],[507,788,241,147],[758,788,240,147],[1008,788,241,147],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["कच्चा घर","0c7ac845",[[5,5,240,147],[255,5,241,147],[506,5,242,147],[758,5,240,147],[1008,5,241,147],[5,162,240,146],[255,162,241,146],[506,162,242,146],[758,162,240,146],[1008,162,241,146],[5,318,240,147],[255,318,241,147],[506,318,242,147],[758,318,240,147],[1008,318,241,147],[5,475,240,147],[255,475,241,147],[506,475,242,147],[758,475,240,147],[1008,475,241,147],[5,632,240,147],[255,632,241,147],[506,632,242,147],[758,632,240,147],[1008,632,241,147],[5,789,240,146],[255,789,241,146],[506,789,242,146],[758,789,240,146],[1008,789,241,146],[5,945,240,147],[255,945,241,147],[506,945,242,147],[758,945,240,147],[1008,945,241,147],[5,1102,240,147],[255,1102,241,147],[506,1102,242,147],[758,1102,240,147],[1008,1102,241,147]]],["रसोई","4cb22513",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,240,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,241,146],[758,162,240,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,241,147],[758,318,240,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,240,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,241,147],[758,632,240,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,241,146],[758,789,240,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["खेत","cf32f66f",[[5,5,240,158],[255,5,242,158],[507,5,240,158],[757,5,241,158],[1008,5,241,158],[5,173,240,160],[255,173,242,160],[507,173,240,160],[757,173,241,160],[1008,173,241,160],[5,343,240,154],[255,343,242,154],[507,343,240,154],[757,343,241,154],[1008,343,241,154],[5,507,240,144],[255,507,242,144],[507,507,240,144],[757,507,241,144],[1008,507,241,144],[5,661,240,139],[255,661,242,139],[507,661,240,139],[757,661,241,139],[1008,661,241,139],[5,810,240,144],[255,810,242,144],[507,810,240,144],[757,810,241,144],[1008,810,241,144],[5,964,240,138],[255,964,242,138],[507,964,240,138],[757,964,241,138],[1008,964,241,138],[5,1112,240,137],[255,1112,242,137],[507,1112,240,137],[757,1112,241,137],[1008,1112,241,137]]],["तालाब","62e5b84a",[[5,5,241,159],[256,5,240,159],[506,5,241,159],[757,5,242,159],[1009,5,240,159],[5,174,241,152],[256,174,240,152],[506,174,241,152],[757,174,242,152],[1009,174,240,152],[5,336,241,146],[256,336,240,146],[506,336,241,146],[757,336,242,146],[1009,336,240,146],[5,492,241,148],[256,492,240,148],[506,492,241,148],[757,492,242,148],[1009,492,240,148],[5,650,241,140],[256,650,240,140],[506,650,241,140],[757,650,242,140],[1009,650,240,140],[5,800,241,139],[256,800,240,139],[506,800,241,139],[757,800,242,139],[1009,800,240,139],[5,949,241,137],[256,949,240,137],[506,949,241,137],[757,949,242,137],[1009,949,240,137],[5,1096,241,153],[256,1096,240,153],[506,1096,241,153],[757,1096,242,153],[1009,1096,240,153]]],["नदी","fb010491",[[5,5,241,146],[256,5,240,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,240,147],[506,161,241,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,240,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,240,147],[506,475,241,147],[757,475,241,147],[1008,475,241,147],[5,632,241,146],[256,632,240,146],[506,632,241,146],[757,632,241,146],[1008,632,241,146],[5,788,241,147],[256,788,240,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,241,147],[256,945,240,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,240,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["स्कूल","0a040757",[[5,5,241,157],[256,5,241,157],[507,5,241,157],[758,5,240,157],[1008,5,241,157],[5,172,241,157],[256,172,241,157],[507,172,241,157],[758,172,240,157],[1008,172,241,157],[5,339,241,156],[256,339,241,156],[507,339,241,156],[758,339,240,156],[1008,339,241,156],[5,505,241,149],[256,505,241,149],[507,505,241,149],[758,505,240,149],[1008,505,241,149],[5,664,241,146],[256,664,241,146],[507,664,241,146],[758,664,240,146],[1008,664,241,146],[5,820,241,144],[256,820,241,144],[507,820,241,144],[758,820,240,144],[1008,820,241,144],[5,974,241,137],[256,974,241,137],[507,974,241,137],[758,974,240,137],[1008,974,241,137],[5,1121,241,128],[256,1121,241,128],[507,1121,241,128],[758,1121,240,128],[1008,1121,241,128]]],["चौपाल","1df91071",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,146],[256,161,241,146],[507,161,240,146],[757,161,241,146],[1008,161,241,146],[5,317,241,148],[256,317,241,148],[507,317,240,148],[757,317,241,148],[1008,317,241,148],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,146],[256,632,241,146],[507,632,240,146],[757,632,241,146],[1008,632,241,146],[5,788,241,147],[256,788,241,147],[507,788,240,147],[757,788,241,147],[1008,788,241,147],[5,945,241,146],[256,945,241,146],[507,945,240,146],[757,945,241,146],[1008,945,241,146],[5,1101,241,148],[256,1101,241,148],[507,1101,240,148],[757,1101,241,148],[1008,1101,241,148]]],["बाग","d87b2d04",[[5,5,240,146],[255,5,241,146],[506,5,241,146],[757,5,242,146],[1009,5,240,146],[5,161,240,146],[255,161,241,146],[506,161,241,146],[757,161,242,146],[1009,161,240,146],[5,317,240,147],[255,317,241,147],[506,317,241,147],[757,317,242,147],[1009,317,240,147],[5,474,240,147],[255,474,241,147],[506,474,241,147],[757,474,242,147],[1009,474,240,147],[5,631,240,147],[255,631,241,147],[506,631,241,147],[757,631,242,147],[1009,631,240,147],[5,788,240,146],[255,788,241,146],[506,788,241,146],[757,788,242,146],[1009,788,240,146],[5,944,240,147],[255,944,241,147],[506,944,241,147],[757,944,242,147],[1009,944,240,147],[5,1101,240,148],[255,1101,241,148],[506,1101,241,148],[757,1101,242,148],[1009,1101,240,148]]],["राजमहल","5a4b8a93",[[5,5,241,147],[256,5,240,147],[506,5,242,147],[758,5,241,147],[1009,5,240,147],[5,162,241,146],[256,162,240,146],[506,162,242,146],[758,162,241,146],[1009,162,240,146],[5,318,241,147],[256,318,240,147],[506,318,242,147],[758,318,241,147],[1009,318,240,147],[5,475,241,147],[256,475,240,147],[506,475,242,147],[758,475,241,147],[1009,475,240,147],[5,632,241,147],[256,632,240,147],[506,632,242,147],[758,632,241,147],[1009,632,240,147],[5,789,241,146],[256,789,240,146],[506,789,242,146],[758,789,241,146],[1009,789,240,146],[5,945,241,147],[256,945,240,147],[506,945,242,147],[758,945,241,147],[1009,945,240,147],[5,1102,241,147],[256,1102,240,147],[506,1102,242,147],[758,1102,241,147],[1009,1102,240,147]]],["दरबार","dafe8409",[[5,5,240,146],[255,5,242,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,240,147],[255,161,242,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,240,146],[255,318,242,146],[507,318,240,146],[757,318,241,146],[1008,318,241,146],[5,474,240,147],[255,474,242,147],[507,474,240,147],[757,474,241,147],[1008,474,241,147],[5,631,240,147],[255,631,242,147],[507,631,240,147],[757,631,241,147],[1008,631,241,147],[5,788,240,147],[255,788,242,147],[507,788,240,147],[757,788,241,147],[1008,788,241,147],[5,945,240,147],[255,945,242,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,240,147],[255,1102,242,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["किला","e94cb8fc",[[5,5,241,146],[256,5,240,146],[506,5,242,146],[758,5,240,146],[1008,5,241,146],[5,161,241,147],[256,161,240,147],[506,161,242,147],[758,161,240,147],[1008,161,241,147],[5,318,241,147],[256,318,240,147],[506,318,242,147],[758,318,240,147],[1008,318,241,147],[5,475,241,147],[256,475,240,147],[506,475,242,147],[758,475,240,147],[1008,475,241,147],[5,632,241,146],[256,632,240,146],[506,632,242,146],[758,632,240,146],[1008,632,241,146],[5,788,241,147],[256,788,240,147],[506,788,242,147],[758,788,240,147],[1008,788,241,147],[5,945,241,147],[256,945,240,147],[506,945,242,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,240,147],[506,1102,242,147],[758,1102,240,147],[1008,1102,241,147]]],["राजकक्ष","d250481b",[[5,5,240,147],[255,5,241,147],[506,5,241,147],[757,5,241,147],[1008,5,241,147],[5,162,240,146],[255,162,241,146],[506,162,241,146],[757,162,241,146],[1008,162,241,146],[5,318,240,147],[255,318,241,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,240,147],[255,475,241,147],[506,475,241,147],[757,475,241,147],[1008,475,241,147],[5,632,240,146],[255,632,241,146],[506,632,241,146],[757,632,241,146],[1008,632,241,146],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["मंदिर","b9aa8f01",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,240,147],[1008,5,241,147],[5,162,241,147],[256,162,241,147],[507,162,241,147],[758,162,240,147],[1008,162,241,147],[5,319,241,146],[256,319,241,146],[507,319,241,146],[758,319,240,146],[1008,319,241,146],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,240,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,241,147],[758,632,240,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,241,146],[758,789,240,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["आश्रम","c418c2f1",[[5,5,240,146],[255,5,242,146],[507,5,240,146],[757,5,242,146],[1009,5,240,146],[5,161,240,147],[255,161,242,147],[507,161,240,147],[757,161,242,147],[1009,161,240,147],[5,318,240,147],[255,318,242,147],[507,318,240,147],[757,318,242,147],[1009,318,240,147],[5,475,240,147],[255,475,242,147],[507,475,240,147],[757,475,242,147],[1009,475,240,147],[5,632,240,146],[255,632,242,146],[507,632,240,146],[757,632,242,146],[1009,632,240,146],[5,788,240,147],[255,788,242,147],[507,788,240,147],[757,788,242,147],[1009,788,240,147],[5,945,240,147],[255,945,242,147],[507,945,240,147],[757,945,242,147],[1009,945,240,147],[5,1102,240,147],[255,1102,242,147],[507,1102,240,147],[757,1102,242,147],[1009,1102,240,147]]],["देवलोक","e14e66f4",[[5,5,270,147],[285,5,218,147],[513,5,232,147],[755,5,247,147],[1012,5,237,147],[5,162,270,146],[285,162,218,146],[513,162,232,146],[755,162,247,146],[1012,162,237,146],[5,318,270,147],[285,318,218,147],[513,318,232,147],[755,318,247,147],[1012,318,237,147],[5,475,270,147],[285,475,218,147],[513,475,232,147],[755,475,247,147],[1012,475,237,147],[5,632,270,145],[285,632,218,145],[513,632,232,145],[755,632,247,145],[1012,632,237,145],[5,787,270,147],[285,787,218,147],[513,787,232,147],[755,787,247,147],[1012,787,237,147],[5,944,270,147],[285,944,218,147],[513,944,232,147],[755,944,247,147],[1012,944,237,147],[5,1101,270,148],[285,1101,218,148],[513,1101,232,148],[755,1101,247,148],[1012,1101,237,148]]],["पाताल","e4e48dcc",[[5,5,240,146],[255,5,242,146],[507,5,240,146],[757,5,242,146],[1009,5,240,146],[5,161,240,147],[255,161,242,147],[507,161,240,147],[757,161,242,147],[1009,161,240,147],[5,318,240,146],[255,318,242,146],[507,318,240,146],[757,318,242,146],[1009,318,240,146],[5,474,240,147],[255,474,242,147],[507,474,240,147],[757,474,242,147],[1009,474,240,147],[5,631,240,147],[255,631,242,147],[507,631,240,147],[757,631,242,147],[1009,631,240,147],[5,788,240,147],[255,788,242,147],[507,788,240,147],[757,788,242,147],[1009,788,240,147],[5,945,240,147],[255,945,242,147],[507,945,240,147],[757,945,242,147],[1009,945,240,147],[5,1102,240,147],[255,1102,242,147],[507,1102,240,147],[757,1102,242,147],[1009,1102,240,147]]],["खजाना","f0a0134a",[[5,5,240,146],[255,5,242,146],[507,5,242,146],[759,5,239,146],[1008,5,241,146],[5,161,240,146],[255,161,242,146],[507,161,242,146],[759,161,239,146],[1008,161,241,146],[5,317,240,147],[255,317,242,147],[507,317,242,147],[759,317,239,147],[1008,317,241,147],[5,474,240,147],[255,474,242,147],[507,474,242,147],[759,474,239,147],[1008,474,241,147],[5,631,240,147],[255,631,242,147],[507,631,242,147],[759,631,239,147],[1008,631,241,147],[5,788,240,146],[255,788,242,146],[507,788,242,146],[759,788,239,146],[1008,788,241,146],[5,944,240,147],[255,944,242,147],[507,944,242,147],[759,944,239,147],[1008,944,241,147],[5,1101,240,148],[255,1101,242,148],[507,1101,242,148],[759,1101,239,148],[1008,1101,241,148]]],["युद्धभूमि","6bc5769e",[[5,5,240,146],[255,5,241,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,240,146],[255,161,241,146],[506,161,241,146],[757,161,241,146],[1008,161,241,146],[5,317,240,147],[255,317,241,147],[506,317,241,147],[757,317,241,147],[1008,317,241,147],[5,474,240,147],[255,474,241,147],[506,474,241,147],[757,474,241,147],[1008,474,241,147],[5,631,240,147],[255,631,241,147],[506,631,241,147],[757,631,241,147],[1008,631,241,147],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["जंगल","f474a1cd",[[5,5,240,147],[255,5,241,147],[506,5,241,147],[757,5,240,147],[1007,5,242,147],[5,162,240,146],[255,162,241,146],[506,162,241,146],[757,162,240,146],[1007,162,242,146],[5,318,240,147],[255,318,241,147],[506,318,241,147],[757,318,240,147],[1007,318,242,147],[5,475,240,147],[255,475,241,147],[506,475,241,147],[757,475,240,147],[1007,475,242,147],[5,632,240,146],[255,632,241,146],[506,632,241,146],[757,632,240,146],[1007,632,242,146],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,240,147],[1007,788,242,147],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,240,147],[1007,945,242,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,240,147],[1007,1102,242,147]]],["झरना","68ae90d0",[[5,5,240,146],[255,5,241,146],[506,5,242,146],[758,5,241,146],[1009,5,240,146],[5,161,240,147],[255,161,241,147],[506,161,242,147],[758,161,241,147],[1009,161,240,147],[5,318,240,147],[255,318,241,147],[506,318,242,147],[758,318,241,147],[1009,318,240,147],[5,475,240,146],[255,475,241,146],[506,475,242,146],[758,475,241,146],[1009,475,240,146],[5,631,240,148],[255,631,241,148],[506,631,242,148],[758,631,241,148],[1009,631,240,148],[5,789,240,145],[255,789,241,145],[506,789,242,145],[758,789,241,145],[1009,789,240,145],[5,944,240,148],[255,944,241,148],[506,944,242,148],[758,944,241,148],[1009,944,240,148],[5,1102,240,147],[255,1102,241,147],[506,1102,242,147],[758,1102,241,147],[1009,1102,240,147]]],["हिमालय","b9c9ed05",[[5,5,240,146],[255,5,241,146],[506,5,241,146],[757,5,242,146],[1009,5,240,146],[5,161,240,146],[255,161,241,146],[506,161,241,146],[757,161,242,146],[1009,161,240,146],[5,317,240,147],[255,317,241,147],[506,317,241,147],[757,317,242,147],[1009,317,240,147],[5,474,240,147],[255,474,241,147],[506,474,241,147],[757,474,242,147],[1009,474,240,147],[5,631,240,147],[255,631,241,147],[506,631,241,147],[757,631,242,147],[1009,631,240,147],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,242,147],[1009,788,240,147],[5,945,240,146],[255,945,241,146],[506,945,241,146],[757,945,242,146],[1009,945,240,146],[5,1101,240,148],[255,1101,241,148],[506,1101,241,148],[757,1101,242,148],[1009,1101,240,148]]],["पहाड़","2f09b7eb",[[5,5,241,146],[256,5,241,146],[507,5,241,146],[758,5,240,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,241,147],[758,161,240,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,241,147],[758,318,240,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,240,147],[1008,475,241,147],[5,632,241,146],[256,632,241,146],[507,632,241,146],[758,632,240,146],[1008,632,241,146],[5,788,241,147],[256,788,241,147],[507,788,241,147],[758,788,240,147],[1008,788,241,147],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["रेगिस्तान","20f26aa9",[[5,5,241,146],[256,5,240,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,240,147],[506,161,241,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,240,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,241,146],[256,475,240,146],[506,475,241,146],[757,475,241,146],[1008,475,241,146],[5,631,241,148],[256,631,240,148],[506,631,241,148],[757,631,241,148],[1008,631,241,148],[5,789,241,146],[256,789,240,146],[506,789,241,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,240,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,240,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["समुद्र","ed8fca02",[[5,5,240,146],[255,5,241,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,240,147],[255,161,241,147],[506,161,241,147],[757,161,241,147],[1008,161,241,147],[5,318,240,147],[255,318,241,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,240,146],[255,475,241,146],[506,475,241,146],[757,475,241,146],[1008,475,241,146],[5,631,240,147],[255,631,241,147],[506,631,241,147],[757,631,241,147],[1008,631,241,147],[5,788,240,147],[255,788,241,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["परीलोक","54e50c39",[[5,5,240,145],[255,5,241,145],[506,5,243,145],[759,5,240,145],[1009,5,240,145],[5,160,240,147],[255,160,241,147],[506,160,243,147],[759,160,240,147],[1009,160,240,147],[5,317,240,147],[255,317,241,147],[506,317,243,147],[759,317,240,147],[1009,317,240,147],[5,474,240,147],[255,474,241,147],[506,474,243,147],[759,474,240,147],[1009,474,240,147],[5,631,240,147],[255,631,241,147],[506,631,243,147],[759,631,240,147],[1009,631,240,147],[5,788,240,147],[255,788,241,147],[506,788,243,147],[759,788,240,147],[1009,788,240,147],[5,945,240,146],[255,945,241,146],[506,945,243,146],[759,945,240,146],[1009,945,240,146],[5,1101,240,148],[255,1101,241,148],[506,1101,243,148],[759,1101,240,148],[1009,1101,240,148]]],["जललोक","adb54f3b",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,146],[256,161,241,146],[507,161,240,146],[757,161,241,146],[1008,161,241,146],[5,317,241,148],[256,317,241,148],[507,317,240,148],[757,317,241,148],[1008,317,241,148],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,146],[256,632,241,146],[507,632,240,146],[757,632,241,146],[1008,632,241,146],[5,788,241,147],[256,788,241,147],[507,788,240,147],[757,788,241,147],[1008,788,241,147],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["आकाश","b83b8f0f",[[5,5,243,150],[258,5,240,150],[508,5,240,150],[758,5,240,150],[1008,5,241,150],[5,165,243,143],[258,165,240,143],[508,165,240,143],[758,165,240,143],[1008,165,241,143],[5,318,243,147],[258,318,240,147],[508,318,240,147],[758,318,240,147],[1008,318,241,147],[5,475,243,148],[258,475,240,148],[508,475,240,148],[758,475,240,148],[1008,475,241,148],[5,633,243,146],[258,633,240,146],[508,633,240,146],[758,633,240,146],[1008,633,241,146],[5,789,243,146],[258,789,240,146],[508,789,240,146],[758,789,240,146],[1008,789,241,146],[5,945,243,146],[258,945,240,146],[508,945,240,146],[758,945,240,146],[1008,945,241,146],[5,1101,243,148],[258,1101,240,148],[508,1101,240,148],[758,1101,240,148],[1008,1101,241,148]]],["काली रात","3ba00512",[[5,5,240,147],[255,5,241,147],[506,5,241,147],[757,5,242,147],[1009,5,240,147],[5,162,240,146],[255,162,241,146],[506,162,241,146],[757,162,242,146],[1009,162,240,146],[5,318,240,147],[255,318,241,147],[506,318,241,147],[757,318,242,147],[1009,318,240,147],[5,475,240,147],[255,475,241,147],[506,475,241,147],[757,475,242,147],[1009,475,240,147],[5,632,240,147],[255,632,241,147],[506,632,241,147],[757,632,242,147],[1009,632,240,147],[5,789,240,146],[255,789,241,146],[506,789,241,146],[757,789,242,146],[1009,789,240,146],[5,945,240,147],[255,945,241,147],[506,945,241,147],[757,945,242,147],[1009,945,240,147],[5,1102,240,147],[255,1102,241,147],[506,1102,241,147],[757,1102,242,147],[1009,1102,240,147]]],["भूतिया हवेली","1b2f881e",[[5,5,241,147],[256,5,241,147],[507,5,240,147],[757,5,241,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,240,146],[757,162,241,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["खंडहर","c9db2f55",[[5,5,242,158],[257,5,240,158],[507,5,241,158],[758,5,241,158],[1009,5,240,158],[5,173,242,142],[257,173,240,142],[507,173,241,142],[758,173,241,142],[1009,173,240,142],[5,325,242,147],[257,325,240,147],[507,325,241,147],[758,325,241,147],[1009,325,240,147],[5,482,242,141],[257,482,240,141],[507,482,241,141],[758,482,241,141],[1009,482,240,141],[5,633,242,141],[257,633,240,141],[507,633,241,141],[758,633,241,141],[1009,633,240,141],[5,784,242,153],[257,784,240,153],[507,784,241,153],[758,784,241,153],[1009,784,240,153],[5,947,242,146],[257,947,240,146],[507,947,241,146],[758,947,241,146],[1009,947,240,146],[5,1103,242,146],[257,1103,240,146],[507,1103,241,146],[758,1103,241,146],[1009,1103,240,146]]],["कब्रिस्तान","83c73729",[[5,5,240,146],[255,5,241,146],[506,5,242,146],[758,5,241,146],[1009,5,240,146],[5,161,240,147],[255,161,241,147],[506,161,242,147],[758,161,241,147],[1009,161,240,147],[5,318,240,147],[255,318,241,147],[506,318,242,147],[758,318,241,147],[1009,318,240,147],[5,475,240,147],[255,475,241,147],[506,475,242,147],[758,475,241,147],[1009,475,240,147],[5,632,240,146],[255,632,241,146],[506,632,242,146],[758,632,241,146],[1009,632,240,146],[5,788,240,147],[255,788,241,147],[506,788,242,147],[758,788,241,147],[1009,788,240,147],[5,945,240,147],[255,945,241,147],[506,945,242,147],[758,945,241,147],[1009,945,240,147],[5,1102,240,147],[255,1102,241,147],[506,1102,242,147],[758,1102,241,147],[1009,1102,240,147]]],["बरसात","50e3c162",[[5,5,244,166],[259,5,238,166],[507,5,240,166],[757,5,239,166],[1006,5,243,166],[5,181,244,159],[259,181,238,159],[507,181,240,159],[757,181,239,159],[1006,181,243,159],[5,350,244,157],[259,350,238,157],[507,350,240,157],[757,350,239,157],[1006,350,243,157],[5,517,244,135],[259,517,238,135],[507,517,240,135],[757,517,239,135],[1006,517,243,135],[5,662,244,137],[259,662,238,137],[507,662,240,137],[757,662,239,137],[1006,662,243,137],[5,809,244,140],[259,809,238,140],[507,809,240,140],[757,809,239,140],[1006,809,243,140],[5,959,244,138],[259,959,238,138],[507,959,240,138],[757,959,239,138],[1006,959,243,138],[5,1107,244,142],[259,1107,238,142],[507,1107,240,142],[757,1107,239,142],[1006,1107,243,142]]],["बर्फ़ीली रात","05cd7b91",[[5,5,240,146],[255,5,240,146],[505,5,244,146],[759,5,240,146],[1009,5,240,146],[5,161,240,146],[255,161,240,146],[505,161,244,146],[759,161,240,146],[1009,161,240,146],[5,317,240,147],[255,317,240,147],[505,317,244,147],[759,317,240,147],[1009,317,240,147],[5,474,240,147],[255,474,240,147],[505,474,244,147],[759,474,240,147],[1009,474,240,147],[5,631,240,147],[255,631,240,147],[505,631,244,147],[759,631,240,147],[1009,631,240,147],[5,788,240,147],[255,788,240,147],[505,788,244,147],[759,788,240,147],[1009,788,240,147],[5,945,240,146],[255,945,240,146],[505,945,244,146],[759,945,240,146],[1009,945,240,146],[5,1101,240,148],[255,1101,240,148],[505,1101,244,148],[759,1101,240,148],[1009,1101,240,148]]],["बाज़ार","867f1fb6",[[5,5,241,147],[256,5,241,147],[507,5,240,147],[757,5,241,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,240,146],[757,162,241,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["शहर","ca7d742d",[[5,5,241,147],[256,5,241,147],[507,5,240,147],[757,5,241,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,240,146],[757,162,241,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["बैठक","2c35b422",[[5,5,240,147],[255,5,242,147],[507,5,240,147],[757,5,241,147],[1008,5,241,147],[5,162,240,148],[255,162,242,148],[507,162,240,148],[757,162,241,148],[1008,162,241,148],[5,320,240,148],[255,320,242,148],[507,320,240,148],[757,320,241,148],[1008,320,241,148],[5,478,240,149],[255,478,242,149],[507,478,240,149],[757,478,241,149],[1008,478,241,149],[5,637,240,149],[255,637,242,149],[507,637,240,149],[757,637,241,149],[1008,637,241,149],[5,796,240,148],[255,796,242,148],[507,796,240,148],[757,796,241,148],[1008,796,241,148],[5,954,240,146],[255,954,242,146],[507,954,240,146],[757,954,241,146],[1008,954,241,146],[5,1110,240,139],[255,1110,242,139],[507,1110,240,139],[757,1110,241,139],[1008,1110,241,139]]],["शयनकक्ष","79a3deb9",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,241,147],[1009,5,240,147],[5,162,241,146],[256,162,241,146],[507,162,241,146],[758,162,241,146],[1009,162,240,146],[5,318,241,150],[256,318,241,150],[507,318,241,150],[758,318,241,150],[1009,318,240,150],[5,478,241,147],[256,478,241,147],[507,478,241,147],[758,478,241,147],[1009,478,240,147],[5,635,241,144],[256,635,241,144],[507,635,241,144],[758,635,241,144],[1009,635,240,144],[5,789,241,148],[256,789,241,148],[507,789,241,148],[758,789,241,148],[1009,789,240,148],[5,947,241,145],[256,947,241,145],[507,947,241,145],[758,947,241,145],[1009,947,240,145],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,241,147],[1009,1102,240,147]]],["अस्पताल","15273d1f",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,146],[256,475,241,146],[507,475,240,146],[757,475,241,146],[1008,475,241,146],[5,631,241,147],[256,631,241,147],[507,631,240,147],[757,631,241,147],[1008,631,241,147],[5,788,241,147],[256,788,241,147],[507,788,240,147],[757,788,241,147],[1008,788,241,147],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["रेलवे स्टेशन","c963717a",[[5,5,240,147],[255,5,241,147],[506,5,242,147],[758,5,241,147],[1009,5,240,147],[5,162,240,146],[255,162,241,146],[506,162,242,146],[758,162,241,146],[1009,162,240,146],[5,318,240,147],[255,318,241,147],[506,318,242,147],[758,318,241,147],[1009,318,240,147],[5,475,240,147],[255,475,241,147],[506,475,242,147],[758,475,241,147],[1009,475,240,147],[5,632,240,147],[255,632,241,147],[506,632,242,147],[758,632,241,147],[1009,632,240,147],[5,789,240,146],[255,789,241,146],[506,789,242,146],[758,789,241,146],[1009,789,240,146],[5,945,240,147],[255,945,241,147],[506,945,242,147],[758,945,241,147],[1009,945,240,147],[5,1102,240,147],[255,1102,241,147],[506,1102,242,147],[758,1102,241,147],[1009,1102,240,147]]],["बस अड्डा","090508c3",[[5,5,241,169],[256,5,241,169],[507,5,241,169],[758,5,240,169],[1008,5,241,169],[5,184,241,161],[256,184,241,161],[507,184,241,161],[758,184,240,161],[1008,184,241,161],[5,355,241,164],[256,355,241,164],[507,355,241,164],[758,355,240,164],[1008,355,241,164],[5,529,241,153],[256,529,241,153],[507,529,241,153],[758,529,240,153],[1008,529,241,153],[5,692,241,140],[256,692,241,140],[507,692,241,140],[758,692,240,140],[1008,692,241,140],[5,842,241,142],[256,842,241,142],[507,842,241,142],[758,842,240,142],[1008,842,241,142],[5,994,241,129],[256,994,241,129],[507,994,241,129],[758,994,240,129],[1008,994,241,129],[5,1133,241,116],[256,1133,241,116],[507,1133,241,116],[758,1133,240,116],[1008,1133,241,116]]],["मेला","25d05fee",[[5,5,241,146],[256,5,240,146],[506,5,241,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,240,147],[506,161,241,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,240,147],[506,318,241,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,240,147],[506,475,241,147],[757,475,241,147],[1008,475,241,147],[5,632,241,146],[256,632,240,146],[506,632,241,146],[757,632,241,146],[1008,632,241,146],[5,788,241,147],[256,788,240,147],[506,788,241,147],[757,788,241,147],[1008,788,241,147],[5,945,241,147],[256,945,240,147],[506,945,241,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,240,147],[506,1102,241,147],[757,1102,241,147],[1008,1102,241,147]]],["विवाह","4fe09fc2",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,240,147],[1008,5,241,147],[5,162,241,146],[256,162,241,146],[507,162,241,146],[758,162,240,146],[1008,162,241,146],[5,318,241,147],[256,318,241,147],[507,318,241,147],[758,318,240,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,240,147],[1008,475,241,147],[5,632,241,148],[256,632,241,148],[507,632,241,148],[758,632,240,148],[1008,632,241,148],[5,790,241,145],[256,790,241,145],[507,790,241,145],[758,790,240,145],[1008,790,241,145],[5,945,241,147],[256,945,241,147],[507,945,241,147],[758,945,240,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,240,147],[1008,1102,241,147]]],["दीपावली","49f9c3e3",[[5,5,241,147],[256,5,241,147],[507,5,241,147],[758,5,242,147],[1010,5,239,147],[5,162,241,147],[256,162,241,147],[507,162,241,147],[758,162,242,147],[1010,162,239,147],[5,319,241,146],[256,319,241,146],[507,319,241,146],[758,319,242,146],[1010,319,239,146],[5,475,241,147],[256,475,241,147],[507,475,241,147],[758,475,242,147],[1010,475,239,147],[5,632,241,147],[256,632,241,147],[507,632,241,147],[758,632,242,147],[1010,632,239,147],[5,789,241,147],[256,789,241,147],[507,789,241,147],[758,789,242,147],[1010,789,239,147],[5,946,241,146],[256,946,241,146],[507,946,241,146],[758,946,242,146],[1010,946,239,146],[5,1102,241,147],[256,1102,241,147],[507,1102,241,147],[758,1102,242,147],[1010,1102,239,147]]],["पार्क","ea27d209",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["दफ़्तर","ec62f1d0",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["थाना","cea175ec",[[5,5,241,146],[256,5,241,146],[507,5,240,146],[757,5,241,146],[1008,5,241,146],[5,161,241,147],[256,161,241,147],[507,161,240,147],[757,161,241,147],[1008,161,241,147],[5,318,241,147],[256,318,241,147],[507,318,240,147],[757,318,241,147],[1008,318,241,147],[5,475,241,147],[256,475,241,147],[507,475,240,147],[757,475,241,147],[1008,475,241,147],[5,632,241,147],[256,632,241,147],[507,632,240,147],[757,632,241,147],[1008,632,241,147],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]],["प्रयोगशाला","627c1d59",[[5,5,240,146],[255,5,241,146],[506,5,243,146],[759,5,241,146],[1010,5,239,146],[5,161,240,147],[255,161,241,147],[506,161,243,147],[759,161,241,147],[1010,161,239,147],[5,318,240,147],[255,318,241,147],[506,318,243,147],[759,318,241,147],[1010,318,239,147],[5,475,240,147],[255,475,241,147],[506,475,243,147],[759,475,241,147],[1010,475,239,147],[5,632,240,147],[255,632,241,147],[506,632,243,147],[759,632,241,147],[1010,632,239,147],[5,789,240,147],[255,789,241,147],[506,789,243,147],[759,789,241,147],[1010,789,239,147],[5,946,240,146],[255,946,241,146],[506,946,243,146],[759,946,241,146],[1010,946,239,146],[5,1102,240,147],[255,1102,241,147],[506,1102,243,147],[759,1102,241,147],[1010,1102,239,147]]],["अंतरिक्ष","85faa361",[[5,5,241,145],[256,5,241,145],[507,5,240,145],[757,5,241,145],[1008,5,241,145],[5,160,241,148],[256,160,241,148],[507,160,240,148],[757,160,241,148],[1008,160,241,148],[5,318,241,146],[256,318,241,146],[507,318,240,146],[757,318,241,146],[1008,318,241,146],[5,474,241,106],[256,474,241,106],[507,474,240,106],[757,474,241,106],[1008,474,241,106],[5,590,241,189],[256,590,241,189],[507,590,240,189],[757,590,241,189],[1008,590,241,189],[5,789,241,146],[256,789,241,146],[507,789,240,146],[757,789,241,146],[1008,789,241,146],[5,945,241,147],[256,945,241,147],[507,945,240,147],[757,945,241,147],[1008,945,241,147],[5,1102,241,147],[256,1102,241,147],[507,1102,240,147],[757,1102,241,147],[1008,1102,241,147]]]],choice11=el('work-bg');
 backdrops11.push(...[["बाँस का पुल","sv12-001",[[6,6,257,146],[275,6,241,146],[528,6,232,146],[772,6,234,146],[1018,6,230,146],[6,164,257,145],[275,164,241,145],[528,164,232,145],[772,164,234,145],[1018,164,230,145],[6,321,257,144],[275,321,241,144],[528,321,232,144],[772,321,234,144],[1018,321,230,144],[6,477,257,145],[275,477,241,145],[528,477,232,145],[772,477,234,145],[1018,477,230,145],[6,634,257,145],[275,634,241,145],[528,634,232,145],[772,634,234,145],[1018,634,230,145],[6,791,257,144],[275,791,241,144],[528,791,232,144],[772,791,234,144],[1018,791,230,144],[6,947,257,145],[275,947,241,145],[528,947,232,145],[772,947,234,145],[1018,947,230,145],[6,1104,257,144],[275,1104,241,144],[528,1104,232,144],[772,1104,234,144],[1018,1104,230,144]]],["प्राचीन पुस्तकालय","sv12-002",[[6,6,247,144],[265,6,235,144],[512,6,235,144],[759,6,256,144],[1027,6,221,144],[6,162,247,145],[265,162,235,145],[512,162,235,145],[759,162,256,145],[1027,162,221,145],[6,319,247,145],[265,319,235,145],[512,319,235,145],[759,319,256,145],[1027,319,221,145],[6,476,247,145],[265,476,235,145],[512,476,235,145],[759,476,256,145],[1027,476,221,145],[6,633,247,145],[265,633,235,145],[512,633,235,145],[759,633,256,145],[1027,633,221,145],[6,790,247,144],[265,790,235,144],[512,790,235,144],[759,790,256,144],[1027,790,221,144],[6,946,247,146],[265,946,235,146],[512,946,235,146],[759,946,256,146],[1027,946,221,146],[6,1104,247,144],[265,1104,235,144],[512,1104,235,144],[759,1104,256,144],[1027,1104,221,144]]],["गाँव में सूर्योदय","sv12-003",[[6,6,240,157],[258,6,238,157],[508,6,239,157],[759,6,239,157],[1010,6,238,157],[6,175,240,151],[258,175,238,151],[508,175,239,151],[759,175,239,151],[1010,175,238,151],[6,338,240,154],[258,338,238,154],[508,338,239,154],[759,338,239,154],[1010,338,238,154],[6,504,240,151],[258,504,238,151],[508,504,239,151],[759,504,239,151],[1010,504,238,151],[6,667,240,140],[258,667,238,140],[508,667,239,140],[759,667,239,140],[1010,667,238,140],[6,819,240,129],[258,819,238,129],[508,819,239,129],[759,819,239,129],[1010,819,238,129],[6,960,240,136],[258,960,238,136],[508,960,239,136],[759,960,239,136],[1010,960,238,136],[6,1108,240,140],[258,1108,238,140],[508,1108,239,140],[759,1108,239,140],[1010,1108,238,140]]],["लालटेन वाली गली","sv12-004",[[6,6,238,144],[256,6,240,144],[508,6,238,144],[758,6,240,144],[1010,6,238,144],[6,162,238,145],[256,162,240,145],[508,162,238,145],[758,162,240,145],[1010,162,238,145],[6,319,238,145],[256,319,240,145],[508,319,238,145],[758,319,240,145],[1010,319,238,145],[6,476,238,145],[256,476,240,145],[508,476,238,145],[758,476,240,145],[1010,476,238,145],[6,633,238,145],[256,633,240,145],[508,633,238,145],[758,633,240,145],[1010,633,238,145],[6,790,238,144],[256,790,240,144],[508,790,238,144],[758,790,240,144],[1010,790,238,144],[6,946,238,145],[256,946,240,145],[508,946,238,145],[758,946,240,145],[1010,946,238,145],[6,1103,238,145],[256,1103,240,145],[508,1103,238,145],[758,1103,240,145],[1010,1103,238,145]]],["तारों भरी रात","sv12-005",[[6,6,269,137],[287,6,268,137],[567,6,268,137],[847,6,268,137],[1127,6,269,137],[6,155,269,135],[287,155,268,135],[567,155,268,135],[847,155,268,135],[1127,155,269,135],[6,302,269,135],[287,302,268,135],[567,302,268,135],[847,302,268,135],[1127,302,269,135],[6,449,269,135],[287,449,268,135],[567,449,268,135],[847,449,268,135],[1127,449,269,135],[6,596,269,136],[287,596,268,136],[567,596,268,136],[847,596,268,136],[1127,596,269,136],[6,744,269,123],[287,744,268,123],[567,744,268,123],[847,744,268,123],[1127,744,269,123],[6,879,269,113],[287,879,268,113],[567,879,268,113],[847,879,268,113],[1127,879,269,113],[6,1004,269,112],[287,1004,268,112],[567,1004,268,112],[847,1004,268,112],[1127,1004,269,112]]],["गाँव का कुआँ","sv12-006",[[6,6,238,145],[256,6,237,145],[505,6,239,145],[756,6,235,145],[1003,6,237,145],[6,163,238,146],[256,163,237,146],[505,163,239,146],[756,163,235,146],[1003,163,237,146],[6,321,238,146],[256,321,237,146],[505,321,239,146],[756,321,235,146],[1003,321,237,146],[6,479,238,146],[256,479,237,146],[505,479,239,146],[756,479,235,146],[1003,479,237,146],[6,637,238,145],[256,637,237,145],[505,637,239,145],[756,637,235,145],[1003,637,237,145],[6,794,238,146],[256,794,237,146],[505,794,239,146],[756,794,235,146],[1003,794,237,146],[6,952,238,145],[256,952,237,145],[505,952,239,145],[756,952,235,145],[1003,952,237,145],[6,1109,238,147],[256,1109,237,147],[505,1109,239,147],[756,1109,235,147],[1003,1109,237,147]]],["देहाती नज़ारा","sv12-007",[[6,6,269,148],[287,6,268,148],[567,6,269,148],[848,6,268,148],[1128,6,268,148],[6,166,269,145],[287,166,268,145],[567,166,269,145],[848,166,268,145],[1128,166,268,145],[6,323,269,142],[287,323,268,142],[567,323,269,142],[848,323,268,142],[1128,323,268,142],[6,477,269,137],[287,477,268,137],[567,477,269,137],[848,477,268,137],[1128,477,268,137],[6,626,269,132],[287,626,268,132],[567,626,269,132],[848,626,268,132],[1128,626,268,132],[6,770,269,124],[287,770,268,124],[567,770,269,124],[848,770,268,124],[1128,770,268,124],[6,906,269,100],[287,906,268,100],[567,906,269,100],[848,906,268,100],[1128,906,268,100],[6,1018,269,98],[287,1018,268,98],[567,1018,269,98],[848,1018,268,98],[1128,1018,268,98]]],["खलिहान","sv12-008",[[6,6,268,141],[286,6,270,141],[568,6,268,141],[848,6,268,141],[1128,6,268,141],[6,159,268,141],[286,159,270,141],[568,159,268,141],[848,159,268,141],[1128,159,268,141],[6,312,268,142],[286,312,270,142],[568,312,268,142],[848,312,268,142],[1128,312,268,142],[6,466,268,138],[286,466,270,138],[568,466,268,138],[848,466,268,138],[1128,466,268,138],[6,616,268,126],[286,616,270,126],[568,616,268,126],[848,616,268,126],[1128,616,268,126],[6,754,268,112],[286,754,270,112],[568,754,268,112],[848,754,268,112],[1128,754,268,112],[6,878,268,111],[286,878,270,111],[568,878,268,111],[848,878,268,111],[1128,878,268,111],[6,1001,268,115],[286,1001,270,115],[568,1001,268,115],[848,1001,268,115],[1128,1001,268,115]]],["सरसों का खेत","sv12-009",[[6,6,239,144],[257,6,239,144],[508,6,238,144],[758,6,239,144],[1009,6,239,144],[6,162,239,145],[257,162,239,145],[508,162,238,145],[758,162,239,145],[1009,162,239,145],[6,319,239,145],[257,319,239,145],[508,319,238,145],[758,319,239,145],[1009,319,239,145],[6,476,239,144],[257,476,239,144],[508,476,238,144],[758,476,239,144],[1009,476,239,144],[6,632,239,145],[257,632,239,145],[508,632,238,145],[758,632,239,145],[1009,632,239,145],[6,789,239,145],[257,789,239,145],[508,789,238,145],[758,789,239,145],[1009,789,239,145],[6,946,239,145],[257,946,239,145],[508,946,238,145],[758,946,239,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,239,145],[1009,1103,239,145]]],["गन्ने का खेत","sv12-010",[[6,6,269,139],[287,6,268,139],[567,6,269,139],[848,6,267,139],[1127,6,269,139],[6,157,269,132],[287,157,268,132],[567,157,269,132],[848,157,267,132],[1127,157,269,132],[6,301,269,136],[287,301,268,136],[567,301,269,136],[848,301,267,136],[1127,301,269,136],[6,449,269,135],[287,449,268,135],[567,449,269,135],[848,449,267,135],[1127,449,269,135],[6,596,269,131],[287,596,268,131],[567,596,269,131],[848,596,267,131],[1127,596,269,131],[6,739,269,118],[287,739,268,118],[567,739,269,118],[848,739,267,118],[1127,739,269,118],[6,869,269,119],[287,869,268,119],[567,869,269,119],[848,869,267,119],[1127,869,269,119],[6,1000,269,116],[287,1000,268,116],[567,1000,269,116],[848,1000,267,116],[1127,1000,269,116]]],["सीढ़ीदार धान के खेत","sv12-011",[[6,6,260,150],[278,6,220,150],[510,6,236,150],[758,6,241,150],[1011,6,237,150],[6,168,260,150],[278,168,220,150],[510,168,236,150],[758,168,241,150],[1011,168,237,150],[6,330,260,150],[278,330,220,150],[510,330,236,150],[758,330,241,150],[1011,330,237,150],[6,492,260,144],[278,492,220,144],[510,492,236,144],[758,492,241,144],[1011,492,237,144],[6,648,260,134],[278,648,220,134],[510,648,236,134],[758,648,241,134],[1011,648,237,134],[6,794,260,138],[278,794,220,138],[510,794,236,138],[758,794,241,138],[1011,794,237,138],[6,944,260,143],[278,944,220,143],[510,944,236,143],[758,944,241,143],[1011,944,237,143],[6,1099,260,149],[278,1099,220,149],[510,1099,236,149],[758,1099,241,149],[1011,1099,237,149]]],["चाय का बागान","sv12-012",[[6,6,239,156],[257,6,239,156],[508,6,238,156],[758,6,239,156],[1009,6,239,156],[6,174,239,154],[257,174,239,154],[508,174,238,154],[758,174,239,154],[1009,174,239,154],[6,340,239,155],[257,340,239,155],[508,340,238,155],[758,340,239,155],[1009,340,239,155],[6,507,239,148],[257,507,239,148],[508,507,238,148],[758,507,239,148],[1009,507,239,148],[6,667,239,144],[257,667,239,144],[508,667,238,144],[758,667,239,144],[1009,667,239,144],[6,823,239,140],[257,823,239,140],[508,823,238,140],[758,823,239,140],[1009,823,239,140],[6,975,239,131],[257,975,239,131],[508,975,238,131],[758,975,239,131],[1009,975,239,131],[6,1118,239,130],[257,1118,239,130],[508,1118,238,130],[758,1118,239,130],[1009,1118,239,130]]],["सिंचाई नहर","sv12-013",[[6,6,268,144],[286,6,269,144],[567,6,268,144],[847,6,269,144],[1128,6,268,144],[6,162,268,140],[286,162,269,140],[567,162,268,140],[847,162,269,140],[1128,162,268,140],[6,314,268,130],[286,314,269,130],[567,314,268,130],[847,314,269,130],[1128,314,268,130],[6,456,268,130],[286,456,269,130],[567,456,268,130],[847,456,269,130],[1128,456,268,130],[6,598,268,130],[286,598,269,130],[567,598,268,130],[847,598,269,130],[1128,598,268,130],[6,740,268,123],[286,740,269,123],[567,740,268,123],[847,740,269,123],[1128,740,268,123],[6,875,268,118],[286,875,269,118],[567,875,268,118],[847,875,269,118],[1128,875,268,118],[6,1005,268,111],[286,1005,269,111],[567,1005,268,111],[847,1005,269,111],[1128,1005,268,111]]],["धूल भरी सड़क","sv12-014",[[6,6,268,143],[286,6,269,143],[567,6,270,143],[849,6,268,143],[1129,6,267,143],[6,161,268,141],[286,161,269,141],[567,161,270,141],[849,161,268,141],[1129,161,267,141],[6,314,268,142],[286,314,269,142],[567,314,270,142],[849,314,268,142],[1129,314,267,142],[6,468,268,142],[286,468,269,142],[567,468,270,142],[849,468,268,142],[1129,468,267,142],[6,622,268,128],[286,622,269,128],[567,622,270,128],[849,622,268,128],[1129,622,267,128],[6,762,268,121],[286,762,269,121],[567,762,270,121],[849,762,268,121],[1129,762,267,121],[6,895,268,111],[286,895,269,111],[567,895,270,111],[849,895,268,111],[1129,895,267,111],[6,1018,268,98],[286,1018,269,98],[567,1018,270,98],[849,1018,268,98],[1129,1018,267,98]]],["पंचायत","sv12-015",[[6,6,268,146],[286,6,269,146],[567,6,269,146],[848,6,268,146],[1128,6,268,146],[6,164,268,146],[286,164,269,146],[567,164,269,146],[848,164,268,146],[1128,164,268,146],[6,322,268,144],[286,322,269,144],[567,322,269,144],[848,322,268,144],[1128,322,268,144],[6,478,268,142],[286,478,269,142],[567,478,269,142],[848,478,268,142],[1128,478,268,142],[6,632,268,131],[286,632,269,131],[567,632,269,131],[848,632,268,131],[1128,632,268,131],[6,775,268,109],[286,775,269,109],[567,775,269,109],[848,775,268,109],[1128,775,268,109],[6,896,268,107],[286,896,269,107],[567,896,269,107],[848,896,268,107],[1128,896,268,107],[6,1015,268,101],[286,1015,269,101],[567,1015,269,101],[848,1015,268,101],[1128,1015,268,101]]],["मिट्टी की झोपड़ी","sv12-016",[[6,6,268,138],[286,6,269,138],[567,6,268,138],[847,6,269,138],[1128,6,268,138],[6,156,268,133],[286,156,269,133],[567,156,268,133],[847,156,269,133],[1128,156,268,133],[6,301,268,136],[286,301,269,136],[567,301,268,136],[847,301,269,136],[1128,301,268,136],[6,449,268,135],[286,449,269,135],[567,449,268,135],[847,449,269,135],[1128,449,268,135],[6,596,268,135],[286,596,269,135],[567,596,268,135],[847,596,269,135],[1128,596,268,135],[6,743,268,136],[286,743,269,136],[567,743,268,136],[847,743,269,136],[1128,743,268,136],[6,891,268,106],[286,891,269,106],[567,891,268,106],[847,891,269,106],[1128,891,268,106],[6,1009,268,107],[286,1009,269,107],[567,1009,268,107],[847,1009,269,107],[1128,1009,268,107]]],["झोपड़ी के बाहर","sv12-017",[[6,6,239,145],[257,6,239,145],[508,6,239,145],[759,6,238,145],[1009,6,239,145],[6,163,239,144],[257,163,239,144],[508,163,239,144],[759,163,238,144],[1009,163,239,144],[6,319,239,144],[257,319,239,144],[508,319,239,144],[759,319,238,144],[1009,319,239,144],[6,475,239,146],[257,475,239,146],[508,475,239,146],[759,475,238,146],[1009,475,239,146],[6,633,239,144],[257,633,239,144],[508,633,239,144],[759,633,238,144],[1009,633,239,144],[6,789,239,145],[257,789,239,145],[508,789,239,145],[759,789,238,145],[1009,789,239,145],[6,946,239,145],[257,946,239,145],[508,946,239,145],[759,946,238,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,239,145],[759,1103,238,145],[1009,1103,239,145]]],["देसी चूल्हा","sv12-018",[[6,6,268,141],[286,6,269,141],[567,6,269,141],[848,6,268,141],[1128,6,268,141],[6,159,268,137],[286,159,269,137],[567,159,269,137],[848,159,268,137],[1128,159,268,137],[6,308,268,137],[286,308,269,137],[567,308,269,137],[848,308,268,137],[1128,308,268,137],[6,457,268,130],[286,457,269,130],[567,457,269,130],[848,457,268,130],[1128,457,268,130],[6,599,268,131],[286,599,269,131],[567,599,269,131],[848,599,268,131],[1128,599,268,131],[6,742,268,121],[286,742,269,121],[567,742,269,121],[848,742,268,121],[1128,742,268,121],[6,875,268,115],[286,875,269,115],[567,875,269,115],[848,875,268,115],[1128,875,268,115],[6,1002,268,114],[286,1002,269,114],[567,1002,269,114],[848,1002,268,114],[1128,1002,268,114]]],["किराना दुकान","sv12-019",[[6,6,239,155],[257,6,239,155],[508,6,238,155],[758,6,239,155],[1009,6,239,155],[6,173,239,154],[257,173,239,154],[508,173,238,154],[758,173,239,154],[1009,173,239,154],[6,339,239,156],[257,339,239,156],[508,339,238,156],[758,339,239,156],[1009,339,239,156],[6,507,239,156],[257,507,239,156],[508,507,238,156],[758,507,239,156],[1009,507,239,156],[6,675,239,149],[257,675,239,149],[508,675,238,149],[758,675,239,149],[1009,675,239,149],[6,836,239,144],[257,836,239,144],[508,836,238,144],[758,836,239,144],[1009,836,239,144],[6,992,239,130],[257,992,239,130],[508,992,238,130],[758,992,239,130],[1009,992,239,130],[6,1134,239,114],[257,1134,239,114],[508,1134,238,114],[758,1134,239,114],[1009,1134,239,114]]],["कुम्हार की दुकान","sv12-020",[[6,6,268,137],[286,6,269,137],[567,6,268,137],[847,6,269,137],[1128,6,268,137],[6,155,268,137],[286,155,269,137],[567,155,268,137],[847,155,269,137],[1128,155,268,137],[6,304,268,134],[286,304,269,134],[567,304,268,134],[847,304,269,134],[1128,304,268,134],[6,450,268,135],[286,450,269,135],[567,450,268,135],[847,450,269,135],[1128,450,268,135],[6,597,268,126],[286,597,269,126],[567,597,268,126],[847,597,269,126],[1128,597,268,126],[6,735,268,119],[286,735,269,119],[567,735,268,119],[847,735,269,119],[1128,735,268,119],[6,866,268,122],[286,866,269,122],[567,866,268,122],[847,866,269,122],[1128,866,268,122],[6,1000,268,116],[286,1000,269,116],[567,1000,268,116],[847,1000,269,116],[1128,1000,268,116]]],["बढ़ई की कार्यशाला","sv12-021",[[6,6,268,139],[286,6,269,139],[567,6,269,139],[848,6,268,139],[1128,6,268,139],[6,157,268,137],[286,157,269,137],[567,157,269,137],[848,157,268,137],[1128,157,268,137],[6,306,268,138],[286,306,269,138],[567,306,269,138],[848,306,268,138],[1128,306,268,138],[6,456,268,137],[286,456,269,137],[567,456,269,137],[848,456,268,137],[1128,456,268,137],[6,605,268,128],[286,605,269,128],[567,605,269,128],[848,605,268,128],[1128,605,268,128],[6,745,268,120],[286,745,269,120],[567,745,269,120],[848,745,268,120],[1128,745,268,120],[6,877,268,113],[286,877,269,113],[567,877,269,113],[848,877,268,113],[1128,877,268,113],[6,1002,268,114],[286,1002,269,114],[567,1002,269,114],[848,1002,268,114],[1128,1002,268,114]]],["लोहार की भट्ठी","sv12-022",[[6,6,239,145],[257,6,239,145],[508,6,238,145],[758,6,239,145],[1009,6,239,145],[6,163,239,144],[257,163,239,144],[508,163,238,144],[758,163,239,144],[1009,163,239,144],[6,319,239,145],[257,319,239,145],[508,319,238,145],[758,319,239,145],[1009,319,239,145],[6,476,239,145],[257,476,239,145],[508,476,238,145],[758,476,239,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,238,145],[758,633,239,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,238,144],[758,790,239,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,238,145],[758,946,239,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,239,145],[1009,1103,239,145]]],["दूध की दुकान","sv12-023",[[6,6,269,138],[287,6,268,138],[567,6,268,138],[847,6,269,138],[1128,6,268,138],[6,156,269,134],[287,156,268,134],[567,156,268,134],[847,156,269,134],[1128,156,268,134],[6,302,269,135],[287,302,268,135],[567,302,268,135],[847,302,269,135],[1128,302,268,135],[6,449,269,135],[287,449,268,135],[567,449,268,135],[847,449,269,135],[1128,449,268,135],[6,596,269,136],[287,596,268,136],[567,596,268,136],[847,596,269,136],[1128,596,268,136],[6,744,269,134],[287,744,268,134],[567,744,268,134],[847,744,269,134],[1128,744,268,134],[6,890,269,112],[287,890,268,112],[567,890,268,112],[847,890,269,112],[1128,890,268,112],[6,1014,269,102],[287,1014,268,102],[567,1014,268,102],[847,1014,269,102],[1128,1014,268,102]]],["सड़क किनारे ढाबा","sv12-024",[[6,6,268,147],[286,6,269,147],[567,6,268,147],[847,6,269,147],[1128,6,268,147],[6,165,268,143],[286,165,269,143],[567,165,268,143],[847,165,269,143],[1128,165,268,143],[6,320,268,143],[286,320,269,143],[567,320,268,143],[847,320,269,143],[1128,320,268,143],[6,475,268,143],[286,475,269,143],[567,475,268,143],[847,475,269,143],[1128,475,268,143],[6,630,268,128],[286,630,269,128],[567,630,268,128],[847,630,269,128],[1128,630,268,128],[6,770,268,133],[286,770,269,133],[567,770,268,133],[847,770,269,133],[1128,770,268,133],[6,915,268,101],[286,915,269,101],[567,915,268,101],[847,915,269,101],[1128,915,268,101],[6,1028,268,88],[286,1028,269,88],[567,1028,268,88],[847,1028,269,88],[1128,1028,268,88]]],["मिठाई की दुकान","sv12-025",[[6,6,251,153],[269,6,227,153],[508,6,240,153],[760,6,227,153],[999,6,242,153],[6,171,251,157],[269,171,227,157],[508,171,240,157],[760,171,227,157],[999,171,242,157],[6,340,251,155],[269,340,227,155],[508,340,240,155],[760,340,227,155],[999,340,242,155],[6,507,251,146],[269,507,227,146],[508,507,240,146],[760,507,227,146],[999,507,242,146],[6,665,251,142],[269,665,227,142],[508,665,240,142],[760,665,227,142],[999,665,242,142],[6,819,251,128],[269,819,227,128],[508,819,240,128],[760,819,227,128],[999,819,242,128],[6,959,251,146],[269,959,227,146],[508,959,240,146],[760,959,227,146],[999,959,242,146],[6,1117,251,138],[269,1117,227,138],[508,1117,240,138],[760,1117,227,138],[999,1117,242,138]]],["सब्ज़ी की दुकान","sv12-026",[[6,6,241,146],[259,6,240,146],[511,6,230,146],[753,6,236,146],[1001,6,239,146],[6,164,241,151],[259,164,240,151],[511,164,230,151],[753,164,236,151],[1001,164,239,151],[6,327,241,151],[259,327,240,151],[511,327,230,151],[753,327,236,151],[1001,327,239,151],[6,490,241,138],[259,490,240,138],[511,490,230,138],[753,490,236,138],[1001,490,239,138],[6,640,241,143],[259,640,240,143],[511,640,230,143],[753,640,236,143],[1001,640,239,143],[6,795,241,147],[259,795,240,147],[511,795,230,147],[753,795,236,147],[1001,795,239,147],[6,954,241,142],[259,954,240,142],[511,954,230,142],[753,954,236,142],[1001,954,239,142],[6,1108,241,149],[259,1108,240,149],[511,1108,230,149],[753,1108,236,149],[1001,1108,239,149]]],["हाट बाज़ार","sv12-027",[[6,6,239,155],[257,6,239,155],[508,6,238,155],[758,6,239,155],[1009,6,239,155],[6,173,239,148],[257,173,239,148],[508,173,238,148],[758,173,239,148],[1009,173,239,148],[6,333,239,150],[257,333,239,150],[508,333,238,150],[758,333,239,150],[1009,333,239,150],[6,495,239,147],[257,495,239,147],[508,495,238,147],[758,495,239,147],[1009,495,239,147],[6,654,239,134],[257,654,239,134],[508,654,238,134],[758,654,239,134],[1009,654,239,134],[6,800,239,132],[257,800,239,132],[508,800,238,132],[758,800,239,132],[1009,800,239,132],[6,944,239,147],[257,944,239,147],[508,944,238,147],[758,944,239,147],[1009,944,239,147],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,239,145],[1009,1103,239,145]]],["हवेली का आँगन","sv12-028",[[6,6,269,147],[287,6,268,147],[567,6,268,147],[847,6,268,147],[1127,6,269,147],[6,165,269,147],[287,165,268,147],[567,165,268,147],[847,165,268,147],[1127,165,269,147],[6,324,269,144],[287,324,268,144],[567,324,268,144],[847,324,268,144],[1127,324,269,144],[6,480,269,146],[287,480,268,146],[567,480,268,146],[847,480,268,146],[1127,480,269,146],[6,638,269,127],[287,638,268,127],[567,638,268,127],[847,638,268,127],[1127,638,269,127],[6,777,269,126],[287,777,268,126],[567,777,268,126],[847,777,268,126],[1127,777,269,126],[6,915,269,107],[287,915,268,107],[567,915,268,107],[847,915,268,107],[1127,915,269,107],[6,1034,269,82],[287,1034,268,82],[567,1034,268,82],[847,1034,268,82],[1127,1034,269,82]]],["महल का द्वार","sv12-029",[[6,6,268,139],[286,6,269,139],[567,6,268,139],[847,6,268,139],[1127,6,269,139],[6,157,268,136],[286,157,269,136],[567,157,268,136],[847,157,268,136],[1127,157,269,136],[6,305,268,136],[286,305,269,136],[567,305,268,136],[847,305,268,136],[1127,305,269,136],[6,453,268,138],[286,453,269,138],[567,453,268,138],[847,453,268,138],[1127,453,269,138],[6,603,268,126],[286,603,269,126],[567,603,268,126],[847,603,268,126],[1127,603,269,126],[6,741,268,114],[286,741,269,114],[567,741,268,114],[847,741,268,114],[1127,741,269,114],[6,867,268,120],[286,867,269,120],[567,867,268,120],[847,867,268,120],[1127,867,269,120],[6,999,268,117],[286,999,269,117],[567,999,268,117],[847,999,268,117],[1127,999,269,117]]],["स्वर्ण सिंहासन","sv12-030",[[6,6,270,138],[288,6,270,138],[570,6,266,138],[848,6,267,138],[1127,6,269,138],[6,156,270,133],[288,156,270,133],[570,156,266,133],[848,156,267,133],[1127,156,269,133],[6,301,270,133],[288,301,270,133],[570,301,266,133],[848,301,267,133],[1127,301,269,133],[6,446,270,135],[288,446,270,135],[570,446,266,135],[848,446,267,135],[1127,446,269,135],[6,593,270,130],[288,593,270,130],[570,593,266,130],[848,593,267,130],[1127,593,269,130],[6,735,270,123],[288,735,270,123],[570,735,266,123],[848,735,267,123],[1127,735,269,123],[6,870,270,121],[288,870,270,121],[570,870,266,121],[848,870,267,121],[1127,870,269,121],[6,1003,270,113],[288,1003,270,113],[570,1003,266,113],[848,1003,267,113],[1127,1003,269,113]]],["राजसभा","sv12-031",[[6,6,238,147],[256,6,239,147],[507,6,240,147],[759,6,238,147],[1009,6,239,147],[6,165,238,143],[256,165,239,143],[507,165,240,143],[759,165,238,143],[1009,165,239,143],[6,320,238,144],[256,320,239,144],[507,320,240,144],[759,320,238,144],[1009,320,239,144],[6,476,238,145],[256,476,239,145],[507,476,240,145],[759,476,238,145],[1009,476,239,145],[6,633,238,144],[256,633,239,144],[507,633,240,144],[759,633,238,144],[1009,633,239,144],[6,789,238,145],[256,789,239,145],[507,789,240,145],[759,789,238,145],[1009,789,239,145],[6,946,238,145],[256,946,239,145],[507,946,240,145],[759,946,238,145],[1009,946,239,145],[6,1103,238,145],[256,1103,239,145],[507,1103,240,145],[759,1103,238,145],[1009,1103,239,145]]],["शाही बगीचा","sv12-032",[[6,6,241,143],[259,6,240,143],[511,6,241,143],[764,6,241,143],[1017,6,240,143],[6,161,241,144],[259,161,240,144],[511,161,241,144],[764,161,241,144],[1017,161,240,144],[6,317,241,143],[259,317,240,143],[511,317,241,143],[764,317,241,143],[1017,317,240,143],[6,472,241,144],[259,472,240,144],[511,472,241,144],[764,472,241,144],[1017,472,240,144],[6,628,241,144],[259,628,240,144],[511,628,241,144],[764,628,241,144],[1017,628,240,144],[6,784,241,144],[259,784,240,144],[511,784,241,144],[764,784,241,144],[1017,784,240,144],[6,940,241,143],[259,940,240,143],[511,940,241,143],[764,940,241,143],[1017,940,240,143],[6,1095,241,145],[259,1095,240,145],[511,1095,241,145],[764,1095,241,145],[1017,1095,240,145]]],["महल की छत","sv12-033",[[6,6,239,145],[257,6,239,145],[508,6,239,145],[759,6,238,145],[1009,6,239,145],[6,163,239,144],[257,163,239,144],[508,163,239,144],[759,163,238,144],[1009,163,239,144],[6,319,239,145],[257,319,239,145],[508,319,239,145],[759,319,238,145],[1009,319,239,145],[6,476,239,145],[257,476,239,145],[508,476,239,145],[759,476,238,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,239,145],[759,633,238,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,239,144],[759,790,238,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,239,145],[759,946,238,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,239,145],[759,1103,238,145],[1009,1103,239,145]]],["मशालों वाली सुरंग","sv12-034",[[6,6,239,144],[257,6,238,144],[507,6,240,144],[759,6,238,144],[1009,6,239,144],[6,162,239,145],[257,162,238,145],[507,162,240,145],[759,162,238,145],[1009,162,239,145],[6,319,239,145],[257,319,238,145],[507,319,240,145],[759,319,238,145],[1009,319,239,145],[6,476,239,145],[257,476,238,145],[507,476,240,145],[759,476,238,145],[1009,476,239,145],[6,633,239,145],[257,633,238,145],[507,633,240,145],[759,633,238,145],[1009,633,239,145],[6,790,239,144],[257,790,238,144],[507,790,240,144],[759,790,238,144],[1009,790,239,144],[6,946,239,145],[257,946,238,145],[507,946,240,145],[759,946,238,145],[1009,946,239,145],[6,1103,239,145],[257,1103,238,145],[507,1103,240,145],[759,1103,238,145],[1009,1103,239,145]]],["कालकोठरी","sv12-035",[[6,6,268,140],[286,6,268,140],[566,6,269,140],[847,6,268,140],[1127,6,269,140],[6,158,268,138],[286,158,268,138],[566,158,269,138],[847,158,268,138],[1127,158,269,138],[6,308,268,138],[286,308,268,138],[566,308,269,138],[847,308,268,138],[1127,308,269,138],[6,458,268,138],[286,458,268,138],[566,458,269,138],[847,458,268,138],[1127,458,269,138],[6,608,268,132],[286,608,268,132],[566,608,269,132],[847,608,268,132],[1127,608,269,132],[6,752,268,115],[286,752,268,115],[566,752,269,115],[847,752,268,115],[1127,752,269,115],[6,879,268,111],[286,879,268,111],[566,879,269,111],[847,879,268,111],[1127,879,269,111],[6,1002,268,114],[286,1002,268,114],[566,1002,269,114],[847,1002,268,114],[1127,1002,269,114]]],["शस्त्रागार","sv12-036",[[6,6,268,142],[286,6,268,142],[566,6,270,142],[848,6,268,142],[1128,6,268,142],[6,160,268,138],[286,160,268,138],[566,160,270,138],[848,160,268,138],[1128,160,268,138],[6,310,268,139],[286,310,268,139],[566,310,270,139],[848,310,268,139],[1128,310,268,139],[6,461,268,133],[286,461,268,133],[566,461,270,133],[848,461,268,133],[1128,461,268,133],[6,606,268,126],[286,606,268,126],[566,606,270,126],[848,606,268,126],[1128,606,268,126],[6,744,268,123],[286,744,268,123],[566,744,270,123],[848,744,268,123],[1128,744,268,123],[6,879,268,113],[286,879,268,113],[566,879,270,113],[848,879,268,113],[1128,879,268,113],[6,1004,268,112],[286,1004,268,112],[566,1004,270,112],[848,1004,268,112],[1128,1004,268,112]]],["शाही अस्तबल","sv12-037",[[6,6,244,146],[262,6,236,146],[510,6,230,146],[752,6,237,146],[1001,6,239,146],[6,164,244,145],[262,164,236,145],[510,164,230,145],[752,164,237,145],[1001,164,239,145],[6,321,244,146],[262,321,236,146],[510,321,230,146],[752,321,237,146],[1001,321,239,146],[6,479,244,147],[262,479,236,147],[510,479,230,147],[752,479,237,147],[1001,479,239,147],[6,638,244,146],[262,638,236,146],[510,638,230,146],[752,638,237,146],[1001,638,239,146],[6,796,244,145],[262,796,236,145],[510,796,230,145],[752,796,237,145],[1001,796,239,145],[6,953,244,145],[262,953,236,145],[510,953,230,145],[752,953,237,145],[1001,953,239,145],[6,1110,244,146],[262,1110,236,146],[510,1110,230,146],[752,1110,237,146],[1001,1110,239,146]]],["गढ़ दुर्ग","sv12-038",[[6,6,269,135],[287,6,268,135],[567,6,268,135],[847,6,268,135],[1127,6,269,135],[6,153,269,121],[287,153,268,121],[567,153,268,121],[847,153,268,121],[1127,153,269,121],[6,286,269,127],[287,286,268,127],[567,286,268,127],[847,286,268,127],[1127,286,269,127],[6,425,269,129],[287,425,268,129],[567,425,268,129],[847,425,268,129],[1127,425,269,129],[6,566,269,128],[287,566,268,128],[567,566,268,128],[847,566,268,128],[1127,566,269,128],[6,706,269,128],[287,706,268,128],[567,706,268,128],[847,706,268,128],[1127,706,269,128],[6,846,269,126],[287,846,268,126],[567,846,268,126],[847,846,268,126],[1127,846,269,126],[6,984,269,132],[287,984,268,132],[567,984,268,132],[847,984,268,132],[1127,984,269,132]]],["राजपथ","sv12-039",[[6,6,268,139],[286,6,269,139],[567,6,268,139],[847,6,269,139],[1128,6,268,139],[6,157,268,139],[286,157,269,139],[567,157,268,139],[847,157,269,139],[1128,157,268,139],[6,308,268,138],[286,308,269,138],[567,308,268,138],[847,308,269,138],[1128,308,268,138],[6,458,268,138],[286,458,269,138],[567,458,268,138],[847,458,269,138],[1128,458,268,138],[6,608,268,134],[286,608,269,134],[567,608,268,134],[847,608,269,134],[1128,608,268,134],[6,754,268,117],[286,754,269,117],[567,754,268,117],[847,754,269,117],[1128,754,268,117],[6,883,268,111],[286,883,269,111],[567,883,268,111],[847,883,269,111],[1128,883,268,111],[6,1006,268,110],[286,1006,269,110],[567,1006,268,110],[847,1006,269,110],[1128,1006,268,110]]],["गुरुकुल","sv12-040",[[6,6,239,145],[257,6,239,145],[508,6,239,145],[759,6,238,145],[1009,6,239,145],[6,163,239,144],[257,163,239,144],[508,163,239,144],[759,163,238,144],[1009,163,239,144],[6,319,239,145],[257,319,239,145],[508,319,239,145],[759,319,238,145],[1009,319,239,145],[6,476,239,145],[257,476,239,145],[508,476,239,145],[759,476,238,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,239,145],[759,633,238,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,239,144],[759,790,238,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,239,145],[759,946,238,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,239,145],[759,1103,238,145],[1009,1103,239,145]]],["यज्ञ वेदी","sv12-041",[[6,6,268,148],[286,6,269,148],[567,6,268,148],[847,6,268,148],[1127,6,269,148],[6,166,268,142],[286,166,269,142],[567,166,268,142],[847,166,268,142],[1127,166,269,142],[6,320,268,140],[286,320,269,140],[567,320,268,140],[847,320,268,140],[1127,320,269,140],[6,472,268,137],[286,472,269,137],[567,472,268,137],[847,472,268,137],[1127,472,269,137],[6,621,268,122],[286,621,269,122],[567,621,268,122],[847,621,268,122],[1127,621,269,122],[6,755,268,117],[286,755,269,117],[567,755,268,117],[847,755,268,117],[1127,755,269,117],[6,884,268,114],[286,884,269,114],[567,884,268,114],[847,884,268,114],[1127,884,269,114],[6,1010,268,106],[286,1010,269,106],[567,1010,268,106],[847,1010,268,106],[1127,1010,269,106]]],["पवित्र वन","sv12-042",[[6,6,268,136],[286,6,268,136],[566,6,270,136],[848,6,267,136],[1127,6,269,136],[6,154,268,134],[286,154,268,134],[566,154,270,134],[848,154,267,134],[1127,154,269,134],[6,300,268,132],[286,300,268,132],[566,300,270,132],[848,300,267,132],[1127,300,269,132],[6,444,268,135],[286,444,268,135],[566,444,270,135],[848,444,267,135],[1127,444,269,135],[6,591,268,129],[286,591,268,129],[566,591,270,129],[848,591,267,129],[1127,591,269,129],[6,732,268,124],[286,732,268,124],[566,732,270,124],[848,732,267,124],[1127,732,269,124],[6,868,268,120],[286,868,268,120],[566,868,270,120],[848,868,267,120],[1127,868,269,120],[6,1000,268,116],[286,1000,268,116],[566,1000,270,116],[848,1000,267,116],[1127,1000,269,116]]],["पहाड़ी मंदिर","sv12-043",[[6,6,268,136],[286,6,269,136],[567,6,268,136],[847,6,269,136],[1128,6,268,136],[6,154,268,134],[286,154,269,134],[567,154,268,134],[847,154,269,134],[1128,154,268,134],[6,300,268,136],[286,300,269,136],[567,300,268,136],[847,300,269,136],[1128,300,268,136],[6,448,268,135],[286,448,269,135],[567,448,268,135],[847,448,269,135],[1128,448,268,135],[6,595,268,128],[286,595,269,128],[567,595,268,128],[847,595,269,128],[1128,595,268,128],[6,735,268,118],[286,735,269,118],[567,735,268,118],[847,735,269,118],[1128,735,268,118],[6,865,268,123],[286,865,269,123],[567,865,268,123],[847,865,269,123],[1128,865,268,123],[6,1000,268,116],[286,1000,269,116],[567,1000,268,116],[847,1000,269,116],[1128,1000,268,116]]],["मंदिर घाट","sv12-044",[[6,6,239,145],[257,6,239,145],[508,6,238,145],[758,6,239,145],[1009,6,239,145],[6,163,239,144],[257,163,239,144],[508,163,238,144],[758,163,239,144],[1009,163,239,144],[6,319,239,145],[257,319,239,145],[508,319,238,145],[758,319,239,145],[1009,319,239,145],[6,476,239,145],[257,476,239,145],[508,476,238,145],[758,476,239,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,238,145],[758,633,239,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,238,144],[758,790,239,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,238,145],[758,946,239,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,239,145],[1009,1103,239,145]]],["दीपों का घाट","sv12-045",[[6,6,239,147],[257,6,239,147],[508,6,238,147],[758,6,240,147],[1010,6,238,147],[6,165,239,146],[257,165,239,146],[508,165,238,146],[758,165,240,146],[1010,165,238,146],[6,323,239,149],[257,323,239,149],[508,323,238,149],[758,323,240,149],[1010,323,238,149],[6,484,239,142],[257,484,239,142],[508,484,238,142],[758,484,240,142],[1010,484,238,142],[6,638,239,145],[257,638,239,145],[508,638,238,145],[758,638,240,145],[1010,638,238,145],[6,795,239,143],[257,795,239,143],[508,795,238,143],[758,795,240,143],[1010,795,238,143],[6,950,239,140],[257,950,239,140],[508,950,238,140],[758,950,240,140],[1010,950,238,140],[6,1102,239,146],[257,1102,239,146],[508,1102,238,146],[758,1102,240,146],[1010,1102,238,146]]],["कमल सरोवर","sv12-046",[[6,6,239,144],[257,6,239,144],[508,6,238,144],[758,6,239,144],[1009,6,239,144],[6,162,239,146],[257,162,239,146],[508,162,238,146],[758,162,239,146],[1009,162,239,146],[6,320,239,144],[257,320,239,144],[508,320,238,144],[758,320,239,144],[1009,320,239,144],[6,476,239,145],[257,476,239,145],[508,476,238,145],[758,476,239,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,238,145],[758,633,239,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,238,144],[758,790,239,144],[1009,790,239,144],[6,946,239,146],[257,946,239,146],[508,946,238,146],[758,946,239,146],[1009,946,239,146],[6,1104,239,144],[257,1104,239,144],[508,1104,238,144],[758,1104,239,144],[1009,1104,239,144]]],["स्वर्ण नगरी","sv12-047",[[6,6,268,135],[286,6,269,135],[567,6,269,135],[848,6,269,135],[1129,6,267,135],[6,153,268,139],[286,153,269,139],[567,153,269,139],[848,153,269,139],[1129,153,267,139],[6,304,268,133],[286,304,269,133],[567,304,269,133],[848,304,269,133],[1129,304,267,133],[6,449,268,137],[286,449,269,137],[567,449,269,137],[848,449,269,137],[1129,449,267,137],[6,598,268,134],[286,598,269,134],[567,598,269,134],[848,598,269,134],[1129,598,267,134],[6,744,268,120],[286,744,269,120],[567,744,269,120],[848,744,269,120],[1129,744,267,120],[6,876,268,111],[286,876,269,111],[567,876,269,111],[848,876,269,111],[1129,876,267,111],[6,999,268,117],[286,999,269,117],[567,999,269,117],[848,999,269,117],[1129,999,267,117]]],["आकाश का पुष्प उद्यान","sv12-048",[[6,6,268,141],[286,6,269,141],[567,6,268,141],[847,6,268,141],[1127,6,269,141],[6,159,268,138],[286,159,269,138],[567,159,268,138],[847,159,268,138],[1127,159,269,138],[6,309,268,140],[286,309,269,140],[567,309,268,140],[847,309,268,140],[1127,309,269,140],[6,461,268,122],[286,461,269,122],[567,461,268,122],[847,461,268,122],[1127,461,269,122],[6,595,268,120],[286,595,269,120],[567,595,268,120],[847,595,268,120],[1127,595,269,120],[6,727,268,122],[286,727,269,122],[567,727,268,122],[847,727,268,122],[1127,727,269,122],[6,861,268,121],[286,861,269,121],[567,861,268,121],[847,861,268,121],[1127,861,269,121],[6,994,268,122],[286,994,269,122],[567,994,268,122],[847,994,268,122],[1127,994,269,122]]],["बादलों का दरबार","sv12-049",[[6,6,269,129],[287,6,269,129],[568,6,268,129],[848,6,268,129],[1128,6,268,129],[6,147,269,128],[287,147,269,128],[568,147,268,128],[848,147,268,128],[1128,147,268,128],[6,287,269,128],[287,287,269,128],[568,287,268,128],[848,287,268,128],[1128,287,268,128],[6,427,269,127],[287,427,269,127],[568,427,268,127],[848,427,268,127],[1128,427,268,127],[6,566,269,128],[287,566,269,128],[568,566,268,128],[848,566,268,128],[1128,566,268,128],[6,706,269,129],[287,706,269,129],[568,706,268,129],[848,706,268,129],[1128,706,268,129],[6,847,269,127],[287,847,269,127],[568,847,268,127],[848,847,268,127],[1128,847,268,127],[6,986,269,130],[287,986,269,130],[568,986,268,130],[848,986,268,130],[1128,986,268,130]]],["नागलोक","sv12-050",[[6,6,268,136],[286,6,270,136],[568,6,267,136],[847,6,269,136],[1128,6,268,136],[6,154,268,135],[286,154,270,135],[568,154,267,135],[847,154,269,135],[1128,154,268,135],[6,301,268,135],[286,301,270,135],[568,301,267,135],[847,301,269,135],[1128,301,268,135],[6,448,268,135],[286,448,270,135],[568,448,267,135],[847,448,269,135],[1128,448,268,135],[6,595,268,126],[286,595,270,126],[568,595,267,126],[847,595,269,126],[1128,595,268,126],[6,733,268,115],[286,733,270,115],[568,733,267,115],[847,733,269,115],[1128,733,268,115],[6,860,268,123],[286,860,270,123],[568,860,267,123],[847,860,269,123],[1128,860,268,123],[6,995,268,121],[286,995,270,121],[568,995,267,121],[847,995,269,121],[1128,995,268,121]]],["काला दुर्ग","sv12-051",[[6,6,239,145],[257,6,239,145],[508,6,239,145],[759,6,239,145],[1010,6,238,145],[6,163,239,144],[257,163,239,144],[508,163,239,144],[759,163,239,144],[1010,163,238,144],[6,319,239,145],[257,319,239,145],[508,319,239,145],[759,319,239,145],[1010,319,238,145],[6,476,239,145],[257,476,239,145],[508,476,239,145],[759,476,239,145],[1010,476,238,145],[6,633,239,144],[257,633,239,144],[508,633,239,144],[759,633,239,144],[1010,633,238,144],[6,789,239,145],[257,789,239,145],[508,789,239,145],[759,789,239,145],[1010,789,238,145],[6,946,239,145],[257,946,239,145],[508,946,239,145],[759,946,239,145],[1010,946,238,145],[6,1103,239,145],[257,1103,239,145],[508,1103,239,145],[759,1103,239,145],[1010,1103,238,145]]],["अग्निलोक","sv12-052",[[6,6,269,139],[287,6,268,139],[567,6,268,139],[847,6,268,139],[1127,6,269,139],[6,157,269,139],[287,157,268,139],[567,157,268,139],[847,157,268,139],[1127,157,269,139],[6,308,269,135],[287,308,268,135],[567,308,268,135],[847,308,268,135],[1127,308,269,135],[6,455,269,133],[287,455,268,133],[567,455,268,133],[847,455,268,133],[1127,455,269,133],[6,600,269,131],[287,600,268,131],[567,600,268,131],[847,600,268,131],[1127,600,269,131],[6,743,269,117],[287,743,268,117],[567,743,268,117],[847,743,268,117],[1127,743,269,117],[6,872,269,114],[287,872,268,114],[567,872,268,114],[847,872,268,114],[1127,872,269,114],[6,998,269,118],[287,998,268,118],[567,998,268,118],[847,998,268,118],[1127,998,269,118]]],["हिम महल","sv12-053",[[6,6,268,146],[286,6,234,146],[532,6,218,146],[762,6,236,146],[1010,6,238,146],[6,164,268,142],[286,164,234,142],[532,164,218,142],[762,164,236,142],[1010,164,238,142],[6,318,268,147],[286,318,234,147],[532,318,218,147],[762,318,236,147],[1010,318,238,147],[6,477,268,144],[286,477,234,144],[532,477,218,144],[762,477,236,144],[1010,477,238,144],[6,633,268,145],[286,633,234,145],[532,633,218,145],[762,633,236,145],[1010,633,238,145],[6,790,268,144],[286,790,234,144],[532,790,218,144],[762,790,236,144],[1010,790,238,144],[6,946,268,143],[286,946,234,143],[532,946,218,143],[762,946,236,143],[1010,946,238,143],[6,1101,268,147],[286,1101,234,147],[532,1101,218,147],[762,1101,236,147],[1010,1101,238,147]]],["चाँदनी वन","sv12-054",[[6,6,268,141],[286,6,269,141],[567,6,268,141],[847,6,269,141],[1128,6,268,141],[6,159,268,140],[286,159,269,140],[567,159,268,140],[847,159,269,140],[1128,159,268,140],[6,311,268,135],[286,311,269,135],[567,311,268,135],[847,311,269,135],[1128,311,268,135],[6,458,268,135],[286,458,269,135],[567,458,268,135],[847,458,269,135],[1128,458,268,135],[6,605,268,126],[286,605,269,126],[567,605,268,126],[847,605,269,126],[1128,605,268,126],[6,743,268,119],[286,743,269,119],[567,743,268,119],[847,743,269,119],[1128,743,268,119],[6,874,268,118],[286,874,269,118],[567,874,268,118],[847,874,269,118],[1128,874,268,118],[6,1004,268,112],[286,1004,269,112],[567,1004,268,112],[847,1004,269,112],[1128,1004,268,112]]],["बाँस का जंगल","sv12-055",[[6,6,269,140],[287,6,269,140],[568,6,267,140],[847,6,268,140],[1127,6,269,140],[6,158,269,138],[287,158,269,138],[568,158,267,138],[847,158,268,138],[1127,158,269,138],[6,308,269,137],[287,308,269,137],[568,308,267,137],[847,308,268,137],[1127,308,269,137],[6,457,269,138],[287,457,269,138],[568,457,267,138],[847,457,268,138],[1127,457,269,138],[6,607,269,129],[287,607,269,129],[568,607,267,129],[847,607,268,129],[1127,607,269,129],[6,748,269,116],[287,748,269,116],[568,748,267,116],[847,748,268,116],[1127,748,269,116],[6,876,269,113],[287,876,269,113],[568,876,267,113],[847,876,268,113],[1127,876,269,113],[6,1001,269,115],[287,1001,269,115],[568,1001,267,115],[847,1001,268,115],[1127,1001,269,115]]],["बरगद","sv12-056",[[6,6,268,139],[286,6,269,139],[567,6,268,139],[847,6,268,139],[1127,6,269,139],[6,157,268,138],[286,157,269,138],[567,157,268,138],[847,157,268,138],[1127,157,269,138],[6,307,268,140],[286,307,269,140],[567,307,268,140],[847,307,268,140],[1127,307,269,140],[6,459,268,137],[286,459,269,137],[567,459,268,137],[847,459,268,137],[1127,459,269,137],[6,608,268,119],[286,608,269,119],[567,608,268,119],[847,608,268,119],[1127,608,269,119],[6,739,268,118],[286,739,269,118],[567,739,268,118],[847,739,268,118],[1127,739,269,118],[6,869,268,120],[286,869,269,120],[567,869,268,120],[847,869,268,120],[1127,869,269,120],[6,1001,268,115],[286,1001,269,115],[567,1001,268,115],[847,1001,268,115],[1127,1001,269,115]]],["घना जंगल","sv12-057",[[6,6,268,141],[286,6,269,141],[567,6,268,141],[847,6,268,141],[1127,6,269,141],[6,159,268,138],[286,159,269,138],[567,159,268,138],[847,159,268,138],[1127,159,269,138],[6,309,268,139],[286,309,269,139],[567,309,268,139],[847,309,268,139],[1127,309,269,139],[6,460,268,140],[286,460,269,140],[567,460,268,140],[847,460,268,140],[1127,460,269,140],[6,612,268,138],[286,612,269,138],[567,612,268,138],[847,612,268,138],[1127,612,269,138],[6,762,268,119],[286,762,269,119],[567,762,268,119],[847,762,268,119],[1127,762,269,119],[6,893,268,107],[286,893,269,107],[567,893,268,107],[847,893,268,107],[1127,893,269,107],[6,1012,268,104],[286,1012,269,104],[567,1012,268,104],[847,1012,268,104],[1127,1012,269,104]]],["वन की नदी","sv12-058",[[6,6,268,147],[286,6,269,147],[567,6,268,147],[847,6,269,147],[1128,6,268,147],[6,165,268,137],[286,165,269,137],[567,165,268,137],[847,165,269,137],[1128,165,268,137],[6,314,268,132],[286,314,269,132],[567,314,268,132],[847,314,269,132],[1128,314,268,132],[6,458,268,128],[286,458,269,128],[567,458,268,128],[847,458,269,128],[1128,458,268,128],[6,598,268,128],[286,598,269,128],[567,598,268,128],[847,598,269,128],[1128,598,268,128],[6,738,268,119],[286,738,269,119],[567,738,268,119],[847,738,269,119],[1128,738,268,119],[6,869,268,121],[286,869,269,121],[567,869,268,121],[847,869,269,121],[1128,869,268,121],[6,1002,268,114],[286,1002,269,114],[567,1002,268,114],[847,1002,269,114],[1128,1002,268,114]]],["लकड़ी का पुल","sv12-059",[[6,6,268,143],[286,6,268,143],[566,6,271,143],[849,6,267,143],[1128,6,268,143],[6,161,268,139],[286,161,268,139],[566,161,271,139],[849,161,267,139],[1128,161,268,139],[6,312,268,142],[286,312,268,142],[566,312,271,142],[849,312,267,142],[1128,312,268,142],[6,466,268,138],[286,466,268,138],[566,466,271,138],[849,466,267,138],[1128,466,268,138],[6,616,268,121],[286,616,268,121],[566,616,271,121],[849,616,267,121],[1128,616,268,121],[6,749,268,116],[286,749,268,116],[566,749,271,116],[849,749,267,116],[1128,749,268,116],[6,877,268,117],[286,877,268,117],[566,877,271,117],[849,877,267,117],[1128,877,268,117],[6,1006,268,110],[286,1006,268,110],[566,1006,271,110],[849,1006,267,110],[1128,1006,268,110]]],["पेड़ पर घर","sv12-060",[[6,6,268,139],[286,6,269,139],[567,6,268,139],[847,6,268,139],[1127,6,269,139],[6,157,268,140],[286,157,269,140],[567,157,268,140],[847,157,268,140],[1127,157,269,140],[6,309,268,139],[286,309,269,139],[567,309,268,139],[847,309,268,139],[1127,309,269,139],[6,460,268,140],[286,460,269,140],[567,460,268,140],[847,460,268,140],[1127,460,269,140],[6,612,268,125],[286,612,269,125],[567,612,268,125],[847,612,268,125],[1127,612,269,125],[6,749,268,110],[286,749,269,110],[567,749,268,110],[847,749,268,110],[1127,749,269,110],[6,871,268,118],[286,871,269,118],[567,871,268,118],[847,871,268,118],[1127,871,269,118],[6,1001,268,115],[286,1001,269,115],[567,1001,268,115],[847,1001,268,115],[1127,1001,269,115]]],["स्वर्ण गुफा","sv12-061",[[6,6,246,146],[264,6,238,146],[514,6,219,146],[745,6,236,146],[993,6,245,146],[6,164,246,146],[264,164,238,146],[514,164,219,146],[745,164,236,146],[993,164,245,146],[6,322,246,146],[264,322,238,146],[514,322,219,146],[745,322,236,146],[993,322,245,146],[6,480,246,145],[264,480,238,145],[514,480,219,145],[745,480,236,145],[993,480,245,145],[6,637,246,146],[264,637,238,146],[514,637,219,146],[745,637,236,146],[993,637,245,146],[6,795,246,146],[264,795,238,146],[514,795,219,146],[745,795,236,146],[993,795,245,146],[6,953,246,147],[264,953,238,147],[514,953,219,147],[745,953,236,147],[993,953,245,147],[6,1112,246,146],[264,1112,238,146],[514,1112,219,146],[745,1112,236,146],[993,1112,245,146]]],["क्रिस्टल गुफा","sv12-062",[[6,6,239,144],[257,6,239,144],[508,6,238,144],[758,6,240,144],[1010,6,238,144],[6,162,239,145],[257,162,239,145],[508,162,238,145],[758,162,240,145],[1010,162,238,145],[6,319,239,145],[257,319,239,145],[508,319,238,145],[758,319,240,145],[1010,319,238,145],[6,476,239,144],[257,476,239,144],[508,476,238,144],[758,476,240,144],[1010,476,238,144],[6,632,239,146],[257,632,239,146],[508,632,238,146],[758,632,240,146],[1010,632,238,146],[6,790,239,144],[257,790,239,144],[508,790,238,144],[758,790,240,144],[1010,790,238,144],[6,946,239,145],[257,946,239,145],[508,946,238,145],[758,946,240,145],[1010,946,238,145],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,240,145],[1010,1103,238,145]]],["चट्टानें","sv12-063",[[6,6,268,139],[286,6,269,139],[567,6,268,139],[847,6,269,139],[1128,6,268,139],[6,157,268,139],[286,157,269,139],[567,157,268,139],[847,157,269,139],[1128,157,268,139],[6,308,268,137],[286,308,269,137],[567,308,268,137],[847,308,269,137],[1128,308,268,137],[6,457,268,132],[286,457,269,132],[567,457,268,132],[847,457,269,132],[1128,457,268,132],[6,601,268,132],[286,601,269,132],[567,601,268,132],[847,601,269,132],[1128,601,268,132],[6,745,268,117],[286,745,269,117],[567,745,268,117],[847,745,269,117],[1128,745,268,117],[6,874,268,115],[286,874,269,115],[567,874,268,115],[847,874,269,115],[1128,874,268,115],[6,1001,268,115],[286,1001,269,115],[567,1001,268,115],[847,1001,269,115],[1128,1001,268,115]]],["फूलों की घाटी","sv12-064",[[6,6,238,144],[256,6,240,144],[508,6,239,144],[759,6,239,144],[1010,6,238,144],[6,162,238,145],[256,162,240,145],[508,162,239,145],[759,162,239,145],[1010,162,238,145],[6,319,238,145],[256,319,240,145],[508,319,239,145],[759,319,239,145],[1010,319,238,145],[6,476,238,144],[256,476,240,144],[508,476,239,144],[759,476,239,144],[1010,476,238,144],[6,632,238,145],[256,632,240,145],[508,632,239,145],[759,632,239,145],[1010,632,238,145],[6,789,238,145],[256,789,240,145],[508,789,239,145],[759,789,239,145],[1010,789,238,145],[6,946,238,145],[256,946,240,145],[508,946,239,145],[759,946,239,145],[1010,946,238,145],[6,1103,238,145],[256,1103,240,145],[508,1103,239,145],[759,1103,239,145],[1010,1103,238,145]]],["सेब का बाग","sv12-065",[[6,6,269,141],[287,6,268,141],[567,6,268,141],[847,6,268,141],[1127,6,269,141],[6,159,269,138],[287,159,268,138],[567,159,268,138],[847,159,268,138],[1127,159,269,138],[6,309,269,139],[287,309,268,139],[567,309,268,139],[847,309,268,139],[1127,309,269,139],[6,460,269,142],[287,460,268,142],[567,460,268,142],[847,460,268,142],[1127,460,269,142],[6,614,269,130],[287,614,268,130],[567,614,268,130],[847,614,268,130],[1127,614,269,130],[6,756,269,114],[287,756,268,114],[567,756,268,114],[847,756,268,114],[1127,756,269,114],[6,882,269,111],[287,882,268,111],[567,882,268,111],[847,882,268,111],[1127,882,269,111],[6,1005,269,111],[287,1005,268,111],[567,1005,268,111],[847,1005,268,111],[1127,1005,269,111]]],["समुद्री गुफा","sv12-066",[[6,6,238,145],[256,6,240,145],[508,6,238,145],[758,6,239,145],[1009,6,239,145],[6,163,238,144],[256,163,240,144],[508,163,238,144],[758,163,239,144],[1009,163,239,144],[6,319,238,145],[256,319,240,145],[508,319,238,145],[758,319,239,145],[1009,319,239,145],[6,476,238,145],[256,476,240,145],[508,476,238,145],[758,476,239,145],[1009,476,239,145],[6,633,238,144],[256,633,240,144],[508,633,238,144],[758,633,239,144],[1009,633,239,144],[6,789,238,145],[256,789,240,145],[508,789,238,145],[758,789,239,145],[1009,789,239,145],[6,946,238,145],[256,946,240,145],[508,946,238,145],[758,946,239,145],[1009,946,239,145],[6,1103,238,145],[256,1103,240,145],[508,1103,238,145],[758,1103,239,145],[1009,1103,239,145]]],["आम का बाग","sv12-067",[[6,6,269,147],[287,6,268,147],[567,6,268,147],[847,6,269,147],[1128,6,268,147],[6,165,269,146],[287,165,268,146],[567,165,268,146],[847,165,269,146],[1128,165,268,146],[6,323,269,144],[287,323,268,144],[567,323,268,144],[847,323,269,144],[1128,323,268,144],[6,479,269,135],[287,479,268,135],[567,479,268,135],[847,479,269,135],[1128,479,268,135],[6,626,269,129],[287,626,268,129],[567,626,268,129],[847,626,269,129],[1128,626,268,129],[6,767,269,114],[287,767,268,114],[567,767,268,114],[847,767,269,114],[1128,767,268,114],[6,893,269,107],[287,893,268,107],[567,893,268,107],[847,893,269,107],[1128,893,268,107],[6,1012,269,104],[287,1012,268,104],[567,1012,268,104],[847,1012,269,104],[1128,1012,268,104]]],["नारियल का तट","sv12-068",[[6,6,269,141],[287,6,268,141],[567,6,268,141],[847,6,268,141],[1127,6,269,141],[6,159,269,137],[287,159,268,137],[567,159,268,137],[847,159,268,137],[1127,159,269,137],[6,308,269,141],[287,308,268,141],[567,308,268,141],[847,308,268,141],[1127,308,269,141],[6,461,269,139],[287,461,268,139],[567,461,268,139],[847,461,268,139],[1127,461,269,139],[6,612,269,134],[287,612,268,134],[567,612,268,134],[847,612,268,134],[1127,612,269,134],[6,758,269,117],[287,758,268,117],[567,758,268,117],[847,758,268,117],[1127,758,269,117],[6,887,269,111],[287,887,268,111],[567,887,268,111],[847,887,268,111],[1127,887,269,111],[6,1010,269,106],[287,1010,268,106],[567,1010,268,106],[847,1010,268,106],[1127,1010,269,106]]],["बंदरगाह","sv12-069",[[6,6,239,159],[257,6,239,159],[508,6,238,159],[758,6,240,159],[1010,6,238,159],[6,177,239,146],[257,177,239,146],[508,177,238,146],[758,177,240,146],[1010,177,238,146],[6,335,239,146],[257,335,239,146],[508,335,238,146],[758,335,240,146],[1010,335,238,146],[6,493,239,140],[257,493,239,140],[508,493,238,140],[758,493,240,140],[1010,493,238,140],[6,645,239,138],[257,645,239,138],[508,645,238,138],[758,645,240,138],[1010,645,238,138],[6,795,239,137],[257,795,239,137],[508,795,238,137],[758,795,240,137],[1010,795,238,137],[6,944,239,145],[257,944,239,145],[508,944,238,145],[758,944,240,145],[1010,944,238,145],[6,1101,239,147],[257,1101,239,147],[508,1101,238,147],[758,1101,240,147],[1010,1101,238,147]]],["नाव घाट","sv12-070",[[6,6,268,146],[286,6,269,146],[567,6,268,146],[847,6,269,146],[1128,6,268,146],[6,164,268,146],[286,164,269,146],[567,164,268,146],[847,164,269,146],[1128,164,268,146],[6,322,268,142],[286,322,269,142],[567,322,268,142],[847,322,269,142],[1128,322,268,142],[6,476,268,137],[286,476,269,137],[567,476,268,137],[847,476,269,137],[1128,476,268,137],[6,625,268,125],[286,625,269,125],[567,625,268,125],[847,625,269,125],[1128,625,268,125],[6,762,268,115],[286,762,269,115],[567,762,268,115],[847,762,269,115],[1128,762,268,115],[6,889,268,110],[286,889,269,110],[567,889,268,110],[847,889,269,110],[1128,889,268,110],[6,1011,268,105],[286,1011,269,105],[567,1011,268,105],[847,1011,269,105],[1128,1011,268,105]]],["पहाड़ी झील","sv12-071",[[6,6,268,142],[286,6,268,142],[566,6,269,142],[847,6,269,142],[1128,6,268,142],[6,160,268,142],[286,160,268,142],[566,160,269,142],[847,160,269,142],[1128,160,268,142],[6,314,268,141],[286,314,268,141],[566,314,269,141],[847,314,269,141],[1128,314,268,141],[6,467,268,139],[286,467,268,139],[566,467,269,139],[847,467,269,139],[1128,467,268,139],[6,618,268,127],[286,618,268,127],[566,618,269,127],[847,618,269,127],[1128,618,268,127],[6,757,268,110],[286,757,268,110],[566,757,269,110],[847,757,269,110],[1128,757,268,110],[6,879,268,112],[286,879,268,112],[566,879,269,112],[847,879,269,112],[1128,879,268,112],[6,1003,268,113],[286,1003,268,113],[566,1003,269,113],[847,1003,269,113],[1128,1003,268,113]]],["बर्फ़ की घाटी","sv12-072",[[6,6,268,139],[286,6,269,139],[567,6,268,139],[847,6,268,139],[1127,6,269,139],[6,157,268,139],[286,157,269,139],[567,157,268,139],[847,157,268,139],[1127,157,269,139],[6,308,268,140],[286,308,269,140],[567,308,268,140],[847,308,268,140],[1127,308,269,140],[6,460,268,140],[286,460,269,140],[567,460,268,140],[847,460,268,140],[1127,460,269,140],[6,612,268,138],[286,612,269,138],[567,612,268,138],[847,612,268,138],[1127,612,269,138],[6,762,268,111],[286,762,269,111],[567,762,268,111],[847,762,268,111],[1127,762,269,111],[6,885,268,117],[286,885,269,117],[567,885,268,117],[847,885,268,117],[1127,885,269,117],[6,1014,268,102],[286,1014,269,102],[567,1014,268,102],[847,1014,268,102],[1127,1014,269,102]]],["पहाड़ी सड़क","sv12-073",[[6,6,269,135],[287,6,268,135],[567,6,268,135],[847,6,269,135],[1128,6,268,135],[6,153,269,134],[287,153,268,134],[567,153,268,134],[847,153,269,134],[1128,153,268,134],[6,299,269,135],[287,299,268,135],[567,299,268,135],[847,299,269,135],[1128,299,268,135],[6,446,269,124],[287,446,268,124],[567,446,268,124],[847,446,269,124],[1128,446,268,124],[6,582,269,125],[287,582,268,125],[567,582,268,125],[847,582,269,125],[1128,582,268,125],[6,719,269,115],[287,719,268,115],[567,719,268,115],[847,719,269,115],[1128,719,268,115],[6,846,269,122],[287,846,268,122],[567,846,268,122],[847,846,269,122],[1128,846,268,122],[6,980,269,136],[287,980,268,136],[567,980,268,136],[847,980,269,136],[1128,980,268,136]]],["पहाड़ी कस्बा","sv12-074",[[6,6,268,139],[286,6,268,139],[566,6,269,139],[847,6,269,139],[1128,6,268,139],[6,157,268,140],[286,157,268,140],[566,157,269,140],[847,157,269,140],[1128,157,268,140],[6,309,268,139],[286,309,268,139],[566,309,269,139],[847,309,269,139],[1128,309,268,139],[6,460,268,140],[286,460,268,140],[566,460,269,140],[847,460,269,140],[1128,460,268,140],[6,612,268,134],[286,612,268,134],[566,612,269,134],[847,612,269,134],[1128,612,268,134],[6,758,268,114],[286,758,268,114],[566,758,269,114],[847,758,269,114],[1128,758,268,114],[6,884,268,113],[286,884,268,113],[566,884,269,113],[847,884,269,113],[1128,884,268,113],[6,1009,268,107],[286,1009,268,107],[566,1009,269,107],[847,1009,269,107],[1128,1009,268,107]]],["रेगिस्तानी गाँव","sv12-075",[[6,6,238,144],[256,6,240,144],[508,6,239,144],[759,6,239,144],[1010,6,238,144],[6,162,238,145],[256,162,240,145],[508,162,239,145],[759,162,239,145],[1010,162,238,145],[6,319,238,145],[256,319,240,145],[508,319,239,145],[759,319,239,145],[1010,319,238,145],[6,476,238,144],[256,476,240,144],[508,476,239,144],[759,476,239,144],[1010,476,238,144],[6,632,238,145],[256,632,240,145],[508,632,239,145],[759,632,239,145],[1010,632,238,145],[6,789,238,145],[256,789,240,145],[508,789,239,145],[759,789,239,145],[1010,789,238,145],[6,946,238,145],[256,946,240,145],[508,946,239,145],[759,946,239,145],[1010,946,238,145],[6,1103,238,145],[256,1103,240,145],[508,1103,239,145],[759,1103,239,145],[1010,1103,238,145]]],["रेतीले टीले","sv12-076",[[6,6,239,145],[257,6,239,145],[508,6,239,145],[759,6,238,145],[1009,6,239,145],[6,163,239,144],[257,163,239,144],[508,163,239,144],[759,163,238,144],[1009,163,239,144],[6,319,239,145],[257,319,239,145],[508,319,239,145],[759,319,238,145],[1009,319,239,145],[6,476,239,145],[257,476,239,145],[508,476,239,145],[759,476,238,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,239,145],[759,633,238,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,239,144],[759,790,238,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,239,145],[759,946,238,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,239,145],[759,1103,238,145],[1009,1103,239,145]]],["तूफ़ानी सड़क","sv12-077",[[6,6,239,145],[257,6,239,145],[508,6,238,145],[758,6,238,145],[1008,6,240,145],[6,163,239,144],[257,163,239,144],[508,163,238,144],[758,163,238,144],[1008,163,240,144],[6,319,239,145],[257,319,239,145],[508,319,238,145],[758,319,238,145],[1008,319,240,145],[6,476,239,145],[257,476,239,145],[508,476,238,145],[758,476,238,145],[1008,476,240,145],[6,633,239,145],[257,633,239,145],[508,633,238,145],[758,633,238,145],[1008,633,240,145],[6,790,239,144],[257,790,239,144],[508,790,238,144],[758,790,238,144],[1008,790,240,144],[6,946,239,145],[257,946,239,145],[508,946,238,145],[758,946,238,145],[1008,946,240,145],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,238,145],[1008,1103,240,145]]],["मरूद्यान","sv12-078",[[6,6,239,148],[257,6,238,148],[507,6,240,148],[759,6,239,148],[1010,6,238,148],[6,166,239,157],[257,166,238,157],[507,166,240,157],[759,166,239,157],[1010,166,238,157],[6,335,239,154],[257,335,238,154],[507,335,240,154],[759,335,239,154],[1010,335,238,154],[6,501,239,146],[257,501,238,146],[507,501,240,146],[759,501,239,146],[1010,501,238,146],[6,659,239,148],[257,659,238,148],[507,659,240,148],[759,659,239,148],[1010,659,238,148],[6,819,239,151],[257,819,238,151],[507,819,240,151],[759,819,239,151],[1010,819,238,151],[6,982,239,135],[257,982,238,135],[507,982,240,135],[759,982,239,135],[1010,982,238,135],[6,1129,239,119],[257,1129,238,119],[507,1129,240,119],[759,1129,239,119],[1010,1129,238,119]]],["बाढ़","sv12-079",[[6,6,268,140],[286,6,269,140],[567,6,269,140],[848,6,268,140],[1128,6,268,140],[6,158,268,140],[286,158,269,140],[567,158,269,140],[848,158,268,140],[1128,158,268,140],[6,310,268,138],[286,310,269,138],[567,310,269,138],[848,310,268,138],[1128,310,268,138],[6,460,268,140],[286,460,269,140],[567,460,269,140],[848,460,268,140],[1128,460,268,140],[6,612,268,130],[286,612,269,130],[567,612,269,130],[848,612,268,130],[1128,612,268,130],[6,754,268,117],[286,754,269,117],[567,754,269,117],[848,754,268,117],[1128,754,268,117],[6,883,268,116],[286,883,269,116],[567,883,269,116],[848,883,268,116],[1128,883,268,116],[6,1011,268,105],[286,1011,269,105],[567,1011,269,105],[848,1011,268,105],[1128,1011,268,105]]],["कोहरा","sv12-080",[[6,6,268,147],[286,6,269,147],[567,6,268,147],[847,6,268,147],[1127,6,269,147],[6,165,268,144],[286,165,269,144],[567,165,268,144],[847,165,268,144],[1127,165,269,144],[6,321,268,145],[286,321,269,145],[567,321,268,145],[847,321,268,145],[1127,321,269,145],[6,478,268,144],[286,478,269,144],[567,478,268,144],[847,478,268,144],[1127,478,269,144],[6,634,268,126],[286,634,269,126],[567,634,268,126],[847,634,268,126],[1127,634,269,126],[6,772,268,134],[286,772,269,134],[567,772,268,134],[847,772,268,134],[1127,772,269,134],[6,918,268,99],[286,918,269,99],[567,918,268,99],[847,918,268,99],[1127,918,269,99],[6,1029,268,87],[286,1029,269,87],[567,1029,268,87],[847,1029,268,87],[1127,1029,269,87]]],["भीगा मैदान","sv12-081",[[6,6,268,137],[286,6,269,137],[567,6,268,137],[847,6,269,137],[1128,6,268,137],[6,155,268,135],[286,155,269,135],[567,155,268,135],[847,155,269,135],[1128,155,268,135],[6,302,268,135],[286,302,269,135],[567,302,268,135],[847,302,269,135],[1128,302,268,135],[6,449,268,129],[286,449,269,129],[567,449,268,129],[847,449,269,129],[1128,449,268,129],[6,590,268,127],[286,590,269,127],[567,590,268,127],[847,590,269,127],[1128,590,268,127],[6,729,268,119],[286,729,269,119],[567,729,268,119],[847,729,269,119],[1128,729,268,119],[6,860,268,119],[286,860,269,119],[567,860,268,119],[847,860,269,119],[1128,860,268,119],[6,991,268,125],[286,991,269,125],[567,991,268,125],[847,991,269,125],[1128,991,268,125]]],["रहस्यमयी द्वार","sv12-082",[[6,6,269,138],[287,6,268,138],[567,6,268,138],[847,6,269,138],[1128,6,268,138],[6,156,269,129],[287,156,268,129],[567,156,268,129],[847,156,269,129],[1128,156,268,129],[6,297,269,131],[287,297,268,131],[567,297,268,131],[847,297,269,131],[1128,297,268,131],[6,440,269,132],[287,440,268,132],[567,440,268,132],[847,440,269,132],[1128,440,268,132],[6,584,269,128],[287,584,268,128],[567,584,268,128],[847,584,269,128],[1128,584,268,128],[6,724,269,128],[287,724,268,128],[567,724,268,128],[847,724,269,128],[1128,724,268,128],[6,864,269,120],[287,864,268,120],[567,864,268,120],[847,864,269,120],[1128,864,268,120],[6,996,269,120],[287,996,268,120],[567,996,268,120],[847,996,269,120],[1128,996,268,120]]],["आधी रात का हाईवे","sv12-083",[[6,6,268,145],[286,6,269,145],[567,6,268,145],[847,6,268,145],[1127,6,269,145],[6,163,268,139],[286,163,269,139],[567,163,268,139],[847,163,268,139],[1127,163,269,139],[6,314,268,140],[286,314,269,140],[567,314,268,140],[847,314,268,140],[1127,314,269,140],[6,466,268,135],[286,466,269,135],[567,466,268,135],[847,466,268,135],[1127,466,269,135],[6,613,268,130],[286,613,269,130],[567,613,268,130],[847,613,268,130],[1127,613,269,130],[6,755,268,115],[286,755,269,115],[567,755,268,115],[847,755,268,115],[1127,755,269,115],[6,882,268,112],[286,882,269,112],[567,882,268,112],[847,882,268,112],[1127,882,269,112],[6,1006,268,110],[286,1006,269,110],[567,1006,268,110],[847,1006,268,110],[1127,1006,269,110]]],["भूतिया कमरा","sv12-084",[[6,6,268,137],[286,6,269,137],[567,6,268,137],[847,6,268,137],[1127,6,269,137],[6,155,268,134],[286,155,269,134],[567,155,268,134],[847,155,268,134],[1127,155,269,134],[6,301,268,135],[286,301,269,135],[567,301,268,135],[847,301,268,135],[1127,301,269,135],[6,448,268,134],[286,448,269,134],[567,448,268,134],[847,448,268,134],[1127,448,269,134],[6,594,268,135],[286,594,269,135],[567,594,268,135],[847,594,268,135],[1127,594,269,135],[6,741,268,118],[286,741,269,118],[567,741,268,118],[847,741,268,118],[1127,741,269,118],[6,871,268,118],[286,871,269,118],[567,871,268,118],[847,871,268,118],[1127,871,269,118],[6,1001,268,115],[286,1001,269,115],[567,1001,268,115],[847,1001,268,115],[1127,1001,269,115]]],["जुगनुओं की झील","sv12-085",[[6,6,268,142],[286,6,269,142],[567,6,268,142],[847,6,269,142],[1128,6,268,142],[6,160,268,135],[286,160,269,135],[567,160,268,135],[847,160,269,135],[1128,160,268,135],[6,307,268,136],[286,307,269,136],[567,307,268,136],[847,307,269,136],[1128,307,268,136],[6,455,268,131],[286,455,269,131],[567,455,268,131],[847,455,269,131],[1128,455,268,131],[6,598,268,126],[286,598,269,126],[567,598,268,126],[847,598,269,126],[1128,598,268,126],[6,736,268,120],[286,736,269,120],[567,736,268,120],[847,736,269,120],[1128,736,268,120],[6,868,268,114],[286,868,269,114],[567,868,268,114],[847,868,269,114],[1128,868,268,114],[6,994,268,122],[286,994,269,122],[567,994,268,122],[847,994,269,122],[1128,994,268,122]]],["डरावना तहखाना","sv12-086",[[6,6,268,138],[286,6,269,138],[567,6,269,138],[848,6,267,138],[1127,6,269,138],[6,156,268,133],[286,156,269,133],[567,156,269,133],[848,156,267,133],[1127,156,269,133],[6,301,268,136],[286,301,269,136],[567,301,269,136],[848,301,267,136],[1127,301,269,136],[6,449,268,134],[286,449,269,134],[567,449,269,134],[848,449,267,134],[1127,449,269,134],[6,595,268,134],[286,595,269,134],[567,595,269,134],[848,595,267,134],[1127,595,269,134],[6,741,268,127],[286,741,269,127],[567,741,269,127],[848,741,267,127],[1127,741,269,127],[6,880,268,113],[286,880,269,113],[567,880,269,113],[848,880,267,113],[1127,880,269,113],[6,1005,268,111],[286,1005,269,111],[567,1005,269,111],[848,1005,267,111],[1127,1005,269,111]]],["भूतिया कुआँ","sv12-087",[[6,6,269,147],[287,6,268,147],[567,6,268,147],[847,6,268,147],[1127,6,269,147],[6,165,269,139],[287,165,268,139],[567,165,268,139],[847,165,268,139],[1127,165,269,139],[6,316,269,136],[287,316,268,136],[567,316,268,136],[847,316,268,136],[1127,316,269,136],[6,464,269,126],[287,464,268,126],[567,464,268,126],[847,464,268,126],[1127,464,269,126],[6,602,269,124],[287,602,268,124],[567,602,268,124],[847,602,268,124],[1127,602,269,124],[6,738,269,120],[287,738,268,120],[567,738,268,120],[847,738,268,120],[1127,738,269,120],[6,870,269,118],[287,870,268,118],[567,870,268,118],[847,870,268,118],[1127,870,269,118],[6,1000,269,116],[287,1000,268,116],[567,1000,268,116],[847,1000,268,116],[1127,1000,269,116]]],["सुनसान गाँव","sv12-088",[[6,6,269,141],[287,6,268,141],[567,6,268,141],[847,6,268,141],[1127,6,269,141],[6,159,269,138],[287,159,268,138],[567,159,268,138],[847,159,268,138],[1127,159,269,138],[6,309,269,138],[287,309,268,138],[567,309,268,138],[847,309,268,138],[1127,309,269,138],[6,459,269,141],[287,459,268,141],[567,459,268,141],[847,459,268,141],[1127,459,269,141],[6,612,269,139],[287,612,268,139],[567,612,268,139],[847,612,268,139],[1127,612,269,139],[6,763,269,117],[287,763,268,117],[567,763,268,117],[847,763,268,117],[1127,763,269,117],[6,892,269,106],[287,892,268,106],[567,892,268,106],[847,892,268,106],[1127,892,269,106],[6,1010,269,106],[287,1010,268,106],[567,1010,268,106],[847,1010,268,106],[1127,1010,269,106]]],["टूटा पुल","sv12-089",[[6,6,268,137],[286,6,269,137],[567,6,269,137],[848,6,268,137],[1128,6,268,137],[6,155,268,127],[286,155,269,127],[567,155,269,127],[848,155,268,127],[1128,155,268,127],[6,294,268,129],[286,294,269,129],[567,294,269,129],[848,294,268,129],[1128,294,268,129],[6,435,268,124],[286,435,269,124],[567,435,269,124],[848,435,268,124],[1128,435,268,124],[6,571,268,125],[286,571,269,125],[567,571,269,125],[848,571,268,125],[1128,571,268,125],[6,708,268,125],[286,708,269,125],[567,708,269,125],[848,708,268,125],[1128,708,268,125],[6,845,268,122],[286,845,269,122],[567,845,269,122],[848,845,268,122],[1128,845,268,122],[6,979,268,137],[286,979,269,137],[567,979,269,137],[848,979,268,137],[1128,979,268,137]]],["धुंध में घाट","sv12-090",[[6,6,242,148],[260,6,243,148],[515,6,228,148],[755,6,235,148],[1002,6,239,148],[6,166,242,157],[260,166,243,157],[515,166,228,157],[755,166,235,157],[1002,166,239,157],[6,335,242,153],[260,335,243,153],[515,335,228,153],[755,335,235,153],[1002,335,239,153],[6,500,242,147],[260,500,243,147],[515,500,228,147],[755,500,235,147],[1002,500,239,147],[6,659,242,146],[260,659,243,146],[515,659,228,146],[755,659,235,146],[1002,659,239,146],[6,817,242,140],[260,817,243,140],[515,817,228,140],[755,817,235,140],[1002,817,239,140],[6,969,242,133],[260,969,243,133],[515,969,228,133],[755,969,235,133],[1002,969,239,133],[6,1114,242,141],[260,1114,243,141],[515,1114,228,141],[755,1114,235,141],[1002,1114,239,141]]],["चुड़ैल की झोपड़ी","sv12-091",[[6,6,268,142],[286,6,269,142],[567,6,269,142],[848,6,268,142],[1128,6,268,142],[6,160,268,140],[286,160,269,140],[567,160,269,140],[848,160,268,140],[1128,160,268,140],[6,312,268,142],[286,312,269,142],[567,312,269,142],[848,312,268,142],[1128,312,268,142],[6,466,268,138],[286,466,269,138],[567,466,269,138],[848,466,268,138],[1128,466,268,138],[6,616,268,127],[286,616,269,127],[567,616,269,127],[848,616,268,127],[1128,616,268,127],[6,755,268,114],[286,755,269,114],[567,755,269,114],[848,755,268,114],[1128,755,268,114],[6,881,268,112],[286,881,269,112],[567,881,269,112],[848,881,268,112],[1128,881,268,112],[6,1005,268,111],[286,1005,269,111],[567,1005,269,111],[848,1005,268,111],[1128,1005,268,111]]],["चमकते मशरूम","sv12-092",[[6,6,268,147],[286,6,269,147],[567,6,268,147],[847,6,269,147],[1128,6,268,147],[6,165,268,135],[286,165,269,135],[567,165,268,135],[847,165,269,135],[1128,165,268,135],[6,312,268,134],[286,312,269,134],[567,312,268,134],[847,312,269,134],[1128,312,268,134],[6,458,268,126],[286,458,269,126],[567,458,268,126],[847,458,269,126],[1128,458,268,126],[6,596,268,130],[286,596,269,130],[567,596,268,130],[847,596,269,130],[1128,596,268,130],[6,738,268,122],[286,738,269,122],[567,738,268,122],[847,738,269,122],[1128,738,268,122],[6,872,268,114],[286,872,269,114],[567,872,268,114],[847,872,269,114],[1128,872,268,114],[6,998,268,118],[286,998,269,118],[567,998,268,118],[847,998,269,118],[1128,998,268,118]]],["स्कूल का मैदान","sv12-093",[[6,6,268,148],[286,6,269,148],[567,6,268,148],[847,6,268,148],[1127,6,269,148],[6,166,268,145],[286,166,269,145],[567,166,268,145],[847,166,268,145],[1127,166,269,145],[6,323,268,143],[286,323,269,143],[567,323,268,143],[847,323,268,143],[1127,323,269,143],[6,478,268,145],[286,478,269,145],[567,478,268,145],[847,478,268,145],[1127,478,269,145],[6,635,268,122],[286,635,269,122],[567,635,268,122],[847,635,268,122],[1127,635,269,122],[6,769,268,121],[286,769,269,121],[567,769,268,121],[847,769,268,121],[1127,769,269,121],[6,902,268,103],[286,902,269,103],[567,902,268,103],[847,902,268,103],[1127,902,269,103],[6,1017,268,99],[286,1017,269,99],[567,1017,268,99],[847,1017,268,99],[1127,1017,269,99]]],["शहर का चौक","sv12-094",[[6,6,268,147],[286,6,269,147],[567,6,268,147],[847,6,269,147],[1128,6,268,147],[6,165,268,147],[286,165,269,147],[567,165,268,147],[847,165,269,147],[1128,165,268,147],[6,324,268,141],[286,324,269,141],[567,324,268,141],[847,324,269,141],[1128,324,268,141],[6,477,268,138],[286,477,269,138],[567,477,268,138],[847,477,269,138],[1128,477,268,138],[6,627,268,133],[286,627,269,133],[567,627,268,133],[847,627,269,133],[1128,627,268,133],[6,772,268,118],[286,772,269,118],[567,772,268,118],[847,772,269,118],[1128,772,268,118],[6,902,268,109],[286,902,269,109],[567,902,268,109],[847,902,269,109],[1128,902,268,109],[6,1023,268,93],[286,1023,269,93],[567,1023,268,93],[847,1023,269,93],[1128,1023,268,93]]],["कक्षा","sv12-095",[[6,6,269,144],[287,6,267,144],[566,6,269,144],[847,6,269,144],[1128,6,268,144],[6,162,269,143],[287,162,267,143],[566,162,269,143],[847,162,269,143],[1128,162,268,143],[6,317,269,144],[287,317,267,144],[566,317,269,144],[847,317,269,144],[1128,317,268,144],[6,473,269,143],[287,473,267,143],[566,473,269,143],[847,473,269,143],[1128,473,268,143],[6,628,269,133],[287,628,267,133],[566,628,269,133],[847,628,269,133],[1128,628,268,133],[6,773,269,119],[287,773,267,119],[566,773,269,119],[847,773,269,119],[1128,773,268,119],[6,904,269,107],[287,904,267,107],[566,904,269,107],[847,904,269,107],[1128,904,268,107],[6,1023,269,93],[287,1023,267,93],[566,1023,269,93],[847,1023,269,93],[1128,1023,268,93]]],["कॉलेज","sv12-096",[[6,6,268,137],[286,6,269,137],[567,6,268,137],[847,6,268,137],[1127,6,269,137],[6,155,268,135],[286,155,269,135],[567,155,268,135],[847,155,268,135],[1127,155,269,135],[6,302,268,135],[286,302,269,135],[567,302,268,135],[847,302,268,135],[1127,302,269,135],[6,449,268,135],[286,449,269,135],[567,449,268,135],[847,449,268,135],[1127,449,269,135],[6,596,268,135],[286,596,269,135],[567,596,268,135],[847,596,268,135],[1127,596,269,135],[6,743,268,136],[286,743,269,136],[567,743,268,136],[847,743,268,136],[1127,743,269,136],[6,891,268,106],[286,891,269,106],[567,891,268,106],[847,891,268,106],[1127,891,269,106],[6,1009,268,107],[286,1009,269,107],[567,1009,268,107],[847,1009,268,107],[1127,1009,269,107]]],["बच्चों का कमरा","sv12-097",[[6,6,269,134],[287,6,268,134],[567,6,269,134],[848,6,267,134],[1127,6,269,134],[6,152,269,131],[287,152,268,131],[567,152,269,131],[848,152,267,131],[1127,152,269,131],[6,295,269,131],[287,295,268,131],[567,295,269,131],[848,295,267,131],[1127,295,269,131],[6,438,269,135],[287,438,268,135],[567,438,269,135],[848,438,267,135],[1127,438,269,135],[6,585,269,131],[287,585,268,131],[567,585,269,131],[848,585,267,131],[1127,585,269,131],[6,728,269,130],[287,728,268,130],[567,728,269,130],[848,728,267,130],[1127,728,269,130],[6,870,269,118],[287,870,268,118],[567,870,269,118],[848,870,267,118],[1127,870,269,118],[6,1000,269,116],[287,1000,268,116],[567,1000,269,116],[848,1000,267,116],[1127,1000,269,116]]],["शहर की छतें","sv12-098",[[6,6,269,141],[287,6,268,141],[567,6,268,141],[847,6,269,141],[1128,6,268,141],[6,159,269,142],[287,159,268,142],[567,159,268,142],[847,159,269,142],[1128,159,268,142],[6,313,269,141],[287,313,268,141],[567,313,268,141],[847,313,269,141],[1128,313,268,141],[6,466,269,140],[287,466,268,140],[567,466,268,140],[847,466,269,140],[1128,466,268,140],[6,618,269,138],[287,618,268,138],[567,618,268,138],[847,618,269,138],[1128,618,268,138],[6,768,269,113],[287,768,268,113],[567,768,268,113],[847,768,269,113],[1128,768,268,113],[6,893,269,109],[287,893,268,109],[567,893,268,109],[847,893,269,109],[1128,893,268,109],[6,1014,269,102],[287,1014,268,102],[567,1014,268,102],[847,1014,269,102],[1128,1014,268,102]]],["अपार्टमेंट का प्रवेश","sv12-099",[[6,6,239,145],[257,6,238,145],[507,6,240,145],[759,6,238,145],[1009,6,239,145],[6,163,239,144],[257,163,238,144],[507,163,240,144],[759,163,238,144],[1009,163,239,144],[6,319,239,145],[257,319,238,145],[507,319,240,145],[759,319,238,145],[1009,319,239,145],[6,476,239,145],[257,476,238,145],[507,476,240,145],[759,476,238,145],[1009,476,239,145],[6,633,239,145],[257,633,238,145],[507,633,240,145],[759,633,238,145],[1009,633,239,145],[6,790,239,144],[257,790,238,144],[507,790,240,144],[759,790,238,144],[1009,790,239,144],[6,946,239,145],[257,946,238,145],[507,946,240,145],[759,946,238,145],[1009,946,239,145],[6,1103,239,145],[257,1103,238,145],[507,1103,240,145],[759,1103,238,145],[1009,1103,239,145]]],["आधुनिक रसोई","sv12-100",[[6,6,239,154],[257,6,240,154],[509,6,238,154],[759,6,238,154],[1009,6,239,154],[6,172,239,159],[257,172,240,159],[509,172,238,159],[759,172,238,159],[1009,172,239,159],[6,343,239,159],[257,343,240,159],[509,343,238,159],[759,343,238,159],[1009,343,239,159],[6,514,239,162],[257,514,240,162],[509,514,238,162],[759,514,238,162],[1009,514,239,162],[6,688,239,150],[257,688,240,150],[509,688,238,150],[759,688,238,150],[1009,688,239,150],[6,850,239,136],[257,850,240,136],[509,850,238,136],[759,850,238,136],[1009,850,239,136],[6,998,239,126],[257,998,240,126],[509,998,238,126],[759,998,238,126],[1009,998,239,126],[6,1136,239,112],[257,1136,240,112],[509,1136,238,112],[759,1136,238,112],[1009,1136,239,112]]],["भोजन कक्ष","sv12-101",[[6,6,261,173],[279,6,236,173],[527,6,227,173],[766,6,230,173],[1008,6,240,173],[6,191,261,160],[279,191,236,160],[527,191,227,160],[766,191,230,160],[1008,191,240,160],[6,363,261,156],[279,363,236,156],[527,363,227,156],[766,363,230,156],[1008,363,240,156],[6,531,261,154],[279,531,236,154],[527,531,227,154],[766,531,230,154],[1008,531,240,154],[6,697,261,146],[279,697,236,146],[527,697,227,146],[766,697,230,146],[1008,697,240,146],[6,855,261,142],[279,855,236,142],[527,855,227,142],[766,855,230,142],[1008,855,240,142],[6,1009,261,125],[279,1009,236,125],[527,1009,227,125],[766,1009,230,125],[1008,1009,240,125],[6,1146,261,102],[279,1146,236,102],[527,1146,227,102],[766,1146,230,102],[1008,1146,240,102]]],["क्लिनिक","sv12-102",[[6,6,305,134],[323,6,304,134],[639,6,306,134],[957,6,305,134],[1274,6,306,134],[6,152,305,132],[323,152,304,132],[639,152,306,132],[957,152,305,132],[1274,152,306,132],[6,296,305,123],[323,296,304,123],[639,296,306,123],[957,296,305,123],[1274,296,306,123],[6,431,305,117],[323,431,304,117],[639,431,306,117],[957,431,305,117],[1274,431,306,117],[6,560,305,105],[323,560,304,105],[639,560,306,105],[957,560,305,105],[1274,560,306,105],[6,677,305,115],[323,677,304,115],[639,677,306,115],[957,677,305,115],[1274,677,306,115],[6,804,305,91],[323,804,304,91],[639,804,306,91],[957,804,305,91],[1274,804,306,91],[6,907,305,79],[323,907,304,79],[639,907,306,79],[957,907,305,79],[1274,907,306,79]]],["अदालत","sv12-103",[[6,6,237,143],[255,6,240,143],[507,6,241,143],[760,6,238,143],[1010,6,238,143],[6,161,237,146],[255,161,240,146],[507,161,241,146],[760,161,238,146],[1010,161,238,146],[6,319,237,145],[255,319,240,145],[507,319,241,145],[760,319,238,145],[1010,319,238,145],[6,476,237,145],[255,476,240,145],[507,476,241,145],[760,476,238,145],[1010,476,238,145],[6,633,237,145],[255,633,240,145],[507,633,241,145],[760,633,238,145],[1010,633,238,145],[6,790,237,144],[255,790,240,144],[507,790,241,144],[760,790,238,144],[1010,790,238,144],[6,946,237,145],[255,946,240,145],[507,946,241,145],[760,946,238,145],[1010,946,238,145],[6,1103,237,145],[255,1103,240,145],[507,1103,241,145],[760,1103,238,145],[1010,1103,238,145]]],["बैंक","sv12-104",[[6,6,268,147],[286,6,269,147],[567,6,268,147],[847,6,268,147],[1127,6,269,147],[6,165,268,148],[286,165,269,148],[567,165,268,148],[847,165,268,148],[1127,165,269,148],[6,325,268,140],[286,325,269,140],[567,325,268,140],[847,325,268,140],[1127,325,269,140],[6,477,268,140],[286,477,269,140],[567,477,268,140],[847,477,268,140],[1127,477,269,140],[6,629,268,127],[286,629,269,127],[567,629,268,127],[847,629,268,127],[1127,629,269,127],[6,768,268,120],[286,768,269,120],[567,768,268,120],[847,768,268,120],[1127,768,269,120],[6,900,268,111],[286,900,269,111],[567,900,268,111],[847,900,268,111],[1127,900,269,111],[6,1023,268,93],[286,1023,269,93],[567,1023,268,93],[847,1023,268,93],[1127,1023,269,93]]],["डाकघर","sv12-105",[[6,6,269,136],[287,6,268,136],[567,6,269,136],[848,6,268,136],[1128,6,268,136],[6,154,269,135],[287,154,268,135],[567,154,269,135],[848,154,268,135],[1128,154,268,135],[6,301,269,136],[287,301,268,136],[567,301,269,136],[848,301,268,136],[1128,301,268,136],[6,449,269,135],[287,449,268,135],[567,449,269,135],[848,449,268,135],[1128,449,268,135],[6,596,269,135],[287,596,268,135],[567,596,269,135],[848,596,268,135],[1128,596,268,135],[6,743,269,118],[287,743,268,118],[567,743,269,118],[848,743,268,118],[1128,743,268,118],[6,873,269,120],[287,873,268,120],[567,873,269,120],[848,873,268,120],[1128,873,268,120],[6,1005,269,111],[287,1005,268,111],[567,1005,269,111],[848,1005,268,111],[1128,1005,268,111]]],["मेट्रो स्टेशन","sv12-106",[[6,6,269,145],[287,6,268,145],[567,6,268,145],[847,6,269,145],[1128,6,268,145],[6,163,269,141],[287,163,268,141],[567,163,268,141],[847,163,269,141],[1128,163,268,141],[6,316,269,145],[287,316,268,145],[567,316,268,145],[847,316,269,145],[1128,316,268,145],[6,473,269,138],[287,473,268,138],[567,473,268,138],[847,473,269,138],[1128,473,268,138],[6,623,269,130],[287,623,268,130],[567,623,268,130],[847,623,269,130],[1128,623,268,130],[6,765,269,112],[287,765,268,112],[567,765,268,112],[847,765,269,112],[1128,765,268,112],[6,889,269,116],[287,889,268,116],[567,889,268,116],[847,889,269,116],[1128,889,268,116],[6,1017,269,99],[287,1017,268,99],[567,1017,268,99],[847,1017,269,99],[1128,1017,268,99]]],["कारखाना","sv12-107",[[6,6,269,137],[287,6,268,137],[567,6,268,137],[847,6,268,137],[1127,6,269,137],[6,155,269,135],[287,155,268,135],[567,155,268,135],[847,155,268,135],[1127,155,269,135],[6,302,269,135],[287,302,268,135],[567,302,268,135],[847,302,268,135],[1127,302,269,135],[6,449,269,134],[287,449,268,134],[567,449,268,134],[847,449,268,134],[1127,449,269,134],[6,595,269,135],[287,595,268,135],[567,595,268,135],[847,595,268,135],[1127,595,269,135],[6,742,269,117],[287,742,268,117],[567,742,268,117],[847,742,268,117],[1127,742,269,117],[6,871,269,117],[287,871,268,117],[567,871,268,117],[847,871,268,117],[1127,871,269,117],[6,1000,269,116],[287,1000,268,116],[567,1000,268,116],[847,1000,268,116],[1127,1000,269,116]]],["सूर्यास्त","sv12-108",[[6,6,268,138],[286,6,269,138],[567,6,268,138],[847,6,269,138],[1128,6,268,138],[6,156,268,136],[286,156,269,136],[567,156,268,136],[847,156,269,136],[1128,156,268,136],[6,304,268,133],[286,304,269,133],[567,304,268,133],[847,304,269,133],[1128,304,268,133],[6,449,268,127],[286,449,269,127],[567,449,268,127],[847,449,269,127],[1128,449,268,127],[6,588,268,130],[286,588,269,130],[567,588,268,130],[847,588,269,130],[1128,588,268,130],[6,730,268,126],[286,730,269,126],[567,730,268,126],[847,730,269,126],[1128,730,268,126],[6,868,268,119],[286,868,269,119],[567,868,268,119],[847,868,269,119],[1128,868,268,119],[6,999,268,117],[286,999,269,117],[567,999,268,117],[847,999,269,117],[1128,999,268,117]]],["रेल का डिब्बा","sv12-109",[[6,6,269,141],[287,6,267,141],[566,6,269,141],[847,6,268,141],[1127,6,269,141],[6,159,269,141],[287,159,267,141],[566,159,269,141],[847,159,268,141],[1127,159,269,141],[6,312,269,138],[287,312,267,138],[566,312,269,138],[847,312,268,138],[1127,312,269,138],[6,462,269,139],[287,462,267,139],[566,462,269,139],[847,462,268,139],[1127,462,269,139],[6,613,269,137],[287,613,267,137],[566,613,269,137],[847,613,268,137],[1127,613,269,137],[6,762,269,120],[287,762,267,120],[566,762,269,120],[847,762,268,120],[1127,762,269,120],[6,894,269,110],[287,894,267,110],[566,894,269,110],[847,894,268,110],[1127,894,269,110],[6,1016,269,100],[287,1016,267,100],[566,1016,269,100],[847,1016,268,100],[1127,1016,269,100]]],["गोदाम","sv12-110",[[6,6,269,147],[287,6,269,147],[568,6,267,147],[847,6,269,147],[1128,6,268,147],[6,165,269,141],[287,165,269,141],[568,165,267,141],[847,165,269,141],[1128,165,268,141],[6,318,269,143],[287,318,269,143],[568,318,267,143],[847,318,269,143],[1128,318,268,143],[6,473,269,143],[287,473,269,143],[568,473,267,143],[847,473,269,143],[1128,473,268,143],[6,628,269,136],[287,628,269,136],[568,628,267,136],[847,628,269,136],[1128,628,268,136],[6,776,269,124],[287,776,269,124],[568,776,267,124],[847,776,269,124],[1128,776,268,124],[6,912,269,105],[287,912,269,105],[568,912,267,105],[847,912,269,105],[1128,912,268,105],[6,1029,269,87],[287,1029,269,87],[568,1029,267,87],[847,1029,269,87],[1128,1029,268,87]]],["सिनेमाघर","sv12-111",[[6,6,269,137],[287,6,268,137],[567,6,268,137],[847,6,269,137],[1128,6,268,137],[6,155,269,134],[287,155,268,134],[567,155,268,134],[847,155,269,134],[1128,155,268,134],[6,301,269,136],[287,301,268,136],[567,301,268,136],[847,301,269,136],[1128,301,268,136],[6,449,269,135],[287,449,268,135],[567,449,268,135],[847,449,269,135],[1128,449,268,135],[6,596,269,135],[287,596,268,135],[567,596,268,135],[847,596,269,135],[1128,596,268,135],[6,743,269,112],[287,743,268,112],[567,743,268,112],[847,743,269,112],[1128,743,268,112],[6,867,269,119],[287,867,268,119],[567,867,268,119],[847,867,269,119],[1128,867,268,119],[6,998,269,118],[287,998,268,118],[567,998,268,118],[847,998,269,118],[1128,998,268,118]]],["बस के अंदर","sv12-112",[[6,6,269,139],[287,6,268,139],[567,6,268,139],[847,6,269,139],[1128,6,268,139],[6,157,269,137],[287,157,268,137],[567,157,268,137],[847,157,269,137],[1128,157,268,137],[6,306,269,135],[287,306,268,135],[567,306,268,135],[847,306,269,135],[1128,306,268,135],[6,453,269,137],[287,453,268,137],[567,453,268,137],[847,453,269,137],[1128,453,268,137],[6,602,269,129],[287,602,268,129],[567,602,268,129],[847,602,269,129],[1128,602,268,129],[6,743,269,123],[287,743,268,123],[567,743,268,123],[847,743,269,123],[1128,743,268,123],[6,878,269,114],[287,878,268,114],[567,878,268,114],[847,878,269,114],[1128,878,268,114],[6,1004,269,112],[287,1004,268,112],[567,1004,268,112],[847,1004,269,112],[1128,1004,268,112]]],["गैरेज","sv12-113",[[6,6,269,146],[287,6,268,146],[567,6,268,146],[847,6,268,146],[1127,6,269,146],[6,164,269,144],[287,164,268,144],[567,164,268,144],[847,164,268,144],[1127,164,269,144],[6,320,269,142],[287,320,268,142],[567,320,268,142],[847,320,268,142],[1127,320,269,142],[6,474,269,138],[287,474,268,138],[567,474,268,138],[847,474,268,138],[1127,474,269,138],[6,624,269,128],[287,624,268,128],[567,624,268,128],[847,624,268,128],[1127,624,269,128],[6,764,269,113],[287,764,268,113],[567,764,268,113],[847,764,268,113],[1127,764,269,113],[6,889,269,110],[287,889,268,110],[567,889,268,110],[847,889,268,110],[1127,889,269,110],[6,1011,269,105],[287,1011,268,105],[567,1011,268,105],[847,1011,268,105],[1127,1011,269,105]]],["रंगमंच","sv12-114",[[6,6,261,145],[279,6,268,145],[559,6,282,145],[853,6,268,145],[1133,6,263,145],[6,163,261,143],[279,163,268,143],[559,163,282,143],[853,163,268,143],[1133,163,263,143],[6,318,261,145],[279,318,268,145],[559,318,282,145],[853,318,268,145],[1133,318,263,145],[6,475,261,145],[279,475,268,145],[559,475,282,145],[853,475,268,145],[1133,475,263,145],[6,632,261,122],[279,632,268,122],[559,632,282,122],[853,632,268,122],[1133,632,263,122],[6,766,261,121],[279,766,268,121],[559,766,282,121],[853,766,268,121],[1133,766,263,121],[6,899,261,121],[279,899,268,121],[559,899,282,121],[853,899,268,121],[1133,899,263,121],[6,1032,261,84],[279,1032,268,84],[559,1032,282,84],[853,1032,268,84],[1133,1032,263,84]]],["चौराहा","sv12-115",[[6,6,269,137],[287,6,268,137],[567,6,268,137],[847,6,268,137],[1127,6,269,137],[6,155,269,135],[287,155,268,135],[567,155,268,135],[847,155,268,135],[1127,155,269,135],[6,302,269,134],[287,302,268,134],[567,302,268,134],[847,302,268,134],[1127,302,269,134],[6,448,269,135],[287,448,268,135],[567,448,268,135],[847,448,268,135],[1127,448,269,135],[6,595,269,113],[287,595,268,113],[567,595,268,113],[847,595,268,113],[1127,595,269,113],[6,720,269,114],[287,720,268,114],[567,720,268,114],[847,720,268,114],[1127,720,269,114],[6,846,269,122],[287,846,268,122],[567,846,268,122],[847,846,268,122],[1127,846,269,122],[6,980,269,136],[287,980,268,136],[567,980,268,136],[847,980,268,136],[1127,980,269,136]]],["हवाई अड्डा","sv12-116",[[6,6,239,144],[257,6,239,144],[508,6,238,144],[758,6,239,144],[1009,6,239,144],[6,162,239,145],[257,162,239,145],[508,162,238,145],[758,162,239,145],[1009,162,239,145],[6,319,239,145],[257,319,239,145],[508,319,238,145],[758,319,239,145],[1009,319,239,145],[6,476,239,145],[257,476,239,145],[508,476,238,145],[758,476,239,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,238,145],[758,633,239,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,238,144],[758,790,239,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,238,145],[758,946,239,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,239,145],[1009,1103,239,145]]],["झूला पार्क","sv12-117",[[6,6,268,142],[286,6,269,142],[567,6,268,142],[847,6,269,142],[1128,6,268,142],[6,160,268,138],[286,160,269,138],[567,160,268,138],[847,160,269,138],[1128,160,268,138],[6,310,268,139],[286,310,269,139],[567,310,268,139],[847,310,269,139],[1128,310,268,139],[6,461,268,141],[286,461,269,141],[567,461,268,141],[847,461,269,141],[1128,461,268,141],[6,614,268,135],[286,614,269,135],[567,614,268,135],[847,614,269,135],[1128,614,268,135],[6,761,268,111],[286,761,269,111],[567,761,268,111],[847,761,269,111],[1128,761,268,111],[6,884,268,110],[286,884,269,110],[567,884,268,110],[847,884,269,110],[1128,884,268,110],[6,1006,268,110],[286,1006,269,110],[567,1006,268,110],[847,1006,269,110],[1128,1006,268,110]]],["चिड़ियाघर","sv12-118",[[6,6,239,145],[257,6,239,145],[508,6,239,145],[759,6,238,145],[1009,6,239,145],[6,163,239,144],[257,163,239,144],[508,163,239,144],[759,163,238,144],[1009,163,239,144],[6,319,239,145],[257,319,239,145],[508,319,239,145],[759,319,238,145],[1009,319,239,145],[6,476,239,145],[257,476,239,145],[508,476,239,145],[759,476,238,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,239,145],[759,633,238,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,239,144],[759,790,238,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,239,145],[759,946,238,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,239,145],[759,1103,238,145],[1009,1103,239,145]]],["होली","sv12-119",[[6,6,239,145],[257,6,239,145],[508,6,238,145],[758,6,239,145],[1009,6,239,145],[6,163,239,144],[257,163,239,144],[508,163,238,144],[758,163,239,144],[1009,163,239,144],[6,319,239,145],[257,319,239,145],[508,319,238,145],[758,319,239,145],[1009,319,239,145],[6,476,239,144],[257,476,239,144],[508,476,238,144],[758,476,239,144],[1009,476,239,144],[6,632,239,146],[257,632,239,146],[508,632,238,146],[758,632,239,146],[1009,632,239,146],[6,790,239,144],[257,790,239,144],[508,790,238,144],[758,790,239,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,238,145],[758,946,239,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,239,145],[1009,1103,239,145]]],["क्रिकेट स्टेडियम","sv12-120",[[6,6,268,134],[286,6,269,134],[567,6,268,134],[847,6,268,134],[1127,6,269,134],[6,152,268,123],[286,152,269,123],[567,152,268,123],[847,152,268,123],[1127,152,269,123],[6,287,268,127],[286,287,269,127],[567,287,268,127],[847,287,268,127],[1127,287,269,127],[6,426,268,129],[286,426,269,129],[567,426,268,129],[847,426,268,129],[1127,426,269,129],[6,567,268,127],[286,567,269,127],[567,567,268,127],[847,567,268,127],[1127,567,269,127],[6,706,268,128],[286,706,269,128],[567,706,268,128],[847,706,268,128],[1127,706,269,128],[6,846,268,126],[286,846,269,126],[567,846,268,126],[847,846,268,126],[1127,846,269,126],[6,984,268,132],[286,984,269,132],[567,984,268,132],[847,984,268,132],[1127,984,269,132]]],["लालटेन उत्सव","sv12-121",[[6,6,239,145],[257,6,238,145],[507,6,240,145],[759,6,238,145],[1009,6,239,145],[6,163,239,144],[257,163,238,144],[507,163,240,144],[759,163,238,144],[1009,163,239,144],[6,319,239,145],[257,319,238,145],[507,319,240,145],[759,319,238,145],[1009,319,239,145],[6,476,239,145],[257,476,238,145],[507,476,240,145],[759,476,238,145],[1009,476,239,145],[6,633,239,144],[257,633,238,144],[507,633,240,144],[759,633,238,144],[1009,633,239,144],[6,789,239,145],[257,789,238,145],[507,789,240,145],[759,789,238,145],[1009,789,239,145],[6,946,239,145],[257,946,238,145],[507,946,240,145],[759,946,238,145],[1009,946,239,145],[6,1103,239,145],[257,1103,238,145],[507,1103,240,145],[759,1103,238,145],[1009,1103,239,145]]],["उत्सव पंडाल","sv12-122",[[6,6,239,144],[257,6,239,144],[508,6,238,144],[758,6,239,144],[1009,6,239,144],[6,162,239,145],[257,162,239,145],[508,162,238,145],[758,162,239,145],[1009,162,239,145],[6,319,239,145],[257,319,239,145],[508,319,238,145],[758,319,239,145],[1009,319,239,145],[6,476,239,145],[257,476,239,145],[508,476,238,145],[758,476,239,145],[1009,476,239,145],[6,633,239,145],[257,633,239,145],[508,633,238,145],[758,633,239,145],[1009,633,239,145],[6,790,239,144],[257,790,239,144],[508,790,238,144],[758,790,239,144],[1009,790,239,144],[6,946,239,145],[257,946,239,145],[508,946,238,145],[758,946,239,145],[1009,946,239,145],[6,1103,239,145],[257,1103,239,145],[508,1103,238,145],[758,1103,239,145],[1009,1103,239,145]]],["बर्फ़ीला जादुई वन","sv12-123",[[6,6,269,140],[287,6,268,140],[567,6,268,140],[847,6,268,140],[1127,6,269,140],[6,158,269,138],[287,158,268,138],[567,158,268,138],[847,158,268,138],[1127,158,269,138],[6,308,269,138],[287,308,268,138],[567,308,268,138],[847,308,268,138],[1127,308,269,138],[6,458,269,130],[287,458,268,130],[567,458,268,130],[847,458,268,130],[1127,458,269,130],[6,600,269,130],[287,600,268,130],[567,600,268,130],[847,600,268,130],[1127,600,269,130],[6,742,269,120],[287,742,268,120],[567,742,268,120],[847,742,268,120],[1127,742,269,120],[6,874,269,114],[287,874,268,114],[567,874,268,114],[847,874,268,114],[1127,874,269,114],[6,1000,269,116],[287,1000,268,116],[567,1000,268,116],[847,1000,268,116],[1127,1000,269,116]]],["चाँदनी रात","sv12-124",[[6,6,269,135],[287,6,268,135],[567,6,268,135],[847,6,268,135],[1127,6,269,135],[6,153,269,136],[287,153,268,136],[567,153,268,136],[847,153,268,136],[1127,153,269,136],[6,301,269,135],[287,301,268,135],[567,301,268,135],[847,301,268,135],[1127,301,269,135],[6,448,269,135],[287,448,268,135],[567,448,268,135],[847,448,268,135],[1127,448,269,135],[6,595,269,136],[287,595,268,136],[567,595,268,136],[847,595,268,136],[1127,595,269,136],[6,743,269,122],[287,743,268,122],[567,743,268,122],[847,743,268,122],[1127,743,269,122],[6,877,269,113],[287,877,268,113],[567,877,268,113],[847,877,268,113],[1127,877,269,113],[6,1002,269,114],[287,1002,268,114],[567,1002,268,114],[847,1002,268,114],[1127,1002,269,114]]],["नियॉन शहर","sv12-125",[[6,6,268,138],[286,6,269,138],[567,6,268,138],[847,6,269,138],[1128,6,268,138],[6,156,268,133],[286,156,269,133],[567,156,268,133],[847,156,269,133],[1128,156,268,133],[6,301,268,135],[286,301,269,135],[567,301,268,135],[847,301,269,135],[1128,301,268,135],[6,448,268,136],[286,448,269,136],[567,448,268,136],[847,448,269,136],[1128,448,268,136],[6,596,268,135],[286,596,269,135],[567,596,268,135],[847,596,269,135],[1128,596,268,135],[6,743,268,119],[286,743,269,119],[567,743,268,119],[847,743,269,119],[1128,743,268,119],[6,874,268,123],[286,874,269,123],[567,874,268,123],[847,874,269,123],[1128,874,268,123],[6,1009,268,107],[286,1009,269,107],[567,1009,268,107],[847,1009,269,107],[1128,1009,268,107]]]]);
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
 // Compose editable shots using the normal timeline. Existing documents are untouched.
 const style17=document.createElement('fieldset');
 style17.style.cssText='min-width:0;margin:10px 0 14px;border:1px solid #4d998f;border-radius:12px;padding:12px;line-height:1.55';
 style17.innerHTML='<legend>वीडियो का अंदाज़</legend><label><input type="checkbox" checked style="width:auto"> 2D गाँव की कहानी • 16:9</label><small>बातचीत में दोनों पात्र और बोलने वाले का क्लोज़-अप। चाल के लिए लिखें “किशनलाल: [दाएँ चलें] गौरी, सुनो।” जगह के लिए “दृश्य: रसोई” लिखें। अपनी चुनी तस्वीर को प्राथमिकता मिलेगी। रिकॉर्डिंग लगाने पर कैप्शन बंद रहेंगे। एडिटर से चालू कर सकते हैं।</small><button type="button" style="display:block;margin-top:9px;min-height:44px">आँगन की कहानी आज़माएँ</button>';
 el('story-local').prepend(style17);
 const mode17=style17.querySelector('input'),sample17=style17.querySelector('button');
 const enabled17=()=>mode17.checked&&el('work-size').value==='16:9';
 sample17.onclick=()=>{
  if(busy||((input.value.trim()||audio.files.length)&&!confirm('मौजूदा कहानी और रिकॉर्डिंग की जगह उदाहरण रखें?')))return;
  mode17.checked=true;el('work-size').value='16:9';audio.value='';
  choice11.value='village';choice11.dispatchEvent(new Event('input',{bubbles:true}));
  input.value='दृश्य: आँगन\nकिशनलाल: [दाएँ चलें] गौरी, दूध के बर्तन के पास ये छोटे छोटे पैरों के निशान किसके हैं?\nगौरी: मैंने तो दरवाज़ा बंद किया था। कहीं बिल्ली फिर से खिड़की से तो नहीं आई?\n\nकिशनलाल: अरे, ज़रा उस टोकरी के पीछे तो देखो!\nगौरी: अच्छा! हमारी बिल्ली के तीन बच्चे हुए हैं।\n\nदृश्य: रसोई\nगौरी: आज से ये छोटी कटोरी इन तीनों की है।\nकिशनलाल: और बड़ी वाली उनकी माँ की।';
  input.dispatchEvent(new Event('input',{bubbles:true}));input.scrollIntoView({block:'center'});
 };
 // Match full 2D labels, then explicit aliases; a generic "गाँव" must never imply snow.
 const sets17=[[/रसोई|चूल्हा|किचन/,9],[/गौशाला|तबेला/,8],[/बेडरूम|कमरा|कमरे|घर के अंदर|बैठक/,2],[/तालाब/,1],[/रात.*जंगल|जंगल.*रात/,20],[/जंगल/,7],[/विद्यालय|स्कूल/,10],[/कक्षा/,16],[/महल|दरबार/,12],[/अस्पताल/,18],[/पंचायत/,48],[/बावड़ी/,72],[/मंदिर/,44],[/बाज़ार|बाजार|हाट/,4],[/कुआँ|कुएँ|कुआं/,5],[/खेत/,3],[/नदी|घाट/,23],[/पुल/,22],[/बर्फ|हिमपात/,29],[/बारिश|बरसात|वर्षा/,31],[/रात/,6],[/आँगन|आंगन|घर के बाहर|गाँव|गांव/,0]];
 function villagePlace17(place,kinds,fallback){
  const norm=s=>String(s||'').normalize('NFC').trim().replace(/\s+/g,' ');
  place=norm(place);
  const exact=Object.keys(kinds).find(k=>k.startsWith('gaon_v1_')&&norm(kinds[k].replace(/^🎨\s*/u,'').replace(/\s*·\s*2D$/u,''))===place);
  if(exact)return exact;
  const aliases=[
   [/^(गाँव|गांव|आँगन|आंगन|गाँव का आँगन|गांव का आंगन|घर के बाहर|गाँव दिन|गांव दिन|गाँव \(दिन\)|गांव \(दिन\))$/,0],
   [/^(बरसात|बारिश|वर्षा)( वाला| का)? (गाँव|गांव)$/,31],
   [/^(रात का (गाँव|गांव)|(गाँव|गांव) की रात|(गाँव|गांव) \(रात\))$/,6],
   [/^जंगल$/,7],[/^पुल$/,22],[/^दरबार$/,12],
   [/^(नदी (पर |का )?(लकड़ी का )?पुल|गाँव की नदी पर लकड़ी का पुल|गांव की नदी पर लकड़ी का पुल)$/,'b_river_bridge'],
   [/^(खेतों के बीच (गाँव|गांव) की पगडंडी|गेहूँ की पगडंडी|गेहूं की पगडंडी)$/,'b_wheat_lane']
  ];
  const hit=aliases.find(([re])=>re.test(place))||sets17.find(([re])=>re.test(place));
  const key=hit&&(typeof hit[1]==='number'?'gaon_v1_'+hit[1]:hit[1]);
  return key&&Object.hasOwn(kinds,key)?key:fallback;
 }
 function stage17(doc,bg,S,recorded){
  if(recorded)doc.subtitles=false;
  const spoken=s=>[...new Set(s.lines.map(l=>l.castId).filter(Boolean))];
  const actors=s=>s.layers.filter(l=>l.kind==='char'&&cast(l.castId)?.rig.kind==='human');
  const scenes=doc.scenes,cast=id=>doc.cast.find(c=>c.id===id);
  for(const person of doc.cast){
   const acc=person.rig?.acc;
   if(acc&&[0,2].includes(acc.storyInk))acc.storyMotion=true;
  }
  for(const scene of scenes)for(const actor of actors(scene)){
   const rig=cast(actor.castId).rig;
   if(actor.grips)continue;
   if(recorded)actor.lipOffset=0;
   if(actor.action!=='walk'||!rig.villageId)continue;
   actor.useRig=true;actor.stepSync=true;actor.stepStyle=actor.stepStyle||'normal';
   const a=actor.keys[0],b=actor.keys.at(-1);
   if(!actor.angles?.length&&a.x!==b.x){
    actor.flip=false;actor.yaw=Math.sign(b.x-a.x)*52;
   }
   if(rig.acc.storyMotion){
    if(actor.angles?.length&&actor.angles.at(-1).yaw<0){
     actor.flip=true;actor.angles=actor.angles.map(k=>({...k,yaw:-k.yaw}));
    }
    if(!actor.walkDialogue){
     const stop=Math.max(...actors(scene).map(a=>a.cues?.find(q=>q.action==='idle')?.t||0));
     const keys=[{t:0,x:.5,y:.5,s:1,curve:'hold'}];
     for(const line of scene.lines){
      const focus=actors(scene).find(a=>a.castId===line.castId);
      if(!focus||line.start<stop+.15)continue;
      const target=focus.keys.at(-1);
      keys.push({t:line.start,x:target.x,y:target.y-.62*target.s,s:1.65,curve:'hold'});
     }
     scene.cam={mode:'track',keys};
    }
   }else if(!Number.isInteger(rig.acc.cast20)&&rig.acc.storyInk!==1)rig.acc.motionRig18=true;
  }
  let place='',set=bg;
  for(const s of scenes){
   const b=s.layers.find(l=>l.kind==='bg');
   if(s.location){
    place=s.location;
    set=villagePlace17(place,SVSBg.KINDS,b.proc);
   }else if(!place&&set==='village'){
    const hit=villagePlace17(s.lines.filter(l=>!l.castId).map(l=>l.text).join(' '),SVSBg.KINDS,'');
    if(hit)set=hit;
    else if(b.proc!=='village')set=b.proc;
   }
   if(!places11.has(bg)){
    b.proc=set==='village'?'gaon_v1_0':set;
    b.name=SVSBg.KINDS[b.proc]||b.name;
   }
   s.captionStyle={phrases:true};
  }
  const same=(a,b)=>a&&b&&a.layers[0].proc===b.layers[0].proc&&(!b.location||b.location===a.location);
  const still=s=>s&&s.cam?.mode!=='follow'&&actors(s).every(l=>l.action==='idle'&&l.keys.length===1&&!l.cues?.length&&!l.hands&&!l.grips&&cast(l.castId)?.rig.kind==='human');
  let order=[],shot=0;
  scenes.forEach((s,i)=>{
   const prev=scenes[i-1],next=scenes[i+1],ids=spoken(s);
   if(!same(prev,s)){order=[];shot=0}
   if(!still(s)||!ids.length||actors(s).length!==ids.length||ids.length>2||!ids.every(id=>actors(s).some(l=>l.castId===id))){order=[];shot=0;return}
   if(ids.length===1){
    const other=[same(prev,s)&&prev,same(s,next)&&next].filter(still).find(n=>spoken(n).length<=2&&spoken(n).some(id=>id!==ids[0]));
    const source=other&&actors(other).find(l=>l.castId!==ids[0]&&spoken(other).includes(l.castId));
    if(source){
     ids.push(source.castId);
     s.layers.push({...structuredClone(source),id:S.uid(),start:0,dur:s.dur,keys:[{t:0}]});
    }
   }
   if(order.length!==ids.length||!ids.every(id=>order.includes(id))){order=ids;shot=0}
   const pair=ids.length===2;
   for(const l of actors(s)){
    const right=order.indexOf(l.castId)===1;
    l.keys=[{t:0,x:pair?(right?.747:.253):.5,y:.833,s:.702}];
    l.flip=right;l.yaw=pair?31:14;l.listen=true;l.eyeAct=true;
   }
   const extras=s.layers.filter(l=>l.kind==='char'&&!actors(s).includes(l));
   extras.forEach((l,n)=>{
    if(l.keys.length===1&&l.action==='idle'){
     Object.assign(l.keys[0],{x:n?.60:.405,y:.835,s:Math.min(l.keys[0].s,.245)});l.flip=n>0;
    }
   });
   s.layers.filter(l=>l.kind==='prop'&&l.keys.length===1).forEach((l,n)=>{
    const k=l.keys[0];if(k.y>.74)Object.assign(k,{x:[.10,.90,.5][n]??k.x,y:.84,s:Math.min(.19,k.s)});
   });
   const keys=[];
   function frame(t,id){
    const l=id&&actors(s).find(x=>x.castId===id),x=l?.keys[0].x;
    keys.push({t,x:l?x+(pair?(x<.5?.055:-.055):0):.5,y:l?.38:.5,s:l?1.79:1,curve:'hold'});
   }
   frame(0,null);
   for(const line of s.lines){
    if(!line.castId){if(line.start>0)frame(line.start,null);continue}
    const wide=shot++%3===0;
    if(line!==s.lines[0])frame(line.start,wide?null:line.castId);
    else if(!wide){keys.length=0;frame(0,line.castId)}
    if(wide&&line.dur>3.7)frame(line.start+Math.min(2.6,line.dur*.44),line.castId);
    if(!wide&&line.dur>5.8)frame(line.start+4.1,null);
   }
   s.cam={mode:'track',keys};
  });
 }

 el("work-form").addEventListener("submit",e=>{if(!el("work-script").hidden&&(enabled17()||selected11||audio.files.length||/^\s*\[\d+:/m.test(input.value)||input.value.length>12000||useDemo()||input.value.split("\n").some(line=>names9.includes(line.split(":")[0].trim().replace(/ (चल|अभिवादन|समझाना)$/,""))))){e.preventDefault();e.stopImmediatePropagation();create(false)}},true);


 const buttons=[el('story-edit'),el('story-mp4')];
 let pending=null,busy=false;
 const demo="दृश्य 1: जंगल\nशेरू शेर: [बाएँ लगातार चलें] मैंने दोनों बीज उबाल दिए थे। उनसे फूल कैसे खिलता?\n\nदृश्य 2: गाँव\nदीपू जुगनू: मुझे माफ़ कर दो, तारा। मैंने बीज बदल दिया था।\nतारा चुहिया: [दाएँ हाथ में फूल] चलो, अब इस फूल की देखभाल हम दोनों करेंगे।";
 const royalDemo="दृश्य 1: शाही बाग़ और फव्वारा\nराजा वीरेंद्र 3D 0801: [दाएँ हाथ में कप] [बाएँ धीरे लगातार चलें] मैंने दोनों बीज उबाल दिए थे। उनसे फूल कैसे खिलता?\n\nदृश्य 2: पार्क\nचंदन विद्यार्थी 3D 0401: मुझे माफ़ कर दो, तारा। मैंने बीज बदल दिया था।\nराजकुमारी तारा 3D 1101: [दाएँ हाथ में फूल] चलो, अब इस फूल की देखभाल हम दोनों करेंगे।";
 const useDemo=()=>!audio.files.length&&!/^\s*\[\d+:/m.test(input.value)&&(StoryVideo.sameScript(input.value,demo)||StoryVideo.sameScript(input.value,royalDemo));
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
 el('story-voice-demo').onclick=()=>loadVoiceDemo(demo);
 el('story-royal-demo').onclick=()=>loadVoiceDemo(royalDemo);
 function loadVoiceDemo(text){
  if((input.value.trim()||audio.files.length)&&!confirm('मौजूदा पाठ और चुनी हुई रिकॉर्डिंग की जगह नमूना रखें?'))return;
  input.value=text;audio.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
 }
 // Apply acting only to the intact template, never to user recordings or edits.
 function stageRoyal(doc,R,M){
  for(const line of doc.scenes.flatMap(s=>s.lines)){
    const sync=R.pauseEnds(line)?.sync;
    if(!sync)continue;
    line.wordBackup={id:line.audioId,text:line.text,sync:line.wordSync,words:line.words};
    line.wordSync=sync;
    line.words=sync.rows.map(({w,t,d})=>({w,t,d}));
  }
  doc.scenes[1].layers[0].proc='b_park';
  if(doc.scenes[1].lines[0].reaction)Object.assign(doc.scenes[1].lines[0].reaction,{at:1.63,duration:1.18,mood:'sad'});
  for(const sc of doc.scenes)sc.layers=sc.layers.filter(l=>l.prop!=='phool');
  const chandan=doc.scenes[1].layers.find(l=>l.name.includes('चंदन'));
  const carrier=doc.scenes[0].layers.find(l=>l.kind==='char');
  chandan.lipPower=1.14;
  for(const [t,b,w] of [[0,45,1],[1.2,49,-3],[1.73,55,9],[2.32,67,1],[3.05,42,-5],[4,44,0],[4.9,53,-3],[5.6,64,6],[6.28,47,0]]){
   M.set(carrier,'Rbend',t,b);M.set(carrier,'Rwrist',t,w);
  }
  for(const [t,v] of [[0,0],[.32,-3],[.7,7],[1.12,4],[1.6,0],[2.8,0],[3.34,5],[4.16,1],[4.48,0]])M.set(chandan,'tilt',t,v);
  // Take two short side steps before answering. Both feet stop in the pause.
  const tara=doc.scenes[1].layers.find(l=>l.name.includes('तारा'));
  const k=tara.keys[0],home=k.x;
  tara.keys=[{...k,x:home+.024,t:0},{...k,x:home+.024,t:1.86},{...k,x:home+.022,t:1.97},{...k,x:home+.002,t:2.49},{...k,x:home,t:2.60},{...k,x:home,t:tara.dur}];
  Object.assign(tara,{stepSync:true,stepStyle:'short',angles:[{t:0,yaw:-16}],cues:[{t:1.84,action:'walk'},{t:2.62,action:'idle'}]});
  for(const [t,v] of [[0,0],[1.23,0],[1.66,-65],[2.3,-65],[2.85,0],[4.4,0],[4.9,-60],[5.65,-60],[6.1,0]])M.set(carrier,'RAdjustIndex',t,v);
  for(const [t,v] of [[0,0],[4.57,0],[5.2,-43],[6.7,-43],[7.6,0]])M.set(tara,'RAdjustLittle',t,v);
  // Chandan lowers his gaze in the apology and looks back at Tara.
  // Tara softens her brow on the answer and lifts the flower.
  for(const [layer,key,points] of [
   [chandan,'gazeY',[[0,0],[.34,-36],[1.08,-32],[1.48,0],[2.4,0],[2.7,-28],[3.8,-18],[4.42,0]]],
   [chandan,'headPitch',[[0,0],[.75,7],[1.21,7],[1.66,0],[2.6,0],[3.38,8],[4.55,0]]],
   [chandan,'browLift',[[0,0],[.48,1.7],[1.55,.85],[2.2,0],[3.18,-1],[4.22,0]]],
   [tara,'browLift',[[0,0],[1.2,1.5],[2.12,1.3],[3,-.8],[4.3,0],[5.3,1.25],[6.05,0]]],
   [tara,'Rbend',[[0,36],[4.17,36],[4.94,58],[5.84,69],[6.61,55],[7.63,38],[8.68,36]]],
   [carrier,'browLift',[[0,0],[1.16,0],[1.57,2.25],[2.76,0],[4.32,0],[4.94,1.6],[5.86,1.4],[6.24,0]]]
  ])for(const [t,v] of points)M.set(layer,key,t,v);
  for(const [t,v] of [[0,0],[4.1,0],[4.8,-3],[5.7,4],[6.32,0],[7.44,3],[8.44,0]])M.set(tara,"tilt",t,v);
  const lines=doc.scenes.flatMap(s=>s.lines);
  R.setBlinkWord(lines[2],0,true);
  R.setBlinkWord(lines[0],2,true);
  for(const [n,i,mood] of [[0,2,'surprised'],[0,3,'surprised'],[0,8,'surprised'],[0,9,'surprised'],[1,5,'thinking'],[1,7,'neutral'],[2,0,'happy'],[2,3,'thinking'],[2,5,'thinking'],[2,7,'surprised']]){
   R.setWordFace(lines[n],i,mood,n===1||i===3?75:100);
  }
  // The speaker glances down just before the lift, then looks back.
  for(const [n,i,dir] of [[0,1,'left'],[0,7,'down'],[2,3,'down']]){
   R.setGlance(lines[n],i,dir);
  }
  R.setGlance(lines[1],4,'partner',tara.castId);
  R.setGlance(lines[2],7,'partner',chandan.castId);
  R.markWord(lines[0],6,'shake',true);
  R.setPropWord(lines[0],carrier,7,'R',1);
  R.setPropWord(lines[2],tara,3,'R',1);
  if(tara.autoGesture){
   R.markWord(lines[2],5,'nod',true);
   R.markWord(lines[2],5,'L',true);
  }
  for(const [t,v] of [[0,0],[1.73,0],[2.06,5],[2.38,0],[4.91,0],[5.55,7],[6.23,1]])M.set(carrier,'tilt',t,v);
 }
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
   const marks=lines.filter(r=>r.at!=null).length;
   if(input.value.trim().length>36000)throw Error('36,000 अक्षरों तक लिखें।');
   note.textContent=input.value.trim().length+' / 36,000 अक्षर · '+(marks?marks+' समय चिह्न · ':'')+blocks.length+' सीन · '+lines.length+' पंक्तियाँ · '+new Set(lines.map(l=>l.name).filter(Boolean)).size+' वक्ता · '+(audio.files.length?'अपनी रिकॉर्डिंग':useDemo()?'नमूने की हिंदी आवाज़':'केवल कैप्शन');
  }catch(e){note.textContent=e.message}
 }
 input.addEventListener('input',summary);
 audio.addEventListener('change',summary);
 const listen=document.createElement('audio');
 listen.controls=true;listen.hidden=true;listen.style.maxWidth='100%';
 const stamp=document.createElement('button');
 stamp.type='button';stamp.hidden=true;stamp.textContent='चुनी पंक्ति पर यह समय लगाएँ';
 const help=document.createElement('details');
 help.innerHTML='<summary style="cursor:pointer;padding:10px 0">लंबी कहानी • संवाद का समय मिलाएँ</summary><p>36,000 अक्षर तक लिखें। MP3 या WAV (48 MB तक) चुनें। संवाद की लाइन में कर्सर रखें, आवाज़ सही जगह पर रोकें और समय लगाएँ।</p><p>[00:00] दादी: सुनो।<br>[00:03.50] राजा: क्या हुआ?</p><small>पहली लाइन शून्य से शुरू होती है। बीच का समय अपने आप बँटेगा। समय हटाने के लिए कोष्ठक सहित मिटाएँ।</small>';
 audio.parentElement.after(help,listen,stamp);
 let url='';
 function refreshTrack(){
  if(url)URL.revokeObjectURL(url);
  url=audio.files[0]?URL.createObjectURL(audio.files[0]):'';
  listen.hidden=stamp.hidden=!url;
  if(url)listen.src=url;else{listen.removeAttribute('src');listen.load()}
 }
 audio.addEventListener('change',refreshTrack);
 input.addEventListener('input',()=>{if(url&&!audio.files.length)refreshTrack()});
 stamp.onclick=()=>{
  if(busy||!audio.files.length)return;
  listen.pause();
  const t=Math.round(listen.currentTime*1000),pad=n=>String(n).padStart(2,'0');
  const tag='['+pad(Math.floor(t/60000))+':'+pad(Math.floor(t/1000)%60)+'.'+String(t%1000).padStart(3,'0')+'] ';
  const a=input.value.slice(0,input.selectionStart).lastIndexOf('\n')+1;
  const line=input.value.slice(a).split('\n')[0],txt=line.replace(/^\s*\[\d+:[\d.]+\]\s*/,'');
  if(!txt.trim()||/^\s*(दृश्य|सीन|scene)\s*[०-९0-9]*\s*[:：–—-]/i.test(txt)){note.textContent='संवाद की पंक्ति चुनें।';return}
  input.setRangeText(tag,a,a+line.length-txt.length,'end');
  input.dispatchEvent(new Event('input',{bubbles:true}));
 };
 el('work-examples').addEventListener('click',summary);
 el('story-demo').onclick=()=>{
  if((input.value.trim()||audio.files.length)&&!confirm('पाठ और रिकॉर्डिंग की जगह नमूना रखें?'))return;
  input.value='दृश्य 1: जंगल\nएक किसान जंगल में चल रहा था।\nकिसान: अरे, यह घड़ा किसका है?\n\nदृश्य 2: गाँव\nदादी: बेटा, इसमें चिड़ियों के लिए पानी भर दो।\nकिसान: वाह! आज से मैं रोज़ पानी रखूँगा।';
  audio.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
 };
 const box=document.createElement('section');
 box.style.cssText='margin-top:16px;border-top:1px solid #54718c;padding-top:14px;overflow-wrap:anywhere';
 box.innerHTML='<b>कई वीडियो बनाएँ</b><p>ऊपर नाम, कहानी, आकार और आवाज़ चुनकर सूची में जोड़ें। अगली कहानी के लिए फ़ॉर्म खाली हो जाएगा। या कई TXT फ़ाइलें चुनें।</p><button type="button">सूची में जोड़ें</button> <label>कहानियाँ लाएँ (.txt)<input type="file" multiple accept=".txt" style="width:100%"></label><small>पेज बंद करने से पहले प्रोजेक्ट और बैच सूची सहेजें। बिना आवाज़ वाले ड्राफ़्ट में कैप्शन होंगे। MP4 और ZIP इसी टैब में डाउनलोड करें। रुकने पर तैयार भाग इसी टैब में एक-एक करके या अधूरे भागों की अलग ZIP में लें। फिर वही सेटिंग चुनकर एक्सपोर्ट करें। छोटी ZIP के लिए नीचे आकार चुनें और हर ZIP अलग डाउनलोड करें। संगत हिस्से बिना दोबारा एन्कोड किए जुड़ेंगे। अलग भाग मिले तो इसी टैब में “MP4 फिर जोड़ें” दबाएँ। नया रेंडर नहीं होगा। सूची की एक MP4 बनाने के लिए कम से कम दो वीडियो रखें। हर वीडियो की एक MP4 तैयार हो और सभी के आकार, वीडियो और ऑडियो फ़ॉर्मैट मिलें।</small><ol style="padding-left:22px"></ol><button type="button" class="primary">सभी प्रोजेक्ट सेव करें</button> <button type="button" hidden>इस कहानी के बाद रोकें</button><p role="status"></p>';
 el('story-local').append(box);
 const [add,run,stop]=box.querySelectorAll('button'),files=box.querySelector('input'),list=box.querySelector('ol'),status=box.lastElementChild;
 const jobs=[];
 let running=false,halt=false;
 const batch=document.createElement('button');
 batch.type='button';batch.className='primary';batch.textContent='सभी वीडियो MP4 एक्सपोर्ट • 720p';
 const saved=document.createElement('button');saved.type='button';saved.textContent='सभी सेव किए हुए वीडियो जोड़ें';
 const option=document.createElement('label'),perScene=document.createElement('input')
 perScene.type='checkbox';option.style.cssText='display:block;margin:12px 0;line-height:1.6'
 option.append(perScene,' फ़ोन पर हर सीन अलग रेंडर करें और फिर जोड़ें')
 stop.before(saved,option,batch);
 saved.onclick=async()=>{
  if(busy)return;busy=true;draw();let n=0;
  try{
   for(const p of load()){
    if(!p.id||p.movieDub||jobs.some(j=>j.id===p.id))continue;
    const d=await SVSStore.loadDoc(p.id);if(!d?.scenes?.length)continue;
    jobs.push({id:p.id,title:p.title||'वीडियो',ratio:d.ratio||p.ratio,count:d.scenes.length,track:'सेव प्रोजेक्ट'});n++;
   }
   status.textContent=n+' सेव वीडियो जोड़े। जिनकी ज़रूरत नहीं है उन्हें सूची से हटाएँ।';
  }catch(e){status.textContent=e.message}finally{busy=false;draw()}
 };
 // A local bookmark for saved projects only. No story, title, audio, or download URLs.
 const bookmarkKey='smart-video-studio:batch-list:v1';
 const keepList=document.createElement('button'),recallList=document.createElement('button'),forgetList=document.createElement('button'),listNote=document.createElement('p');
 for(const [button,label] of [[keepList,'बैच सूची सहेजें'],[recallList,'पिछली सूची लाएँ'],[forgetList,'सहेजी सूची भूलें']]){
  button.type='button';button.textContent=label;button.style.minHeight='44px';
 }
 saved.after(keepList,recallList,forgetList,listNote);
 function savedBatch(){
  const raw=localStorage.getItem(bookmarkKey);
  if(raw===null)return null;
  const b=JSON.parse(raw);
  if(!Array.isArray(b?.ids)||!b.ids.length||!b.ids.every(id=>typeof id==='string'&&id.length)||
     typeof b.perScene!=='boolean'||!['0','128','512','1024'].includes(b.zip))throw Error('invalid batch');
  return b;
 }
 function listState(){
  let count=0,invalid=false;
  try{count=savedBatch()?.ids.length||0}catch{invalid=true}
  keepList.disabled=busy||!jobs.length;
  forgetList.disabled=busy||(!count&&!invalid);
  recallList.disabled=busy||!count;
  listNote.textContent=invalid?'इस ब्राउज़र में सहेजी सूची नहीं पढ़ पाए।':
   (count?'सहेजी सूची • '+count+' वीडियो। खाली सूची में लाने पर ZIP आकार और सीन सेटिंग भी लौटेंगी। ':'पहले सभी प्रोजेक्ट सेव करें। फिर बैच सूची सहेजें। ')+
   'सिर्फ़ क्रम और सेटिंग इसी ब्राउज़र में रहेंगे। MP4 और ZIP अलग से डाउनलोड करें।';
 }
 keepList.onclick=()=>{
  if(busy||!jobs.length)return;
  const ids=jobs.map(j=>j.id);
  if(ids.some(id=>!id)){status.textContent='पहले सभी प्रोजेक्ट सेव करें। पिछली सूची सुरक्षित है।';return}
  try{
   if(localStorage.getItem(bookmarkKey)!==null&&!confirm('पिछली सहेजी सूची की जगह यह सूची रखें? प्रोजेक्ट सुरक्षित रहेंगे।'))return;
   localStorage.setItem(bookmarkKey,JSON.stringify({ids,perScene:perScene.checked,zip:zipMode.value}));
   status.textContent='बैच सूची सहेजी • '+ids.length+' वीडियो।';
  }catch{status.textContent='सूची नहीं सहेज पाए। ब्राउज़र की स्टोरेज अनुमति और जगह जाँचें।'}
  listState();
 };
 forgetList.onclick=()=>{
  if(busy||!confirm('इस ब्राउज़र से सिर्फ़ सहेजी सूची हटाएँ? अभी की सूची और प्रोजेक्ट सुरक्षित रहेंगे।'))return;
  try{localStorage.removeItem(bookmarkKey);status.textContent='सहेजी सूची हटाई।'}catch{status.textContent='सहेजी सूची नहीं हटा पाए।'}
  listState();
 };
 recallList.onclick=async()=>{
  if(busy)return;
  busy=true;draw();
  try{
   const b=savedBatch();
   if(!b){status.textContent='इस ब्राउज़र में कोई सहेजी सूची नहीं मिली।';return}
   const available=new Map(load().filter(p=>p.id&&!p.movieDub).map(p=>[p.id,p]));
   const seen=new Set(jobs.map(j=>j.id)),pending=[];
   let missing=0,duplicate=0;
   for(const id of b.ids){
    if(seen.has(id)){duplicate++;continue}
    const p=available.get(id);
    if(!p){missing++;continue}
    try{
     const d=await SVSStore.loadDoc(id);
     if(!Array.isArray(d?.scenes)||!d.scenes.length){missing++;continue}
     pending.push({id,title:p.title||'वीडियो',ratio:d.ratio||p.ratio,count:d.scenes.length,track:'सेव प्रोजेक्ट'});
     seen.add(id);
    }catch{missing++}
   }
   const restore=!jobs.length&&pending.length>0;
   if(restore){perScene.checked=b.perScene;zipMode.value=b.zip}
   for(const item of pending)jobs.push(item);
   status.textContent=pending.length+' वीडियो जोड़े। '+duplicate+' पहले से हैं। '+missing+' नहीं मिले या नहीं खुले। '+(restore?'सेटिंग वापस मिलीं।':'मौजूदा सेटिंग रखीं।');
  }catch{status.textContent='पिछली सूची नहीं खुली। अपनी सेव की हुई फ़ाइलें जाँचें।'}
  finally{busy=false;draw()}
 };
 function moveBatch(job,delta){
  if(busy||![-1,1].includes(delta))return;
  const from=jobs.indexOf(job),to=from+delta;
  if(from<0||to<0||to>=jobs.length)return;
  jobs.splice(from,1);jobs.splice(to,0,job);
  draw();
  status.textContent='वीडियो अब '+(to+1)+' / '+jobs.length+' पर है। ZIP भी इसी क्रम में बनेगी। नया क्रम रखने के लिए बैच सूची सहेजें।';
  const row=list.children[to];
  const forward=row.querySelector('[data-move="'+delta+'"]');
  (forward?.disabled?row.querySelector('[data-move="'+(-delta)+'"]'):forward)?.focus();
 }
 const pack=document.createElement('button');pack.type='button';pack.textContent='तैयार MP4 एक ZIP में डाउनलोड करें';batch.after(pack);
 function openBatch(id){
  // A warm editor may emit movie-open inside the same hashchange. Wait until all abort handlers finish.
  return new Promise((resolve,reject)=>{
   const dest='#p/'+id+'/editor';
   function end(ok){
    clearTimeout(timer);document.removeEventListener('movie-open',opened);window.removeEventListener('hashchange',changed);
    if(ok)setTimeout(resolve,0);else reject(Error('एडिटर नहीं खुला। दोबारा प्रयास करें।'));
   }
   function opened(e){if(e.detail===id&&location.hash===dest)end(true)}
   function changed(){if(location.hash!==dest){halt=true;end(false)}}
   const timer=setTimeout(()=>end(false),90000);
   document.addEventListener('movie-open',opened);window.addEventListener('hashchange',changed);
   go(dest.slice(1));
  });
 }
 // Partial MP4s stay separate from completed jobs and ZIP contents.
 function batchRecovery(job){
  const checkpoints=job.checkpoints??=new Map()
  function drop(key){
   const part=checkpoints.get(key)
   if(part){URL.revokeObjectURL(part.url);checkpoints.delete(key)}
  }
  function clear(){for(const key of checkpoints.keys())drop(key)}
  function keep(key,blob,number,first,last,prefix){
   if(checkpoints.get(key)?.blob===blob)return
   // Never combine checkpoints from different revisions or grouping modes.
   const url=URL.createObjectURL(blob)
   if(job.recoveryPrefix!==prefix){clear();job.recoveryPrefix=prefix}
   drop(key)
   checkpoints.set(key,{blob,url,number,first,last,name:job.id.slice(0,10)+'-partial-'+String(number).padStart(3,'0')+'.mp4'})
  }
  return {get:key=>checkpoints.get(key)?.blob,keep,drop,clear}
 }
 function showRecovery(job,row){
  if(!job.checkpoints?.size)return
  const info=document.createElement('p')
  info.textContent=job.checkpoints.size+' भाग इस टैब में उपलब्ध हैं। पूरी फ़िल्म अभी बाकी है। उसी सेटिंग से फिर एक्सपोर्ट करें या भाग अलग डाउनलोड करें। इनकी ZIP पूरी फ़िल्मों से अलग है।'
  row.append(info)
  for(const p of [...job.checkpoints.values()].sort((a,b)=>a.number-b.number)){
   const a=document.createElement('a')
   a.style.cssText='display:block;color:#82e7ff;padding:12px 0;overflow-wrap:anywhere'
   a.href=p.url;a.download=p.name
   a.textContent='भाग '+p.number+' डाउनलोड करें • सीन '+p.first+(p.last===p.first?'':'–'+p.last)
   row.append(a)
  }
 }
 batch.onclick=()=>runBatch(jobs);
 async function runBatch(scope,rangeLabel='',returnTo=box){
  if(busy)return;
  if(!window.MediaRecorder?.isTypeSupported('video/mp4')||!HTMLCanvasElement.prototype.captureStream||!window.recordStoryBatch){
   status.textContent='MP4 के लिए नया Chrome खोलें। आप प्रोजेक्ट अलग से सेव कर सकते हैं।';return;
  }
  const todo=scope.filter(j=>!j.done);if(!todo.length)return;
  if(!confirm(rangeLabel+todo.length+' वीडियो क्रम से बनेंगे। बिना रिकॉर्डिंग के केवल कैप्शन होंगे। सुझावों के साथ भी एक्सपोर्ट होगा। टैब खुला रखें। हर वीडियो के संगत भाग अपने आप जुड़ेंगे। जारी रखें?'))return;
  busy=running=true;halt=false;buttons.forEach(b=>b.disabled=true);
  let dest=location.hash;
  try{
   for(const [i,j] of todo.entries()){
    if(halt||location.hash!==dest)break;
    j.error='';j.state='तैयारी';draw();
    try{
     if(!j.id){
      j.id=await saveStory(j,status);j.track=j.file?.name;j.file=null;j.raw='';
     }
     if(location.hash!==dest){halt=true;break}
     const proj=getP(j.id);
     if(!proj||proj.movieDub||!(await SVSStore.loadDoc(j.id))?.scenes?.length)throw Error('पहले प्रोजेक्ट जाँचें');
     if(halt||location.hash!==dest){halt=true;break}
     dest='#p/'+j.id+'/editor';
     await openBatch(j.id);
     if(location.hash!==dest||halt){halt=true;break}
     const btn=el('filmLocal');btn.closest('details').open=true;
     el('filmRes').value='720';el('filmFPS').value='25';
     el('filmDesk').scrollIntoView({block:'start'});
     const parts=[],recovery=batchRecovery(j);
     const request={owner:j.id,recovery,perScene:perScene.checked,label:(i+1)+'/'+todo.length+' • '+j.title.slice(0,32)+' • ',parts};
     const result=await window.recordStoryBatch(request);
     if(result?.paused||location.hash!==dest){halt=true;j.state='रुका';break}
     if(!result?.ok||!parts.length)throw Error(result?.error||'वीडियो की जाँच करें');
     j.parts?.forEach(p=>URL.revokeObjectURL(p.url));
     const baseName=j.id.slice(0,10)+'-'+j.title.slice(0,45).replace(/[\\/:*?"<>|\x00-\x1f]/g,'_');
     j.parts=parts.map((blob,n)=>({blob,url:URL.createObjectURL(blob),name:baseName+(parts.length>1?'-'+String(n+1).padStart(3,'0'):'')+'.mp4'}));
     recovery.clear();
     const hints=(result.warnings?' • '+result.warnings+' सुझाव, एडिटर में जाँचें':'')+(result.playback?' • '+result.playback:'');
     j.exportTarget=request.exportTarget;
     j.retry=parts.length>1&&request.joinTarget?{...request.joinTarget,name:baseName+'.mp4',hints}:null;
     j.done=true;j.state=(result.joined?result.joined+' भाग जोड़कर एक MP4 तैयार':parts.length>1?parts.length+' अलग MP4 • '+result.splitReason:'MP4 तैयार')+hints;
    }catch(e){j.error=e.message||'फिर प्रयास करें';j.state=''}
   }
  }finally{
   running=busy=false;buttons.forEach(b=>b.disabled=false);draw();
   const split=scope.filter(j=>j.retry).length,done=scope.filter(j=>j.done).length;
   const next=rangeLabel
    ?(done===scope.length?'इन वीडियो को चुनने के लिए “यह क्रम चुनें” दबाएँ।':'इन्हीं नंबरों का बाकी काम पूरा करने के लिए “बाकी MP4 बनाएँ” फिर दबाएँ।')
    :(done===scope.length?'टैब बंद करने से पहले डाउनलोड करें।':'बाकी के लिए फिर एक्सपोर्ट दबाएँ।');
   status.textContent=rangeLabel+done+' / '+scope.length+' वीडियो का रेंडर पूरा। '+(split?split+' वीडियो अलग भागों में हैं। MP4 फिर जोड़ें या अलग डाउनलोड करें। ':'')+next;
   if(location.hash===dest){go('workbench/story');setTimeout(()=>returnTo.scrollIntoView({block:'start'}),120)}
  }
 }
 // Keep the exported Blobs downloadable until a verified replacement exists.
 let joining=null;
 async function retryJoin(job){
  if(busy||!job.retry||!jobs.includes(job))return;
  const original=job.parts,target=job.retry,ctl=new AbortController();
  const stale=()=>ctl.signal.aborted||job.parts!==original||!jobs.includes(job);
  const tell=msg=>{status.textContent=job.title+' • '+msg};
  busy=true;joining={job,ctl};draw();
  try{
   const result=await MovieTools.joinChecked(original.map(p=>p.blob),target.total,target.expectAudio,
    ctl.signal,stale,tell,MovieTools.pictureCheck);
   if(stale())return;
   const url=URL.createObjectURL(result.blob);
   job.parts=[{blob:result.blob,url,name:target.name}];
   job.retry=null;
   job.state=original.length+' भाग जोड़कर एक MP4 तैयार'+target.hints+(result.dark?' • कुछ फ़्रेम काले मिले। प्लेबैक जाँचें।':'');
   for(const p of original)URL.revokeObjectURL(p.url);
   tell('एक MP4 तैयार। नई ZIP में इस वीडियो की एक फ़ाइल होगी।');
  }catch(e){
   if(!stale())tell((e.message||'भाग नहीं जुड़े')+'। अलग भाग सुरक्षित हैं।');
  }finally{
   if(ctl.signal.aborted)tell('जोड़ना रोका। अलग भाग सुरक्षित हैं।');
   joining=null;busy=false;draw();
  }
 }
 // ZIP32: choose independent archives so one tap starts one download on mobile.
 const zipMode=document.createElement('select'),zipLabel=document.createElement('label'),zipList=document.createElement('div'),cancelZip=document.createElement('button');
 const partialList=document.createElement('div');
 zipLabel.style.cssText='display:block;margin:12px 0';
 zipLabel.append('ZIP का आकार ',zipMode);
 for(const [value,label] of [[0,'एक ZIP • बड़ी सूची अपने आप बाँटें'],[128,'फ़ोन • 128 MB'],[512,'फ़ोन • 512 MB'],[1024,'1 GB']]){
  const opt=document.createElement('option');opt.value=value;opt.textContent=label;zipMode.append(opt);
 }
 cancelZip.type='button';cancelZip.textContent='ZIP बनाना रोकें';cancelZip.hidden=true;
 const retryZip=document.createElement('a');
 retryZip.hidden=true;
 retryZip.style.cssText='min-height:44px;padding:12px 4px;color:#82e7ff;overflow-wrap:anywhere;line-height:2.8';
 pack.before(zipLabel);pack.after(zipList,partialList,cancelZip,retryZip);
 // A phone can block a synthetic click after a long CRC scan. Keep one
 // real tap target for the current list, without persisting any URLs.
 let readyZip=null;
 function releaseZip(){
  if(!readyZip)return;
  URL.revokeObjectURL(readyZip.url);readyZip=null;
  retryZip.hidden=true;retryZip.removeAttribute?.('href');retryZip.textContent='';
 }
 function rememberZip(a,partial){
  releaseZip();
  readyZip={url:a.href,mode:zipMode.value,partial,items:zipItems(partial).map(({blob,name})=>({blob,name}))};
  retryZip.href=a.href;retryZip.download=a.download;
  retryZip.textContent='डाउनलोड शुरू नहीं हुआ? '+a.download+' फिर डाउनलोड करें';
  retryZip.hidden=false;
 }
 // Resume only on the same immutable Blob, never by file name or queue
 // index. Store the raw running CRC and byte count, not a second video.
 const checkedZip=new WeakMap(),zipProgress=new WeakMap();
 let stopped=false,zipReader=null;
 function stopZipReader(){
  const reader=zipReader;zipReader=null;
  // cancel() closes pending reads immediately, but underlying storage
  // cleanup can take arbitrarily long. Do not block a retry on it.
  if(reader)reader.cancel().catch(()=>{});
 }
 cancelZip.onclick=()=>{stopped=true;cancelZip.disabled=true;stopZipReader()};
 zipMode.onchange=()=>{if(!busy)draw()};
 function planZip(items,limit){
  const groups=[],single=[],encoder=new TextEncoder();
  let group=null;
  for(const [i,p] of items.entries()){
   const name=encoder.encode(String(i+1).padStart(String(items.length).length,'0')+'-'+p.name),bytes=p.blob.size+76+2*name.length;
   if(name.length>65535||bytes+22>limit){single.push(i+1);group=null;continue}
   if(!group||group.bytes+bytes>limit||group.items.length>=65534){
    group={first:i+1,items:[],bytes:22};groups.push(group)
   }
   group.items.push({blob:p.blob,name});group.bytes+=bytes
  }
  return {groups,single}
 }
 function zipItems(partial){
  if(partial==='selected')return pickMode.checked?selection().map(job=>job.parts[0]):[];
  if(!partial)return jobs.flatMap(j=>j.parts||[]);
  return jobs.flatMap((j,i)=>[...(j.checkpoints?.values()||[])]
   .sort((a,b)=>a.number-b.number)
   .map(p=>({...p,name:'video-'+(i+1)+'-scenes-'+p.first+'-'+p.last+'-'+p.name})));
 }
 function drawZip(){
  const all=zipItems(false),savedParts=zipItems(true);
  zipList.replaceChildren();zipMode.disabled=busy;
  partialList.replaceChildren();
  if(readyZip){
   const current=readyZip.partial==='selected'?zipItems('selected'):readyZip.partial?savedParts:all;
   if(readyZip.mode!==zipMode.value||current.length!==readyZip.items.length||
      current.some((p,i)=>p.blob!==readyZip.items[i].blob||p.name!==readyZip.items[i].name))releaseZip();
  }
  renderZipOptions(all,zipList,false);
  if(savedParts.length){
   const info=document.createElement('p');
   info.textContent='अधूरी फ़िल्मों के '+savedParts.length+' भाग • फ़ाइल नाम में सूची क्रम और सीन नंबर हैं।';
   partialList.append(info);
   renderZipOptions(savedParts,partialList,true);
  }
 }
 function renderZipOptions(all,target,partial){
  const selected=partial==='selected';
  const {groups,single}=planZip(all,+zipMode.value*1000000||4294967294);
  const sizeLabel=n=>Math.ceil(n/1000000)+' MB';
  if(!partial){
   pack.hidden=groups.length!==1||!!single.length;pack.disabled=busy;
   pack.onclick=()=>downloadZip(groups[0],0,1);
   if(!pack.hidden){
    pack.textContent='एक ZIP डाउनलोड करें • '+all.length+' MP4 • '+sizeLabel(groups[0].bytes);
    return;
   }
  }
  if(single.length){
   const info=document.createElement('p');
   info.textContent=all.length+' MP4 में से '+single.length+' चुनी सीमा में नहीं समातीं। इन्हें नीचे अलग डाउनलोड करें।';
   target.append(info)
  }
  // Keep direct downloads interleaved with the archives in queue order.
  let i=0;
  for(let n=1;n<=all.length;){
   const group=groups[i];
   if(group?.first===n){
    const index=i++,last=n+group.items.length-1;
    const b=document.createElement('button');b.type='button';b.disabled=busy;
    b.style.cssText='display:block;min-height:44px;margin:6px 0;white-space:normal';
    b.textContent=(selected?'चुने हुए वीडियो की ZIP ':partial?'अधूरे भागों की ZIP ':'ZIP ')+(index+1)+' / '+groups.length+' • MP4 '+n+(last===n?'':'–'+last)+' • '+sizeLabel(group.bytes);
    b.onclick=()=>downloadZip(group,index,groups.length,partial);target.append(b);
    n=last+1;
   }else{
    const p=all[n-1],a=document.createElement('a');
    a.href=p.url;a.download=String(n).padStart(String(all.length).length,'0')+'-'+p.name;
    a.style.cssText='display:block;min-height:44px;padding:10px 0;color:#82e7ff;overflow-wrap:anywhere';
    a.textContent=(selected?'चुनी हुई अलग MP4 ':'अलग MP4 ')+n+' डाउनलोड करें • '+sizeLabel(p.blob.size)+' • '+p.name;
    target.append(a);n++;
   }
  }
 }
 async function downloadZip(group,index,count,partial=false){
  if(busy||!group)return;
  busy=true;stopped=false;cancelZip.disabled=false;cancelZip.hidden=false;draw();
  try{
   const {items,bytes}=group,out=[],dir=[];
   let consumed=0,last=performance.now();
   const check=()=>{if(stopped)throw Error('ZIP रोकी गई। फिर उसी ZIP को दबाएँ। इसी टैब में फिर शुरू करने पर पूरी जाँची गई MP4 दोबारा नहीं पढ़ी जाएँगी।')};
   const table=Uint32Array.from({length:256},(_,v)=>{for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);return v});
   let offset=0,size=0;
   for(const [i,p] of items.entries()){
    status.textContent='ZIP • '+(i+1)+' / '+items.length;
    check();const name=p.name;
    let crc=checkedZip.get(p.blob);
    if(crc===undefined){
     const resume=zipProgress.get(p.blob);
     let scanned=resume?.scanned??0,reader;
     crc=resume?.crc??-1;
     consumed+=scanned;
     try{
      const rest=scanned?p.blob.slice(scanned):p.blob;
      reader=rest.stream().getReader();
      zipReader=reader;
      check();
      while(true){
       const {value,done}=await reader.read();check();if(done)break;
       if(scanned+value.byteLength>p.blob.size)throw Error('MP4 का आकार बदल गया।');
       for(let j=0;j<value.length;j++)crc=table[(crc^value[j])&255]^(crc>>>8);
       scanned+=value.byteLength;
       consumed+=value.byteLength;
       if(performance.now()-last>90){
        status.textContent='ZIP '+(index+1)+' / '+count+' • '+Math.floor(100*consumed/bytes)+'%';
        await new Promise(resolve=>setTimeout(resolve,0));last=performance.now();check()
       }
      }
      if(scanned!==p.blob.size)throw Error('MP4 अधूरी पढ़ी गई।');
      zipProgress.delete(p.blob);
      checkedZip.set(p.blob,crc);
     }catch(e){
      stopZipReader();
      // A partial checksum is never eligible for a ZIP header. Require
      // a clean end-of-stream before committing a complete checksum.
      if(scanned>=1048576&&scanned<p.blob.size)zipProgress.set(p.blob,{scanned,crc});
      const saved=zipProgress.get(p.blob);
      if(saved){
       const mb=Math.floor(saved.scanned/1048576);
       throw Error((stopped?'ZIP रोकी गई। ':'जाँच अधूरी है। ')+'MP4 '+(group.first+i)+' के '+mb+' MiB जाँचे गए। इसी टैब में वही ZIP दबाएँ। जाँच वहीं से आगे बढ़ेगी।')
      }
      check();
      throw Error('MP4 '+(group.first+i)+' की जाँच अधूरी है। इसी ZIP को फिर दबाएँ। पहले जाँचे वीडियो सुरक्षित हैं।')
     }finally{zipReader=null;reader?.releaseLock()}
    }else {
     consumed+=p.blob.size;
     if(i===0||performance.now()-last>90){await new Promise(resolve=>setTimeout(resolve,0));last=performance.now();check()}
    }
    const h=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,2048,true);h.setUint16(12,33,true);
    h.setUint32(14,~crc,true);h.setUint32(18,p.blob.size,true);h.setUint32(22,p.blob.size,true);h.setUint16(26,name.length,true);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);new Uint8Array(c.buffer,6,26).set(new Uint8Array(h.buffer,4));c.setUint32(42,offset,true);
    out.push(h,name,p.blob);dir.push(c,name);offset+=30+name.length+p.blob.size;size+=46+name.length;
   }
   const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,items.length,true);end.setUint16(10,items.length,true);end.setUint32(12,size,true);end.setUint32(16,offset,true);
   const archive=new Blob([...out,...dir,end],{type:'application/zip'});
   if(archive.size!==bytes)throw Error('ZIP अधूरी है। छोटा आकार चुनकर फिर प्रयास करें।');
   const a=document.createElement('a');a.href=URL.createObjectURL(archive);
   a.download=(partial==='selected'?'Smart-Selected':partial?'Smart-Partial':'Smart-Videos')+(count===1?'':'-'+(index+1)+'-of-'+count)+'.zip';
   rememberZip(a,partial);
   try{a.click()}catch{status.textContent='ZIP तैयार है। नीचे डाउनलोड लिंक दबाएँ।';return}
   status.textContent=a.download+' तैयार • '+items.length+' MP4।';
  }catch(e){status.textContent=e.message}finally{cancelZip.hidden=true;busy=false;draw()}
 };

 function draw(){
  list.replaceChildren();
  for(const [pos,job] of jobs.entries()){
   const row=document.createElement('li');
   row.style.margin='12px 0';
   row.textContent=job.title+' · '+job.count+' सीन · '+job.ratio+' · '+(job.track||job.file?.name||(job.demo?'नमूना':'कैप्शन'))+' · '+(job.error||job.state||'बाकी')+' ';
   if(job.id){
    const link=document.createElement('a');link.href='#p/'+job.id+'/editor';link.textContent='एडिटर खोलें';link.style.color='#82e7ff';row.append(link);
   }
   if(pickMode.checked){
    const ready=readyMP4(job),[label,box]=pickControl(ready?'MP4 या ZIP के लिए चुनें':'MP4 अभी तैयार नहीं है');
    box.setAttribute('aria-label','वीडियो '+(pos+1)+' • '+job.title+' • MP4 या ZIP के लिए चुनें');
    box.disabled=busy||!ready;
    box.checked=!!ready&&picked.has(job);
    box.onchange=()=>{
     if(busy||!pickMode.checked||!readyMP4(job))return;
     if(box.checked)picked.add(job);else picked.delete(job);
     drawZip();drawCollection();
    };
    row.append(label);
   }
   showRecovery(job,row);
   if(job.retry){
    const b=document.createElement('button'),active=joining?.job===job;
    b.type='button';b.style.cssText='min-height:44px;margin:6px 0;white-space:normal';
    b.disabled=busy&&!active;
    b.textContent=active?'जोड़ना रोकें':'MP4 फिर जोड़ें • '+job.parts.length+' भाग';
    b.onclick=active?()=>{b.disabled=true;joining.ctl.abort()}:()=>retryJoin(job);
    row.append(b);
   }
   for(const p of job.parts||[]){const a=document.createElement('a');a.style.cssText='display:block;color:#82e7ff;padding:8px';a.href=p.url;a.download=p.name;a.textContent='डाउनलोड • '+p.name;row.append(a)}
   if(!busy){
    if(jobs.length>1){
     for(const delta of [-1,1]){
      const b=document.createElement('button'),up=delta<0;
      b.type='button';b.dataset.move=String(delta);
      b.textContent=up?'↑ ऊपर':'↓ नीचे';
      b.setAttribute('aria-label','वीडियो '+(pos+1)+(up?' ऊपर':' नीचे')+' ले जाएँ');
      b.style.cssText='min-height:44px;min-width:64px;margin:4px';
      b.disabled=up?pos===0:pos===jobs.length-1;
      b.onclick=()=>moveBatch(job,delta);row.append(b);
     }
    }
    const remove=document.createElement('button');remove.type='button';remove.textContent='सूची से हटाएँ';
    remove.onclick=()=>{if(!job.id&&!confirm('यह कहानी अभी सेव नहीं हुई। सूची से हटाएँ?'))return;
     if(job.checkpoints?.size&&!confirm('अधूरी फ़िल्म के डाउनलोड लिंक इस सूची से हटाएँ?'))return;
     batchRecovery(job).clear();job.parts?.forEach(p=>URL.revokeObjectURL(p.url));jobs.splice(jobs.indexOf(job),1);draw()};row.append(remove);
   }
   list.append(row);
  }
  run.disabled=busy||!jobs.some(j=>!j.id);files.disabled=add.disabled=busy;
  listState();perScene.disabled=saved.disabled=busy;batch.disabled=busy||!jobs.some(j=>!j.done);drawZip();
  stop.hidden=!running;stop.disabled=halt;drawCollection();
 }
 // The collection is local to this tab. Never discard the separate exports.
 const joinList=document.createElement('button'),cancelList=document.createElement('button'),collectionLink=document.createElement('a');
 for(const b of [joinList,cancelList]){
  b.type='button';b.style.cssText='min-height:44px;max-width:100%;white-space:normal;margin:6px 4px 6px 0';
 }
 joinList.textContent='सूची की एक MP4 बनाएँ';
 cancelList.textContent='सूची जोड़ना रोकें';
 collectionLink.download='Smart-Collection.mp4';
 collectionLink.style.cssText='color:#82e7ff;padding:12px 4px;line-height:2.8;overflow-wrap:anywhere';
 function pickControl(text){
  const label=document.createElement('label'),box=document.createElement('input');
  label.style.cssText='display:flex;align-items:center;gap:10px;min-height:44px;white-space:normal';
  box.type='checkbox';box.style.cssText='width:22px;height:22px;flex:none;margin:0';
  label.append(box,text);return [label,box];
 }
 const [pickLabel,pickMode]=pickControl('नंबर से MP4 बनाएँ या तैयार वीडियो चुनें');
 const pickSummary=document.createElement('div');
 const pickedZipList=document.createElement('div');
 pickedZipList.style.cssText='overflow-wrap:anywhere;max-width:100%';
 pickSummary.setAttribute('aria-live','polite');
 const rangeBar=document.createElement('div'),rangeNote=document.createElement('div');
 const pickAll=document.createElement('button'),pickNone=document.createElement('button'),applyRange=document.createElement('button');
 const renderRange=document.createElement('button');
 const rangeFrom=document.createElement('input'),rangeTo=document.createElement('input');
 for(const b of [pickAll,pickNone,applyRange,renderRange]){
  b.type='button';b.style.cssText='min-height:44px;margin:4px 6px 4px 0;max-width:100%;white-space:normal';
 }
 pickAll.textContent='सभी तैयार चुनें';pickNone.textContent='चयन हटाएँ';applyRange.textContent='यह क्रम चुनें';
 renderRange.textContent='बाकी MP4 बनाएँ • 720p';
 for(const input of [rangeFrom,rangeTo]){
  input.type='number';input.inputMode='numeric';input.min='1';input.step='1';
  input.style.cssText='width:5em;max-width:35%;min-height:44px;font-size:16px;margin:4px;box-sizing:border-box';
  input.setAttribute('aria-label',input===rangeFrom?'पहला वीडियो नंबर':'अंतिम वीडियो नंबर');
  input.oninput=()=>{rangeNote.textContent=''};
 }
 rangeNote.setAttribute('role','status');
 const bounds=document.createElement('div');
 bounds.append('सूची में नंबर ',rangeFrom,' से ',rangeTo,' तक ',applyRange);
 rangeBar.append(pickAll,pickNone,bounds,renderRange,rangeNote,
  'सिर्फ़ इन नंबरों के अधूरे वीडियो बनेंगे। एक वीडियो के लिए दोनों जगह वही नंबर डालें। MP4 या ZIP में शामिल करने के लिए रेंडर के बाद “यह क्रम चुनें” दबाएँ।');
 zipLabel.before(pickLabel,rangeBar,pickSummary,joinList,cancelList,collectionLink,pickedZipList);
 let collection=null,collectionCtl=null,picked=new WeakSet();
 function readyMP4(j){
  return j.done&&!j.retry&&j.parts?.length===1&&j.parts[0].blob?.size>0&&
   Number.isFinite(j.exportTarget?.total)&&j.exportTarget.total>0;
 }
 function selectReady(rows){
  if(busy||!pickMode.checked)return;
  const ready=rows.filter(readyMP4),skipped=rows.length-ready.length;
  picked=new WeakSet(ready);
  draw();
  rangeNote.textContent=skipped?skipped+' वीडियो तैयार नहीं थे, इसलिए उन्हें छोड़ दिया।':'';
 }
 pickAll.onclick=()=>selectReady(jobs);
 pickNone.onclick=()=>selectReady([]);
 function readRange(){
  if(busy||!pickMode.checked||!jobs.length)return;
  const start=Number(rangeFrom.value),end=Number(rangeTo.value);
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>jobs.length){
   rangeNote.textContent='1 से '+jobs.length+' तक के नंबर छोटे से बड़े क्रम में डालें। पिछला चयन सुरक्षित है।';
   return;
  }
  return {start,end,rows:jobs.slice(start-1,end)};
 }
 applyRange.onclick=()=>{
  const range=readRange();
  if(range)selectReady(range.rows);
 };
 renderRange.onclick=()=>{
  const range=readRange();if(!range)return;
  const {start,end,rows}=range;
  if(rows.every(j=>j.done)){
   rangeNote.textContent='इन नंबरों का रेंडर पूरा है। '+(rows.some(j=>j.retry)?'अलग भागों के लिए “MP4 फिर जोड़ें” दबाएँ।':'तैयार MP4 के लिए “यह क्रम चुनें” दबाएँ।');
   return;
  }
  return runBatch(rows,'सूची में '+(start===end?'नंबर '+start:start+' से '+end+' तक')+' • ',rangeBar);
 };
 pickMode.onchange=()=>{
  if(busy)return;
  rangeFrom.value='1';rangeTo.value=jobs.length?String(jobs.length):'';
  picked=new WeakSet(pickMode.checked?jobs.filter(readyMP4):[]);
  draw();
 };
 function selection(){
  return pickMode.checked?jobs.filter(j=>picked.has(j)&&readyMP4(j)):jobs;
 }
 function canCombine(group){
  return group.length>=2&&group.every(readyMP4);
 }
 function sameQueue(rows){
  const group=selection();
  return rows.length===group.length&&canCombine(group)&&rows.every(({job,blob},i)=>job===group[i]&&job.parts[0].blob===blob);
 }
 function drawCollection(){
  const group=selection();
  pickMode.disabled=busy;
  rangeBar.hidden=!pickMode.checked;
  rangeNote.textContent='';
  rangeFrom.max=rangeTo.max=String(Math.max(1,jobs.length));
  rangeTo.placeholder=jobs.length?String(jobs.length):'';
  for(const el of [pickAll,pickNone,rangeFrom,rangeTo,applyRange,renderRange])el.disabled=busy||!jobs.length;
  pickNone.disabled=busy||!group.length;
  pickSummary.hidden=!pickMode.checked;
  pickedZipList.replaceChildren();
  pickedZipList.hidden=!pickMode.checked||!group.length;
  if(!pickedZipList.hidden)renderZipOptions(zipItems('selected'),pickedZipList,'selected');
  if(pickMode.checked){
   const seconds=Math.round(group.reduce((s,j)=>s+j.exportTarget.total,0));
   const mib=group.reduce((s,j)=>s+j.parts[0].blob.size,0)/1048576;
   pickSummary.textContent=group.length+' / '+jobs.length+' चुने • '+seconds+' सेकंड • '+mib.toFixed(1)+' MiB। '+
    (group.length<2?'एक MP4 में जोड़ने के लिए दो तैयार वीडियो चुनें। ':'सूची के क्रम में जुड़ेंगे। ')+
    'चुने हुए वीडियो की ZIP अलग है। नीचे सभी तैयार फ़ाइलों के विकल्प मिलेंगे।';
  }
  joinList.textContent=pickMode.checked?'चुने हुए वीडियो की एक MP4 बनाएँ':'सूची की एक MP4 बनाएँ';
  if(collection&&!sameQueue(collection.rows)){
   if(!busy)status.textContent='सूची या चयन बदला है। एक MP4 फिर बनाएँ।';
   URL.revokeObjectURL(collection.url);collection=null;collectionLink.removeAttribute('href');
  }
  collectionLink.hidden=!collection;
  cancelList.hidden=!collectionCtl;cancelList.disabled=!!collectionCtl?.signal.aborted;
  joinList.disabled=busy||!!collection||!canCombine(group);
 }
 cancelList.onclick=()=>{cancelList.disabled=true;collectionCtl?.abort()};
 joinList.onclick=async()=>{
  const group=selection();
  if(busy||collection||!canCombine(group))return;
  const rows=group.map(job=>({job,blob:job.parts[0].blob}));
  const total=group.reduce((s,j)=>s+j.exportTarget.total,0);
  const expectAudio=group.some(j=>j.exportTarget.expectAudio);
  const ctl=collectionCtl=new AbortController();
  const stale=()=>ctl.signal.aborted||!sameQueue(rows);
  const tell=msg=>{status.textContent=msg};
  busy=true;draw();
  try{
   const result=await MovieTools.joinChecked(rows.map(r=>r.blob),total,expectAudio,ctl.signal,stale,tell,MovieTools.pictureCheck);
   if(stale())return;
   const url=URL.createObjectURL(result.blob);
   collection={rows,url};
   collectionLink.href=url;
   collectionLink.textContent='जुड़ी MP4 डाउनलोड करें • '+rows.length+' वीडियो • '+(result.blob.size/1048576).toFixed(1)+' MiB • MP4';
   tell('सूची के क्रम में MP4 तैयार है। टैब बंद करने से पहले डाउनलोड करें।'+(result.dark?' कुछ फ़्रेम गहरे हैं, जाँच लें।':''));
  }catch(e){
   if(!stale())tell((e.message||'सूची नहीं जुड़ी।')+' अलग MP4 और ZIP सुरक्षित हैं।');
  }finally{
   if(ctl.signal.aborted)tell('सूची जोड़ना रोका। फिर से जोड़ने के लिए वही बटन दबाएँ।');
   collectionCtl=null;busy=false;draw();
  }
 };
 function enqueue(raw,title,file,demo){
  raw=raw.trim();
  if(!raw||raw.length>36000)throw Error('1 से 36,000 अक्षर लिखें।');
  if(file&&file.size>48*1024*1024)throw Error('रिकॉर्डिंग 48 MB तक रखें।');
  const count=StoryVideo.plan(raw).length;
  if(!count)throw Error('संवाद जोड़ें।');
  jobs.push({cinema:enabled17(),raw,title:title.trim()||raw.slice(0,36),file,demo,count,ratio:el('work-size').value,bg:selected11||el('work-bg').value});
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
     if(f.size>144000)throw Error('फ़ाइल बड़ी है।');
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
 async function saveStory({raw,title,file,ratio,bg,demo,cinema=false},note,changed=()=>false){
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
   if(!buf&&StoryVideo.plan(raw).some(b=>b.rows.some(r=>r.at!=null)))throw Error('समय मिलाने के लिए रिकॉर्डिंग चुनें या समय हटाएँ।');
   if(changed())throw Error('कहानी बदली है। फिर बनाएँ।');
   const S=SVSStore,id=S.uid();
   const {doc,assets}=StoryVideo.build(raw,ratio,places11.has(bg)?"village":bg,buf,{uid:S.uid,P:SVSPuppet,R:SVSRender,A:SVSAuto,B:SVSBg,L:SVSLip,role:n=>{
 const hm=n.match(/ 3D (\d{4})$/);if(hm&&+hm[1]>=1&&+hm[1]<=2000&&window.SVSPremiumHuman?.label(+hm[1])===n)return window.SVSPremiumHuman.rigFor(+hm[1],P);
 const match=n.match(/ (\d{4})$/);
 if(match&&+match[1]>=1&&+match[1]<=4000){
 const c=StoryVideo.village(+match[1],C,P);if(c.label===n)return c
 if(royalID(+match[1])&&n===c.name+' चल '+c.code){delete c.rig.acc.royalArt;return c}
 }
 const tag11=n.match(/ (चल|अभिवादन|समझाना)$/),idx=names9.indexOf(tag11?n.slice(0,-tag11[0].length):n);if(idx>=0)return actor9(idx,tag11?({'चल':'walk','अभिवादन':'wave','समझाना':'explain'})[tag11[1]]:'art');
 if(cinema&&!demo){
  const alias=new Map([['पति',0],['पत्नी',2],['दूधवाली',2],['मुखिया',1],['बाबा',12],['दादा',12],['बेटा',10],['बेटी',11],['सेठ',8],['मास्टर',7],['अम्मा',13]]);
  if(alias.has(n))return actor9(alias.get(n));
 }
 return C.roleByName(n)
}});
   if(demo&&!file&&raw.trim()===royalDemo)stageRoyal(doc,SVSRender,SVSMotion);
   note.textContent='सीन और पात्र तैयार हो रहे हैं…';
   if(cinema&&!demo&&ratio==="16:9")stage17(doc,bg,S,!!file);
   await install11(bg,doc,assets,S);await Promise.all(doc.cast.map(c=>c.rig?.acc?.premium3dId?window.SVSPremiumHuman.load(+c.rig.acc.premium3dId):ready9(c.rig)));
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
  if(raw.length>36000){note.textContent='36,000 अक्षरों तक का हिस्सा चुनें।';return}
  if(exportNow&&!file&&!useDemo()&&!confirm('आवाज़ नहीं चुनी गई। केवल कैप्शन के साथ वीडियो बनाएँ?'))return;
  busy=true;draw();buttons.forEach(b=>b.disabled=true);
  try{
   const id=await saveStory({raw,title,file,ratio,bg,cinema:enabled17(),demo:useDemo()},note,()=>route!==location.hash||input.value.trim()!==raw||audio.files[0]!==file);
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
