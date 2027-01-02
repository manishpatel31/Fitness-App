import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../src/plan.js'; import * as C from '../src/copies.js'; import { review } from '../src/coach-core.js';
const now = '2027-02-14', D = n => P.addDays(now, -n), mk = a => Object.fromEntries(a.map(n => [D(n), { water: 1 }])), run = (from, to) => Array.from({ length: from - to + 1 }, (_, i) => from - i);
const F = (m, k = 600) => ({ m, n: 'Roti', u: '1', q: 1, k, p: 20, t: 1 }), full = k => ({ a: F('b', k), b: F('l', k), c: F('d', k) });

test('coming back: three logged days within a week join the old streak again', () => {
  const old = run(40, 10);   // 31 days, then a break
  assert.deepEqual(P.streak(mk(old), now, null), { n: 0, best: 31, today: false, old: 31, back: 0 });
  assert.deepEqual(P.streak(mk([...old, 1]), now, null), { n: 1, best: 31, today: false, old: 31, back: 1 });
  assert.deepEqual(P.streak(mk([...old, 4, 1]), now, null), { n: 2, best: 31, today: false, old: 31, back: 2 });
  assert.equal(P.streak(mk([...old, 4, 2, 1]), now, null).n, 34); assert.equal(P.streak(mk([...old, 4, 2, 1]), now, null).best, 34);
});
test('a break of more than 30 days, or three days spread over two weeks, starts a new streak', () => {
  assert.equal(P.streak(mk([...run(80, 50), 2, 1, 0]), now, null).n, 3); assert.equal(P.streak(mk([...run(40, 20), 12, 8, 4, 0]), now, null).n, 1);
});
test('a pause never breaks a streak and keeps the weight steady', () => {
  const holds = { h: { from: D(6), to: D(1) } }; assert.equal(P.streak(mk([...run(30, 7), 0]), now, holds).n, 25); assert.equal(P.streak(mk([...run(30, 7), 0]), now, null).n, 1);
  const me = { age: 31, sex: 'm', cm: 172, goalKg: 74, activity: 'desk', cond: [] }, a = P.plan(me, 90), b = P.plan(me, 90, { hold: holds.h }); assert.equal(a.mode, 'lose'); assert.equal(b.mode, 'keep'); assert.equal(b.why, 'hold'); assert.ok(b.kcal > a.kcal);
  assert.equal(P.plan({ ...me, goalKg: 90 }, 90, { hold: holds.h }).why, 'goal', 'other reasons come first'); assert.ok(P.holdOn(D(3), holds)); assert.equal(P.holdOn(D(0), holds), null);
});
test('the weekly advice looks at whole days and at the weight', () => {
  const t = { mode: 'lose', lo: 1750, hi: 1950, protein: 60 }, goals = { steps: 3000, water: 8 }, week = (f, w) => Object.fromEntries(Array.from({ length: 15 }, (_, i) => [D(i), { food: f(i), steps: { manual: { v: 6000, t: 1 } }, ...(i % 2 ? { workouts: { a: { min: 10, t: 1 } } } : {}), ...(w ? { weight: { v: w(i), t: 1 } } : {}) }]));
  const go = (f, w) => review({ days: week(f, w), now, t, goals, noK: false });
  assert.match(go(() => full(620), () => 90).next, /stood still/); assert.match(go(() => full(620), i => 88 + i * .07).next, /It is working/); assert.match(go(() => full(620)).next, /Weigh yourself/);
  const two = () => ({ a: F('b', 620), b: F('l', 620) }); assert.doesNotMatch(go(two, i => 88 + i * .07).next, /light side/, 'a dinner nobody wrote down is not a light day'); assert.match(go(() => full(400), i => 88 + i * .07).next, /light side/);
});
test('copies: seven daily, eight weekly and twelve monthly places', () => {
  const all = Array.from({ length: 400 }, (_, i) => C.slots(P.addDays('2027-01-01', i))), n = k => new Set(all.map(s => s[k])).size; assert.deepEqual([n(0), n(1), n(2)], [7, 8, 12]);
  assert.equal(C.slots('2027-02-15')[1], C.slots('2027-02-21')[1], 'Monday to Sunday share a place'); assert.notEqual(C.slots('2027-02-14')[1], C.slots('2027-02-15')[1]);
});
test('copies: many vanished entries are noticed, normal changes are not', () => { assert.equal(C.looksLost(10, { n: 100 }), true); assert.equal(C.looksLost(90, { n: 100 }), false); assert.equal(C.looksLost(1, { n: 12 }), false); assert.equal(C.looksLost(1, undefined), false); });
test('going back: only what is missing, or exactly as it was', async () => {
  const then = { main: { goals: { steps: 5000 }, foods: { x: { n: 'Pitha' } } }, days: { [D(2)]: { water: 4, food: { a: F('b'), b: F('l') } }, [D(3)]: { water: 2 } } }, now2 = { main: { goals: { steps: 6000 }, foods: {} }, days: { [D(2)]: { water: 7, food: { a: F('b'), n: F('s') } }, [D(1)]: { water: 1 } } };
  const add = Object.fromEntries(C.plan(now2, then, false)); assert.deepEqual(Object.keys(add).sort(), ['days/' + D(2), 'days/' + D(3), 'main'].sort()); assert.deepEqual(Object.keys(add['days/' + D(2)]), ['food.b'], 'today’s own numbers stay'); assert.deepEqual(Object.keys(add.main), ['foods.x']);
  const ex = Object.fromEntries(C.plan(now2, then, true)); assert.equal(ex['days/' + D(2)].water, 4); assert.equal(ex['days/' + D(2)]['food.n'].__del, 1); assert.equal(ex['days/' + D(1)].water.__del, 1); assert.deepEqual(ex.main.goals, { steps: 5000 });
  assert.deepEqual(await C.unpack(await C.pack(then)), then); assert.ok((await C.pack({ a: 'roti '.repeat(5000) })).length < 2000, 'packed small');
});
