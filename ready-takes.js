// Pre-recorded Hindi story templates. Only load the bundled, same-origin assets.
(function(root){
  const sourceNames=new Set(['lotus-pond-4k.webp','palace-king.webp','palace-boy.webp','palace-girl.webp','story-yard.jpg','palace-theme.mp3']);
  async function build(pack,key,S,fetchAsset,report=()=>{},acting=null){
    if(pack.version!==1||!['compact','full','pond','chiku','phool','kesar'].includes(key))throw Error('कहानी का सही संस्करण नहीं मिला।');
    const staged=key==='phool'||key==='kesar';
    const doc=JSON.parse(JSON.stringify(pack[staged?'chiku':key])),scene=doc.scenes[0];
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
      if(key==='kesar'){
        const cast=doc.cast.find(c=>c.id===actor.castId);
        if(cast?.rig?.preset!=='chiku_v1')throw Error('कहानी का संस्करण बदल गया है।');
        scene.name='केसर और जादुई बीज';
        cast.rig.preset='kesar_v1';
        actor.name=cast.name='केसर लाल पांडा';
        for(const line of scene.lines)if(line.castId===cast.id)line.speaker=cast.name;
        actor.grips={R:'flower'};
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
    const title=key==='kesar'?'केसर और जादुई बीज · 15 सेकंड':key==='phool'?'फूल का सच · 15 सेकंड':key==='chiku'?'चीकू और बीज का राज़ · 15 सेकंड':key==='pond'?'तालाब पर सच की जीत · 15 सेकंड':key==='compact'?'सच की जीत · 15 सेकंड':'खाली गमले का इनाम · पूरा अभिनय';
    buttons.forEach(b=>b.disabled=true);
    status.textContent='तैयार कहानी खुल रही है…';
    const start=location.hash;
    try{
      if(key==='kesar')await root.SVSKesar.load();
      const pack=await (await get((key==='chiku'||key==='phool'||key==='kesar')?'chiku-take-v1.json':key==='pond'?'pond-take-v1.json':'story-takes-v1.json')).json();
      const acting=key==='kesar'?await (await get('kesar-acting-v1.json')).json():key==='phool'?await (await get('v25-acting.json')).json():null;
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
