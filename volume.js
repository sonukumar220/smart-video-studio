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
  const goluRest=[{"Root":["",[0.0,0.0,-0.0]],"Body":["Root",[0.0,24.12,-0.0]],"Head":["Body",[0.0,50.4,15.12]],"Jaw":["Head",[0.0,42.48,33.84]],"Trunk0":["Head",[0.0,56.88,42.12]],"Trunk1":["Trunk0",[0.0,46.8,49.68]],"Trunk2":["Trunk1",[0.0,36.36,53.64]],"Trunk3":["Trunk2",[0.0,27.0,56.16]],"Trunk4":["Trunk3",[0.0,20.16,60.84]],"Trunk5":["Trunk4",[0.0,20.52,68.4]],"EarR":["Head",[-17.64,64.08,20.88]],"EyeR":["Head",[-12.384,62.28,45.36]],"BrowR":["Head",[-12.6,71.28,44.28]],"EarL":["Head",[17.64,64.08,20.88]],"EyeL":["Head",[12.384,62.28,45.36]],"BrowL":["Head",[12.6,71.28,44.28]],"Tail":["Body",[0.0,45.72,-29.52]],"FrontR":["Body",[-13.824,36.72,11.52]],"ShinFrontR":["FrontR",[-13.824,20.88,11.52]],"FootFrontR":["ShinFrontR",[-13.824,7.92,11.52]],"BackR":["Body",[-13.824,36.72,-23.04]],"ShinBackR":["BackR",[-13.824,20.88,-23.04]],"FootBackR":["ShinBackR",[-13.824,7.92,-23.04]],"FrontL":["Body",[13.824,36.72,11.52]],"ShinFrontL":["FrontL",[13.824,20.88,11.52]],"FootFrontL":["ShinFrontL",[13.824,7.92,11.52]],"BackL":["Body",[13.824,36.72,-23.04]],"ShinBackL":["BackL",[13.824,20.88,-23.04]],"FootBackL":["ShinBackL",[13.824,7.92,-23.04]]},[["Body","#7098c9",[0.0,39.384,-6.48],[26.46,0.0,-0.0],[0.0,0.0,-32.4],[0.0,27.0,-0.0]],["Body","#ea4c32",[0.0,53.64,-8.64],[24.84,0.0,-0.0],[0.0,0.0,-23.94],[0.0,14.724,-0.0]],["Body","#ffaf27",[0.0,56.88,-8.64],[23.472,0.0,-0.0],[0.0,0.0,-22.284],[0.0,12.78,-0.0]],["Body","#1ab7ad",[0.0,59.04,-8.64],[22.32,0.0,-0.0],[0.0,0.0,-20.988],[0.0,11.52,-0.0]],["Tail","#7098c9",[0.0,33.66,-36.54],[-1.548,0.0,-0.0],[0.0,0.7788,-1.3379],[-0.0,-12.8627,-7.4873]],["Tail","#10182f",[0.0,20.16,-43.56],[2.556,0.0,-0.0],[0.0,0.0,-2.628],[0.0,4.608,-0.0]],["Head","#7098c9",[0.0,61.74,24.66],[28.116,0.0,-0.0],[0.0,0.0,-24.552],[0.0,26.532,-0.0]],["Jaw","#852531",[0.0,43.992,38.016],[10.08,0.0,-0.0],[0.0,0.0,-8.568],[0.0,4.32,-0.0]],["Trunk0","#7098c9",[0.0,51.84,45.9],[7.704,0.0,-0.0],[0.0,4.6224,6.1632],[0.0,-8.7379,6.5534]],["Trunk0","#7098c9",[0.0,46.8,49.68],[7.704,0.0,-0.0],[0.0,0.0,-7.704],[0.0,7.704,-0.0]],["Trunk1","#7098c9",[0.0,41.58,51.66],[6.948,0.0,-0.0],[0.0,2.4641,6.4964],[0.0,-9.1178,3.4585]],["Trunk1","#7098c9",[0.0,36.36,53.64],[6.948,0.0,-0.0],[0.0,0.0,-6.948],[0.0,6.948,-0.0]],["Trunk2","#7098c9",[0.0,31.68,54.9],[6.192,0.0,-0.0],[0.0,1.6098,5.9791],[0.0,-8.2675,2.2259]],["Trunk2","#7098c9",[0.0,27.0,56.16],[6.192,0.0,-0.0],[0.0,0.0,-6.192],[0.0,6.192,-0.0]],["Trunk3","#7098c9",[0.0,23.58,58.5],[5.436,0.0,-0.0],[0.0,3.0696,4.4864],[0.0,-6.1118,4.1818]],["Trunk3","#7098c9",[0.0,20.16,60.84],[5.436,0.0,-0.0],[0.0,0.0,-5.436],[0.0,5.436,-0.0]],["Trunk4","#7098c9",[0.0,20.34,64.62],[4.68,0.0,-0.0],[0.0,4.6747,-0.2226],[0.0,0.3136,6.5848]],["Trunk4","#7098c9",[0.0,20.52,68.4],[4.68,0.0,-0.0],[0.0,0.0,-4.68],[0.0,4.68,-0.0]],["Trunk5","#7098c9",[0.0,23.58,70.56],[3.924,0.0,-0.0],[0.0,2.2629,-3.2058],[0.0,4.9835,3.5177]],["Trunk5","#7098c9",[0.0,26.64,72.72],[3.924,0.0,-0.0],[0.0,0.0,-3.924],[0.0,3.924,-0.0]],["Trunk5","#10182f",[-1.44,29.88,73.98],[0.864,0.0,-0.0],[0.0,0.0,-1.08],[0.0,0.54,-0.0]],["EarR","#7098c9",[-32.58,61.02,20.412],[18.1834,4.4498,-0.0],[0.0,0.0,-6.984],[-5.3055,21.6803,-0.0]],["EarR","#f0929e",[-33.732,61.2,24.372],[14.4419,3.5342,-0.0],[0.0,0.0,-4.752],[-4.2872,17.5191,-0.0]],["EyeR","#fffffa",[-12.492,63.648,44.856],[5.364,0.0,-0.0],[0.0,0.0,-3.168],[0.0,6.408,-0.0]],["EyeR","#10182f",[-12.24,63.504,46.872],[3.672,0.0,-0.0],[0.0,0.0,-2.232],[0.0,4.824,-0.0]],["EyeR","#fffffa",[-10.656,65.268,49.032],[1.044,0.0,-0.0],[0.0,0.0,-0.54],[0.0,1.116,-0.0]],["BrowR","#10182f",[-12.744,71.892,43.56],[3.832,0.6578,-0.0],[0.0,0.0,-1.116],[-0.1584,0.9225,-0.0]],["Head","#f0929e",[-17.82,56.088,42.984],[3.42,0.0,-0.0],[0.0,0.0,-0.9],[0.0,1.692,-0.0]],["Head","#ffe6a6",[-9.378,46.08,46.836],[2.2401,0.0,0.3548],[-0.0846,2.2027,0.5339],[-1.1247,-1.7643,7.1013]],["FrontR","#7098c9",[-13.68,28.98,11.52],[-7.668,0.0,-0.0],[0.0,-0.0,-7.668],[-0.0,-12.7008,0.0]],["ShinFrontR","#7098c9",[-13.68,13.68,11.52],[-7.056,0.0,-0.0],[0.0,-0.0,-7.056],[-0.0,-11.4336,0.0]],["ShinFrontR","#ffaf27",[-13.68,12.312,11.52],[7.488,0.0,-0.0],[0.0,0.0,-7.488],[0.0,1.584,-0.0]],["FootFrontR","#7098c9",[-13.68,5.184,12.996],[8.1,0.0,-0.0],[0.0,0.0,-9.18],[0.0,5.508,-0.0]],["FootFrontR","#ffe6a6",[-17.244,3.24,20.232],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["FootFrontR","#ffe6a6",[-13.68,3.24,21.06],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["FootFrontR","#ffe6a6",[-10.116,3.24,20.232],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["BackR","#7098c9",[-13.68,28.98,-23.04],[-7.668,0.0,-0.0],[0.0,-0.0,-7.668],[-0.0,-12.7008,0.0]],["ShinBackR","#7098c9",[-13.68,13.68,-23.04],[-7.056,0.0,-0.0],[0.0,-0.0,-7.056],[-0.0,-11.4336,0.0]],["ShinBackR","#ffaf27",[-13.68,12.312,-23.04],[7.488,0.0,-0.0],[0.0,0.0,-7.488],[0.0,1.584,-0.0]],["FootBackR","#7098c9",[-13.68,5.184,-21.564],[8.1,0.0,-0.0],[0.0,0.0,-9.18],[0.0,5.508,-0.0]],["FootBackR","#ffe6a6",[-17.244,3.24,-14.328],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["FootBackR","#ffe6a6",[-13.68,3.24,-13.5],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["FootBackR","#ffe6a6",[-10.116,3.24,-14.328],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["Trunk5","#10182f",[1.44,29.88,73.98],[0.864,0.0,-0.0],[0.0,0.0,-1.08],[0.0,0.54,-0.0]],["EarL","#7098c9",[32.58,61.02,20.412],[18.1834,-4.4498,-0.0],[0.0,0.0,-6.984],[5.3055,21.6803,-0.0]],["EarL","#f0929e",[33.732,61.2,24.372],[14.4419,-3.5342,-0.0],[0.0,0.0,-4.752],[4.2872,17.5191,-0.0]],["EyeL","#fffffa",[12.492,63.648,44.856],[5.364,0.0,-0.0],[0.0,0.0,-3.168],[0.0,6.408,-0.0]],["EyeL","#10182f",[12.24,63.504,46.872],[3.672,0.0,-0.0],[0.0,0.0,-2.232],[0.0,4.824,-0.0]],["EyeL","#fffffa",[10.656,65.268,49.032],[1.044,0.0,-0.0],[0.0,0.0,-0.54],[0.0,1.116,-0.0]],["BrowL","#10182f",[12.744,71.892,43.56],[3.832,-0.6578,-0.0],[0.0,0.0,-1.116],[0.1584,0.9225,-0.0]],["Head","#f0929e",[17.82,56.088,42.984],[3.42,0.0,-0.0],[0.0,0.0,-0.9],[0.0,1.692,-0.0]],["Head","#ffe6a6",[9.378,46.08,46.836],[2.2401,-0.0,-0.3548],[0.0846,2.2027,0.5339],[1.1247,-1.7643,7.1013]],["FrontL","#7098c9",[13.68,28.98,11.52],[-7.668,0.0,-0.0],[0.0,-0.0,-7.668],[-0.0,-12.7008,0.0]],["ShinFrontL","#7098c9",[13.68,13.68,11.52],[-7.056,0.0,-0.0],[0.0,-0.0,-7.056],[-0.0,-11.4336,0.0]],["ShinFrontL","#ffaf27",[13.68,12.312,11.52],[7.488,0.0,-0.0],[0.0,0.0,-7.488],[0.0,1.584,-0.0]],["FootFrontL","#7098c9",[13.68,5.184,12.996],[8.1,0.0,-0.0],[0.0,0.0,-9.18],[0.0,5.508,-0.0]],["FootFrontL","#ffe6a6",[10.116,3.24,20.232],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["FootFrontL","#ffe6a6",[13.68,3.24,21.06],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["FootFrontL","#ffe6a6",[17.244,3.24,20.232],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["BackL","#7098c9",[13.68,28.98,-23.04],[-7.668,0.0,-0.0],[0.0,-0.0,-7.668],[-0.0,-12.7008,0.0]],["ShinBackL","#7098c9",[13.68,13.68,-23.04],[-7.056,0.0,-0.0],[0.0,-0.0,-7.056],[-0.0,-11.4336,0.0]],["ShinBackL","#ffaf27",[13.68,12.312,-23.04],[7.488,0.0,-0.0],[0.0,0.0,-7.488],[0.0,1.584,-0.0]],["FootBackL","#7098c9",[13.68,5.184,-21.564],[8.1,0.0,-0.0],[0.0,0.0,-9.18],[0.0,5.508,-0.0]],["FootBackL","#ffe6a6",[10.116,3.24,-14.328],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["FootBackL","#ffe6a6",[13.68,3.24,-13.5],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["FootBackL","#ffe6a6",[17.244,3.24,-14.328],[1.8,0.0,-0.0],[0.0,0.0,-1.512],[0.0,2.34,-0.0]],["Head","#10182f",[-2.844,87.624,23.58],[2.3657,-0.6293,-0.0],[0.2562,0.9631,-3.0072],[1.1157,4.194,1.4382]],["Head","#10182f",[0.0,87.624,23.58],[2.448,0.0,-0.0],[0.0,0.9965,-3.0072],[0.0,5.3651,1.7779]],["Head","#10182f",[2.844,87.624,23.58],[2.3657,0.6293,-0.0],[-0.2562,0.9631,-3.0072],[-1.1157,4.194,1.4382]],["Head","#ffaf27",[0.0,72.432,46.512],[2.232,0.0,-0.0],[0.0,0.0,-0.972],[0.0,3.168,-0.0]]]];
  const deepuRest=[{"Root":["",[0.0,0.0,-0.0]],"Spine":["Root",[0.0,19.8,-0.0]],"Head":["Spine",[0.0,46.08,-0.0]],"Mouth":["Head",[0.0,55.44,21.528]],"EyeL":["Head",[9.288,66.24,19.08]],"BrowL":["Head",[9.0,74.88,17.28]],"FeelerL":["Head",[9.36,81.0,-0.0]],"EyeR":["Head",[-9.288,66.24,19.08]],"BrowR":["Head",[-9.0,74.88,17.28]],"FeelerR":["Head",[-9.36,81.0,-0.0]],"Lantern":["Spine",[0.0,36.0,-9.0]],"WingL":["Spine",[5.76,40.32,-8.64]],"UpperArmL":["Spine",[11.52,42.84,-0.0]],"ForearmL":["UpperArmL",[20.52,34.92,1.44]],"HandL":["ForearmL",[25.56,29.16,5.4]],"GripL":["HandL",[27.72,25.2,5.76]],"WingR":["Spine",[-5.76,40.32,-8.64]],"UpperArmR":["Spine",[-11.52,42.84,-0.0]],"ForearmR":["UpperArmR",[-20.52,34.92,1.44]],"HandR":["ForearmR",[-25.56,29.16,5.4]],"GripR":["HandR",[-27.72,25.2,5.76]],"ThighL":["Root",[6.84,23.04,-0.0]],"ShinL":["ThighL",[7.56,14.04,1.44]],"FootL":["ShinL",[7.56,6.12,-0.0]],"ThighR":["Root",[-6.84,23.04,-0.0]],"ShinR":["ThighR",[-7.56,14.04,1.44]],"FootR":["ShinR",[-7.56,6.12,-0.0]]},[["Spine","#077b83",[0.0,34.92,-0.0],[14.04,0.0,-0.0],[0.0,0.0,-12.24],[0.0,17.46,-0.0]],["Spine","#1ab7ad",[0.0,33.84,6.84],[10.98,0.0,-0.0],[0.0,0.0,-7.2],[0.0,12.24,-0.0]],["Spine","#ffaf27",[0.0,36.36,14.04],[3.636,0.0,-0.0],[0.0,0.0,-1.188],[0.0,3.96,-0.0]],["Spine","#fff58a",[0.0,36.36,15.156],[2.088,0.0,-0.0],[0.0,0.0,-0.792],[0.0,2.304,-0.0]],["Lantern","#10182f",[0.0,31.32,-15.48],[12.78,0.0,-0.0],[0.0,0.0,-16.2],[0.0,12.6,-0.0]],["Lantern","#ffaf27",[0.0,30.6,-24.48],[11.628,0.0,-0.0],[0.0,0.0,-11.88],[0.0,11.16,-0.0]],["Lantern","#fff58a",[0.0,30.6,-29.16],[9.828,0.0,-0.0],[0.0,0.0,-10.8],[0.0,9.288,-0.0]],["Spine","#ea4c32",[0.0,47.34,-0.0],[16.128,0.0,-0.0],[0.0,0.0,-15.264],[0.0,4.824,-0.0]],["Spine","#ffaf27",[-12.42,45.504,10.8],[4.464,0.0,-0.0],[0.0,0.0,-4.104],[0.0,4.536,-0.0]],["Spine","#ea4c32",[-15.534,40.32,11.52],[0.6348,0.0,2.8092],[-2.4436,1.4206,0.5522],[-4.0174,-7.2631,0.9079]],["Head","#077b83",[0.0,66.132,-0.0],[27.18,0.0,-0.0],[0.0,0.0,-21.924],[0.0,22.464,-0.0]],["Head","#ffe6a6",[0.0,64.26,14.328],[23.4,0.0,-0.0],[0.0,0.0,-9.72],[0.0,17.856,-0.0]],["Mouth","#852531",[0.0,55.44,22.788],[4.176,0.0,-0.0],[0.0,0.0,-0.9],[0.0,2.052,-0.0]],["Mouth","#ea4c32",[0.0,54.792,23.472],[2.412,0.0,-0.0],[0.0,0.0,-0.54],[0.0,0.828,-0.0]],["Head","#ffaf27",[0.0,60.264,23.616],[2.016,0.0,-0.0],[0.0,0.0,-1.26],[0.0,1.296,-0.0]],["EyeL","#fffffa",[9.072,66.312,22.032],[5.796,0.0,-0.0],[0.0,0.0,-2.412],[0.0,6.912,-0.0]],["EyeL","#10182f",[8.532,66.24,23.976],[4.284,0.0,-0.0],[0.0,0.0,-1.44],[0.0,5.544,-0.0]],["EyeL","#fffffa",[7.164,68.796,25.452],[1.296,0.0,-0.0],[0.0,0.0,-0.432],[0.0,1.44,-0.0]],["EyeL","#81dada",[10.008,64.692,25.416],[0.504,0.0,-0.0],[0.0,0.0,-0.324],[0.0,0.54,-0.0]],["BrowL","#10182f",[9.468,74.916,20.772],[3.8252,-0.6961,-0.0],[0.0,0.0,-0.864],[0.1611,0.8855,-0.0]],["Head","#ffaf27",[15.264,59.76,21.384],[2.916,0.0,-0.0],[0.0,0.0,-0.54],[0.0,1.44,-0.0]],["Head","#ffaf27",[25.416,65.88,-0.0],[3.744,0.0,-0.0],[0.0,0.0,-5.94],[0.0,5.832,-0.0]],["Head","#1ab7ad",[26.46,66.6,1.512],[3.348,0.0,-0.0],[0.0,0.0,-4.968],[0.0,4.896,-0.0]],["FeelerL","#10182f",[13.14,88.74,1.44],[0.4101,-0.0,-1.0765],[-0.9541,0.5336,-0.3635],[4.0792,8.3526,1.554]],["FeelerL","#ffaf27",[16.92,96.48,2.88],[3.42,0.0,-0.0],[0.0,0.0,-3.42],[0.0,3.42,-0.0]],["FeelerL","#fff58a",[17.28,97.704,4.212],[2.52,0.0,-0.0],[0.0,0.0,-2.556],[0.0,2.664,-0.0]],["WingL","#077b83",[27.144,49.14,-13.896],[22.0237,9.8352,-0.0],[0.0,0.0,-2.556],[-2.8918,6.4756,-0.0]],["WingL","#81dada",[27.144,49.14,-13.284],[20.7023,9.2451,-0.0],[0.0,0.0,-2.844],[-2.487,5.569,-0.0]],["WingL","#fffffa",[31.464,50.9015,-10.692],[11.0119,4.9176,-0.0],[0.0,0.0,-0.504],[-0.3083,0.6903,-0.0]],["WingL","#077b83",[21.312,36.252,-15.84],[17.0504,-6.6132,-0.0],[0.0,0.0,-2.556],[2.0569,5.3031,-0.0]],["WingL","#81dada",[21.312,36.252,-15.228],[16.0274,-6.2164,-0.0],[0.0,0.0,-2.844],[1.7689,4.5606,-0.0]],["WingL","#fffffa",[25.632,34.6898,-12.636],[8.5252,-3.3066,-0.0],[0.0,0.0,-0.504],[0.2734,0.7048,-0.0]],["UpperArmL","#077b83",[16.02,38.88,0.72],[0.5915,0.0,-3.697],[2.4249,2.8261,0.388],[6.1744,-5.4334,0.9879]],["ForearmL","#10182f",[23.04,32.04,3.42],[1.9573,-0.0,-2.4911],[1.665,2.3563,1.3082],[3.6317,-4.1505,2.8535]],["ForearmL","#ffaf27",[24.696,29.88,4.68],[3.5533,2.328,-0.0],[0.0,0.0,-3.996],[-1.3218,2.0175,-0.0]],["HandL","#ffe6a6",[26.892,26.496,5.436],[3.3064,1.5972,-0.0],[0.0,0.0,-3.528],[-1.9887,4.1168,-0.0]],["HandL","#ffe6a6",[24.552,27.18,8.28],[2.088,0.0,-0.0],[0.0,0.0,-2.16],[0.0,2.376,-0.0]],["GripL","#ffe6a6",[27.972,24.624,7.416],[2.16,0.0,-0.0],[0.0,0.0,-1.872],[0.0,2.196,-0.0]],["ThighL","#10182f",[7.2,18.54,0.72],[3.5097,0.0,-1.7549],[1.7274,0.691,3.4549],[0.5454,-6.8176,1.0908]],["ShinL","#077b83",[7.56,10.08,0.72],[-3.312,-0.0,-0.0],[0.0,0.5925,-3.2586],[0.0,-5.9151,-1.0755]],["ShinL","#ffaf27",[7.488,10.008,0.36],[4.212,0.0,-0.0],[0.0,0.0,-4.284],[0.0,1.44,-0.0]],["FootL","#ea4c32",[7.56,5.364,2.844],[5.832,0.0,-0.0],[0.0,0.0,-8.748],[0.0,4.572,-0.0]],["FootL","#5b3537",[7.56,2.268,3.096],[6.084,0.0,-0.0],[0.0,0.0,-8.82],[0.0,2.268,-0.0]],["FootL","#ffaf27",[7.56,8.1,7.272],[3.132,0.0,-0.0],[0.0,0.0,-2.124],[0.0,1.332,-0.0]],["EyeR","#fffffa",[-9.072,66.312,22.032],[5.796,0.0,-0.0],[0.0,0.0,-2.412],[0.0,6.912,-0.0]],["EyeR","#10182f",[-8.532,66.24,23.976],[4.284,0.0,-0.0],[0.0,0.0,-1.44],[0.0,5.544,-0.0]],["EyeR","#fffffa",[-7.164,68.796,25.452],[1.296,0.0,-0.0],[0.0,0.0,-0.432],[0.0,1.44,-0.0]],["EyeR","#81dada",[-10.008,64.692,25.416],[0.504,0.0,-0.0],[0.0,0.0,-0.324],[0.0,0.54,-0.0]],["BrowR","#10182f",[-9.468,74.916,20.772],[3.8252,0.6961,-0.0],[0.0,0.0,-0.864],[-0.1611,0.8855,-0.0]],["Head","#ffaf27",[-15.264,59.76,21.384],[2.916,0.0,-0.0],[0.0,0.0,-0.54],[0.0,1.44,-0.0]],["Head","#ffaf27",[-25.416,65.88,-0.0],[3.744,0.0,-0.0],[0.0,0.0,-5.94],[0.0,5.832,-0.0]],["Head","#1ab7ad",[-26.46,66.6,1.512],[3.348,0.0,-0.0],[0.0,0.0,-4.968],[0.0,4.896,-0.0]],["FeelerR","#10182f",[-13.14,88.74,1.44],[0.4101,0.0,1.0765],[0.9541,0.5336,-0.3635],[-4.0792,8.3526,1.554]],["FeelerR","#ffaf27",[-16.92,96.48,2.88],[3.42,0.0,-0.0],[0.0,0.0,-3.42],[0.0,3.42,-0.0]],["FeelerR","#fff58a",[-17.28,97.704,4.212],[2.52,0.0,-0.0],[0.0,0.0,-2.556],[0.0,2.664,-0.0]],["WingR","#077b83",[-27.144,49.14,-13.896],[22.0237,-9.8352,-0.0],[0.0,0.0,-2.556],[2.8918,6.4756,-0.0]],["WingR","#81dada",[-27.144,49.14,-13.284],[20.7023,-9.2451,-0.0],[0.0,0.0,-2.844],[2.487,5.569,-0.0]],["WingR","#fffffa",[-31.464,50.9015,-10.692],[11.0119,-4.9176,-0.0],[0.0,0.0,-0.504],[0.3083,0.6903,-0.0]],["WingR","#077b83",[-21.312,36.252,-15.84],[17.0504,6.6132,-0.0],[0.0,0.0,-2.556],[-2.0569,5.3031,-0.0]],["WingR","#81dada",[-21.312,36.252,-15.228],[16.0274,6.2164,-0.0],[0.0,0.0,-2.844],[-1.7689,4.5606,-0.0]],["WingR","#fffffa",[-25.632,34.6898,-12.636],[8.5252,3.3066,-0.0],[0.0,0.0,-0.504],[-0.2734,0.7048,-0.0]],["UpperArmR","#077b83",[-16.02,38.88,0.72],[0.5915,-0.0,3.697],[-2.4249,2.8261,0.388],[-6.1744,-5.4334,0.9879]],["ForearmR","#10182f",[-23.04,32.04,3.42],[1.9573,0.0,2.4911],[-1.665,2.3563,1.3082],[-3.6317,-4.1505,2.8535]],["ForearmR","#ffaf27",[-24.696,29.88,4.68],[3.5533,-2.328,-0.0],[0.0,0.0,-3.996],[1.3218,2.0175,-0.0]],["HandR","#ffe6a6",[-26.892,26.496,5.436],[3.3064,-1.5972,-0.0],[0.0,0.0,-3.528],[1.9887,4.1168,-0.0]],["HandR","#ffe6a6",[-24.552,27.18,8.28],[2.088,0.0,-0.0],[0.0,0.0,-2.16],[0.0,2.376,-0.0]],["GripR","#ffe6a6",[-27.972,24.624,7.416],[2.16,0.0,-0.0],[0.0,0.0,-1.872],[0.0,2.196,-0.0]],["ThighR","#10182f",[-7.2,18.54,0.72],[3.5097,-0.0,1.7549],[-1.7274,0.691,3.4549],[-0.5454,-6.8176,1.0908]],["ShinR","#077b83",[-7.56,10.08,0.72],[-3.312,-0.0,-0.0],[0.0,0.5925,-3.2586],[0.0,-5.9151,-1.0755]],["ShinR","#ffaf27",[-7.488,10.008,0.36],[4.212,0.0,-0.0],[0.0,0.0,-4.284],[0.0,1.44,-0.0]],["FootR","#ea4c32",[-7.56,5.364,2.844],[5.832,0.0,-0.0],[0.0,0.0,-8.748],[0.0,4.572,-0.0]],["FootR","#5b3537",[-7.56,2.268,3.096],[6.084,0.0,-0.0],[0.0,0.0,-8.82],[0.0,2.268,-0.0]],["FootR","#ffaf27",[-7.56,8.1,7.272],[3.132,0.0,-0.0],[0.0,0.0,-2.124],[0.0,1.332,-0.0]]]];
  const chikuRest=[{"Root":["",[0,0,0]],"Body":["Root",[0,24,0]],"Head":["Body",[0,46,0]],"Jaw":["Head",[0,52,18]],"Tail":["Body",[0,23,-10]],"Scarf":["Body",[8,43,1]],"EarL":["Head",[9,73,0]],"EyeL":["Head",[8,62,18]],"BrowL":["Head",[8,69,17]],"ArmL":["Body",[13,40,0]],"ForeL":["ArmL",[17,30,0]],"PawL":["ForeL",[18,21,2]],"DigitsL":["PawL",[18,19,3]],"ThighL":["Root",[7,24,0]],"ShinL":["ThighL",[7,14,0]],"FootL":["ShinL",[7,4,0]],"EarR":["Head",[-9,73,0]],"EyeR":["Head",[-8,62,18]],"BrowR":["Head",[-8,69,17]],"ArmR":["Body",[-13,40,0]],"ForeR":["ArmR",[-17,30,0]],"PawR":["ForeR",[-18,21,2]],"DigitsR":["PawR",[-18,19,3]],"ThighR":["Root",[-7,24,0]],"ShinR":["ThighR",[-7,14,0]],"FootR":["ShinR",[-7,4,0]]},[["Body","#008b82",[0.0,30.0,-0.0],[15.0,0.0,-0.0],[0.0,0.0,-11.0],[0.0,16.0,-0.0]],["Body","#10485d",[0.0,22.0,-0.0],[14.7,0.0,-0.0],[0.0,0.0,-11.0],[0.0,5.0,-0.0]],["Body","#ffbe37",[0.0,24.0,-0.0],[15.0,0.0,-0.0],[0.0,0.0,-11.3],[0.0,2.6,-0.0]],["Body","#ffbe37",[0.0,28.0,10.916],[1.0,0.0,-0.0],[0.0,0.0,-0.8],[0.0,1.0,-0.0]],["Body","#ffbe37",[0.0,33.0,10.811],[1.0,0.0,-0.0],[0.0,0.0,-0.8],[0.0,1.0,-0.0]],["Body","#ffbe37",[0.0,38.0,9.656],[1.0,0.0,-0.0],[0.0,0.0,-0.8],[0.0,1.0,-0.0]],["Body","#e23c33",[0.0,43.0,-0.0],[14.0,0.0,-0.0],[0.0,0.0,-12.0],[0.0,5.0,-0.0]],["Body","#ffbe37",[0.0,41.0,1.0],[14.0,0.0,-0.0],[0.0,0.0,-12.0],[0.0,2.0,-0.0]],["Body","#e23c33",[10.0,42.0,8.0],[4.0,0.0,-0.0],[0.0,0.0,-4.0],[0.0,4.0,-0.0]],["Scarf","#e23c33",[17.5,38.5,-3.5],[-1.7741,-0.0,-2.4192],[1.0537,2.7005,-0.7727],[9.0679,-5.4408,-6.6498]],["Tail","#ffefd1",[0.0,23.0,-13.0],[7.0,0.0,-0.0],[0.0,0.0,-7.0],[0.0,7.0,-0.0]],["Head","#da8552",[0.0,60.0,1.0],[22.0,0.0,-0.0],[0.0,0.0,-19.0],[0.0,19.0,-0.0]],["Head","#ffefd1",[0.0,55.0,8.0],[20.0,0.0,-0.0],[0.0,0.0,-13.0],[0.0,11.0,-0.0]],["Jaw","#6a2132",[0.0,51.0,20.0],[5.4,0.0,-0.0],[0.0,0.0,-1.6],[0.0,2.9,-0.0]],["Jaw","#fa9897",[0.0,49.8,21.1],[3.3,0.0,-0.0],[0.0,0.0,-0.65],[0.0,1.0,-0.0]],["EarL","#da8552",[14.0,86.0,-0.0],[6.2705,-2.3602,-0.0],[0.0,0.0,-4.4],[5.9887,15.9102,-0.0]],["EarL","#fa9897",[14.0,86.0,2.1],[4.3987,-1.6557,-0.0],[0.0,0.0,-3.1],[5.0727,13.4769,-0.0]],["EyeL","#fffffa",[8.0,62.0,18.0],[4.9,0.0,-0.0],[0.0,0.0,-3.2],[0.0,6.35,-0.0]],["EyeL","#643528",[7.7,62.0,19.65],[3.95,0.0,-0.0],[0.0,0.0,-2.6],[0.0,5.5,-0.0]],["EyeL","#1c1932",[7.6,62.0,20.7],[3.2,0.0,-0.0],[0.0,0.0,-2.1],[0.0,4.78,-0.0]],["EyeL","#fffffa",[6.6,64.3,22.6],[1.19,0.0,-0.0],[0.0,0.0,-0.7],[0.0,1.23,-0.0]],["EyeL","#fffffa",[9.05,60.9,22.65],[0.55,0.0,-0.0],[0.0,0.0,-0.32],[0.0,0.55,-0.0]],["BrowL","#643528",[8.0,69.7,16.5],[3.4553,-0.5576,-0.0],[0.0,0.0,-0.99],[0.1466,0.9082,-0.0]],["Head","#fa9897",[14.0,55.6,17.0],[3.7,0.0,-0.0],[0.0,0.0,-1.2],[0.0,1.65,-0.0]],["Head","#ffefd1",[3.8,55.0,20.0],[5.0,0.0,-0.0],[0.0,0.0,-3.2],[0.0,3.1,-0.0]],["Head","#643528",[13.5,53.0,19.5],[-0.0169,-0.0,-0.2194],[0.0333,0.2175,-0.0026],[6.6561,-1.024,-0.512]],["Head","#643528",[13.5,56.025,19.5],[-0.0169,-0.0,-0.2194],[-0.0159,0.2194,0.0012],[6.6575,0.4865,-0.5121]],["ArmL","#008b82",[15.0,35.0,0.0],[-0.0,0.0,-4.8],[4.4567,1.7827,0.0],[3.2835,-8.2088,-0.0]],["ArmL","#ffbe37",[17.0,30.0,-0.0],[4.4891,1.0039,-0.0],[0.0,0.0,-4.7],[-0.3601,1.6102,-0.0]],["ForeL","#da8552",[17.5,25.5,1.0],[3.1305,-0.0,-1.5652],[1.5191,0.8439,3.0381],[0.7717,-6.9456,1.5435]],["PawL","#ffefd1",[18.0,20.0,2.0],[4.25,0.0,-0.0],[0.0,0.0,-4.0],[0.0,4.3,-0.0]],["DigitsL","#ffefd1",[16.0,17.8,3.0],[1.5,0.0,-0.0],[0.0,0.0,-2.0],[0.0,2.7,-0.0]],["DigitsL","#ffefd1",[18.0,17.8,3.0],[1.5,0.0,-0.0],[0.0,0.0,-2.0],[0.0,2.7,-0.0]],["DigitsL","#ffefd1",[20.0,17.8,3.0],[1.5,0.0,-0.0],[0.0,0.0,-2.0],[0.0,2.7,-0.0]],["ThighL","#10485d",[7.0,18.0,-0.0],[6.4,0.0,-0.0],[0.0,0.0,-6.4],[0.0,8.5,-0.0]],["ShinL","#da8552",[7.0,9.0,0.0],[-3.95,-0.0,-0.0],[0.0,-0.0,-3.95],[-0.0,-7.844,0.0]],["FootL","#ffefd1",[7.0,4.0,4.0],[5.9,0.0,-0.0],[0.0,0.0,-10.0],[0.0,4.0,-0.0]],["FootL","#ffefd1",[4.3,3.0,11.0],[2.1,0.0,-0.0],[0.0,0.0,-3.5],[0.0,2.7,-0.0]],["FootL","#ffefd1",[7.0,3.0,11.0],[2.1,0.0,-0.0],[0.0,0.0,-3.5],[0.0,2.7,-0.0]],["FootL","#ffefd1",[9.7,3.0,11.0],[2.1,0.0,-0.0],[0.0,0.0,-3.5],[0.0,2.7,-0.0]],["EarR","#da8552",[-11.6,86.0,-0.0],[6.5918,1.1995,-0.0],[0.0,0.0,-4.4],[-3.0435,16.7253,-0.0]],["EarR","#fa9897",[-11.6,86.0,2.1],[4.6241,0.8414,-0.0],[0.0,0.0,-3.1],[-2.578,14.1673,-0.0]],["EyeR","#fffffa",[-8.0,62.0,18.0],[4.9,0.0,-0.0],[0.0,0.0,-3.2],[0.0,6.35,-0.0]],["EyeR","#643528",[-7.7,62.0,19.65],[3.95,0.0,-0.0],[0.0,0.0,-2.6],[0.0,5.5,-0.0]],["EyeR","#1c1932",[-7.6,62.0,20.7],[3.2,0.0,-0.0],[0.0,0.0,-2.1],[0.0,4.78,-0.0]],["EyeR","#fffffa",[-8.6,64.3,22.6],[1.19,0.0,-0.0],[0.0,0.0,-0.7],[0.0,1.23,-0.0]],["EyeR","#fffffa",[-6.15,60.9,22.65],[0.55,0.0,-0.0],[0.0,0.0,-0.32],[0.0,0.55,-0.0]],["BrowR","#643528",[-8.0,69.7,16.5],[3.4553,0.5576,-0.0],[0.0,0.0,-0.99],[-0.1466,0.9082,-0.0]],["Head","#fa9897",[-14.0,55.6,17.0],[3.7,0.0,-0.0],[0.0,0.0,-1.2],[0.0,1.65,-0.0]],["Head","#ffefd1",[-3.8,55.0,20.0],[5.0,0.0,-0.0],[0.0,0.0,-3.2],[0.0,3.1,-0.0]],["Head","#643528",[-13.5,53.0,19.5],[-0.0169,0.0,0.2194],[-0.0333,0.2175,-0.0026],[-6.6561,-1.024,-0.512]],["Head","#643528",[-13.5,56.025,19.5],[-0.0169,0.0,0.2194],[0.0159,0.2194,0.0012],[-6.6575,0.4865,-0.5121]],["ArmR","#008b82",[-15.0,35.0,0.0],[-0.0,-0.0,4.8],[-4.4567,1.7827,0.0],[-3.2835,-8.2088,-0.0]],["ArmR","#ffbe37",[-17.0,30.0,-0.0],[4.4891,-1.0039,-0.0],[0.0,0.0,-4.7],[0.3601,1.6102,-0.0]],["ForeR","#da8552",[-17.5,25.5,1.0],[3.1305,0.0,1.5652],[-1.5191,0.8439,3.0381],[-0.7717,-6.9456,1.5435]],["PawR","#ffefd1",[-18.0,20.0,2.0],[4.25,0.0,-0.0],[0.0,0.0,-4.0],[0.0,4.3,-0.0]],["DigitsR","#ffefd1",[-20.0,17.8,3.0],[1.5,0.0,-0.0],[0.0,0.0,-2.0],[0.0,2.7,-0.0]],["DigitsR","#ffefd1",[-18.0,17.8,3.0],[1.5,0.0,-0.0],[0.0,0.0,-2.0],[0.0,2.7,-0.0]],["DigitsR","#ffefd1",[-16.0,17.8,3.0],[1.5,0.0,-0.0],[0.0,0.0,-2.0],[0.0,2.7,-0.0]],["ThighR","#10485d",[-7.0,18.0,-0.0],[6.4,0.0,-0.0],[0.0,0.0,-6.4],[0.0,8.5,-0.0]],["ShinR","#da8552",[-7.0,9.0,0.0],[-3.95,-0.0,-0.0],[0.0,-0.0,-3.95],[-0.0,-7.844,0.0]],["FootR","#ffefd1",[-7.0,4.0,4.0],[5.9,0.0,-0.0],[0.0,0.0,-10.0],[0.0,4.0,-0.0]],["FootR","#ffefd1",[-9.7,3.0,11.0],[2.1,0.0,-0.0],[0.0,0.0,-3.5],[0.0,2.7,-0.0]],["FootR","#ffefd1",[-7.0,3.0,11.0],[2.1,0.0,-0.0],[0.0,0.0,-3.5],[0.0,2.7,-0.0]],["FootR","#ffefd1",[-4.3,3.0,11.0],[2.1,0.0,-0.0],[0.0,0.0,-3.5],[0.0,2.7,-0.0]],["Head","#643528",[0.0,57.3,22.9],[2.75,0.0,-0.0],[0.0,0.0,-1.85],[0.0,1.9,-0.0]],["Head","#ffbb72",[-2.5,78.0,6.0],[2.2307,0.7392,-0.0],[0.0,0.0,-2.6],[-1.5414,4.6513,-0.0]],["Head","#ffbb72",[0.0,78.0,6.0],[2.35,0.0,-0.0],[0.0,0.0,-2.6],[0.0,4.3,-0.0]],["Head","#ffbb72",[2.5,78.0,6.0],[2.2307,-0.7392,-0.0],[0.0,0.0,-2.6],[1.1639,3.5122,-0.0]]]];
  // Each uninterrupted path starts and ends with both feet under the hips.
  // Solve in distance space so camera cuts and timeline seeks need no history.
  function supportEase(u){u=max(0,min(1,u));return u*u*(3-2*u)}
  function plant(path,projection){
    if(!path||!(path.total>0)||!Number.isFinite(path.total)||!Number.isFinite(path.at))return null;
    const size=path.style==='short'?6.8:path.style==='long'?13.5:9.2;
    const total=path.total/projection;
    // Limit lateral crossing at shallow views. The narrowest measured
    // pair of resting shoes has 4.50 body units of free space.
    const cap=path.lateral&&Number.isFinite(path.stepCap)?max(1,min(14.4,path.stepCap)):14.4;
    const steps=1+max(1,Math.round(total/size),Math.ceil(total/cap));
    const length=total/(steps-1);
    const progress=max(0,min(1,path.at/path.total))*(steps-1);
    const i=min(steps-1,Math.floor(progress+.5)),side=i%2?-1:1;
    // Start and stop with a half stride. Interior contacts span a full stride.
    const lo=max(0,i-.5),hi=min(steps-1,i+.5);
    const f=(progress-lo)/(hi-lo),p=i+f;
    const u=max(0,min(1,(f-.055)/.89)),arc=sin(PI*u)**2;
    const blend=u*u*(3-2*u);
    const anchor=j=>max(0,min(steps-1,j))*length;
    const fixed=anchor(i)-progress*length;
    const travel=anchor(i-1)+(anchor(i+1)-anchor(i-1))*blend-progress*length;
    const amount=min(1,length/6);
    const envelope=min(1,p,steps-p)*amount;
    const sign=path.backward?-1:1;
    return {side,arc,u,reach:sign*travel,stance:sign*fixed,amount,envelope,p,steps,sign};
  }
  // The four GLBs have different soles. Measure the lowest rotated vertex
  // relative to the resting sole, so pitch does not distort swing clearance.
  function swingTarget(rig,step,J){
    const name=step.side===1?'FootL':'FootR',u=step.u;
    const ease=(t)=>sin(PI*t)**2;
    const manual=J[name.at(-1)+'ankle']!=null;
    const pitch=manual?0:step.sign*step.amount*(u<.55?
      .31*ease(u/.55):-.17*ease((u-.55)/.45));
    let reach=step.reach,rise=4.1*step.arc*step.amount;
    if(abs(pitch)>1e-8){
      const [,y,z]=rig.bones[name][1],a=cos(pitch),b=sin(pitch);
      let rest=Infinity,turned=Infinity;
      for(const g of rig.groups)if(g.name===name){
        const v=g.points;
        for(let j=0;j<v.length;j+=6){
          const h=v[j+1]-y;
          rest=min(rest,h);
          turned=min(turned,h*a-(v[j+2]-z)*b);
        }
      }
      if(Number.isFinite(rest)){
        rise+=rest-turned;
        // Roll around the underside near takeoff and landing, not the ankle.
        reach-=rest*b*(1-step.arc);
      }
    }
    return {pitch,reach,rise};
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
    const move=act==='walk'||act==='run';
    const skinned=person&&(sp.preset==='tara_v1'||sp.preset==='sheru_v1'||sp.preset==='moti_v1'||sp.preset==='kesar_v1');
    const K=skinned?(node?require('./kesar-rig.js'):root.SVSKesar):null;
    let mesh;
    const length=skinned?(act==='run'?9.2:8):sp.preset==='chiku_v1'?(act==='run'?8:6):(act==='run'?13:9.4)*(sp.body==='child'?.91:1)*(atlas==='potter'||atlas==='mother'?.82:1);
    const planted=skinned&&act==='walk'?plant(st.placement,(st.placement?.projection||max(.55,abs(sn)))*box.h):null;
    const phase=planted?PI*(planted.p-1):move&&Number.isFinite(st.travel)?
      st.travel*.54*PI/(length*max(.55,abs(sn))*(skinned||sp.preset==='chiku_v1'?box.h:1))+.54*PI:t*(act==='run'?10:6);
    const step=move?sin(phase):0;
    const scale=st.h*(person?box.h/1.05:box.h)/100;
    const tr=ctx.getTransform(),baseDensity=Math.hypot(tr.a,tr.b)||1;
    const density=baseDensity*(st.finePreview&&scale*baseDensity<5?2:1);
    const units=max(.12,scale*density);
    const shapes=[];let underCloth=0;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    // Projection onto screen coordinates with depth toward the viewer.
    const view=([x,y,z])=>[ct*x+sn*z,up*y-down*(ct*z-sn*x),down*y+up*(ct*z-sn*x)];
    let transform=null,headPatch=null,dress=null;
    const model=p=>transform?transform(p):p;
    const baseAxes=[[1,0,0],[0,1,0],[0,0,1]],axes=baseAxes.map(view);
    // The studio's turned face rotates surface axes as well as landmarks.
    // Legacy portrait and puppet scenes retain their original rendering.
    const rotateAxes=person||st.pitch!=null||J.headPitch!=null;
    const modelVector=v=>{if(!rotateAxes||!transform)return v;const a=transform(v),b=transform([0,0,0]);return a.map((x,i)=>x-b[i]);};
    function shape(center,columns,color,shine,lid=null){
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
      shapes.push({x,y,z,rx,ry,A,D,E,dx,dy,dz:sqrt(max(0,zz-xz*dx-yz*dy)),color:rgb(color),shine,lid});
    }
    function ball(x,y,z,a,b,c,col,gloss=.08){
      const basis=rotateAxes&&transform?baseAxes.map(v=>view(modelVector(v))):axes;
      shape([x,y,z],[[basis[0],a*a],[basis[1],b*b],[basis[2],c*c]],col,gloss);
    }
    function oval(center,basis,radii,col,gloss){
      shape(center,basis.map((v,i)=>[view(modelVector(v)),radii[i]**2]),col,gloss);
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
          ball(X+((J.gaze||0)*.003-.23)*r,Y+.35*r*b,z+.91*r,.2*r,.2*r,.09*r,'#ffffff');
        }else ball(X,Y,z+.35*r,r,.11*r,.24*r,ink);
        if(person){
          const lift=(J.browLift||0)*r*(1+.18*d)
          const arch=u=>[X+d*r*.96*u,Y+r*(1.66+.23*(1-u*u))+
            brow*u+lift*(.82-.18*u)+(scared?.55:0),z-r*(.16+.22*u+.15*u*u)];
          for(let i=-2;i<2;i++)rod(arch(i*.5),arch(i*.5+.5),r*(i===1?.123:.17),hair)
        }
      }
    }
    function lips(x,y,z,r){
      const round=person?max(0,min(1,mouth[2]||0)):0;
      const open=mouth[0]*r*1.5,w=r*(mouth[1]*1.7+.16)*(1-.18*round);
      if(person){y-=open*.24;z+=round*r*.22;}
      const slope=smile?.38:face==='sad'||face==='angry'?-.36:0;
      if(open>.04){
        ball(x,y,z,w,open+.18*r,.29*r,'#521c29');
        ball(x,y-.54*open,z+.24*r,w*.63,.28*open,.08*r,'#ef6f74');
        if(open>.52*r&&round<.62)ball(x,y+.6*open,z+.23*r,w*.75,.13*open,.1*r,white);
      }else if(person){
        const curve=u=>[x+u*w,y+slope*r*u*u,z+r*(.17-.15*u*u)];
        for(let i=-3;i<3;i++)rod(curve(i/3),curve((i+1)/3),.113*r,'#592131');
      }else for(const d of [-1,1])rod([x,y,z+.12*r],[x+d*w,y+slope*r,z],.105*r,'#762e32');
    }
    // Swept spheres with smoothly tapered radii. All points are in model space.
    const mix=(a,b,u)=>a.map((n,i)=>n+(b[i]-n)*u);
    const plus=(a,b,u=1)=>a.map((n,i)=>n+b[i]*u);
    const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
    const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
    function sweep(a,b,r0,r1,col,shine=.045,pleat=0){
      const [x,y,z]=view(a),[X,Y,Z]=view(b),r=max(r0,r1);
      left=min(left,min(x,X)-r);right=max(right,max(x,X)+r);
      top=max(top,max(y,Y)+r);bottom=min(bottom,min(y,Y)-r);
      shapes.push({sweep:true,x,y,z,X,Y,Z,r,r0,r1,color:rgb(col),shine,pleat});
    }
    // Surface of a conical capsule. The minimizing parameter also supplies
    // the centre for each normal, so the caps meet the shaft tangentially.
    function rasterTube(q){
      const {x,y,z,X,Y,Z,r,r0,r1,color,shine,pleat}=q;
      const u=X-x,v=Y-y,d=Z-z,dr=r1-r0;
      const den=u*u+v*v-dr*dr,len=den+d*d;
      const x0=max(0,Math.floor((min(x,X)-r)*units-left)),x1=min(width,Math.ceil((max(x,X)+r)*units-left));
      const y0=max(0,Math.floor(top-(max(y,Y)+r)*units)),y1=min(height,Math.ceil(top-(min(y,Y)-r)*units));
      for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
        const a=(left+i+.5)/units-x,b=(top-j-.5)/units-y;
        const m=a*u+b*v+r0*dr,k=r0*r0-a*a-b*b;
        let t;
        if(den>1e-6){
          const discriminant=m*m+den*k;
          if(discriminant<0)continue;
          t=max(0,min(1,(m+d*sqrt(discriminant/len))/den));
        }else{
          const end=r1*r1-(a-u)**2-(b-v)**2;
          t=end>=0&&(k<0||d+sqrt(end)>sqrt(k))?1:0;
        }
        const rr=r0+t*dr,dx=a-u*t,dy=b-v*t,f=rr*rr-dx*dx-dy*dy;
        if(f<=0)continue;
        const dz=sqrt(f),depth=z+t*d+dz,idx=j*w+i;
        if(depth<=zbuf[idx])continue;
        zbuf[idx]=depth;
        const nx=dx/rr,ny=dy/rr,nz=dz/rr;
        const pleatAngle=nx*9+ny*2.4+(top-j)/units*.43+pleat;
        const fold=pleat?.092*sin(pleatAngle)+.042*cos(pleatAngle*2):0;
        const light=.58+.46*max(0,-.49*nx*flip+.66*ny+.55*nz)+.04*ny+fold;
        const spec=255*shine*max(0,-.27*nx*flip+.41*ny+.87*nz)**24;
        const p=idx*4;
        pixels[p]=color[0]*light+spec+4;pixels[p+1]=color[1]*light+spec;
        pixels[p+2]=color[2]*light+spec+3;pixels[p+3]=255;
      }
    }
    const royal=atlas==='queen'&&!!portrait;
    const village=atlas==='potter'||atlas==='mother'||royal;
    function handModel(elbow,wrist,d,s){
      // Carry the palm basis with the forearm. Supination opens the hand
      // towards the other speaker, without exchanging hand models mid-pose.
      const open=J[s+'palm']||0,curl=(J[s+'curl']??18)/100;
      const axis=unit(plus(wrist,elbow,-1)),lateral=unit(cross(axis,abs(axis[0])>.98?[0,1,0]:[1,0,0]));
      const upAxis=unit(cross(lateral,axis));
      const roll=d*(open*1.36+((J[s+'twist']??0)*rad));
      const side=plus(lateral.map(x=>x*cos(roll)),upAxis,sin(roll));
      const normal=cross(side,axis).map(v=>v*-d);
      const bend=(J[s+'wrist']||0)*rad*(open ? .12 : .55);
      const fwd=plus(axis.map(v=>v*cos(bend)),normal,-sin(bend));
      const n=plus(normal.map(v=>v*cos(bend)),axis,sin(bend));
      const p=(x,y,z)=>plus(plus(plus(wrist,fwd,x),side,y),n,z);
      sweep(p(-.4,0,0),p(2,0,0),1.53,1.55,skin);
      for(let k=0;k<4;k++){
        const y=(k-1.5)*1.02;
        const reach=[3.75,4.08,3.72,2.95][k];
        const a=p(3.32-.16*y*y,y,0),b=p(3.3+reach*.5,y*1.09,.08+curl*.92);
        const c=p(3.26+reach*(1-.42*curl),y*(1.12+.12*open),.32+curl*2.15);
        sweep(p(.6,y*.47,0),p(2.9,y*.85,0),1.04,.94,skin);
        sweep(p(2.75,y*.85,0),a,.85,.58,skin);
        sweep(a,b,.575,.49,skin);sweep(b,c,.49,.39,skin);
      }
      sweep(p(.8,-.78,.38),p(2,-2.12,.66),1.1,.78,skin);
      sweep(p(2,-2.12,.66),p(3.68,-2.68,.7+curl),.77,.56,skin);
    }
    function sleeve(shoulder,elbow,wrist,d,s,item){
      const mohan=atlas==='potter',R=mohan?3.65:royal?2.94:3.08;
      const at=t=>mix(shoulder,elbow,t),low=t=>mix(elbow,wrist,t);
      sweep(at(0),at(.4),R,R*.89,shirt);
      sweep(at(.38),at(1),R*.9,2.39,mohan?shirt:skin);
      if(!mohan){
        sweep(at(.13),at(.46),R*.97,2.98,shirt);
        sweep(at(.435),at(.475),3.06,3.06,'#eba034');
        sweep(at(.46),at(.51),3,2.93,royal?'#664415':'#941d1c');
        if(royal){
          for(const t of [.30,.405,.49])ring(at(t),at(t+.02),3.08,'#eeb54e');
          for(let j=0;j<6;j++){
            const v=2*PI*j/6;
            dot(plus(at(.33),[2.8*cos(v),0,2.8*sin(v)]),.54,'#ffdb71',.37);
          }
        }
      }
      sweep(low(0),low(.29),2.35,2.52,skin);
      sweep(low(.27),low(1),2.52,1.53,skin);
      if(mohan){
        sweep(at(.61),low(.02),3.05,2.86,shirt);
        sweep(low(0),low(.25),2.88,2.85,shirt);
        sweep(low(.22),low(.32),3.02,3.02,'#03595f');
        sweep(low(.305),low(.33),3.03,3.01,'#ca8c39');
        sweep(low(.34),low(.37),2.99,2.83,shirt);
      }else{
        for(let j=0;j<4;j++){
          const t=.76+j*.057;
          ring(low(t),low(t+.012),2.23-j*.054,j%2?(royal?'#9d5426':'#b11f22'):'#f4aa36');
        }
      }
      if(item==='flower'){
        const dir=unit(plus(wrist,elbow,-1));
        const palm=plus(wrist,dir,2.3);
        sweep(wrist,palm,1.56,2.1,skin);
        // Transform fingers, stem and petals about the grip as one unit.
        const a=(J[s+'wrist']||0)*rad,b=(J[s+'twist']||0)*rad;
        const at=(x,y,z)=>{
          const u=x*cos(a)+y*sin(a);
          return plus(palm,[d*(u*cos(b)-z*sin(b)),y*cos(a)-x*sin(a),u*sin(b)+z*cos(b)]);
        };
        sweep(at(0,-4,1.47),at(0,13,1.47),.32,.32,'#338345');
        for(let j=0;j<4;j++){
          const y=1.49-j;
          sweep(at(1.3,y,.26),at(1.61,y,1.74),.69,.59,skin);
          sweep(at(1.61,y,1.74),at(-.7,y,2.16),.59,.5,skin);
        }
        sweep(at(-1.35,.68,.32),at(-.56,1.94,1.75),.86,.69,skin);
        const bud=at(0,13,1.47);
        for(let i=0;i<7;i++)sweep(bud,at(cos(i*.898)*2.9,sin(i*.898)*2.9+13,1.02),1.26,1.55,'#e63f68');
        dot(at(0,13,2.47),1.62,'#ffbb21');
      }else if(item)M.grip({rod,ball,dot,oval},d,wrist,s,J,item,skin);
      else handModel(elbow,wrist,d,s);
    }
    function ring(a,b,r,col){
      const axis=unit(plus(b,a,-1)),u=unit(cross(axis,abs(axis[0])<.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
      shape(a,[[view(u),r*r],[view(v),r*r],[view(axis),.32]],col,.21);
    }
    function shoe(foot,a,d){
      const p=(x,y,z)=>[foot[0]+x+d*.09*z,foot[1]+y*cos(a)+z*sin(a),foot[2]+z*cos(a)-y*sin(a)];
      const shoeWidth=royal||atlas==='mother'?2.65:2.97;
      const across=view([1,0,0]),vertical=view([0,cos(a),-sin(a)]),along=view([d*.09,sin(a),cos(a)]);
      const part=(y,z,rx,ry,rz,c)=>shape(p(0,y,z),[[across,rx*rx],[vertical,ry*ry],[along,rz*rz]],c,.055);
      if(!atlas){
        const leather=sp.fem?'#702647':'#552a24';
        part(-2.36,2.12,3.48,.75,6.94,'#291c27');
        part(-1.93,2.14,3.45,.56,6.9,'#c68e50');
        part(-.2,1.91,3.31,2.38,6.46,leather);
        part(.68,-.14,3.1,2.32,3.96,leather);
        if(acc.crown)part(1.53,4.85,1.73,.55,1.05,gold);
        return;
      }
      part(-2.33,2.12,shoeWidth,.72,6.14,'#391d16');
      part(-1.95,2.15,shoeWidth,.58,6.08,'#92512a');
      part(-.63,1.26,shoeWidth*.87,1.62,4.04,skin);
      part(-1.05,4.25,shoeWidth*.88,1.04,2.25,skin);
      for(let j=0;j<5;j++)ball(...p(d*(j-2)*.925,-1.15,6.34-j*.21),.66-j*.055,.68-j*.04,1.01,skin);
      for(const z of [2.12,4.36])for(let j=0;j<12;j++){
        const at=i=>p((shoeWidth-.27)*cos(i*PI/12),-1.5+(z<3?3:2.17)*sin(i*PI/12),z+.24*cos(i*PI/12));
        sweep(at(j),at(j+1),.52,.52,'#723315');
      }
    }
    if(person&&(skinned||sp.preset==='chiku_v1'||sp.preset==='deepu_v1'||sp.preset==='golu_v1')){
      // Bind pivots and oriented ellipsoids from the same Blender source as deepu-v1.glb.
      const [bones,parts]=skinned?[K.get(sp.preset).bones,[]]:sp.preset==='golu_v1'?goluRest:sp.preset==='chiku_v1'?chikuRest:deepuRest,poseMap={},cycle=t*PI;
      const angry=face==='angry',sad=['sad','cry','shy'].includes(face);
      const {joy,sorrow,anger,surprise,thought}=st.faceWeights||{
        joy:+smile,sorrow:+sad,anger:+angry,surprise:+scared,thought:+(face==='thinking')};
      const corners=.34+1.38*joy-1.54*sorrow-.99*anger-.34*surprise-.31*thought;
      function joint(name,rx=0,ry=0,rz=0,dy=0,sx=1,sy=1,dx=0){
        const [parent,[x,y,z]]=bones[name],up=poseMap[parent]||((a,b,c)=>[a,b,c]);
        const a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);
        poseMap[name]=(X,Y,Z)=>{
          const i=(X-x)*sx,j=(Y-y)*sy,k=Z-z;
          const h=j*a-k*b,l=k*a+j*b,m=i*c+l*d;
          return up(x+dx+m*e-h*f,y+dy+m*f+h*e,z+l*c-i*d);
        };
      }
      if(skinned||sp.preset==='chiku_v1'){
        const hop=act==='jump'?Math.max(0,sin(2*cycle)):0;
        // Lower the pelvis at double support so the extended leg reaches the ground.
        const strideDrop=skinned?(act==='run'?2.1:1.65)+(act==='run'?1.18:1)*cos(2*phase-.25):1.65+.75*cos(2*phase);
        // Shift mass toward the support leg through double support. Ease the
        // first and last steps so the arms start and finish at rest.
        const load=planted?planted.amount*supportEase(min(planted.p,planted.steps-planted.p)):0;
        const weight=planted?-sin(phase)*load:0;
        const moving=planted&&swingTarget(K.get(sp.preset),planted,J);
        const drop=z=>19-Math.sqrt(max(0,361-z*z));
        // The layer travels horizontally in screen space. Resolve the depth
        // component of the step onto that same plane before solving the knee.
        const slope=planted&&!elevated?ct*down/up:0;
        const crouch=planted?max(drop(planted.stance)-slope*planted.stance,
          drop(moving.reach)-moving.rise-slope*moving.reach,
          planted.envelope*(1.42+.64*cos(2*phase))):pose.sit?9:gait*strideDrop;
        joint('Root',0,0,0,lift-crouch);
        const twist=planted ? .105*planted.sign*load*cos(phase-.09) : 0;
        joint('Body',-(J.lean??(pose.lean*22+2.4*(planted?.envelope||0)))*rad,twist,
          (J.sway??(1.8*sin(cycle)+2.2*weight))*rad,.28*sin(cycle),1,1,-.48*weight);
        // Absorb part of the vertical weight transfer at the neck, without
        // changing the soles, arm pivots or the animator's head rotation.
        const cushion=planted?min(.72,.34*crouch)*load:0;
        if(skinned)joint('Neck',.018*sin(cycle),-.72*twist,-.026*weight,cushion);
        joint('Head',-(J.headPitch??(skinned?-11*sorrow+(1-sorrow)*(2.3*sin(cycle)+(act==='nod'?12*sin(6*t):0)):(sad?-11:2.3*sin(cycle)+(act==='nod'?12*sin(6*t):0))))*rad,
          (J.turn??5*sin(cycle*.75))*rad,(J.tilt??(skinned?7*sorrow+2*(1-sorrow)*sin(cycle):sad?7:2*sin(cycle)))*rad);
        const [op,width,round=0]=mouth;
        joint('Jaw',0,0,0,-.9-op,.52+width-.19*round,.14+1.29*op);
        if(skinned)joint('Tail',.065*sin(cycle),.14*sin(cycle*.8)+gait*.09*sin(phase-.65),(J.tail??(6*sin(cycle-1)+gait*4*cos(phase)))*rad);
        else joint('Tail',(J.tail??16*sin(2*cycle))*rad);
        if(!skinned)joint('Scarf',(J.scarf??(12*sin(cycle)+gait*23))*rad);
        for(const d of [-1,1]){
          const s=d===1?'L':'R',a=(key,v=0)=>(J[s+key]??v)*rad,held=st.grips?.[s];
          const wave=d===1&&act==='wave',salute=pose.namaste,point=d===1&&act==='point';
          joint('Ear'+s,a('flop',gait*14*sin(phase-.3)+hop*22),0,-d*a('ear',skinned?35*sorrow+(1-sorrow)*(4*sin(cycle+d)+5*gait*cos(phase)):sad?35:4*sin(cycle+d)+5*gait*cos(phase)));
          joint('Eye'+s);
          // Brows follow the emotion, not every opening of the jaw.
          const cant=skinned?-.09*joy-.13*surprise-.24*sorrow+.46*anger+.11*thought:(sad?-.24:angry?.46:0);
          const lift=skinned?1.8*surprise+thought*(.3+.8*d)+.34*joy:1.8*scared;
          joint('Brow'+s,0,0,d*cant,lift+(J.browLift||0));
          // Both sides of a pickup meet in one pose. User-keyed joints
          // retain priority and the object stays attached at the hand pivot.
          const approach=st.gripReach?.[s]||0;
          const toward=(rest,goal)=>rest+(goal-rest)*approach;
          const swingArm=planted?-d*planted.sign*load*cos(phase-.15):-d*gait*cos(phase);
          const follow=planted&&!held&&!salute&&!point&&!wave?-d*planted.sign*load*cos(phase-.48):0;
          const forward=toward(held?20:salute?60:24*swingArm,48);
          joint('Arm'+s,-a('reach',forward),0,d*a('arm',toward(wave?116:point?98:salute?-40:3*sin(cycle),24)));
          joint((skinned?'Elbow':'Fore')+s,-a('bend',toward(held?53:salute?47:wave?12:point?0:18+hop*24+7*follow,32)),0,wave?.33*sin(7*t):0);
          if(skinned){
            joint('Hand'+s,0,d*a('twist'),-d*a('wrist'));
            // Keep the existing grip anchor. Only unoccupied, unkeyed digits
            // follow the dialogue. A keyed opening overrides the shared curl.
            const palm=held?0:(J[s+'palm']||0);
            const opening=(k,lag)=>max(0,min(1,(J[s+k]??(100*palm*lag))/100));
            const thumb=opening('Thumb',.84);
            joint('Thumb'+s,-a('curl',toward(held?52:0,26))*.42*(1-thumb),-d*.25*thumb,d*(.08+.41*thumb),0,1+.13*thumb,1,-d*.52*thumb);
            const curl=a('curl',toward(held?64:0,32));
            joint('Fingers'+s,-curl);
            const roll=J[s+'roll']||0;
            for(const [k,fan,len] of [['Index',-.19,.87],['Middle',0,1.04],['Outer',.23,.72]]){
              if(!bones[k+s])continue;
              const f=opening(k,1-fan*roll);
              // Rotate about each knuckle, keeping the base inside the palm.
              joint(k+s,(curl+.14)*f,0,d*fan*f,0,1-.12*f,1+len*f);
            }
            if(held){
              // Stabilize upright props against elbow flexion, while retaining
              // the hand's moving grip point and independent wrist controls.
              const anchor=poseMap['Hand'+s](d*18.8,22.5,8);
              M.grip({rod,ball,dot,oval,modeled:true},d,anchor,s,J,held,'#40202a');
            }
          }else{
          joint('Paw'+s,0,a('twist'),-d*a('wrist'));
          joint('Digits'+s,-a('curl',held?70:0));
          if(held)M.grip({rod,ball,dot,oval},d,poseMap['Paw'+s](d*18,19,5),s,J,held,'#ffefd1');
          }
          // Solve the knee from the ankle target. The support paw stays level.
          const u=((phase/(2*PI)+(d<0?.5:0))%1+1)%1,contact=u<.54;
          const f=contact?u/.54:(u-.54)/.46;
          const swing=planted&&d===planted.side;
          const reach=planted?(swing?moving.reach:planted.stance):pose.sit?10:gait*length*(contact?1-2*f:-cos(PI*f));
          const rise=planted?(swing?moving.rise:0):contact?0:gait*(skinned?(act==='run'?7.8:5.6):(act==='run'?7:4))*sin(PI*f)**2;
          const h=(skinned?19:20)-crouch-rise-slope*reach;
          const flex=skinned?Math.acos(max(-1,min(1,(h*h+reach*reach-181)/180))):2*Math.acos(min(1,Math.hypot(h,reach)/20));
          const offset=skinned?Math.atan2(9*sin(flex),10+9*cos(flex)):flex/2;
          const thigh=a('hip',(Math.atan2(reach,h)+offset)/rad+hop*26),knee=a('knee',flex/rad+hop*40);
          joint((skinned?'Hip':'Thigh')+s,-thigh,0,d*a('hipOut'));
          joint((skinned?'Knee':'Shin')+s,knee);
          const toe=planted?(swing?moving.pitch/rad:0):skinned&&!contact?gait*sin(PI*f)**2*(6-20*cos(PI*f)):0;
          joint('Foot'+s,a('ankle',(thigh-knee)/rad+toe));
        }
      }else if(sp.preset==='golu_v1'){
        const stride=move?gait:0;
        joint('Root',0,0,0,lift+stride*.7*sin(phase)**2);
        joint('Body',0,0,(J.sway||0)*rad*.25,.19*sin(cycle));
        joint('Head',-((J.headPitch??(sad?-9:3*sin(cycle)))+(J.lean||0)*.3)*rad,
          (J.turn??6*sin(cycle))*rad,(J.tilt??2*sin(2*cycle))*rad);
        // Keep lip closure narrow while rounding the long Hindi vowels.
        const [op,width,round=0]=mouth;
        joint('Jaw',op*.42,0,0,1.1-op*2,.69+.68*width-.24*round,.17+1.54*op);
        const freeTrunk=!st.grips?.T&&act!=='wave'&&J.trunkTurn==null&&
          ![0,1,2,3,4,5].some(i=>J['curl'+i]!=null);
        const liftTrunk=freeTrunk?(st.trunkSpeech??Number(!!st.talking)):0;
        const restCurl=[49,14,6,-8,16,12];
        joint('Tail',0,(J.tail??24*sin(2*cycle))*rad);
        for(let i=0;i<6;i++){
          const curl=J['curl'+i]??(5*sin(cycle-i*.4)+(act==='wave'?12:liftTrunk*restCurl[i]));
          joint('Trunk'+i,-curl*rad,(J.trunkTurn??12*sin(cycle))*.1667*rad,
            (i===0 ? .29*liftTrunk : 0)+.04*sin(cycle+i*.24));
        }
        if(st.grips?.T)M.grip({rod,ball,dot,oval},1,poseMap.Trunk5(0,26,73),'T',J,st.grips.T,'#7098c9');
        for(const d of [-1,1]){
          const s=d===1?'L':'R';
          joint('Ear'+s,0,-d*(J[s+'ear']??15*sin(2*cycle))*rad,d*.06*sin(cycle));
          joint('Eye'+s);
          joint('Brow'+s,0,0,d*(sad?-.18:angry?.46:0),scared?1.6:0);
          for(const pair of ['Front','Back']){
            const k=pair+s,u=phase+(d<0?PI:0)+(pair==='Back'?PI*.82:0);
            const swing=sin(u)*stride,raise=max(0,cos(u))*stride;
            joint(k,-(J[k+'hip']??(swing*19))*rad,0,0,raise*2);
            joint('Shin'+k,(J[k+'bend']??raise*18)*rad);
            joint('Foot'+k,(J[k+'foot']??(swing*19-raise*18))*rad);
          }
        }
      }else{
        joint('Root',0,0,0,lift+(move?gait*1.4*sin(phase)**2:2.1*(1-cos(cycle))));
        joint('Spine',-(J.lean||0)*rad,0,(J.sway||0)*rad);
        joint('Head',(J.headPitch??(8*sorrow+2*(1-sorrow)*sin(cycle)))*rad,(J.turn??(7*sin(cycle)))*rad,(J.tilt??(3*sin(2*cycle)))*rad);
        const [op,width,round=0]=mouth;
        joint('Mouth',0,0,0,0,(.77+.4*width)*(1-.38*round),.22+op*2.3);
        joint('Lantern',.08*sin(cycle*2));
        for(const d of [-1,1]){
          const s=d===1?'L':'R',angle=(key,v=0)=>(J[s+key]??v)*rad;
          joint('Eye'+s);
          joint('Brow'+s,0,0,d*(-.22*sorrow+.56*anger+.14*joy),1.4*surprise+.58*sorrow+.4*joy+thought*(.3+.7*d)+(J.browLift||0));
          joint('Feeler'+s,.09*sin(3*cycle),0,d*.1*sin(2*cycle));
          joint('Wing'+s,0,d*.49*sin(8*cycle),d*.1*cos(8*cycle));
          const wave=d===1&&act==='wave',swing=d*gait*cos(phase);
          joint('UpperArm'+s,angle('reach',swing*21),0,d*angle('arm',wave?91:4*sin(cycle)));
          joint('Forearm'+s,-angle('bend',st.grips?.[s]?48:10),0,wave?.33*sin(6*t):0);
          joint('Hand'+s,0,angle('twist'),-d*angle('wrist'));
          joint('Grip'+s);
          joint('Thigh'+s,-angle('hip',swing*32),0,d*angle('hipOut'));
          joint('Shin'+s,angle('knee',max(0,-swing)*28));
          joint('Foot'+s,angle('ankle'));
          if(st.grips?.[s])M.grip({rod,ball,dot,oval},d,poseMap['Grip'+s](d*28,25,7),s,J,st.grips[s],'#ffe6a6');
        }
      }
      const bunny=sp.preset==='chiku_v1';
      if(bunny&&mouth[0]<.085){
        const arc=u=>poseMap.Head(5*u,50.7+(smile?1.45:sad?-.88:.52)*u*u,21.55-.6*u*u);
        for(let i=-4;i<4;i++)rod(arc(i/4),arc((i+1)/4),.44,'#6a2132');
      }
      // Keep pupils round. A curved aperture in head space clips the whole
      // eye assembly together, including highlights, even with tilt and yaw.
      const openness=Number.isFinite(opt.blink)?max(0,min(1,opt.blink)):1;
      const lids={};
      if(skinned){
        const closed=mouth[0]<.085;
        const [gap,span,pucker=0]=mouth;
        const curve=corners*(1-pucker);
        const lids=J.blink!=null?openness:openness*(1-.09*joy-.15*sorrow-.18*anger-.07*thought);
        mesh=K.project(poseMap,view,lids,J.gaze||0,closed,sp.preset,curve);
        // Upper incisors follow the jaw projection and recede on rounded vowels.
        const contact=st.lipTeeth||0;
        const show=max(contact,min(1,max(0,(gap-.115)*7))*max(0,1-1.65*pucker));
        if(!closed&&show>.09){
          const tooth=u=>poseMap.Jaw(3.45*u,54.43-.86*contact+(.44*curve+.32)*u*u,21.88-.55*u*u);
          for(let i=-4;i<4;i++)rod(tooth(i/4),tooth((i+1)/4),(.46+.18*contact)*show,'#fff2df',.04);
        }
        left=min(left,mesh.left);right=max(right,mesh.right);bottom=min(bottom,mesh.bottom);top=max(top,mesh.top);
        if(closed){
          const arc=u=>poseMap.Head(4.7*u,51.9+corners*u*u,20.24-.14*u*u);
          for(let i=-5;i<5;i++)rod(arc(i/5),arc((i+1)/5),.42,'#4e1222');
        }
        if(lids<=.17)for(const d of [-1,1]){
          const lash=u=>poseMap.Head(d*(10.2+5.8*u),63.2+1.5*u*u,20.28-.64*u*u-.27*u);
          for(let i=-5;i<5;i++)rod(lash(i/5),lash((i+1)/5),.55,'#271425');
        }
      }else if(openness<1){
        const head=poseMap.Head,origin=view(head(0,0,0));
        const axis=v=>view(head(...v)).map((x,i)=>x-origin[i]);
        const right=axis([1,0,0]),vertical=axis([0,1,0]);
        for(const name of ['EyeL','EyeR']){
          const [,,[x,y,z],[w],,[,h]]=parts.find(a=>a[0]===name);
          const [cx,cy,cz]=view(head(x,y,z));
          lids[name]={cx,cy,cz,right,vertical,w,h,open:openness};
          if(openness>.17)continue;
          // Place the lash on the actual cheek/head surface, never floating
          // at the tip of the (now hidden) cornea in a side view.
          const surface=parts.filter(([k,,,[r]])=>k==='Head'&&r>10);
          const lash=u=>{
            const X=x+u*w*.91,Y=y+h*(-.19+.18*u*u);
            let Z=-Infinity;
            for(const [,,[a,b,c],[rx],v,t] of surface){
              const q=1-((X-a)/rx)**2-((Y-b)/t[1])**2;
              if(q>0)Z=max(Z,c+abs(v[2])*sqrt(q));
            }
            return head(X,Y,Number.isFinite(Z)?Z+.12:z);
          };
          for(let i=-5;i<5;i++)rod(lash(i/5),lash((i+1)/5),w*(.099-.031*abs(i+.5)/5),'#382338',.01);
        }
      }
      // Deepu's two mouth meshes used to leave a red tongue visible even
      // for silent frames and Hindi म / प / ब. Seal both with a curved seam.
      const sealed=sp.preset==='deepu_v1'&&mouth[0]<.075;
      if(sp.preset==='deepu_v1'){
        const [gap,width,round=0]=mouth;
        // Anchor the lip corners to the curved cheek even in profile.
        const lip=(x,y)=>poseMap.Head(x,y,14.328+9.72*sqrt(max(0,1-(x/23.4)**2-((y-64.26)/17.856)**2))+.08);
        if(sealed){
          const seam=u=>lip((3.5+width)*u,55.44+corners*u*u);
          for(let i=-5;i<5;i++)rod(seam(i/5),seam((i+1)/5),.38,'#702336');
        }else{
          const reach=4.176*(.77+.4*width)*(1-.38*round);
          const bend=corners*(1-round)*(1-.48*gap);
          if(abs(bend)>.08)for(const d of [-1,1]){
            const corner=u=>lip(d*reach*(.68+.48*u),55.44+bend*(.18+.82*u*u));
            for(let i=0;i<4;i++)rod(corner(i/4),corner((i+1)/4),(.42-.04*i)*min(1,abs(bend)*2),'#852531');
          }
          // Sample the upper arc on the same ellipsoid as the mouth cavity.
          const contact=st.lipTeeth||0;
          const show=max(contact,min(1,max(0,(gap-.18)*4.8))*max(0,1-1.8*round));
          if(show>.08){
            const tooth=u=>{
              const x=.65*u,y=.56-.34*contact-.15*u*u;
              return poseMap.Mouth(4.176*x,55.44+2.052*y,22.788+.9*sqrt(1-x*x-y*y));
            };
            for(let i=-4;i<4;i++)rod(tooth(i/4),tooth((i+1)/4),(.39+.13*contact)*show,'#fff2df',.04);
          }
        }
      }
      for(const [name,col,p,...vectors] of parts){
        if(sealed&&name==='Mouth')continue;
        if(bunny&&name==='Jaw'&&mouth[0]<.085)continue;
        const lid=lids[name];
        if(lid&&openness<=.17)continue;
        const fn=poseMap[name],q=p.slice();
        if(name.startsWith('Eye')&&col!=='#fffffa')q[0]+=(J.gaze||0)*.01;
        const center=fn(...q);
        const columns=vectors.map(v=>{
          const end=fn(...v.map((n,i)=>q[i]+n));
          return [view(end.map((n,i)=>n-center[i])),1];
        });
        shape(center,columns,col,.1,lid);
      }
    }else if(person){
      const child=sp.body==='child',female=sp.fem,old=sp.body==='elder';
      const w=sp.wide||1,g=sp.head||1,hs=(child?1.15:1)*g;
      const sits=pose.sit,hip=(sits?22:child?36:40)+(village&&!sits?lift+gait*(.85*sin(phase)**2-.7):bounce);
      const lean=pose.lean*(move&&village?gait:1)+(J.lean||0)*rad,th=child?27:village?31:29,sh=hip+th*cos(lean),forward=th*sin(lean),sway=(J.sway||0)*rad;
      const shift=sin(sway)*th+(village?gait*.87*cos(phase):0);
      const hx=shift+pose.dx*.28,hy=sh+15.6+2*(hs-1)+.65*sin(t*2)+pose.head*3,hz=forward+3*sin(lean);
      const headRadius=11.85*hs,side=(atlas==='elder'?13:village?(female?9.55:11.1):10.2)*w;
      const robe=['saree','frock','salwar','kurta_dhoti','kurta_pajama'].includes(sp.outfit.style);
      for(const d of [-1,1]){
        const s=d>0?'L':'R',vals=pose.leg[d>0?'f':'b'],swing=vals[0]+(J[s+'hip']||0)*rad,bend=vals[1]-(J[s+'knee']||0)*rad;
        const x=d*(village?(female?4.2:5.9):4.8)*w;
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
        if(village&&!sits&&!move&&J[s+'hip']==null&&J[s+'knee']==null&&J[s+'hipOut']==null){
          foot[2]=d*.7;knee[2]=.65;knee[1]=(hip+foot[1])/2;knee[0]=x;foot[0]=x;
        }
        if(move&&!sits&&J[s+'hip']==null&&J[s+'knee']==null&&J[s+'hipOut']==null){
          const u=((phase/(2*PI)+(d<0?.5:0))%1+1)%1, contact=u<.54;
          const p=contact?u/.54:(u-.54)/.46,arc=contact?0:sin(PI*p)**2;
          const stepLength=length;
          foot[0]=x;foot[1]=3+lift+arc*gait*(act==='run'?10:5.7);
          foot[2]=stepLength*gait*(contact?1-2*p:-cos(PI*p)-(.46/.54)*sin(2*PI*p)/PI);
          toePitch=gait*(contact?.14*cos(PI*p):-.38*sin(PI*p*2)-.14*cos(PI*p));
          const dy=hip-foot[1],dz=foot[2],dist=Math.hypot(dy,dz)||1;
          const reach=(child?17.05:19.1),offset=Math.sqrt(max(0,reach*reach-dist*dist/4));
          knee[0]=x;knee[1]=hip-dy/2+offset*dz/dist;knee[2]=dz/2+offset*dy/dist;
          if(village){
            knee[2]=gait*knee[2]+(1-gait)*.65;
            foot[2]+=(1-gait)*d*.7;
          }
        }
        if(village){
          const a=J[s+'ankle']==null?toePitch:J[s+'ankle']*rad;
          shoe(foot,a,d);
          const leg=t=>mix(knee,foot,t);
          if(atlas==='potter'){
            // A gathered dhoti, with a tapered calf and exposed ankle.
            sweep(leg(.51),foot,2.23,1.84,skin);
            sweep([x,hip-4,0],knee,4.52,5.02,'#ffe6bd',.02,d);
            sweep(knee,leg(.35),5.02,4.98,'#ffe6bd',.02,d);
            sweep(leg(.31),leg(.59),4.99,3.95,'#ffe6bd',.02,d);
            sweep(leg(.57),leg(.72),4.0,2.73,'#ffe6bd',.02,d);
            ring(leg(.798),leg(.82),2.85,'#e49d36');
            ring(leg(.84),leg(.861),2.57,'#fbc869');
          }else{
            // The sari encloses the knees. Only ankles emerge below its hem.
            sweep(leg(.72),foot,1.89,1.62,skin);
            if(sits||elevated)sweep(knee,leg(.8),3.4,2.1,cloth);
          }
          continue;
        }
        if(!atlas){
          const ankle=mix(knee,foot,.86);
          sweep([x,hip-1,0],knee,4.34,3.62,cloth);
          sweep(knee,ankle,3.62,2.85,cloth);
          sweep(ankle,foot,2.6,2.1,cloth);
          if(acc.crown||sp.outfit.style==='kurta_dhoti')ring(mix(knee,foot,.8),mix(knee,foot,.85),3,trim);
          shoe(foot,J[s+'ankle']==null?toePitch:J[s+'ankle']*rad,d);
          continue;
        }
        limb([x,hip,0],knee,4.65,cloth);limb(knee,foot,3.72,cloth);
        const a=J[s+'ankle']==null?toePitch:J[s+'ankle']*rad;
        const toe=[foot[0],foot[1]+4*sin(a),foot[2]+5*cos(a)];
        rod(foot,toe,3.48,atlas?'#813220':'#4b3029');
        ball(...toe,3.38,2.7,3.7,atlas?gold:'#583332',.26);
        ball(foot[0],foot[1]-1.7,foot[2]+2,3.91,1.19,6.75,ink);
      }
      if((village||(!atlas&&robe))&&!elevated&&!sits)underCloth=shapes.length;
      const waist=(sp.waist||1)*w;
      const sari=atlas?['queen','mother','girl'].includes(atlas):sp.outfit.style==='saree';
      const frock=!atlas&&sp.outfit.style==='frock';
      const hem=sits?hip-6:royal?1.05+lift+gait*(1.45+Math.sin(phase)**2):village?(female?6.8+lift:hip-9):sari?6+lift:frock?hip-16:atlas==='elder'?18+lift:robe?hip-11:hip;
      if(!elevated){
        dress={frock,regal:!!acc.crown,coverLegs:!!underCloth,gait,phase,hip,hem,sh,shift,forward,waist,side,sari,atlas,img:portrait,shirt:rgb(shirt),cloth:rgb(cloth),trim:rgb(trim),ct,sn,robe};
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
      if(!portrait&&(atlas||acc.crown||acc.earrings)&&!acc.medal){
        for(let j=-9;j<=9;j++){
          const p=j/9;
          dot([shift+7*p,sh-8+5*p*p,forward+9.8*waist-3*p*p],.76,acc.crown?gold:trim,.58);
        }
        dot([shift,sh-9,forward+9.8*waist],1.48,gold,.5);
        dot([shift,sh-9,forward+10.8*waist],.95,'#18786f',.56);
      }
      if(village)sweep([shift,sh-1,forward],[hx,sh+6,hz],4.7,4.25,skin);else limb([shift,sh,forward],[hx,hy-5,hz],4.6,skin);

      for(const d of [-1,1]){
        const angles=pose.arm[d>0?'f':'b'],a=angles[0],b=angles[1];
        const shoulder=[shift+d*side,sh-2,forward],arm=child?12:village?(female?14.8:15.55):14;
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
        if(!village&&move&&!item&&J[s+'reach']==null&&J[s+'arm']==null&&J[s+'bend']==null){
          const swing=-d*cos(phase)*gait*(act==='run'?.66:.37);
          elbow.splice(0,3,shoulder[0]+d*2,shoulder[1]-arm*cos(swing),forward+arm*sin(swing));
          const bend=swing+.22+(act==='run'?.88:.12)*gait;
          hand.splice(0,3,elbow[0]-d,elbow[1]-arm*.9*cos(bend),elbow[2]+arm*.9*sin(bend));
        }
        if(village&&move&&!item&&J[s+'arm']==null&&J[s+'reach']==null&&J[s+'bend']==null){
          const swing=-d*cos(phase)*gait*(act==='run'?38:21);
          const chain=M.arm({[s+'arm']:8,[s+'reach']:swing,[s+'bend']:10+gait*(act==='run'?57:7)},s,d,shoulder,arm,false);
          elbow.splice(0,3,...chain.elbow);hand.splice(0,3,...chain.hand);
        }else if((village&&['idle','talk','none'].includes(act))||(item&&['idle','none','sit','talk','walk','run'].includes(act))||['arm','reach','bend'].some(k=>J[s+k]!=null)){
          const chain=M.arm(J,s,d,shoulder,arm,item);
          elbow.splice(0,3,...chain.elbow);hand.splice(0,3,...chain.hand);
        }else{
          elbow[0]+=shift;hand[0]+=shift;
        }
        if((village||(!atlas&&female&&robe&&act!=='point'&&!acc.stick))&&!pose.namaste&&!(royal&&act==='point'&&!item)){
          sleeve(shoulder,elbow,hand,d,s,item);continue;
        }
        if(!atlas&&!pose.namaste&&!item&&!acc.stick&&act!=='point'){
          sweep(shoulder,elbow,3.44,2.82,shirt);
          sweep(elbow,hand,2.47,1.63,skin);
          sweep(mix(shoulder,elbow,.87),elbow,2.96,2.9,trim);
          if(acc.crown)ring(mix(elbow,hand,.77),mix(elbow,hand,.86),2.21,gold);
          handModel(elbow,hand,d,s);
          continue;
        }
        limb(shoulder,elbow,3.56,atlas==='king'?skin:shirt);
        limb(elbow,hand,2.52,atlas==='elder'?shirt:skin);
        dot(elbow,3.15,atlas||acc.crown?trim:shirt,.12);
        const cuff=hand.map((n,i)=>n*.76+elbow[i]*.24);
        if(atlas||acc.crown||acc.bangles)dot(cuff,2.86,trim,.48);
        if(pose.namaste&&!item)ball(...hand,1.76,4.43,2.8,skin);
        else M.grip({rod,ball,dot,oval},d,hand,s,J,item,skin);
        if(!item&&act==='point'&&d>0)rod(hand,[hand[0]+5,hand[1]+1,hand[2]+3],1.23,skin);
        if(!item&&acc.stick&&d<0)rod([hand[0],lift,hand[2]],[hand[0],hand[1]+8,hand[2]],1.04,'#91532b');
      }
      // Face landmarks and hair are positioned on the head surface.
      const r=headRadius;
      const headYaw=(J.turn||0)*rad,headTilt=(J.tilt||0)*rad+(pose.head||0)*.42,headPitch=max(-55,min(55,+J.headPitch||0))*rad;
      if(portrait){
        const anchor=view([hx,sh+1.7+pose.head*3,hz]);
        const size=(child?32:atlas==='elder'?31:village?24.6:28);
        headPatch={anchor,size,eyeTime:st.eyeAct&&J.gaze==null?t:null,emotion:st.portraitMood||face,gaze:J.gaze,yaw:turn/rad+(J.turn||0),tilt:headTilt+(atlas==='mother'?-.195:atlas==='potter'?-.09:0)*Math.sign(turn)};
        left=min(left,anchor[0]-size*1.25);right=max(right,anchor[0]+size*1.25);
        top=max(top,anchor[1]+size*1.25);
      }else{
      transform=([x,y,z])=>{
        const u=cos(headYaw)*(x-hx)+sin(headYaw)*(z-hz),v=y-hy,w=(z-hz)*cos(headYaw)-(x-hx)*sin(headYaw);
        const a=v*cos(headPitch)-w*sin(headPitch),b=v*sin(headPitch)+w*cos(headPitch);
        return [hx+u*cos(headTilt)-a*sin(headTilt),hy+a*cos(headTilt)+u*sin(headTilt),hz+b];
      };
      ball(hx,hy+.3,hz+r*.045,r,r*1.105,r*.989,skin);

      const eyeY=hy+.25+pose.head*3;
      for(const d of [-1,1]){
        ball(hx+d*r*.98,hy-.8,hz,2.31,3.21,1.92,skin);
        if(acc.earrings)dot([hx+d*r,hy-3.55,hz+1],1.45,gold,.5);
      }
      const style=sp.hair.style;
      ball(hx,hy+1,hz-3,r*1.03,r*1.15,r*.91,hair);
      if(style!=='bald'&&style!=='none'){
        ball(hx,hy+r*.71,hz-1,r*1.06,r*.58,r*1.04,hair);
        if(!acc.crown&&!acc.turban&&!acc.cap){
          for(let i=-3;i<=3;i++){
            const u=i/3,part=style==='side'?.14*u:female?.21*(1-abs(u)):0;
            const y=hy+r*(.93+part-.22*u*u);
            ball(hx+u*r*.81,y,hz+r*(.58-.22*u*u),r*.34,r*(style==='spiky'?.49:.33),r*.34,hair);
          }
        }
        if(female)for(const d of [-1,1])ball(hx+d*.91*r,hy+.39*r,hz+.1*r,.17*r,.53*r,.45*r,hair);
        if(style==='bun'||style==='braid')dot([hx,hy+(style==='bun'?10:0),hz-r],6.6,hair);
        if(style==='braid'||style==='twotails'||style==='long') for(const d of style==='braid'?[-1]:[-1,1]){
          for(let j=0;j<6;j++)dot([hx+d*(r-.7)+sin(j*.7+t*2)*.75,hy-j*4.3,hz-3.2-j],(style==='long'?5.4:4.1)-j*.26,hair);
        }
      }
      if(acc.turban){
        ball(hx,hy+r,hz,r*1.14,r*.62,r*1.13,acc.turban);
        for(let i=0;i<4;i++){
          const a=(i%2?1:-1)*(.19+i*.048);
          const axis=v=>view(modelVector(v));
          const radii=[1.24-.044*i,.26,1.21-.046*i];
          shape([hx,hy+r*(.79+i*.14),hz],
            [[cos(a),sin(a),0],[-sin(a),cos(a),0],[0,0,1]].map((v,j)=>[axis(v),(r*radii[j])**2]),acc.turban,.15);
        }
        if(acc.medal){
          dot([hx,hy+r*.98,hz+1.16*r],r*.215,gold,.6);
          dot([hx,hy+r*.98,hz+1.25*r],r*.14,'#006f78',.6);
        }
      }
      if(acc.cap){
        ball(hx,hy+r*.92,hz,r*1.14,r*.53,r*1.15,shirt);
        ball(hx,hy+r*.74,hz+r*.84,r,1.4,r*.81,trim);
      }
      const headTransform=transform;transform=null;
      if(acc.medal&&!atlas){
        const n=acc.beads||5;
        for(let i=-n;i<=n;i++){
          const d=i/n;
          dot([shift+d*8,sh-10+6*d*d,forward*.8+9*waist-3*d*d],.94,acc.medal,.6);
        }
        dot([shift,sh-12,forward*.7+9*waist],2.05,acc.medal,.55);
        dot([shift,sh-12,forward*.7+9*waist+1.5],1.14,trim,.45);
        for(const d of [-1,1])if(acc.earrings)dot([hx+d*r,hy-5.7,hz+1],1.18,trim,.55);
      }
      transform=headTransform;
      if(acc.crown){
        const metal=acc.crown==='silver'?'#cbd8ee':gold;
        const rim=acc.crown==='silver'?'#7f94be':'#b86116';
        const jewel=acc.crown==='silver'?'#6342ac':'#a31342';
        const at=(a,h,k=1.1)=>[hx+k*r*sin(a),hy+h*r,hz+k*r*cos(a)];
        ball(hx,hy+r*.93,hz,r*1.06,r*.41,r*1.06,acc.crown==='silver'?'#313875':'#87183a');
        for(let i=0;i<16;i++){
          const a=i*PI/8,b=a+PI/8,h=i===0?1.72:i%2?1.1:1.43;
          for(const [y,v,c] of [[.74,.083,rim],[.82,.096,metal],[.97,.07,metal]])
            rod(at(a,y),at(b,y),v*r,c,.48);
          const top=at(a,h,1.13);
          rod(at(a-.19,.92),top,r*.075,metal,.56);
          rod(at(a+.19,.92),top,r*.075,metal,.56);
          dot(top,r*(i%2?.063:.092),'#fff0bd',.5);
          if(!(i%2)){
            const p=at(a,i===0?1.18:1.07,1.13),k=i===0?.19:.12;
            dot(p,r*k,metal,.5);
            dot(at(a,i===0?1.18:1.07,1.13+k*.42),r*k*.78,i%4?'#008e82':jewel,.55);
          }
        }
      }
      eyes(hx,eyeY,hz+r*.887,r*.401,r*(child?.27:.237),0);
      ball(hx,hy-2,hz+r*.983,1.48,1.55,1.8,skin);
      if(acc.glasses)for(const d of [-1,1]){
        const lens=a=>[hx+d*r*.4+r*.342*cos(a),eyeY+r*.344*sin(a),hz+r*1.17-d*.35*cos(a)];
        for(let i=0;i<24;i++)rod(lens(i*PI/12),lens((i+1)*PI/12),.33,ink);
        rod(lens(d>0?0:PI),[hx+d*r,hy+.8,hz],.32,ink);
      }
      if(acc.glasses)rod([hx-1,eyeY,hz+r*1.17],[hx+1,eyeY,hz+r*1.17],.47,ink);
      if(acc.beard||old&&!female)ball(hx,hy-r*.77,hz+r*.52,r*.77,r*.64,r*.45,old?'#e4dbcf':hair);
      if(acc.mustache)for(const d of [-1,1]){
        const color=old?'#ece0ce':hair,k=acc.mustache==='thin'?.64:.91;
        const strand=u=>[hx+d*r*.54*u,hy-r*(.347+.064*sin(PI*u)),hz+r*(1.094-.12*u*u)];
        for(let i=0;i<4;i++)rod(strand(i/4),strand((i+1)/4),k*(1.15-.17*i),color);
        if(acc.crown||acc.turban)rod(strand(1),[hx+d*r*.59,hy-r*.24,hz+r*.91],k*.47,color);
      }
      if(acc.tilak||acc.bindi)ball(hx,hy+r*.44,hz+r*.94,.85,acc.tilak?2:1,.68,red);
      lips(hx,hy-r*(acc.mustache?.56:.51),hz+r*.974,child?3.7:3.36);
      if(act==='cry')for(const d of [-1,1])ball(hx+4*d,hy-3-(t*7)%6,hz+r*.96,.65,1.2,.55,'#84d6fe',.6);
      transform=null;
      }
    }else{
      creatures({kind,sp,st,t,move,step,phase,bounce,skin,shirt,trim,eyes,lips,ball,rod,limb,dot,box});
    }
    if(!shapes.length&&!mesh)return;
    // Render only visible pixels. The pixel density follows camera zoom and
    // export dimensions, never the size of a cached preview thumbnail.
    const ox=tr.a*st.x+tr.c*st.y+tr.e,oy=tr.b*st.x+tr.d*st.y+tr.f;
    const flip=st.flip?-1:1;
    const clipUnits=units*baseDensity/density;
    if(!tr.b&&!tr.c&&tr.a>0&&tr.d>0){
      left=max(left,(flip===1?-ox:ox-ctx.canvas.width)/clipUnits);
      right=min(right,(flip===1?ctx.canvas.width-ox:ox)/clipUnits);
      bottom=max(bottom,(oy-ctx.canvas.height)/clipUnits);top=min(top,oy/clipUnits);
    }
    if(right<=left||top<=bottom)return;
    left=Math.floor(left*units)-1;top=Math.ceil(top*units)+1;
    const width=Math.ceil(right*units)-left+1,height=top-Math.floor(bottom*units)+1;
    const w=Math.ceil(width/16)*16,h=Math.ceil(height/16)*16;
    const target=surface(ctx,w,h),pixels=target.image.data,zbuf=target.z;
    if(mesh)K.paint(mesh,pixels,zbuf,left,top,units,width,height,w);
    const drape=()=>M.garment(ctx,dress,{pixels,zbuf,left,top,units,w,h},node?require('./palace.js'):root.SVSPalace);
    for(let index=0;index<shapes.length;index++){
      // Draw skirt/kurta over the leg pass, then depth-test hands against fabric.
      if(underCloth&&index===underCloth)drape();
      const q=shapes[index];
      if(q.sweep){rasterTube(q);continue}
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
          if(q.lid){
            const {cx,cy,cz,right,vertical,w:rw,h:rh,open}=q.lid;
            const X=x+u-cx,Y=y+v-cy,Z=depth-cz;
            const a=(X*right[0]+Y*right[1]+Z*right[2])/rw;
            const b=(X*vertical[0]+Y*vertical[1]+Z*vertical[2])/rh;
            const mid=(1-open)*(-.19+.18*a*a);
            const edge=open*sqrt(max(0,1-a*a*(1-open*open)));
            if(abs(b-mid)>edge)continue;
          }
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
    if(dress&&!underCloth)drape();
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
    if(st.finePreview){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";}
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
  const API={draw,plant};
  if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SVSVolume=API;
})(this);
