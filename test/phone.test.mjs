// What comes from the phone: taps on notifications, several pictures, the plan and the log of the kitchen alarm.
import test from 'node:test'; import assert from 'node:assert/strict';
import { meals, act, fields, stack } from '../src/phone.js'; import { planFor, story, PROVEN } from '../src/wake.js'; import { oneRing } from '../src/measure.js'; import { mins } from '../src/sleep.js';
const day = '2027-01-04', e = (data, o = {}) => ({ id: 'ab12cd34', day, t: 1000, data: typeof data === 'string' ? data : JSON.stringify(data), ...o });
const list = [{ id: 'u:1', n: 'Arhar dal, Roti ×3, Mixed vegetable sabzi', items: [{ id: 'arhardal', n: 'Arhar dal', u: '1 katori', q: 1, k: 180, p: 9 }, { id: 'roti', n: 'Roti', u: '1 piece', q: 3, k: 110, p: 3 }] }, { id: 'p:2', n: 'Khichdi', items: [{ id: 'kh', n: 'Khichdi', u: '1 plate', q: 1, k: 300, p: 8 }] }, { id: 'p:3', n: 'Third', items: [] }];
test('buttons of the dinner ring: at most two, short, and everything needed is inside', () => {
  const a = meals(list, 'd', 'Dinner', false); assert.equal(a.length, 2); assert.ok(a[0].t.length <= 25, a[0].t); assert.equal(a[0].kcal, 510); assert.equal(a[0].say, 'Dinner is logged'); assert.equal(meals(list, 'd', 'Dinner', true)[0].kcal, 0);
  const f = fields(e(a[0].data)); assert.equal(f.what, 'food'); assert.deepEqual(Object.values(f.set).map(x => [x.n, x.q, x.k, x.m, x.fid, x.src]), [['Arhar dal', 1, 180, 'd', 'arhardal', 'list'], ['Roti', 3, 110, 'd', 'roti', 'list']]);
});
test('the same tap read twice writes the same fields, two taps do not', () => {
  const d = meals(list, 'd', 'Dinner')[1].data; assert.deepEqual(fields(e(d)), fields(e(d))); assert.notDeepEqual(Object.keys(fields(e(d)).set), Object.keys(fields(e(d, { id: 'ffff0000' })).set));
});
test('habit, workout, good night', () => {
  assert.deepEqual(fields(e(act('Did it', 'x', { do: 'hab', id: 'h1', v: 'full' }).data), {}).set, { 'hab.h1': 'full' }); assert.deepEqual(fields(e({ do: 'hab', id: 'h1', v: 'small' }), { hab: { h1: 'full' } }).set, {}, 'a lit lamp is not made smaller');
  assert.deepEqual(Object.values(fields(e({ do: 'work', min: 5 })).set)[0], { min: 5, n: '5 easy minutes', src: 'manual', t: 1000 }); assert.deepEqual(fields(e({ do: 'night' })).set, { 'slp.in': 1000 });
});
test('nonsense from the phone writes nothing', () => {
  for (const x of ['', '{', 'null', '5', { do: 'wipe' }, { do: 'food', m: 'd', items: [] }, { do: 'food', m: 'x', items: [{ n: 'a', k: 1, q: 1 }] }, { do: 'food', m: 'd', items: [{ n: 'a', k: -5, q: 1 }, { n: 'b', k: 'x', q: 1 }, { n: 'c', k: 9, q: 0 }] }, { do: 'hab', id: 'a.b' }, { do: 'work', min: 0 }, { do: 'work', min: 1e9 }]) assert.equal(fields(e(x)), null, JSON.stringify(x));
  assert.equal(fields(e({ do: 'night' }, { day: 'x' })), null); assert.equal(fields(e({ do: 'night' }, { id: 'a.b.c' })), null);
});
test('several pictures become one page: below each other, same width, no shared line', () => {
  const r = stack([{ words: [['Hb', 10, 10, 40, 20, 0], ['13', 60, 10, 20, 20, 0]], w: 500, h: 800, name: 'a' }, { error: 'picture' }, { words: [['TSH', 20, 20, 80, 40, 0]], w: 1000, h: 1000, big: { words: [['TSH', 40, 40, 160, 80, 3]], w: 2000, h: 2000 } }]);
  assert.equal(r.many, 2); assert.equal(r.h, 1300); assert.deepEqual(r.words[2], ['TSH', 10, 810, 40, 20, 2]); assert.deepEqual(r.big.words.map(w => w[2]), [10, 10, 810]); assert.ok(r.big.words[2][5] > r.big.words[1][5]); assert.equal(stack([{ error: 'x' }]).error, 'picture');
});
test('a ring keeps one per day, and the plan for the kitchen alarm is off until a packet is chosen', () => {
  assert.equal(oneRing([], [{ id: 'bed', time: '23:00', days: [1], title: 'a', text: 'b' }]).length, 1);
  assert.deepEqual(planFor({ on: 1, code: '8901234567894', what: 'the salt packet' }, mins('09:00'), true), { on: true, up: '09:00', min: 450, code: '8901234567894', what: 'the salt packet' });
  for (const a of [[{}, mins('09:00'), true], [{ on: 1, what: 'x' }, null, true], [{ on: 1, what: 'x' }, mins('09:00'), false], [{ on: 0, what: 'x' }, mins('09:00'), true], [undefined, null, false]]) assert.equal(planFor(...a).on, false);
});
test('the ring log in plain words, newest first', () => {
  const l = story([{ due: 1, rang: 60000, off: 60000 * 4, how: 'scan' }, { due: 2, rang: 60000, off: 60000 * 12, how: 'sum' }, { due: 3, rang: 60000, off: 9e6, how: 'slept' }, { due: 4, rang: 0, off: 0, how: 'off' }], t => 'd' + t);
  assert.deepEqual(l.map(x => [x.d, x.ok, x.text]), [['d4', false, 'The phone was off'], ['d3', false, 'It rang, nobody came'], ['d2', true, 'Stopped with three sums after 11 min'], ['d1', true, 'Stopped in the kitchen after 3 min']]); assert.ok(PROVEN >= 7); assert.deepEqual(story(undefined, x => x), []);
});
