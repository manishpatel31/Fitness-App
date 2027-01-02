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
const once = (stores, mode, fn) => new Promise((ok, no) => { const t = db.transaction(stores, mode); let out; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error('not saved')); out = fn(t); });
/** The phone may close the storage while the app sleeps. Then it is opened again, once, before giving up. */
const tx = async (...a) => { try { if (!db) db = await open(); return await once(...a); } catch (e) { if (!/InvalidState|closing|closed/i.test(e.name + e.message)) throw e; db = await open(); return once(...a); } };
export const saveState = { failed: false, memory: () => mem };

// ---------- changes the phone refused to save (storage full, private window) ----------
// They wait here, in order, with a second copy in the small storage. They still go to the cloud, and are saved as soon as the phone allows it.
let waiting = [], wn = 0, againT = 0;
const spare = { get() { try { const v = JSON.parse(localStorage.getItem('halfstep.unsaved') || '[]'); return Array.isArray(v) ? v.filter(o => o && o.key && o.fields) : []; } catch (e) { return []; } }, set() { try { waiting.length ? localStorage.setItem('halfstep.unsaved', JSON.stringify(waiting)) : localStorage.removeItem('halfstep.unsaved'); } catch (e) {} } };
const hold = o => { waiting.push({ id: 'm' + Date.now().toString(36) + (++wn), ...o }); spare.set(); };
export const unsaved = () => waiting.length;

function open() {
  return new Promise((ok, no) => {
    if (!('indexedDB' in globalThis)) return no(new Error('no storage'));
    const r = indexedDB.open('halfstep', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('outbox', { keyPath: 'id', autoIncrement: true }); };
    r.onsuccess = () => { const d = r.result; d.onclose = () => { if (db === d) db = null; }; d.onversionchange = () => { d.close(); if (db === d) db = null; }; ok(d); }; r.onerror = () => no(r.error);
  });
}
export const chan = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('halfstep') : null;
if (chan) chan.onmessage = async e => { if (e.data && e.data.reload && db) { await loadAll(); tell('tab'); } };
const shout = () => chan && chan.postMessage({ reload: 1 });

async function loadAll() {
  const st = db.transaction('docs').objectStore('docs'), [keys, docs] = await Promise.all([req(st.getAllKeys()), req(st.getAll())]);
  S.main = {}; S.days = {}; S.meta = {};
  keys.forEach((k, i) => { if (k === 'main') S.main = docs[i]; else if (k === 'meta') S.meta = docs[i]; else if (k.startsWith('days/')) S.days[k.slice(5)] = docs[i]; });
  waiting.forEach(o => putLocal(o.key, applyFields(getDoc(o.key), o.fields)));
}
export async function start() {
  waiting = spare.get();
  try { db = await open(); await loadAll(); } catch (e) { mem = true; waiting.forEach(o => putLocal(o.key, applyFields(getDoc(o.key), o.fields))); }
  if (waiting.length && !mem) tryAgain();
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
  const one = { key, fields, t: Date.now() }, as = S.meta.aside; if (as && as.length) { const left = as.filter(o => !(o.key === key && Object.keys(o.fields).some(p => p in fields))); if (left.length !== as.length) setMeta({ aside: left }).catch(() => {}); }
  if (mem) { hold(one); tell('queued'); return; }
  try { await keep([one], new Map([[key, doc]])); shout(); tell('queued'); }
  catch (e) { hold(one); const first = !saveState.failed; saveState.failed = true; if (first) tell('edit'); tell('queued'); later(); }
}
/** Saves changes together with everything that waited before them, in the order they were made. */
async function keep(list, docs = new Map()) {
  const old = waiting.splice(0);
  try {
    await tx(['docs', 'outbox'], 'readwrite', t => { const s = t.objectStore('docs'), o = t.objectStore('outbox'); old.forEach(w => { if (!docs.has(w.key)) docs.set(w.key, getDoc(w.key)); }); docs.forEach((d, k) => s.put(d, k)); old.forEach(({ id, ...w }) => o.add({ ...w, m: id })); list.forEach(w => o.add(w)); });
    if (old.length) spare.set(); if (saveState.failed) { saveState.failed = false; tell('edit'); }
  } catch (e) { waiting.unshift(...old); throw e; }
}
const later = () => { clearTimeout(againT); againT = setTimeout(tryAgain, 15000); };
async function tryAgain() { if (mem || !waiting.length) return; try { await keep([]); shout(); tell('queued'); } catch (e) { saveState.failed = true; later(); } }
export const day = (d, fields) => patch('days/' + d, fields);
export const main = fields => patch('main', fields);

