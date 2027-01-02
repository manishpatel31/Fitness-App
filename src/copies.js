// A copy of the whole diary every day, kept apart from the live data: on this device and, when signed in, in your own Firebase.
// Seven daily, eight weekly and twelve monthly places are written over in turn. The rules are pure; the page part is in safe.js.
import { dayGap, hasLog, vals, weights } from './plan.js';
import { asFields, DEL } from './store.js';

/** The three places that belong to a date. */
export function slots(d) {
  const no = dayGap('1970-01-05', d), week = Math.floor(no / 7);   // a Monday
  return ['d' + no % 7, 'w' + week % 8, 'm' + (+d.slice(5, 7) - 1)];
}
/** How many things are written down: dishes, walks, workouts, weights, reports and own dishes. */
export function count(main, days) {
  let n = 0; for (const d in days) { const x = days[d]; n += vals(x.food).filter(Boolean).length + vals(x.walks).filter(Boolean).length + vals(x.workouts).filter(Boolean).length + (x.weight ? 1 : 0) + (x.water ? 1 : 0); }
  return n + ['foods', 'usuals', 'labs'].reduce((a, k) => a + vals(main[k]).filter(Boolean).length, 0);
}
export const daysLogged = days => Object.keys(days).filter(d => hasLog(days[d])).length;
/** Many entries gone since the last copy, without anyone deleting the diary. */
export const looksLost = (n, last) => !!last && last.n >= 20 && n < last.n * 0.7;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Fields that turn one document back. exact: also take away what was not there; else only bring back what is missing. */
export function back(now = {}, then = {}, exact) {
  if (!exact) return asFields(then, now);
  const out = {}, all = asFields(then), cur = asFields(now);
  for (const k in all) if (!same(all[k], cur[k])) out[k] = all[k];
  for (const k in cur) if (!(k in all)) out[k] = DEL;
  return out;
}
/** All patches for the whole diary: [key, fields]. */
export function plan(now, then, exact) {
  const out = [], add = (key, a, b) => { const f = back(a, b, exact); if (Object.keys(f).length) out.push([key, f]); };
  add('main', now.main, then.main);
  new Set([...Object.keys(then.days), ...(exact ? Object.keys(now.days) : [])]).forEach(d => add('days/' + d, now.days[d] || {}, then.days[d] || {}));
  return out;
}
export const lastWeight = days => { const w = weights(days); return w.length ? w[w.length - 1] : null; };

// ---------- packing ----------
const through = async (bytes, S, kind) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new S(kind))).arrayBuffer());
export async function pack(o) { const b = new TextEncoder().encode(JSON.stringify(o)); return typeof CompressionStream === 'function' ? through(b, CompressionStream, 'gzip') : b; }
export async function unpack(z) { const b = z[0] === 0x1f && z[1] === 0x8b ? await through(z, DecompressionStream, 'gzip') : z; return JSON.parse(new TextDecoder().decode(b)); }

// ---------- the separate storage ----------
const open = () => new Promise((ok, no) => { const r = indexedDB.open('halfstep-copies', 1); r.onupgradeneeded = () => r.result.createObjectStore('c', { keyPath: 'slot' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function run(mode, f) { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction('c', mode), r = f(t.objectStore('c')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } }
export const put = list => run('readwrite', s => { list.forEach(c => s.put(c)); });
export const all = () => run('readonly', s => s.getAll());
export const clear = () => run('readwrite', s => s.clear());
