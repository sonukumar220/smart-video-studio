// Smart Video Studio – Step 1: project skeleton (projects saved in this browser)
const KEY='svs_projects_v1';
const TYPES={cartoon:'🧸 कार्टून कहानी',education:'📚 पढ़ाई',bhakti:'🙏 भक्ति कथा',whiteboard:'✏️ व्हाइटबोर्ड',other:'🎞️ अन्य'};
const MAX_MIN=300; // 5 घंटे की सीमा (कार्टून सहित)
const $=id=>document.getElementById(id);
const load=()=>JSON.parse(localStorage.getItem(KEY)||'[]');
const save=l=>localStorage.setItem(KEY,JSON.stringify(l));

function fmt(min){const h=Math.floor(min/60),m=min%60;return (h?h+' घंटा ':'')+(m?m+' मिनट':'');}
function updLen(){const v=+$('p-len').value;$('p-len-val').textContent=fmt(v);
  $('len-hint').textContent=$('p-type').value==='cartoon'?'कार्टून: सुझाई लंबाई 20 मिनट, अधिकतम 5 घंटे।':'अधिकतम 5 घंटे।';}
$('p-len').oninput=updLen;
$('p-type').onchange=()=>{if($('p-type').value==='cartoon')$('p-len').value=20;updLen();};
updLen();

function show(page){document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
  $('page-new').hidden=page!=='new';$('page-projects').hidden=page!=='projects';if(page==='projects')render();}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>show(b.dataset.page));

$('create').onclick=()=>{
  const title=$('p-title').value.trim();if(!title){alert('प्रोजेक्ट का नाम लिखें');return;}
  const len=Math.min(+$('p-len').value,MAX_MIN);
  const l=load();l.unshift({id:Date.now().toString(36),title,type:$('p-type').value,minutes:len,
    ratio:$('p-ratio').value,idea:$('p-idea').value.trim(),status:'ड्राफ़्ट',created:new Date().toISOString()});
  save(l);$('p-title').value='';$('p-idea').value='';show('projects');
};

function render(){const l=load(),el=$('list');
  if(!l.length){el.innerHTML='<p class="hint">अभी कोई प्रोजेक्ट नहीं। "नया वीडियो" से शुरू करें।</p>';return;}
  el.innerHTML='';l.forEach(p=>{const d=document.createElement('div');d.className='card';
    d.innerHTML=`<h3></h3><small>${TYPES[p.type]} · ${fmt(p.minutes)} · ${p.ratio} · ${p.status}</small><p></p><button>हटाएँ</button>`;
    d.querySelector('h3').textContent=p.title;d.querySelector('p').textContent=p.idea||'';
    d.querySelector('button').onclick=()=>{if(confirm('यह प्रोजेक्ट हटाएँ?')){save(load().filter(x=>x.id!==p.id));render();}};
    el.appendChild(d);});}
