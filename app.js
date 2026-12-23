// Smart Video Studio – Step 1 (projects) + Step 2 (AI script writer) + Step 3 tab hook (editor.js)
const KEY = 'svs_projects_v1';
const TYPES = { cartoon: '🧸 कार्टून कहानी', education: '📚 पढ़ाई', bhakti: '🙏 भक्ति कथा', whiteboard: '✏️ व्हाइटबोर्ड', other: '🎞️ अन्य' };
const MAX_MIN = 300; // 5 घंटे की सीमा (कार्टून सहित)
const PART_MIN = 5;  // हर हिस्सा ~5 मिनट
const $ = id => document.getElementById(id);
const load = () => JSON.parse(localStorage.getItem(KEY) || '[]');
const save = l => localStorage.setItem(KEY, JSON.stringify(l));
const getP = id => load().find(p => p.id === id);
const putP = p => { const l = load(); const i = l.findIndex(x => x.id === p.id); if (i >= 0) l[i] = p; else l.unshift(p); save(l); };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function fmt(min) { const h = Math.floor(min / 60), m = min % 60; return (h ? h + ' घंटा ' : '') + (m ? m + ' मिनट' : ''); }
function updLen() {
  const v = +$('p-len').value; $('p-len-val').textContent = fmt(v);
  $('len-hint').textContent = $('p-type').value === 'cartoon' ? 'कार्टून: सुझाई लंबाई 20 मिनट, अधिकतम 5 घंटे।' : 'अधिकतम 5 घंटे।';
}
$('p-len').oninput = updLen;
$('p-type').onchange = () => { if ($('p-type').value === 'cartoon') $('p-len').value = 20; updLen(); };
updLen();

let current = null;
function show(page) {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  ['new', 'projects', 'project', 'settings'].forEach(n => $('page-' + n).hidden = n !== page);
  if (page !== 'project' && typeof Editor !== 'undefined') Editor.stop();
  if (page === 'projects') render();
  if (page === 'settings') loadSettings();
  window.scrollTo(0, 0);
}
document.querySelectorAll('nav button, .back').forEach(b => b.onclick = () => show(b.dataset.page));

$('create').onclick = () => {
  const title = $('p-title').value.trim(); if (!title) { alert('प्रोजेक्ट का नाम लिखें'); return; }
  const p = { id: Date.now().toString(36), title, type: $('p-type').value, minutes: Math.min(+$('p-len').value, MAX_MIN),
    ratio: $('p-ratio').value, idea: $('p-idea').value.trim(), audience: $('p-aud').value, status: 'ड्राफ़्ट',
    created: new Date().toISOString(), script: null };
  putP(p); $('p-title').value = ''; $('p-idea').value = ''; openProject(p.id);
};

function render() {
  const l = load(), el = $('list');
  if (!l.length) { el.innerHTML = '<p class="hint">अभी कोई प्रोजेक्ट नहीं। "नया" से शुरू करें।</p>'; return; }
  el.innerHTML = '';
  l.forEach(p => {
    const d = document.createElement('div'); d.className = 'card';
    const n = p.script ? p.script.parts.reduce((a, x) => a + (x.scenes?.length || 0), 0) : 0;
    d.innerHTML = `<h3></h3><small>${TYPES[p.type]} · ${fmt(p.minutes)} · ${p.ratio} · ${n ? n + ' सीन' : p.status}</small><p></p>
      <button class="open">खोलें</button> <button class="del">हटाएँ</button>`;
    d.querySelector('h3').textContent = p.title; d.querySelector('p').textContent = (p.idea || '').slice(0, 140);
    d.querySelector('.open').onclick = () => openProject(p.id);
    d.querySelector('.open').style.cssText = 'background:#efe7ff;color:#7b3fe4';
    d.querySelector('.del').onclick = () => { if (confirm('यह प्रोजेक्ट हटाएँ?')) { save(load().filter(x => x.id !== p.id)); render(); } };
    el.appendChild(d);
  });
}

// ---------- Project page ----------
function openProject(id) {
  current = id; const p = getP(id); show('project');
  $('d-title').textContent = p.title;
  $('d-meta').textContent = `${TYPES[p.type]} · ${fmt(p.minutes)} · ${p.ratio} · दर्शक: ${p.audience || '—'}`;
  drawScript(p); drawCast(p); tab('script');
}
document.querySelectorAll('.tab').forEach(t => t.onclick = () => tab(t.dataset.tab));
function tab(n) { document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === n));
  $('tab-script').hidden = n !== 'script'; $('tab-cast').hidden = n !== 'cast'; $('tab-editor').hidden = n !== 'editor';
  $('page-project').classList.toggle('wide', n === 'editor');
  if (n === 'editor') Editor.open(current, $('tab-editor')); else if (typeof Editor !== 'undefined') Editor.stop(); }

