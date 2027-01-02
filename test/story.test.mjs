// "My journey" and "Tour of my body": which moments and values are told, and what is never told. All days and reports are made up.
import test from 'node:test'; import assert from 'node:assert/strict';
import { moments, tale, sums, longRun, farText } from '../src/moments.js'; import { tour, PARTS } from '../src/tour-data.js'; import { labBy } from '../src/lab-data.js'; import { byKey } from '../src/body.js'; import { STOPS, END } from '../src/route.js'; import { layout, track } from '../src/film/journey.js';
const NOW = '2027-02-14', D = i => new Date(Date.UTC(2027, 1, 14 - i)).toISOString().slice(0, 10), o = { cm: 172, noK: false, lose: true, startKg: 90, stepGoal: 6000, picOf: () => 'plate' }, F = (n, fid, t = 1, m = 'l') => ({ n, fid, t, m, q: 1, k: 200, p: 5, u: '1', src: 'list' }), st = v => ({ manual: { v, t: 1 } });
const days = {}; for (let i = 30; i >= 0; i--) { days[D(i)] = { food: { a: F('Rice', 'rice'), b: F('Chai', 'chai', 0, 'b') }, water: i % 4 ? 5 : 8, steps: st(4000 + (i * 37 % 11) * 450), ...(i % 3 ? {} : { weight: { v: 90 - (30 - i) * .06, t: 1 } }) }; }

test('moments: the first log, the best day, the run, food as a friend, and the lowest weight', () => {
  const m = moments(days, {}, NOW, o), by = Object.fromEntries(m.map(x => [x.id, x])); assert.equal(by.first.d, D(30)); assert.match(by.first.say, /chai/); assert.match(by.best.t, /^8,500 steps/); assert.equal(by.run.t, '31 days in a row'); assert.match(by.fav.say, /31 times/); assert.match(by.low.t, /kg, your lowest yet/); assert.match(by.shelf.t, /^You put down /); assert.ok(by.water); assert.ok(!by.stepgoal);   // the goal was first reached on the best day: told once
  const late = moments({ ...days, [D(30)]: { ...days[D(30)], steps: st(4000) } }, {}, NOW, o).find(x => x.id === 'stepgoal'); assert.equal(late.d, D(29)); assert.match(late.say, /The goal was 6,000/); for (const x of m) assert.ok(x.d >= D(30) && x.d <= NOW && x.t && x.say, x.id);
});
test('moments: weight is only told when it went down, slowly, and never with an eating disorder', () => {
  const ids = (d, x = {}) => moments(d, {}, NOW, { ...o, ...x }).map(x => x.id), up = {}, fast = {}; for (let i = 30; i >= 0; i -= 2) { up[D(i)] = { water: 1, weight: { v: 90 + (30 - i) * .05, t: 1 } }; fast[D(i)] = { water: 1, weight: { v: 90 - (30 - i) * .3, t: 1 } }; }
  assert.ok(!ids(up).includes('low')); assert.ok(!ids(fast).includes('low')); assert.ok(!ids(days, { lose: false }).includes('low')); const no = moments(days, {}, NOW, { ...o, noK: true }); assert.ok(!no.some(x => /kg|kcal|calorie|lighter/i.test(x.t + x.say))); assert.ok(!moments(up, {}, NOW, o).some(x => /gain|more than|heavier/i.test(x.t + x.say)));
});
test('moments: coming back is praised, workouts and reports are found, nothing without days', () => {
  const d = { [D(20)]: { water: 2 }, [D(9)]: { water: 2, workouts: { k: { min: 12, n: 'x', t: 1 } } }, [D(8)]: { win: { id: 'walk', done: 1 } } }, m = moments(d, { labs: { l: { d: D(5), v: { hb: { v: 14 } } }, n: { d: D(12), note: 'x-ray' } } }, NOW, o), by = Object.fromEntries(m.map(x => [x.id, x])); assert.match(by.back.say, /After 10 quiet days/); assert.match(by.work.say, /12 minutes/); assert.equal(by.win.d, D(8)); assert.match(by.lab.say, /1 value\b/); assert.deepEqual(moments({}, {}, NOW, o), []); assert.deepEqual(moments({ [D(3)]: { steps: { healthconnect: { v: 5000 } } } }, {}, NOW, o), []);
});
test('the tale: in order of days and of kilometres, every place once, and it always ends in Nainital', () => {
  for (const d of [days, {}, { [NOW]: { water: 1 } }, { [NOW]: { steps: st(9000) } }, Object.fromEntries(Object.entries(days).map(([k, v]) => [k, { ...v, steps: st(60000) }]))]) {
    const t = tale(d, {}, NOW, o), km = t.stops.map(x => x.km); assert.deepEqual(km, km.slice().sort((a, b) => a - b)); assert.equal(t.stops[0].type, 'start'); assert.equal(t.stops.at(-1).id, 'nainital'); const ids = t.stops.filter(x => ['start', 'place', 'ahead', 'goal'].includes(x.type)).map(x => x.id); assert.deepEqual(ids, STOPS.map(s => s.id)); const w = t.stops.filter(x => x.d).map(x => x.d); assert.deepEqual(w, w.slice().sort()); assert.ok(t.stops.filter(x => x.type === 'moment').length <= 9); assert.equal(t.stops.filter(x => x.type === 'here').length, 1); assert.equal(t.stops.some(x => x.type === 'sum'), !!t.first); assert.ok(t.all || t.home > NOW);
  }
  const all = tale(Object.fromEntries(Object.entries(days).map(([k, v]) => [k, { ...v, steps: st(60000) }])), {}, NOW, o); assert.equal(all.all, true); assert.equal(all.home, null); assert.ok(all.km >= END);
});
test('sums: whole numbers that fit the days', () => {
  const s = Object.fromEntries(sums(days, NOW, o).map(x => [x[1], x])); assert.equal(s['dishes written down'][0], 62); assert.equal(s['days with you'][0], 31); assert.match(s.steps[2], /times as high as Mount Everest/); assert.match(s['glasses of water'][2], /2 big water cans|About \d+ litres/); assert.deepEqual(sums({}, NOW, o), []); assert.equal(sums({ [NOW]: { water: 1, food: { a: F('Roti') } } }, NOW, o).find(x => /dish/.test(x[1]))[1], 'dish written down');
  assert.deepEqual(longRun(['2027-01-01', '2027-01-02', '2027-01-04']), { n: 2, d: '2027-01-02' }); assert.equal(farText(.03), '50 m'); assert.equal(farText(7.66), '7.7 km'); assert.equal(farText(1165), '1,165 km');
});
test('the film: every stop has its own part of the scrolling, the walker never walks backwards', () => {
  const t = tale(days, {}, NOW, o), l = layout(t.stops, 4); assert.equal(l.stops[0].a, 0); l.stops.forEach((x, i) => { assert.ok(x.b > x.a); if (i) { assert.equal(x.a, l.stops[i - 1].b); assert.ok(x.s >= l.stops[i - 1].s); } assert.ok(Math.abs(x.side) === 1 && Number.isFinite(x.s)); }); assert.ok(l.len > l.here); assert.ok(l.T < 50);
  const f = track([[0, 0], [1, 0], [2, 10], [3, 11], [5, 40]]); let a = -1; for (let i = 0; i <= 500; i++) { const v = f(i / 100); assert.ok(v >= a - 1e-9); a = v; } assert.equal(f(2), 10); assert.equal(f(9), 40);
});

