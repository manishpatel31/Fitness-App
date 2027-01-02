// Pure rules: no page, no storage. Everything here is covered by test/unit.test.mjs.

export const LIMITS = {
  minKcal: { m: 1500, f: 1200 },   // never aim lower than this
  maxDeficit: 500,                 // kcal a day
  maxDeficitShare: 0.20,           // of what the body burns
  maxLossShare: 0.0075,            // of body weight a week
  goalBmiMin: 20, healthyBmiMax: 22.9, underBmi: 18.5,   // Indian / Asian cut-offs
};
export const ACTIVITY = { desk: 1.3, light: 1.4, active: 1.55, heavy: 1.7 };
export const round50 = n => Math.round(n / 50) * 50;
export const bmi = (kg, cm) => kg / Math.pow(cm / 100, 2);
export const kgAt = (b, cm) => b * Math.pow(cm / 100, 2);
export const r1 = n => Math.round(n * 10) / 10;

/** Conditions that need a doctor's go-ahead before the app sets any calorie deficit. */
export const DOCTOR_FIRST = ['diabetes', 'heart', 'kidney', 'liver', 'bp'];
/** Conditions for which the app never sets a deficit. */
export const NO_DEFICIT = ['pregnant', 'eating'];
/** Conditions for which water should follow the doctor, not the app. */
export const WATER_DOCTOR = ['heart', 'kidney', 'liver'];

export function goalRange(cm) {
  return { min: Math.ceil(kgAt(LIMITS.goalBmiMin, cm) * 2) / 2, healthyMax: Math.floor(kgAt(LIMITS.healthyBmiMax, cm) * 2) / 2 };
}

/**
 * Daily target for a profile at the current (average) weight.
 * p: { age, sex:'m'|'f', cm, goalKg, activity, cond:[], doctorOk }
 * opts.bf: what his own weeks say about the formula, 1 is the formula itself (burn.js). opts.tooFast: the trend is falling faster than 1% a week, so ease off. opts.hold: a pause, so the target keeps the weight steady.
 */
export function plan(p, kg, opts = {}) {
  const cond = p.cond || [];
  const bmr = 10 * kg + 6.25 * p.cm - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const burn = bmr * (ACTIVITY[p.activity] || ACTIVITY.desk) * Math.max(.88, Math.min(1.12, opts.bf || p.bf || 1));
  const b = bmi(kg, p.cm), floor = LIMITS.minKcal[p.sex === 'm' ? 'm' : 'f'];
  const goal = Math.max(+p.goalKg || 0, goalRange(p.cm).min);
  let mode = 'lose', why = '';
  if (p.age < 18) { mode = 'keep'; why = 'age'; }
  else if (NO_DEFICIT.some(c => cond.includes(c))) { mode = 'keep'; why = cond.includes('pregnant') ? 'pregnant' : 'eating'; }
  else if (b < LIMITS.underBmi) { mode = 'keep'; why = 'under'; }
  else if (kg <= goal + 0.05) { mode = 'keep'; why = 'goal'; }
  else if (DOCTOR_FIRST.some(c => cond.includes(c)) && !p.doctorOk) { mode = 'keep'; why = 'doctor'; }
  if (mode === 'lose' && opts.hold) { mode = 'keep'; why = 'hold'; }
  let deficit = 0;
  if (mode === 'lose') {
    deficit = Math.min(LIMITS.maxDeficit, burn * LIMITS.maxDeficitShare, kg * LIMITS.maxLossShare * 7700 / 7);
    if (kg - goal < 2) deficit = Math.min(deficit, 250);      // land softly
    if (opts.tooFast) deficit = Math.max(0, deficit - 200);
  }
  let kcal = Math.ceil((burn - deficit) / 50) * 50;           // round up: never past the deficit limit
  if (kcal < floor) kcal = floor;
  deficit = Math.max(0, burn - kcal);
  const protein = cond.includes('kidney') ? 0 : Math.round(1.2 * Math.min(kg, Math.max(goal, kgAt(22, p.cm))) / 5) * 5;
  const perWeek = mode === 'lose' ? Math.round(deficit * 7 / 7700 * 100) / 100 : 0;
  return { mode, why, kcal, lo: Math.max(floor, kcal - 100), hi: kcal + 100, protein, burn: Math.round(burn), deficit: Math.round(deficit), perWeek, goal,
    weeks: perWeek > 0 ? Math.ceil((kg - goal) / perWeek) : 0, bmi: r1(b), milestone: milestone(p.startKg || kg, goal) };
}
/** First milestone is 5% of the starting weight, or the goal when that is nearer. */
export function milestone(startKg, goalKg) { return r1(Math.max(startKg * 0.95, goalKg)); }

