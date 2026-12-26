// Studio collection. Catalog entries resolve to ordinary project layers. No network required.
(function(root){
  const node=typeof module!=='undefined' && module.exports;
  const P=node?require('./puppet.js'):root.SVSPuppet;
  const B=node?require('./bg.js'):root.SVSBg;
  const PR=node?require('./props.js'):root.SVSProps;
  const groups=['परिवार','गाँव','पौराणिक','रहस्य और हॉरर','शहर और स्कूल'];
  const roles=[
    ['माँ','mother maa','mahila','saree','nod','happy'],
    ['पिता','father papa','masterji','shirt_pant','explain','neutral'],
    ['बेटी','daughter beti','ladki','frock','wave','happy'],
    ['बेटा','son beta','ladka','shirt_pant','cheer','happy'],
    ['दादी','grandma dadi','dadi','saree','talk','happy'],
    ['किसान','farmer kisan','kisan','kurta_dhoti','idle','neutral'],
    ['सब्ज़ीवाली','vegetable vendor sabzi','mahila','salwar','wave','happy'],
    ['दुकानदार','shopkeeper dukandar','dukandar','kurta_pajama','talk','neutral'],
    ['मुखिया','village head mukhiya','dada','kurta_pajama','nod','neutral'],
    ['बहू','bahu bride','mahila','saree','namaste','happy'],
    ['राजा','king raja','kisan','kurta_dhoti','point','neutral'],
    ['रानी','queen rani','mahila','saree','wave','happy'],
    ['राजकुमार','prince rajkumar','masterji','kurta_pajama','namaste','neutral'],
    ['राजकुमारी','princess rajkumari','mahila','salwar','dance','happy'],
    ['ऋषि','sage rishi','dada','kurta_dhoti','bow','neutral'],
    ['चुड़ैल','witch chudail','chudail','saree','laugh','angry'],
    ['तांत्रिक','mystic tantrik','dada','kurta_dhoti','point','angry'],
    ['जासूस','detective jasoos','masterji','shirt_pant','think','neutral'],
    ['रहस्यमयी महिला','mystery lady','mahila','saree','sneak','neutral'],
    ['चौकीदार','guard chowkidar','kisan','shirt_pant','stop','scared'],
    ['शिक्षिका','teacher madam','mahila','salwar','explain','happy'],
    ['छात्र','student boy','ladka','school','wave','happy'],
    ['छात्रा','student girl','ladki','school','nod','happy'],
    ['पत्रकार','reporter patrakar','masterji','shirt_pant','talk','neutral'],
    ['दादा','grandfather dada','dada','kurta_pajama','think','neutral']
  ];
  const colors=[
    ['#962a43','#f9c34b','#f9e5b7'],['#216b6a','#f3d272','#26384f'],
    ['#5540a0','#f6957b','#f6dbc6'],['#f18b2c','#7e242d','#fff1bb'],
    ['#2c507e','#f0c47a','#a9cdd9'],['#ba376d','#5c173a','#ebb4b6'],
    ['#446c3b','#ecc38b','#ecd7b8'],['#713e56','#d4a658','#e9c7a3']
  ];
  const tones=['लाल','फ़िरोज़ी','बैंगनी','नारंगी','नीला','गुलाबी','हरा','जामुनी'];
  const air=['साफ़','बारिश','बर्फ़','पंखुड़ियाँ','जुगनू'];
  const frame=['पूरा दृश्य','बायाँ हिस्सा','बीच का हिस्सा','दायाँ हिस्सा'];
  const moods={
    'मिलनसार':['wave','happy'],'शांत':['idle','neutral'],'विचारशील':['think','neutral'],
    'खुशमिज़ाज':['laugh','happy'],'गुस्सैल':['point','angry'],'डरपोक':['scared','scared'],
    'विनम्र':['namaste','happy'],'जिज्ञासु':['nod','surprised'],'उदास':['cry','sad'],'उत्साही':['cheer','happy']
  };
  function human(index){
    const r=Math.floor(index/40),n=index%40,v=Math.floor(n/8),j=n%8;
    const [name,,base,outfit,action,expr]=roles[r], rig=P.fromPreset(base);
    const [top,accent,bottom]=colors[j];
    rig.outfit={style:outfit,top,accent,bottom:['saree','frock'].includes(outfit)?top:bottom};
    rig.skin=P.SKIN[(v+2*r)%P.SKIN.length];
    rig.head=.94+.038*v;rig.wide=.9+.05*((v+2*r)%5);rig.waist=.91+.05*((r+v)%5);
    rig.hair.style=(rig.fem?['bun','braid','long','twotails','side']:['side','short','spiky','bald','short'])[v];
    if (rig.body==='elder') rig.hair.style=rig.fem?['bun','braid'][v%2]:['bald','short'][v%2];
    rig.acc.glasses=v===3 || r===17 || r===20 || (r===1 && v%2===0);
    if (!rig.fem && rig.body!=='child') rig.acc.mustache=rig.body==='elder'?'white':(['thin','thick','', 'thin','thick'][v]);
    if (r===5 || r===8) rig.acc.turban=accent; else delete rig.acc.turban;
    if (r>=10 && r<=13) {rig.acc.crown=r<12?'gold':'silver';rig.acc.tilak=true;rig.acc.earrings=true;rig.acc.glasses=false}
    if ([14,16].includes(r)) {rig.acc.beard=true;rig.acc.tilak=true;rig.acc.stick=true;rig.acc.glasses=false}
    if (r===19) rig.acc.stick=true;
    if (r===15) {rig.hair.style='long';rig.horror=true}
    rig.voice=P.defaultVoice(rig);
    return {name,rig,action,expr};
  }
  function roleByName(name){
    const i=roles.findIndex(row=>row[0]===name);
    return i<0?null:human(i*40+(i*11+3)%40);
  }
  const actors=roles.flatMap(([name,en],i)=>Array.from({length:40},(_,n)=>({
    id:'p'+(i*40+n),group:groups[Math.floor(i/5)],name,
    info:tones[n%8]+' · '+String(n+1).padStart(2,'0'),en,role:i,variant:n
  })));
  // Interleave roles so the first screen presents a varied cast.
  actors.sort((a,b)=>(a.variant+7*a.role)%40-(b.variant+7*b.role)%40||a.role-b.role);
  const animals=Object.entries(P.PRESETS).filter(([,r])=>r.kind!=='human' && r.kind!=='ghost')
    .map(([key,r])=>({id:'a'+key,key,name:r.label.replace(/^[^ऀ-ॿa-z]+/i,'').trim(),info:'पशु-पक्षी',en:key}));
  const props=PR.keys().map(key=>({id:'o'+key,key,name:PR.LIB[key].hi,en:key+' '+PR.LIB[key].en,info:PR.CATS[PR.LIB[key].cat],group:PR.CATS[PR.LIB[key].cat]}));
  const places=Object.entries(B.KINDS).map(([key,label])=>({id:'b'+key,key,name:label.replace(/^[^ऀ-ॿa-z]+/i,'').trim(),en:key,group:B.CATS[B.CAT_OF[key]]}));
  const bgId=(base,f,a)=>+f||+a?[base,+f,+a].join('~'):base;
  function actor(item){
    if(item.role!=null) return human(item.role*40+item.variant);
    const rig=P.fromPreset(item.key);rig.voice=P.defaultVoice(rig);
    return {name:item.name,rig,action:'idle',expr:'neutral'};
  }
  const sheets={actors,animals,props,places};
  const examples={
    'पौराणिक': ['heavens','राजा: ऋषिवर, यह कमल किसके लिए है?\nऋषि: जो अपना राजमुकुट त्याग सके, उसी के लिए।\n\nकिले के द्वार पर एक कलश रखा था।\nरानी: पहले इस नगर के प्यासे लोगों को पानी मिलेगा।'],
    'पारिवारिक': ['desi_kitchen','माँ: बेटा, थाली में एक ही आम क्यों है?\nबेटा: दूसरा दादी के लिए रखा है।\n\nदादी: अरे, तुम दोनों भी आओ।\nमाँ: चलो, मिलकर खाते हैं।'],
    'हॉरर': ['cavern','चौकीदार: गुफा के अंदर यह मशाल किसने जलाई?\nजासूस: रुको, यहाँ चाबी पड़ी है।\n\nपुरानी हवेली से किसी की हँसी सुनाई दी।\nचुड़ैल: इतनी जल्दी लौट जाओगे?'],
    'पशु कथा': ['forest','खरगोश: कबूतर भाई, ये गाजर कहाँ मिली?\nकबूतर: नदी के पास।\n\nजंगल में एक हाथी आया।\nहाथी: चलो, सबके लिए फल लाते हैं।'],
    'स्कूल': ['b_classroom','शिक्षिका: आज हम फल और सब्ज़ी पहचानेंगे।\nछात्र: यह सेब है।\nछात्रा: और यह गाजर है।']
  };
  const api={sheets,air,frame,moods,groups,roles,actor,human,bgId,roleByName,examples};
  if(node)module.exports=api;else root.SVSCollection=api;
})(this);
