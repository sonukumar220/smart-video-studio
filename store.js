// Smart Video Studio – Step 3: storage. IndexedDB for editor docs, versions and media blobs (too big for localStorage),
// plus a pure undo/redo history used by the editor.
(function (root) {
  // ---------- Undo / redo (pure, node-testable) ----------
  class History {
    constructor(limit = 60) { this.limit = limit; this.undoS = []; this.redoS = []; }
    push(snapshot) { this.undoS.push(snapshot); if (this.undoS.length > this.limit) this.undoS.shift(); this.redoS = []; }
    undo(current) { if (!this.undoS.length) return null; this.redoS.push(current); return this.undoS.pop(); }
    redo(current) { if (!this.redoS.length) return null; this.undoS.push(current); return this.redoS.pop(); }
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
    if (imgCache.has(id)) return imgCache.get(id);
    if (!loading.has(id)) {
      loading.add(id);
      getAsset(id).then(a => {
        if (!a) return;
        const im = new Image(); im.onload = () => { imgCache.set(id, im); loading.delete(id); onLoaded(id); };
        im.src = URL.createObjectURL(a.blob);
      }).catch(() => loading.delete(id));
    }
    return null;
  }
  async function imgAsync(id) {
    const a = await getAsset(id); if (!a) return null;
    if (imgCache.has(id)) return imgCache.get(id);
    return new Promise(res => { const im = new Image(); im.onload = () => { imgCache.set(id, im); res(im); }; im.onerror = () => res(null); im.src = URL.createObjectURL(a.blob); });
  }
  async function audio(id, actx) {
    if (!id) return null;
    if (audioCache.has(id)) return audioCache.get(id);
    const a = await getAsset(id); if (!a) return null;
    const buf = await actx.decodeAudioData(await a.blob.arrayBuffer());
    audioCache.set(id, buf); return buf;
  }

  // ---------- Docs + versions (History button) ----------
  const loadDoc = pid => get('docs', pid);
  async function saveDoc(pid, doc) { await put('docs', pid, doc); }
  async function snapshot(pid, doc, label) {
    const list = (await get('versions', pid)) || [];
    list.unshift({ at: Date.now(), label: label || '', doc: JSON.parse(JSON.stringify(doc)) });
    await put('versions', pid, list.slice(0, 12));
  }
  const versions = async pid => (await get('versions', pid)) || [];

  const S = { History, uid, addAsset, getAsset, img, imgAsync, audio, loadDoc, saveDoc, snapshot, versions, delDoc: pid => del('docs', pid),
    set onLoaded(f) { onLoaded = f; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = S; else root.SVSStore = S;
})(this);