// ---------- dates ("2026-12-28") ----------
/** The app's day ends at 3 am, so a late dinner still lands on the right day. */
export function today(now = new Date()) { const d = new Date(now.getTime() - 3 * 3600e3); return iso(d); }
export const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
/** Days since 1970 for a date, remembered: the charts and averages ask for the same few hundred dates over and over. */
const dayNos = new Map(), dayNo = s => { let n = dayNos.get(s); if (n === undefined) { const [y, m, d] = s.split('-').map(Number); n = Math.round(Date.UTC(y, m - 1, d) / 864e5); if (dayNos.size > 5000) dayNos.clear(); dayNos.set(s, n); } return n; };
export const addDays = (s, n) => new Date((dayNo(s) + n) * 864e5).toISOString().slice(0, 10);
export const dayGap = (a, b) => dayNo(b) - dayNo(a);

// ---------- one day ----------
export const MEALS = ['b', 'l', 's', 'd'];
export const vals = o => o ? Object.values(o) : [];
export function foodOf(day, slot) { return vals(day && day.food).filter(f => f && (!slot || f.m === slot)); }
export const kcalOf = f => (f.k || 0) * (f.q || 0);
export function totals(day) {
  let k = 0, p = 0; foodOf(day).forEach(f => { k += kcalOf(f); p += (f.p || 0) * (f.q || 0); });
  return { k: Math.round(k), p: Math.round(p) };
}
/** Health Connect wins when it has data. Otherwise: the typed total plus any walks added after it. */
export function stepsOf(day) {
  const s = (day && day.steps) || {};
  if (s.healthconnect && s.healthconnect.v >= 0) return { v: s.healthconnect.v, src: 'healthconnect' };
  const m = s.manual, walks = vals(day && day.walks).filter(w => w && (!m || w.t > m.t));
  return { v: (m ? m.v : 0) + walks.reduce((a, w) => a + (w.steps || 0), 0), src: 'manual' };
}
/** All three meals are there, and none of them is only an evening guess. */
export const fullDay = day => ['b', 'l', 'd'].every(m => foodOf(day, m).length) && !vals(day && day.food).some(f => f && f.guess);
export const didWorkout = day => vals(day && day.workouts).filter(Boolean).length > 0;
export const wonSmall = day => !!(day && day.win && day.win.done);
/** Steps the phone counts by itself are not a log: the streak is about you showing up. */
const handSteps = day => !!(day.steps && day.steps.manual && day.steps.manual.v > 0) || vals(day.walks).some(Boolean);
export function hasLog(day) {
  if (!day) return false;
  return foodOf(day).length > 0 || !!(day.weight && day.weight.v) || handSteps(day) || (day.water || 0) > 0 || didWorkout(day) || vals(day.meas).some(m => m && m.v > 0) || wonSmall(day) || vals(day.hab).some(Boolean) || day.big === 1;
}

// ---------- pause: days of fever, travel or a wedding. They never break a streak, and the target keeps the weight steady ----------
let HOLDS = () => null;
/** app.js says where the pauses are kept: { id: { from, to, why } }. */
export const useHolds = f => { HOLDS = f; };
export const holdOn = (d, holds = HOLDS()) => vals(holds).find(h => h && h.from <= d && d <= h.to) || null;

