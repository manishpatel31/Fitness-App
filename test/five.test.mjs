// The five newer things: dishes from a picture, the detective, the time machine, the pace behind it, and the monthly check-up.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { dishFor, readMenu, fits, bestOf, asOut, firstQty, dishKey, MORE, listed } from '../src/menu.js'; import { solve } from '../src/case.js'; import { future, on } from '../src/future.js'; import { pace } from '../src/measure.js'; import { checkup, months, pdfOf } from '../src/checkup.js'; import { addDays, plan } from '../src/plan.js'; import { FOODS } from '../src/foods.js';

const N = '2027-02-14', F = (id, n, q, k, m, p = 5, t = 1) => ({ fid: id, n, q, k, m, p, t, src: 'list' }), id = s => { const d = dishFor(s); return d ? d.f.id + (d.sure ? '' : '?') : null; };
const me = { age: 31, sex: 'm', cm: 173, goalKg: 74, startKg: 91, activity: 'desk', cond: [] };
const month = (n = 60) => { const o = {}; for (let i = n; i > 0; i--) { const d = addDays(N, -i); o[d] = { food: { a: F('poha', 'Poha', 1, 320, 'b'), b: F('rice', 'Rice', 1, 220, 'l'), c: F('roti', 'Roti', 2, 135, 'd') }, water: 8, steps: { manual: { v: 6000, t: 1 } } }; } return o; }, weigh = (o, l) => { for (const [d, v, t] of l) (o[d] = o[d] || {}).weight = { v, t: t || Date.parse(d + 'T01:40:00Z'), src: 'you' }; return o; };

test('dishes: every restaurant dish has sane numbers and its own id', () => {
  const ids = [...FOODS, ...MORE].map(f => f.id); assert.equal(new Set(ids).size, ids.length);
  for (const f of MORE) { assert.ok(f.k >= 20 && f.k <= 1500, f.n + f.k); assert.ok(f.p * 4 <= f.k * 1.02, `${f.n}: protein ${f.p} g does not fit in ${f.k} kcal`); assert.ok(f.u && ['v', 'e', 'n'].includes(f.diet), f.n); assert.equal(listed(f.id), f); }
  for (const f of MORE) assert.equal(dishFor(f.n)?.f.id, f.id, `${f.n} must find itself`);
});
test('dishes: names as menus write them', () => {
  for (const [s, want] of [['Hyderabadi Chicken Dum Biryani', 'x_chickenbiryani|chickenbiryani|biryani'], ['Aloo Tikki Burger', ''], ['Veg Biryani', ''], ['BUTTER NAAN', ''], ['Tandoori Roti', ''], ['Brownie With Ice Cream', 'x_brownieice']]) { const r = id(s); assert.ok(r, s); if (want) assert.ok(want.split('|').includes(r), `${s} -> ${r}`); }
  assert.match(dishFor('Aloo Tikki Burger').f.n, /burger/i); assert.equal(dishFor('Delivery partner'), null); assert.match(dishFor('Non-veg thali').f.n, /^Non-veg/); assert.equal(dishFor('Non Veg Biryani').f.diet, 'n'); assert.equal(dishFor(''), null);
  const c = dishFor('Chicken Lemon Rice'); assert.ok(!c || c.f.diet === 'n' || !c.sure, 'chicken is never taken for a dish without meat');
});
test('dishes: a restaurant plate counts more than one from home, never less', () => { for (const f of FOODS) assert.ok(asOut(f).k >= f.k, f.n); assert.ok(asOut(FOODS.find(f => f.id === 'poha')).k > FOODS.find(f => f.id === 'poha').k); });
const real = JSON.parse(fs.readFileSync(new URL('./menu-words.json', import.meta.url)));
test('menus: what the phone really read from an app menu', () => {
  const m = readMenu(real.app), n = m.list.map(x => x.n); assert.equal(m.order, false); assert.deepEqual(n, ['Paneer Butter Masala', 'Dal Makhani', 'Hyderabadi Chicken Dum Biryani', 'Chicken Tikka', 'Garlic Naan', 'Paneer Lababdar', 'Chocolate Brownie With Ice Cream']); assert.ok(m.list.every(x => x.f && x.f.k > 100)); assert.equal(m.list.find(x => /Lababdar/.test(x.n)).sure, false, 'a guess is marked');
  assert.ok(!readMenu(real.app, { veg: true }).list.some(x => /Chicken/.test(x.n)));
});
test('menus: an order has its numbers, a printed menu its columns', () => {
  const o = readMenu(real.order); assert.equal(o.order, true); assert.ok(o.list.length >= 3 && o.list.every(x => x.f && x.q >= 1), JSON.stringify(o.list.map(x => [x.n, x.q]))); assert.ok(o.list.some(x => x.q > 1));
  const p = readMenu(real.print); assert.equal(p.order, false); assert.equal(p.list.length, 22, p.list.map(x => x.n).join()); assert.ok(p.list.every(x => x.f && x.price), 'headings are no dishes, and each price sits with its own dish'); assert.equal(p.list.find(x => x.n === 'Chicken Curry').price, 180); assert.equal(p.list.find(x => x.n === 'Masala Chai').price, 25);
});
test('menus: a correction is remembered by the name of the dish, and nonsense gives nothing', () => {
  const k = dishKey('Dal Makhani'), own = { id: 'c_own', n: 'Dal of Sharma ji', u: '1 bowl', k: 333, p: 9, g: 'mine' }, m = readMenu(real.app, { known: { [k]: { f: 'c_own', q: 2 } }, find: i => i === 'c_own' ? own : listed(i) }).list.find(x => x.key === k); assert.equal(m.f.k, 333); assert.equal(m.q, 2); assert.equal(m.sure, true);
  assert.deepEqual(readMenu({ words: [], w: 100 }).list, []); assert.deepEqual(readMenu({ words: [['Invoice', 10, 10, 90, 20, 1], ['450', 10, 40, 40, 20, 2]], w: 800 }).list, []); assert.deepEqual(readMenu({}).list, []);
});
test('menus: a body report never turns into a menu', () => { const r = JSON.parse(fs.readFileSync(new URL('./report-words.json', import.meta.url))); assert.deepEqual(readMenu({ words: r.phone, w: r.w, h: r.h }).list.filter(x => x.f).map(x => x.n), []); });
test('fits: yes, half or big, and the best one has the most protein for its calories', () => {
  assert.equal(fits(300, 900, 1900), 'yes'); assert.equal(fits(700, 500, 1900), 'half'); assert.equal(fits(1400, 200, 1900), 'big'); assert.equal(fits(100, -300, 1900), 'yes', 'a small thing always fits: nobody is told to skip a meal');
  const L = readMenu(real.app).list, b = bestOf(L, 900, 1900); assert.ok(b && b.f.p >= 8); assert.equal(bestOf([], 900, 1900), null); assert.ok(firstQty(b.f) >= .5);
});