function drawCast(p) {
  const c = p.script?.characters || [];
  $('cast').innerHTML = c.length ? '' : '<p class="hint">स्क्रिप्ट बनने पर कैरेक्टर यहाँ दिखेंगे। (स्टेप 7 में इनकी तस्वीर बनेगी)</p>';
  c.forEach((ch, i) => {
    const d = document.createElement('div'); d.className = 'cast';
    d.innerHTML = `<b>${esc(ch.name)}</b> <small>(${esc(ch.gender || '')}, ${esc(ch.age || '')})</small>
      <label>रूप-रंग<textarea data-k="look">${esc(ch.look)}</textarea></label>
      <label>स्वभाव<textarea data-k="personality">${esc(ch.personality)}</textarea></label>
      <label>आवाज़ का अंदाज़<input data-k="voice" value="${esc(ch.voice)}"></label>`;
    d.querySelectorAll('[data-k]').forEach(f => f.onchange = () => { const q = getP(current); q.script.characters[i][f.dataset.k] = f.value; putP(q); });
    $('cast').appendChild(d);
  });
}

function drawScript(p) {
  const el = $('parts'); el.innerHTML = '';
  const s = p.script;
  $('gen').textContent = s ? '✨ नई स्क्रिप्ट बनाएँ (पुरानी हटेगी)' : '✨ AI से स्क्रिप्ट बनाएँ';
  const pending = s && s.parts.some(x => !x.scenes);
  $('resume').hidden = !pending || running;
  if (!s) { $('progress').textContent = ''; return; }
  const done = s.parts.filter(x => x.scenes).length;
  $('progress').textContent = `${s.title || ''} — ${done}/${s.parts.length} हिस्से तैयार`;
  s.parts.forEach((part, pi) => {
    const d = document.createElement('div'); d.className = 'part';
    d.innerHTML = `<b>हिस्सा ${pi + 1}: ${esc(part.title)}</b><div class="hint">${esc(part.summary)}</div>`;
    (part.scenes || []).forEach((sc, si) => {
      const b = document.createElement('div'); b.className = 'scene';
      const dl = (sc.dialogues || []).map(x => `${x.speaker}: ${x.text}`).join('\n');
      b.innerHTML = `<small>सीन ${sc.no} · ~${sc.duration_sec || '?'} सेकंड</small>
        <div class="bg">🏞️ ${esc(sc.background)} · 🧑 ${esc((sc.characters || []).join(', '))} · 😀 ${esc(sc.emotion || '')}</div>
        <label>नैरेशन<textarea data-k="narration">${esc(sc.narration)}</textarea></label>
        <label>डायलॉग (नाम: बात)<textarea data-k="dialogues">${esc(dl)}</textarea></label>
        <details><summary class="hint">इमेज प्रॉम्प्ट</summary><textarea data-k="image_prompt">${esc(sc.image_prompt)}</textarea></details>`;
      b.querySelectorAll('[data-k]').forEach(f => f.onchange = () => {
        const q = getP(current), t = q.script.parts[pi].scenes[si];
        if (f.dataset.k === 'dialogues') t.dialogues = f.value.split('\n').filter(Boolean).map(l => { const i = l.indexOf(':'); return i > 0 ? { speaker: l.slice(0, i).trim(), text: l.slice(i + 1).trim() } : { speaker: 'कथावाचक', text: l.trim() }; });
        else t[f.dataset.k] = f.value;
        putP(q);
      });
      d.appendChild(b);
    });
    if (!part.scenes) d.insertAdjacentHTML('beforeend', '<div class="hint">⏳ अभी बाकी</div>');
    el.appendChild(d);
  });
}

// ---------- Script generation (long videos in parts) ----------
let running = false, stopFlag = false;
const STYLE = { cartoon: 'बच्चों/परिवार के लिए मज़ेदार, नैतिक सीख वाली हिंदी कार्टून कहानी, ढेर सारे डायलॉग',
  education: 'प्रतियोगी परीक्षा के लिए सटीक तथ्यों वाला पढ़ाई का वीडियो, शिक्षक जैसा नैरेशन, तथ्य गढ़ें नहीं',
  bhakti: 'भक्ति कथा, श्रद्धा भाव, शुद्ध हिंदी नैरेशन', whiteboard: 'व्हाइटबोर्ड एक्सप्लेनर, सरल भाषा', other: 'रोचक हिंदी वीडियो' };

