// node tests/batch-list.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const s=fs.readFileSync(require.resolve('../story-video.js'),'utf8')
const src=s.slice(s.indexOf(' const bookmarkKey='),s.indexOf(' const pack=',s.indexOf(' const bookmarkKey=')))
let raw=null,allow=true,fail=false,unreadable=false
const localStorage={getItem(){if(unreadable)throw Error();return raw},setItem(k,v){if(fail)throw Error();raw=v},removeItem(){raw=null}}
function tab(jobs=[]){
 const ctx={list:{children:jobs.map(()=>({querySelector:()=>null}))},document:{createElement:()=>({style:{}})},saved:{after(){}},jobs,localStorage,confirm:()=>allow,status:{},busy:false,
 perScene:{checked:false},zipMode:{value:'0'},load:()=>['a','b','dub','empty','bad'].map(id=>({id,movieDub:id==='dub',title:'title '+id})),
 SVSStore:{async loadDoc(id){if(id==='bad')throw Error();return {scenes:id==='empty'?[]:[{}],ratio:'16:9'}}}}
 return vm.runInNewContext(src+';function draw(){listState()}draw();({moveBatch,setBusy:v=>busy=v,keepList,recallList,forgetList,status,jobs,perScene,zipMode})',ctx)
}
;(async()=>{
 const a={id:'a',checkpoints:new Map([[1,'url']])},b={id:'b',done:true,parts:['kept']}
 const order=tab([a,b])
 order.moveBatch(a,-1);order.moveBatch(b,1);order.moveBatch({},1);order.moveBatch(b,-2)
 order.setBusy(true);order.moveBatch(a,1);order.setBusy(false)
 assert.deepEqual(order.jobs,[a,b])
 order.moveBatch(b,-1)
 assert.equal(order.jobs[0],b);assert.equal(order.jobs[1],a)
 assert.equal(order.jobs[1].checkpoints.get(1),'url');assert.equal(order.jobs[0].parts[0],'kept')
 order.keepList.onclick()
 const restored=tab();await restored.recallList.onclick()
 assert.deepEqual(restored.jobs.map(j=>j.id),['b','a'])
 order.moveBatch(b,1);assert.deepEqual(order.jobs,[a,b])
 raw=null
 const t=tab([{id:'b',raw:'private',title:'private',file:'file',parts:['url']},{id:'a'}])
 t.perScene.checked=true;t.zipMode.value='512';t.keepList.onclick()
 const original=raw
 assert.deepEqual(JSON.parse(raw),{ids:['b','a'],perScene:true,zip:'512'})
 t.zipMode.value='128';t.keepList.onclick();const phone=tab();await phone.recallList.onclick();assert.equal(phone.zipMode.value,'128');raw=original
 const next=tab();await next.recallList.onclick()
 assert.deepEqual(next.jobs.map(j=>j.id),['b','a']);assert.equal(next.perScene.checked,true);assert.equal(next.zipMode.value,'512')
 assert.equal(next.jobs[0].title,'title b');assert(!next.jobs[0].done)
 next.zipMode.value='1024';await next.recallList.onclick();assert.equal(next.jobs.length,2);assert.equal(next.zipMode.value,'1024')
 tab([{}]).keepList.onclick();assert.equal(raw,original)
 allow=false;next.keepList.onclick();next.forgetList.onclick();assert.equal(raw,original)
 allow=true;fail=true;next.keepList.onclick();assert.equal(raw,original)
 raw=JSON.stringify({...JSON.parse(raw),ids:['bad','gone','dub','empty','a','a','b']})
 const more=tab([{id:'b'}]);await more.recallList.onclick()
 assert.deepEqual(more.jobs.map(j=>j.id),['b','a']);assert.equal(more.zipMode.value,'0');assert.match(more.status.textContent,/4 नहीं/)
 for(raw of ['{','null','{}','{"ids":[2]}'])assert(tab().recallList.disabled)
 unreadable=true;assert(tab().recallList.disabled);unreadable=false
 next.forgetList.onclick();assert.equal(raw,null);assert.equal(next.jobs.length,2)
 console.log('saved order, privacy, reload, merge, missing, denied storage and clear passed')
})()
