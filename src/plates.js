// A plate that fits what is left today, made from plates he already ate. Pure.
import { addDays, dayGap, foodOf } from './plan.js'; import { FOODS, STARTERS, PIECE } from './foods.js';
/** The usual part of a day for each meal. */
export const SHARE = { b: .25, l: .35, s: .08, d: .32 }; const AFTER = { b: ['l', 's', 'd'], l: ['s', 'd'], s: ['d'], d: [] };
/** What this meal may hold: what is left, minus the meals still to come. Never less than a proper meal, also after a big day. */
export function room(m, day, target) {
  const eaten = Object.values((day && day.food) || {}).filter(f => f && f.m !== m).reduce((a, f) => a + f.k * f.q, 0), later = AFTER[m].filter(x => !foodOf(day, x).length).reduce((a, x) => a + SHARE[x] * target, 0);
  return Math.round(Math.max(SHARE[m] * target * .8, Math.min(SHARE[m] * target * 1.45, target - eaten - later)));
}
const key = its => its.map(i => i.id || i.n).sort().join('|'), sum = (its, f) => its.reduce((a, i) => a + (i[f] || 0) * i.q, 0);
/** His own plates for this meal from the last 60 days. fresh(item): the numbers of today for a dish. */
export function past(days, now, m, fresh = i => i) {
  const by = {}; for (let i = 1; i <= 60; i++) { const its = foodOf(days[addDays(now, -i)], m).filter(f => f.src !== 'quick' && f.fid && !f.guess); if (!its.length) continue; const items = its.map(f => fresh({ id: f.fid, n: f.n, u: f.u, q: f.q, k: f.k0 || f.k, p: f.p || 0, oil: !!f.k0, pic: f.pic })), k = key(items); by[k] ? by[k].n++ : by[k] = { items, n: 1, ago: i }; }
  return Object.values(by);
}
const CARB = /bread|rice/, groupOf = id => (FOODS.find(f => f.id === id) || {}).g || '', step = u => PIECE.test(u) ? 1 : .5;
const ADD = [['dahi', 'v'], ['egg', 'e'], ['roastedchana', 'v'], ['arhardal', 'v'], ['paneer', 'v']];
/** One small change that makes a plate fit: a little less of the roti or rice, or something with protein. */
function swap(pl, R, need, diet, fresh) {
  const over = pl.k - R, c = pl.items.filter(i => CARB.test(groupOf(i.id)) && i.q > step(i.u)).sort((a, b) => b.k * b.q - a.k * a.q)[0];
  if (over > 60 && c) { const q = Math.max(step(c.u), c.q - step(c.u) * Math.max(1, Math.min(2, Math.round(over / (c.k * step(c.u)))))); return { kind: 'less', id: c.id, n: c.n, from: c.q, to: q, items: pl.items.map(i => i === c ? { ...i, q } : i) }; }
  if (need - pl.p >= 8 && R - pl.k >= 60) { const ok = diet === 'v' ? 'v' : 'ev', a = ADD.map(([id, d]) => ok.includes(d) && !pl.items.some(i => i.id === id) && fresh({ ...FOODS.find(f => f.id === id), q: 1 })).find(f => f && f.k && f.k <= R - pl.k + 40); if (a) return { kind: 'more', id: a.id, n: a.n, p: a.p, items: [...pl.items, { id: a.id, n: a.n, u: a.u, q: 1, k: a.k, p: a.p, oil: !!a.oil }] }; }
  return null;
}
/**
 * Up to two plates for meal m: [{ items, k, p, n, ago, own, swap }], and the room they were made for.
 * protein: grams still missing today (0: it does not matter, for example with kidney disease). plain: numbers are hidden, so only habit and change count.
 */
export function ideas({ days, now, day, m, target, protein = 0, diet = 'n', fresh = i => i, plain = false }) {
  const R = room(m, day, target), need = Math.min(protein, SHARE[m] * 75), list = past(days, now, m, fresh).filter(p => sum(p.items, 'k') >= (m === 's' ? 40 : 180)).map(p => ({ ...p, own: true })), yes = diet === 'v' ? 'v' : diet === 'e' ? 've' : 'ven';
  if (list.length < 2) STARTERS.filter(s => s.m === m && yes.includes(s.diet)).forEach(s => list.push({ items: s.items.map(i => fresh({ ...pick(i.id), q: i.q })), n: 0, ago: 99, own: false }));
  const score = p => (plain ? 0 : Math.abs(p.k - R) / R * (p.k > R ? 1.3 : 1)) - (need ? .3 * Math.min(1, p.p / need) : 0) + (p.ago === 1 ? .35 : p.ago === 2 ? .12 : 0) - .05 * Math.log(1 + p.n) + (p.own ? 0 : .2);
  const all = list.map(p => ({ ...p, k: sum(p.items, 'k'), p: sum(p.items, 'p') })).map(p => ({ ...p, s: score(p) })).sort((a, b) => a.s - b.s), a = all[0]; if (!a) return { R, list: [] };
  const like = x => { const A = new Set(a.items.map(i => i.id)), n = x.items.filter(i => A.has(i.id)).length; return n / Math.max(x.items.length, A.size); }, b = all.slice(1).find(x => like(x) < .6) || all[1];
  return { R, list: [a, b].filter(Boolean).map(p => ({ ...p, swap: swap(p, plain ? 1e9 : R, plain ? 0 : need, diet, fresh) })) };
}
const pick = id => { const f = FOODS.find(x => x.id === id); return { id, n: f.n, u: f.u, k: f.k, p: f.p, oil: f.oil }; };

// ---------- his own katori ----------
export const KAT = { usual: 150, min: 105, max: 270 };
/** How many katoris fill a litre -> ml of one. */
export const katori = n => n > 0 ? Math.round(Math.max(KAT.min, Math.min(KAT.max, 1000 / n)) / 5) * 5 : 0;
/** A dish measured in katoris, in his own katori: a bigger one holds more of everything. His own dishes stay as he typed them. */
export function inKatori(f, ml) {
  if (!ml || !/katori/i.test(f.u || '') || f.g === 'mine') return f; const x = ml / KAT.usual; if (Math.abs(x - 1) < .04) return f;
  return { ...f, k: Math.ceil(f.k * x / 5 - 1e-9) * 5, p: Math.round((f.p || 0) * x * 2) / 2, u: f.u.replace(/(\d+)\s*(g|ml)\b/, (m, n, u) => `${Math.round(n * x / 5) * 5} ${u}`) };
}
