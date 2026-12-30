// Local-first storage. Everything lives in IndexedDB on this device; every change is also queued in an
// outbox that cloud.js empties into Firestore when you are signed in and online.
export const DEL = { __del: 1 };
export const isDel = v => !!v && typeof v === 'object' && v.__del === 1;
export const S = { main: {}, days: {}, meta: {} };
const listeners = new Set();
export const onChange = f => listeners.add(f);
const tell = why => listeners.forEach(f => f(why));

let db = null, mem = false;
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = (stores, mode, fn) => new Promise((ok, no) => { const t = db.transaction(stores, mode); let out; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error); out = fn(t); });
export const saveState = { failed: false, memory: () => mem };

function open() {
  return new Promise((ok, no) => {
    if (!('indexedDB' in globalThis)) return no(new Error('no storage'));
    const r = indexedDB.open('halfstep', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('outbox', { keyPath: 'id', autoIncrement: true }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
export const chan = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('halfstep') : null;
if (chan) chan.onmessage = async e => { if (e.data && e.data.reload && db) { await loadAll(); tell('tab'); } };
const shout = () => chan && chan.postMessage({ reload: 1 });

async function loadAll() {
  const st = db.transaction('docs').objectStore('docs'), [keys, docs] = await Promise.all([req(st.getAllKeys()), req(st.getAll())]);
  S.main = {}; S.days = {}; S.meta = {};
  keys.forEach((k, i) => { if (k === 'main') S.main = docs[i]; else if (k === 'meta') S.meta = docs[i]; else if (k.startsWith('days/')) S.days[k.slice(5)] = docs[i]; });
}
export async function start() {
  try { db = await open(); await loadAll(); } catch (e) { mem = true; }
}

// ---------- field paths ----------
export function setPath(o, path, v) {
  const p = path.split('.'); let x = o;
  for (let i = 0; i < p.length - 1; i++) { if (!x[p[i]] || typeof x[p[i]] !== 'object') x[p[i]] = {}; x = x[p[i]]; }
  if (isDel(v)) delete x[p[p.length - 1]]; else x[p[p.length - 1]] = v;
}
export const applyFields = (doc, fields) => { for (const k in fields) setPath(doc, k, structuredClone(fields[k])); return doc; };
export const getDoc = key => key === 'main' ? S.main : (S.days[key.slice(5)] || {});
const putLocal = (key, doc) => { if (key === 'main') S.main = doc; else S.days[key.slice(5)] = doc; };

/** Change some fields of 'main' or 'days/2026-12-28'. Shown at once, saved here, then synced. */
export async function patch(key, fields, quiet) {
  const doc = applyFields(structuredClone(getDoc(key)), fields); putLocal(key, doc);
  if (!quiet) tell('edit');
  if (mem) return;
  try {
    await tx(['docs', 'outbox'], 'readwrite', t => { t.objectStore('docs').put(doc, key); t.objectStore('outbox').add({ key, fields, t: Date.now() }); });
    if (saveState.failed) { saveState.failed = false; tell('edit'); }
    shout(); tell('queued');
  } catch (e) { saveState.failed = true; tell('edit'); }
}
export const day = (d, fields) => patch('days/' + d, fields);
export const main = fields => patch('main', fields);

// ---------- for cloud.js ----------
export const outbox = () => mem ? Promise.resolve([]) : req(db.transaction('outbox').objectStore('outbox').getAll());
export const outboxDrop = ids => mem ? Promise.resolve() : tx(['outbox'], 'readwrite', t => ids.forEach(i => t.objectStore('outbox').delete(i)));
export async function setMeta(fields) { S.meta = Object.assign({}, S.meta, fields); if (!mem) await tx(['docs'], 'readwrite', t => { t.objectStore('docs').put(S.meta, 'meta'); }); }
// Cloud updates and wipes run strictly one after another, so an older update can never land on top of a wipe.
let line = Promise.resolve();
const inLine = f => { const r = line.then(f); line = r.catch(() => {}); return r; };
/** Documents that arrived from the cloud: they replace the local copy, then changes still waiting here go back on top. */
export const fromCloud = (list, meta, still) => inLine(async () => {
  if (still && !still()) return;
  const wait = await outbox(), put = [];
  list.forEach(([key, doc]) => { wait.filter(o => o.key === key).forEach(o => applyFields(doc, o.fields)); putLocal(key, doc); put.push([key, doc]); });
  if (meta) S.meta = Object.assign({}, S.meta, meta);
  if (!mem) await tx(['docs'], 'readwrite', t => { const s = t.objectStore('docs'); put.forEach(([k, d]) => s.put(d, k)); if (meta) s.put(S.meta, 'meta'); });
  if (list.length) { shout(); tell('cloud'); }
});
/** Empty this device. The theme and the Firebase connection stay unless all = true. */
export const wipeLocal = (keepMeta = {}) => inLine(async () => {
  S.main = {}; S.days = {}; S.meta = keepMeta;
  if (!mem) await tx(['docs', 'outbox'], 'readwrite', t => { t.objectStore('docs').clear(); t.objectStore('outbox').clear(); t.objectStore('docs').put(keepMeta, 'meta'); });
  shout(); tell('wipe');
});

// ---------- backup ----------
const MAPS = ['food', 'walks', 'workouts', 'steps', 'foods', 'usuals', 'notes', 'seen', 'oil', 'meas', 'reminders', 'chat', 'menu', 'labs'];
/** A whole document as patch fields: maps go entry by entry, so merging never drops something on the other side. */
export function asFields(doc, have) {
  const out = {};
  for (const k in doc) {
    if (k === '_u') continue;
    if (MAPS.includes(k) && doc[k] && typeof doc[k] === 'object') { for (const id in doc[k]) if (!have || !have[k] || have[k][id] === undefined) out[k + '.' + id] = doc[k][id]; }
    else if (!have || have[k] === undefined) out[k] = doc[k];
  }
  return out;
}
export const backup = () => ({ app: 'halfstep', v: 1, at: new Date().toISOString(), main: S.main, days: S.days });
export async function restore(b) {
  if (!b || b.app !== 'halfstep' || typeof b.days !== 'object' || typeof b.main !== 'object') throw new Error('This is not a Halfstep backup file.');
  const good = Object.keys(b.days).filter(d => /^\d{4}-\d\d-\d\d$/.test(d) && b.days[d] && typeof b.days[d] === 'object');
  await patch('main', asFields(b.main), true);
  for (const d of good) { const f = asFields(b.days[d]); if (Object.keys(f).length) await patch('days/' + d, f, true); }
  tell('edit'); return good.length;
}
