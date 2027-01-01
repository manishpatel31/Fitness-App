import test from 'node:test'; import assert from 'node:assert/strict'; import * as M from '../src/measure.js'; import * as P from '../src/plan.js';
const NOW = '2026-12-28', D = (n, o) => ({ [P.addDays(NOW, -n)]: o }), all = (...a) => Object.assign({}, ...a), meals = k => ({ a: { m: 'b', k, q: 1, p: 10 }, b: { m: 'l', k, q: 1, p: 10 }, c: { m: 'd', k, q: 1, p: 10 } });
test('measurements: units, limits, inches typed as cm, big jumps', () => {
  assert.equal(M.checkMeasure('waist', '36', 'in').cm, 91.4); assert.equal(M.fromCm(91.4, 'in'), 36); assert.equal(M.checkMeasure('waist', '96,5', 'cm').cm, 96.5);
  assert.match(M.checkMeasure('waist', '36', 'cm').err, /Inches/); for (const x of ['', 'abc', '-90', '900', '0', '9 6']) assert.ok(M.checkMeasure('waist', x, 'cm').err, x);
  assert.ok(M.checkMeasure('waist', '70', 'cm', 96).ask); assert.ok(!M.checkMeasure('waist', '95', 'cm', 96).ask);
  for (let c = 45; c <= 200; c += 0.5) assert.ok(Math.abs(M.toCm(M.fromCm(c, 'in'), 'in') - c) <= 0.2);
});
test('readings skip removed ones; waist note', () => {
  assert.deepEqual(M.readings(all(D(1, { meas: { waist: { v: 96 } } }), D(9, { meas: { waist: { v: 98 }, hips: { v: 100 } } }), D(3, { meas: {} }), D(4, {})), 'waist').map(x => x.v), [98, 96]);
  assert.deepEqual(M.waistNote(85, 172), { ok: true, half: 86 }); assert.deepEqual(M.waistNote(96.5, 172), { ok: false, half: 86, left: 10.5 });
});
test('week comparison uses logged days only and ignores today', () => {
  const r = M.weekCompare(all(D(0, { water: 40, steps: { manual: { v: 90000, t: 1 } } }), ...[1, 3, 5].map(n => D(n, { water: 6, food: meals(600), weight: { v: 82 } })), D(2, { food: { a: { m: 'b', k: 100, q: 1 } } }), ...[8, 9, 10].map(n => D(n, { water: 4, food: meals(700), weight: { v: 83 } })), D(11, { 'x': 1 })), NOW), by = Object.fromEntries(r.rows.map(x => [x.id, x]));
  assert.equal(by.water.now, 6); assert.equal(by.water.diff, 2); assert.equal(by.kcal.now, 1800); assert.equal(by.kcal.nNow, 3); assert.equal(by.kcal.diff, -300); assert.equal(by.weight.diff, -1); assert.equal(by.steps.now, null); assert.equal(by.steps.diff, null); assert.deepEqual(r.logged, { now: 4, was: 3, diff: 1 });
  const e = M.weekCompare({}, NOW); assert.equal(e.logged.now, 0); assert.ok(e.rows.every(x => x.now === null && x.diff === null));
});
test('workout weeks start on Monday', () => { const w = M.workWeeks(all(D(0, { workouts: { a: { min: 10 }, b: null } }), D(1, { workouts: { a: { min: 20 } } })), NOW, 2); assert.deepEqual(w, [{ d: '2026-12-21', v: 20 }, { d: '2026-12-28', v: 10 }]); });
test('milestones step by 5% and end at the goal', () => {
  assert.deepEqual(M.nextMilestone(84, 67.5, 83), { kg: 79.8, nth: 1, last: false, done: false }); assert.equal(M.nextMilestone(84, 67.5, 79.5).kg, 75.6); assert.deepEqual(M.nextMilestone(84, 82, 81), { kg: 82, nth: 1, last: true, done: true }); assert.equal(M.nextMilestone(84, 67.5, 90).kg, 79.8);
});
test('date range is wide, and silent without enough clear data', () => {
  const ws = (n, f) => Array.from({ length: n }, (_, i) => ({ d: P.addDays(NOW, i - n + 1), v: f(n - 1 - i) })), wob = i => Math.sin(i * 2.3) * 0.3;
  const r = M.reachRange(ws(35, i => 83 + i * 0.06 + wob(i)), 79.8, NOW), a = P.dayGap(NOW, r.from), b = P.dayGap(NOW, r.to); assert.ok(a < 53 && b > 53, `${a} ${b}`); assert.ok(b / a >= 1.6, 'wide');
  assert.equal(M.reachRange(ws(15, i => 83 + i * 0.06), 79.8, NOW), null, 'too short'); assert.equal(M.reachRange(ws(35, i => 83 + wob(i)), 79.8, NOW), null, 'flat'); assert.equal(M.reachRange(ws(35, i => 83 - i * 0.06), 79.8, NOW), null, 'going up'); assert.equal(M.reachRange([], 79.8, NOW), null);
  assert.equal(M.reachRange(ws(35, i => 83 + i * 0.06).filter((_, i) => i < 20), 79.8, NOW), null, 'old readings');
  assert.equal(M.roughDate('2027-02-14', NOW), 'mid February 2027'); assert.equal(M.roughDate('2026-12-30', NOW), 'late December');
});
test('chart helpers', () => { const t = M.ticks(0, 2350); assert.equal(t[0], 0); assert.ok(t[t.length - 1] >= 2350 && t.length <= 7); assert.deepEqual(M.ticks(0, 0), [0]); assert.ok(M.ticks(82.3, 84.6).every(Number.isInteger)); assert.equal(M.runs([{ d: '2026-01-01' }, { d: '2026-01-09' }, { d: '2026-03-01' }], 14).length, 2); });

