// The story behind "My journey": which moments are worth telling, in which order. Pure, so the tests can call it.
// Everything comes from days that are already saved. It never scolds: a gain, a gap or a slow week is not told as a failure.
import { vals, foodOf, hasLog, stepsOf, didWorkout, wonSmall, weights, trend, dayGap, addDays, tooFast } from './plan.js';
import { STOPS, END, journey, strideKm, pace, daysTo } from './route.js'; import { shelf } from './shelf.js';
const f0 = n => Math.round(n).toLocaleString('en-IN'), f1 = n => (Math.round(n * 10) / 10).toLocaleString('en-IN', { maximumFractionDigits: 1 }), many = (n, w) => `${f0(n)} ${w}${Math.round(n) === 1 ? '' : 's'}`;
/** A distance people can picture. */
export const farText = km => km < 1 ? `${f0(Math.round(km * 20) * 50)} m` : km < 10 ? `${f1(km)} km` : `${f0(km)} km`;
const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40), low = s => s ? s[0].toLowerCase() + s.slice(1) : s;

/** Longest row of days that were all logged, without the free rest days: { n, d: its last day }. */
export function longRun(list) { let best = { n: 0, d: '' }, n = 0; list.forEach((d, i) => { n = i && dayGap(list[i - 1], d) === 1 ? n + 1 : 1; if (n > best.n) best = { n, d }; }); return best; }

/**
 * All moments with a weight that says how much they matter. o: { cm, noK, lose, startKg, stepGoal, picOf }.
 * -> [{ id, d, w, p: name of a picture, t: title, say: sentence }]
 */
export function moments(days, main, now, o) {
  const ds = Object.keys(days).filter(d => d <= now).sort(), logged = ds.filter(d => hasLog(days[d])), l = [], add = (id, d, w, p, t, say, x = {}) => d && l.push({ id, d, w, p, t, say, ...x }), pic = o.picOf || (() => 'plate'); if (!logged.length) return l;
  const first = logged[0], eaten = foodOf(days[first]).sort((a, b) => (a.t || 0) - (b.t || 0))[0]; add('first', first, 100, eaten ? pic(eaten) : 'star', 'Day one', eaten ? `The first thing you wrote down was ${low(clean(eaten.n))}. Starting is the hardest part, and you did it.` : 'You opened the notebook and started. That is the hardest part, and you did it.');
  // days with steps
  const st = ds.map(d => ({ d, v: stepsOf(days[d]).v })).filter(x => x.v > 0), top = st.reduce((a, b) => b.v > a.v ? b : a, { v: 0 }), hit = st.find(x => x.v >= o.stepGoal); if (st.length > 2 && top.v >= 2000) add('best', top.d, 80, 'shoe', `${f0(top.v)} steps in one day`, `That was about ${farText(top.v * strideKm(o.cm))} on foot. No day had more.`);
  if (hit && hit.d !== top.d) add('stepgoal', hit.d, 55, 'target', 'Your first step goal', `${f0(hit.v)} steps. The goal was ${f0(o.stepGoal)}, and you walked past it.`);
  // showing up
  const run = longRun(logged); if (run.n >= 3) add('run', run.d, 70, 'fire', `${run.n} days in a row`, run.n >= 14 ? 'Two weeks and more without a gap. This is a habit now.' : 'One after the other, all logged. This is how habits are made.');
  const gap = logged.map((d, i) => i ? { d, n: dayGap(logged[i - 1], d) - 1 } : { n: 0 }).filter(x => x.n >= 4).pop(); if (gap) add('back', gap.d, 78, 'star', 'You came back', `After ${gap.n} quiet days you opened the app again. That is worth more than a perfect week.`);
  const win = logged.find(d => wonSmall(days[d])); if (win) add('win', win, 40, 'star', 'Your first half step', 'One tiny thing, done. The big road is made of these.');
  const wk = logged.find(d => didWorkout(days[d])); if (wk) { const w = vals(days[wk].workouts).filter(Boolean)[0]; add('work', wk, 62, 'biceps', 'Your first workout', `${w.min ? many(w.min, 'minute') + '. ' : ''}Your muscles got the message: stay.`); }
  // food: an old friend, not a mistake
  const n = {}; for (const d of logged) for (const f of foodOf(days[d])) { const k = f.fid || clean(f.n); (n[k] = n[k] || { n: 0, f, d }).n++; if (n[k].n === 3) n[k].d = d; } const fav = vals(n).filter(x => x.n >= 4).sort((a, b) => b.n - a.n)[0]; if (fav) add('fav', fav.d, 45, pic(fav.f), 'An old friend', `${clean(fav.f.n)}, ${many(fav.n, 'time')} so far. No food in your notebook shows up more often.`);
  const wet = logged.find(d => (days[d].water || 0) >= 8); if (wet) add('water', wet, 25, 'water', 'Eight glasses', 'The first day with eight glasses of water.');
  // reports
  const lab = vals(main.labs).filter(r => r && r.d && r.d <= now && r.v).sort((a, b) => a.d < b.d ? -1 : 1)[0]; if (lab) add('lab', lab.d, 72, 'tube', 'You looked inside', `Your first lab report, ${many(Object.keys(lab.v).length, 'value')}. You know your numbers now, most people do not.`);
  const sc = ds.find(d => days[d].scale && days[d].scale.v); if (sc && !o.noK) add('scale', sc, 50, 'scale', 'More than one number', 'Your first full scale report. Fat, muscle, water and bone each got their own line.');
  // weight, only when it goes the right way and not too fast
  if (o.lose && !o.noK && !tooFast(days, now)) {
    const t = trend(weights(days)), min = t.reduce((a, b) => b.avg < a.avg ? b : a, { avg: 1e9 }), down = o.startKg - min.avg; if (t.length > 2 && down >= .3) add('low', min.d, 82, 'scale', `${f1(min.avg)} kg, your lowest yet`, `${f1(down)} kg less than on day one, by your 7-day average.`);
    const on = shelf(days, o.startKg).on, x = on[on.length - 1]; if (x) add('shelf', x.d, 66, '', `You put down ${x.n}`, `You are ${f1(x.kg)} kg lighter. That is as much as ${x.n}, and you no longer carry it.`, { thing: x.id });
  }
  return l;
}

