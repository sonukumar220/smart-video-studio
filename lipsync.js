// Smart Video Studio – lip-sync. Turns voice audio into mouth shapes (visemes A–H, X like Rhubarb Lip Sync).
// analyze(): fast in-browser/Node heuristic from loudness + spectral balance (no internet, any language incl. Hindi).
// fromRhubarb(): reads Rhubarb's JSON output (used in the server render when the Rhubarb binary is available).
(function (root) {
  function analyze(samples, sr, opt = {}) {
    const hop = Math.round(sr * 0.01), win = Math.round(sr * 0.025), n = Math.max(0, Math.floor((samples.length - win) / hop));
    const rms = new Float32Array(n), hf = new Float32Array(n), lf = new Float32Array(n);
    const a = Math.exp(-2 * Math.PI * 900 / sr); // one-pole low-pass ~900 Hz
    for (let f = 0; f < n; f++) {
      let e = 0, d = 0, l = 0, lp = 0, prev = samples[f * hop];
      for (let i = f * hop; i < f * hop + win; i++) {
        const x = samples[i]; e += x * x; const dx = x - prev; d += dx * dx; prev = x; lp = (1 - a) * x + a * lp; l += lp * lp;
      }
      rms[f] = Math.sqrt(e / win); hf[f] = e > 1e-9 ? d / e : 0; lf[f] = e > 1e-9 ? l / e : 0;
    }
    const sorted = Array.from(rms).sort((x, y) => x - y), ref = sorted[Math.floor(sorted.length * 0.95)] || 1e-3;
    const sil = Math.max(ref * 0.09, 1e-4);
    const raw = new Array(n);
    for (let f = 0; f < n; f++) {
      const e = rms[f] / ref, h = hf[f], l = lf[f];
      let v;
      if (rms[f] < sil) v = 'X';
      else if (h > 1.1 && e < 0.65) v = h > 2 ? 'G' : 'B';           // s, sh, f, t: teeth
      else if (e > 0.72) v = l > 0.82 ? 'E' : 'D';                    // loud open vowels (aa / o)
      else if (e > 0.45) v = l > 0.88 ? 'F' : (h > 0.55 ? 'H' : 'C');
      else if (e > 0.2) v = l > 0.9 ? 'F' : 'B';
      else v = 'A';                                                   // quiet voiced / closing (m, b, p)
      if (v !== 'X' && v !== 'B' && v !== 'G') { let mx = 0; for (let k = Math.max(0, f - 5); k <= Math.min(n - 1, f + 5); k++) mx = Math.max(mx, rms[k]); if (rms[f] < mx * 0.42) v = 'A'; } // syllable dip = lips close
      raw[f] = v;
    }
    // mode filter (3 frames) then merge, enforce min 40 ms per shape
    const sm = raw.map((v, f) => { const c = {}; for (let k = Math.max(0, f - 1); k <= Math.min(n - 1, f + 1); k++) c[raw[k]] = (c[raw[k]] || 0) + 1; let best = v, bc = 0; for (const k in c) if (c[k] > bc || (c[k] === bc && k === v)) { best = k; bc = c[k]; } return best; });
    const cues = [];
    for (let f = 0; f < n; f++) { const t = +(f * hop / sr).toFixed(3); if (!cues.length || cues[cues.length - 1][1] !== sm[f]) cues.push([t, sm[f]]); }
    const out = [];
    for (let i = 0; i < cues.length; i++) { const end = i + 1 < cues.length ? cues[i + 1][0] : n * hop / sr; if (out.length && end - cues[i][0] < 0.04 && cues[i][1] !== 'X') continue; if (out.length && out[out.length - 1][1] === cues[i][1]) continue; out.push(cues[i]); }
    if (!out.length || out[out.length - 1][1] !== 'X') out.push([+(n * hop / sr).toFixed(3), 'X']);
    return out;
  }
  function fromRhubarb(json) {
    const j = typeof json === 'string' ? JSON.parse(json) : json, out = [];
    (j.mouthCues || []).forEach(c => { out.push([+c.start, c.value]); });
    const last = (j.mouthCues || []).slice(-1)[0]; if (last) out.push([+last.end, 'X']);
    return out;
  }
  // shift + concat cue lists (per line) into one scene track
  function offset(cues, dt) { return cues.map(([t, v]) => [+(t + dt).toFixed(3), v]); }
  function merge(lists) { const all = [].concat(...lists).sort((a, b) => a[0] - b[0]); const out = []; all.forEach(c => { if (!out.length || out[out.length - 1][1] !== c[1]) out.push(c); }); return out; }
  // Share the downmix across waveform, trim, cues and jaw analysis.
  // Use the strongest channel if opposite polarities cancel almost completely.
  const mixes = new WeakMap();
  function mono(buf) {
    if (!(buf.numberOfChannels > 1)) return buf.getChannelData(0);
    if (mixes.has(buf)) return mixes.get(buf);
    const sum = new Float32Array(buf.getChannelData(0).length);
    let loudest, peakEnergy = 0, active = 0;
    for (let c=0; c<buf.numberOfChannels; c++) {
      const channel = buf.getChannelData(c);
      let energy = 0;
      for (let i=0; i<sum.length; i++) {
        sum[i] += channel[i];
        energy += channel[i]*channel[i];
      }
      if (energy > 0) active++;
      if (energy > peakEnergy) { peakEnergy = energy; loudest = channel; }
    }
    let total = 0;
    for (let i=0; i<sum.length; i++) {
      total += sum[i]*sum[i];
      sum[i] /= active || 1;
    }
    const result = total < peakEnergy*.01 ? loudest : sum;
    mixes.set(buf,result);
    return result;
  }
  function fromAudioBuffer(buf) { return analyze(mono(buf), buf.sampleRate); }
  // Sample a centred RMS window every 20 ms. Percentiles keep the
  // display and jaw independent of a single loud click or recording gain.
  function detail(buf,id){
    const sr=buf.sampleRate,s=mono(buf),levels=[];
    const step=Math.max(1,Math.round(sr*.02)),half=Math.round(sr*.016);
    for(let i=0;i<s.length;i+=step){
      const a=Math.max(i-half,0),b=Math.min(i+half,s.length);
      let energy=0,sum=0;
      for(let j=a;j<b;j++){energy+=s[j]*s[j];sum+=s[j]}
      const n=Math.max(1,b-a);
      levels.push(Math.sqrt(Math.max(0,energy/n-(sum/n)**2)));
    }
    const sorted=levels.slice().sort((a,b)=>a-b);
    const peak=Math.max(.001,sorted[Math.floor(sorted.length*.96)]||0);
    const floor=Math.max(.00015,peak*.035,Math.min(.15*peak,2*(sorted[Math.floor(sorted.length*.12)]||0)));
    const data=levels.map(x=>Math.round(100*Math.sqrt(Math.max(0,Math.min(1,(x-floor)/(peak-floor))))));
    // Relative strength, treble and frication at the same timestamps as the jaw.
    const bands=levels.map((r,i)=>{
      const end=Math.min(s.length,i*step+half)
      let crossings=0,diff=0,count=0
      for(let j=Math.max(1,i*step-half);j<end;j++){
        const delta=s[j]-s[j-1]
        diff+=delta*delta;crossings+=(s[j]<0)!==(s[j-1]<0);count++
      }
      const norm=x=>Math.round(100*Math.max(0,Math.min(1,x)))
      return [norm(r/peak),norm(Math.sqrt(diff/Math.max(1,count))*sr/(Math.max(.001,r)*15000)),norm((crossings*sr/Math.max(count,1)-3200)/6700)]
    })
    return {id,dt:step/sr,data,bands};
  }
  const L = { mono, detail, analyze, fromRhubarb, offset, merge, fromAudioBuffer };
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.SVSLip = L;
})(this);