// ---------- streak: logged days in a row, two rest days in any seven are free ----------
/** Coming back counts: three logged days within seven after a break join the old streak again, when the break was 30 days or less. */
export const REJOIN = { need: 3, within: 7, gap: 30 };
export function streak(days, now, holds = HOLDS()) {
  const dates = Object.keys(days).filter(d => d <= now && hasLog(days[d])).sort();
  if (!dates.length) return { n: 0, best: 0, today: false };
  const runs = []; let run = [], misses = [], lost = null;
  for (let d = dates[0]; d <= now; d = addDays(d, 1)) {
    if (hasLog(days[d])) {
      if (!run.length) misses = []; run.push(d);
      if (lost && run.length === REJOIN.need) { if (dayGap(run[0], d) < REJOIN.within && dayGap(lost[lost.length - 1], run[0]) <= REJOIN.gap) { runs.splice(runs.indexOf(lost), 1); run = [...lost, ...run]; } lost = null; }
    } else if (d !== now && !holdOn(d, holds)) {
      misses = misses.filter(m => dayGap(m, d) < 7); misses.push(d);
      if (misses.length > 2) { if (run.length) { runs.push(run); if (!lost || run.length >= REJOIN.need) lost = run; } run = []; }
    }
  }
  if (run.length) runs.push(run);
  const alive = run.length > 0, near = lost && dayGap(lost[lost.length - 1], run[0] || now) <= REJOIN.gap && (!run.length || dayGap(run[0], now) < REJOIN.within);
  return { n: alive ? run.length : 0, best: Math.max(...runs.map(r => r.length)), today: hasLog(days[now]), ...(near && lost.length > 2 ? { old: lost.length, back: run.length } : {}) };
}

// ---------- weight ----------
export function weights(days) {
  return Object.keys(days).sort().filter(d => days[d].weight && days[d].weight.v).map(d => ({ d, v: days[d].weight.v }));
}
/** 7-day average for every weigh-in: the mean of the readings from that day and the six before it. */
export function trend(ws) {
  return ws.map((w, i) => { let s = 0, n = 0; for (let j = i; j >= 0 && dayGap(ws[j].d, w.d) < 7; j--) { s += ws[j].v; n++; } return { d: w.d, v: w.v, avg: s / n }; });
}
export function currentKg(days, fallback) { const t = trend(weights(days)); return t.length ? t[t.length - 1].avg : fallback; }
/** Loss faster than 1% of body weight a week over the last three weeks (needs 6+ readings across 14+ days). */
export function tooFast(days, now) {
  const t = trend(weights(days)).filter(x => dayGap(x.d, now) <= 21);
  if (t.length < 6) return false;
  const a = t[0], b = t[t.length - 1], gap = dayGap(a.d, b.d);
  return gap >= 14 && (a.avg - b.avg) / gap * 7 > a.avg * 0.01;
}

// ---------- rewards: only for showing up, never for eating less or for weight ----------
export function pointsOf(day, goals) {
  if (!day) return 0;
  let n = ['b', 'l', 'd'].filter(m => foodOf(day, m).length).length;
  if (day.weight && day.weight.v) n += 1;
  if ((day.water || 0) >= (goals.water || 8)) n += 1;
  if (vals(day.walks).filter(Boolean).length || stepsOf(day).v >= (goals.steps || 5000)) n += 2;
  if (didWorkout(day)) n += 3;
  if (wonSmall(day)) n += 2;
  return n;
}
export const LEVELS = [[0, 'First step'], [25, 'Walker'], [70, 'Strider'], [140, 'Climber'], [240, 'Trekker'], [380, 'Pathfinder'], [560, 'Summiteer'], [800, 'Guide'], [1100, 'Mountain']];
export function level(points) {
  let i = 0; while (i + 1 < LEVELS.length && points >= LEVELS[i + 1][0]) i++;
  const next = LEVELS[i + 1];
  return { n: i + 1, name: LEVELS[i][1], points, next: next ? next[0] : null, nextName: next ? next[1] : '', part: next ? (points - LEVELS[i][0]) / (next[0] - LEVELS[i][0]) : 1 };
}
export const BADGES = [
  ['first', 'First log', 'You started', s => s.logged >= 1],
  ['d3', '3 days', 'Three days logged', s => s.best >= 3],
  ['d7', '7 days', 'A week of showing up', s => s.best >= 7],
  ['d14', '14 days', 'Two weeks', s => s.best >= 14],
  ['d30', '30 days', 'A real habit now', s => s.best >= 30],
  ['d100', '100 days', 'A hundred logged days', s => s.logged >= 100],
  ['back', 'Came back', 'You returned after a break', s => s.returned],
  ['w10', '10 weigh-ins', 'Enough for a clear trend', s => s.weighs >= 10],
  ['walk10', '10 walks', 'Ten walks added', s => s.walks >= 10],
  ['work10', '10 workouts', 'Ten workouts done', s => s.workouts >= 10],
  ['win10', '10 half steps', 'Ten small wins', s => s.wins >= 10],
  ['dish', 'Home cook', 'You added your own dish', s => s.dishes >= 1],
];
export function stats(days, now, goals, dishes = 0) {
  const st = streak(days, now), logged = Object.keys(days).filter(d => d <= now && hasLog(days[d])).sort();
  let points = 0, walks = 0, workouts = 0, wins = 0, returned = false;
  logged.forEach((d, i) => {
    points += pointsOf(days[d], goals); walks += vals(days[d].walks).filter(Boolean).length;
    if (didWorkout(days[d])) workouts++; if (wonSmall(days[d])) wins++;
    if (i && dayGap(logged[i - 1], d) >= 4) returned = true;
  });
  const s = { ...st, logged: logged.length, points, walks, workouts, wins, returned, dishes, weighs: weights(days).length };
  s.level = level(points); s.badges = BADGES.filter(b => b[3](s)).map(b => b[0]);
  return s;
}

