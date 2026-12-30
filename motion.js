// Body-local axes: +Y up, +Z forward. Right and left are the actor's own.
(function(root){
  const node=typeof module!=='undefined'&&module.exports;
  const {sin,cos,PI,abs,max,min}=Math,rad=PI/180;
  const items={'':'खाली हाथ',knife:'रसोई का चाकू',spoon:'चम्मच',cup:'कप',wand:'जादू की छड़ी',flower:'फूल',torch:'मशाल',mic:'माइक',staff:'लाठी',ball:'गेंद'};
  const groups=[
    ['सिर और चेहरा',['turn','गर्दन मोड़ें',-90,90],['tilt','सिर झुकाएँ',-35,35],['headPitch','सिर ऊपर / नीचे',-55,55],['gaze','नज़र',-100,100],['blink','पलक बंद',0,100],['jaw','मुँह खोलें',0,100]],
    ['धड़ और कमर',['lean','आगे झुकें',-30,55],['sway','कमर बाएँ / दाएँ',-18,18],['lift','ऊपर उठें',0,30]],
    ...['R','L'].map((s,i)=>[i?'बायाँ हाथ':'दायाँ हाथ',[s+'arm','कंधा उठाएँ',-45,170],[s+'reach','आगे / पीछे',-80,130],[s+'bend','कोहनी मोड़ें',0,145],[s+'wrist','कलाई घुमाएँ',-180,180],[s+'twist','पकड़ का रुख',-180,180],[s+'propPitch','सामान आगे / पीछे झुकाएँ',-90,90],[s+'curl','उँगलियाँ मोड़ें',0,100]]),
    ...['R','L'].map((s,i)=>[i?'बायाँ पैर':'दायाँ पैर',[s+'hip','जाँघ उठाएँ',-45,110],[s+'hipOut','जाँघ बाहर / अंदर',-30,70],[s+'knee','घुटना मोड़ें',0,135],[s+'ankle','टखना',-50,50]])
  ];
  const elephantGroups=[groups[0],groups[1],
    ['सूँड़',['trunkTurn','सूँड़ की दिशा',-60,60],
      ...Array.from({length:6},(_,i)=>['curl'+i,'मोड़ '+(i+1),-22,26]),
      ['Twrist','वस्तु झुकाएँ',-90,90],['Ttwist','वस्तु घुमाएँ',-90,90],['TpropPitch','सामान आगे / पीछे झुकाएँ',-90,90]],
    ['कान और पूँछ',['Rear','दायाँ कान',-40,40],['Lear','बायाँ कान',-40,40],['tail','पूँछ',-55,55]],
    ...['Front','Back'].flatMap(pair=>['R','L'].map(s=>{
      const k=pair+s;
      return [(pair==='Front'?'अगला ':'पिछला ')+(s==='R'?'दायाँ':'बायाँ')+' पैर',
        [k+'hip','पैर आगे / पीछे',-40,40],[k+'bend','घुटना',-30,55],[k+'foot','पंजा',-38,38]];
    }))];
  const rabbitGroups=[...groups,['कान और पूँछ',['Rear','दायाँ कान',-24,70],['Lear','बायाँ कान',-24,70],
    ['Rflop','दायाँ कान आगे',-65,65],['Lflop','बायाँ कान आगे',-65,65],['tail','पूँछ',-55,55],['scarf','स्कार्फ़',-60,60]]];
  const pandaGroups=[...groups,['कान, भौंहें और पूँछ',...rabbitGroups.at(-1).slice(1,-1),['browLift','भौंहें उठाएँ',-2,3]]];
  function digitGroups(two){
    return pandaGroups.map((group,i)=>{
      if(i!==2&&i!==3)return group;
      const s=i===2?'R':'L';
      return [...group,[s+'Thumb','अंगूठा खोलें',0,100],[s+'Index',two?'भीतरी उँगली खोलें':'तर्जनी खोलें',0,100],
        ...(two?[]:[[s+'Middle','बीच की उँगली खोलें',0,100]]),[s+'Outer','बाहरी उँगली खोलें',0,100]];
    });
  }
  const pawGroups=digitGroups(false),hoofGroups=digitGroups(true);
  const bounds=Object.fromEntries([...groups,...elephantGroups,...rabbitGroups,...pandaGroups,...pawGroups].flatMap(g=>g.slice(1)).map(([k,,lo,hi])=>[k,[lo,hi]]));
  bounds.gazeY=[-100,100];
  for(const side of ['L','R'])for(const finger of ['Thumb','Index','Middle','Ring','Little'])
    bounds[side+'Adjust'+finger]=[-100,100];
  function sample(layer,t){
    const out={},tracks=layer.joints||{};
    for(const [k,[lo,hi]] of Object.entries(bounds)){
      const a=tracks[k];if(!Array.isArray(a)||!a.length)continue;
      let i=0;while(i<a.length-1&&a[i+1].t<=t)i++;
      const p=a[i],q=a[i+1]||p,f=min(1,max(0,(t-p.t)/(q.t-p.t||1)));
      out[k]=max(lo,min(hi,(+p.v||0)+(q.v-p.v)*f*f*(3-2*f)))||0;
    }
    return out;
  }
  function set(layer,k,t,v){
    if(!bounds[k])return;
    layer.joints=layer.joints||{};
    const a=layer.joints[k]||[],at=+t.toFixed(3);
    if(!a.length&&at>.015)a.push({t:0,v:0});
    layer.joints[k]=[...a.filter(p=>abs(p.t-at)>.015),{t:at,v}].sort((a,b)=>a.t-b.t);
  }
  function arm(m,s,d,shoulder,len,held){
    const lift=(m[s+'arm']??(held?22:8))*rad;
    const f=(m[s+'reach']??(held?24:0))*rad;
    const b=(m[s+'bend']??(held?69:10))*rad;
    // Rotate both segments at the shoulder, then flex around the elbow hinge.
    const end=(p,n,a)=>[p[0]+d*n*sin(lift)*cos(a),p[1]-n*cos(lift)*cos(a),p[2]+n*sin(a)];
    const elbow=end(shoulder,len,f),hand=end(elbow,len*.91,f+b);
    return {elbow,hand};
  }
  function grip(o,d,p,s,m,item,skin){
    const {rod,ball,dot}=o,tilt=(m[s+'wrist']||0)*rad,twist=(m[s+'twist']??25)*rad;
    // Pitch an item about the grip, independently of the palm and fingers.
    let pitch=item?(m[s+'propPitch']||0)*rad:0;
    const axis=(a,b,c)=>{
      const v=a*cos(pitch)-c*sin(pitch),z=c*cos(pitch)+a*sin(pitch);
      const x=v*sin(tilt)+b*cos(tilt);
      return [d*(x*cos(twist)-z*sin(twist)),v*cos(tilt)-b*sin(tilt),x*sin(twist)+z*cos(twist)];
    };
    const at=(a,b=0,c=0)=>axis(a,b,c).map((n,i)=>p[i]+n);
    const oval=(center,w,h,depth,color,gloss=.1)=>{
      if(o.oval)o.oval(center,[axis(0,1,0),axis(1,0,0),axis(0,0,1)],[w,h,depth],color,gloss);
      else ball(...center,w,h,depth,color,gloss);
    };
    const metal='#b6d5e4',wood='#703121',gold='#f9b433';
    const handle=(r=1)=>rod(at(-3.8),at(4.3),r,wood);
    if(item==='knife'){
      handle();rod(at(4,-1.8),at(4,1.8),.58,gold,.5);
      for(let j=0;j<=32;j++){
        const width=1.62*(1-Math.pow(j/33,3));
        rod(at(4.8+j*.37,-1.1),at(4.8+j*.37,width*2-1.1),.53,metal,.52);
        dot(at(4.8+j*.37,width*2-1.1,.19),.46,'#ffffff',.55);
      }
    }else if(item==='spoon'){
      rod(at(-4),at(11),.7,metal,.5);
      oval(at(12),2.4,3.3,1.05,metal,.55);
      oval(at(12,0,.56),1.93,2.85,.58,'#829fbd',.45);
    }else if(item==='cup'){
      // The rim and the bowl share all three axes, even in side view.
      oval(at(2,5.6),3.7,4.4,3.7,'#18a399');
      oval(at(5.2,5.6),3.8,.7,3.8,'#fce3be');
      oval(at(5.6,5.6),3.32,.45,3.32,wood);
      rod(at(-1),at(2),.68,gold);
      rod(at(-1),at(-.6,3.7),.68,gold);rod(at(2),at(4,3.7),.68,gold);
    }else if(item==='flower'){
      rod(at(-3),at(13),.48,'#267445');
      for(const side of [-1,1]){
        const h=side<0?4.4:6;
        rod(at(h),at(h+2.4,side*3.3,.55),.96,'#43a14c');
        rod(at(h,0,.73),at(h+2.45,side*3.32,1.34),.16,'#acdb60');
      }
      // Stagger two curved whorls around the stem so the bloom has depth in profile.
      for(let j=0;j<8;j++){
        const a=j*PI/4,b=a+PI/8;
        rod(at(13+.94*cos(a),.94*sin(a),-.6),at(13+3.4*cos(a),3.4*sin(a),.36),1.42,'#d32257',.19);
        rod(at(13+.72*cos(b),.72*sin(b),.34),at(13+2.21*cos(b),2.21*sin(b),1.13),1.08,'#ff6073',.24);
      }
      oval(at(13,0,1.85),1.56,1.56,.92,gold,.27);
      for(let j=0;j<7;j++)dot(at(13+cos(j*2*PI/7),sin(j*2*PI/7),2.53),.27,'#ffe892');
    }else if(item==='wand'){
      rod(at(-3),at(13),.6,gold);
      for(let j=0;j<6;j++){
        const a=j*PI/3;rod(at(13),at(13+3*cos(a),3*sin(a)),.7,'#ffcf44',.29);
      }
      dot(at(13,0,1),1.7,gold,.5);
    }else if(item==='mic'){rod(at(-4),at(6),1.38,'#242338');dot(at(8),2.7,'#676679',.36);dot(at(5),1.66,metal)}
    else if(item==='torch'){rod(at(-7),at(12),1.1,wood);dot(at(12),2.4,gold);rod(at(13),at(19,1),2.3,'#ff5421');rod(at(13,0,1.35),at(17,.5,1.35),1.65,'#fff16b')}
    else if(item==='staff')rod(at(-min(42,p[1]-1)),at(34),1.2,wood);
    else if(item==='ball')dot(at(5),5,'#e25429',.25);
    if(s==='T'||o.modeled)return; // The trunk tip is already modeled, with no human fingers.
    pitch=0; // The extra item rotation must not displace the hand.
    const curl=item?1:(m[s+'curl']||0)/100;
    const palm=m[s+'palm']||0;
    if(!item&&palm>.08){
      const tip=(x,y,z)=>[p[0]+d*x,p[1]+y,p[2]+z];
      ball(...p,2.7,2.5-1.05*palm,2.47,skin);
      for(let j=0;j<4;j++){
        const a=(j-1.5)*1.16,len=5.55-Math.abs(j-1.3)*.66;
        const root=tip(.8,-.6,a),mid=tip(1.5+2*palm,-2.6+3*palm,a*1.20+.6);
        rod(root,mid,.76,skin);rod(mid,tip(1.3+len*palm,-4.7+6*palm-curl*2,a*1.36+1.2),.67,skin);
      }
      rod(p,tip(.6,1+2*palm,3.1),1.04,skin);return;
    }
    ball(...p,2.44,2.84,2.18,skin);
    for(let j=0;j<4;j++){
      const y=(j-1.5)*1.03;
      const p1=at(y,1,1.2),p2=at(y,2.65,1.7),p3=at(y-1.9*(1-curl),2.8+.6*(1-curl),1.8-1.9*curl);
      rod(p1,p2,.72,skin);rod(p2,p3,.65,skin);
    }
    rod(at(1.9,-1,1.1),at(.5,1,2.56),1.02,skin);
  }
  // Landmarks in the 800-unit reference view: height to neck, mouth and eyes.
  const marks={
    potter:[174,[3,134,19,127,175,90],[30,132,18,145,183,88],[59,131,9,189,0,88]],
    king:[188,[3,150,22,135,169,120],[24,145,17,154,181,117],[32,148,7,169,0,118]],
    elder:[226,[6,185,26,138,176,149],[24,185,22,151,183,149],[65,189,10,191,0,149]],
    queen:[182,[4,144,17,135,173,116],[31,143,15,164,196,115],[57,145,8,197,0,115]],
    mother:[177,[1,117,24,121,167,84],[12,115,23,131,171,78],[40,116,10,171,0,82]],
    boy:[216,[7,163,32,125,181,121],[42,162,26,161,207,121],[88,164,10,214,0,120]],
    girl:[209,[6,152,28,125,185,112],[54,146,22,175,218,107],[83,148,11,213,0,107]]
  };
  function face(c,k,view,mouth,blink,gaze=0){
    const data=marks[k],f=data?.[view+1];if(!f)return;
    const [x,y,w,a,b,eye]=f;
    if(blink<.35&&(k!=='queen'||view>=2)){
      for(const ex of [a,b].filter(Boolean)){
        const r=k==='elder'?8:k==='boy'||k==='girl'?15:10;
        c.fillStyle='#f3ac78';c.beginPath();c.ellipse(ex-150,eye,r*1.21,r*.93,0,0,2*PI);c.fill();
        c.strokeStyle='#53261d';c.lineWidth=2.8;c.beginPath();c.arc(ex-150,eye-r*.92,1.35*r,.27*PI,.73*PI);c.stroke();
      }
    }
    if(gaze&&(blink>=.35||(k==='queen'&&view<2&&blink>.06))){
      for(const ex of [a,b].filter(Boolean)){
        const r=k==='elder'?7:k==='boy'||k==='girl'?13:9;
        const X=ex-150;
        c.save();c.beginPath();c.ellipse(X,eye,r,r*.82,0,0,2*PI);c.clip();
        c.fillStyle='#fff8e9';c.fill();
        const px=X+gaze*r*.005;
        c.fillStyle='#532f21';c.beginPath();c.arc(px,eye,.78*r,0,2*PI);c.fill();
        c.fillStyle='#21121c';c.beginPath();c.arc(px,eye,.53*r,0,2*PI);c.fill();
        c.fillStyle='#fff';c.beginPath();c.arc(px-2,eye-3,.16*r,0,2*PI);c.fill();c.restore();
      }
    }
    // Sweep the upper lid across the portrait, preserving iris and gaze underneath.
    const royalEyes=k==='queen'&&view<2;
    if(royalEyes&&blink<1){
      const closed=Math.min(1,Math.max(0,(1-blink)/.94));
      for(const ex of [a,b]){
        const far=view===1&&ex===b;
        c.save();c.translate(ex-150+(far?-1:0),eye+(far?1:0));
        c.scale(far ? .67 : 1,1);
        const y=-4+closed*6,bend=-12+closed*17;
        c.beginPath();c.ellipse(0,0,12.7,9.6,0,0,2*PI);c.clip();
        const skin=c.createLinearGradient(0,-10,0,10);
        skin.addColorStop(0,'#d68457');skin.addColorStop(.55,'#f9b57f');skin.addColorStop(1,'#f6ac76');
        c.fillStyle=skin;
        c.beginPath();c.moveTo(-14,y);c.quadraticCurveTo(0,bend,14,y);
        c.lineTo(14,-11);c.lineTo(-14,-11);c.fill();
        c.beginPath();c.moveTo(-14,3);c.quadraticCurveTo(0,13-closed*9,14,3);
        c.lineTo(14,11);c.lineTo(-14,11);c.fill();
        c.strokeStyle='#53261d';c.lineWidth=2.7;c.lineCap='round';
        c.beginPath();c.moveTo(-10,y);c.quadraticCurveTo(0,bend,10,y);c.stroke();c.restore();
      }
    }

    if(!mouth)return;
    c.save();c.translate(x,y);if(k==='mother'||k==='boy'||k==='girl')c.rotate(-.13);
    const open=mouth[0],rx=w*(.53+mouth[1]*.82),ry=max(.8,w*open*.81);
    if(['mother','boy','girl'].includes(k)){
      const g=c.createRadialGradient(0,0,0,0,0,w*1.23);
      g.addColorStop(0,'#ffb379');g.addColorStop(.73,'#f59d65');g.addColorStop(1,'#f5a17200');
      c.fillStyle=g;c.beginPath();c.ellipse(0,0,w*1.27,w*.52,0,0,2*PI);c.fill();
    }
    c.beginPath();c.moveTo(-rx,-2);c.quadraticCurveTo(0,2-1.48*ry,rx,-2);
    c.quadraticCurveTo(0,3+1.87*ry,-rx,-2);c.fillStyle='#501827';c.fill();c.lineWidth=1.4;c.strokeStyle='#9d432b';c.stroke();c.clip();
    if(open>.15){
      c.fillStyle='#fff3da';c.fillRect(-rx,-ry,rx*2,ry*.68+1);
      c.fillStyle='#f37977';c.beginPath();c.ellipse(0,ry,.68*rx,.41*ry,0,0,2*PI);c.fill();
    }
    c.restore();
  }
  // Composite a view-dependent head with convex surface depth against the body
  // depth buffer. A hand nearer the camera can cover the face.
  let scratch;
  function paintHead(ctx,q,k,img,P,target,mouth,blink){
    const {pixels,zbuf,left,top,units,w,h}=target;
    const [cx,cy,cz]=q.anchor,neck=marks[k][0],radius=q.size*units;
    const size=min(1792,max(96,Math.ceil(radius*2.8/32)*32));
    if(!scratch){
      const cv=node?new ctx.canvas.constructor(size,size):document.createElement('canvas');
      scratch={cv,c:cv.getContext('2d',{willReadFrequently:true})};
    }
    const {cv,c}=scratch;
    if(cv.width!==size||cv.height!==size){cv.width=size;cv.height=size}
    c.clearRect(0,0,size,size);c.save();c.translate(size/2,size/2);
    const density=size/(neck*2.8);
    c.rotate(-q.tilt);c.scale(density,density);
    c.beginPath();c.moveTo(-neck,-neck);c.lineTo(neck,-neck);c.lineTo(neck,-neck*.3);c.quadraticCurveTo(0,neck*.34,-neck,-neck*.3);c.closePath();c.clip();
    P.draw(c,img,k,0,800-neck,800,q.yaw,false,1,false,{mouth:Object.assign([...(mouth||[0,.48,0])],{emotion:q.emotion,eyeTime:q.eyeTime}),blink,gaze:q.gaze});
    c.restore();
    const rgba=c.getImageData(0,0,size,size).data;
    const x=cx*units-left,y=top-cy*units,step=size/(2.8*radius);
    const x0=max(0,Math.floor(x-radius*1.36)),x1=min(w,x+radius*1.36);
    const y0=max(0,Math.floor(y-radius*1.36)),y1=min(h,y+radius*.8);
    for(let j=y0;j<y1;j++){
      const row=Math.floor(size/2+(j-y)*step)*size;
      for(let i=x0;i<x1;i++){
        const off=(row+Math.floor(size/2+(i-x)*step))*4;
        const a=rgba[off+3];if(!a)continue;
        const ix=j*w+i,depth=cz+10*Math.sqrt(max(0,1-((i-x)**2+(j-y+radius*.46)**2)/(radius*.55)**2));
        if(zbuf[ix]>depth)continue;
        const b=ix*4,opacity=a/255,under=pixels[b+3]/255*(1-opacity);
        for(let n=0;n<3;n++)pixels[b+n]=(rgba[off+n]*opacity+pixels[b+n]*under)/(opacity+under);
        pixels[b+3]=255*(opacity+under);
      }
    }
  }
  const fabrics=new WeakMap();
  // A curved panel behind the crown and shoulders. Project each horizontal
  // strip into the same depth buffer as the sari, sleeves and hand props.
  function royalVeil(g,D,tex){
    const {left,top,w,h,units,pixels,zbuf}=D;
    const {ct,sn,sh,shift,forward,gait,phase,hip}=g;
    const high=sh+19,low=hip-24;
    const first=max(0,Math.floor(top-high*units)),last=min(h,Math.ceil(top-low*units));
    for(let j=first;j<last;j++){
      const y=(top-j-.5)/units,t=(high-y)/(high-low),rise=min(1,max(0,(y-hip)/(sh-hip)));
      const cx=shift*rise+gait*t*t*1.6*sin(phase-.9),cz=forward*rise-gait*t*t*2.1;
      const width=Math.min(1,Math.sqrt(t*8))*(7+11*Math.pow(t,.64)),depth=6.8+7.7*Math.pow(t,.65);
      let prevX,prevZ;
      for(let k=0;k<=28;k++){
        const u=k/14-1,x=cx+width*sin(1.28*u),z=cz-depth*cos(1.46*u)+.55*cos(8*PI*u)*t;
        const sx=(x*ct+z*sn)*units-left,sz=z*ct-x*sn+.085*y;
        if(k&&sx!==prevX){
          const a=max(0,Math.ceil(min(sx,prevX)-.5)),b=min(w,Math.ceil(max(sx,prevX)-.5));
          for(let i=a;i<b;i++){
            const f=(i+.5-prevX)/(sx-prevX),s=u+(f-1)/14,edge=abs(s);
            const v=t/(1-.19*edge);
            if(v>1)continue;
            const n=j*w+i,d=prevZ+f*(sz-prevZ);
            if(d<=zbuf[n])continue;
            const uv=(Math.floor(67+v*607)*400+Math.floor(200-s*(38+35*v)))*4;
            const trim=edge>.945||v>.966||abs(edge-.89)<.012;
            const shade=.86+.105*cos(8*PI*s)+.075*cos(13*PI*s+v)-.13*s;
            const color=trim?[255,196,86]:tex[uv+3]>220?null:[27,107,85];
            for(let c=0;c<3;c++)pixels[4*n+c]=shade*(color?color[c]:tex[uv+c]);
            pixels[4*n+3]=255;zbuf[n]=d;
          }
        }
        prevX=sx;prevZ=sz;
      }
    }
  }
  function garment(ctx,g,D,P){
    const {left,top,w,h,units,pixels,zbuf}=D;
    const {hip,hem,sh,shift,forward,waist,side,sari,atlas,img,shirt,cloth,trim,ct,sn,robe}=g;
    const royal=atlas==='queen'&&!!img;
    const wide=atlas==='elder',belt=royal?hip+4:hip+3,tailored=royal||atlas==='potter'||atlas==='mother';
    let tex,veil;
    if(img){
      let pair=fabrics.get(img);
      if(!pair){pair=[];fabrics.set(img,pair)}
      for(const back of (royal?[0,1]:[ct<0?1:0])){
        if(!pair[back]){
          const cv=node?new ctx.canvas.constructor(400,800):document.createElement('canvas');
          cv.width=400;cv.height=800;
          const x=cv.getContext('2d');P.draw(x,img,atlas,200,800,800,180*back,false,1,false);
          pair[back]=x.getImageData(0,0,400,800).data;
        }
      }
      tex=pair[royal?0:ct<0?1:0];veil=pair[1];
    }
    const from=atlas?marks[atlas][0]+5:0;
    const to=royal?788:sari?735:wide?665:atlas==='potter'?530:atlas==='king'?488:536;
    const start=max(0,Math.floor(top-(sh+2)*units)),end=min(h,Math.ceil(top-hem*units));
    for(let j=start;j<end;j++){
      const y=(top-j-.5)/units,skirt=y<belt;
      const p=min(1,max(0,(y-hip)/(sh-hip))),u=max(0,(belt-y)/max(1,belt-hem));
      const mid=waist*(wide?13:9.5),edge=royal?16.4:g.frock?17:sari?16:wide?16:robe?12:10;
      const ripple=(tailored||!atlas)&&(sari||g.frock)?(g.gait||0)*u*u:0;
      const r=tailored?(skirt?mid+(edge*waist-mid)*Math.pow(u,.79):
        mid+(side+1.05-mid)*p*p+(sari?1.9:1.05)*Math.sin(p*PI*2+2.85)*sin(PI*p)):skirt?mid+(edge*waist-mid)*u:mid+(side+1.7-mid)*p*p;
      const rx=r*(y>sh-2?Math.sqrt(max(.01,1-((y-sh+2)/4)**2)):1),rz=rx*(tailored?.72:.79)+ripple*2.6;
      const center=(shift*ct+forward*sn)*p+1.25*ripple*sin(g.phase),z0=(forward*ct-shift*sn)*p+.085*y;
      const span=Math.hypot(rx*ct,rz*sn),slope=ct*sn*(rz*rz-rx*rx)/(span*span);
      const a=max(0,Math.floor((center-span)*units-left)),b=min(w,Math.ceil((center+span)*units-left));
      const tv=royal?(skirt?340+(to-340)*u:from+(340-from)*(sh+2-y)/(sh+2-belt)):from+(to-from)*(sh+2-y)/(sh+2-hem);
      const sw=royal?(skirt?41+28*Math.min(1,u*5)+32*u**5:36+8*p):tailored?(sari?62+u*43:67+14*u):skirt?(wide?84:sari?55+u*58:56):56+12*p;
      for(let i=a;i<b;i++){
        const x=(i+left+.5)/units-center,f=x/span;
        if(abs(f)>1)continue;
        const front=Math.sqrt(1-f*f),z=slope*x+front*rx*rz/span,n=j*w+i;
        if(!g.coverLegs&&z+z0<zbuf[n])continue;
        const local=(ct*x-sn*z)/rx;
        let col=skirt&&sari?cloth:shirt;
        const stripe=(local-(.85-1.64*p));
        if(abs(y-belt)<1.15||y-hem<1.4||(sari&&!skirt&&abs(stripe)<.29))col=trim;
        if(!atlas&&!sari&&!g.frock&&!skirt){
          const neck=sh+1-y;
          if((z*ct+x*sn)>0&&neck>=0){
            const v=abs(local),button=abs(neck-8-4*Math.round((neck-8)/4));
            if(neck<5&&abs(v-(.53-.086*neck))<.105)col=trim;
            if(neck>5&&neck<21&&v<.095&&v*v*85+button*button<.58)col=trim;
          }
        }
        if(!atlas&&robe){
          const border=y-hem;
          if(abs(border-2.1)<.23||abs(y-belt-1.85)<.24)col=trim;
          if(sari&&!skirt&&abs(abs(stripe)-.195)<.047)col=shirt;
          if(skirt&&(g.regal||sari||g.frock)){
            const xmot=local*6,ymot=border-4.3;
            const diamond=abs(xmot-Math.round(xmot))*2.9+abs(ymot);
            if(diamond<.86&&diamond>.36)col=trim;
          }
        }
        const shade=(tailored?.66+.08*Math.cos(f*2.6)+.055*Math.cos(local*27)*u:.71)+.29*front-.19*f+(skirt?.06*u*cos(26*local):0);
        const uv=(Math.floor(tv)*400+Math.floor(200+(!royal&&ct<0?-1:1)*sw*local))*4;
        const patterned=tex&&tex[uv+3]>220&&!(atlas==='potter'&&y-hem<.62);
        for(let c=0;c<3;c++)pixels[n*4+c]=shade*(patterned?tex[uv+c]:col[c]);
        pixels[n*4+3]=255;zbuf[n]=z+z0;
      }
    }
    if(royal&&g.coverLegs)royalVeil(g,D,veil);
  }
  // Plan an editable gesture on an unoccupied interval. Existing keys are never moved.
  function presentItem(layer,side,start,duration,accent=.43){
    const error=message=>({error:message});
    if(layer.locked)return error('पहले परत का लॉक खोलें।');
    if(!['R','L'].includes(side)||!layer.grips?.[side])return error('पहले इस हाथ में सामान चुनें।');
    if(layer.gripTrack?.some(k=>k&&typeof k==='object'&&side in k))return error('इस हाथ में सामान बदलने की टाइमिंग पहले से है।');
    const dt=min(duration,layer.dur-start);
    if(!Number.isFinite(dt)||!Number.isFinite(start)||start<0||dt<1.2)return error('इस हरकत के लिए कम से कम 1.2 सेकंड चाहिए।');
    const end=start+dt,at=sample(layer,start),joints={...layer.joints};
    const item=layer.grips[side],level=['cup','spoon','staff','torch','knife'].includes(item);
    const peak=max(.28,min(.60,Number.isFinite(accent)?accent:.43));
    // The 3D hand has its own carrying orientation. Don't apply the
    // illustrated palm's 25 degree offset or fold the bloom into the arm.
    const wrapped=['hand','auto','level'].includes(layer.gripMode?.[side]);
    const present=wrapped&&item==='flower';
    const sideSign=side==='R'?1:-1;
    // Anticipate, lead with shoulder, follow with wrist, settle and return.
    for(const [joint,rest,high,delay] of [
      ['arm',20,level?32:present?34:51,-.07],['reach',24,level?36:41,-.035],
      ['bend',45,level?53:55,0],['wrist',0,level?0:wrapped?-11:32,.05],['twist',wrapped?0:25,wrapped?-4*sideSign:level?25:8,.075],
      ...(item==='flower'&&!joints[side+'propPitch']?.length?[['propPitch',0,present?-6:18,.10]]:[])
    ]){
      const k=side+joint,track=joints[k]||[];
      if(!Array.isArray(track)||track.some(p=>!p||!Number.isFinite(p.t)||p.t>start&&p.t<end)||
         track.some(p=>p.t<start)&&track.some(p=>p.t>start)&&!track.some(p=>p.t===start)||
         track.some(p=>p.t<end)&&track.some(p=>p.t>end)&&!track.some(p=>p.t===end))
        return error('यहाँ हाथ की गति पहले से तय है। खाली समय चुनें।');
      const base=at[k]??rest,goal=level&&['wrist','twist'].includes(joint)?base:high;
      const [lo,hi]=bounds[k],crest=peak+delay;
      const keys=[[0,0],[crest*.30,-.09],[crest,1],[crest+(1-crest)*.32,.62],
                  [crest+(1-crest)*.57,.81],[1,0]];
      const extra=keys.map(([p,f])=>({t:p===0?start:p===1?end:start+p*dt,v:max(lo,min(hi,base+(goal-base)*f))}))
        .filter(q=>!track.some(p=>abs(p.t-q.t)<.0001));
      joints[k]=track.concat(extra).sort((a,b)=>a.t-b.t);
    }
    return {joints};
  }
  const api={pawGroups,hoofGroups,presentItem,garment,paintHead,groups,elephantGroups,rabbitGroups,pandaGroups,bounds,sample,set,items,arm,grip,marks,face};
  if(node)module.exports=api;else root.SVSMotion=api;
})(this);