const E = (v, u, lo, hi) => ({ v, u, lo, hi }), LABS = { r1: { d: D(6), t: 1, v: { ldl: E(131, 'mg/dl', null, 100), hdl: E(47, 'mg/dl', 40, null), tg: E(120, 'mg/dl', null, 150), alt: E(25, 'u/l', null, 45), vitd: E(16, 'ng/ml', 30, 100), hb: E(14.7, 'g/dl', 13, 17) } } }, scale = { [D(2)]: { scale: { t: 1, r: { musP: 'Standard' }, who: {}, v: { kg: 87.4, fat: 24.1, wat: 54.2, bone: 3.3, musP: 71 } } } };
const T = (x = {}) => tour({ main: { labs: LABS }, days: scale, now: NOW, p: { sex: 'm', age: 31, cond: [], cm: 172, startKg: 90 }, noK: false, ctx: { days: scale, now: NOW, p: { sex: 'm', cond: [], startKg: 90 }, T: { mode: 'lose', bmi: 29, goal: 72 }, goals: {}, kg: 87 }, ...x });
test('body tour: known tests only, values at their part, those outside the range first', () => {
  for (const q of PARTS) { (q.ks || []).forEach(k => assert.ok(labBy[k], k)); (q.bk || []).forEach(k => assert.ok(byKey[k], k)); assert.ok(q.line.length < 150); } const seen = PARTS.flatMap(q => q.ks || []); assert.equal(new Set(seen).size, seen.length);
  const t = T(), by = Object.fromEntries(t.parts.map(x => [x.id, x])); assert.deepEqual(Object.keys(by), ['heart', 'blood', 'liver', 'bones', 'muscle', 'fat', 'water']); assert.equal(by.heart.vals[0].k, 'ldl'); assert.equal(by.heart.vals[0].w, 'Above'); assert.equal(by.heart.tone, 'y'); assert.equal(by.liver.tone, 'g'); assert.equal(by.bones.vals[0].k, 'vitd'); assert.ok(by.bones.vals.some(v => v.k === 'bone' && v.say === '3.3 kg')); assert.equal(by.fat.vals[0].say, '24.1%'); assert.equal(by.muscle.vals[0].w, 'Standard'); assert.equal(t.n, 6); assert.equal(t.ok, 4); assert.ok(t.look.includes('LDL')); assert.ok(t.tip.t && t.tip.x);
  for (const p of t.parts) for (const v of p.vals) if (v.bar) { assert.ok(v.bar.at >= 2 && v.bar.at <= 98, v.k); assert.ok(v.bar.z.every(z => z[0] > 0 && 'gyrb'.includes(z[1]))); }
});
test('body tour: no weight page with an eating disorder, nothing without reports, urgent values say so', () => {
  assert.deepEqual(T({ noK: true }).parts.map(x => x.id), ['heart', 'blood', 'liver', 'bones']); assert.equal(T({ main: {}, noK: true }), null); assert.equal(T({ main: {}, days: {} }), null); assert.deepEqual(T({ main: {} }).parts.map(x => x.id), ['bones', 'muscle', 'fat', 'water']);
  const u = T({ main: { labs: { a: { d: D(1), t: 1, v: { fbs: E(388, 'mg/dl', 70, 99) } } } } }); assert.equal(u.parts.find(x => x.id === 'sugar').tone, 'now'); assert.equal(u.urgent, 1); assert.equal(u.tip, null);
});