// ---------- today's half step: one small thing, easier when the last days were quiet ----------
export const SMALL = {
  water: ['Drink one glass of water', 'Start with the easiest one.'],
  stretch: ['Two-minute stretch at your desk', 'Neck, shoulders, and stand up once.'],
  meal: ['Log just one meal', 'Any one. A guess is fine.'],
  walk: ['Walk for five minutes', 'After lunch counts. So does the corridor.'],
  chair: ['Stand up from your chair ten times', 'Slowly. Hold the desk if you need to.'],
  curd: ['Add a katori of dahi or chana today', 'An easy way to get more protein.'],
  air: ['Step outside for two minutes', 'Fresh air, no phone.'],
};
export function smallStep(days, now) {
  const quiet = [1, 2].filter(n => hasLog(days[addDays(now, -n)])).length === 0 && Object.keys(days).some(d => d < now && hasLog(days[d]));
  const pool = quiet ? ['water', 'meal', 'air'] : ['stretch', 'walk', 'chair', 'curd', 'water', 'air'];
  const [y, m, d] = now.split('-').map(Number);
  const id = pool[Math.floor(Date.UTC(y, m - 1, d) / 864e5) % pool.length];
  return { id, t: SMALL[id][0], s: SMALL[id][1], quiet };
}

// ---------- the morning line: about yesterday, never scolding ----------
export function checkin(days, now, target) {
  const y = days[addDays(now, -1)], logged = Object.keys(days).filter(d => d < now && hasLog(days[d])).sort(), last = logged[logged.length - 1];
  if (!last) return 'Start small. One meal or one glass of water is enough for today.';
  const gap = dayGap(last, now);
  if (gap >= 4) return 'Good to see you again. Nothing to make up. Your target is the same as before.';
  if (!hasLog(y)) return 'Yesterday was a rest from logging, and that is fine. Today starts fresh.';
  const t = totals(y), meals = ['b', 'l', 'd'].filter(m => foodOf(y, m).length).length;
  if (meals === 3 && target && t.k < target.kcal * 0.6) return 'Yesterday looks very light. Please eat full meals today. Eating too little makes this harder.';
  if (didWorkout(y)) return 'You worked out yesterday. A walk is plenty today if you feel sore.';
  if (wonSmall(y)) return 'You took your half step yesterday. Same again today?';
  if (target && target.protein && meals === 3 && t.p >= target.protein * 0.9) return 'Protein was right on track yesterday. That keeps you full and protects muscle.';
  if (stepsOf(y).v >= 5000) return 'Good walking yesterday: ' + stepsOf(y).v.toLocaleString('en-IN') + ' steps.';
  if (target && t.k > target.hi) return 'Yesterday was a bigger day. Those happen. Today’s target has not changed.';
  return 'You logged yesterday. That is the part that works.';
}

