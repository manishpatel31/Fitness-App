// What this one body really burns in a day, learned from his own food and his own weight. Pure, so the tests can call it.
// The food numbers carry a 10% safety extra. That is fine here: the result is in the same numbers as the log, so the target fits what he writes down.
import * as P from './plan.js';
export const WANT = { full: 16, weigh: 8, span: 21, win: 28, skip: 14 }, CAP = .12, STEP = 100, WAIT = 14;
const mean = l => l.reduce((a, b) => a + b, 0) / l.length, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Straight line through the weigh-ins: kilos lost a day, and how unsure that is. */
export function slope(ws) {
  const x = ws.map(w => P.dayGap(ws[0].d, w.d)), mx = mean(x), my = mean(ws.map(w => w.v)); let sxy = 0, sxx = 0; x.forEach((v, i) => { sxy += (v - mx) * (ws[i].v - my); sxx += (v - mx) ** 2; }); if (!sxx) return { rate: 0, se: 1 };
  const b = sxy / sxx, sse = ws.reduce((a, w, i) => a + (w.v - my - b * (x[i] - mx)) ** 2, 0); return { rate: -b, se: Math.sqrt(sse / Math.max(1, ws.length - 2) / sxx) };
}
/**
 * p: profile, kg: his weight now. -> { state: 'off'|'learning'|'ready', full, weigh, span, share, formula, seen, burn, factor, rate, sure }
 * factor: what the formula has to be multiplied with. It mixes the formula and what was seen, by how sure each of them is, and never leaves it by more than 12%.
 */
export function learn(p, kg, days, now, holds) {
  const base = P.plan(p, kg); if (base.mode !== 'lose') return { state: 'off', why: base.why };
  const first = Object.keys(days).filter(d => d <= now && P.foodOf(days[d]).length).sort()[0]; if (!first) return { state: 'learning', full: 0, weigh: 0, span: 0 };
  const a = P.addDays(now, -WANT.win), b = P.addDays(first, WANT.skip), from = a > b ? a : b, list = []; for (let d = from; d < now; d = P.addDays(d, 1)) if (!P.holdOn(d, holds || null)) list.push(d);
  const full = list.filter(d => days[d] && P.fullDay(days[d]) && !days[d].big).map(d => P.totals(days[d]).k), ws = P.weights(days).filter(w => w.d >= from && w.d <= now && !P.holdOn(w.d, holds || null)), span = ws.length > 1 ? P.dayGap(ws[0].d, ws[ws.length - 1].d) : 0;
  const out = { state: 'learning', full: full.length, weigh: ws.length, span, share: list.length ? full.length / list.length : 0, wait: Math.max(0, P.dayGap(now, b)), formula: base.burn }; if (full.length < WANT.full || ws.length < WANT.weigh || span < WANT.span) return out;
  const { rate, se } = slope(ws), m = mean(full), sd = Math.sqrt(full.reduce((s, k) => s + (k - m) ** 2, 0) / (full.length - 1)), seen = m + 7700 * rate, f = base.burn;
  const ss = Math.hypot(7700 * se * 1.5, sd / Math.sqrt(full.length), m * .06), sf = f * .1, w = sf * sf / (sf * sf + ss * ss), burn = clamp(f + w * (seen - f), f * (1 - CAP), f * (1 + CAP));
  return { ...out, state: 'ready', rate, seen: Math.round(seen), burn: Math.round(burn), factor: burn / f, sure: w, mean: Math.round(m), perWeek: base.perWeek };
}
/**
 * A change of the target to offer: { kcal, was, factor, up } or { steps: true } when food is already at its lowest, or null.
 * At most 100 kcal at a time, at most once in two weeks, lower only with honest logs (80% full days) and only when the weight really moves slower than planned.
 */
