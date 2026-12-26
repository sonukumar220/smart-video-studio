const assert=require('node:assert/strict'),M=require('./palace'),R=require('./render');
const {createCanvas,loadImage}=require('./render-kit/node_modules/@napi-rs/canvas');
(async()=>{
 const cv=createCanvas(240,240),c=cv.getContext('2d'),ids={},imgs={};
 for(const {key} of M.list){
  const im=imgs[key]=await loadImage(__dirname+'/'+M.file(key));ids[key]=key;
  const seen=new Set();
  for(let i=0;i<8;i++){
   c.clearRect(0,0,240,240);
   M.draw(c,im,key,120,230,220,i*45,false,1,false);
   const data=c.getImageData(0,0,240,240).data;
   assert(data.filter((v,j)=>j%4===3&&v>100).length>3000);
   seen.add(cv.toBuffer('image/png').toString('base64'));
  }
  assert.equal(seen.size,8);
 }
 let i=0;const d=M.project({...ids,lake:'lake',theme:'theme'},()=>String(++i));
 assert.equal(R.projectLength(d),15);assert.equal(d.cast.length,6);
 imgs.lake=await loadImage(__dirname+'/'+M.file('lake'));
 const cast=l=>d.cast.find(x=>x.id===l.castId);
 for(let t=0;t<15;t+=.5)R.drawScene(c,d.scenes[0],t,{getImg:l=>imgs[cast(l)?.assetId||l.assetId],getSpec:l=>cast(l)?.rig});
 console.log('48 directional views and 15s project passed');
})().catch(e=>{console.error(e);process.exitCode=1});
