// Studio collection. Catalog entries resolve to ordinary project layers. No network required.
(function(root){
  const node=typeof module!=='undefined' && module.exports;
  const P=node?require('./puppet.js'):root.SVSPuppet;
  const B=node?require('./bg.js'):root.SVSBg;
  const PR=node?require('./props.js'):root.SVSProps;
  const groups=['परिवार','गाँव','पौराणिक','रहस्य और हॉरर','शहर और स्कूल','राजदरबार','आश्रम','कारीगर','जनसेवा','कला मंच','बाल कथा','रिश्तेदार','रहस्य लोक','खेल','बाज़ार','देवलोक','राज्य रक्षा','प्रेत लोक','अभियान','लोक कला','दिव्य और राजसी','हॉरर और रहस्य','कल्पना और विज्ञान'];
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
    ['दादा','grandfather dada','dada','kurta_pajama','think','neutral'],
    ['महाराजा', 'emperor', 'dada', 'kurta_pajama', 'namaste', 'neutral'],
    ['महारानी', 'empress', 'mahila', 'saree', 'nod', 'happy'],
    ['सेनापति', 'general', 'kisan', 'kurta_dhoti', 'point', 'neutral'],
    ['राजमाता', 'matriarch', 'dadi', 'saree', 'explain', 'happy'],
    ['मंत्री', 'minister', 'masterji', 'kurta_pajama', 'think', 'neutral'],
    ['वैद्य', 'healer', 'dada', 'kurta_dhoti', 'talk', 'happy'],
    ['साध्वी', 'nun', 'dadi', 'saree', 'namaste', 'neutral'],
    ['तपस्वी', 'hermit', 'dada', 'kurta_dhoti', 'bow', 'happy'],
    ['पुरोहित', 'priest', 'masterji', 'kurta_dhoti', 'nod', 'neutral'],
    ['गुरुमाता', 'guru', 'dadi', 'saree', 'explain', 'happy'],
    ['माली', 'gardener', 'kisan', 'kurta_dhoti', 'wave', 'neutral'],
    ['दूधवाली', 'milkmaid', 'mahila', 'salwar', 'nod', 'happy'],
    ['कुम्हार', 'potter', 'kisan', 'kurta_dhoti', 'talk', 'neutral'],
    ['बुनकर', 'weaver', 'mahila', 'saree', 'think', 'happy'],
    ['लोहार', 'smith', 'kisan', 'shirt_pant', 'stop', 'neutral'],
    ['डॉक्टर', 'doctor', 'masterji', 'shirt_pant', 'explain', 'happy'],
    ['नर्स', 'nurse', 'mahila', 'salwar', 'wave', 'neutral'],
    ['पुलिसवाला', 'police', 'kisan', 'shirt_pant', 'stop', 'happy'],
    ['डाकिया', 'postman', 'dukandar', 'shirt_pant', 'wave', 'neutral'],
    ['इंजीनियर', 'engineer', 'mahila', 'shirt_pant', 'point', 'happy'],
    ['गायिका', 'singer', 'mahila', 'saree', 'talk', 'neutral'],
    ['नर्तकी', 'dancer', 'mahila', 'salwar', 'dance', 'happy'],
    ['कवि', 'poet', 'dada', 'kurta_pajama', 'explain', 'neutral'],
    ['जादूगर', 'magician', 'masterji', 'kurta_pajama', 'cheer', 'happy'],
    ['कलाकार', 'artist', 'mahila', 'salwar', 'wave', 'neutral'],
    ['नन्हा राजकुमार', 'prince', 'ladka', 'kurta_pajama', 'wave', 'happy'],
    ['नन्ही राजकुमारी', 'princess', 'ladki', 'frock', 'cheer', 'neutral'],
    ['बाल वैज्ञानिक', 'scientist', 'ladki', 'school', 'think', 'happy'],
    ['शरारती बालक', 'prankster', 'ladka', 'shirt_pant', 'laugh', 'neutral'],
    ['नन्ही परी', 'fairy', 'ladki', 'frock', 'dance', 'happy'],
    ['नानी', 'nani', 'dadi', 'saree', 'nod', 'neutral'],
    ['नाना', 'nana', 'dada', 'kurta_pajama', 'laugh', 'happy'],
    ['मौसी', 'aunt', 'mahila', 'salwar', 'talk', 'neutral'],
    ['मामा', 'uncle', 'dukandar', 'shirt_pant', 'wave', 'happy'],
    ['भाभी', 'bhabhi', 'mahila', 'saree', 'namaste', 'neutral'],
    ['डाकू', 'bandit', 'kisan', 'kurta_dhoti', 'point', 'angry'],
    ['जादूगरनी', 'sorceress', 'chudail', 'saree', 'laugh', 'angry'],
    ['वनरक्षक', 'ranger', 'masterji', 'shirt_pant', 'stop', 'happy'],
    ['रहस्यमयी साधु', 'mystic', 'dada', 'kurta_dhoti', 'think', 'neutral'],
    ['प्रेत रानी', 'spirit', 'chudail', 'saree', 'nod', 'angry'],
    ['खिलाड़ी', 'player', 'ladka', 'shirt_pant', 'cheer', 'neutral'],
    ['धाविका', 'runner', 'ladki', 'shirt_pant', 'wave', 'happy'],
    ['प्रशिक्षक', 'coach', 'masterji', 'shirt_pant', 'point', 'neutral'],
    ['कप्तान', 'captain', 'kisan', 'shirt_pant', 'nod', 'happy'],
    ['योग शिक्षिका', 'yoga', 'mahila', 'salwar', 'namaste', 'neutral'],
    ['व्यापारी', 'merchant', 'dukandar', 'kurta_pajama', 'talk', 'happy'],
    ['रसोइया', 'chef', 'kisan', 'kurta_pajama', 'cheer', 'neutral'],
    ['मिठाईवाली', 'confectioner', 'mahila', 'saree', 'laugh', 'happy'],
    ['दर्जी', 'tailor', 'masterji', 'shirt_pant', 'think', 'neutral'],
    ['फूलवाली', 'florist', 'mahila', 'salwar', 'wave', 'happy'],
    ['सूर्यदूत', 'sun herald', 'kisan', 'kurta_dhoti', 'wave', 'neutral'],
    ['चंद्रदेवी', 'moon goddess', 'mahila', 'saree', 'explain', 'neutral'],
    ['वनदेवी', 'forest goddess', 'mahila', 'saree', 'namaste', 'neutral'],
    ['जलदेव', 'water god', 'masterji', 'kurta_pajama', 'point', 'neutral'],
    ['दिव्य', 'ऋषि celestial sage', 'dada', 'kurta_dhoti', 'nod', 'neutral'],
    ['राजदूत', 'ambassador royal ambassador rajdoot', 'masterji', 'kurta_pajama', 'wave', 'neutral'],
    ['अंगरक्षक', 'guard', 'kisan', 'kurta_dhoti', 'explain', 'neutral'],
    ['राजवैद्य', 'royal healer', 'dada', 'kurta_pajama', 'namaste', 'neutral'],
    ['योद्धा', 'रानी warrior queen', 'mahila', 'saree', 'point', 'neutral'],
    ['धनुर्धर', 'archer', 'masterji', 'kurta_pajama', 'nod', 'neutral'],
    ['प्रेतराज', 'phantom king', 'kisan', 'kurta_dhoti', 'wave', 'angry'],
    ['मायाविनी', 'enchantress', 'mahila', 'salwar', 'explain', 'angry'],
    ['रात्रि', 'प्रहरी night watchman', 'kisan', 'kurta_dhoti', 'namaste', 'angry'],
    ['छाया', 'रानी shadow queen', 'mahila', 'saree', 'point', 'angry'],
    ['भूतनी', 'spirit', 'mahila', 'saree', 'nod', 'angry'],
    ['खगोलविद', 'astronomer', 'dada', 'kurta_pajama', 'wave', 'neutral'],
    ['नाविक', 'sailor', 'kisan', 'kurta_dhoti', 'explain', 'neutral'],
    ['पर्वतारोही', 'climber', 'mahila', 'salwar', 'namaste', 'neutral'],
    ['खोजकर्ता', 'explorer', 'kisan', 'kurta_dhoti', 'point', 'neutral'],
    ['नक्शानवीस', 'cartographer', 'mahila', 'salwar', 'nod', 'neutral'],
    ['दीपवाली', 'lamp seller', 'mahila', 'saree', 'wave', 'happy'],
    ['कथावाचिका', 'storyteller', 'mahila', 'saree', 'explain', 'happy'],
    ['ढोलकिया', 'drummer', 'kisan', 'kurta_dhoti', 'namaste', 'happy'],
    ['बाँसुरीवादक', 'flute player', 'masterji', 'kurta_pajama', 'point', 'happy'],
    ['नट', 'बाजीगर acrobat', 'kisan', 'kurta_dhoti', 'nod', 'happy'],
    ['राज प्रहरी','royal palace guard raj prahari','kisan','kurta_dhoti','stop','neutral'],
    ['महल सेविका','palace attendant mahal sevika','mahila','saree','bow','neutral'],
    ['दिव्य साधक','divine monk divya sadhak','dada','kurta_dhoti','namaste','neutral'],
    ['राजकवि','court poet rajkavi','masterji','kurta_pajama','explain','happy'],
    ['रात्रि प्रहरी','night watchman ratri prahari','kisan','shirt_pant','shiver','scared'],
    ['भटकती आत्मा','wandering spirit atma','chudail','saree','sneak','sad'],
    ['रहस्यमयी यात्री','mystery traveller yatri','masterji','kurta_pajama','think','surprised'],
    ['पुरानी हवेली की मालकिन','haunted mansion lady haveli','dadi','saree','laugh','angry'],
    ['तहकीकात अधिकारी','investigation officer tahkikat','mahila','shirt_pant','point','neutral'],
    ['जादुई वन की परी','enchanted forest fairy pari','ladki','frock','dance','happy'],
    ['अंतरिक्ष यात्री','astronaut space traveller','masterji','shirt_pant','wave','surprised'],
    ['वैज्ञानिक','scientist vaigyanik','mahila','shirt_pant','explain','happy'],
    ['खोजी बालक','young explorer khoji balak','ladka','shirt_pant','cheer','happy'],
    ['आविष्कारक दादी','inventor grandma avishkarak','dadi','saree','think','happy']
  ];
  const colors=[
    ['#962a43','#f9c34b','#f9e5b7'],['#216b6a','#f3d272','#26384f'],
    ['#5540a0','#f6957b','#f6dbc6'],['#f18b2c','#7e242d','#fff1bb'],
    ['#2c507e','#f0c47a','#a9cdd9'],['#ba376d','#5c173a','#ebb4b6'],
    ['#446c3b','#ecc38b','#ecd7b8'],['#713e56','#d4a658','#e9c7a3']
  ];
  const tones=['लाल','फ़िरोज़ी','बैंगनी','नारंगी','नीला','गुलाबी','हरा','जामुनी'];
  const air=['साफ़','बारिश','बर्फ़','पंखुड़ियाँ','जुगनू','कोहरा','चिंगारियाँ','सुनहरी किरणें','तारे','आँधी'];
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
    if(r>=25){
      const metal=['#ffbe40','#cfedea','#df9076'][r%3];
      const tint=(hex,f)=>'#'+hex.slice(1).match(/../g).map(x=>Math.min(255,Math.round(parseInt(x,16)*f)).toString(16).padStart(2,'0')).join('');
      rig.outfit.top=tint(top,.66+.006*(r-25));
      if(['saree','frock'].includes(outfit))rig.outfit.bottom=rig.outfit.top;
      rig.head+=.005*(r%6);rig.wide+=.015*(r%4);
      rig.acc.medal=metal;rig.acc.beads=3+(r%5);
      if([25,27,29,35,37,39,60,70,71].includes(r))rig.acc.turban=r===25?'#b51835':accent;
      if([26,28,50,51,54,64].includes(r)){rig.acc.crown=r%2?'silver':'gold';rig.acc.earrings=true}
      if([30,32,33,63].includes(r)){rig.acc.beard=true;rig.acc.tilak=true;rig.acc.stick=true}
      if([40,44,47,52,68,73].includes(r))rig.acc.glasses=true;
      if([41,42,43,62,65,66,67,68].includes(r))rig.acc.cap=true;
      if([60,61,64].includes(r))rig.horror=true;
      if([26,28,31,34,36,38,45,46,49,51,54,59,72,74].includes(r))rig.acc.earrings=true;
      if(r===25){rig.acc.beard=true;rig.acc.mustache='white';rig.acc.glasses=false}
      if(r===27||r===62)rig.acc.stick=true;
    }
    if(r>=75&&r<100){
      if([75,76,77,78,83,85,88].includes(r))rig.acc.crown=r%2?'gold':'silver';
      if(r<=79)rig.acc.tilak=true;
      if([79,82,87,91].includes(r)){rig.acc.beard=true;rig.acc.stick=true}
      if([80,81,84,87,97,98].includes(r))rig.acc.turban=accent;
      if(r>=85&&r<=89){rig.horror=true;rig.hair.style='long';rig.skin=['#b3b9d9','#adbfb0','#c2adcd','#bbccb7','#abb5cc'][v]}
      if([90,94].includes(r))rig.acc.glasses=true;
      if([91,92,93,99].includes(r))rig.acc.cap=true;
    }
    if(r>=100){
      const g=r-25+(r>100?1:0); // original feature role index (duplicate ambassador omitted)
      // Distinct role silhouettes/accessories, plus the 40 editable outfit/face variations.
      rig.head=.92+.031*v+.007*(g-75);rig.wide=.88+.042*((g+v*2)%5);rig.waist=.88+.05*((g*2+v)%5);
      if([75,76,78,79,82].includes(g))rig.acc.turban=accent;
      if([75,80,82,86,88].includes(g))rig.acc.cap=true;
      if([75,80,82].includes(g))rig.acc.stick=true;
      if([76,77,85].includes(g)){rig.acc.earrings=true;rig.acc.crown=g===76?'silver':'gold';}
      if(g===78){rig.acc.beard=true;rig.acc.tilak=true;rig.acc.stick=true;}
      if([77,79,83,89].includes(g))rig.acc.shawl=accent;
      if([79,84,87,89].includes(g)){rig.acc.glasses=true;rig.acc.book=true;}
      if([81,83].includes(g)){rig.horror=true;rig.hair.style='long';rig.acc.glasses=false;}
      if([86,87,88].includes(g))rig.acc.bag=true;
      if([84,86,87,88].includes(g))rig.outfit.bottom='#333958';
      if(g===85){rig.acc.gajra=true;rig.acc.bangles=true;rig.acc.glasses=false;}
    }
    rig.voice=P.defaultVoice(rig);
    return {name,rig,action,expr};
  }
  function roleByName(name){
    const i=roles.findIndex(row=>row[0]===name);
    return i<0?null:human(i*40+(i*11+3)%40);
  }
  const actors=roles.flatMap(([name,en],i)=>Array.from({length:40},(_,n)=>({
    id:'p'+(i*40+n),group:groups[i<100?Math.floor(i/5):i<104?20:i<109?21:22],name,
    info:tones[n%8]+' · '+String(n+1).padStart(2,'0'),en,role:i,variant:n
  })));
  // Interleave roles so the first screen presents a varied cast.
  actors.sort((a,b)=>(a.variant+7*a.role)%40-(b.variant+7*b.role)%40||a.role-b.role);
  const animals=Object.entries(P.PRESETS).filter(([,r])=>r.kind!=='human' && r.kind!=='ghost')
    .map(([key,r])=>({id:'a'+key,key,name:r.label.replace(/^[^ऀ-ॿa-z]+/i,'').trim(),info:'पशु-पक्षी',en:key}));
  const props=PR.keys().map(key=>({id:'o'+key,key,name:PR.LIB[key].hi,en:key+' '+PR.LIB[key].en,info:PR.CATS[PR.LIB[key].cat],group:PR.CATS[PR.LIB[key].cat]}));
  const places=Object.entries(B.KINDS).map(([key,label])=>({id:'b'+key,key,name:label.replace(/^[^ऀ-ॿa-z]+/i,'').trim(),en:key+' '+(B.GENRE_TERMS?.[key]||''),group:B.CATS[B.CAT_OF[key]]}));
  const bgId=(base,f,a)=>+f||+a?[base,+f,+a].join('~'):base;
  function actor(item){
    if(item.role!=null) return human(item.role*40+item.variant);
    const rig=P.fromPreset(item.key);rig.voice=P.defaultVoice(rig);
    return {name:item.name,rig,action:'idle',expr:'neutral'};
  }
  const sheets={actors,animals,props,places};
  const examples={
    'राजा महाराजा':['audience','महाराजा: आज न्याय की घंटी किसने बजाई?\nराजदूत: महाराज, नदी ने अपना रास्ता बदल लिया है।\n\nयोद्धा रानी: पहले गाँव को सुरक्षित करो।\nनाविक: मेरी नाव तैयार है।'],
    'देवलोक':['sunGate','सूर्यदूत: सूर्य द्वार पर यह अँधेरा क्यों है?\nचंद्रदेवी: धरती का अंतिम दीप बुझ गया है।\n\nवनदेवी: जुगनुओं को बुलाओ।\nसूर्यदूत: मिलकर नई सुबह जगाएँगे।'],
    'प्रेत लोक':['ruins','रात्रि प्रहरी: सूनी बावड़ी में ये पायल किसकी है?\nमायाविनी: सीढ़ियाँ मत गिनना।\n\nरात्रि प्रहरी: एक सीढ़ी कम कैसे हो गई?\nप्रेतराज: तुम उस पर खड़े हो।'],
    'पौराणिक': ['heavens','राजा: ऋषिवर, यह कमल किसके लिए है?\nऋषि: जो अपना राजमुकुट त्याग सके, उसी के लिए।\n\nकिले के द्वार पर एक कलश रखा था।\nरानी: पहले इस नगर के प्यासे लोगों को पानी मिलेगा।'],
    'पारिवारिक': ['desi_kitchen','माँ: बेटा, थाली में एक ही आम क्यों है?\nबेटा: दूसरा दादी के लिए रखा है।\n\nदादी: अरे, तुम दोनों भी आओ।\nमाँ: चलो, मिलकर खाते हैं।'],
    'हॉरर': ['cavern','चौकीदार: गुफा के अंदर यह मशाल किसने जलाई?\nजासूस: रुको, यहाँ चाबी पड़ी है।\n\nपुरानी हवेली से किसी की हँसी सुनाई दी।\nचुड़ैल: इतनी जल्दी लौट जाओगे?'],
    'पशु कथा': ['forest','खरगोश: कबूतर भाई, ये गाजर कहाँ मिली?\nकबूतर: नदी के पास।\n\nजंगल में एक हाथी आया।\nहाथी: चलो, सबके लिए फल लाते हैं।'],
    'स्कूल': ['b_classroom','शिक्षिका: आज हम फल और सब्ज़ी पहचानेंगे।\nछात्र: यह सेब है।\nछात्रा: और यह गाजर है।'],
    'राजा-महाराजा': ['g_fort_gate','राजा: (सोचते हुए) किले का मुख्य द्वार खोल दो।\nराज प्रहरी: महाराज, मुसाफ़िर पानी माँग रहे हैं।\n\nमहारानी: पहले सबको भोजन और पानी दो।\nराजदूत: यही हमारे राज्य की परंपरा है।'],
    'दिव्य कथा': ['g_mountain_shrine','दिव्य साधक: पहाड़ी तीर्थ पर सबका स्वागत है।\nऋषि: दया से बड़ा कोई खज़ाना नहीं।\n\nपवित्र नदी का वन घाट शांत था।\nराजकुमारी: चलिए, इस जल को सबके लिए बचाएँ।'],
    'सुनसान रहस्य': ['g_old_well','रात्रि प्रहरी: (डरते हुए) पुराने कुएँ से कैसी आवाज़ आ रही है?\nतहकीकात अधिकारी: (सोचते हुए) पहले लालटेन जलाओ।\n\nसुनसान पुल पर हवा चलने लगी।\nरहस्यमयी यात्री: यह तो हवा में बजती घंटी थी।'],
    'लोककथा': ['g_potter_workshop','कुम्हार: आज कुम्हार की कार्यशाला में दीये बनाएँगे।\nबेटी: मैं रंग भरूँगी।\n\nत्योहार का मेला सज गया।\nबेटा: चलो, सीखें कि मिट्टी के बर्तन कैसे बनते हैं।'],
    'जादुई वन': ['g_magic_forest','खोजी बालक: जादुई वन कितना सुंदर है!\nजादुई वन की परी: यहाँ हर फूल की रक्षा करना।\n\nबेटी: हम पेड़ लगाएंगे और पानी बचाएँगे।'],
    'विज्ञान कथा': ['g_science_lab','वैज्ञानिक: विज्ञान प्रयोगशाला में आज प्रकाश सीखेंगे।\nआविष्कारक दादी: यह छोटा मॉडल हमारे अंतरिक्ष स्टेशन जैसा है।\n\nअंतरिक्ष स्टेशन खिड़की से पृथ्वी दिख रही थी।\nअंतरिक्ष यात्री: पृथ्वी हमारा घर है।']
  };
  const api={sheets,air,frame,moods,groups,roles,actor,human,bgId,roleByName,examples};
  if(node)module.exports=api;else root.SVSCollection=api;
})(this);
