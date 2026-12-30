// Node 20+. Use real movie/editor checks with local PCM and no services.
const assert=require('node:assert/strict'),fs=require('node:fs')
const source=f=>fs.readFileSync(require.resolve('../'+f+'.js'),'utf8')
const movie=source('movie'),editor=source('editor')
const MovieTools=Function(movie.slice(0,movie.indexOf(';(function()'))+';return MovieTools')()
const checkCode=editor.slice(editor.indexOf('    async check(d,notify,paused)'),editor.indexOf('    job(res,fps)'))
const scanCode=movie.slice(movie.indexOf(' async function scan('),movie.indexOf(" run('filmCheck'"))
const pcm=(duration,quiet=false)=>{
 const samples=new Float32Array(duration*1000)
 if(!quiet)samples.fill(.25)
 return {duration,numberOfChannels:1,length:samples.length,sampleRate:1000,getChannelData:()=>samples}
}
const clips={speech:pcm(2),theme:pcm(1),silent:pcm(2,true),cut:pcm(2.5),late:pcm(3)}
const scene=(extra={})=>({layers:[{kind:'bg',color:'white'}],dur:2,lines:[],...extra})
async function run(){
 let stopped=false,reads=[],issues=[]
 const S={async audio(id){
  reads.push(id)
  if(id==='stop'){stopped=true;return null}
  if(id==='bad')throw Error('decode')
  return clips[id]||null
 }}
 const doc={scenes:[scene({voice:{assetId:'missing'},music:{assetId:'bad'}})]}
 const R={sceneLength:s=>s.dur},LS={detail(){return {}}}
 const film=Function('MovieTools','S','doc','R','LS','ac','return ({'+checkCode+'})')(MovieTools,S,doc,R,LS,()=>({}))
 const check=()=>film.check(doc,()=>{},()=>stopped)
 const scan=Function('MovieTools','Editor','show','desk',scanCode+';return scan')(MovieTools,{film},list=>issues=list,{querySelector:()=>({})})
 const batch=()=>scan(doc,()=>{},()=>stopped,'720',{})
 const notes=async()=> (await check()).map(x=>x.msg).join('|')
 await assert.rejects(batch(),/सीन 1 .*आवाज़.*फ़ाइल नहीं खुली/)
 assert.equal(issues.filter(x=>x.panel==='audio'&&x.i===0&&x.line===-1).length,2)
 assert.match(issues[1].msg,/संगीत/)
 doc.scenes=[scene({voice:{assetId:'speech'},music:{assetId:'theme',loop:true}}),scene({voice:{assetId:'speech'},music:{assetId:'theme',loop:true}})]
 reads=[]
 assert.equal(await notes(),'')
 assert.deepEqual(reads.sort(),['speech','theme'])
 doc.scenes=[scene({voice:{assetId:'cut',offset:-.5}})]
 assert.equal(await notes(),'')
 doc.scenes=[scene({voice:{assetId:'speech',offset:.75}})]
 assert.match(await notes(),/0.75 सेकंड/)
 doc.scenes=[scene({voice:{assetId:'speech',offset:-2}}),scene({music:{assetId:'theme',offset:2,loop:true}})]
 assert.equal((await check()).filter(x=>/बाहर/.test(x.msg)).length,2)
 doc.scenes=[scene({voice:{assetId:'silent'},music:{assetId:'theme',loop:true}})]
 assert.match(await notes(),/आवाज़ नहीं/)
 doc.scenes=[scene({lines:[{text:'ठीक',audioId:'late',dur:2,start:0}]})]
 const line=(await check()).find(x=>/1.00 सेकंड/.test(x.msg))
 assert.equal(line.line,0);assert.equal(line.panel,'lines')
 doc.scenes=[scene({lines:[{text:'ठीक',audioId:'missing',dur:2,start:0}]})]
 await assert.rejects(batch(),/सीन 1 .*संवाद 1/)
 doc.scenes=[scene({music:{assetId:'late'}})]
 assert.doesNotMatch(await notes(),/कटेगी/)
 doc.scenes=[scene({voice:{assetId:'speech'},music:{assetId:'bad'}})]
 await assert.rejects(batch(),/सीन 1 .*संगीत/)
 doc.scenes=Array.from({length:1500},()=>scene({voice:{assetId:'speech'},music:{assetId:'theme',loop:true}}))
 reads=[]
 assert.equal(await notes(),'')
 assert.deepEqual(reads,['speech','theme'])
 doc.scenes=[scene({lines:[{audioId:'silent',castId:'a',lip:[[0,'A']],text:'ठीक',start:0,dur:2}]})]
 MovieTools.faceCheck=()=>'विराम में होंठ खुल रहे हैं'
 const both=await notes()
 assert.match(both,/आवाज़ नहीं/)
 assert.match(both,/होंठ खुल रहे/)
 doc.scenes=[scene({voice:{assetId:'stop'},music:{assetId:'theme'}})]
 reads=[]
 await assert.rejects(check(),/जाँच रुकी/)
 assert.deepEqual(reads,['stop'])
 console.log('Scene voice, music, duration, offsets, cancellation, asset reuse and batch gate passed')
}
run().catch(e=>{console.error(e);process.exitCode=1})
