// The monthly check-up: one page with the numbers of a month next to the month before. Pure, so the tests can call it. The page itself is in doctor.js.
import * as P from './plan.js'; import { readings, workMin, MEASURES } from './measure.js'; import { reports } from './body.js';

const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, f0 = n => Math.round(n).toLocaleString('en-IN'), r1 = P.r1, f1 = n => r1(n).toFixed(1), LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = ym => `${LONG[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
const step = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5) - 1 + n, 1)); return d.toISOString().slice(0, 7); }, lastDay = ym => P.addDays(step(ym, 1) + '-01', -1);
/** Months with something in the logbook, newest first. */
export function months(days, now) { const s = new Set(Object.keys(days).filter(d => d <= now && P.hasLog(days[d]) || (days[d] && days[d].scale)).map(d => d.slice(0, 7))); return [...s].sort().reverse(); }

function raw(days, ym, now, goals) {
  const from = ym + '-01', to = lastDay(ym) < now ? lastDay(ym) : now, all = []; for (let d = from; d <= to; d = P.addDays(d, 1)) all.push(d); const get = d => days[d] || {}, past = all.filter(d => d < now);
  const tr = P.trend(P.weights(days)), w = tr.filter(x => x.d >= from && x.d <= to), rep = reports(days).filter(x => x.d >= from && x.d <= to), wa = readings(days, 'waist').filter(x => x.d >= from && x.d <= to);
  const full = past.filter(d => ['b', 'l', 'd'].filter(m => P.foodOf(get(d), m).length).length >= 2), st = past.map(d => ({ d, v: P.stepsOf(get(d)).v })).filter(x => x.v > 0), wat = past.map(d => get(d).water || 0).filter(v => v > 0);
  return { from, to, days: all, w, rep, wa, meas: Object.fromEntries(MEASURES.map(m => [m.id, readings(days, m.id).filter(x => x.d >= from && x.d <= to)])), full: full.length, regular: past.filter(d => ['b', 'l', 'd'].every(m => P.foodOf(get(d), m).length)).length, kcal: mean(full.map(d => P.totals(get(d)).k)), protein: mean(full.map(d => P.totals(get(d)).p)), steps: all.map(d => P.stepsOf(get(d)).v), stepAvg: mean(st.map(x => x.v)), stepN: st.length, best: st.slice().sort((a, b) => b.v - a.v)[0] || null, goalDays: all.filter(d => P.stepsOf(get(d)).v >= goals.steps).length, water: mean(wat), waterN: wat.length, work: all.filter(d => P.didWorkout(get(d))).length, workMin: all.reduce((a, d) => a + workMin(get(d)), 0), logged: all.filter(d => P.hasLog(get(d))).length };
}
/**
 * o: { goals: {steps, water}, target (plan), cm, noK }. ->
 * { ym, name, open (month not over), from, to, logged, total, rows: [{ n, a (this month), b (month before), c (change), note }], says: [sentences], w: weigh-ins with average, steps, days }
 */
export function checkup(days, ym, now, o) {
  const x = raw(days, ym, now, o.goals), y = raw(days, step(ym, -1), now, o.goals), rows = [], says = [], hide = !!o.noK, sign = (v, u = '', f = f1) => Math.abs(v) < (f === f1 ? .05 : .5) ? 'the same' : `${v > 0 ? '+' : '−'}${f(Math.abs(v))}${u}`, add = (n, a, b, c, note = '') => rows.push({ n, a, b: b || '–', c: c || '', note });
  const end = l => l.length ? l[l.length - 1] : null, wE = end(x.w), wB = end(y.w), w0 = wB || x.w[0], rE = end(x.rep), rB = end(y.rep) || (x.rep.length > 1 ? x.rep[0] : null);
  if (!hide && wE) {
    add('Weight', `${f1(wE.avg)} kg`, wB ? `${f1(wB.avg)} kg` : '', wB ? sign(wE.avg - wB.avg, ' kg') : x.w.length > 1 ? sign(wE.avg - x.w[0].avg, ' kg') : '', `average of the last 7 days, ${x.w.length} weigh-ins`); add('BMI', f1(P.bmi(wE.avg, o.cm)), wB ? f1(P.bmi(wB.avg, o.cm)) : '', wB ? sign(P.bmi(wE.avg, o.cm) - P.bmi(wB.avg, o.cm)) : '');
    if (w0 && w0 !== wE) { const ch = wE.avg - w0.avg, wk = Math.max(1, P.dayGap(w0.d, wE.d) / 7), pc = Math.abs(ch) / w0.avg / wk * 100; says.push(Math.abs(ch) < .3 ? `The weight stayed level at about ${f1(wE.avg)} kg.` : ch < 0 ? `The weight went down by ${f1(-ch)} kg, about ${f1(-ch / wk)} kg a week.${wk < 2 ? '' : pc > 1 ? ' That is faster than one percent of the body weight a week, worth a word with the doctor.' : ' That is a gentle pace.'}` : `The weight went up by ${f1(ch)} kg.`); }
  }
  if (!hide && rE) for (const [k, n, u] of [['fat', 'Body fat', '%'], ['fatKg', 'Fat in kg', ' kg'], ['lean', 'Weight without fat', ' kg'], ['visc', 'Visceral fat level', '']]) if (typeof rE.v[k] === 'number') add(n, f1(rE.v[k]) + u, rB && typeof rB.v[k] === 'number' ? f1(rB.v[k]) + u : '', rB && typeof rB.v[k] === 'number' ? sign(rE.v[k] - rB.v[k], u) : '', k === 'fat' ? `home scale, an estimate, ${x.rep.length} ${x.rep.length === 1 ? 'report' : 'reports'}` : '');
  if (!hide && rE && rB && typeof rE.v.fatKg === 'number' && typeof rB.v.fatKg === 'number' && rE.v.fatKg < rB.v.fatKg - .2) says.push(`By the home scale, ${f1(rB.v.fatKg - rE.v.fatKg)} kg of fat went.`);
  if (!hide) for (const m of MEASURES) { const a = end(x.meas[m.id]), b = end(y.meas[m.id]) || (x.meas[m.id].length > 1 ? x.meas[m.id][0] : null); if (a) { add(m.n, `${f1(a.v)} cm`, b ? `${f1(b.v)} cm` : '', b ? sign(a.v - b.v, ' cm') : ''); if (m.id === 'waist' && b && Math.abs(a.v - b.v) >= .5) says.push(`The waist is ${f1(Math.abs(a.v - b.v))} cm ${a.v < b.v ? 'smaller' : 'larger'}.`); } }
  if (x.stepAvg) { add('Steps a day', f0(x.stepAvg / 10) === '0' ? f0(x.stepAvg) : f0(Math.round(x.stepAvg / 10) * 10), y.stepAvg ? f0(Math.round(y.stepAvg / 10) * 10) : '', y.stepAvg ? sign(Math.round((x.stepAvg - y.stepAvg) / 10) * 10, '', f0) : '', `average of ${x.stepN} days`); says.push(`${f0(Math.round(x.stepAvg / 10) * 10)} steps a day on average${x.best ? `, the best day had ${f0(x.best.v)}` : ''}.`); }
  if (!hide && x.kcal && x.full >= 3) { add('Food a day', `${f0(Math.round(x.kcal / 10) * 10)} kcal`, y.kcal && y.full >= 3 ? `${f0(Math.round(y.kcal / 10) * 10)} kcal` : '', y.kcal && y.full >= 3 ? sign(Math.round((x.kcal - y.kcal) / 10) * 10, ' kcal', f0) : '', `average of ${x.full} logged days, with a safety extra of 10%`); if (o.target) says.push(`Food was about ${f0(Math.round(x.kcal / 10) * 10)} kcal a day on ${x.full} logged days. The plan says ${f0(o.target.lo)} to ${f0(o.target.hi)}.`); }
  if (x.protein && x.full >= 3) add('Protein a day', `${f0(x.protein)} g`, y.protein && y.full >= 3 ? `${f0(y.protein)} g` : '', y.protein && y.full >= 3 ? sign(x.protein - y.protein, ' g', f0) : '', o.target && o.target.protein ? `plan: about ${o.target.protein} g` : '');
  if (x.regular || y.regular) add('Days with three meals', String(x.regular), y.days.length && y.logged ? String(y.regular) : '', '');
  if (x.water) add('Water a day', `${f1(x.water)} glasses`, y.water ? f1(y.water) : '', y.water ? sign(x.water - y.water) : '', `average of ${x.waterN} days`);
  if (x.work || y.work) { add('Workouts', `${x.work} ${x.work === 1 ? 'day' : 'days'}, ${f0(x.workMin)} min`, y.logged ? `${y.work} ${y.work === 1 ? 'day' : 'days'}, ${f0(y.workMin)} min` : '', ''); if (x.work) says.push(`Workouts on ${x.work} ${x.work === 1 ? 'day' : 'days'}, ${f0(x.workMin)} minutes together.`); }
  return { ym, name: monthName(ym), before: monthName(step(ym, -1)), open: now < lastDay(ym), from: x.from, to: x.to, logged: x.logged, total: x.days.length, rows, says, w: hide ? [] : x.w, steps: x.steps, days: x.days, goalDays: x.goalDays };
}

// ---------- a PDF around one picture ----------
/** jpg: Uint8Array of a JPEG, w and h in pixels. -> Uint8Array of a PDF with one A4 page and the picture on it, as large as it fits. */
export function pdfOf(jpg, w, h, title = 'Check-up') {
  const A = [595.28, 841.89], s = Math.min(A[0] / w, A[1] / h), W = w * s, HH = h * s, X = (A[0] - W) / 2, Y = A[1] - HH, enc = new TextEncoder(), parts = [], at = []; let len = 0; const put = v => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); len += b.length; }, obj = (n, f) => { at[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n'); obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>')); obj(2, () => put('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')); obj(3, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A.join(' ')}] /Resources << /XObject << /P 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => { put(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); put(jpg); put('\nendstream'); }); const c = `q ${W.toFixed(2)} 0 0 ${HH.toFixed(2)} ${X.toFixed(2)} ${Y.toFixed(2)} cm /P Do Q`; obj(5, () => put(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`)); obj(6, () => put(`<< /Title (${title.replace(/[^\w ,.-]/g, '')}) /Producer (Halfstep) >>`));
  const x = len; put(`xref\n0 7\n0000000000 65535 f \n${[1, 2, 3, 4, 5, 6].map(n => String(at[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${x}\n%%EOF\n`);
  const out = new Uint8Array(len); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out;
}
