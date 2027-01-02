import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../src/plan.js'; import * as L from '../src/lamps.js'; import * as W from '../src/slip.js'; import * as M from '../src/measure.js'; import { gift, piece, hand, got } from '../src/news.js'; import { dayPart, ghost } from '../src/route.js'; import { screen, scolds } from '../src/safety.js';
const now = '2027-02-14', D = n => P.addDays(now, -n), F = m => ({ m, n: 'Roti', u: '1', q: 1, k: 120, p: 3, t: 1 }), log = { food: { a: F('l') } }, days = l => Object.fromEntries(l.map(n => [D(n), { ...log }])), run = (from, to) => Array.from({ length: from - to + 1 }, (_, i) => from - i);

test('the sentence, the small size, and own words', () => {
  assert.equal(L.sentence({ when: 'dinner', act: 'walk' }), 'After dinner, I walk for 2 minutes'); assert.equal(L.small({ act: 'walk' }), 'walk to the door and back'); assert.equal(L.sentence({ when: 'after I lock the door', act: 'do 5 wall push-ups' }), 'After I lock the door, I do 5 wall push-ups'); assert.match(L.small({ act: 'do 5 wall push-ups' }), /first half minute/);
  for (const [a, b] of Object.values(L.ACTS)) for (const s of [a, b]) { assert.equal(screen(`After dinner, I ${s}.`, { floor: 1500 }).cut.length, 0); assert.doesNotMatch(s, /skip|less|stop|not /); }
});
test('a lamp for every day it was done, none ever goes out', () => {
  const m = { habits: { a: { act: 'walk', when: 'dinner', t: 1, end: '2027-01-20' }, b: { act: 'water', when: 'lunch', t: 2, from: D(10) } } }, d = { [D(40)]: { hab: { a: 'full' } }, [D(5)]: { hab: { b: 'small' } }, [D(3)]: { hab: { b: 'full' } }, [D(1)]: {} };
  assert.equal(L.current(m).id, 'b'); assert.equal(L.current({}), null); assert.equal(L.lamps(d), 3); assert.equal(L.timesOf(d, 'b'), 2); assert.deepEqual(L.posts(23), { tall: 2, low: 3 }); assert.deepEqual(L.posts(500), { tall: 14, low: 0 });
  assert.ok(P.hasLog(d[D(5)]), 'the lamp is a log, so it keeps the streak'); assert.ok(P.hasLog({ big: 1 })); assert.deepEqual([L.health(d, now, L.current(m)).hard, L.health(d, now, { id: 'b', from: D(3) }).hard], [true, false]);
  const many = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [D(i), { hab: { b: 'full' } }])); assert.equal(L.health(many, now, { id: 'b', from: D(70) }).ripe, true); assert.equal(L.health(many, now, { id: 'b', from: D(70), ask: 80 }).ripe, false);
});
test('two doors: morning until noon, evening from an hour before, closed after any workout', () => {
  const r = { time: '20:30', days: [1, 3, 5] }; assert.equal(L.door(10, {}, r, 1), 'm'); assert.equal(L.door(13, {}, r, 1), ''); assert.equal(L.door(19.6, {}, r, 1), 'e'); assert.equal(L.door(24.5, {}, r, 1), 'e'); assert.equal(L.door(21, {}, r, 2), ''); assert.equal(L.door(21, { workouts: { a: { min: 5 } } }, r, 1), 'done'); assert.equal(M.REMIND.work.time, '20:00', 'no more seven in the morning');
});
test('guess first: the proof is counted from his own days, also when he was right', () => {
  const d = Object.fromEntries([[1, 3], [2, 2], [2, 4], [4, 1], [3, 5]].map(([a, b], i) => [D(9 - i), { guess: { x: { a, b } } }])); assert.deepEqual(L.proofOf(d), { n: 4, up: 3, text: 'On your last 4 low guesses, it was better 3 times.' }); assert.equal(L.proofOf({ [D(1)]: { guess: { x: { a: 1, b: 2 } } } }), null);
  assert.match(L.verdict(1, 3), /Better/); assert.match(L.verdict(2, 2), /right/); assert.match(L.verdict(4, 2), /You can stop here/); assert.ok(!scolds(L.verdict(4, 2)));
});
test('the gift is new every time, and the same story goes on from day to day', () => {
  const d = {}, m = {}; const seen = []; for (let i = 20; i > 0; i--) { const id = gift(d, m); assert.ok(piece(id, m), id); assert.ok(!seen.includes(id)); seen.push(id); d[D(i)] = { 'news': { g: id, go: 1 } }; }
  const tales = seen.filter(x => x.startsWith('t')); assert.equal(tales.length, 10); assert.equal(tales[0].split('.')[0], tales[1].split('.')[0]); assert.equal(tales[1].split('.')[1], '1');
  const h = hand({ ...d, [now]: { steps: { manual: { v: 9000 } } } }, now, D(30), 5000, m); assert.ok(Object.values(h[now]).every(id => !seen.includes(id)), 'an envelope never repeats a gift'); assert.equal(got(d).length, 20);
});
test('a slip is noticed early: two quiet days, a thin week, or the scale', () => {
  assert.equal(W.slipping(days(run(30, 1)), now), null); assert.deepEqual(W.slipping(days(run(30, 3)), now), { why: 'quiet', n: 2 }); assert.equal(W.slipping(days([...run(40, 8), 7, 5, 1]), now).why, 'fewer'); assert.equal(W.slipping(days(run(10, 4)), now), null, 'new users have no slip yet'); assert.equal(W.slipping(days([60, 50, 40, 30]), now), null, 'nothing to fall back from');
  const s = days(run(40, 1)); for (const n of [30, 25, 20, 15, 10]) s[D(n)].weight = { v: 88, t: 1 }; assert.equal(W.slipping(s, now).why, 'scale'); assert.equal(W.slipping(s, now, { noK: true }), null);
  assert.equal(W.slipping(days(run(30, 3)), now, { holds: { a: { from: D(3), to: now } } }), null, 'a pause is not a slip');
});
test('the card: at most seven days, closed when he says so, not again within two weeks', () => {
  const d = days([...run(40, 5), 1]), ways = { a: { from: D(2), why: 'quiet' } }, c = W.card(d, now, ways); assert.equal(c.back, 1); assert.equal(c.fresh, undefined); assert.equal(W.card(d, now, { a: { ...ways.a, shut: 1 } }), null);
  const q = days(run(40, 3)); assert.equal(W.card(q, now, {}).fresh, 1); assert.equal(W.card(q, now, { a: { from: D(10), why: 'quiet' } }), null); assert.equal(W.card(q, now, { a: { from: D(20), why: 'quiet' } }).fresh, 1); assert.equal(W.card(q, now, { a: { from: D(20) }, b: { from: D(40) } }).often, true, 'three in sixty days: a doctor, not will');
});
test('the knock sits three days ahead; pauses are counted', () => { assert.equal(W.knockDay('2027-02-14'), 3); assert.equal(W.knockDay('2027-02-18'), 0); assert.equal(W.pausedDays({ a: { from: D(9), to: D(3) } }, now), 7); });
test('new ideas ring at most once a day, and never on top of his own reminders', () => {
  const all = [0, 1, 2, 3, 4, 5, 6], asked = [{ id: 'dinner', time: '21:00', days: all }], r = M.oneRing(asked, [{ id: 'habit', time: '20:50', days: all, pri: 2 }, { id: 'bed', time: '23:30', days: all, pri: 5 }, { id: 'knock', time: '19:00', days: [3], pri: 9 }]);
  assert.deepEqual(r.map(x => [x.id, x.days.join('')]), [['bed', '012456'], ['knock', '3']]); assert.equal(r.reduce((n, x) => n + x.days.length, 0), 7); assert.deepEqual(M.oneRing(asked, [{ id: 'habit', time: '21:10', days: all, pri: 2 }]), [], 'too close to dinner'); assert.deepEqual(M.oneRing([], []), []);
});
test('the ghost wakes up when he does', () => { assert.equal(dayPart(14), .5); assert.equal(dayPart(9.25, [9.25, 24.75]), 0); assert.equal(dayPart(.5, [9.25, 24.75]) > .97, true); const g = { [D(7)]: { steps: { manual: { v: 8000 } } } }; assert.ok(ghost(g, now, 10, [9.25, 24.75]).now < 500); });
