// Run offline with Node 20+. Exercise real storage code with stalled IndexedDB events.
const assert=require('node:assert/strict'),fs=require('node:fs')
const src=fs.readFileSync(require.resolve('../movie.js'),'utf8')
const code=src.slice(src.indexOf(' async function cache('),src.indexOf(" run('filmLocal'"))
let req,tx,aborts=0,closes=0,opens=0,timers=new Set()
const indexedDB={open(){opens++;return req={}}}
const db={
 close(){closes++},
 transaction(){
  const store={get:()=>({result:'saved'}),put:()=>({result:'key'})}
  return tx={objectStore:()=>store,abort(){aborts++}}
 }
}
function expire(){
 assert.equal(timers.size,1)
 ;[...timers][0]()
}
const {cache,chunk}=Function('indexedDB','setTimeout','clearTimeout',code+';return {cache,chunk}')(
 indexedDB,fn=>{timers.add(fn);return fn},id=>timers.delete(id))
async function test(){
 const ctl=new AbortController()
 let p=cache(ctl.signal)
 ctl.abort()
 await assert.rejects(Promise.race([p,new Promise(resolve=>setTimeout(resolve,100))]),{name:'AbortError'})
 req.result=db;req.onsuccess()
 assert.equal(closes,1,'late open leaked a connection')
 await assert.rejects(cache(ctl.signal),{name:'AbortError'})
 assert.equal(opens,1)
 p=cache();expire();await assert.rejects(p)
 req.result=db;req.onsuccess();assert.equal(closes,2)
 p=cache();req.onblocked();await assert.rejects(p)
 req.result=db;req.onsuccess();assert.equal(closes,3)
 p=cache();req.result=db;req.onsuccess();assert.equal(await p,db)
 for(const value of [undefined,new Blob(['clip'])]){
  const pause=new AbortController()
  p=chunk(db,'part',value,pause.signal);pause.abort()
  await assert.rejects(p,{name:'AbortError'})
  tx.onabort?.()
  p=chunk(db,'part',value);expire();await assert.rejects(p)
  tx.oncomplete?.()
  p=chunk(db,'part',value,pause.signal);await assert.rejects(p,{name:'AbortError'})
  const clean=new AbortController()
  p=chunk(db,'part',value,clean.signal);tx.oncomplete()
  assert.equal(await p,value?'key':'saved')
  clean.abort()
  assert.equal(timers.size,0)
 }
 assert.equal(aborts,4)
 console.log('Cache open/read/write pause, timeout, cleanup and retry passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
