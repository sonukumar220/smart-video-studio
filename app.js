// Smart Video Studio – Step 1 (projects) + Step 2 (AI script writer) + Step 3 tab hook (editor.js)
const KEY = 'svs_projects_v1';
const TYPES = { cartoon: '🧸 कार्टून कहानी', education: '📚 पढ़ाई', bhakti: '🙏 भक्ति कथा', whiteboard: '✏️ व्हाइटबोर्ड', other: '🎞️ अन्य' };
const MAX_MIN = 300; // 5 घंटे की सीमा (कार्टून सहित)
const PART_MIN = 5;  // हर हिस्सा ~5 मिनट
const $ = id => document.getElementById(id);
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const save = l => localStorage.setItem(KEY, JSON.stringify(l));
const getP = id => load().find(p => p.id === id);
const putP = p => { const l = load(); const i = l.findIndex(x => x.id === p.id); if (i >= 0) l[i] = p; else l.unshift(p); save(l); };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function durationLabel(p){return p.seed?'स्थानीय प्रोजेक्ट':fmt(p.minutes)}
function fmt(min) { if(min>0&&min<1)return Math.round(min*60)+' सेकंड'; const h = Math.floor(min / 60), m = min % 60; return (h ? h + ' घंटा ' : '') + (m ? m + ' मिनट' : ''); }
function updLen() {
  const v=+$('p-len').value; $('p-len-val').textContent=fmt(v);
  if($('p-len-number'))$('p-len-number').value=v;
  const plan=SVSCore.chapterPlan(v*60,PART_MIN*60);
  $('len-hint').textContent='लक्ष्य '+fmt(v)+' · '+plan.parts.length+' स्क्रिप्ट अध्याय। वास्तविक अवधि डायलॉग/एडिटर से तय होगी; लंबे वीडियो PC MP4 या सीन-अध्याय में बनाएँ।';
}
$('p-len').oninput=updLen;if($('p-len-number'))$('p-len-number').onchange=()=>{$('p-len').value=Math.max(1,Math.min(MAX_MIN,Math.round(+$('p-len-number').value)||1));updLen();};
$('p-type').onchange = () => { if ($('p-type').value === 'cartoon') $('p-len').value = 20; updLen(); };
updLen();

let current = null, curStep = 'script';
// ---------- Router (hash → page, rules in core.js). Android Back works because every screen is a history entry. ----------
// '' → लैंडिंग (पहली बार) / डैशबोर्ड · #home · #new · #projects · #guide · #settings · #p/<id>/<step> · #quick[/style] · #templates · #f/<x> · #tool/<x> · #help · #trash · बाकी → 404
const PAGES = ['workbench', 'landing', 'home', 'new', 'projects', 'project', 'guide', 'settings', 'quick', 'templates', 'feature', 'tool', 'help', 'trash', 'notfound'];
const TITLES = { landing: '🎬 Smart Video Studio', home: '🏠 डैशबोर्ड', new: '➕ नया प्रोजेक्ट', projects: '📁 प्रोजेक्ट', guide: '📘 कैसे चलाएँ', settings: '⚙️ सेटिंग',
  quick: '⚡ क्विक पपेट स्टूडियो', templates: '🎨 टेम्पलेट', feature: '✨ फ़ीचर', tool: '🧰 टूल', help: '🆘 मदद व रिपोर्ट', trash: '🗑️ ट्रैश', notfound: '🤔 पेज नहीं मिला' };
const STEPS = ['script', 'cast', 'editor', 'voice', 'render'];
const STEP_INFO = {
  script: ['📝 स्क्रिप्ट', 'AI से कहानी बनाएँ या खुद लिखें/बदलें। फिर "आगे →" दबाकर कैरेक्टर पर जाएँ।'],
  cast: ['🧑 कैरेक्टर', 'हर कैरेक्टर का रूप बनाएँ — 🎨 बिल्डर या 🤖 AI से। "📋 स्क्रिप्ट से पूरी कास्ट" एक बार में सब बनाता है।'],
  editor: ['🎬 एडिटर', 'सीन चुनें, कैरेक्टर को खींचें, छूकर एक्शन/भाव चुनें, ▶ से प्रीव्यू। नीचे के औज़ार: टेम्पलेट, मीडिया, इफ़ेक्ट।'],
  voice: ['🎙️ आवाज़', 'हर लाइन किसकी है चुनें (लिप-सिंक), टेक्स्ट सुधारें। ऊपर सीन बदलें। अपनी MP3 भी डाल सकते हैं।'],
  render: ['⬇️ रेंडर', 'MP4 (1080p/4K) सर्वर पर मुफ़्त बनाएँ या फ़ोन में WebM। बैकअप .json भी यहीं।'],
};
const STORE = SVSCore.makeStore(localStorage);
function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }
function route() {
  const r = SVSCore.resolve(location.hash, { seen: localStorage.getItem('svs_seen_landing') === '1' });
  if (r.page === 'project') { const p = getP(r.args[0]); if (!p) return go('projects'); return openProject(p.id, STEPS.includes(r.args[1]) ? r.args[1] : (p.step || 'script')); }
  show(r.page, r.args);
}
window.addEventListener('hashchange', route);
function show(page, args = []) {
  PAGES.forEach(n => { const el = $('page-' + n); if (el) el.hidden = n !== page; });
  const navKey = { project: 'projects', quick: 'quick', templates: 'quick' }[page] || page;
  document.querySelectorAll('nav.bottom button').forEach(b => b.classList.toggle('active', b.dataset.go === navKey));
  if (page !== 'project' && typeof Editor !== 'undefined') Editor.stop();
  document.body.dataset.page = page;
  if (page !== 'landing') localStorage.setItem('svs_seen_landing', '1');
  $('back').hidden = page === 'home' || page === 'landing';
  if (page !== 'project') { $('title').textContent = TITLES[page] || TITLES.home; $('subtitle').textContent = page === 'home' ? 'हिंदी कार्टून स्टूडियो' : ''; }
  if(page==='workbench')setupWorkbench(args[0]);
  if (page === 'projects') render();
  if (page === 'home') renderHome();
  if (page === 'settings') loadSettings();
  if (typeof Site !== 'undefined') Site.show(page, args);
  window.scrollTo(0, 0);
}
$('back').onclick = () => { const h = location.hash; if (h.startsWith('#p/')) { const st = h.split('/')[2], i = STEPS.indexOf(st); return go(i > 0 ? `p/${current}/${STEPS[i - 1]}` : 'projects'); } go('home'); };
$('help-btn').onclick = () => go('guide');
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { e.preventDefault(); go(b.dataset.go); } });

