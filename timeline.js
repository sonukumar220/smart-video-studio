// Smart Video Studio – Step 3: timeline (one track per element, draggable clips, lock, playhead, zoom, keyframes)
(function (root) {
  const R = typeof module !== 'undefined' && module.exports ? require('./render.js') : root.SVSRender;
  const MIN = 0.2;
  const snap = (v, step = 0.1) => Math.round(v / step) * step;

  // ---- pure helpers (node-tested) ----
  function moveClip(L, start, sceneDur) {
    L.start = +R.clamp(snap(start), 0, Math.max(0, sceneDur - MIN)).toFixed(2);
    if (L.start + L.dur > sceneDur) L.dur = +Math.max(MIN, sceneDur - L.start).toFixed(2);
    return L;
  }
  function resizeClip(L, dur, sceneDur) {
    if (L.cues) L.cues = L.cues.filter(c => c.t < R.clamp(snap(dur), MIN, sceneDur - L.start));
    L.dur = +R.clamp(snap(dur), MIN, sceneDur - L.start).toFixed(2);
    L.keys = (L.keys || []).map(k => ({ ...k, t: Math.min(k.t, L.dur) }));
    return L;
  }
  function shiftMotion(L,d){
    // Keep neighbouring control points outside the visible range to preserve easing at a cut.
    const shift=keys=>keys.map(a=>({...a,t:+(a.t-d).toFixed(8)}));
    if(L.joints)for(const [k,keys] of Object.entries(L.joints))L.joints[k]=shift(keys);
    if(L.angles)L.angles=shift(L.angles);
    // Grip events are layer-local too. Keep previous and following events
    // so the held item and reach envelope survive trims and splits.
    if(Array.isArray(L.gripTrack))L.gripTrack=shift(L.gripTrack);
  }
  function trimStart(L, newStart, sceneDur) { // left handle: keep end fixed
    const end = L.start + L.dur, s = R.clamp(snap(newStart), 0, end - MIN), d = s - L.start;
    shiftMotion(L,d);
    if (L.cues) L.cues = trimCues(L, d);
    L.keys = (L.keys || []).map(k => ({ ...k, t: Math.max(0, +(k.t - d).toFixed(2)) }));
    L.start = +s.toFixed(2); L.dur = +(end - s).toFixed(2); return L;
  }
  function trimCues(L, d, digits=2) {
    const active = R.cueAt(L, d);
    return [...(active ? [{...active, t:0}] : []),
      ...L.cues.filter(c => c.t > d + 1e-7).map(c => ({...c, t:+(c.t - d).toFixed(digits)}))];
  }
  // Split one clip at scene time t -> [first, second] (second gets new id from mkId)
  function splitClip(L, t, mkId) {
    if(L.kind==='char'){
      if(L.locked||!Number.isFinite(t))return null;
      t=+t.toFixed(2);
    }
    const lt = t - L.start; if (lt <= MIN || lt >= L.dur - MIN) return null;
    const mid = R.interpKeys(L.keys, lt);
    const a = JSON.parse(JSON.stringify(L)), b = JSON.parse(JSON.stringify(L));
    a.dur = +lt.toFixed(2); a.keys = R.setKey((L.keys || []).filter(k => k.t < lt), lt, mid); a.fadeOut = 0;
    b.id = mkId(); b.start = +t.toFixed(2); b.dur = +(L.dur - lt).toFixed(2); b.fadeIn = 0;
    b.keys = R.setKey((L.keys || []).filter(k => k.t > lt).map(k => ({ ...k, t: +(k.t - lt).toFixed(2) })), 0, mid);
    if (L.cues) {
      a.cues = L.cues.filter(c => c.t < lt);
      b.cues = trimCues(L, lt, L.kind==='char'?8:2);
    }
    if(L.kind==='char'){
      // Do not erase nearby keys via the editor's normal 50 ms snap radius.
      const keys=(L.keys||[]).slice().sort((x,y)=>x.t-y.t),left=keys.filter(k=>k.t<lt-1e-7),right=keys.filter(k=>k.t>lt+1e-7);
      const curve=keys.filter(k=>k.t<=lt+1e-7).sort((p,q)=>q.t-p.t)[0]?.curve;
      a.keys=[...left.map(k=>({...k})),{...mid,t:lt}];
      b.keys=[{...mid,t:0,...(curve?{curve}:{})},...right.map(k=>({...k,t:+(k.t-lt).toFixed(8)}))];
      const prev=a.keys.at(-2),after=right[0],exact=keys.find(k=>Math.abs(k.t-lt)<=1e-7);
      if(exact?.easeSpan)b.keys[0].easeSpan=[...exact.easeSpan];
      if(!exact&&prev?.curve==='smooth'&&after){
        const lo=prev.easeSpan?.[0]??0,hi=prev.easeSpan?.[1]??1;
        const u=lo+(hi-lo)*(lt-prev.t)/(after.t-prev.t);
        prev.easeSpan=[lo,u];
        b.keys[0].easeSpan=[u,hi];
      }
      a.openEnd=true;
      a.trackRoot=b.trackRoot=L.trackRoot||L.id;
      a.dur=+lt.toFixed(8);
      b.dur=+(L.dur-lt).toFixed(8);
    }
    shiftMotion(b,lt);
    return [a, b];
  }
  function applyCut(scene,L,parts){
    const index=scene.layers.indexOf(L);
    if(index<0||!parts)return false;
    const next=parts[1];
    if(L.kind==='char')for(const line of scene.lines||[]){
      for(const key of R.propWords(line,L)){
        const event=R.propAtWord(line,L,key.i,key.side);
        if(event&&event.t>=next.start-1e-7)key.layer=next.id;
      }
    }
    scene.layers.splice(index,1,...parts);
    return true;
  }
  // Make two independent, editable prop clips. Sampling before the change
  // keeps the anchor still even when the new actor is already moving.
  function passProp(scene,L,time,to,mkId) {
    if (!L || L.kind!=='prop' || L.locked || L.hidden || !Number.isFinite(time)) return null;
    const at=+time.toFixed(2), local=at-L.start, tail=L.dur-local;
    if (local<=MIN+1e-7 || tail<=MIN+1e-7 || local<L.fadeIn || tail<L.fadeOut) return null;
    const actor=to && R.trackAt(scene,to,at);
    if(to ? !actor||actor.kind!=='char'||actor.hidden||!actor.keys?.length||
      at<actor.start||at>=actor.start+actor.dur||L.follow?.layer===(actor.trackRoot||actor.id) : !L.follow)return null;
    const p=R.propState(scene,L,at,1,1);
    const [first,next]=splitClip(L,at,mkId);
    first.openEnd=true;
    first.dur=+local.toFixed(8);
    next.dur=+tail.toFixed(8);
    // Keep the original control points up to the cut, including any
    // nearby ones that the normal key insertion tolerance would replace.
    const keys=L.keys||[],mid=R.interpKeys(keys,local);
    const before=keys.filter(k=>k.t<local).map(k=>({...k})).sort((a,b)=>a.t-b.t);
    const last=before[before.length-1];
    if(last?.curve==='smooth' && keys.some(k=>k.t>local) && !keys.some(k=>k.t===local)){
      // Preserve smooth easing exactly on the first section.
      before.push({...keys.filter(k=>k.t>local).sort((a,b)=>a.t-b.t)[0]});
    }else before.push({t:+local.toFixed(6),...mid});
    first.keys=before;
    next.keys=[{...mid,t:0},...keys.filter(k=>k.t>local+1e-7).map(k=>({...k,t:+(k.t-local).toFixed(6)}))]
      .map(k=>({...k,x:p.x,y:p.y}));
    // A new ID would normally reset the prop's cycle at the transfer.
    next.animOrigin=(Number.isFinite(L.animOrigin)?L.animOrigin:0)+local;
    next.animSeed=Number.isFinite(L.animSeed)?L.animSeed:(L.id||'').length;
    next.action='none';
    delete next.cues;
    if(actor){
      const k=R.interpKeys(actor.keys,at-actor.start);
      next.follow={layer:actor.trackRoot||actor.id,dx:p.x-k.x,dy:p.y-k.y};
    }else delete next.follow;
    return [first,next];
  }
  function tickStep(pps) { return pps >= 80 ? 1 : pps >= 30 ? 2 : pps >= 12 ? 5 : pps >= 5 ? 10 : 30; }

  // ---- DOM component ----
  function create(el, o) {
    // o: {scene(), time(), seek(t), select(id), selected(), before(), changed(), pps}
    let pps = o.pps || 40;
    const ACT = { walk: 'चलना', run: 'दौड़ना', sit: 'बैठना', talk: 'बोलना', idle: 'साँस', shiver: 'काँपना', jump: 'कूदना', none: '' };
    const KIND = { bg: '🏞️', char: '🧑', img: '🖼️', text: '🔤', prop: '🧺', photo: '📸' };
    function render() {
      const sc = o.scene(); if (!sc) { el.innerHTML = ''; return; }
      const D = R.sceneLength(sc), w = Math.max(D * pps, 200), step = tickStep(pps);
      let ticks = ''; for (let s = 0; s <= D + 0.001; s += step) ticks += `<span style="left:${s * pps}px">${s}</span>`;
      const rows = sc.layers.slice().reverse().map(L => {
        const keys = (L.keys || []).length > 1 ? L.keys.map(k => `<i class="kf" style="left:${k.t * pps}px"></i>`).join('') : '';
        const label = L.kind === 'char' ? (ACT[L.action] || 'कैरेक्टर') : L.kind === 'text' ? (L.text || '').slice(0, 18) : L.kind === 'bg' ? 'बैकग्राउंड' : L.kind === 'prop' ? 'सामान' : L.kind === 'photo' ? 'फ़ोटो किरदार' : 'इमेज';
        return `<div class="tl-row ${o.selected() === L.id ? 'sel' : ''} ${L.locked ? 'locked' : ''}" data-id="${L.id}">
          <div class="tl-head"><button class="tl-lock" title="लॉक">${L.locked ? '🔒' : '🔓'}</button><button class="tl-eye" title="छिपाएँ">${L.hidden ? '🙈' : '👁'}</button><span>${KIND[L.kind] || ''} ${esc(L.name || '')}</span></div>
          <div class="tl-lane" style="width:${w}px"><div class="tl-clip k-${L.kind}" style="left:${L.start * pps}px;width:${Math.max(8, L.dur * pps)}px">
            <b class="h-l"></b><em>${esc(label)}</em>${keys}${(L.cues || []).map(c => `<i class="kf" style="background:#54ebca;top:70%;left:${Number(c.t) * pps}px"></i>`).join('')}<b class="h-r"></b></div></div></div>`;
      }).join('');
      el.innerHTML = `<div class="tl-scroll"><div class="tl-inner" style="width:${w + 110}px">
        <div class="tl-ruler" style="width:${w}px">${ticks}</div>${rows}
        <div class="tl-ph" style="left:${110 + o.time() * pps}px"></div></div></div>`;
      bind();
    }
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function setPlayhead(t) { const ph = el.querySelector('.tl-ph'); if (ph) ph.style.left = (110 + t * pps) + 'px'; }
    function bind() {
      const sc = o.scene(), D = R.sceneLength(sc);
      const ruler = el.querySelector('.tl-ruler');
      const seekAt = e => { const r = ruler.getBoundingClientRect(); o.seek(R.clamp((e.clientX - r.left) / pps, 0, D)); };
      ruler.onpointerdown = e => { seekAt(e); ruler.setPointerCapture(e.pointerId); ruler.onpointermove = seekAt; };
      ruler.onpointerup = () => { ruler.onpointermove = null; };
      el.querySelectorAll('.tl-row').forEach(row => {
        const id = row.dataset.id, L = sc.layers.find(l => l.id === id);
        row.querySelector('.tl-lock').onclick = () => { o.before(); L.locked = !L.locked; o.changed(); };
        row.querySelector('.tl-eye').onclick = () => { o.before(); L.hidden = !L.hidden; o.changed(); };
        row.querySelector('.tl-head span').onclick = () => o.select(id);
        const clip = row.querySelector('.tl-clip');
        clip.onpointerdown = e => {
          el.querySelectorAll('.tl-row.sel').forEach(r => r.classList.remove('sel')); row.classList.add('sel');
          o.select(id, true);
          if (L.locked) return;
          e.preventDefault(); e.stopPropagation();
          const mode = e.target.classList.contains('h-r') ? 'r' : e.target.classList.contains('h-l') ? 'l' : 'm';
          const original=JSON.stringify(L);
          const x0 = e.clientX, s0 = L.start, d0 = L.dur; let moved = false;
          clip.setPointerCapture(e.pointerId);
          clip.onpointermove = ev => {
            const dt = (ev.clientX - x0) / pps;
            if (!moved && Math.abs(ev.clientX - x0) < 4) return;
            if (!moved) { o.before(); moved = true; }
            Object.assign(L,JSON.parse(original));
            if (mode === 'm') moveClip(L, s0 + dt, D); else if (mode === 'r') resizeClip(L, d0 + dt, D);
            else { L.start = s0; L.dur = d0; trimStart(L, s0 + dt, D); }
            clip.style.left = L.start * pps + 'px'; clip.style.width = Math.max(8, L.dur * pps) + 'px';
            o.live && o.live();
          };
          clip.onpointerup = () => { clip.onpointermove = null; if (moved) o.changed(); };
        };
      });
    }
    return { render, setPlayhead, zoom(f) { pps = R.clamp(pps * f, 4, 200); render(); }, get pps() { return pps; } };
  }

  const T = { moveClip, resizeClip, trimStart, splitClip, applyCut, passProp, tickStep, create, snap };
  if (typeof module !== 'undefined' && module.exports) module.exports = T; else root.SVSTimeline = T;
})(this);
