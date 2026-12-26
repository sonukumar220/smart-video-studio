const assert=require('node:assert/strict');
const {createCanvas}=require('./render-kit/node_modules/@napi-rs/canvas');
const P=require('./puppet'), B=require('./bg');require('./animals');require('./bgdesi');require('./bgmore');
const C=require('./collection'), PR=require('./props');
const canvas=createCanvas(180,180),ctx=canvas.getContext('2d');
const prints=new Map();
for(const list of [C.sheets.actors,C.sheets.animals]){
  for(const item of list){
    ctx.clearRect(0,0,180,180);
    const actor=C.actor(item);
    P.draw(ctx,actor.rig,{x:90,y:158,h:136,lt:.7,action:actor.action,expr:actor.expr,style:'volume'});
    const data=canvas.toBuffer('image/png').toString('base64');
    if(prints.has(data)) console.log('same',item.id,prints.get(data));
    prints.set(data,item.id);
  }
}
console.log(prints.size,'unique actor thumbnails');
assert.equal(prints.size,C.sheets.actors.length+C.sheets.animals.length);
assert.equal(C.sheets.actors.length,4560);
const rig=C.human(406).rig;
function frame(yaw,talking=false){
  ctx.clearRect(0,0,180,180);
  P.draw(ctx,rig,{x:90,y:158,h:136,lt:.7,action:'idle',style:'volume',yaw,talking,vis:talking?'A':'X'});
  return canvas.toBuffer('image/png');
}
assert.notDeepEqual(frame(0),frame(90));
assert.notDeepEqual(frame(90),frame(180));
assert.notDeepEqual(frame(0),frame(0,true));