function outlinePrompt(p) {
  const parts = Math.max(1, Math.ceil(p.minutes / PART_MIN));
  return `तुम एक हिंदी वीडियो स्क्रिप्ट राइटर हो। प्रकार: ${STYLE[p.type]}। दर्शक: ${p.audience}। कुल लंबाई: ${p.minutes} मिनट।
आइडिया/स्क्रिप्ट: """${p.idea || p.title}"""
पूरी कहानी को ठीक ${parts} हिस्सों में बाँटो (हर हिस्सा लगभग ${Math.min(PART_MIN, p.minutes)} मिनट)। कहानी शुरू से अंत तक जुड़ी हो, आख़िरी हिस्से में अंत/सीख हो।
सिर्फ़ यह JSON लौटाओ:
{"title":"वीडियो का शीर्षक","characters":[{"name":"नाम","gender":"पुरुष/महिला/बच्चा/जानवर","age":"उम्र","look":"रूप-रंग, कपड़े, रंग (इमेज बनाने लायक साफ़ विवरण)","personality":"स्वभाव","voice":"आवाज़ का अंदाज़"}],"backgrounds":["बार-बार आने वाली जगहें"],"parts":[{"title":"हिस्से का नाम","summary":"इस हिस्से में क्या होता है, 2-3 वाक्य"}]}
parts में ठीक ${parts} आइटम हों। सब कुछ देवनागरी हिंदी में, बस look अंग्रेज़ी में भी चलेगा।`;
}
function partPrompt(p, s, i) {
  const part = s.parts[i], secs = Math.round(Math.min(PART_MIN, p.minutes) * 60);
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
{"scenes":[{"background":"जगह (हिंदी)","characters":["सीन में मौजूद नाम"],"emotion":"मुख्य भाव","camera":"wide/close-up/zoom-in/pan","narration":"कथावाचक का हिंदी टेक्स्ट (ज़रूरत न हो तो खाली)","dialogues":[{"speaker":"नाम","text":"हिंदी डायलॉग"}],"image_prompt":"English prompt for the scene picture: setting, characters with their look, action, ${p.ratio} cartoon style","duration_sec":25}]}`;
}

async function generate(resume) {
  if (running) return;
  let p = getP(current);
  if (!resume && p.script && !confirm('पुरानी स्क्रिप्ट हट जाएगी। आगे बढ़ें?')) return;
  running = true; stopFlag = false; $('gen').disabled = true; $('stop').hidden = false; $('resume').hidden = true;
  const msg = t => $('progress').textContent = t;
  const onWait = (s, e) => msg(`⏳ सीमा/त्रुटि (${e?.message || ''}), ${s} सेकंड बाद फिर कोशिश…`);
  try {
    if (!resume || !p.script) {
      msg('📋 कहानी का ढाँचा बन रहा है…');
      const o = await AI.json(outlinePrompt(p), onWait);
      if (!o.parts?.length) throw new Error('ढाँचा नहीं बना');
      p = getP(current); p.script = { title: o.title || p.title, characters: o.characters || [], backgrounds: o.backgrounds || [], parts: o.parts.map(x => ({ title: x.title, summary: x.summary })) };
      p.status = 'स्क्रिप्ट बन रही'; putP(p); drawScript(p); drawCast(p);
    }
    let no = 0;
    for (let i = 0; i < p.script.parts.length; i++) {
      p = getP(current);
      if (p.script.parts[i].scenes) { no += p.script.parts[i].scenes.length; continue; }
      if (stopFlag) break;
      msg(`✍️ हिस्सा ${i + 1}/${p.script.parts.length} लिखा जा रहा है…`);
      const r = await AI.json(partPrompt(p, p.script, i), onWait);
      const scenes = (r.scenes || []).map(sc => ({ ...sc, no: ++no }));
      p = getP(current); p.script.parts[i].scenes = scenes; putP(p); drawScript(p);
    }
    p = getP(current);
    const done = p.script.parts.every(x => x.scenes);
    p.status = done ? 'स्क्रिप्ट तैयार' : 'स्क्रिप्ट अधूरी'; putP(p); drawScript(p);
    msg(done ? `✅ स्क्रिप्ट तैयार: ${p.script.parts.reduce((a, x) => a + x.scenes.length, 0)} सीन` : '⏸ रुका। "जहाँ रुका वहीं से आगे" दबाएँ।');
  } catch (e) {
    msg('❌ ' + (e.message || e) + ' — "जहाँ रुका वहीं से आगे" दबाकर फिर कोशिश करें।');
  } finally {
    running = false; $('gen').disabled = false; $('stop').hidden = true;
    const q = getP(current); $('resume').hidden = !(q.script && q.script.parts.some(x => !x.scenes));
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
  const s = AI.get(); $('s-gem').value = s.gem || ''; $('s-groq').value = s.groq || ''; $('s-pol').value = s.pol || '';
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
  const s = AI.get(); s.gem = $('s-gem').value.trim(); s.gemModel = $('s-gem-model').value; s.groq = $('s-groq').value.trim(); s.groqModel = $('s-groq-model').value; s.pol = $('s-pol').value.trim();
  AI.set(s); $('s-msg').textContent = '✅ सेव हो गया';
};
