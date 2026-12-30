const assert=require('node:assert/strict'),fs=require('node:fs');
const M=Function(fs.readFileSync('movie.js','utf8').split(';(function(){')[0]+';return MovieTools')();
const a=[{dur:25,chapter:1},{dur:25,chapter:1},{dur:25,chapter:1}],before=JSON.stringify(a);
assert.deepEqual(M.chapters(a,65).map(g=>g.sec),[50,25]);assert.deepEqual(M.chapters(a,30).map(g=>g.sec),[25,25,25]);assert.equal(M.localPartWarnings(a,'720').length,0);assert.equal(M.localPartWarnings(a,'4k').length,0);assert.equal(JSON.stringify(a),before);
const b=[{dur:31},{dur:65},{dur:76}],saved=JSON.stringify(b);
assert.deepEqual(M.localPartWarnings(b,'4k').map(x=>x.i),[0,1,2]);assert.deepEqual(M.localPartWarnings(b,'720').map(x=>x.i),[2]);assert.match(M.localPartWarnings(b,'720')[0].msg,/76.0.*65.*PC/);assert.equal(M.localPartWarnings([{dur:30}],'4k').length,0);assert.equal(JSON.stringify(b),saved);assert.equal(M.chapters([{dur:76}],65)[0].sec,76);
assert.match(fs.readFileSync('movie.js','utf8'),/scan\(d,tell,stale,res,batch\)/);assert.match(fs.readFileSync('editor.js','utf8'),/कैनवास '\+drawFPS\.toFixed\(1\)/);console.log('Chapter warning and diagnostic tests passed');
