// The time machine: where the present pace leads, as a range. Pure, so the tests can call it.
// It never goes faster than the plan allows for food, never under the goal, and it slows down near the goal like the plan does.
import * as P from './plan.js'; import { pace } from './measure.js'; import { strideKm } from './route.js'; import { ends } from './body.js';

export const WHAT = { steps: 2000, roti: 120 };   // more steps a day, and one roti (without the safety extra: here it must not promise too much)
const CAP = P.LIMITS.maxLossShare;                // of body weight a week, all together
/** The most the plan would ever take from food in a day, at this weight. */
const foodMost = (p, kg, t) => Math.min(P.LIMITS.maxDeficit, t.burn * P.LIMITS.maxDeficitShare, kg * CAP * 7700 / 7, Math.max(0, t.burn - P.LIMITS.minKcal[p.sex === 'm' ? 'm' : 'f']));

/**
 * p profile, kg now, ws weigh-ins, now date, reps scale reports, what { steps, roti } on or off.
 * -> { from: 'own'|'plan', n, hold, weeks: [{ lo, hi, fl, fh }], goal, reach: { a, b }|null, room: roti still possible, fatN, days } or null when there is nothing to lose
 */
export function future(p, kg, ws, now, reps = [], what = {}) {
  const t0 = P.plan(p, kg); if (t0.mode !== 'lose' || !(t0.perWeek > 0)) return null; const own = pace(ws, now), wk = own ? own.rate * 7 : 0, hold = !!own && wk < .05;
  // how much of the plan really happens: 1 = all of it
  let r = own ? [Math.max(0, (own.rate - own.give) * 7 / t0.perWeek), (own.rate + own.give) * 7 / t0.perWeek] : [.55, 1.1]; if (hold) r = [0, Math.min(.35, Math.max(0, r[1]))];
  const stepK = kg0 => what.steps ? WHAT.steps * strideKm(p.cm) * .45 * kg0 : 0, goal = t0.goal; let room = false;
  const run = (share, sure) => { const w = [kg]; let v = kg, day = -1; for (let i = 1; i <= 104; i++) {
    const t = P.plan(p, v), most = foodMost(p, v, t), food = Math.min(Math.max(most, 0), share * t.deficit); let more = what.roti ? Math.min(WHAT.roti, Math.max(0, most - food)) : 0; if (i === 1 && most - share * t.deficit >= 40) room = true;
    if (v <= goal + .05) { w.push(goal); continue; } const near = v - goal < 2 ? .6 : 1, loss = Math.min(v * CAP, (food + (more + stepK(v)) * sure * near) * 7 / 7700), next = Math.max(goal, v - loss);
    if (next <= goal + .05 && day < 0) day = Math.round((i - 1 + (loss > 0 ? (v - goal) / loss : 1)) * 7); w.push(v = next); } return { w, day }; };
  const slow = run(Math.min(r[0], .85), .5), fast = run(Math.min(r[1], 1.6), .9);   // the body gives back a part of what is burnt extra, so even the fast side does not count all of it
  // fat: from the scale reports. With three or more over three weeks their own share counts, before that a usual one.
  const last = reps[reps.length - 1], F = ends(reps, 'fatKg'), W = ends(reps, 'kg'), good = F && W && reps.length > 2 && F.days >= 21 && W.diff <= -1, sh = good ? Math.max(.6, Math.min(.95, F.diff / W.diff)) : .75, give = good ? .08 : .15, ok = last && last.v.fatKg && P.dayGap(last.d, now) <= 45;
  const f0 = ok ? kg * last.v.fatKg / last.v.kg : 0, fat = (w, s) => Math.max(5, (f0 - (kg - w) * s) / w * 100), max = Math.min(104, Math.max(20, slow.day > 0 ? Math.ceil(slow.day / 7) + 3 : fast.day > 0 ? Math.ceil(fast.day / 7) + 16 : 40));
  const weeks = Array.from({ length: max + 1 }, (_, i) => ({ lo: Math.min(slow.w[i], fast.w[i]), hi: Math.max(slow.w[i], fast.w[i]), ...(ok ? { fl: Math.min(fat(fast.w[i], sh + give), fat(slow.w[i], sh)), fh: Math.max(fat(slow.w[i], sh - give), fat(fast.w[i], sh)) } : {}) }));
  return { from: own ? 'own' : 'plan', n: own ? own.n : ws.filter(x => P.dayGap(x.d, now) <= 42).length, hold, weeks, goal, room, fatN: ok ? reps.length : 0, rough: ok && !good, reach: fast.day > 0 ? { a: P.addDays(now, fast.day), b: slow.day > 0 ? P.addDays(now, slow.day) : '', da: fast.day, db: slow.day > 0 ? slow.day : 0 } : null };
}
/** The values on any day between two weeks. */
export function on(f, day) { const x = Math.max(0, Math.min(f.weeks.length - 1, day / 7)), i = Math.floor(x), a = f.weeks[i], b = f.weeks[Math.min(i + 1, f.weeks.length - 1)], m = k => a[k] === undefined ? undefined : a[k] + (b[k] - a[k]) * (x - i); return { lo: m('lo'), hi: m('hi'), fl: m('fl'), fh: m('fh') }; }
