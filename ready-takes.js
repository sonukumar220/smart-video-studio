// Pre-recorded Hindi story templates. Only load the bundled, same-origin assets.
(function(root){
  const sourceNames=new Set(['lotus-pond-4k.webp','palace-king.webp','palace-boy.webp','palace-girl.webp','story-yard.jpg','palace-theme.mp3']);
  // Decode the existing bundled dialogue locally. Keep voice measurements on device.
  async function analyzeClip(blob,id){
    const Offline=root.OfflineAudioContext||root.webkitOfflineAudioContext;
    if(!Offline||!root.SVSLip?.detail)return null;
    const ctx=new Offline(1,1,24000);
    return root.SVSLip.detail(await ctx.decodeAudioData(await blob.arrayBuffer()),id);
  }
  // Reuse the existing Kesar blocking. Stage the goat's walk, reaction and over-the-shoulder cuts.
  // Camera and limb coordinates only. The template's dialogue and cues are unchanged.
  function stageMoti(base){
    const a={...base,cam:{...base.cam},joints:{...base.joints}};
    a.keys=[{t:0,x:.184,y:.797,s:.675,curve:'smooth'},{t:2.03,x:.373,y:.797,s:.675}];
    a.angles=[ [0,73],[1.88,73],[2.47,19],[4.06,25],[4.7,16],[5.85,22],[6.6,55],[10.85,51],[11.4,63] ].map(([t,yaw])=>({t,yaw}));
    a.cam.keys=[[0,.395,.561,1.31],[2.08,.426,.553,1.30],[2.12,.345,.46,2.05],[6.08,.352,.46,2.08],[6.12,.732,.528,2.13],[10.66,.742,.528,2.16],[10.7,.799,.49,2.11],[13.54,.815,.49,2.17],[13.58,.52,.492,1.01],[15,.5,.5,1]].map(([t,x,y,s])=>({t,x,y,s,curve:'smooth'}));
    for(const [k,points] of Object.entries({
     Lreach:[[0,0],[2,0],[2.74,32],[3.5,27],[4.2,9],[4.7,25],[5.42,19],[6.49,1]],
     Lwrist:[[0,0],[2,0],[2.67,26],[3.6,22],[4.22,-5],[4.78,31],[5.36,23],[6.3,0]],
     Ltwist:[[0,0],[2,0],[2.7,-56],[3.5,-43],[4.22,4],[4.7,-60],[5.6,-48],[6.6,0]],
     Lear:[[0,1],[2,4],[2.42,-8],[3.13,4],[4.5,-14],[5.57,3],[6.63,5],[9,-5],[11,3]],Rear:[[0,-2],[2,2],[2.5,-9],[3.36,1],[4.73,-6],[5.1,-13],[6.2,2]],
     Rflop:[[0,0],[2.41,7],[3.05,-6],[4,2],[4.56,11],[5.34,0],[6.4,3]],
     gaze:[[0,22],[1.82,25],[2.19,-25],[2.47,-18],[2.65,27],[4,18],[4.52,42],[5.4,33],[6.43,56],[10.63,41],[11.4,66]]
    }))a.joints[k]=points.map(([t,v])=>({t,v}));
    return a;
  }
  async function build(pack,key,S,fetchAsset,report=()=>{},acting=null,analyze=analyzeClip){
    if(pack.version!==1||!['compact','full','pond','chiku','phool','kesar','moti','duo','walk'].includes(key))throw Error('कहानी का सही संस्करण नहीं मिला।');
    const walk=key==='walk',duo=walk||key==='duo',goat=duo||key==='moti',staged=key==='phool'||key==='kesar'||goat;
    const doc=JSON.parse(JSON.stringify(pack[staged?'chiku':key])),scene=doc.scenes[0];
    if(goat&&acting)acting=stageMoti(acting);
    if(staged){
      const actor=scene.layers.find(l=>l.kind==='char'&&l.castId===acting?.castId);
      if(!actor||acting.version!==1||scene.dur!==15||!acting.joints)
        throw Error('चीकू और मूवमेंट का संस्करण मेल नहीं खाता।');
      function track(list){
        if(!Array.isArray(list)||!list.length||list.some((p,i)=>!Number.isFinite(p.t)||p.t<0||p.t>scene.dur||(i&&p.t<list[i-1].t)))
          throw Error('मूवमेंट का समय गलत है।');
        return list.map(p=>({...p}));
      }
      scene.name='फूल का सच';
      scene.cam={...acting.cam,keys:track(acting.cam?.keys)};
      for(const k of ['keys','angles','cues'])actor[k]=track(acting[k]);
      actor.joints=Object.fromEntries(Object.entries(acting.joints).map(([k,v])=>[k,track(v)]));
      if(key==='kesar'||goat){
        const cast=doc.cast.find(c=>c.id===actor.castId);
        if(cast?.rig?.preset!=='chiku_v1')throw Error('कहानी का संस्करण बदल गया है।');
        scene.name=goat?'मोती का सवाल':'केसर और जादुई बीज';
        cast.rig.preset=goat?'moti_v1':'kesar_v1';
        actor.name=cast.name=goat?'मोती बकरा':'केसर लाल पांडा';
        for(const line of scene.lines)if(line.castId===cast.id)line.speaker=cast.name;
        actor.grips={R:'flower'};
        if(duo){
          const tara=doc.cast.find(c=>c.name==='तारा');
          const friend=scene.layers.find(l=>l.kind==='char'&&l.castId===tara?.id);
          if(!friend||!tara)throw Error('तारा नहीं मिली।');
          scene.name='शेरू और तारा';
          cast.rig.preset='sheru_v1';
          actor.name=cast.name='शेरू शेर';
          delete tara.assetId;
          tara.rig={...cast.rig,preset:'tara_v1'};
          friend.name=tara.name='तारा चुहिया';
          friend.keys=[{t:0,x:.858,y:.789,s:.561}];
          friend.angles=[[0,-49],[6,-47],[8.9,-58],[9.4,-39],[10.73,-48],[11.21,-19],[12.37,-33],[13.38,-11],[14.7,-38]].map(([t,yaw])=>({t,yaw}));
          friend.joints={};
          for(const [joint,track] of Object.entries({
            Rarm:[[0,5],[10.7,4],[11.34,58],[11.86,34],[12.55,51],[13.57,33],[14.81,7]],
            Rbend:[[0,4],[10.67,7],[11.38,51],[11.96,38],[12.59,52],[14.7,9]],
            Rtwist:[[0,0],[10.6,0],[11.3,-47],[12.7,-21],[14.7,0]],
            headPitch:[[0,0],[8.93,1],[9.35,10],[9.7,1],[11.36,-6],[11.68,7],[12,0],[13.2,-6],[14.55,5],[15,0]],
            tilt:[[0,1],[6.5,4],[8,-8],[10,4],[11,0],[11.6,6],[13.4,-7],[14.7,0]],
            browLift:[[0,0],[8.8,0],[9.1,2],[10.4,0],[11.3,2],[12,0],[13.4,1],[14.6,0]],
            Lear:[[0,0],[8.5,2],[9.25,-12],[10.77,-3],[11.32,9],[11.94,0],[14.8,3]],
            Rear:[[0,0],[8.5,0],[9.43,-9],[10.89,-2],[11.46,8],[12.1,0],[14.8,-3]]
          }))friend.joints[joint]=track.map(([t,v])=>({t,v}));
          friend.cues=[{t:6.4,action:'idle',expr:'surprised'},{t:10.73,action:'talk',expr:'happy'},{t:14.72,action:'idle',expr:'happy'}];
          for(const l of scene.lines)if(l.castId===cast.id||l.castId===tara.id)l.speaker=l.castId===cast.id?cast.name:tara.name;
          for(const k of scene.cam.keys){
            if(k.t>=2.12&&k.t<=6.08){k.s=1.94;k.x=.321;k.y=.451}
            if(k.t>=10.7&&k.t<=13.54){k.x=.794;k.s=2.37;k.y=.51}
          }
          if(walk){
            scene.name='फूल लेकर आया शेरू';
            // Clip-local estimates from this take, in hundredths of a second.
            const timing=[
              [[22,61,'ACC'],[63,101,'EE'],[101,137,'AC'],[145,182,'FAD'],[183,213,'CC'],[218,241,'C'],[359,393,'FC'],[395,428,'AF'],[433,468,'CC'],[471,513,'CD']],
              [[19,50,'AFC'],[50,81,'ADG'],[88,104,'H'],[104,128,'E'],[141,173,'DD'],[278,315,'ACC'],[315,347,'AC'],[347,381,'AHH'],[382,408,'CD'],[413,431,'D']],
              [[35,73,'HE'],[109,124,'HA'],[124,142,'C'],[147,182,'AF'],[189,202,'C'],[202,267,'CAD'],[267,292,'HA'],[292,326,'EE'],[329,375,'HCC']]
            ];
            const scripts=['मैंने दोनों बीज उबाल दिए थे। उनसे फूल कैसे खिलता?','मुझे माफ़ कर दो, तारा। मैंने बीज बदल दिया था।','चलो, अब इस फूल की देखभाल हम दोनों करेंगे।'];
            scene.lines.forEach((line,i)=>{
              if(!line.audioId||line.text!==scripts[i]||!timing[i])return;
              const words=line.text.split(/\s+/u);
              const rows=timing[i].map(([a,b,shapes],j)=>({t:a/100,d:(b-a)/100,w:words[j],shapes}));
              line.words=rows.map(({w,t,d})=>({w,t,d}));
              line.wordSync={id:line.audioId,text:line.text,rows};
            });
            actor.stepStyle='normal';
            // Let Tara consider the apology before smiling on the second phrase.
            friend.cues[1].expr='thinking';
            friend.cues.splice(1,0,{t:8.95,action:'idle',expr:'thinking'});
            actor.stepSync=true;
            actor.keys=[0,.125,.875,1].map((f,i)=>({t:[0,.406,1.624,2.03][i],x:.295+.108*f,y:.812,s:.675}));
            actor.angles[0].yaw=actor.angles[1].yaw=76;
            actor.angles[1].t=2.03;
            // Counter-swing the empty arm, keeping the flower near the chest.
            for(const [key,values] of Object.entries({
              Lreach:[0,-17,20,-20,17,0],
              Lbend:[10,15,25,15,23,12],
              Rreach:[11,17,9,18,10,12],
              Rbend:[49,52,45,51,46,49],
              Rwrist:[0,-4,4,-4,3,0],
              headPitch:[2,0,3,0,2,0],
              tilt:[0,2,-1,2,-1,0]
            })){
              const rest=actor.joints[key].filter(k=>k.t>2.03);
              actor.joints[key]=values.map((v,i)=>({t:i*2.03/5,v})).concat(rest);
            }
            actor.joints.turn=[{t:0,v:2},{t:1.72,v:-2},{t:2.03,v:0},{t:2.53,v:4},{t:4.2,v:-3},{t:5.81,v:4},{t:6.42,v:1},{t:11,v:-3},{t:14.6,v:2}];
            const [a,b]=scene.cam.keys;
            Object.assign(a,{x:.376,y:.605,s:1.43});
            Object.assign(b,{x:.445,y:.605,s:1.43});
            // A look toward the speaker precedes the reply.
            friend.joints.gaze=[[0,-30],[6,-35],[6.36,4],[7.1,-6],[9.1,8],[9.36,-12],[10.42,4],[10.72,-26],[12.46,-8],[13.1,-26],[14.75,-12]].map(([t,v])=>({t,v}));
          }
        }

      }
    }
    const ids=new Set([...doc.cast.map(c=>c.assetId),scene.music?.assetId,...scene.layers.map(l=>l.assetId).filter(Boolean),...scene.lines.map(l=>l.audioId)].filter(Boolean));
    const assets=new Map(),change=new Map();
    for(const id of ids){
      const a=pack.assets[id];
      if(!a)throw Error('मीडिया नहीं मिला।');
      let blob;
      if(a.type==='audio/mpeg'&&a.data){
        const raw=atob(a.data);
        blob=new Blob([Uint8Array.from(raw,x=>x.charCodeAt(0))],{type:a.type});
      }else{
        if(!sourceNames.has(a.name))throw Error('फ़ाइल का नाम गलत है।');
        blob=await fetchAsset(a.name);
      }
      if(!blob.size)throw Error('रिक्त फ़ाइल मिली।');
      const fresh='a_'+S.uid();
      change.set(id,fresh);
      assets.set(fresh,{name:a.name,blob,type:blob.type,kind:a.type.startsWith('audio/')?'audio':'image',at:Date.now()});
      report(assets.size,ids.size);
    }
    const copy=JSON.parse(JSON.stringify(doc),(_,value)=>typeof value==='string'&&change.has(value)?change.get(value):value);
    if(goat){
      const sc=copy.scenes[0];
      for(const line of sc.lines){
        const speaker=sc.layers.find(l=>l.castId===line.castId);
        if(!speaker||!line.audioId)continue;
        try{
          const detail=await analyze(assets.get(line.audioId).blob,line.audioId);
          if(detail?.id===line.audioId&&detail.data?.length){
            line.lipDetail=detail;
            speaker.lipOffset=-30;
          }
        }catch(e){
          // Keep the template visemes on devices without MP3 decoding.
          console.warn('होंठों के लिए पहले से मौजूद टाइमिंग इस्तेमाल होगी।');
        }
      }
    }
    return {doc:copy,assets};
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={build};return}
  const el=document.getElementById('ready-takes'),status=document.getElementById('take-status');
  if(!el)return;
  const buttons=el.querySelectorAll('[data-take]');
  async function get(name){
    const response=await fetch(name);
    if(!response.ok)throw Error('फ़ाइल नहीं खुली। इंटरनेट जाँचकर दोबारा कोशिश करें।');
    return response;
  }
  for(const button of buttons)button.onclick=async()=>{
    const S=root.SVSStore,key=button.dataset.take;
    const title=key==='walk'?'फूल लेकर आया शेरू · 15 सेकंड':key==='duo'?'शेरू और तारा · 15 सेकंड':key==='moti'?'मोती का सवाल · 15 सेकंड':key==='kesar'?'केसर और जादुई बीज · 15 सेकंड':key==='phool'?'फूल का सच · 15 सेकंड':key==='chiku'?'चीकू और बीज का राज़ · 15 सेकंड':key==='pond'?'तालाब पर सच की जीत · 15 सेकंड':key==='compact'?'सच की जीत · 15 सेकंड':'खाली गमले का इनाम · पूरा अभिनय';
    buttons.forEach(b=>b.disabled=true);
    status.textContent='तैयार कहानी खुल रही है…';
    const start=location.hash;
    try{
      if(key==='walk'||key==='duo')await Promise.all(['tara_v1','sheru_v1'].map(k=>root.SVSKesar.load(k)));
      else if(key==='kesar'||key==='moti')await root.SVSKesar.load(key+'_v1');
      const pack=await (await get((key==='chiku'||key==='phool'||key==='kesar'||key==='moti'||key==='duo'||key==='walk')?'chiku-take-v1.json':key==='pond'?'pond-take-v1.json':'story-takes-v1.json')).json();
      const acting=(key==='walk'||key==='duo'||key==='moti'||key==='kesar')?await (await get('kesar-acting-v1.json')).json():key==='phool'?await (await get('v25-acting.json')).json():null;
      const {doc,assets}=await build(pack,key,S,async name=>(await get(name)).blob(),
        (done,total)=>status.textContent='चित्र और आवाज़ · '+done+' / '+total,acting);
      if(location.hash!==start){status.textContent='कहानी खोलने के लिए फिर चुनें।';return}
      const id=S.uid();
      await S.installSample(id,doc,assets);
      putP({id,title,type:'cartoon',charStyle:'volume',ratio:doc.ratio,minutes:doc.scenes[0].dur/60,idea:'',status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
      status.textContent='कॉपी सहेज ली गई है।';
      if(location.hash===start)go('p/'+id+'/editor');
    }catch(e){
      status.textContent=e.name==='QuotaExceededError'?'फ़ोन में जगह कम है। कुछ जगह खाली करके फिर कोशिश करें।':'कहानी नहीं खुली। '+e.message;
    }finally{buttons.forEach(b=>b.disabled=false)}
  };
})(globalThis);
