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
    P.draw(ctx,actor.rig,{x:90,y:158,h:136,lt:.7,action:actor.action,expr:actor.expr,style:'desi2d'});
    const data=canvas.toBuffer('image/png').toString('base64');
    if(prints.has(data)) console.log('same',item.id,prints.get(data));
    prints.set(data,item.id);
  }
}
console.log(prints.size,'unique actor thumbnails');
assert.equal(prints.size,C.sheets.actors.length+C.sheets.animals.length);
assert.equal(C.roles.length,114);
assert.equal(C.sheets.actors.length,4560);
prints.clear();
const bg=createCanvas(192,108);
for(const item of C.sheets.places)for(let f=0;f<C.frame.length;f++)for(let a=0;a<C.air.length;a++){
  const id=C.bgId(item.key,f,a);
  B.draw(bg.getContext('2d'),id,192,108,1);
  const data=bg.toBuffer('image/png').toString('base64');
  if(prints.has(data))console.log('same',id,prints.get(data));
  prints.set(data,id);
}
console.log(prints.size,'unique place thumbnails');
assert.equal(prints.size,C.sheets.places.length*C.frame.length*C.air.length);
assert.equal(C.sheets.places.length,71);
assert.equal(C.sheets.places.filter(x=>x.key==='b_wheat_lane').length,1);
assert.equal(C.sheets.places.filter(x=>x.key==='b_river_bridge').length,1);
assert.equal(C.air.length,10);
assert.equal(Object.keys(C.examples).length,14);
assert.ok(PR.find('ऋषि के हाथ में त्रिशूल और डमरू था').includes('trishul'));
assert.equal(B.pick('स्वर्ग में'), 'heavens');
const vm=require('node:vm'),fs=require('node:fs');
const scope={SVSRender:require('./render'),SVSTimeline:require('./timeline'),SVSStore:require('./store'),SVSPuppet:P,SVSLip:require('./lipsync'),SVSBg:B,SVSTTS:require('./tts'),SVSProps:PR,SVSAuto:require('./autoscene'),SVSCollection:C};
vm.runInNewContext(fs.readFileSync(__dirname+'/editor.js','utf8').replace('  return { film, open, stop, setMode,','  globalThis.test={storyScenes,collectionView}; return { film, open, stop, setMode,')+';globalThis.doc=Editor.buildFromScript({ratio:"16:9",emptyStage:true});',scope);
assert.equal(scope.doc.scenes[0].lines.length,0);
assert.match(scope.test.collectionView(),/पशु-पक्षी/);
for(const [place,text] of Object.values(C.examples)){
  const story=scope.test.storyScenes(text,place,true);
  for(const sc of story.scenes){
    assert.ok(B.KINDS[sc.layers[0].proc]);
    assert.ok(sc.layers.every(l=>l.dur>0));
    scope.SVSRender.drawScene(ctx,sc,.8,{getImg:()=>null,getSpec:l=>story.cast.find(c=>c.id===l.castId)?.rig});
  }
}
const sample=scope.test.storyScenes('राजा: मेरे पास एक गदा है।\nऋषि: यहाँ कबूतर है।','heavens',true);
assert.ok(sample.cast.find(c=>c.name==='राजा').rig.acc.crown);
assert.ok(sample.scenes[0].layers.some(l=>l.prop==='gada'));
assert.ok(sample.cast.some(c=>c.rig.kind==='kabootar'));
scope.SVSRender.drawScene(ctx,{layers:[PR.layer('kalash',{dur:2})],dur:2},.3,{transparent:true,getImg:()=>null});
assert.equal(ctx.getImageData(0,0,1,1).data[3],0);
console.log('Templates, props, animal casting and transparent export passed');
