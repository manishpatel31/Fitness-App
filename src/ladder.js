// Four ladders of strength: the same move each time, counted, and one rung up when it has become easy. Pure.
import { moveById, allowed, repsIn, clampLevel } from './moves.js'; import { dayGap } from './plan.js';
export const LADDERS = [
  { id: 'push', n: 'Push', g: 'push', why: 'Chest, arms and shoulders', rungs: ['wallpush', 'chairpush', 'kneepush', 'pushup'] },
  { id: 'legs', n: 'Legs', g: 'legs', why: 'Stairs, and the most muscle', rungs: ['sitstand', 'squat', 'lunge', 'splitsquat'] },
  { id: 'back', n: 'Back', g: 'back', why: 'Against the office chair', rungs: ['row', 'row2', 'row3'] },
  { id: 'core', n: 'Middle', g: 'core', why: 'Holds the lower back', rungs: ['heelslide', 'deadbug', 'taps'] },
];
export const STEADY = 2, WAIT = 14;   // good days before the next rung is offered, days until it asks again
/** The rungs he may stand on, after injuries and illnesses. */
export const open = (L, who) => L.rungs.filter(id => moveById[id] && allowed(moveById[id], who));
/** Where he stands: his own choice, or a start that suits the level. */
export function rung(L, lad, who, lvl = 1) { const o = open(L, who); if (!o.length) return null; const own = (lad || {})[L.id], start = Math.min(o.length - 1, Math.max(0, Math.floor((clampLevel(lvl, who) - 1) / 2))); return o.includes(own) ? own : o[start]; }
/** The count that means "easy now", for s seconds of work: a little more than the pace of the drawing, at most 15. */
export const goal = (id, s) => { const m = moveById[id], r = repsIn(m, s || 35); return Math.min(15, Math.max(m.sides ? 5 : 8, r + 1)); };
/** Puts his rungs into a plan: in each body part the first move of the day becomes his rung, in every round. */
export function climb(pl, lad, who, lvl) {
  if (pl.easy) return pl; const swap = {}, used = new Set(pl.steps.filter(s => s.part === 'main').map(s => s.id));
  LADDERS.forEach(L => { const to = rung(L, lad, who, lvl); if (!to || used.has(to)) return; const s = pl.steps.find(x => x.part === 'main' && moveById[x.id].g === L.g && !swap[x.id]); if (s) { swap[s.id] = to; used.add(to); } });
  return Object.keys(swap).length ? { ...pl, steps: pl.steps.map(s => s.part === 'main' && swap[s.id] ? { ...s, id: swap[s.id] } : s) } : pl;
}
export const ladderOf = id => LADDERS.find(L => L.rungs.includes(id)) || null;
/** Every day on which a move was counted: [{ d, n: [reps], s }]. */
export const counts = (days, id) => Object.keys(days).sort().flatMap(d => Object.values(days[d].workouts || {}).filter(w => w && w.reps && w.reps[id] && (w.reps[id].n || []).length).map(w => ({ d, n: w.reps[id].n, s: w.reps[id].s })));
/** Good: two sets (or the only one) reached the goal. */
export const good = c => { const g = goal(c.id, c.s), n = c.n.filter(x => x >= g).length; return n >= Math.min(2, c.n.length); };
/**
 * -> { id, i, of, next, list, n: good days on this rung, offer } for one ladder, or null when nothing of it suits him.
 * offer only after good days on two different dates, and not again for two weeks when he said no.
 */
export function state(L, lad, who, lvl, days, now) {
  const o = open(L, who), id = rung(L, lad, who, lvl); if (!id) return null; const i = o.indexOf(id), at = ((lad || {}).at || {})[L.id] || '', no = ((lad || {}).no || {})[L.id], list = counts(days, id), ds = new Set(list.filter(c => c.d >= at && good({ ...c, id })).map(c => c.d));
  return { L, id, i, of: o.length, rungs: o, next: o[i + 1] || null, list, n: Math.min(STEADY, ds.size), offer: !!o[i + 1] && ds.size >= STEADY && !(no && dayGap(no, now) < WAIT) };
}