// Texture-preserving lip shapes for the illustrated actor faces.
// Keep the original lips/moustache in closed/rest cues; only paint the inner mouth.
(function(root){
  'use strict';
  const M=typeof module!=='undefined'&&module.exports?module.exports:root.SVSMotion;
  const base=M.face,{max,min,PI}=Math;
  M.face=function(c,k,view,mouth,blink,gaze=0){
    base(c,k,view,null,blink,gaze);
    const f=M.marks[k]?.[view+1];if(!f||!mouth)return;
    // Only the queen's front/three-quarter emotional closed cues may repaint
    // the original smile. All other low-openness cues keep existing art.
    const queenPause=k==='queen'&&view<2&&['sad','cry','shy','scared','confused','angry','surprised'].includes(mouth.emotion);
    if(mouth[0]<.075&&!queenPause)return;
    // The queen's original portrait has a painted smile. Blend the corners
    // into the cheeks before drawing a closed, rounded or open speaking pose.
    if(k==='queen'&&view<2&&mouth){
      const [x,y,w]=f, [op,spread,round]=mouth;
      const worried=['sad','cry','shy','scared','confused'].includes(mouth.emotion);
      const bright=mouth.emotion==='happy',surprise=mouth.emotion==='surprised';
      if(op<.03&&!worried&&!surprise&&mouth.emotion!=='angry')return;
      c.save();c.translate(x,y+1);if(view)c.rotate(.098);
      c.scale(w,w*.56);
      const fade=c.createRadialGradient(0,0,.36,0,0,1.39);
      fade.addColorStop(0,'#ffb585');fade.addColorStop(.63,'#f9aa76');fade.addColorStop(1,'rgba(239,151,87,0)');
      c.fillStyle=fade;c.fillRect(-1.44,-1.42,2.88,2.84);
      c.scale((.56+.59*spread)*(1-.42*round),1/.56);
      const arc=worried?-.22:mouth.emotion==='angry'&&op<.075?-.08:bright?.18:surprise?0:.06,h=Math.min(.58,op*.92);
      c.beginPath();c.moveTo(-1,-arc*.6);
      c.quadraticCurveTo(0,arc-h*.96,1,-arc*.6);
      c.bezierCurveTo(.52,arc*.6+h*1.25,-.52,arc*.6+h*1.25,-1,-arc*.6);
      c.lineWidth=.112;c.lineJoin='round';c.strokeStyle='#b94942';c.stroke();
      c.fillStyle='#5b1723';c.fill();c.clip();
      if(h>.13&&round<.68){c.fillStyle='#fff3df';c.fillRect(-.79,-.51,1.58,.48)}
      if(h>.21){c.fillStyle='#e57279';c.beginPath();c.ellipse(0,h*1.06,.7,.18,0,0,2*Math.PI);c.fill()}
      c.restore();return;
    }
    const [x,y,w]=f,open=max(0,min(.72,+mouth[0]||0)),spread=max(0,min(1,+mouth[1]||0)),round=max(0,min(1,+mouth[2]||0));
    const rx=w*(.38+.37*spread)*(1-.30*round),ry=max(.7,w*open*.39);
    c.save();c.translate(x,y+(k==='king'?4.2:k==='elder'?2.3:1.2));
    if(k==='mother'||k==='boy'||k==='girl')c.rotate(-.13);
    c.beginPath();c.moveTo(-rx,0);
    c.bezierCurveTo(-rx*.5,-ry*.77,rx*.5,-ry*.77,rx,0);
    c.bezierCurveTo(rx*.58,ry*1.52,-rx*.58,ry*1.52,-rx,0);
    const shade=c.createLinearGradient(0,-ry,0,ry*1.6);
    shade.addColorStop(0,'#391923');shade.addColorStop(1,'#6c2631');
    c.fillStyle=shade;c.fill();c.clip();
    if(open>.27&&round<.65){
      c.fillStyle='#f4dfcf';c.beginPath();c.ellipse(0,-ry*.40,rx*.78,ry*.29,0,0,2*PI);c.fill();
    }
    if(open>.37){
      c.fillStyle='#b95f65';c.beginPath();c.ellipse(0,ry*.82,rx*.49,ry*.32,0,0,2*PI);c.fill();
    }
    c.restore();
  };
})(typeof globalThis!=='undefined'?globalThis:this);
// Replace the open smile of the two child portraits even during silent cues.
(function(M){
  const original=M.face;
  M.face=function(c,k,v,mouth,blink,gaze){
    if((k!=='mother'&&k!=='boy'&&k!=='girl')||v>1)return original(c,k,v,mouth,blink,gaze);
    original(c,k,v,null,blink,gaze);
    const boy=k==='boy',[x,y,w]=M.marks[k][v+1];
    if(k!=='mother'&&blink>=.35&&Number.isFinite(mouth?.eyeTime)){
      const t=mouth.eyeTime,down=['sad','cry','shy'].includes(mouth.emotion);
      const spots=boy?(v?[[12,123,9.4],[56,117,6.6]]:[[-23,123,10],[31,120,9.8]]):
        (v?[[25,112,10],[68,101,7]]:[[-24,115,11],[34,110,11]]);
      const focus=1.3*Math.tanh(4*Math.sin(t*2.6))+.5*Math.sin(7*t);
      for(const [u,h,r] of spots){
        c.save();c.translate(u,h);c.scale(r,r);
        c.beginPath();c.ellipse(0,0,1.03,1.07,0,0,Math.PI*2);c.clip();
        c.fillStyle='#fff2df';c.fill();
        c.translate(focus*.09,down?.32+.055*Math.sin(t*3):-.025+.065*Math.sin(t*2.3));
        const iris=c.createRadialGradient(0,.6,.04,0,0,1.04);
        iris.addColorStop(0,'#ad5822');iris.addColorStop(.75,'#562815');iris.addColorStop(1,'#25100c');
        const dot=(a,b,d,color)=>{c.beginPath();c.arc(a,b,d,0,Math.PI*2);c.fillStyle=color;c.fill()};
        dot(0,0,1.02,iris);dot(0,0,.67,'#160e11');
        dot(.32,-.42,.19,'#fff');dot(.57,-.13,.075,'#fff4dd');c.restore();
      }
    }
    c.save();c.translate(x,y+(boy?1:-1));c.rotate(v?-.17:-.07);
    c.scale(w,boy?w:w*.79);
    const skin=c.createRadialGradient(0,0,.52,0,0,1.26);
    const color=k==='mother'?'244,151,94':boy?'255,176,114':'255,183,138';
    skin.addColorStop(0,'rgb('+color+')');skin.addColorStop(.56,'rgb('+color+')');skin.addColorStop(1,'rgba('+color+',0)');
    c.save();c.scale(1,.54);c.fillStyle=skin;c.fillRect(-1.3,-1.3,2.6,2.6);c.restore();
    const mood=mouth?.emotion;
    const worried=['sad','cry','scared','shy','confused'].includes(mood),surprise=mood==='surprised';
    const [a,b,r]=mouth||[0,.72,0],open=Math.min(.57,a*.89),rx=(.52+b*.47)*(1-.43*r)*(surprise?.76:1);
    const curve=worried?-.15:surprise||mood==='angry'||mood==='thinking'?0:mood==='neutral'?.065:.18;
    c.scale(rx,1);c.beginPath();
    if(r>.46&&open>.06){
      c.ellipse(0,.04,.91,open*1.12,0,0,2*Math.PI);
    }else{
    c.moveTo(-1,-curve*.7);
    c.quadraticCurveTo(0,curve-open*.64,1,-curve*.7);c.bezierCurveTo(.58,curve*.48+open*1.14,-.65,curve*.48+open*1.14,-1,-curve*.7);
    }
    c.lineWidth=.071;c.lineJoin='round';c.strokeStyle='#aa4934';c.stroke();c.fillStyle='#481c23';c.fill();c.clip();
    if(open>.13&&r<.7){c.fillStyle='#fff4e3';c.fillRect(-.89,-.3,1.78,.33)}
    if(open>.22){c.fillStyle='#ed8581';c.beginPath();c.ellipse(0,open*1.1,.72,.17,0,0,7);c.fill()}
    c.restore();
  };
})(typeof module!=='undefined'&&module.exports?module.exports:globalThis.SVSMotion);
