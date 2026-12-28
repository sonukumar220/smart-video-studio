(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const B=node?require('./bg'):root.SVSBg,P=node?require('./puppet'):root.SVSPuppet,O=node?require('./props'):root.SVSProps;
 if(node)require('./bgmore');
 const vessels=node?require('./premium-vessels'):root.SVSVessels;
 const royal=node?require('./premium-royal'):root.SVSRoyal;
 const farm=node?require('./premium-farm'):root.SVSFarm;
 const school=node?require('./premium-school'):root.SVSSchool;
 const harvest=node?require('./premium-harvest'):root.SVSHarvest;
 const items=[],rigs={sheru_v1:'शेरू शेर',tara_v1:'तारा चुहिया',kesar_v1:'केसर',moti_v1:'मोती खरगोश',golu_v1:'गोलू हाथी',deepu_v1:'दीपू जुगनू',chiku_v1:'चीकू'};
 function add(group,id,name,search=''){items.push({group,id,name,search:[id,name,search].join(' ').toLowerCase()})}
 for(const [k,n] of Object.entries(rigs))add('rig',k,n);
 for(const [k,n] of Object.entries(B.KINDS))if(typeof B.SCENES[k]==='function')add('bg',k,n);
 for(const [k,v] of Object.entries(P.PRESETS))add(v.kind==='human'?'person':'animal',k,v.label);
 for(const [k,v] of Object.entries(O.LIB))add('prop',k,v.hi,v.en);
 for(const entry of vessels?.entries||[])items.push({...entry,group:'vessel',search:(entry.name+' '+entry.search+' बर्तन 4k').toLowerCase()});
 for(const entry of harvest?.entries||[])items.push({...entry,group:'harvest',search:(entry.name+' '+entry.search+' फल सब्जी 4k').toLowerCase()});
 for(const entry of school?.entries||[])items.push({...entry,group:'school',search:(entry.name+' '+entry.search+' स्कूल पढ़ाई school 4k').toLowerCase()});
 for(const entry of farm?.entries||[])items.push({...entry,group:'farm',search:(entry.name+' '+entry.search+' खेती बागवानी farm 4k').toLowerCase()});
 for(const entry of royal?.entries||[])items.push({...entry,group:'royal',search:(entry.name+' '+entry.search+' राजमहल पौराणिक royal 4k').toLowerCase()});
 function paint(c,a,x,y,h){
  if(a.group==='prop')return O.draw(c,a.id,x,y,h,{shadow:false,anim:'none',lw:1.4});
  const rig=a.group==='rig',spec=rig?P.normalize({body:'child',kind:'human',preset:a.id,style:'volume'}):P.fromPreset(a.id);
  P.draw(c,spec,{x,y,h,style:rig?'volume':'25d',expr:'happy',blink:1,noShadow:true,lt:.6,action:'idle',yaw:18});
 }
 // The small pass measures only bounds. The output is drawn from source geometry.
 const fits=new Map();
 function bounds(a,make){
  if(a.group==="vessel")return vessels.shape(a.code);
  if(a.group==='royal'||a.group==='farm'||a.group==='school'||a.group==='harvest')return {w:a.rect[2],h:a.rect[3]};
  if(fits.has(a))return fits.get(a);
  const probe=make(512,512),c=probe.getContext('2d');
  let size=112;
  for(let pass=0;pass<4;pass++){
   c.clearRect(0,0,512,512);paint(c,a,256,340,size);
   const px=c.getImageData(0,0,512,512).data;
   let l=512,t=512,r=-1,b=-1;
   for(let i=3;i<px.length;i+=4)if(px[i]>3){
    const x=(i>>2)%512,y=i>>11;
    if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;
   }
   if(r<0)throw Error('चित्र खाली है');
   if(l<2||r>509||t<2||b>509){size*=.6;continue}
   const box={w:(r-l+1)/size,h:(b-t+1)/size,x:((l+r+1)/2-256)/size,y:((t+b+1)/2-340)/size};
   fits.set(a,box);probe.width=1;probe.height=1;return box;
  }
  throw Error('चित्र का किनारा जाँचें');
 }
 function draw(a,canvas,make){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
  if(a.group==='vessel')return vessels.draw(canvas,a.code);
  if(a.group==='royal')return royal.draw(canvas,a.code);
  if(a.group==='farm')return farm.draw(canvas,a.code);
  if(a.group==='school')return school.draw(canvas,a.code);
  if(a.group==='harvest')return harvest.draw(canvas,a.code);
  if(a.group==='bg'){B.draw(c,a.id,w,h,1);return}
  const f=bounds(a,make),s=.87*Math.min(w/f.w,h/f.h);
  paint(c,a,w/2-f.x*s,h/2-f.y*s,s);
 }
 const api={items,draw,bounds};
 if(node)module.exports=api;else root.NativeArt=api;
})(this);
