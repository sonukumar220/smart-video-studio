// Smart Video Studio – Step 3: storage. IndexedDB for editor docs, versions and media blobs (too big for localStorage),
// plus a pure undo/redo history used by the editor.
(function (root) {
  // ---------- Undo / redo (pure, node-testable) ----------
  class History {
    constructor(limit = 60, maxBytes = 16*1024*1024) { this.limit = limit; this.maxBytes=maxBytes; this.undoS = []; this.redoS = []; }
    // Snapshot strings are UTF-16; cap history size for long projects on mobile while retaining the newest operation.
    trim(list) { let bytes=list.reduce((n,v)=>n+(typeof v==='string'?v.length*2:0),0);while(list.length>1&&(list.length>this.limit||bytes>this.maxBytes)){const a=list.shift();bytes-=typeof a==='string'?a.length*2:0;} }
    push(snapshot) { this.undoS.push(snapshot); this.trim(this.undoS); this.redoS = []; }
    undo(current) { if (!this.undoS.length) return null; this.redoS.push(current); this.trim(this.redoS); return this.undoS.pop(); }
    redo(current) { if (!this.redoS.length) return null; this.undoS.push(current);this.trim(this.undoS);return this.redoS.pop(); }
    get canUndo() { return this.undoS.length > 0; }
    get canRedo() { return this.redoS.length > 0; }
    clear() { this.undoS = []; this.redoS = []; }
  }

  // ---------- IndexedDB ----------
  const DB = 'svs_editor', VER = 1;
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, VER);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('docs')) d.createObjectStore('docs');         // key: projectId -> editor doc
        if (!d.objectStoreNames.contains('versions')) d.createObjectStore('versions'); // key: projectId -> [{at, doc}]
        if (!d.objectStoreNames.contains('assets')) d.createObjectStore('assets');     // key: assetId -> {blob,name,type,kind}
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), s = t.objectStore(store); let out;
      const req = fn(s); if (req) req.onsuccess = () => { out = req.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  const get = (store, key) => tx(store, 'readonly', s => s.get(key));
  const put = (store, key, val) => tx(store, 'readwrite', s => s.put(val, key));
  const del = (store, key) => tx(store, 'readwrite', s => s.delete(key));

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- Assets (blobs) with in-memory decoded cache ----------
  const imgCache = new Map(), audioCache = new Map(), loading = new Set();
  function remember(map,key,value,limit){map.delete(key);map.set(key,value);while(map.size>limit)map.delete(map.keys().next().value);return value;}
  function cached(map,key){if(!map.has(key))return null;const v=map.get(key);map.delete(key);map.set(key,v);return v;}
  let onLoaded = () => {};
  async function addAsset(blob, meta = {}) {
    const id = 'a_' + uid();
    await put('assets', id, { blob, name: meta.name || '', type: blob.type, kind: meta.kind || (blob.type.startsWith('audio') ? 'audio' : 'image'), at: Date.now() });
    return id;
  }
  const getAsset = id => get('assets', id);
  // Returns a ready image or null (and starts loading; onLoaded fires when it is ready)
  function img(id) {
    if (!id) return null;
    if (imgCache.has(id)) return cached(imgCache,id);
    if (!loading.has(id)) {
      loading.add(id);
      getAsset(id).then(a => {
        if (!a) {loading.delete(id);return;}
        const im = new Image(),u=URL.createObjectURL(a.blob);
        im.onload=()=>{URL.revokeObjectURL(u);remember(imgCache,id,im,32);loading.delete(id);onLoaded(id);};
        im.onerror=()=>{URL.revokeObjectURL(u);loading.delete(id);};
        im.src=u;
      }).catch(() => loading.delete(id));
    }
    return null;
  }
  async function imgAsync(id) {
    const a = await getAsset(id); if (!a) return null;
    if (imgCache.has(id)) return cached(imgCache,id);
    return new Promise(res => { const im = new Image(),u=URL.createObjectURL(a.blob); im.onload=()=>{URL.revokeObjectURL(u);remember(imgCache,id,im,32);res(im);};im.onerror=()=>{URL.revokeObjectURL(u);res(null);};im.src=u; });
  }
  async function audio(id, actx) {
    if (!id) return null;
    if (audioCache.has(id)) return cached(audioCache,id);
    const a = await getAsset(id); if (!a) return null;
    const buf = await actx.decodeAudioData(await a.blob.arrayBuffer());
    return remember(audioCache,id,buf,48);
  }

  // ---------- Docs + versions (History button) ----------
  const loadDoc = pid => get('docs', pid);
  async function saveDoc(pid, doc) { await put('docs', pid, doc); }
  async function snapshot(pid, doc, label) {
    const list=(await get('versions',pid))||[],raw=JSON.stringify(doc),budget=32*1024*1024;
    list.unshift({at:Date.now(),label:label||'',bytes:raw.length*2,doc:JSON.parse(raw)});
    let bytes=0;const keep=[];
    for(const v of list.slice(0,12)){const n=v.bytes||JSON.stringify(v.doc).length*2;if(keep.length&&bytes+n>budget)break;keep.push({...v,bytes:n});bytes+=n;}
    await put('versions',pid,keep);
  }
  const versions = async pid => (await get('versions', pid)) || [];

  // ---------- Permanent project delete (trash purge / empty / 30-day expiry) ----------
  // Asset ids are 'a_<uid>' (addAsset/installSample) and live under assetId/audioId/rawId/refId
  // anywhere in a doc (cast, layers, lines, media, music…) or in cast.versions lists.
  const ASSET_KEYS = new Set(['assetId', 'audioId', 'rawId', 'refId']);
  function assetIdsIn(value, out = new Set(), seen = new WeakSet()) {
    if (!value || typeof value !== 'object' || seen.has(value)) return out;
    seen.add(value);
    if (Array.isArray(value)) { for (const v of value) { if (typeof v === 'string' && /^a_[a-z0-9]{4,}$/i.test(v)) out.add(v); else assetIdsIn(v, out, seen); } return out; }
    for (const [k, v] of Object.entries(value)) {
      if (typeof v === 'string') { if (ASSET_KEYS.has(k) || /^a_[a-z0-9]{4,}$/i.test(v)) out.add(v); }
      else assetIdsIn(v, out, seen);
    }
    return out;
  }
  async function allEntries(store) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(store, 'readonly'), s = t.objectStore(store);
      const kr = s.getAllKeys(), vr = s.getAll(); let keys, vals;
      kr.onsuccess = () => { keys = kr.result; }; vr.onsuccess = () => { vals = vr.result; };
      t.oncomplete = () => res(keys.map((key, i) => [key, vals[i]]));
      t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  // Deletes the projects' docs + saved versions and every asset only they referenced.
  // Assets still used by another doc/version (e.g. a duplicated project shares asset ids,
  // or a project still sitting in trash) are kept.
  async function delProjects(pids) {
    const ids = [...new Set((pids || []).filter(Boolean))];
    if (!ids.length) return { docs: 0, assets: 0 };
    const drop = new Set(ids), mine = new Set(), keep = new Set();
    for (const store of ['docs', 'versions'])
      for (const [key, val] of await allEntries(store)) assetIdsIn(val, drop.has(key) ? mine : keep);
    const dead = [...mine].filter(id => !keep.has(id));
    const d = await db();
    await new Promise((res, rej) => {
      const t = d.transaction(['docs', 'versions', 'assets'], 'readwrite');
      t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
      for (const id of ids) { t.objectStore('docs').delete(id); t.objectStore('versions').delete(id); }
      for (const id of dead) t.objectStore('assets').delete(id);
    });
    for (const id of dead) { imgCache.delete(id); audioCache.delete(id); loading.delete(id); }
    return { docs: ids.length, assets: dead.length };
  }

  // A failed sample import must not leave a partial document or orphaned assets.
  async function installSample(pid,doc,assets) {
    const database=await db();
    return new Promise((resolve,reject)=>{
      const tr=database.transaction(['docs','assets'],'readwrite');
      tr.oncomplete=()=>resolve(pid);
      tr.onabort=()=>reject(tr.error||new Error('प्रोजेक्ट सहेजा नहीं गया।'));
      try {
        for(const [key,entry] of assets)tr.objectStore('assets').add(entry,key);
        tr.objectStore('docs').add(doc,pid);
      } catch(e){tr.abort();reject(e)}
    });
  }
  const S = { installSample, History, uid, addAsset, getAsset, img, imgAsync, audio, loadDoc, saveDoc, snapshot, versions, assetIdsIn, delProjects, delDoc: pid => delProjects([pid]),
    set onLoaded(f) { onLoaded = f; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = S; else root.SVSStore = S;
})(this);
