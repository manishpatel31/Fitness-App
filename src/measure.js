// Pure helpers for Progress and Reminders: no page, no storage. Covered by test/progress.test.mjs.
import * as P from './plan.js';

// ---------- body measurements (always stored in cm) ----------
export const MEASURES = [
  { id: 'waist', n: 'Waist', min: 45, max: 200, jump: 8 },
  { id: 'hips', n: 'Hips', min: 55, max: 200, jump: 8 },
  { id: 'chest', n: 'Chest', min: 55, max: 200, jump: 8 },
  { id: 'arm', n: 'Upper arm', min: 15, max: 70, jump: 5 },
  { id: 'thigh', n: 'Thigh', min: 28, max: 120, jump: 6 },
];
export const measureOf = id => MEASURES.find(m => m.id === id);
export const toCm = (v, unit) => P.r1(unit === 'in' ? v * 2.54 : v);
export const fromCm = (cm, unit) => P.r1(unit === 'in' ? cm / 2.54 : cm);
/** Checks one typed value. Returns { cm } or { err }, plus ask when it is possible but far from the last one. */
export function checkMeasure(id, text, unit, last) {
  const m = measureOf(id), v = parseFloat(String(text).trim().replace(',', '.'));
  if (!/^\s*\d+([.,]\d+)?\s*$/.test(String(text)) || !(v > 0)) return { err: `${m.n}: please type a number.` };
  const cm = toCm(v, unit);
  if (unit !== 'in' && cm < m.min && v * 2.54 >= m.min && v * 2.54 <= m.max) return { err: `${m.n}: ${v} cm looks too small. If you measured in inches, tap Inches above.` };
  if (cm < m.min || cm > m.max) return { err: `${m.n}: please check it. ${fromCm(m.min, unit)} to ${fromCm(m.max, unit)} ${unit === 'in' ? 'inches' : 'cm'} is possible here.` };
  if (last && Math.abs(cm - last) > m.jump) return { cm, ask: `${m.n} is ${fromCm(Math.abs(cm - last), unit)} ${unit === 'in' ? 'inches' : 'cm'} from last time. Tap Save again if it is right.` };
  return { cm };
}
/** All readings of one measurement, oldest first. */
export const readings = (days, id) => Object.keys(days).filter(d => days[d].meas && days[d].meas[id] && days[d].meas[id].v > 0).sort().map(d => ({ d, v: days[d].meas[id].v }));
export function waistNote(waistCm, heightCm) {
  const half = P.r1(heightCm / 2);
  return waistCm < half ? { ok: true, half } : { ok: false, half, left: P.r1(waistCm - half) };
}

// ---------- windows of days ----------
export const lastDays = (now, n) => Array.from({ length: n }, (_, i) => P.addDays(now, i - n + 1));
/** Breakfast, lunch and dinner are all there, so the day's calories can be compared. */
export const fullDay = d => ['b', 'l', 'd'].every(m => P.foodOf(d, m).length > 0);
export const workMin = d => P.vals(d && d.workouts).filter(Boolean).reduce((a, w) => a + (w.min || 0), 0);
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
/** The seven days up to yesterday next to the seven before. Averages use logged days only. */
export function weekCompare(days, now) {
  const win = k => lastDays(P.addDays(now, -1 - 7 * k), 7).map(d => days[d]).filter(Boolean), A = win(0), B = win(1);
  const row = (id, f, min = 3) => { const get = w => w.map(f).filter(v => v !== null && v > 0), a = get(A), b = get(B); return { id, now: mean(a), was: mean(b), nNow: a.length, nWas: b.length, diff: a.length >= min && b.length >= min ? mean(a) - mean(b) : null }; };
  const count = f => { const a = f(A), b = f(B); return { now: a, was: b, diff: a - b }; };
  return {
    logged: count(w => w.filter(P.hasLog).length),
    rows: [row('weight', d => (d.weight && d.weight.v) || null, 2), row('kcal', d => fullDay(d) ? P.totals(d).k : null), row('protein', d => fullDay(d) ? P.totals(d).p : null), row('steps', d => P.stepsOf(d).v), row('water', d => d.water || null)],
    work: count(w => w.reduce((a, d) => a + workMin(d), 0)),
  };
}
/** Workout minutes for each week, Monday to Sunday, ending with this week. */
export function workWeeks(days, now, n = 8) {
  const mon = P.addDays(now, -((P.toDate(now).getDay() + 6) % 7));
  return Array.from({ length: n }, (_, i) => { const d = P.addDays(mon, (i - n + 1) * 7); return { d, v: Array.from({ length: 7 }, (_, j) => workMin(days[P.addDays(d, j)])).reduce((a, b) => a + b, 0) }; });
}

