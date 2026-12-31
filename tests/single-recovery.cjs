// Offline single-movie pause/retry, no IndexedDB storage required.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync(require.resolve('../movie.js'),'utf8')
const scope=src.slice(0,src.indexOf(';(function()'))+
 src.slice(src.indexOf(' let task=null'),src.indexOf(' const checkPicture='))+
 src.slice(src.indexOf(" run('filmLocal'"),src.lastIndexOf('})()'))+';globalThis.leave=clear'
async function exercise(mode){
 const doc={scenes:[{dur:2},{dur:2},{dur:2}]},calls=[],live=new Set(),links=[]
 let run,paused=false,serial=0,broken=false
 const fields={filmRes:{value:'720'},filmFPS:{value:'25'},filmPerScene:{checked:true},
  filmParts:{append:x=>links.push(x),replaceChildren:()=>links.length=0},filmIssues:{replaceChildren(){}},filmProgress:{}}
 const ctx={crypto,TextEncoder,el:k=>fields[k],run:(_,f)=>run=f,scan:()=>true,
  document:{createElement:()=>({})},window:{MediaRecorder:{isTypeSupported:()=>true}},
  HTMLCanvasElement:{prototype:{captureStream:true}},R:{projectLength:()=>6,timecode:String},
  URL:{createObjectURL:b=>{const key='blob:'+serial++;live.add(key);return key},revokeObjectURL:key=>live.delete(key)},
  cache(){if(mode!=='quota')throw Error('disabled');return {close(){}}},
  chunk(db,k,b){if(b)throw Error('quota')},
  Editor:{film:{record:g=>{
   calls.push(g.first)
   if(calls.length===2){
    if(mode==='pause'){paused=true;return}
    throw Error('interrupted')
   }
   return new Blob([String(g.first)],{type:'video/mp4'})
  }}},
  checkPicture:()=>true,
  SVSJoin:{timing:()=>{const ok=!broken;broken=false;return {ok}},join:parts=>new Blob(parts)}
 }
 vm.runInNewContext(scope,ctx)
 const attempt=()=>run(doc,()=>{},()=>paused,new AbortController().signal,'project',null)
 if(mode==='pause')await attempt()
 else await assert.rejects(attempt(),/interrupted/)
 assert.equal(live.size,1)
 paused=false
 if(mode==='revision')doc.scenes[0].title='new'
 if(mode==='quality')fields.filmFPS.value='30'
 if(mode==='corrupt')broken=true
 if(mode==='leave')ctx.leave()
 await attempt()
 const reuse=['blocked','quota','pause'].includes(mode)
 assert.deepEqual(calls,reuse?[1,2,2,3]:[1,2,1,2,3],mode)
 assert.equal(links.length,4)
 assert.equal(live.size,4,'stale URLs leaked')
 assert.ok(links.every(a=>live.has(a.href)))
 ctx.leave();assert.equal(live.size,0)
 console.log('single MP4',mode,'passed')
}
;(async()=>{for(const mode of ['blocked','quota','pause','revision','quality','corrupt','leave'])await exercise(mode)})().catch(e=>{console.error(e);process.exitCode=1})