/**
 * The whole film as a list of stops. -> { stops, km, steps, n, days, next, first }
 * type: start, moment, place (reached), here, sum, ahead, goal. km: where it stands on the road.
 */
export function tale(days, main, now, o) {
  const j = journey(days, now, o.cm), s = strideKm(o.cm), ds = Object.keys(days).filter(d => d <= now).sort(), at = {}; let sum = 0; for (const d of ds) at[d] = (sum += stepsOf(days[d]).v * s);
  const list = moments(days, main, now, o), top = list.slice().sort((a, b) => b.w - a.w || (a.d < b.d ? -1 : 1)).slice(0, o.max || 9), first = list.length ? list[0].d : '', n = first ? dayGap(first, now) + 1 : 0, done = j.steps ? j.n : 1;
  const walked = [...top.map(m => ({ type: 'moment', ...m, km: at[m.d] || 0 })), ...STOPS.slice(1, done).filter(p => p.id !== 'nainital').map(p => ({ type: 'place', id: p.id, d: j.at[p.id], km: p.km }))].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.km - b.km || (b.w || 0) - (a.w || 0));
  const me = Math.min(j.km, END); let k = 0; for (const x of walked) { k = Math.min(me, Math.max(k, x.km)); x.km = k; }   // a moment never stands behind the one before it, nor past "You are here", and nobody walks into the lake
  const all = done === STOPS.length && j.steps > 0, stops = [{ type: 'start', id: 'golghar', km: 0 }, ...walked, { type: 'here', id: 'here', km: me }, ...(first ? [{ type: 'sum', id: 'sum', km: me }] : []), ...STOPS.slice(done).filter(p => p.id !== 'nainital').map(p => ({ type: 'ahead', id: p.id, km: p.km })), { type: 'goal', id: 'nainital', km: END, all }];
  return { stops, km: j.km, steps: j.steps, n, first, next: j.next, left: j.left, all, days: j.next ? daysTo(j.left, pace(days, now, o.stepGoal), o.cm) : 0, home: all ? null : addDays(now, daysTo(END - j.km, pace(days, now, o.stepGoal), o.cm)) };
}

/** Everything added up, each with something to picture it by. -> [[number, word, sentence, picture]] */
export function sums(days, now, o) {
  const l = Object.keys(days).filter(d => d <= now).map(d => days[d]), add = f => l.reduce((a, d) => a + (f(d) || 0), 0), steps = add(d => stepsOf(d).v), water = add(d => d.water), food = add(d => foodOf(d).length), min = add(d => vals(d.workouts).reduce((a, w) => a + ((w && w.min) || 0), 0)), logged = l.filter(hasLog).length, km = steps * strideKm(o.cm), out = [];
  if (steps) out.push([steps, 'steps', km >= 1.2 ? `Laid on top of each other, your kilometres would reach ${f1(km / 8.849)} times as high as Mount Everest.` : 'Every one of them moved you along this road.', 'shoe']);
  if (water >= 4) out.push([water, 'glasses of water', water >= 80 ? `About ${f0(water / 4)} litres. That fills ${many(Math.max(1, water / 80), 'big water can')} of 20 litres.` : `About ${f0(water / 4)} litres.`, 'water']);
  if (food) out.push([food, food === 1 ? 'dish written down' : 'dishes written down', 'Honest notes, that is all this needs.', 'dal']);
  if (min >= 5) out.push([min, 'minutes of workout', min >= 300 ? `As long as ${f0(min / 150)} Hindi films. All of it counts.` : 'All of it counts, also the short ones.', 'biceps']);
  if (logged) out.push([logged, logged === 1 ? 'day with you' : 'days with you', 'Not perfect days. Days you showed up.', 'fire']);
  return out.slice(0, 5);
}
