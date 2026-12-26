// Smart Video Studio • orthographic, depth-buffered 3D characters.
// Surface primitives are ellipsoids in model space. For each pixel solve the
// front ray intersection, then light its analytic normal. Works in Canvas2D
// and in the Node render kit, without a GPU, downloads or an external service.
(function(root){
  'use strict';
  const {sin,cos,sqrt,PI,abs,min,max}=Math;
  const colors=new Map();
  function rgb(col){
    if(colors.has(col))return colors.get(col);
    const n=parseInt((/^#[a-f0-9]{6}$/i.test(col)?col:'#895337').slice(1),16);
    const v=[n>>16,n>>8&255,n&255];
    if(colors.size>512)colors.clear();
    colors.set(col,v);return v;
  }
  const ink='#271c2b',white='#fff6e8',gold='#f6b330',red='#d43842';
  const cache=[];
  function surface(ctx,w,h){
    let slot=cache.find(v=>v.w===w&&v.h===h);
    if(!slot){
      const canvas=typeof document==='undefined'?new ctx.canvas.constructor(w,h):document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      const pen=canvas.getContext('2d');
      slot={canvas,pen,w,h,image:pen.createImageData(w,h),z:new Float32Array(w*h)};
      // Bound retained memory when animating zoom on small devices.
      while(cache.length && (cache.length>=4 || cache.reduce((s,v)=>s+v.w*v.h,w*h)>3700000))cache.shift();
      cache.push(slot);
    }
    slot.z.fill(-Infinity);slot.image.data.fill(0);return slot;
  }
  function draw(ctx,sp,st,opt,pose,mouth,box){
    if(!(st.h>0))return;
    const node=typeof module!=='undefined'&&module.exports;
    const M=node?require('./motion.js'):root.SVSMotion;
    const J=st.joints||{},rad=PI/180,atlas=sp.atlas,portrait=atlas&&st.portrait;
    const costume={
      potter:["#078481","#ffde9a","#e8b55b"],
      king:['#243a98','#f98a16','#ffbe38'],elder:['#991328','#ffe2af','#ffc653'],
      queen:['#05764f','#037348','#e5a441'],mother:['#ab2920','#eda323','#c03920'],
      boy:['#0b9294','#ffdfb4','#dfaf58'],girl:['#e73b55','#ee4658','#ffb32a']
    }[atlas];
    const t=st.lt||0,kind=sp.kind,person=kind==='human',act=st.action||'idle';
    const turn=(Number.isFinite(+st.yaw)?+st.yaw:person?19:54)*PI/180;
    // Camera elevation is opt-in so all existing scene renders keep their projection.
    const ct=cos(turn),sn=sin(turn),tilt=Number.isFinite(st.pitch)?max(-65,min(65,st.pitch))*rad:.085,up=cos(tilt),down=sin(tilt);
    const elevated=abs(tilt-.085)>.035;
    const move=act==='walk'||act==='run',phase=t*(act==='run'?10:6);
    const step=move?sin(phase):0;
    const scale=st.h*(person?box.h/1.05:box.h)/100;
    const tr=ctx.getTransform(),density=Math.hypot(tr.a,tr.b)||1;
    const units=max(.12,scale*density);
    const shapes=[];
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    // Projection onto screen coordinates with depth toward the viewer.
    const view=([x,y,z])=>[ct*x+sn*z,up*y-down*(ct*z-sn*x),down*y+up*(ct*z-sn*x)];
    let transform=null,headPatch=null,dress=null;
    const model=p=>transform?transform(p):p;
    const baseAxes=[[1,0,0],[0,1,0],[0,0,1]],axes=baseAxes.map(view);
    // The studio's turned face rotates surface axes as well as landmarks.
    // Legacy portrait and puppet scenes retain their original rendering.
    const rotateAxes=st.pitch!=null||J.headPitch!=null;
    const modelVector=v=>{if(!rotateAxes||!transform)return v;const a=transform(v),b=transform([0,0,0]);return a.map((x,i)=>x-b[i]);};
    function shape(center,columns,color,shine){
      let xx=0,xy=0,yy=0,xz=0,yz=0,zz=0;
      for(const [v,q] of columns){
        const [a,b,c]=v;
        xx+=q*a*a;xy+=q*a*b;yy+=q*b*b;xz+=q*a*c;yz+=q*b*c;zz+=q*c*c;
      }
      const det=xx*yy-xy*xy;
      if(!(det>1e-10))return;
      const A=yy/det,D=xx/det,E=-xy/det,dx=xz*A+yz*E,dy=yz*D+xz*E;
      const [x,y,z]=view(model(center)),rx=sqrt(xx),ry=sqrt(yy);
      left=min(left,x-rx);right=max(right,x+rx);bottom=min(bottom,y-ry);top=max(top,y+ry);
      shapes.push({x,y,z,rx,ry,A,D,E,dx,dy,dz:sqrt(max(0,zz-xz*dx-yz*dy)),color:rgb(color),shine});
    }
    function ball(x,y,z,a,b,c,col,gloss=.08){
      const basis=rotateAxes&&transform?baseAxes.map(v=>view(modelVector(v))):axes;
      shape([x,y,z],[[basis[0],a*a],[basis[1],b*b],[basis[2],c*c]],col,gloss);
    }
    function rod(a,b,r,col,gloss=.08){
      const v=b.map((n,i)=>n-a[i]),len=Math.hypot(...v);
      const dir=view(modelVector(v.map(n=>n/(len||1))));
      shape(a.map((n,i)=>n+v[i]*.5),[[[1,0,0],r*r],[[0,1,0],r*r],[[0,0,1],r*r],[dir,(len*.5+r)**2-r*r]],col,gloss);
    }
    const dot=(v,r,c,g)=>ball(...v,r,r,r,c,g);
    function limb(a,b,r,col){
      const mid=a.map((v,i)=>(v+b[i])/2);
      rod(a,mid,r,col);rod(mid,b,r*.96,col);
      dot(a,r*.87,col);dot(b,r*.83,col);
    }
    const lift=person?pose.lift+(J.lift||0):(act==='jump'?18*max(0,sin(t*5)):abs(step)*2);
    const gait=move?(st.stride??1):0;
    const bounce=lift+(move?gait*(1.9*Math.sin(phase)**2-.85):.38*sin(t*3));
    const face=opt.expr,smile=['happy','laugh','love'].includes(face),scared=face==='scared'||face==='surprised';
    const hair=sp.hair.color,skin=atlas==='potter'?'#de9056':costume?'#ffb171':sp.skin,shirt=costume?.[0]||sp.outfit.top,cloth=costume?.[1]||sp.outfit.bottom,trim=costume?.[2]||sp.outfit.accent,acc=sp.acc;
    if(J.blink!=null)opt.blink=1-J.blink/100;
    function eyes(x,y,z,gap,r,curve=0){
      for(const d of [-1,1]){
        const X=x+d*gap,Y=y+curve*d,b=max(.08,opt.blink*(scared?1.34:1));
        const brow=face==='angry'?.9:face==='sad'||scared?-.76:0;
        if(b>.2){
          ball(X,Y,z,r,r*1.17*b,.63*r,white);
          ball(X+(J.gaze||0)*r*.003,Y,z+.48*r,r*.68,r*.93*b,r*.34,sp.horror?'#dc253a':sp.eye,.17);
          ball(X+(J.gaze||0)*r*.003,Y,z+.72*r,.42*r,.68*r*b,.2*r,ink);
          ball(X-.23*r,Y+.35*r*b,z+.91*r,.2*r,.2*r,.09*r,'#ffffff');
        }else ball(X,Y,z+.35*r,r,.11*r,.24*r,ink);
        if(person)rod([X-d*r*.87,Y+1.63*r-brow,z-.16*r],[X+d*r*.91,Y+1.69*r+brow,z-.2*r],.2*r,ink);
      }
    }
    function lips(x,y,z,r){
      const open=mouth[0]*r*1.5,w=r*(mouth[1]*1.7+.16);
      const slope=smile?.38:face==='sad'||face==='angry'?-.36:0;
      if(open>.04){
        ball(x,y,z,w,open+.18*r,.29*r,'#521c29');
        ball(x,y-.54*open,z+.24*r,w*.63,.28*open,.08*r,'#ef6f74');
        if(open>.52*r)ball(x,y+.6*open,z+.23*r,w*.75,.13*open,.1*r,white);
      }else for(const d of [-1,1])rod([x,y,z+.12*r],[x+d*w,y+slope*r,z],.105*r,'#762e32');
    }
    if(person){
      const child=sp.body==='child',female=sp.fem,old=sp.body==='elder';
      const w=sp.wide||1,g=sp.head||1,hs=(child?1.15:1)*g;
      const sits=pose.sit,hip=(sits?22:child?36:40)+bounce;
      const lean=pose.lean+(J.lean||0)*rad,th=child?27:29,sh=hip+th*cos(lean),forward=th*sin(lean),sway=(J.sway||0)*rad;
      const shift=sin(sway)*th;
      const hx=shift+pose.dx*.28,hy=sh+15.6+2*(hs-1)+.65*sin(t*2)+pose.head*3,hz=forward+3*sin(lean);
      const headRadius=11.85*hs,side=(atlas==='elder'?13:10.2)*w;
      const robe=['saree','frock','salwar','kurta_dhoti','kurta_pajama'].includes(sp.outfit.style);
      for(const d of [-1,1]){
        const s=d>0?'L':'R',vals=pose.leg[d>0?'f':'b'],swing=vals[0]+(J[s+'hip']||0)*rad,bend=vals[1]-(J[s+'knee']||0)*rad;
        const x=d*4.8*w;
        const knee=[x+d*(pose.front?2:0),hip-(sits?1:hip*.44)*cos(swing),sin(swing)*(sits?18:16)];
        const foot=[x+d*(pose.front?3:0),3+lift+(move?max(0,cos(phase)*d)*(act==='run'?8:3):0),sits?20:knee[2]+sin(swing+bend)*16];
        if(J[s+'hip']!=null||J[s+'knee']!=null||J[s+'hipOut']!=null){
          const n=(hip-3-lift)*.5,o=max(-30,min(70,+J[s+'hipOut']||0))*rad;
          knee[0]+=d*n*sin(o)*cos(swing);knee[1]=hip-n*cos(swing)*cos(o);knee[2]=n*sin(swing);
          if(o)foot[0]=knee[0]+d*n*sin(o*.45)*cos(swing+bend);
          foot[1]=max(3,knee[1]-n*cos(swing+bend)*cos(o*.45));foot[2]=knee[2]+n*sin(swing+bend);
        }
        // Alternating stance and swing. Plant the heel, roll the toe and solve the knee in the sagittal plane.
        let toePitch=0;
        if(move&&!sits&&J[s+'hip']==null&&J[s+'knee']==null&&J[s+'hipOut']==null){
          const u=((phase/(2*PI)+(d<0?.5:0))%1+1)%1, contact=u<.54;
          const p=contact?u/.54:(u-.54)/.46,arc=contact?0:sin(PI*p)**2;
          const stepLength=(act==='run'?13:9.4)*(child?.91:1);
          foot[0]=x;foot[1]=3+lift+arc*gait*(act==='run'?10:5.7);
          foot[2]=stepLength*gait*(contact?1-2*p:-cos(PI*p)-(.46/.54)*sin(2*PI*p)/PI);
          toePitch=gait*(contact?.14*cos(PI*p):-.38*sin(PI*p*2)-.14*cos(PI*p));
          const dy=hip-foot[1],dz=foot[2],dist=Math.hypot(dy,dz)||1;
          const reach=(child?17.05:19.1),offset=Math.sqrt(max(0,reach*reach-dist*dist/4));
          knee[0]=x;knee[1]=hip-dy/2+offset*dz/dist;knee[2]=dz/2+offset*dy/dist;
        }
        limb([x,hip,0],knee,4.65,cloth);limb(knee,foot,3.72,cloth);
        const a=J[s+'ankle']==null?toePitch:J[s+'ankle']*rad;
        const toe=[foot[0],foot[1]+4*sin(a),foot[2]+5*cos(a)];
        rod(foot,toe,3.48,atlas?'#813220':'#4b3029');
        ball(...toe,3.38,2.7,3.7,atlas?gold:'#583332',.26);
        ball(foot[0],foot[1]-1.7,foot[2]+2,3.91,1.19,6.75,ink);
      }
      const waist=(sp.waist||1)*w;
      const sari=atlas?['queen','mother','girl'].includes(atlas):sp.outfit.style==='saree';
      const hem=sits?hip-6:sari?6+lift:atlas==='elder'?18+lift:robe?hip-11:hip;
      if(!elevated){
        dress={hip,hem,sh,shift,forward,waist,side,sari,atlas,img:portrait,shirt:rgb(shirt),cloth:rgb(cloth),trim:rgb(trim),ct,sn,robe};
        left=min(left,-22);right=max(right,22);
      }else{
        // The detailed front/side fabric raster assumes the usual camera height.
        // At elevated views, use solid model-space garment geometry so the
        // costume turns and occludes correctly instead of stretching a bitmap.
        rod([0,hip+1,0],[shift,sh-5,forward],10*waist,shirt);
        ball(shift,sh-3,forward,side+2.25,7.1,7.5,shirt);
        ball(0,hip+5,0,10.1*waist,1.4,9.99*waist,trim,.3);
        if(robe||sari){
          const len=max(6,hip-hem);
          ball(0,hip-len*.35,0,(sari?15:13)*waist,len*.82+3,9,sari?cloth:shirt);
          ball(0,hip-len*.95,0,11.8*waist,2.1,8.6,trim,.22);
        }
        if(sari||acc.crown){
          rod([shift-side*.8,sh,forward+5],[side*.81,hip+6,7.2],3.1,trim,.24);
          rod([shift-side*.62,sh,forward+7.5],[side*.94,hip+7,9.4],.62,gold,.6);
        }
      }
      if(!portrait){
        for(let j=-9;j<=9;j++){
          const p=j/9;
          dot([shift+7*p,sh-8+5*p*p,forward+9.8*waist-3*p*p],.76,acc.crown?gold:trim,.58);
        }
        dot([shift,sh-9,forward+9.8*waist],1.48,gold,.5);
        dot([shift,sh-9,forward+10.8*waist],.95,'#18786f',.56);
      }
      limb([shift,sh,forward],[hx,hy-5,hz],4.6,skin);

      for(const d of [-1,1]){
        const angles=pose.arm[d>0?'f':'b'],a=angles[0],b=angles[1];
        const shoulder=[shift+d*side,sh-2,forward],arm=child?12:14;
        const sideAction=['wave','dance','cheer','scared','explain','jump'].includes(act);
        const dx=sideAction?sin(a)*arm:d*2.4;
        const elbow=[d*side+dx,sh-2-cos(a)*arm,forward+(sideAction?1:sin(a)*arm)];
        const hand=[elbow[0]+(sideAction?sin(a+b)*11:-d*1.7),elbow[1]-cos(a+b)*12,elbow[2]+(sideAction?5:sin(a+b)*12)];
        if(pose.namaste||act==='bow'){
          elbow.splice(0,3,d*12,sh-13,forward+7);hand.splice(0,3,d*1.64,sh-3,forward+12);
        }
        if(act==='think'||act==='cry'){
          if(d>0||act==='cry'){elbow.splice(0,3,d*11,sh-7,forward+9);hand.splice(0,3,d*(act==='cry'?5:1),hy-(act==='cry'?1:10),hz+12)}
        }
        if(act==='point'&&d>0){elbow.splice(0,3,side+10,sh,forward+8);hand.splice(0,3,side+20,sh+1,forward+15)}
        const s=d>0?'L':'R',item=st.grips?.[s];
        if(move&&!item&&J[s+'reach']==null&&J[s+'arm']==null&&J[s+'bend']==null){
          const swing=-d*cos(phase)*gait*(act==='run'?.66:.37);
          elbow.splice(0,3,shoulder[0]+d*2,shoulder[1]-arm*cos(swing),forward+arm*sin(swing));
          const bend=swing+.22+(act==='run'?.88:.12)*gait;
          hand.splice(0,3,elbow[0]-d,elbow[1]-arm*.9*cos(bend),elbow[2]+arm*.9*sin(bend));
        }
        if((item&&['idle','none','sit','talk','walk','run'].includes(act))||['arm','reach','bend'].some(k=>J[s+k]!=null)){
          const chain=M.arm(J,s,d,shoulder,arm,item);
          elbow.splice(0,3,...chain.elbow);hand.splice(0,3,...chain.hand);
        }else{
          elbow[0]+=shift;hand[0]+=shift;
        }
        limb(shoulder,elbow,3.56,atlas==='king'?skin:shirt);
        limb(elbow,hand,2.52,atlas==='elder'?shirt:skin);
        dot(elbow,3.15,atlas==='potter'?shirt:trim,.28);
        const cuff=hand.map((n,i)=>n*.76+elbow[i]*.24);
        if(atlas!=='potter')dot(cuff,2.86,trim,.48);
        if(pose.namaste&&!item)ball(...hand,1.76,4.43,2.8,skin);
        else M.grip({rod,ball,dot},d,hand,s,J,item,skin);
        if(!item&&act==='point'&&d>0)rod(hand,[hand[0]+5,hand[1]+1,hand[2]+3],1.23,skin);
        if(!item&&acc.stick&&d<0)rod([hand[0],lift,hand[2]],[hand[0],hand[1]+8,hand[2]],1.04,'#91532b');
      }
      // Face landmarks and hair are positioned on the head surface.
      const r=headRadius;
      const headYaw=(J.turn||0)*rad,headTilt=(J.tilt||0)*rad+(pose.head||0)*.42,headPitch=max(-55,min(55,+J.headPitch||0))*rad;
      if(portrait){
        const anchor=view([hx,sh+1.7+pose.head*3,hz]);
        const size=(child?32:atlas==='elder'?31:28);
        headPatch={anchor,size,emotion:face,gaze:J.gaze,yaw:turn/rad+(J.turn||0),tilt:headTilt+(atlas==='mother'?-.195:atlas==='potter'?-.09:0)*Math.sign(turn)};
        left=min(left,anchor[0]-size*1.25);right=max(right,anchor[0]+size*1.25);
        top=max(top,anchor[1]+size*1.25);
      }else{
      transform=([x,y,z])=>{
        const u=cos(headYaw)*(x-hx)+sin(headYaw)*(z-hz),v=y-hy,w=(z-hz)*cos(headYaw)-(x-hx)*sin(headYaw);
        const a=v*cos(headPitch)-w*sin(headPitch),b=v*sin(headPitch)+w*cos(headPitch);
        return [hx+u*cos(headTilt)-a*sin(headTilt),hy+a*cos(headTilt)+u*sin(headTilt),hz+b];
      };
      ball(hx,hy+1,hz,r,r*1.1,r,skin);
      ball(hx,hy-r*.32,hz+r*.19,r*.87,r*.77,r*.82,skin);
      for(const d of [-1,1])ball(hx+d*r*.42,hy-r*.24,hz+r*.6,r*.41,r*.34,r*.32,skin);
      const eyeY=hy+.4+pose.head*8;
      for(const d of [-1,1]){
        ball(hx+d*r*.98,hy-.8,hz,2.31,3.21,1.92,skin);
        if(acc.earrings)dot([hx+d*r,hy-3.55,hz+1],1.45,gold,.5);
      }
      const style=sp.hair.style;
      ball(hx,hy+1,hz-3,r*1.03,r*1.15,r*.91,hair);
      if(style!=='bald'&&style!=='none'){
        ball(hx,hy+r*.71,hz-1,r*1.06,r*.58,r*1.04,hair);
        for(let i=-2;i<=2;i++)ball(hx+i*r*.36,hy+r*(.8+.07*cos(i)),hz+5.2-abs(i),r*.35,r*(style==='spiky'?.55:.36),r*.34,hair);
        if(style==='bun'||style==='braid')dot([hx,hy+(style==='bun'?10:0),hz-r],6.6,hair);
        if(style==='braid'||style==='twotails'||style==='long') for(const d of style==='braid'?[-1]:[-1,1]){
          for(let j=0;j<6;j++)dot([hx+d*(r-.7)+sin(j*.7+t*2)*.75,hy-j*4.3,hz-3.2-j],(style==='long'?5.4:4.1)-j*.26,hair);
        }
      }
      if(acc.turban)for(let i=0;i<4;i++)ball(hx,hy+r*(.65+i*.23),hz, r*(1.15-.08*i),r*.37,r*(1.1-.07*i),acc.turban);
      if(acc.cap){
        ball(hx,hy+r*.92,hz,r*1.14,r*.53,r*1.15,shirt);
        ball(hx,hy+r*.74,hz+r*.84,r,1.4,r*.81,trim);
      }
      if(acc.medal){
        const n=acc.beads||5;
        for(let i=-n;i<=n;i++){
          const d=i/n;
          dot([d*8,sh-10+6*d*d,forward*.8+10*waist-3*d*d],.94,acc.medal,.6);
        }
        dot([0,sh-12,forward*.7+10*waist],2.05,acc.medal,.55);
        dot([0,sh-12,forward*.7+10*waist+1.5],1.14,trim,.45);
        for(const d of [-1,1])if(acc.earrings)dot([hx+d*r,hy-5.7,hz+1],1.18,trim,.55);
      }
      if(acc.crown){
        const metal=acc.crown==='silver'?'#cbd8ee':gold;
        for(let i=0;i<12;i++){
          const a=i*PI/6,x=hx+sin(a)*r,z=hz+cos(a)*r;
          rod([x,hy+r*.72,z],[x,hy+r*(i%2?1.22:1.54),z],r*.27,metal,.5);
          dot([x,hy+r*.93,z+cos(a)*2.65],1.28,i%2?'#07877c':red,.58);
        }
        ball(hx,hy+r*.76,hz,r*1.27,1.92,r*1.27,metal,.56);
      }
      eyes(hx,eyeY,hz+r*.895,r*.397,r*.266,pose.head*2.2);
      ball(hx,hy-2,hz+r,1.58,1.7,1.92,skin);
      if(acc.glasses)for(const d of [-1,1])for(let i=0;i<16;i++){
        const a=i*PI/8;
        dot([hx+d*r*.375+3.66*cos(a),eyeY+3.55*sin(a),hz+r+1.85],.78,ink);
      }
      if(acc.glasses)rod([hx-1,eyeY,hz+r+1.8],[hx+1,eyeY,hz+r+1.8],.47,ink);
      if(acc.beard||old&&!female)ball(hx,hy-r*.77,hz+r*.52,r*.77,r*.64,r*.45,old?'#e4dbcf':hair);
      if(acc.mustache)for(const d of [-1,1])rod([hx,hy-3.62,hz+r],[hx+d*4.6,hy-4.36,hz+r*.84],acc.mustache==='thin'?.61:1.15,old?'#ece0ce':hair);
      if(acc.tilak||acc.bindi)ball(hx,hy+r*.44,hz+r*.94,.85,acc.tilak?2:1,.68,red);
      lips(hx,hy-r*.49,hz+r*1.03,3.18);
      if(act==='cry')for(const d of [-1,1])ball(hx+4*d,hy-3-(t*7)%6,hz+r*.96,.65,1.2,.55,'#84d6fe',.6);
      transform=null;
      }
    }else{
      creatures({kind,sp,st,t,move,step,phase,bounce,skin,shirt,trim,eyes,lips,ball,rod,limb,dot,box});
    }
    if(!shapes.length)return;
    // Render only visible pixels. The pixel density follows camera zoom and
    // export dimensions, never the size of a cached preview thumbnail.
    const ox=tr.a*st.x+tr.c*st.y+tr.e,oy=tr.b*st.x+tr.d*st.y+tr.f;
    const flip=st.flip?-1:1;
    if(!tr.b&&!tr.c&&tr.a>0&&tr.d>0){
      left=max(left,(flip===1?-ox:ox-ctx.canvas.width)/units);
      right=min(right,(flip===1?ctx.canvas.width-ox:ox)/units);
      bottom=max(bottom,(oy-ctx.canvas.height)/units);top=min(top,oy/units);
    }
    if(right<=left||top<=bottom)return;
    left=Math.floor(left*units)-1;top=Math.ceil(top*units)+1;
    const width=Math.ceil(right*units)-left+1,height=top-Math.floor(bottom*units)+1;
    const w=Math.ceil(width/16)*16,h=Math.ceil(height/16)*16;
    const target=surface(ctx,w,h),pixels=target.image.data,zbuf=target.z;
    for(const q of shapes){
      const {x,y,z,A,D,E,rx,ry,dx,dy,dz,shine}=q,[r,g,b]=q.color;
      const x0=max(0,Math.floor((x-rx)*units-left)),x1=min(width,Math.ceil((x+rx)*units-left));
      const y0=max(0,Math.floor(top-(y+ry)*units)),y1=min(height,Math.ceil(top-(y-ry)*units));
      for(let j=y0;j<y1;j++){
        const v=(top-j-.5)/units-y;
        let k=j*w+x0;
        for(let i=x0;i<x1;i++,k++){
          const u=(left+i+.5)/units-x;
          const part=1-A*u*u-2*E*u*v-D*v*v;
          if(part<=0)continue;
          const root=sqrt(part),depth=z+dx*u+dy*v+dz*root;
          if(depth<=zbuf[k])continue;
          zbuf[k]=depth;
          const nx=dz*(A*u+E*v)-dx*root,ny=dz*(D*v+E*u)-dy*root;
          const inv=1/sqrt(nx*nx+ny*ny+part);
          const key=(-.48*nx*flip+.71*ny+.51*root)*inv;
          const half=max(0,(-.27*nx*flip+.41*ny+.871*root)*inv);
          const rim=max(0,(.73*nx*flip+.42*ny-.29*root)*inv);
          const spec=255*shine*half**24+rim**3*56;
          const light=.56+.5*max(0,key)+.08*ny*inv;
          const idx=k*4;
          pixels[idx]=r*light+spec+4;
          pixels[idx+1]=g*light+spec;
          pixels[idx+2]=b*(light+.04)+spec+5;
          pixels[idx+3]=255;
        }
      }
    }
    if(dress)M.garment(ctx,dress,{pixels,zbuf,left,top,units,w,h},node?require('./palace.js'):root.SVSPalace);
    if(headPatch){
      const palace=node?require('./palace.js'):root.SVSPalace;
      M.paintHead(ctx,headPatch,atlas,portrait,palace,{pixels,zbuf,left,top,units,w,h},st.talking||J.jaw!=null?mouth:null,opt.blink);
    }
    target.pen.putImageData(target.image,0,0);
    ctx.save();ctx.translate(st.x,st.y);ctx.scale(flip,1);ctx.globalAlpha*=st.alpha??1;
    if(!st.noShadow&&!['machhli','ghost'].includes(kind)){
      const sw=st.h*box.w*.47;
      ctx.save();ctx.scale(1,.15);
      const shade=ctx.createRadialGradient(0,0,0,0,0,sw);
      shade.addColorStop(0,'rgba(28,16,41,.45)');shade.addColorStop(1,'rgba(30,18,48,0)');
      ctx.fillStyle=shade;ctx.fillRect(-sw,-sw,sw*2,sw*2);ctx.restore();
    }
    ctx.drawImage(target.canvas,left/density,-top/density,w/density,h/density);
    ctx.restore();
  }
  // Animal proportions are normalized to the original on-stage bounds.
  function creatures(o){
    const {kind:k,sp,st,t,step,phase,bounce,skin,eyes,lips,box}=o;
    const is=names=>names.split(' ').includes(k),bird=is('kabootar maina hans baaz saras bulbul murgi murga tota kauwa chidiya batakh mor');
    const side=max(.55,min(2.1,box.w/box.h));
    const hop=st.action==='sit'?-9:bounce;
    const ball=(x,y,z,a,b,c,col,g)=>o.ball(x,y+hop,z*side,a,b,c*side,col,g);
    const rod=(a,b,r,col)=>o.rod([a[0],a[1]+hop,a[2]*side],[b[0],b[1]+hop,b[2]*side],r,col);
    const mark=sp.outfit.accent;
    if(k==='ghost'){
      const h=sin(t*3)*5;
      ball(0,51+h,0,34,43,37,skin);
      for(let i=-2;i<=2;i++)ball(i*13,22+h+sin(t*4+i)*5,0,10,13,22,skin);
      for(const d of [-1,1])rod([d*25,50+h,0],[d*44,65+h+sin(t*5)*6,3],8,skin);
      eyes(0,62+h,33*side,12,7);lips(0,45+h,37*side,8);return;
    }
    if(k==='saanp'){
      for(let i=0;i<29;i++)ball(5*sin(i*.4+t*3),11+i*1.4,i*2.9-44,4+i*.24,5+i*.17,6,skin);
      rod([0,52,38],[0,78,32],10,skin);ball(0,79,34,20,16,12,skin);
      eyes(0,84+hop,44*side,8,4);lips(0,74+hop,46*side,6);return;
    }
    if(k==='machhli'){
      ball(0,50,0,19,33,36,skin);
      for(const d of [-1,1]){
        rod([0,50,-28],[sin(t*7)*8,50+d*21,-44],9,mark);
        ball(d*17,45,0,5,9,14,mark);
        ball(d*12,59,24,5,5,4,white);ball(d*14,59,25,3,3,3,ink);
      }
      lips(0,48+hop,36*side,7);return;
    }
    const elephant=k==='hathi',rabbit=k==='khargosh',long=is('ghoda gadha oont hiran saras hans mor'),compact=is('kachhua mendhak chuha');
    const torso=compact?34:bird?44:long?53:46;
    const hy=compact?54:rabbit?60:long?83:bird?74:68;
    const hz=bird?14:compact?27:24,hr=long?13:elephant?22:bird?16:compact?18:20;
    const thickness=bird?19:elephant?30:compact?27:22;
    const foot=is('cow bakri bhains bail ghoda gadha oont hiran bhed')?ink:bird?'#e49633':skin;
    const num=bird||k==='bandar'?1:2;
    for(let i=0;i<num;i++)for(const d of [-1,1]){
      const x=d*(bird?7:thickness*.59), z=num===1?0:i?16:-16,reach=d*step*(i?-1:1)*10;
      const bend=st.action==='sit'?12:0;
      rod([x,torso-8,z],[x,9+bend,z+reach],bird?2.2:elephant?10:5.7,bird?foot:skin);
      ball(x,5+bend,z+reach+2, bird?3.4:elephant?11:6.8,4.7,8,foot);
    }
    ball(0,torso,0,thickness,compact?23:bird?26:23,32,k==='kachhua'?'#547438':skin);
    if(is('cow baagh bhed hiran')){
      for(const d of [-1,1])for(let i=-2;i<=2;i++){
        const z=i*10;
        ball(d*thickness*sqrt(1-z*z/1024),torso+2,z,k==='bhed'?7:2.3,k==='baagh'?13:6,k==='baagh'?2:5,k==='bhed'?white:k==='hiran'?'#ffe6bc':ink);
      }
    }
    if(k==='oont')ball(0,72,-8,16,16,14,skin);
    if(k==='sher')ball(0,hy,hz-6,28,29,19,'#9e4b21');
    if(k==='bhed')for(let j=0;j<6;j++)ball(0,torso+18,j*9-22,16,12,9,white);
    if(bird||k==='bandar'){
      for(const d of [-1,1]){
        const wave=st.action==='wave'||st.action==='dance';
        rod([d*16,torso+10,5],[d*(wave?37:19),torso+(wave?15*sin(t*7):-9),-15],bird?8:5,bird?mark:skin);
      }
    }
    if(k==='mor'){
      for(let i=-4;i<=4;i++){
        const x=sin(i*.28)*46,y=57+cos(i*.28)*41;
        rod([0,40,-23],[x,y,-35],7,'#148571');ball(x,y,-32,6,7,3,gold);ball(x,y,-29,4,5,2,'#1b5498');
      }
    }else if(!compact){
      const longTail=is('bandar dog cat lomdi ghoda tota');
      rod([0,torso,-24],[sin(t*4)*7,torso+(longTail?17:7),-42],longTail?6:4,mark);
    }
    rod([0,torso+2,12],[0,hy,hz],long?6:11,skin);
    ball(0,hy,hz,hr,hr,hr,skin);
    if(bird){
      const bill=k==='saras'?22:k==='batakh'?14:9;
      ball(0,hy-4,hz+hr+bill*.44,k==='batakh'?9:5,3.4,bill, is('kauwa chidiya bulbul')?ink:'#ffad26');
      if(is('murga murgi'))for(let i=-1;i<=1;i++)ball(0,hy+hr,i*6+hz,3,5,5,red);
      if(is('mor bulbul'))for(let i=-1;i<=1;i++)rod([0,hy+hr,hz],[i*4,hy+hr+8,hz-4],1.5,mark);
    }else{
      for(const d of [-1,1]){
        if(!compact&&!is('kachhua mendhak')){
          if(is('cow bail bhains bakri hiran')){
            rod([d*10,hy+12,hz],[d*23,hy+26,hz-6],3.5,'#f6d3a1');
            if(k==='hiran')rod([d*17,hy+18,hz],[d*13,hy+30,hz-4],2.3,'#bf8d54');
          }
          if(elephant)ball(d*24,hy,hz-6,16,24,8,skin);
          else if(rabbit||k==='gadha'){
            ball(d*8,hy+22,hz-3,6,17,4,skin);ball(d*8,hy+23,hz,3.5,14,1.7,'#f79d9b');
          }else if(is('cat lomdi dog ghoda')){
            rod([d*10,hy+10,hz],[d*18,hy+(k==='dog'?-5:25),hz-5],6,mark);
          }else ball(d*hr*.81,hy+hr*.56,hz-4,8,8,6,mark);
        }
        if(k==='chuha')ball(d*15,hy+14,hz,11,11,5,'#bb8484');
      }
      if(elephant){
        for(let i=0;i<11;i++)ball(sin(t*2)*i*.7,hy-6-i*4.6,hz+hr-1+i*.95,8-i*.3,9,8-i*.31,skin);
        for(const d of [-1,1])rod([d*10,hy-10,hz+12],[d*12,hy-26,hz+24],3,white);
      }else{
        const snout=is('suar cow bail bhains')?'#e7a29c':is('ghoda gadha')?'#714530':'#f6d4a1';
        ball(0,hy-hr*.33,hz+hr*.83,hr*.65,hr*.44,hr*.39,snout);
        if(is('suar cow bail bhains')) for(const d of [-1,1])ball(d*4,hy-5,hz+hr*1.19,1.8,2,1.3,ink);
        else ball(0,hy-hr*.23,hz+hr*1.2,hr*.23,hr*.14,hr*.12,ink);
      }
    }
    eyes(0,hy+hr*.18+hop,(hz+hr*.88)*side,hr*.42,hr*.24);
    if(!elephant)lips(0,hy-hr*.5+hop,(hz+hr*(bird?1.33:1.19))*side,hr*.27);
  }
  const API={draw};
  if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SVSVolume=API;
})(this);