test('detective: fewer than two weigh-ins, no case', () => { assert.equal(solve(N, weigh(month(), [['2027-02-12', 89.2]]), {}), null); assert.equal(solve(N, {}, {}), null); });
test('detective: a small change is a quiet week', () => { const c = solve(N, weigh(month(), [['2027-02-10', 89], ['2027-02-12', 89.1]]), {}); assert.ok(c.quiet && c.text); });
test('detective: salty food before a jump is the first suspect, and words stay kind', () => {
  const o = weigh(month(), [['2027-02-08', 89], ['2027-02-10', 89], ['2027-02-11', 89.9]]); o['2027-02-10'].food.x = F('kurkure', 'Kurkure', 2, 250, 's'); const c = solve(N, o, { burn: 2300 }); assert.equal(c.kind, 'up'); assert.equal(c.culprit, 'salt'); assert.ok(c.suspects.length >= 3); assert.ok(c.suspects.some(s => s.id === c.culprit));
  const all = JSON.stringify(c); assert.ok(!/undefined|NaN|\[object|sleep/i.test(all), all); assert.ok(!/fault|shame|bad food|cheat|guilt/i.test(all));
});
test('detective: a drop has suspects too', () => { const c = solve(N, weigh(month(), [['2027-02-10', 89.6], ['2027-02-12', 88.8]]), { burn: 2300 }); assert.equal(c.kind, 'down'); assert.ok(c.suspects.some(s => s.id === c.culprit)); assert.ok(!/undefined|NaN/.test(JSON.stringify(c))); });

const ws = (n, per, from = 88) => Array.from({ length: n }, (_, i) => ({ d: addDays(N, -2 * (n - 1 - i)), v: from + 2 * (n - 1 - i) * per + (((n - i) * 37) % 11 - 5) / 20 }));
test('pace: needs weigh-ins over time, and tells how sure it is', () => { assert.equal(pace(ws(2, .06), N), null); const p = pace(ws(20, .06), N); assert.ok(Math.abs(p.rate * (p.rate < 0 ? -1 : 1) - .06) < .03, JSON.stringify(p)); assert.ok(p.give > 0); });
test('time machine: goes toward the goal, the range opens with time, less food or more steps come earlier', () => {
  const l = ws(20, .06), a = future(me, 88, l, N, [], {}), s = future(me, 88, l, N, [], { steps: 1 }), r = future(me, 88, l, N, [], { roti: 1 }); assert.equal(a.from, 'own'); const w = a.weeks; assert.ok(w[4].hi - w[4].lo <= w[20].hi - w[20].lo + 1e-9); assert.ok(w.every(x => x.lo <= x.hi && x.lo >= me.goalKg - .01)); assert.ok(a.reach && a.reach.a <= a.reach.b); assert.ok(s.reach.b <= a.reach.b && r.reach.b <= a.reach.b);
  const p = on(a, 30); assert.ok(p.lo <= p.hi && p.lo < 88 && p.lo > 80);
});
test('time machine: never faster than is safe, and works from the plan with few weigh-ins', () => {
  const fast = future(me, 88, ws(20, .3), N, [], { steps: 1, roti: 1 }), w = fast.weeks; for (let i = 1; i < w.length; i++) assert.ok(w[i - 1].lo - w[i].lo <= w[i - 1].lo * .0085 + .02, `week ${i}: ${w[i - 1].lo} -> ${w[i].lo}`);
  const f = future(me, 88, ws(2, .06), N, [], {}); assert.equal(f.from, 'plan'); assert.ok(f.weeks.length > 10); const up = future(me, 88, ws(20, -.05), N, [], {}); assert.ok(!/NaN/.test(JSON.stringify(up)));
});

test('check-up: compares a month with the one before', () => {
  const o = weigh(month(), [['2027-01-05', 90], ['2027-01-20', 89.4], ['2027-01-30', 89], ['2027-02-05', 88.6], ['2027-02-12', 88]]); o['2027-01-10'].meas = { waist: { v: 101, t: 1 } }; o['2027-02-10'].meas = { waist: { v: 99, t: 1 } }; o['2027-02-01'].workouts = { a: { min: 12, n: 'Home', t: 1 } }; o['2027-02-02'].food = { a: F('chai', 'Chai', 1, 95, 'b') };
  const c = checkup(o, '2027-02', N, { goals: { steps: 5000, water: 8 }, target: plan(me, 88), cm: 173 }), r = n => c.rows.find(x => x.n === n); assert.equal(c.name, 'February 2027'); assert.equal(c.open, true); assert.equal(c.logged, 13); assert.equal(c.total, 14); assert.match(r('Weight').a, /^88\.\d kg$/); assert.match(r('Weight').c, /^−/); assert.equal(r('Waist').c, '−2.0 cm'); assert.equal(r('Steps a day').a, '6,000'); assert.equal(r('Steps a day').c, 'the same');
  assert.match(r('Food a day').a, /810 kcal/); assert.match(r('Food a day').note, /12 logged days/, 'a day with only tea is not a day of food'); assert.match(r('Workouts').a, /1 day, 12 min/); assert.ok(!/undefined|NaN|null/.test(JSON.stringify(c.rows) + c.says.join())); assert.ok(c.says.some(s => /waist is 2\.0 cm smaller/.test(s)));
  assert.deepEqual(months(o, N), ['2027-02', '2027-01', '2026-12']);
});
test('check-up: no weight, food or body numbers for someone who asked not to see them', () => { const o = weigh(month(), [['2027-02-05', 88.6], ['2027-02-12', 88]]), c = checkup(o, '2027-02', N, { goals: { steps: 5000, water: 8 }, target: plan(me, 88), cm: 173, noK: true }); assert.ok(!/kcal|kg|BMI|fat/i.test(JSON.stringify([c.rows, c.says]))); assert.deepEqual(c.w, []); });
test('check-up: an empty month and the last day of a year', () => { const c = checkup({}, '2026-12', '2027-01-03', { goals: { steps: 5000, water: 8 }, target: plan(me, 88), cm: 173 }); assert.deepEqual(c.rows, []); assert.equal(c.to, '2026-12-31'); assert.equal(c.before, 'November 2026'); });
test('check-up: the PDF is a whole file with one A4 page', () => {
  const j = new Uint8Array([255, 216, 255, 217]), p = pdfOf(j, 1240, 2086, 'Check-up (Feb)'), s = Buffer.from(p).toString('latin1'); assert.match(s, /^%PDF-1\.4/); assert.match(s, /%%EOF\n$/); const x = +/startxref\n(\d+)/.exec(s)[1]; assert.equal(s.slice(x, x + 4), 'xref'); for (const m of s.slice(x).matchAll(/(\d{10}) 00000 n/g)) assert.match(s.slice(+m[1], +m[1] + 9), /^\d 0 obj/); assert.ok(!/@/.test(s));
});
