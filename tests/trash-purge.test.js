// node tests/trash-purge.test.js — trash purge/empty/expiry must delete IndexedDB
// doc + versions + assets that only the deleted project(s) referenced (shared assets stay).
const assert = require('assert');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Minimal in-memory IndexedDB: just what store.js uses (open/upgrade, tx get/put/delete/getAll/getAllKeys).
const data = { docs: new Map(), versions: new Map(), assets: new Map() };
function req(result) { const r = { result }; queueMicrotask(() => r.onsuccess && r.onsuccess()); return r; }
const dbObj = {
  objectStoreNames: { contains: s => s in data },
  createObjectStore(s) { data[s] = data[s] || new Map(); },
  transaction(stores) {
    const t = {};
    setTimeout(() => t.oncomplete && t.oncomplete(), 0); // requests (microtasks) finish first, like real IDB
    t.objectStore = name => ({
      get: k => req(data[name].get(k)),
      put: (v, k) => { data[name].set(k, v); return req(k); },
      add: (v, k) => { if (data[name].has(k)) throw Error('exists'); data[name].set(k, v); return req(k); },
      delete: k => { data[name].delete(k); return req(undefined); },
      getAll: () => req([...data[name].values()]),
      getAllKeys: () => req([...data[name].keys()]),
    });
    return t;
  },
};
global.indexedDB = { open() { const r = { result: dbObj }; queueMicrotask(() => { r.onupgradeneeded && r.onupgradeneeded(); r.onsuccess && r.onsuccess(); }); return r; } };

const S = require('../store.js');
const doc = (...ids) => ({ cast: [{ assetId: ids[0], rawId: 'a_rawonly1', versions: ['a_veronly1'] }],
  scenes: [{ music: { assetId: 'a_shared01' }, lines: [{ audioId: ids[1] }] }], media: [{ assetId: ids[2] }] });

(async () => {
  // asset id collection: keyed fields + a_* strings in lists, ignores dialogue text
  const found = S.assetIdsIn({ cast: [{ assetId: 'a_aaa111', versions: ['a_bbb222'] }], lines: [{ audioId: 'a_ccc333', text: 'a_नमस्ते' }], music: null });
  ok([...found].sort().join() === 'a_aaa111,a_bbb222,a_ccc333', 'assetIdsIn collects keyed + listed ids only');

  // p1 (to purge) and p2 (a duplicate sharing music asset a_shared01 + its own assets)
  data.docs.set('p1', doc('a_p1cast01', 'a_p1voice1', 'a_p1media1'));
  data.docs.set('p2', { cast: [{ assetId: 'a_p2cast01' }], scenes: [{ music: { assetId: 'a_shared01' }, lines: [] }] });
  data.versions.set('p1', [{ at: 1, doc: { media: [{ assetId: 'a_oldver01' }] } }]);
  data.versions.set('p2', [{ at: 1, doc: { media: [{ assetId: 'a_p2old001' }] } }]);
  for (const id of ['a_p1cast01', 'a_p1voice1', 'a_p1media1', 'a_rawonly1', 'a_veronly1', 'a_oldver01', 'a_shared01', 'a_p2cast01', 'a_p2old001'])
    data.assets.set(id, { blob: 'x' });

  const r1 = await S.delProjects(['p1']);
  ok(!data.docs.has('p1') && !data.versions.has('p1'), 'purge deletes doc + versions');
  ok(data.docs.has('p2') && data.versions.has('p2'), 'other project untouched');
  for (const id of ['a_p1cast01', 'a_p1voice1', 'a_p1media1', 'a_rawonly1', 'a_veronly1', 'a_oldver01'])
    ok(!data.assets.has(id), 'sole-referenced asset deleted: ' + id);
  ok(data.assets.has('a_shared01'), 'asset shared with surviving project kept');
  ok(data.assets.has('a_p2cast01') && data.assets.has('a_p2old001'), 'surviving project assets kept');
  ok(r1.docs === 1 && r1.assets === 6, 'counts reported');

  // batch (empty-trash / expiry of several at once): shared asset now dies with its last owner
  data.docs.set('p3', { scenes: [{ music: { assetId: 'a_shared01' }, lines: [{ audioId: 'a_p3voice1' }] }] });
  data.assets.set('a_p3voice1', { blob: 'x' });
  const r2 = await S.delProjects(['p2', 'p3', 'missing', 'p2']);
  ok(!data.docs.has('p2') && !data.docs.has('p3') && !data.versions.has('p2'), 'batch deletes all docs/versions');
  ok(!data.assets.has('a_shared01') && !data.assets.has('a_p2cast01') && !data.assets.has('a_p2old001') && !data.assets.has('a_p3voice1'),
    'batch deletes assets shared only among deleted projects');
  ok(r2.docs === 3, 'duplicate ids de-duped');
  ok((await S.delProjects([])).assets === 0 && (await S.delDoc('nope')).docs === 1, 'empty/missing ids are safe no-ops');

  console.log(`✅ trash-purge.test.js: ${n} जाँच पास`);
})().catch(e => { console.error(e); process.exit(1); });
