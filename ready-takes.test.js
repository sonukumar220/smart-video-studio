const assert=require('node:assert/strict'),fs=require('node:fs');
const R=require('./render'),LS=require('./lipsync'),{build}=require('./ready-takes');
const pack=require('./story-takes-v1.json');
let seq=0;
const read=async name=>new Blob([fs.readFileSync(name)]);
const open=k=>build(pack,k,{uid:()=>String(++seq)},read);
(async()=>{
  for(const key of ['compact','full']){
    const {assets,doc}=await open(key),sc=doc.scenes[0];
    assert.equal(sc.dur,key==='full'?47.88:15);
    assert.equal(sc.lines.length,key==='full'?10:3);
    assert.equal(assets.size,sc.lines.length+5);
    assert.ok(sc.cam.keys.every((k,i,a)=>k.t<=sc.dur&&(!i||k.t>=a[i-1].t)));
    for(const l of sc.lines){
      assert(l.start+l.dur<=sc.dur);
      assert.equal(l.lipDetail.id,l.audioId);
      assert(assets.get(l.audioId).blob.size>5000);
      assert(sc.layers.some(a=>a.castId===l.castId));
      if(l.reaction)assert(R.reactionAt(sc,l.start+l.reaction.at+.05));
    }
    for(const id of R.sliceProject(doc,1,1).assetIds)assert(assets.has(id));
    const another=await open(key);
    for(const id of assets.keys())assert(!another.assets.has(id));
    console.log(key,assets.size,'assets, reactions, timeline and independent copies passed');
  }
  await assert.rejects(open('unknown'));
  await assert.rejects(build(pack,'full',{uid:()=>String(++seq)},async()=>new Blob([])));
})().catch(e=>{console.error(e);process.exitCode=1});