// ---------- milestones ----------
/** Every 5% of the starting weight is a milestone, and the goal is the last one. */
export function nextMilestone(startKg, goalKg, nowKg) {
  for (let i = 1; i < 12; i++) { const kg = P.r1(Math.max(startKg * (1 - 0.05 * i), goalKg)); if (nowKg > kg + 0.04 || kg <= goalKg + 0.05) return { kg, nth: i, last: kg <= goalKg + 0.05, done: nowKg <= kg + 0.04 }; }
}
/**
 * A wide date range for reaching a weight, from the last six weeks of weigh-ins.
 * null when there are too few readings, or when the line is too flat or too jumpy to say anything honest.
 */
export function reachRange(ws, kg, now) {
  const q = pace(ws, now); if (!q) return null; const { my, rate, give, w } = q, slow = rate - give, fast = Math.min(rate + give, my * 0.01 / 7);
  const left = P.trend(w).pop().avg - kg; if (left <= 0 || slow * 7 < 0.05) return null;
  const a = Math.max(3, Math.floor(left / fast)), b = Math.ceil(left / slow); if (b > 400 || a >= b) return null;
  return { from: P.addDays(now, a), to: P.addDays(now, b) };
}
/** How fast the weight falls now, in kg a day, with how much that can be off. From the weigh-ins of the last six weeks; null when they are too few. */
export function pace(ws, now) {
  const w = ws.filter(x => P.dayGap(x.d, now) <= 42 && P.dayGap(x.d, now) >= 0);
  if (w.length < 8 || P.dayGap(w[0].d, w[w.length - 1].d) < 21 || P.dayGap(w[w.length - 1].d, now) > 10) return null;
  const x = w.map(p => P.dayGap(w[0].d, p.d)), mx = mean(x), my = mean(w.map(p => p.v)); let sxy = 0, sxx = 0; x.forEach((v, i) => { sxy += (v - mx) * (w[i].v - my); sxx += (v - mx) ** 2; });
  const slope = sxy / sxx, sse = w.reduce((a, p, i) => a + (p.v - (my + slope * (x[i] - mx))) ** 2, 0), se = Math.sqrt(sse / (w.length - 2) / sxx);
  const rate = -slope; return { rate, give: Math.max(rate * 0.3, se * 2), my, w, n: w.length };
}
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function roughDate(d, now) { const [y, m, n] = d.split('-').map(Number); return (n <= 10 ? 'early ' : n <= 20 ? 'mid ' : 'late ') + MONTH[m - 1] + (String(y) === now.slice(0, 4) ? '' : ' ' + y); }

// ---------- chart helpers ----------
/** Whole-number grid lines that cover lo..hi, about n of them. */
export function ticks(lo, hi, n = 4) {
  const raw = Math.max(1e-9, (hi - lo) / n), p = 10 ** Math.floor(Math.log10(raw)), step = Math.max(1, [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw)), out = [];
  for (let v = Math.floor(lo / step) * step; ; v += step) { out.push(v); if (v >= hi) break; }
  return out;
}
/** Splits points into runs, so the line stops where nothing was measured for a long time. */
export function runs(pts, gap) { const out = []; pts.forEach((p, i) => { if (!i || P.dayGap(pts[i - 1].d, p.d) > gap) out.push([]); out[out.length - 1].push(p); }); return out; }

