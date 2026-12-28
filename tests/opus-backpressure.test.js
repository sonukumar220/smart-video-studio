'use strict';
// Model a slow WebCodecs audio encoder. Calling flush repeatedly drains and
// pads Opus mid-stream, so the production export must only flush at the end.
const assert=require('node:assert/strict');
const E=require('../3d-export');
let lastAudio;
class AudioDataMock {
  constructor({timestamp}){this.timestamp=timestamp;}
  close(){}
}
class AudioEncoderMock {
  static async isConfigSupported(config){return {supported:true,config};}
  constructor({output}){this.output=output;this.queue=[];this.flushing=0;this.draining=false;this.received=0;this.closed=false;lastAudio=this;}
  get encodeQueueSize(){return this.queue.length;}
  configure(){}
  encode(input){
    this.received++;
    this.queue.push(input.timestamp);
    if(!this.draining){this.draining=true;setTimeout(()=>this.drain(),0);}
  }
  drain(){
    if(this.closed){this.queue.length=0;this.draining=false;return;}
    const ts=this.queue.shift();
    if(ts!==undefined)this.output({byteLength:3,timestamp:ts,duration:20000,copyTo(b){b.set([1,2,3]);}});
    if(this.queue.length)setTimeout(()=>this.drain(),0);else this.draining=false;
  }
  async flush(){
    this.flushing++;
    while(this.queue.length)await new Promise(r=>setTimeout(r,0));
    // A flush during an ongoing stream yields a padded packet at the next
    // input's timestamp. Final flush is valid and does not overlap.
    this.output({byteLength:3,timestamp:this.received*20000,duration:20000,copyTo(b){b.set([1,2,3]);}});
  }
  close(){this.closed=true;}
}
class VideoFrameMock {
  constructor(_canvas,{timestamp,duration}){Object.assign(this,{timestamp,duration});}
  close(){}
}
class VideoEncoderMock {
  static async isConfigSupported(config){return {supported:true,config};}
  constructor({output}){this.output=output;this.encodeQueueSize=0;}
  configure(){}
  encode(frame,{keyFrame}){this.output({byteLength:3,timestamp:frame.timestamp,duration:frame.duration,type:keyFrame?'key':'delta',copyTo(b){b.set([1,2,3]);}});}
  async flush(){}
  close(){}
}
Object.assign(global,{AudioData:AudioDataMock,AudioEncoder:AudioEncoderMock,VideoFrame:VideoFrameMock,VideoEncoder:VideoEncoderMock});
(async()=>{
 const duration=2,audio=new Float32Array(duration*48000);
 const output=await E.exportClip({canvas:{width:320,height:180},duration,fps:24,render(){},voice:{sampleRate:48000,numberOfChannels:1,getChannelData:()=>audio}});
 assert.equal(lastAudio.received,100);
 assert.equal(lastAudio.flushing,1,'Only the terminal Opus flush is permitted');
 assert.equal(output.frames,48);
 assert.equal(output.duration,2);
 assert.ok(output.blob.size>0);
 console.log('Opus backpressure: 100 input blocks, one terminal flush, all 48 video frames');
})().catch(e=>{console.error(e);process.exitCode=1;});