export function offer(L, p, kg, now, s, opts = {}) {
  if (L.state !== 'ready' || opts.tooFast || opts.hold) return null; const cur = (s && s.f) || 1; if (s && [s.d, s.no].some(d => d && P.dayGap(d, now) < WAIT)) return null;
  const at = f => P.plan(p, kg, { bf: f }), t0 = at(cur), t1 = at(L.factor), floor = P.LIMITS.minKcal[p.sex === 'm' ? 'm' : 'f'], up = L.factor > cur, slow = L.rate * 7 < t0.perWeek * .6; if (Math.abs(L.factor - cur) * L.formula < 50) return null;
  if (!up && (L.share < .8 || !slow)) return null; if (!up && t0.kcal <= floor) return { steps: true };
  let f = L.factor; for (let i = 0; i < 40 && Math.abs(at(f).kcal - t0.kcal) > STEP; i++) f += (cur - f) * .1; const k = at(f).kcal; return k === t0.kcal || (k > t0.kcal) !== up ? null : { kcal: k, was: t0.kcal, factor: Math.round(f * 1000) / 1000, up };
}
/**
 * The scale stands still: what to look at first, in an honest order. -> { k, t, s } or null when it does not stand still.
 * k: 'logs' meals missing, 'body' fat leaves although the scale stands, 'steps' fewer steps, 'oil' oil in many meals, 'target' nothing else left.
 */
export function stuck(days, now, reps = []) {
  const from = P.addDays(now, -28), ws = P.weights(days).filter(w => w.d >= from && w.d <= now); if (ws.length < WANT.weigh || P.dayGap(ws[0].d, ws[ws.length - 1].d) < WANT.span || slope(ws).rate * 7 > .08) return null;
  const last = n => Array.from({ length: 14 }, (_, i) => P.addDays(now, -1 - i - n)), A = last(0), B = last(14), full = A.filter(d => days[d] && P.fullDay(days[d])).length;
  if (full < 11) return { k: 'logs', t: 'Some meals are missing', s: `${full} of the last 14 days had all three meals. What is not written down cannot be seen here. Start there, nothing else.` };
  const w = Object.keys(days).sort().filter(d => d >= P.addDays(now, -45) && ((days[d].meas || {}).waist || {}).v).map(d => days[d].meas.waist.v), dw = w.length > 1 ? P.r1(w[0] - w[w.length - 1]) : 0, fr = reps.filter(r => r.v && r.v.fatKg && r.d >= P.addDays(now, -45)), df = fr.length > 1 ? P.r1(fr[0].v.fatKg - fr[fr.length - 1].v.fatKg) : 0;
  if (dw >= 1 || df >= .4) return { k: 'body', t: 'The scale is not telling everything', s: dw >= 1 ? `Your waist is ${dw} cm smaller than a few weeks ago. Fat leaves while water and muscle hide it. Change nothing.` : `Your scale reports show ${df} kg less fat. Change nothing.` };
  const st = l => { const v = l.map(d => P.stepsOf(days[d]).v).filter(x => x > 0); return v.length >= 7 ? mean(v) : 0; }, a = st(A), b = st(B); if (a && b - a >= 800) return { k: 'steps', t: 'Fewer steps than before', s: `About ${(Math.round((b - a) / 100) * 100).toLocaleString('en-IN')} a day less than two weeks earlier. One short walk after a meal brings most of it back.` };
  let n = 0, oil = 0; A.forEach(d => ['b', 'l', 'd'].forEach(m => { const f = P.foodOf(days[d], m).filter(x => x.k0); if (f.length) { n++; if (((days[d] || {}).oil || {})[m] === 'more') oil++; } })); if (n >= 8 && oil / n >= .3) return { k: 'oil', t: 'Oil in many meals', s: `${oil} of ${n} cooked meals had more oil than normal. One spoon less in the pan is about 100 kcal nobody misses.` };
  return { k: 'target', t: 'A normal flat stretch', s: 'Meals are logged, steps are there. Two to four flat weeks are usual on the way down. If it stays, the target may move a little, and I will ask you first.' };
}
