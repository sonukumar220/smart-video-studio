// Reusable multi-view artwork. Centres are measured on the source sheets.
// Three left views mirror the corresponding right views. No interpolation of faces.
(function(root){
  const node=typeof module!=='undefined'&&module.exports;
  const entries={
    potter:["मोहन","kisan",2172,724,3,720,[237,653,1074,1491,1910],[282,274,218,252,277]],
    king:['राजा','kisan',1774,887,7,869,[185,549,877,1227,1583],[314,268,198,246,316]],
    elder:['महाराजा','dada',2172,724,7,723,[279,705,1085,1478,1889],[340,307,280,288,340]],
    queen:['महारानी','mahila',1774,887,5,866,[184,529,873,1222,1582],[320,306,294,290,286]],
    mother:['गाँव की माँ','mahila',2167,726,7,721,[276,684,1088,1478,1896],[260,235,222,258,250]],
    boy:['आरव','ladka',1774,887,27,854,[190,545,872,1241,1589],[282,274,244,253,282]],
    girl:['तारा','ladki',1983,793,10,782,[218,611,987,1371,1766],[355,327,335,320,355]]
  };
  const list=Object.keys(entries).map(key=>({key,id:'royal-'+key,name:entries[key][0],info:'8 दिशाएँ',en:key+' '+({boy:'बेटा लड़का',girl:'बेटी लड़की',queen:'रानी',mother:'महिला'}[key]||'')}));
  const file=k=>'palace-'+k+(k==='lake'?'.jpg':k==='theme'?'.mp3':'.webp');
  const puppet=()=>node?require('./puppet'):root.SVSPuppet;
  function actor(k){
    const rig=puppet().fromPreset(entries[k][1]);rig.atlas=k;
    if(k==='king'||k==='queen')rig.acc.crown='gold';
    if(k==='elder')rig.acc.turban='#b11233';
    return {name:entries[k][0],rig,expr:'happy',action:'idle'};
  }
  const direction=y=>((Math.round(y/45)%8)+8)%8;
  function draw(c,img,k,x,y,h,yaw=0,flip=false,alpha=1,shadow=true,face=null){
    const [, ,W,H,top,base,centers,widths]=entries[k],v=direction(yaw),i=Math.min(v,8-v);
    const w=widths[i],dw=h*w/(base-top);
    c.save();c.globalAlpha*=alpha;c.translate(x,y);
    if(shadow){
      c.save();c.scale(h,h*.122);
      const g=c.createRadialGradient(0,0,0,0,0,.255);
      g.addColorStop(0,'#311427ab');g.addColorStop(1,'#31142700');
      c.fillStyle=g;c.fillRect(-.26,-.26,.52,.52);c.restore();
    }
    if((v>4)!==!!flip)c.scale(-1,1);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(img,(centers[i]-w/2)*img.width/W,top*img.height/H,w*img.width/W,(base-top)*img.height/H,-dw/2,-h,dw,h);
    if(face){
      c.translate(0,-h);c.scale(h/800,h/800);
      (node?require('./motion.js'):root.SVSMotion).face(c,k,i,face.mouth,face.blink,face.gaze);
    }
    c.restore();
  }
  // A butterfly with independently hinged wings and a light trail, in scene space.
  function butterfly(c,t,W,H){
    const {sin,cos,PI}=Math;
    const path=u=>[W*(.5+.34*sin(.91*u-.7)),H*(.43+.17*cos(u*1.82)+.04*sin(u*3.1)),1+.32*sin(1.7*u)];
    const [x,y,z]=path(t);
    c.save();
    for(let i=1;i<72;i++){
      const [a,b]=path(t-i*.012);
      c.fillStyle=i%3?'#ffef90':'#fff';
      c.globalAlpha=(1-i/72)*.9;
      c.beginPath();c.arc(a+i*sin(i*52)*H*.0006,b+i*cos(i*33)*H*.00065,H*(.0009+.0016*(1+cos(i*2+t*5))),0,2*PI);c.fill();
    }
    c.globalAlpha=1;c.translate(x,y);c.scale(H*.061*z,H*.061*z);
    c.rotate(.55*cos(t*.91-.7));
    let glow=c.createRadialGradient(0,0,0,0,0,2);
    glow.addColorStop(0,'#fffabbdf');glow.addColorStop(1,'#ffcb4400');c.fillStyle=glow;c.fillRect(-2,-2,4,4);
    for(const d of [-1,1]){
      c.save();c.scale(d*(.58+.4*sin(28*t)+.02*d),1);
      c.fillStyle='#008b95';c.strokeStyle='#632f23';c.lineWidth=.055;
      c.beginPath();c.moveTo(0,.12);c.bezierCurveTo(1.4,1.2,1.2,.04,.76,-.03);c.bezierCurveTo(2,-1.38,.8,-1.62,0,-.08);c.fill();c.stroke();
      for(const [a,b,r] of [[.78,-.53,.22],[.56,.21,.13],[1,-.83,.07]]){
        c.fillStyle='#ffdb6e';c.beginPath();c.arc(a,b,r,0,2*PI);c.fill();
      }
      c.restore();
    }
    c.fillStyle='#472235';c.beginPath();c.ellipse(0,0,.094,.48,0,0,PI*2);c.fill();c.restore();
  }
  function project(ids,uid){
    const cast=list.filter(m=>m.key!=='potter').map(({key,id})=>({id:uid(),collectionId:id,...actor(key),assetId:ids[key],useImage:false}));
    const layers=[{id:uid(),kind:'bg',assetId:ids.lake,proc:'heavens',name:'झील महल',start:0,dur:15,locked:true,keys:[]}];
    // actors are staged in two depth planes around a central flight path
    const marks=[[.18,.88,.755],[.315,.844,.71],[.68,.844,.717],[.823,.88,.694],[.421,.93,.51],[.579,.93,.49]];
    cast.forEach((ch,i)=>{
      const [x,y,s]=marks[i];
      const turns=[[0,45,0,45,0],[45,0,45,0,0],[-45,0,-45,0,0],[0,-45,0,-45,0],[135,90,45,0,45,0],[-135,-90,-45,0,-45,0]][i];
      const beats=i<4?[0,3.2,6.45,9.8,13.2]:[0,.9,1.45,4.6,8.6,12.8];
      layers.push({id:uid(),kind:'char',name:ch.name,castId:ch.id,start:0,dur:15,action:'idle',keys:[{t:0,x,y,s}],
        angles:turns.map((yaw,j)=>({yaw,t:beats[j]+(j?i*.075:0)}))});
    });
    const cam={mode:'track',keys:[[0,.5,.55,1],[2.8,.5,.58,1.62],[3,.5,.58,1.68],[3.04,.25,.33,2.05],[6.1,.27,.34,2.32],[6.14,.75,.33,2.25],[9.16,.73,.34,2],[9.2,.5,.61,2.45],[11.4,.5,.56,1.78],[14.6,.5,.5,1]].map(([t,x,y,s])=>({t,x,y,s,curve:'smooth'}))};
    return {v:1,ratio:'16:9',charStyle:'volume',cast,media:[],scenes:[{id:uid(),name:'जादुई तितली',dur:15,lines:[],cam,fx:{butterfly:true},layers,music:{assetId:ids.theme,vol:.78}}]};
  }
  // Editable keyframes, using the same tools as the Movement panel.
  function movement(ids,uid){
    const doc=project(ids,uid),sc=doc.scenes[0],M=node?require('./motion'):root.SVSMotion;
    sc.name='महल में अभ्यास';sc.fx={};
    doc.cast=doc.cast.filter(c=>['king','queen'].includes(c.rig.atlas));
    sc.layers=sc.layers.filter(l=>l.kind==='bg'||doc.cast.some(c=>l.castId===c.id));
    const [bg,K,Q]=sc.layers;
    const add=(L,k,values)=>values.forEach(([t,v])=>M.set(L,k,t,v));
    for(const [i,L] of [K,Q].entries()){
      delete L.angles;
      Object.assign(L,{keys:[{t:0,x:i?.68:.32,y:.93,s:.84}],useRig:true,yaw:i?-26:16,yawTo:i?18:-18,action:'idle',grips:i?{L:'flower'}:{R:'wand'}});
      const s=i?'L':'R';
      add(L,s+'arm',[[0,14],[2,35],[4,58],[6,15],[8,45],[10,25],[13,55],[15,15]]);
      add(L,s+'reach',[[0,18],[2,42],[4,8],[6,18],[8,32],[11,9],[14,34]]);
      add(L,s+'bend',[[0,26],[2,54],[4,47],[6,22],[8,65],[11,33],[14,54]]);
      add(L,s+'wrist',[[0,16],[2,45],[3,8],[4,48],[6,3],[9,25],[12,62],[14,4]]);
      add(L,'turn',[[0,0],[3,i?28:-20],[6,i?-15:35],[9,i?15:-13],[12,i?-46:42],[15,0]]);
      add(L,'tilt',[[0,0],[3,9],[6,-7],[9,7],[12,-6],[15,0]]);
      add(L,'lean',[[0,0],[5,10],[7,0],[12,6],[15,0]]);
    }
    add(K,'Larm',[[0,8],[4,17],[7,62],[10,34],[13,12]]);
    add(Q,'Rarm',[[0,5],[6,16],[10,66],[12,23],[15,4]]);
    sc.cam.keys=[[0,.5,.5,1],[2,.5,.5,1.08],[2.04,.29,.33,1.75],[5.9,.32,.36,1.92],[5.94,.7,.38,1.88],[10,.7,.35,1.7],[10.04,.5,.5,1.09],[15,.5,.5,1]].map(([t,x,y,s])=>({t,x,y,s,curve:'smooth'}));
    return doc;
  }
  const api={movement,list,actor,draw,project,direction,file,butterfly};
  if(node)module.exports=api;else root.SVSPalace=api;
})(this);