// ---------- for cloud.js ----------
export async function outbox() {
  let rows = []; if (!mem) try { rows = (await tx(['outbox'], 'readonly', t => t.objectStore('outbox').getAll())).result; } catch (e) { if (!waiting.length) throw e; }
  return [...rows, ...waiting];
}
export async function outboxDrop(ids) {
  const late = new Set(ids.filter(i => typeof i === 'string')), n = waiting.length; if (late.size) { waiting = waiting.filter(o => !late.has(o.id)); if (waiting.length !== n) spare.set(); }
  // a change can move from the waiting list into the storage while it is on its way: then its row carries the old name
  if (!mem) await tx(['outbox'], 'readwrite', t => { const s = t.objectStore('outbox'); ids.forEach(i => { if (typeof i === 'number') s.delete(i); }); if (late.size) { const r = s.getAll(); r.onsuccess = () => r.result.forEach(o => { if (o.m && late.has(o.m)) s.delete(o.id); }); } }).catch(e => { if (!late.size) throw e; });
}
export async function setMeta(fields) { S.meta = Object.assign({}, S.meta, fields); if (!mem) await tx(['docs'], 'readwrite', t => { t.objectStore('docs').put(S.meta, 'meta'); }); }
/** One change the cloud will never take (too big, broken): it stays on this device and no longer blocks the others. */
export async function putAside(o) { await setMeta({ aside: [...(S.meta.aside || []), { key: o.key, fields: o.fields, t: o.t }].slice(-50) }); await outboxDrop([o.id]); }
// Cloud updates and wipes run strictly one after another, so an older update can never land on top of a wipe.
let line = Promise.resolve();
const inLine = f => { const r = line.then(f); line = r.catch(() => {}); return r; };
/** Documents that arrived from the cloud: they replace the local copy, then changes still waiting here go back on top. */
export const fromCloud = (list, meta, still) => inLine(async () => {
  if (still && !still()) return;
  const wait = [...(S.meta.aside || []), ...await outbox()], put = [];
  list.forEach(([key, doc]) => { wait.filter(o => o.key === key).forEach(o => applyFields(doc, o.fields)); putLocal(key, doc); put.push([key, doc]); });
  if (meta) S.meta = Object.assign({}, S.meta, meta);
  if (!mem) await tx(['docs'], 'readwrite', t => { const s = t.objectStore('docs'); put.forEach(([k, d]) => s.put(d, k)); if (meta) s.put(S.meta, 'meta'); }).catch(() => { saveState.failed = true; });
  if (list.length) { shout(); tell('cloud'); }
});
/** Empty this device. The theme and the Firebase connection stay unless all = true. */
export const wipeLocal = (keepMeta = {}) => inLine(async () => {
  S.main = {}; S.days = {}; S.meta = keepMeta; waiting = []; spare.set();
  if (!mem) await tx(['docs', 'outbox'], 'readwrite', t => { t.objectStore('docs').clear(); t.objectStore('outbox').clear(); t.objectStore('docs').put(keepMeta, 'meta'); });
  shout(); tell('wipe');
});

// ---------- backup ----------
export const MAPS = ['food', 'walks', 'workouts', 'steps', 'foods', 'usuals', 'notes', 'seen', 'oil', 'meas', 'reminders', 'chat', 'menu', 'labs', 'holds', 'hab', 'habits', 'guess', 'ways', 'slp', 'kit'];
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
