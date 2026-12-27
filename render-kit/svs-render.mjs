#!/usr/bin/env node
// Smart Video Studio render kit: deterministic MP4, resumable verified chunks.
// node render-kit/svs-render.mjs video.json --res 1080 --out video.mp4 --resume --compact --single
// node render-kit/svs-render.mjs prepare video.json work [--res 4k] [--compact]
// node render-kit/svs-render.mjs chunk work/prepared.json <id> out.mp4
// node render-kit/svs-render.mjs finish work out.mp4 chunk0.mp4 chunk1.mp4 …
import {prepare,renderChunk,finish,renderIdentity,resumablePrepared,validChunk} from './lib.mjs';
import path from 'node:path';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
async function fileDigest(file){const h=createHash('sha256');for await(const b of fs.createReadStream(file))h.update(b);return h.digest('hex');}
const a=process.argv.slice(2);
const flag=(k,d)=>{const i=a.indexOf('--'+k);if(i<0)return d;const v=a[i+1];if(v==null||v.startsWith('--'))throw Error('--'+k+' requires a value');a.splice(i,2);return v;};
const toggle=k=>{const i=a.indexOf('--'+k);if(i<0)return false;a.splice(i,1);return true;};
try{
  const res=flag('res'),fps=flag('fps'),out=flag('out'),work=flag('work'),chunkSec=flag('chunk-sec'),timing=flag('timing');
  const noTts=toggle('no-tts'),resume=toggle('resume'),compact=toggle('compact'),single=toggle('single');
  const settings={};if(res)settings.res=res;if(fps)settings.fps=+fps;if(noTts)settings.tts=false;
  if(timing){if(!['editor','reflow'].includes(timing))throw Error('--timing editor|reflow');settings.timing=timing;}
  if(chunkSec!=null&&(!Number.isFinite(+chunkSec)||+chunkSec<=0))throw Error('--chunk-sec must be positive');
  const options={settings,chunkSec:chunkSec==null?undefined:+chunkSec,compact,cache:true};
  const cmd=a[0];
  if(cmd==='prepare')await prepare(a[1],a[2]||'work',options);
  else if(cmd==='chunk')await renderChunk(a[1],+a[2],a[3],{res});
  else if(cmd==='finish')finish(a[1],a.slice(3),a[2],{split:!single});
  else{
    const job=a[0];if(!job){console.log('usage: svs-render.mjs video.json --res 1080|4k --out video.mp4 --work folder --resume --compact --single');process.exit(1);}
    const w=work||path.join(path.dirname(path.resolve(job)),'svs-work'),o=out||job.replace(/\.json$/,'')+'.mp4';
    const identity=renderIdentity(job,settings,options.chunkSec);
    const cached=resume?resumablePrepared(w,identity):null;
    const prep=cached||await prepare(job,w,{...options,identity});
    if(cached)console.log('[svs] सुरक्षित तैयारी मिली, वहीं से जारी');
    const files=[]
    let paused=false,completed=0,encoded=0,previous=-1,firstFrame=null,start=0,blocked=0,pausedAt=0,last=-1
    const control=process.stdin.isTTY?(await import('node:readline')).createInterface({input:process.stdin,output:process.stdout}):null
    control?.on('line',line=>{
      if(line.trim().toLowerCase()!=='p')return
      paused=!paused
      if(paused)pausedAt=Date.now()
      else blocked+=Date.now()-pausedAt
      console.log(paused?'रोक रहे हैं • जारी करने के लिए P और Enter':'फिर शुरू')
    })
    const report=async(frame,scene)=>{
      while(paused)await new Promise(r=>setTimeout(r,200))
      if(firstFrame===null){firstFrame=frame;start=Date.now();blocked=0}
      const total=prep.chunks.at(-1).f1,pc=Math.floor(frame*100/total)
      if(previous>=0)encoded+=Math.min(frame-previous,Math.max(1,Math.floor(prep.settings.fps/2)))
      previous=frame
      if(pc===last&&frame%prep.settings.fps!==0)return
      const elapsed=Date.now()-start-blocked
      const eta=encoded>0?Math.ceil(elapsed*(total-frame)/encoded/1000):'…'
      console.log(pc+'% • सीन '+(scene+1)+'/'+prep.doc.scenes.length+' • बाकी लगभग '+eta+' सेकंड • सुरक्षित फ़्रेम '+completed)
      last=pc
    }
    for(const c of prep.chunks){
      const f=path.join(w,`chunk_${c.id}.mp4`),mark=f+'.json';let reuse=false;
      if(resume)try{const m=JSON.parse(fs.readFileSync(mark,'utf8'));reuse=m.identity===identity&&m.f0===c.f0&&m.f1===c.f1&&m.bytes===fs.statSync(f).size&&m.sha256===await fileDigest(f)&&validChunk(f,c,prep.settings,prep.doc.ratio);}catch{}
      if(reuse)console.log('[svs] verified chunk',c.id,'reused');
      else{
        fs.rmSync(mark,{force:true});await renderChunk(path.join(w,'prepared.json'),c.id,f,{onFrame:report});
        fs.writeFileSync(mark+'.tmp',JSON.stringify({identity,f0:c.f0,f1:c.f1,bytes:fs.statSync(f).size,sha256:await fileDigest(f)}));fs.renameSync(mark+'.tmp',mark);
      }
      files.push(f);completed=c.f1;
    }
    if(control)control.close();
    finish(w,files,o,{split:!single});console.log('100% • MP4 तैयार',o);
  }
}catch(e){console.error('❌',e.message);process.exit(1);}