// ---------- reminders ----------
export const REMIND = {
  dinner: { n: 'Dinner log', title: 'Log dinner in Halfstep', text: 'One tap if it was a usual meal. A guess is fine.', time: '21:00', days: [0, 1, 2, 3, 4, 5, 6] },
  work: { n: 'Workout', title: 'Your evening door is open', text: 'Five easy minutes count. Skip it if you are unwell or in pain.', time: '20:00', days: [1, 3, 5] },
};
const DAY2 = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], monFirst = ds => [1, 2, 3, 4, 5, 6, 0].filter(d => ds.includes(d));
/** Saved settings with every field checked. */
export function reminder(saved, id) {
  const r = saved && saved[id] || {}, d = REMIND[id];
  return { id, on: r.on === true, time: goodTime(r.time) ? r.time : d.time, days: Array.isArray(r.days) && monFirst(r.days).length ? monFirst(r.days) : monFirst(d.days), t: +r.t || 0, cal: +r.cal || 0 };
}
/** The app's day starts at 3 am, so a reminder belongs between 3 am and midnight. */
export const goodTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '') && t >= '03:00';
export const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const dayText = ds => ds.length === 7 ? 'daily' : monFirst(ds).map(d => DAY3[d]).join(' ');
export const rrule = ds => ds.length === 7 ? 'FREQ=DAILY' : 'FREQ=WEEKLY;BYDAY=' + monFirst(ds).map(d => DAY2[d]).join(',');
/** First time it should ring, as local 20261228T210000. */
export function firstRing(r, now = new Date()) {
  const [h, m] = r.time.split(':').map(Number), d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  for (let i = 0; i < 8 && (d <= now || !r.days.includes(d.getDay())); i++) d.setDate(d.getDate() + 1);
  return d;
}
const stamp = d => P.iso(d).replace(/-/g, '') + 'T' + [d.getHours(), d.getMinutes(), 0].map(n => String(n).padStart(2, '0')).join('');
export function calendarUrl(r, link = '', now = new Date()) {
  const a = firstRing(r, now), b = new Date(a.getTime() + 10 * 60000), x = REMIND[r.id];
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: x.title, dates: stamp(a) + '/' + stamp(b), ctz: 'Asia/Kolkata', recur: 'RRULE:' + rrule(r.days), details: x.text + (link ? '\n' + link : '') });
}
const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Lines of at most 75 bytes, continued with a space, never cutting a letter in half. */
export function fold(line) {
  const size = c => { const p = c.codePointAt(0); return p < 128 ? 1 : p < 2048 ? 2 : p < 65536 ? 3 : 4; }; let out = '', n = 0;
  for (const c of line) { const b = size(c); if (n + b > 75) { out += '\r\n '; n = 1; } out += c; n += b; }
  return out;
}
/** Calendar file. Times have no zone, so they ring at that time wherever the phone is. The same UID updates the old event. */
export function ics(list, link = '', now = new Date()) {
  const utc = now.toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Halfstep//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  list.forEach(r => { const x = REMIND[r.id];
    L.push('BEGIN:VEVENT', `UID:halfstep-${r.id}-reminder@halfstep.app`, 'DTSTAMP:' + utc, 'LAST-MODIFIED:' + utc, 'SEQUENCE:' + Math.max(0, Math.floor((r.t || 0) / 1000)), 'DTSTART:' + stamp(firstRing(r, now)), 'DURATION:PT10M', 'RRULE:' + rrule(r.days), 'SUMMARY:' + icsText(x.title), 'DESCRIPTION:' + icsText(x.text + (link ? '\n' + link : '')), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', 'DESCRIPTION:' + icsText(x.title), 'END:VALARM', 'END:VEVENT'); });
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
/**
 * The newer ideas (habit, bedtime, a knock after quiet days) share one ring a day: on each weekday only the most important one rings,
 * and never within 20 minutes of a reminder he switched on himself. asked, offers: [{ id, time, days, title, text, pri }].
 */
export function oneRing(asked, offers) {
  const m = t => +t.slice(0, 2) * 60 + +t.slice(3), out = {};
  for (let w = 0; w < 7; w++) { const o = offers.filter(o => o.days.includes(w) && goodTime(o.time) && !asked.some(r => r.days.includes(w) && Math.abs(m(r.time) - m(o.time)) <= 20)).sort((a, b) => (b.pri || 0) - (a.pri || 0))[0]; if (o) (out[o.id] = out[o.id] || { id: o.id, time: o.time, days: [], title: o.title, text: o.text }).days.push(w); }
  return Object.values(out);
}
export const logged = (id, day) => id === 'dinner' ? P.foodOf(day, 'd').length > 0 : P.didWorkout(day);
/** True once the chosen time has passed on a chosen day and the thing is still not logged. */
export function due(r, day, now = new Date()) {
  if (!r.on) return false; const app = new Date(now.getTime() - 3 * 3600e3), min = app.getHours() * 60 + app.getMinutes(), [h, m] = r.time.split(':').map(Number);
  if (!r.days.includes(app.getDay()) || min < (h - 3) * 60 + m) return false;
  return !logged(r.id, day);
}