const at = (h, m = 0, d = 28) => new Date(2026, 11, d, h, m), R = (id, o) => M.reminder({ [id]: { on: true, ...(id === 'work' ? { time: '07:00' } : {}), ...o } }, id);
test('reminders are off by default and bad saved values fall back', () => {
  assert.equal(M.reminder(undefined, 'dinner').on, false); const r = M.reminder({ dinner: { on: 'yes', time: '25:99', days: [] } }, 'dinner'); assert.equal(r.on, false); assert.equal(r.time, '21:00'); assert.equal(r.days.length, 7); assert.equal(M.goodTime('02:30'), false); assert.equal(M.clock('00:05'), '12:05 am'); assert.equal(M.clock('21:00'), '9:00 pm'); assert.equal(M.dayText([0, 5, 1]), 'Mon Fri Sun');
});
test('first ring is the next chosen day', () => {
  assert.equal(P.iso(M.firstRing(R('dinner'), at(20))), '2026-12-28'); assert.equal(P.iso(M.firstRing(R('dinner'), at(21))), '2026-12-29'); assert.equal(P.iso(M.firstRing(R('work'), at(8))), '2026-12-30'); assert.equal(P.iso(M.firstRing(R('work', { days: [1] }), at(8))), '2027-01-04');
});
test('Google Calendar link', () => { const u = new URL(M.calendarUrl(R('work'), 'https://x.github.io/a/', at(8))), q = u.searchParams; assert.equal(u.host, 'calendar.google.com'); assert.equal(q.get('action'), 'TEMPLATE'); assert.equal(q.get('dates'), '20261230T070000/20261230T071000'); assert.equal(q.get('ctz'), 'Asia/Kolkata'); assert.equal(q.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR'); assert.equal(new URL(M.calendarUrl(R('dinner'), '', at(8))).searchParams.get('recur'), 'RRULE:FREQ=DAILY'); });
test('calendar file follows the format', () => {
  const s = M.ics([R('dinner', { t: 1798468977412 }), R('work')], 'https://example.github.io/Fitness-App/?a=1,2;3', at(8)), un = s.replace(/\r\n /g, '');
  assert.ok(!/[^\r]\n/.test(s) && s.endsWith('END:VCALENDAR\r\n')); s.split('\r\n').forEach(l => assert.ok(Buffer.byteLength(l) <= 75, l)); assert.match(un, /UID:halfstep-dinner-reminder@/); assert.match(un, /DTSTART:20261228T210000\r\n/); assert.match(un, /SEQUENCE:1798468977\r\n/); assert.match(un, /a=1\\,2\\;3/); assert.equal((un.match(/BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:PT0S/g) || []).length, 2);
  const count = (a, b) => assert.equal((un.match(new RegExp(a + ':' + b, 'g')) || []).length, 2); count('BEGIN', 'VEVENT'); count('END', 'VEVENT');
  assert.equal(un.match(/UID:.*/g).join(), M.ics([R('dinner', { time: '20:00' }), R('work')], '', at(9)).replace(/\r\n /g, '').match(/UID:.*/g).join(), 'same event after a change');
  const f = M.fold('SUMMARY:' + 'सत्तू पराठा '.repeat(12)); f.split('\r\n').forEach(l => assert.ok(Buffer.byteLength(l) <= 75)); assert.equal(f.replace(/\r\n /g, ''), 'SUMMARY:' + 'सत्तू पराठा '.repeat(12));
});
test('due only after the time, on chosen days, while not logged', () => {
  const r = R('dinner'), ate = { food: { a: { m: 'd', k: 1, q: 1 } } }; assert.equal(M.due(r, {}, at(20, 59)), false); assert.equal(M.due(r, {}, at(21)), true); assert.equal(M.due(r, ate, at(22)), false); assert.equal(M.due(r, {}, at(1, 0, 29)), true, 'after midnight is still that day'); assert.equal(M.due(r, {}, at(4, 0, 29)), false);
  assert.equal(M.due({ ...r, on: false }, {}, at(22)), false); assert.equal(M.due(R('work'), {}, at(9)), true); assert.equal(M.due(R('work'), {}, at(9, 0, 29)), false); assert.equal(M.due(R('work'), { workouts: { a: { min: 5 } } }, at(9)), false);
});
