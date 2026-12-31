// Offline checks for edited dialogue, split appearances and photo actors.
const assert=require('node:assert/strict')
const src=require('node:fs').readFileSync(require.resolve('../movie.js'),'utf8')
const M=Function(src.slice(0,src.indexOf(';(function()'))+';return MovieTools')()
const line=(start,dur=2)=>({text:'ठीक',start,dur,audioId:'clip'})
const audit=(lines,actors=[],dur=6)=>M.audit({cast:[{id:'a',name:'नाम'}],scenes:[{dur,lines,layers:[{kind:'bg',color:'white'},...actors]}]})
const lines=[line(4),line(0),line(2)]
const original=JSON.stringify(lines)
assert.deepEqual(audit(lines),[])
assert.equal(JSON.stringify(lines),original)
assert.deepEqual(audit([line(4),line(0,5)]).filter(x=>x.msg.includes('एक साथ')).map(x=>[x.line,x.panel,x.i]),[[0,'lines',0]])
assert.deepEqual(audit([line(5,1),line(0)]).filter(x=>x.msg.includes('लंबा विराम')).map(x=>x.line),[0])
assert.deepEqual(audit([line(NaN),line(0,4),line(2)]).map(x=>x.line).sort(),[0,2])
const actor=(start,dur,opt={})=>({kind:'char',castId:'a',start,dur,...opt})
const speech={...line(0,6),castId:'a',lip:[[0,'E']]}
const first=actor(0,2),last=actor(2,4)
const check=layers=>audit([speech],layers).map(x=>x.msg)
assert.deepEqual(check([last,first]),[])
assert.deepEqual(check([actor(0,6,{kind:'photo',assetId:'portrait'})]),[])
assert.match(check([first,{...last,hidden:true}]).join(),/दिखाई/)
assert.match(check([first,actor(2.4,3.6)]).join(),/दिखाई/)
assert.match(check([actor(0,6,{kind:'image'})]).join(),/दिखाई/)
const track={data:Array(120).fill(90),dt:.05,bands:Array(120).fill([32])}
const R={
 isActive:(l,t)=>!l.hidden&&t>=l.start&&t<=l.start+l.dur,
 layerState:(l,t)=>{assert.ok(R.isActive(l,t));return {x:l.off?-50:220,y:350,h:250}},
 camAt:()=>null,talkState:()=>({line:speech}),smoothMouth:(_,l)=>[l.flat?0:.25],
 alignedHints:()=>[{shape:'A',a:4,b:4.1}]
}
const face=layers=>M.faceCheck({dur:6,layers},speech,R,'16:9',track)
assert.equal(face([first,last]).split(' • ')[0],'प/ब/म पर होंठ जाँचें')
assert.equal(face([first,{...last,hindiLip:false}]),'')
assert.match(face([first,{...last,flat:true}]),/बंद/)
assert.match(face([first,{...last,off:true}]),/फ़्रेम/)
assert.equal(face([first,{...last,off:true},last]).split(' • ')[0],'प/ब/म पर होंठ जाँचें')
assert.doesNotMatch(face([first,{...last,hidden:true,flat:true}]),/बंद/)
assert.equal(face([first,{...last,kind:'photo',assetId:'portrait'}]),'')
console.log('Dialogue order, navigation, gaps, photo coverage, split faces and Hindi mouth checks passed')