let workMode,openStudio;
function setupWorkbench(kind){
  workMode=['actor','story','stage'].includes(kind)?kind:'stage';
  const C=SVSCollection,actor=workMode==='actor',story=workMode==='story';
  $('work-title').textContent=actor?'पात्र स्टूडियो':story?'संवाद से सीन बनाएँ':'एनिमेशन स्टूडियो';
  $('title').textContent=$('work-title').textContent;
  $('work-person').hidden=!actor;
  $('work-script').hidden=$('work-examples').hidden=!story;
  $('work-go').textContent=actor?'पात्र का रूप बदलें →':story?'सीन बनाकर खोलें →':'स्टेज खोलें →';
  $('work-note').textContent='';
  for(const a of document.querySelectorAll('.work-tabs a'))a.classList.toggle('chosen',a.hash===location.hash);
  const bg=$('work-bg'),role=$('work-role'),screen=$('work-screen');
  if(!bg.length)for(const [key,label] of Object.entries(SVSBg.KINDS))bg.add(new Option(label,key));
  function roles(){
    const query=$('work-find').value.trim().toLowerCase(),prev=role.value;
    role.replaceChildren();
    C.roles.forEach(([name,en],i)=>{if((name+' '+en).toLowerCase().includes(query))role.add(new Option(name,i))});
    if([...role.options].some(o=>o.value===prev))role.value=prev;
    if(!role.length)role.add(new Option('कोई भूमिका नहीं मिली',''));
    preview();
  }
  function preview(){
    const ratio=$('work-size').value,variant=+$('work-variant').value;
    screen.width=ratio==='9:16'?270:ratio==='1:1'?440:640;
    screen.height=ratio==='9:16'?480:ratio==='1:1'?440:360;
    const ctx=screen.getContext('2d'),w=screen.width,h=screen.height;
    SVSBg.draw(ctx,bg.value,w,h,1);
    $('work-number').value=variant+' / 40';
    $('work-go').disabled=actor&&!role.value;
    let label=SVSBg.KINDS[bg.value];
    if(story){const a1=C.human(variant-1),a2=C.human(40+variant-1);SVSPuppet.draw(ctx,a1.rig,{x:w*.34,y:h*.92,h:h*.68,lt:.4,action:'idle',style:'volume'});SVSPuppet.draw(ctx,a2.rig,{x:w*.66,y:h*.92,h:h*.68,lt:.4,action:'idle',style:'volume'});}
    if(actor&&role.value){
      const a=C.human(+role.value*40+variant-1);
      SVSPuppet.draw(ctx,a.rig,{x:w/2,y:h*.92,h:h*.72,lt:.4,action:'idle',style:'volume'});
      label=a.name+' · '+label;
    }
    if(story)label+=' · '+($('work-text').value.trim().split(/\n\s*\n/).filter(Boolean).length)+' सीन';
    $('work-label').textContent=label+' · '+ratio;
  }
  $('work-find').oninput=roles;
  for(const input of [bg,role,$('work-text'),$('work-size'),$('work-variant')])input.oninput=preview;
  const ex=$('work-examples');ex.replaceChildren();
  for(const [label,[place,text]] of Object.entries(C.examples)){
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.onclick=()=>{if($('work-text').value.trim()&&!confirm('मौजूदा संवाद की जगह नमूना डालें?'))return;bg.value=place;$('work-text').value=text;preview()};ex.append(b);
  }
  roles();
  $('work-form').onsubmit=e=>{
    e.preventDefault();
    const idea=story?$('work-text').value.trim():'';
    if(story&&!idea){$('work-note').textContent='संवाद लिखें या ऊपर एक नमूना चुनें।';return}
    if(actor&&!role.value)return;
    const id=SVSStore.uid(),title=$('work-name').value.trim()||(actor?C.roles[+role.value][0]:'मेरी कहानी')+' '+(load().length+1);
    const seed={kind:workMode,bg:bg.value,actorIndex:+role.value*40+(+$('work-variant').value-1),name:$('work-who').value.trim()};
    putP({id,title,type:'cartoon',ratio:$('work-size').value,minutes:1,charStyle:'volume',idea,seed,emptyStage:true,
      created:new Date().toISOString(),status:'ड्राफ़्ट',step:actor?'cast':'editor',script:null});
    openStudio=id;$('work-name').value='';$('work-who').value='';if(story)$('work-text').value='';
    go('p/'+id+'/'+(actor?'cast':'editor'));
  };
}