// ---------- weekly proof: one true thing that got better ----------
export function proof(days, now) {
  const week = k => Array.from({ length: 7 }, (_, i) => addDays(now, -(1 + i + 7 * k))), a = week(0), b = week(1);
  const has = w => w.filter(d => hasLog(days[d])).length;
  if (has(a) < 3) return null;
  const out = [], avg = (w, f) => { const x = w.map(d => days[d]).filter(hasLog).map(f).filter(v => v > 0); return x.length >= 3 ? x.reduce((s, v) => s + v, 0) / x.length : 0; };
  const t = trend(weights(days)), ta = t.filter(x => dayGap(x.d, now) <= 6).pop(), tb = t.filter(x => dayGap(x.d, now) >= 7 && dayGap(x.d, now) <= 14).pop();
  if (ta && tb && tb.avg - ta.avg >= 0.1) out.push(['Weight', 'Your 7-day average is down ' + r1(tb.avg - ta.avg).toFixed(1) + ' kg in a week.']);
  const s1 = avg(a, d => stepsOf(d).v), s0 = avg(b, d => stepsOf(d).v);
  if (s0 && s1 - s0 >= 200) out.push(['Steps', 'You walked about ' + Math.round((s1 - s0) / 100) * 100 + ' more steps a day than the week before.']);
  const p1 = avg(a, d => totals(d).p), p0 = avg(b, d => totals(d).p);
  if (p0 && p1 - p0 >= 4) out.push(['Protein', 'Protein went up by about ' + Math.round(p1 - p0) + ' g a day.']);
  const w1 = a.filter(d => didWorkout(days[d])).length, w0 = b.filter(d => didWorkout(days[d])).length;
  if (w1 > w0) out.push(['Workouts', w1 + (w1 === 1 ? ' workout' : ' workouts') + ' this week, up from ' + w0 + '.']);
  if (!out.length) out.push(['Showing up', 'You logged ' + has(a) + ' of the last 7 days. That is what makes the trend readable.']);
  return out;
}

// ---------- health data from other sources (the Android app) ----------
/**
 * One shape for every source. The Android app calls window.Halfstep.importHealth(records) with these:
 *   { type:'steps',   date:'2026-12-28', value:6120, source:'healthconnect', origin:'com.google.android.apps.fitness' }
 *   { type:'weight',  date, value:82.4, source, id }
 *   { type:'walk'|'workout', date, id, minutes, steps?, name?, source }
 * Returns [{ date, fields }] patches. Sending the same record twice changes nothing.
 */
export function healthPatches(records, now = Date.now()) {
  const out = [], ok = r => r && /^\d{4}-\d\d-\d\d$/.test(r.date) && /^[a-z]{3,20}$/.test(r.source || '');
  (Array.isArray(records) ? records : []).filter(ok).forEach(r => {
    const v = +r.value, id = r.source.slice(0, 2) + '_' + String(r.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
    if (r.type === 'steps' && v >= 0 && v < 200000) out.push({ date: r.date, fields: { ['steps.' + r.source]: { v: Math.round(v), t: now, origin: String(r.origin || '').slice(0, 80) } } });
    else if (r.type === 'weight' && v >= 25 && v <= 300) out.push({ date: r.date, fields: { weight: { v: r1(v), t: now, src: r.source } } });
    else if (r.type === 'walk' && r.id && +r.minutes > 0 && +r.minutes < 1440) out.push({ date: r.date, fields: { ['walks.' + id]: { min: Math.round(+r.minutes), steps: Math.max(0, Math.round(+r.steps || 0)), src: r.source, t: now } } });
    else if (r.type === 'workout' && r.id && +r.minutes > 0 && +r.minutes < 1440) out.push({ date: r.date, fields: { ['workouts.' + id]: { min: Math.round(+r.minutes), n: String(r.name || 'Workout').slice(0, 60), src: r.source, t: now } } });
  });
  return out;
}