let libraryProject=null;
$('motion-demo').onclick=$('royal-demo').onclick=async e=>{
  const moving=e.currentTarget.id==='motion-demo';
  const btn=e.currentTarget, progress=$('royal-progress'), M=SVSPalace, S=SVSStore;
  const id=S.uid(),ids={},keys=[...M.list.map(m=>m.key),'theme','lake'];
  btn.disabled=true;progress.textContent='चित्र और संगीत लोड हो रहे हैं…';
  try{
    const blobs=await Promise.all(keys.map(async k=>{
      const resp=await fetch(M.file(k));
      if(!resp.ok)throw Error('फ़ाइल नहीं मिली');
      return resp.blob();
    }));
    for(const [i,k] of keys.entries()){
      ids[k]=await S.addAsset(blobs[i],{name:M.file(k)});
      if(k!=='theme' && !await S.imgAsync(ids[k]))throw Error('चित्र नहीं खुला');
    }
    const doc=moving?M.movement(ids,S.uid):M.project(ids,S.uid);
    await S.saveDoc(id,doc);
    putP({id,title:moving?'महल में अभ्यास':'जादुई तितली',type:'cartoon',charStyle:'volume',minutes:.25,ratio:'16:9',idea:'',status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
    progress.textContent='';
    go('p/'+id+'/editor');
  }catch(err){progress.textContent='नमूना नहीं खुला। इंटरनेट और स्टोरेज जाँचें। '+err.message;}
  finally{btn.disabled=false;}
};
$('start-library').onclick = () => {
  const id=SVSStore.uid();
  const p={id,title:$('p-title').value.trim() || 'मेरी कहानी '+(load().length+1),type:$('p-type').value,
    charStyle:$('p-style').value,ratio:$('p-ratio').value,minutes:+$('p-len').value,idea:$('p-idea').value.trim(),audience:$('p-aud').value,
    status:'ड्राफ़्ट',created:new Date().toISOString(),script:null,emptyStage:true};
  putP(p);libraryProject=id;$('p-title').value='';$('p-idea').value='';go('p/'+id+'/editor');
};
$('create').onclick = () => {
  const title = $('p-title').value.trim(); if (!title) { alert('प्रोजेक्ट का नाम लिखें'); $('p-title').focus(); return; }
  const p = { id: Date.now().toString(36), title, type: $('p-type').value, minutes: Math.min(+$('p-len').value, MAX_MIN),
    charStyle: $('p-style').value, ratio: $('p-ratio').value, idea: $('p-idea').value.trim(), audience: $('p-aud').value, status: 'ड्राफ़्ट',
    created: new Date().toISOString(), script: null };
  putP(p); $('p-title').value = ''; $('p-idea').value = ''; go(`p/${p.id}/script`);
};

function projCard(p, compact) {
  const d = document.createElement('div'); d.className = 'card proj';
  const n = p.script ? p.script.parts.reduce((a, x) => a + (x.scenes?.length || 0), 0) : 0;
  d.innerHTML = `<h3></h3><small>${TYPES[p.type]} · ${durationLabel(p)} · ${p.ratio} · ${n ? n + ' सीन' : esc(p.status)}</small>${compact ? '' : '<p></p>'}
    <div class="row"><button class="open primary-s">▶ खोलें</button>${compact ? '' : '<button class="rename">नाम बदलें</button><button class="dup">⧉ कॉपी</button><button class="del">🗑️ हटाएँ</button>'}</div>`;
  d.querySelector('h3').textContent = p.title; if (!compact) d.querySelector('p').textContent = (p.idea || '').slice(0, 140);
  d.querySelector('.open').onclick = () => go(`p/${p.id}/${p.step || 'script'}`);
  if (!compact) {
    d.querySelector('.del').onclick = () => { if (confirm('यह प्रोजेक्ट ट्रैश में भेजें? (30 दिन तक वापस ला सकते हैं)')) { STORE.trashProject(getP(p.id) || p); save(load().filter(x => x.id !== p.id)); render(); } };
    d.querySelector('.rename').onclick=()=>{
      const name=prompt('प्रोजेक्ट का नाम',p.title)?.trim();if(!name)return;
      putP({...p,title:name.slice(0,120)});render();
    };
    d.querySelector('.dup').onclick=async e=>{
      const button=e.currentTarget;button.disabled=true;
      try{
        const c={...p,id:SVSStore.uid(),title:p.title+' (कॉपी)',created:new Date().toISOString()};
        const data=Editor.projectId===p.id?Editor.doc:await SVSStore.loadDoc(p.id);
        if(data)await SVSStore.saveDoc(c.id,structuredClone(data));
        putP(c);render();
      }catch(err){alert('कॉपी नहीं बनी। '+err.message)}finally{button.disabled=false}
    };
  }
  return d;
}
function render() {
  const query=$('project-search').value.trim().toLowerCase(),kind=$('project-filter').value;
  const l=load().filter(p=>(!kind||(p.seed?.kind||'other')===kind)&&
    (p.title+' '+(p.idea||'')).toLowerCase().includes(query)),el=$('list');
  if(!l.length&&(query||kind)){el.innerHTML='<p>कोई मेल नहीं मिला। खोज या फ़िल्टर बदलें।</p>';return}
  if (!l.length) { el.innerHTML = '<p class="hint">अभी कोई प्रोजेक्ट नहीं। नीचे "➕ नया प्रोजेक्ट" दबाएँ।</p>'; return; }
  el.innerHTML = ''; l.forEach(p => el.appendChild(projCard(p)));
}
$('project-search').oninput=render;$('project-filter').onchange=render;
function renderHome() {
  const l = load(), el = $('home-recent'); el.innerHTML = '';
  if (!l.length) el.innerHTML = '<p class="hint">अभी कोई प्रोजेक्ट नहीं — <a href="#new">➕ नया प्रोजेक्ट</a> बनाएँ या ऊपर आइडिया लिखकर ⚡ क्विक वीडियो।</p>';
  l.slice(0, 4).forEach(p => el.appendChild(projCard(p, true)));
  const s = AI.get(), own = s.gem && s.gemModel, ok = own || AI.ready().proxy;
  $('home-status').innerHTML = ok ? `✅ AI तैयार: <b>${esc(own ? s.gemModel : AI.PROXY_MODEL)}</b>${own ? '' : ' (☁️ अपना AI सर्वर — key डालने की ज़रूरत नहीं)'}${s.pol ? ' · 🖼️ Pollinations key ✓' : ''}`
    : `⚠️ AI स्क्रिप्ट/कैरेक्टर के लिए पहले मुफ़्त Gemini key डालें। <button data-go="settings">⚙️ सेटिंग खोलें</button>`;
  if (typeof Site !== 'undefined') Site.renderDash();
  $('home-status').className = 'card status ' + (ok ? 'ok' : 'warn');
}

// ---------- Project page: 5 steps ----------
function openProject(id, step) {
  const p = getP(id); if(p.movieAuto&&step!=='script'&&(!p.script?.parts?.length||p.script.parts.some(x=>!x.scenes?.length)))step='script'; const first = current !== id; current = id; show('project');
  $('title').textContent = p.title; $('subtitle').textContent = STEP_INFO[step][0];
  $('d-title').textContent = p.title;
  $('d-meta').textContent = `${TYPES[p.type]} · ${durationLabel(p)} · ${p.ratio} · दर्शक: ${p.audience || '—'}`;
  if (first || step === 'script') drawScript(p);
  setStep(step);
  if (p.step !== step) { p.step = step; putP(p); }
}
function setStep(n) {
  $('filmDesk').hidden=true;curStep = n; const i = STEPS.indexOf(n);
  document.querySelectorAll('.stepper button').forEach((b, k) => { b.classList.toggle('active', b.dataset.step === n); b.classList.toggle('done', k < i); });
  const on = document.querySelector('.stepper .active'); on && on.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('step-hint').textContent = STEP_INFO[n][1];
  $('step-script').hidden = n !== 'script'; $('step-studio').hidden = n === 'script';
  $('page-project').classList.toggle('wide', n !== 'script');
  $('step-prev').textContent = i > 0 ? '← ' + STEP_INFO[STEPS[i - 1]][0] : '← प्रोजेक्ट';
  $('step-next').textContent = i < STEPS.length - 1 ? STEP_INFO[STEPS[i + 1]][0] + ' →' : '✅ हो गया (होम)';
  if (n === 'script') { if (typeof Editor !== 'undefined') Editor.stop(); }
  else {
    const opening=current;
    Editor.open(opening,$('step-studio'),n).then(()=>{
      if(current===opening&&curStep===n)document.dispatchEvent(new CustomEvent('movie-open',{detail:opening}));
      if(openStudio===opening && current===opening && n===curStep){
        openStudio=null;Editor.startWorkspace(getP(opening).seed.kind);
      }
      if(libraryProject===opening && current===opening && curStep==='editor'){
        libraryProject=null;
        $('step-studio').querySelector('[data-p="collection"]')?.click();
      }
    });
  }
}
document.querySelectorAll('.stepper button').forEach(b => b.onclick = () => go(`p/${current}/${b.dataset.step}`));
$('step-prev').onclick = () => { const i = STEPS.indexOf(curStep); go(i > 0 ? `p/${current}/${STEPS[i - 1]}` : 'projects'); };
$('step-next').onclick = () => { const i = STEPS.indexOf(curStep); go(i < STEPS.length - 1 ? `p/${current}/${STEPS[i + 1]}` : 'home'); };

let scriptPage=0,scriptPageId=null;
function drawScript(p) {
  const el=$('parts');el.innerHTML='';
  if(scriptPageId!==p.id){scriptPageId=p.id;scriptPage=0;}
  const s=p.script;
  $('gen').textContent=s?'✨ नई स्क्रिप्ट बनाएँ (पुरानी हटेगी)':'✨ AI से स्क्रिप्ट बनाएँ';
  const pending=s&&s.parts.some(x=>!Array.isArray(x.scenes)||!x.scenes.length);
  $('resume').hidden=!pending||running;
  if(!s){$('progress').textContent='';return;}
  const done=s.parts.filter(x=>Array.isArray(x.scenes)&&x.scenes.length).length;
  const actual=s.parts.reduce((sum,part)=>sum+(part.scenes||[]).reduce((n,sc)=>n+(Number(sc.duration_sec)||0),0),0);
  $('progress').textContent=`${s.title||''} — ${done}/${s.parts.length} अध्याय तैयार · स्क्रिप्ट अनुमान ${fmt(Math.round(actual/60))||actual+' सेकंड'} / लक्ष्य ${fmt(p.minutes)}`;
  const limit=4,pages=Math.max(1,Math.ceil(s.parts.length/limit));scriptPage=Math.max(0,Math.min(pages-1,scriptPage));
  const first=scriptPage*limit,nav=document.createElement('div');nav.className='script-pager';
  nav.innerHTML=`<button data-prev-part ${scriptPage===0?'disabled':''}>‹</button><span>अध्याय ${first+1}–${Math.min(first+limit,s.parts.length)} / ${s.parts.length}</span><label>अध्याय <input type="number" data-part-jump min="1" max="${s.parts.length}" value="${first+1}"></label><button data-jump-part>जाएँ</button><button data-next-part ${scriptPage>=pages-1?'disabled':''}>›</button>`;
  const redraw=()=>{const q=getP(p.id);if(q)drawScript(q);};
  nav.querySelector('[data-prev-part]').onclick=()=>{scriptPage--;redraw();};
  nav.querySelector('[data-next-part]').onclick=()=>{scriptPage++;redraw();};
  nav.querySelector('[data-jump-part]').onclick=()=>{scriptPage=Math.floor((Math.max(1,Math.min(s.parts.length,Math.floor(+nav.querySelector('[data-part-jump]').value)||1))-1)/limit);redraw();};
  el.append(nav);
  s.parts.slice(first,first+limit).forEach((part,index)=>{
    const pi=first+index,d=document.createElement('div');d.className='part';
    d.innerHTML=`<b>हिस्सा ${pi+1}: ${esc(part.title)}</b><div class="hint">${esc(part.summary)}</div>`;
    (part.scenes||[]).forEach((sc,si)=>{
      const b=document.createElement('div');b.className='scene';
      const dl=(sc.dialogues||[]).map(x=>`${x.speaker}: ${x.text}`).join('\n');
      b.innerHTML=`<small>सीन ${sc.no} · ~${sc.duration_sec||'?'} सेकंड</small>
        <div class="bg">🏞️ ${esc(sc.background)} · 🧑 ${esc((sc.characters||[]).join(', '))} · 😀 ${esc(sc.emotion||'')}</div>
        <label>नैरेशन<textarea data-k="narration">${esc(sc.narration)}</textarea></label>
        <label>डायलॉग (नाम: बात)<textarea data-k="dialogues">${esc(dl)}</textarea></label>
        <details><summary class="hint">इमेज प्रॉम्प्ट</summary><textarea data-k="image_prompt">${esc(sc.image_prompt)}</textarea></details>`;
      b.querySelectorAll('[data-k]').forEach(f=>f.onchange=()=>{
        const q=getP(p.id),target=q?.script?.parts?.[pi]?.scenes?.[si];if(!target)return;
        if(f.dataset.k==='dialogues')target.dialogues=f.value.split('\n').filter(Boolean).map(l=>{const i=l.indexOf(':');return i>0?{speaker:l.slice(0,i).trim(),text:l.slice(i+1).trim()}:{speaker:'कथावाचक',text:l.trim()};});
        else target[f.dataset.k]=f.value;
        try{putP(q);}catch(e){alert('स्क्रिप्ट सेव नहीं हुई। स्टोरेज खाली करें या JSON बैकअप लें।');redraw();}
      });d.appendChild(b);
    });
    if(!part.scenes?.length)d.insertAdjacentHTML('beforeend','<div class="hint">⏳ अभी बाकी</div>');
    el.appendChild(d);
  });
}

// ---------- Script generation (long videos in parts) ----------
let running = false, stopFlag = false;
const STYLE = { cartoon: 'बच्चों/परिवार के लिए मज़ेदार, नैतिक सीख वाली हिंदी कार्टून कहानी, ढेर सारे डायलॉग',
  education: 'प्रतियोगी परीक्षा के लिए सटीक तथ्यों वाला पढ़ाई का वीडियो, शिक्षक जैसा नैरेशन, तथ्य गढ़ें नहीं',
  bhakti: 'भक्ति कथा, श्रद्धा भाव, शुद्ध हिंदी नैरेशन', whiteboard: 'व्हाइटबोर्ड एक्सप्लेनर, सरल भाषा', other: 'रोचक हिंदी वीडियो' };

function outlinePrompt(p) {
  const plan=SVSCore.chapterPlan(p.minutes*60,PART_MIN*60),parts=plan.parts.length;
  return `तुम एक हिंदी वीडियो स्क्रिप्ट राइटर हो। प्रकार: ${STYLE[p.type]}। दर्शक: ${p.audience}। कुल लंबाई: ${p.minutes} मिनट।
आइडिया/स्क्रिप्ट: """${p.idea || p.title}"""
पूरी कहानी को ठीक ${parts} हिस्सों में बाँटो (हर हिस्सा लगभग ${Math.min(PART_MIN, p.minutes)} मिनट, अंतिम हिस्सा ${plan.parts.at(-1).seconds} सेकंड)। कहानी शुरू से अंत तक जुड़ी हो, आख़िरी हिस्से में अंत/सीख हो।
सिर्फ़ यह JSON लौटाओ:
{"title":"वीडियो का शीर्षक","characters":[{"name":"नाम","gender":"पुरुष/महिला/बच्चा/जानवर","age":"उम्र","look":"रूप-रंग, कपड़े, रंग (इमेज बनाने लायक साफ़ विवरण)","personality":"स्वभाव","voice":"आवाज़ का अंदाज़"}],"backgrounds":["बार-बार आने वाली जगहें"],"parts":[{"title":"हिस्से का नाम","summary":"इस हिस्से में क्या होता है, 2-3 वाक्य"}]}
parts में ठीक ${parts} आइटम हों। सब कुछ देवनागरी हिंदी में, बस look अंग्रेज़ी में भी चलेगा।`;
}
function partPrompt(p, s, i) {
  const part=s.parts[i],plan=SVSCore.chapterPlan(p.minutes*60,PART_MIN*60),secs=plan.parts[i]?.seconds||Math.max(1,Math.round(Math.min(PART_MIN,p.minutes)*60));
  const per = p.type === 'cartoon' ? 25 : 35, n = Math.max(2, Math.round(secs / per));
  const prev = i > 0 ? s.parts[i - 1] : null;
  const lastScene = prev?.scenes?.[prev.scenes.length - 1];
  return `हिंदी वीडियो "${s.title}" (${STYLE[p.type]}, दर्शक: ${p.audience})।
कैरेक्टर: ${s.characters.map(c => c.name + ' – ' + c.personality).join('; ')}
पूरी कहानी के हिस्से: ${s.parts.map((x, k) => (k + 1) + '. ' + x.title).join(' | ')}
${prev ? 'पिछला हिस्सा: ' + prev.summary + (lastScene ? ' (आख़िरी सीन: ' + (lastScene.narration || '').slice(0, 200) + ')' : '') : 'यह पहला हिस्सा है, शुरुआत दिलचस्प हुक से करो।'}
अब हिस्सा ${i + 1}/${s.parts.length} "${part.title}" लिखो: ${part.summary}
इस हिस्से में लगभग ${n} सीन हों, कुल बोला गया टेक्स्ट लगभग ${secs} सेकंड का (लगभग ${Math.round(secs * 2.3)} शब्द)।
सिर्फ़ यह JSON लौटाओ:
{"scenes":[{"background":"जगह (हिंदी)","characters":["सीन में मौजूद नाम"],"emotion":"मुख्य भाव","camera":"wide/close-up/zoom-in/pan","narration":"कथावाचक का हिंदी टेक्स्ट (ज़रूरत न हो तो खाली)","dialogues":[{"speaker":"नाम","text":"हिंदी डायलॉग"}],"image_prompt":"English prompt for the scene picture: setting, characters with their look, action, ${p.ratio} cartoon style","props":["सीन में दिखने वाली 0–4 चीज़ें/जानवर, हिंदी शब्द (जैसे: आम, मटका, लालटेन, साइकिल, चारपाई, बकरी)"],"duration_sec":25}]}`;
}

async function generate(resume) {
  if(running)return;
  const owner=current;let p=getP(owner);if(!p)return;
  if(!resume&&p.script&&!confirm('पुरानी स्क्रिप्ट हट जाएगी। आगे बढ़ें?'))return;
  running=true;stopFlag=false;$('gen').disabled=true;$('stop').hidden=false;$('resume').hidden=true;
  const active=()=>current===owner&&curStep==='script';
  const msg=t=>{if(active())$('progress').textContent=t;},redraw=()=>{const q=getP(owner);if(active()&&q)drawScript(q);};
  const onWait=(sec,e)=>msg(`⏳ सीमा/त्रुटि (${e?.message||''}), ${sec} सेकंड बाद फिर कोशिश…`);
  try {
    if(!resume||!p.script){
      msg('📋 कहानी का ढाँचा बन रहा है…');const o=await AI.json(outlinePrompt(p),onWait);
      const expected=SVSCore.chapterPlan(p.minutes*60,PART_MIN*60).parts.length;
      if(!Array.isArray(o.parts)||o.parts.length!==expected)throw Error('AI से '+expected+' अध्याय चाहिए थे; '+(o.parts?.length||0)+' मिले। फिर कोशिश करें। पुरानी स्क्रिप्ट सुरक्षित है।');
      p=getP(owner);if(!p)throw Error('प्रोजेक्ट नहीं मिला।');
      p.script={title:o.title||p.title,characters:o.characters||[],backgrounds:o.backgrounds||[],parts:o.parts.map((x,i)=>({title:x.title||'अध्याय '+(i+1),summary:x.summary||''}))};p.status='स्क्रिप्ट बन रही';putP(p);redraw();
    }
    let no=0;
    for(let i=0;i<p.script.parts.length;i++){
      p=getP(owner);if(!p)throw Error('प्रोजेक्ट नहीं मिला।');
      if(p.script.parts[i].scenes?.length){no+=p.script.parts[i].scenes.length;continue;}
      if(stopFlag||current!==owner)break;
      msg(`✍️ हिस्सा ${i+1}/${p.script.parts.length} लिखा जा रहा है…`);
      const r=await AI.json(partPrompt(p,p.script,i)+(p.movieAuto?' हर पात्र के लिए एक ही नाम रखें। छोटे हिंदी संवाद और प्रतिक्रिया लिखें। हर दृश्य में बोलने वाले के अलग dialogues रखें।':''),onWait);
      if(!Array.isArray(r.scenes)||!r.scenes.length)throw Error('इस अध्याय में कोई सीन नहीं मिला; फिर प्रयास करें।');
      const scenes=r.scenes.map(sc=>({...sc,no:++no,duration_sec:Math.max(2,Math.min(180,Number(sc.duration_sec)||25))}));
      p=getP(owner);if(!p)throw Error('प्रोजेक्ट नहीं मिला।');
      p.script.parts[i].scenes=scenes;putP(p);redraw(); // durable checkpoint before the next API call
    }
    p=getP(owner);if(!p)return;
    const done=p.script.parts.every(x=>x.scenes?.length);
    if(done&&p.movieAuto&&active()&&!stopFlag)go('p/'+owner+'/editor');
    p.status=done?'स्क्रिप्ट तैयार':'स्क्रिप्ट अधूरी';putP(p);redraw();
    msg(done?`✅ स्क्रिप्ट तैयार: ${p.script.parts.reduce((a,x)=>a+x.scenes.length,0)} सीन`:'⏸ रुका। "जहाँ रुका वहीं से आगे" दबाएँ।');
  }catch(e){msg('❌ '+(e.message||e)+' — पहले सफल सेव हुए अध्याय सुरक्षित हैं; "जहाँ रुका वहीं से आगे" से जारी रखें।');}
  finally{
    running=false;$('gen').disabled=false;$('stop').hidden=true;
    const q=getP(current);$('resume').hidden=!q?.script?.parts?.some(x=>!x.scenes?.length);
  }
}
$('gen').onclick = () => generate(false);
$('resume').onclick = () => generate(true);
$('stop').onclick = () => { stopFlag = true; $('progress').textContent = 'इस हिस्से के बाद रुकेगा…'; };

function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$('dl-txt').onclick = () => {
  const p = getP(current); if (!p.script) return alert('पहले स्क्रिप्ट बनाएँ');
  const lines = [];
  p.script.parts.forEach(part => (part.scenes || []).forEach(sc => {
    if (sc.narration) lines.push(sc.narration);
    (sc.dialogues || []).forEach(d => lines.push(`${d.speaker}: ${d.text}`));
    lines.push('');
  }));
  download(p.title + '.txt', lines.join('\n'), 'text/plain;charset=utf-8');
};
$('dl-json').onclick = () => { const p = getP(current); download(p.title + '.json', JSON.stringify(p, null, 1), 'application/json'); };

// ---------- Settings ----------
function fillSel(sel, list, val) { sel.innerHTML = list.map(m => `<option ${m === val ? 'selected' : ''}>${esc(m)}</option>`).join(''); }
function loadSettings() {
  const s = AI.get(); $('s-gem').value = s.gem || ''; $('s-groq').value = s.groq || ''; $('s-pol').value = s.pol || ''; $('s-tts').value = s.ttsUrl || ''; $('s-eng').value = s.ttsEngine || 'smart';
  if (s.gemModel) fillSel($('s-gem-model'), s.gemModels || [s.gemModel], s.gemModel);
  if (s.groqModel) fillSel($('s-groq-model'), s.groqModels || [s.groqModel], s.groqModel);
}
$('s-gem-load').onclick = async () => {
  try { const l = await AI.geminiModels($('s-gem').value.trim());
    const pick = ['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-flash-lite-latest'].find(m => l.includes(m)) || l.find(m => /flash-lite/.test(m)) || l.find(m => /flash/.test(m)) || l[0];
    fillSel($('s-gem-model'), l, pick); const s = AI.get(); s.gemModels = l; AI.set(s); $('s-msg').textContent = '✅ ' + l.length + ' Gemini मॉडल मिले';
  } catch (e) { $('s-msg').textContent = '❌ ' + e.message; }
};
$('s-groq-load').onclick = async () => {
  try { const l = await AI.groqModels($('s-groq').value.trim());
    const pick = l.find(m => /gpt-oss-120b/.test(m)) || l.find(m => /llama|qwen/.test(m)) || l[0];
    fillSel($('s-groq-model'), l, pick); const s = AI.get(); s.groqModels = l; AI.set(s); $('s-msg').textContent = '✅ ' + l.length + ' Groq मॉडल मिले';
  } catch (e) { $('s-msg').textContent = '❌ ' + e.message; }
};
$('s-save').onclick = () => {
  const s = AI.get(); s.gem = $('s-gem').value.trim(); s.gemModel = $('s-gem-model').value; s.groq = $('s-groq').value.trim(); s.groqModel = $('s-groq-model').value; s.pol = $('s-pol').value.trim(); s.ttsUrl = $('s-tts').value.trim(); s.ttsEngine = $('s-eng').value;
  AI.set(s); $('s-msg').textContent = '✅ सेव हो गया';
};

$('s-tts-test').onclick = async () => {
  if ($('s-eng').value === 'upload') { $('s-msg').textContent = '📤 सिर्फ़ अपनी MP3 चुना है — टेस्ट के लिए भी टेक्स्ट सर्वर पर नहीं भेजा जाएगा। Smart Awaaz/Edge चुनकर टेस्ट करें।'; return; }
  $('s-msg').textContent = '⏳ आवाज़ बन रही है…';
  try { const r = await SVSTTS.synth('नमस्ते! स्मार्ट वीडियो स्टूडियो में आपका स्वागत है।', { name: 'hi-IN-SwaraNeural' }, { engine: $('s-eng').value, workerUrl: $('s-tts').value.trim() });
    new Audio(URL.createObjectURL(r.blob)).play(); $('s-msg').textContent = '✅ आवाज़ चल रही है (' + (r.engine === 'smart' ? '🟣 Smart Awaaz' : '🔷 Edge-TTS') + ', ' + r.dur.toFixed(1) + ' सेकंड) — सेव करना न भूलें';
  } catch (e) { $('s-msg').textContent = '❌ ' + e.message + ($('s-eng').value === 'edge' ? ' — Worker URL डालें, Edge ब्राउज़र आज़माएँ या 🟣 Smart Awaaz चुनें।' : ' — इंटरनेट जाँचकर फिर दबाएँ।'); }
};

document.addEventListener("DOMContentLoaded", route);

// Royal dialogue sample: a true editable 20-second project, no added music.
(function(root){
  function royal20(P, ids, uid){
    const doc=P.movement(ids,uid), sc=doc.scenes[0], ratio=20/15;
    doc.autoFit=false;doc.subtitles=true;sc.dur=20;sc.name='राजमहल का वचन';delete sc.music;
    for(const l of sc.layers){
      l.start*=ratio;l.dur*=ratio;
      for(const frames of [l.keys,l.angles,l.cues,...Object.values(l.joints||{})])for(const k of frames||[])k.t=+(k.t*ratio).toFixed(3);
    }
    const [king,queen]=doc.cast;
    king.voice={name:'hi-IN-MadhurNeural',rate:'+0%',pitch:'+0Hz'};
    queen.voice={name:'hi-IN-SwaraNeural',rate:'+0%',pitch:'+0Hz'};
    const [K,Q]=sc.layers.filter(l=>l.kind==='char');
    K.grips={R:'cup'};Q.grips={L:'flower'};
    const line=(c,text,start)=>({id:uid(),castId:c.id,speaker:c.name,text,start,dur:4,sub:true,expr:'happy'});
    sc.lines=[
      line(king,'महारानी, यह फूल किसके लिए है?',.6),
      line(queen,'महाराज, यह हमारे गाँव के लिए है।',5.2),
      line(king,'चलो, सबके लिए शुद्ध पानी लाएँ।',10.1),
      line(queen,'यही हमारे राज्य का सच्चा धन है।',15.1)
    ];
    sc.cam={mode:'track',keys:[[0,.5,.5,1],[1,.5,.5,1.08],[4.8,.5,.5,1.08],[5.1,.67,.46,1.6],[9.4,.67,.46,1.6],[9.9,.32,.46,1.6],[14.6,.32,.46,1.6],[15,.67,.46,1.6],[18.9,.67,.46,1.6],[19.7,.5,.5,1]].map(([t,x,y,s])=>({t,x,y,s,curve:'smooth'}))};
    sc.captionStyle={box:true,size:1};
    return doc;
  }
  if(typeof module!=='undefined'&&module.exports){module.exports=royal20;return;}
  root.SVSRoyal20=royal20;
  document.addEventListener('DOMContentLoaded',()=>{
    const old=document.getElementById('motion-demo');if(!old||document.getElementById('royal20-demo'))return;
    const button=document.createElement('button');button.className='primary';button.id='royal20-demo';
    button.textContent='🎙️ 20 सेकंड: राजा-रानी का संवाद';
    old.after(button);
    button.onclick=async()=>{
      const S=root.SVSStore,P=root.SVSPalace,status=document.getElementById('royal-progress'),ids={};
      button.disabled=true;let ac,failed=0;
      try{
        status.textContent='3D पात्र और महल तैयार हो रहे हैं…';
        for(const k of ['king','queen','lake']){
          const response=await fetch(P.file(k));if(!response.ok)throw Error('चित्र नहीं मिला');
          ids[k]=await S.addAsset(await response.blob(),{name:P.file(k)});
          if(!await S.imgAsync(ids[k]))throw Error('चित्र नहीं खुला');
        }
        const doc=royal20(P,ids,S.uid),sc=doc.scenes[0];
        ac=new (root.AudioContext||root.webkitAudioContext)();
        for(const [i,l] of sc.lines.entries()){
          try{
            status.textContent='🎙️ संवाद '+(i+1)+'/4';
            const v=doc.cast.find(c=>c.id===l.castId).voice;
            const r=await root.SVSTTS.synth(l.text,v,{engine:'smart',direct:false,fallback:false,retries:1});
            const buf=await ac.decodeAudioData(await r.blob.arrayBuffer());
            if(buf.duration>(sc.lines[i+1]?.start||20)-l.start-.13)throw Error('संवाद इस समय में नहीं समाया');
            l.audioId=await S.addAsset(r.blob,{name:l.speaker+' - संवाद',kind:'audio'});
            l.audioDur=buf.duration;l.dur=buf.duration;l.words=r.words;l.lip=root.SVSLip.fromAudioBuffer(buf);
            l.voiceSrc='tts';l.voiceKey=JSON.stringify([root.SVSTTS.clean(l.text),root.SVSTTS.normVoice(v),'']);
          }catch(e){failed++;}
        }
        root.SVSTTS.lipTracks(sc,root.SVSLip);
        const id=S.uid();await S.saveDoc(id,doc);
        putP({id,title:sc.name,type:'cartoon',charStyle:'volume',minutes:20/60,ratio:'16:9',idea:'',status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
        status.textContent=failed?failed+' संवाद नहीं बने; एडिटर में दोबारा बना सकते हैं।':'';
        if(failed)alert(failed+' संवाद नहीं बने; आवाज़ टैब में दोबारा बनवाएँ।');
        go('p/'+id+'/editor');
      }catch(e){status.textContent='❌ '+e.message;}
      finally{if(ac)ac.close().catch(()=>{});button.disabled=false;}
    };
  });
})(typeof globalThis!=='undefined'?globalThis:this);

// Illustrated-body quality preset. The original 8-direction character art is preserved;
// whole-character movement and facial visemes remain editable, independently of rig mode.
(function(root){
  function qualityStory(base, P, ids, uid){
    const doc=base(P,ids,uid),sc=doc.scenes[0];
    sc.name='राजमहल का वचन — चित्र शैली';
    sc.music={assetId:ids.theme,vol:.13,loop:true};
    const k=(t,x,y,s)=>({t,x,y,s,curve:'smooth'});
    for(const [i,L] of sc.layers.filter(l=>l.kind==='char').entries()){
      L.useRig=false;L.action='idle';L.yaw=0;delete L.yawTo;delete L.spin;delete L.joints;delete L.grips;
      const x=i?.70:.30,dir=i?-45:45;
      L.keys=[k(0,x,.87,.72),k(4.5,x,.87,.72),k(5.1,x+(i?-.02:.02),.87,.73),k(9.5,x+(i?-.02:.02),.87,.73),k(10,x,.87,.72),k(20,x,.87,.72)];
      L.angles=[{t:0,yaw:dir},{t:i?4.95:.35,yaw:0},{t:i?9.45:4.58,yaw:dir},{t:i?14.85:9.85,yaw:0},{t:i?19.05:14.63,yaw:dir}];
      L.angles.sort((a,b)=>a.t-b.t);L.lipPower=.92;
    }
    // Stage objects are placed beside the actors, not falsely labelled as hand grips.
    for(const [name,prop,x,s] of [['फूल','phool',.47,.12],['जल कलश','kalash',.54,.17]]){
      sc.layers.push({id:uid(),kind:'prop',name,prop,start:0,dur:20,action:'none',keys:[k(0,x,.83,s)]});
    }
    sc.cam={mode:'track',keys:[[0,.5,.5,1],[1,.5,.5,1.08],[4.7,.5,.5,1.08],[5.2,.68,.43,1.5],[9.4,.68,.43,1.5],[10.1,.32,.43,1.5],[14.6,.32,.43,1.5],[15.1,.68,.43,1.5],[18.8,.68,.43,1.5],[20,.5,.5,1]].map(([t,x,y,s])=>k(t,x,y,s))};
    return doc;
  }
  if(typeof module!=='undefined'&&module.exports){module.exports=qualityStory;return;}
  root.SVSQualityStory=qualityStory;
  document.addEventListener('DOMContentLoaded',()=>{
    const old=document.getElementById('royal20-demo');if(!old||document.getElementById('royal-quality-demo'))return;
    old.textContent='पुराना 3D रिग परीक्षण';
    const button=document.createElement('button');button.id='royal-quality-demo';button.className='primary';button.textContent='✨ 20 सेकंड · चित्र जैसे पात्र + संगीत';
    old.after(button);
    button.onclick=async()=>{
      const S=root.SVSStore,P=root.SVSPalace,status=document.getElementById('royal-progress'),ids={};button.disabled=true;let ac,failed=0;
      try{
        status.textContent='मूल पात्र, महल और संगीत लोड हो रहे हैं…';
        for(const k of ['king','queen','lake','theme']){
          const r=await fetch(P.file(k));if(!r.ok)throw Error('फ़ाइल नहीं मिली: '+k);
          ids[k]=await S.addAsset(await r.blob(),{name:P.file(k),kind:k==='theme'?'audio':'image'});
          if(k!=='theme'&&!await S.imgAsync(ids[k]))throw Error('चित्र नहीं खुला');
        }
        const doc=qualityStory(root.SVSRoyal20,P,ids,S.uid),sc=doc.scenes[0];
        ac=new (root.AudioContext||root.webkitAudioContext)();
        for(const [i,l] of sc.lines.entries()){
          try{
            status.textContent='🎙️ संवाद '+(i+1)+'/4';
            const voice=doc.cast.find(c=>c.id===l.castId).voice,r=await root.SVSTTS.synth(l.text,voice,{engine:'smart',direct:false,fallback:false,retries:1}),buf=await ac.decodeAudioData(await r.blob.arrayBuffer());
            if(buf.duration>(sc.lines[i+1]?.start||20)-l.start-.13)throw Error('संवाद समय से लंबा');
            l.audioId=await S.addAsset(r.blob,{name:l.speaker+' - संवाद',kind:'audio'});
            l.audioDur=buf.duration;l.dur=buf.duration;l.words=r.words;l.lip=root.SVSLip.fromAudioBuffer(buf);
            l.voiceSrc='tts';l.voiceKey=JSON.stringify([root.SVSTTS.clean(l.text),root.SVSTTS.normVoice(voice),'']);
          }catch(e){failed++;}
        }
        root.SVSTTS.lipTracks(sc,root.SVSLip);
        const id=S.uid();await S.saveDoc(id,doc);
        putP({id,title:sc.name,type:'cartoon',charStyle:'volume',minutes:20/60,ratio:'16:9',idea:'',status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});
        if(failed)alert(failed+' संवाद नहीं बने; आवाज़ टैब में फिर प्रयास करें।');
        status.textContent='';go('p/'+id+'/editor');
      }catch(e){status.textContent='❌ '+e.message;}
      finally{if(ac)ac.close().catch(()=>{});button.disabled=false;}
    };
  });
})(typeof globalThis!=='undefined'?globalThis:this);

// Original rural story with editable dialogue-driven cuts and consistent illustrated cast.
(function(root){
  const TITLE='प्यासे पंछी का मटका';
  const key=(t,x,y,s,curve='hold')=>({t:+t.toFixed(3),x,y,s,curve});
  function camera(sc,R){
    const out=[key(0,.5,.5,1)];const lines=sc.lines.filter(l=>l.castId&&l.dur>0).sort((a,b)=>a.start-b.start);
    const shot=(l,t,z)=>{const a=sc.layers.find(a=>a.kind==='char'&&a.castId===l.castId&&t>=a.start&&t<a.start+a.dur);if(!a)return;const p=R.interpKeys(a.keys,t-a.start);out.push(key(t,p.x,Math.max(.27,p.y-p.s*(z>1.6?.76:.68)),z));};
    for(const [i,l] of lines.entries()){const at=Math.max(.75,l.start),end=l.start+l.dur,next=lines[i+1];if(at<end)shot(l,at,1.48);if(end-at>5.5)shot(l,at+2.8,1.78);if(!next||next.start-end>.65)out.push(key(Math.min(sc.dur,end+.15),.5,.5,1));if(next&&next.start-end>=.85&&next.castId!==l.castId)shot(next,end+.36,1.4);}
    out.push(key(sc.dur,.5,.5,1));const unique=new Map(out.map(k=>[k.t,k]));sc.cam={mode:'track',keys:[...unique.values()].sort((a,b)=>a.t-b.t)};
  }
  function doc(P,PU,ids,uid){
    const cast=[['mother','मीना','hi-IN-SwaraNeural','+0Hz'],['boy','आरव','hi-IN-MadhurNeural','+12Hz'],['girl','तारा','hi-IN-SwaraNeural','+16Hz']].map(([k,name,voice,pitch])=>({id:uid(),...P.actor(k),name,assetId:ids[k],useImage:false,voice:{name:voice,rate:'+0%',pitch}}));
    const bird={id:uid(),name:'चिड़िया',rig:PU.fromPreset('chidiya'),expr:'neutral',action:'idle'};cast.push(bird);const [mother,boy,girl]=cast;
    const scene=(name,bg,dur,actors,lines,props=[],birdPath=null)=>{
      const sc={id:uid(),name,dur,style:'village',lines:[],cam:{mode:'none'},trans:{type:'none',dur:.25},music:{assetId:ids.theme,vol:.10,loop:true},captionStyle:{box:true,size:1},layers:[{id:uid(),kind:'bg',name:bg,proc:bg,start:0,dur,locked:true,keys:[]}]};
      actors.forEach(([c,x,y,s,yaw,move])=>{sc.layers.push({id:uid(),kind:'char',castId:c.id,name:c.name,start:0,dur,action:'idle',useRig:false,lipPower:.92,keys:[key(0,move?x-.17:x,y,s,'smooth'),key(move?2.5:dur,x,y,s,'smooth')],angles:[{t:0,yaw:move?90:yaw},{t:move?2.5:.1,yaw}]});});
      for(const [p,x,y,s] of props)sc.layers.push({id:uid(),kind:'prop',name:p,prop:p,start:0,dur,keys:[key(0,x,y,s)]});
      if(birdPath)sc.layers.push({id:uid(),kind:'char',castId:bird.id,name:bird.name,start:0,dur,action:'idle',keys:birdPath.map(([t,x,y,s])=>key(t,x,y,s,'smooth'))});
      sc.lines=lines.map(([c,text,expr,start])=>({id:uid(),castId:c.id,speaker:c.name,text,expr,start,dur:3.3,sub:true}));return sc;
    };
    const scenes=[
      scene('गाँव की सुबह','b_khet',4,[],[],[]),
      scene('आँगन में चिंता','desi_aangan',15,[[mother,.27,.92,.74,45,false],[boy,.72,.92,.56,-45,true]],[[boy,'माँ, बाहर कितनी तेज़ गर्मी है!','thinking',2.8],[mother,'हाँ बेटा, आज पक्षियों को भी पानी की ज़रूरत होगी।','neutral',6.5],[boy,'मैं उनके लिए प्याला रख दूँ?','happy',11.3]],[['matka',.54,.90,.14]]),
      scene('घर की रसोई','desi_kitchen',13,[[mother,.26,.93,.74,45,false],[girl,.72,.93,.55,-45,true]],[[girl,'माँ, ये कटोरी खाली क्यों रखी है?','thinking',2.9],[mother,'उसमें साफ पानी भरो, फिर छाँव में रख देना।','happy',6.6],[girl,'मैं रोज़ इसका ध्यान रखूँगी।','happy',10.5]],[['katori',.53,.88,.09],['matka',.6,.90,.14]]),
      scene('नीम के नीचे','village',16,[[boy,.27,.91,.56,45,true],[girl,.67,.92,.54,-45,false]],[[boy,'तारा, देखो! एक चिड़िया आ गई।','surprised',3.1],[girl,'शांत रहो, इसे आराम से पानी पीने दो।','neutral',7.0],[boy,'हम रोज़ नया पानी रखेंगे।','happy',11.6]],[['katori',.49,.92,.10]],[[0,.88,.30,.13],[3,.60,.60,.13],[4.5,.52,.86,.13],[12,.52,.86,.13],[16,.89,.25,.13]]),
      scene('माँ की सीख','desi_aangan',14,[[mother,.25,.92,.72,45,false],[boy,.53,.92,.54,0,false],[girl,.78,.92,.54,-45,false]],[[mother,'बच्चो, छोटी सी मदद भी किसी का जीवन बचा सकती है।','happy',1.2],[girl,'हम गाँव के हर कोने में पानी रखेंगे!','happy',6.8],[boy,'यही होगी हमारी गर्मियों की अच्छी आदत।','happy',10.4]],[['matka',.40,.92,.12],['katori',.63,.92,.08]])
    ];
    scenes[0].cam={mode:'in',zoom:1.15};scenes[0].layers.push({id:uid(),kind:'text',name:'शीर्षक',text:TITLE,color:'#fff4bc',start:.35,dur:3.5,fadeIn:.3,fadeOut:.4,keys:[key(0,.5,.39,.085)]});return {v:1,ratio:'16:9',charStyle:'volume',autoFit:false,subtitles:true,cast,media:[],scenes};
  }
  function finish(sc,R){if(!sc.lines.length)return;const first=Math.max(.95,sc.lines[0].start);let time=first;for(const l of sc.lines){l.start=+time.toFixed(3);time+=l.dur+(time===first?.9:.95);}sc.dur=Math.max(sc.dur,+(time+.4).toFixed(3));sc.layers.forEach(L=>{if(L.kind!=='text')L.dur=sc.dur;});camera(sc,R);}
  if(typeof module!=='undefined'&&module.exports){module.exports={doc,camera,finish,TITLE};return;}root.SVSVillageStory={doc,camera,finish,TITLE};
  document.addEventListener('DOMContentLoaded',()=>{
    const old=document.getElementById('royal-quality-demo');if(!old||document.getElementById('village-story-demo'))return;
    const b=document.createElement('button');b.id='village-story-demo';b.className='primary';b.textContent='🎬 नई गाँव की कहानी · संवाद और कैमरा कट';old.after(b);
    b.onclick=async()=>{
      const S=root.SVSStore,P=root.SVSPalace,PU=root.SVSPuppet,R=root.SVSRender,T=root.SVSTTS,status=document.getElementById('royal-progress');const ids={};let ac,done=0,failed=0;b.disabled=true;
      try{for(const k of ['mother','boy','girl','theme']){status.textContent='चित्र और संगीत तैयार…';const r=await fetch(P.file(k));if(!r.ok)throw Error('फ़ाइल नहीं मिली: '+k);ids[k]=await S.addAsset(await r.blob(),{name:P.file(k),kind:k==='theme'?'audio':'image'});}
        const d=doc(P,PU,ids,S.uid),total=d.scenes.reduce((n,s)=>n+s.lines.length,0);
        const painted=[['b_khet','village-sunrise','गाँव की सुबह'],['desi_aangan','village-courtyard-day','गाँव का आँगन — दिन'],['desi_kitchen','village-kitchen','घर की रसोई'],['village','village-neem','नीम की छाँव']];
        for(const [proc,libraryKey,name] of painted){try{const r=await fetch(libraryKey+'.webp');if(!r.ok)throw Error('चित्र उपलब्ध नहीं');const assetId=await S.addAsset(await r.blob(),{name,kind:'image'});if(!await S.imgAsync(assetId))throw Error('चित्र नहीं खुला');d.media.push({id:S.uid(),name,assetId,kind:'image',libraryKey});for(const sc of d.scenes){const bg=sc.layers.find(l=>l.kind==='bg'&&l.proc===proc);if(bg)Object.assign(bg,{name,assetId});}}catch(e){console.warn('चित्र उपलब्ध नहीं; मूल बैकग्राउंड रहेगा।',name,e);}}
        ac=new (root.AudioContext||root.webkitAudioContext)();
        for(const sc of d.scenes){for(const l of sc.lines){try{status.textContent='🎙️ संवाद '+(++done)+'/'+total;const v=d.cast.find(c=>c.id===l.castId).voice;const r=await T.synth(l.text,v,{engine:'smart',direct:false,fallback:false,retries:3});const buf=await ac.decodeAudioData(await r.blob.arrayBuffer());l.audioId=await S.addAsset(r.blob,{name:l.speaker+' - संवाद',kind:'audio'});l.audioDur=buf.duration;l.dur=buf.duration;l.words=r.words;l.lip=root.SVSLip.fromAudioBuffer(buf);l.voiceSrc='tts';l.voiceKey=JSON.stringify([T.clean(l.text),T.normVoice(v),'']);}catch(e){failed++;}}finish(sc,R);T.lipTracks(sc,root.SVSLip);}
        const id=S.uid();await S.saveDoc(id,d);putP({id,title:TITLE,type:'cartoon',charStyle:'volume',minutes:R.projectLength(d)/60,ratio:'16:9',idea:TITLE,status:'ड्राफ़्ट',created:new Date().toISOString(),script:null});status.textContent=failed?failed+' संवाद नहीं बने; एडिटर में पुनः प्रयास करें।':'';if(failed)alert(failed+' संवाद नहीं बने; आवाज़ टैब से दोबारा बनाएं।');go('p/'+id+'/editor');
      }catch(e){status.textContent='❌ '+e.message;}finally{if(ac)ac.close().catch(()=>{});b.disabled=false;}
    };
  });
})(typeof globalThis!=='undefined'?globalThis:this);
