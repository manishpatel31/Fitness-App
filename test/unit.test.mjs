import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { APK, newer, changed } from '../src/android.js';
import * as P from '../src/plan.js'; import { FOODS, search, byId, safeK, STARTERS } from '../src/foods.js'; import { buildPrompt, parseAnswer, giveCodes } from '../src/notebook.js'; import { cleanCode, readProduct, firstAmount, portion } from '../src/packet.js';
import { asFields, applyFields, DEL } from '../src/store.js';
const me = { age: 30, sex: 'm', cm: 172, goalKg: 67.5, activity: 'desk', cond: [] };
const D = (n, o) => ({ [P.addDays('2026-12-28', -n)]: o }), log = { water: 1 };

test('target is gentle for every body the app accepts', () => {
  for (const sex of ['m', 'f']) for (let age = 18; age <= 80; age += 6) for (let cm = 140; cm <= 200; cm += 10) for (let kg = 40; kg <= 180; kg += 7) for (const activity of Object.keys(P.ACTIVITY)) {
    const p = P.plan({ ...me, sex, age, cm, activity, goalKg: 1 }, kg);
    assert.ok(p.kcal >= P.LIMITS.minKcal[sex], 'floor'); assert.ok(p.lo >= P.LIMITS.minKcal[sex], 'range floor');
    assert.ok(p.burn - p.kcal <= 500, 'deficit'); assert.ok(p.perWeek <= kg * 0.0076, 'pace');
    assert.ok(P.bmi(p.goal, cm) >= 19.99, 'goal never under the healthy range');
  }
});
test('sample person', () => { const p = P.plan(me, 84); assert.equal(p.kcal, 1850); assert.equal(p.mode, 'lose'); assert.equal(p.protein, 80); assert.equal(p.milestone, 79.8); });
test('no deficit when it would not be safe', () => {
  for (const c of ['pregnant', 'eating', 'diabetes', 'heart', 'kidney', 'liver', 'bp']) { const p = P.plan({ ...me, cond: [c] }, 84); assert.equal(p.mode, 'keep', c); assert.ok(p.kcal >= p.burn - 1); }
  assert.equal(P.plan({ ...me, cond: ['diabetes'], doctorOk: true }, 84).mode, 'lose');
  assert.equal(P.plan({ ...me, cond: ['pregnant'], doctorOk: true }, 84).mode, 'keep');
  assert.equal(P.plan({ ...me, age: 16 }, 84).mode, 'keep');
});
test('stops at the goal, lands softly, eases off when too fast', () => {
  assert.equal(P.plan(me, 67.5).why, 'goal'); assert.equal(P.plan(me, 66).mode, 'keep'); assert.ok(P.plan(me, 68.5).deficit <= 250);
  assert.ok(P.plan(me, 84, { tooFast: true }).kcal > P.plan(me, 84).kcal);
});
test('missed days never change the target', () => { const a = P.plan(me, P.currentKg({ ...D(1, { weight: { v: 84 } }) })), b = P.plan(me, P.currentKg({ ...D(20, { weight: { v: 84 } }) })); assert.equal(a.kcal, b.kcal); });
test('day ends at 3 am', () => { assert.equal(P.today(new Date(2026, 11, 29, 0, 40)), '2026-12-28'); assert.equal(P.today(new Date(2026, 11, 29, 3, 5)), '2026-12-29'); assert.equal(P.addDays('2026-12-31', 1), '2027-01-01'); });
test('streak allows two rest days in seven', () => {
  const now = '2026-12-28', mk = a => Object.assign({}, ...a.map(n => D(n, log)));
  assert.equal(P.streak(mk([0, 1, 2]), now).n, 3); assert.equal(P.streak(mk([1, 2, 3]), now).n, 3, 'today not logged yet');
  assert.equal(P.streak(mk([0, 3, 4]), now).n, 3, 'two misses'); assert.equal(P.streak(mk([0, 4, 5]), now).n, 1, 'three misses');
  assert.equal(P.streak(mk([5, 6]), now).n, 0); assert.equal(P.streak(mk([0, 2, 10, 11, 12]), now).n, 2, 'a new run starts clean'); assert.equal(P.streak(mk([5, 6]), now).best, 2);
});
test('a day with only a measurement counts', () => assert.equal(P.streak(D(0, { meas: { waist: { v: 90, t: 1 } } }), '2026-12-28').n, 1));
test('steps: walks after the typed total are added, Health Connect wins', () => {
  const d = { steps: { manual: { v: 4000, t: 10 } }, walks: { a: { steps: 1000, t: 5 }, b: { steps: 2000, t: 20 } } };
  assert.equal(P.stepsOf(d).v, 6000); d.steps.healthconnect = { v: 7000, t: 1 }; assert.deepEqual(P.stepsOf(d), { v: 7000, src: 'healthconnect' }); assert.equal(P.stepsOf({ walks: { a: { steps: 900, t: 1 } } }).v, 900);
});
test('health records are checked and repeatable', () => {
  const r = P.healthPatches([{ type: 'steps', date: '2026-12-28', value: 6120, source: 'healthconnect' }, { type: 'steps', date: 'bad', value: 1, source: 'x' }, { type: 'weight', date: '2026-12-28', value: 900, source: 'healthconnect' }, { type: 'workout', date: '2026-12-28', id: 'a.b/c', minutes: 20, source: 'healthconnect' }], 5);
  assert.equal(r.length, 2); assert.deepEqual(Object.keys(r[1].fields), ['workouts.he_abc']);
});
test('trend is the mean of seven days', () => { const t = P.trend(P.weights({ ...D(8, { weight: { v: 90 } }), ...D(1, { weight: { v: 82 } }), ...D(0, { weight: { v: 84 } }) })); assert.equal(t[2].avg, 83); });
test('too fast needs enough readings', () => { const f = k => Object.assign({}, ...Array.from({ length: 21 }, (_, i) => D(i, { weight: { v: 84 + i * k } }))); assert.equal(P.tooFast(f(0.2), '2026-12-28'), true); assert.equal(P.tooFast(f(0.05), '2026-12-28'), false); });
test('rewards never depend on calories or weight change', () => { const f = k => ({ food: { a: { m: 'b', k, q: 1 } }, weight: { v: 80 } }); assert.equal(P.pointsOf(f(100), {}), P.pointsOf(f(2000), {})); });
test('morning line is never scolding', () => { const t = P.plan(me, 84); for (const y of [undefined, { food: { a: { m: 'd', k: 4000, q: 1 } } }, { food: { a: { m: 'b', k: 100, q: 1 }, b: { m: 'l', k: 100, q: 1 }, c: { m: 'd', k: 100, q: 1 } } }]) { const s = P.checkin({ ...D(2, log), ...(y ? D(1, y) : {}) }, '2026-12-28', t); assert.doesNotMatch(s, /fail|bad|must|skip|less|burn|make up for/i); } });

test('dish list is sound and carries the 10% margin', () => {
  assert.equal(new Set(FOODS.map(f => f.id)).size, FOODS.length); assert.ok(FOODS.length > 220); assert.equal(byId.roti.k, 135); assert.equal(safeK(100), 110);
  for (const k of [2, 17, 45, 101, 333]) assert.ok(safeK(k) >= k * 1.1 - 1e-6);
  STARTERS.forEach(s => s.items.forEach(i => assert.ok(byId[i.id], i.id)));
});
test('search forgives spelling and respects diet', () => {
  const top = (q, d = 'n') => search(q, FOODS, d).map(f => f.id);
  assert.equal(top('chapati')[0], 'roti'); assert.ok(top('choka').includes('aloochokha')); assert.ok(top('machli').includes('fishcurry')); assert.ok(top('parantha').includes('sattuparatha')); assert.equal(top('anda')[0], 'egg'); assert.equal(top('chawal')[0], 'rice'); assert.ok(top('लौकी').includes('lauki'));
  assert.equal(top('chicken', 'v').length, 0); assert.ok(!top('anda', 'v').includes('egg'));
});
test('notebook answer: tolerant, checked, margin added', () => {
  const r = parseAnswer('Sure!\n```json\n{"halfstep":1,"foods":[{"name":"Litti <b>","kcal":200,"protein":6,"diet":"veg","oily":true,},{"name":"Bad","kcal":"x"},{"name":"Huge","kcal":99999}],"meals":[{"name":"Lunch","when":"lunch","items":[{"name":"Litti","qty":2}]}]}\n```');
  assert.equal(r.foods.length, 1); assert.equal(r.foods[0].k, 220); assert.ok(!/[<>]/.test(r.foods[0].n)); assert.equal(r.meals[0].m, 'l');
  assert.throws(() => parseAnswer('hello'), /first \{/); assert.throws(() => parseAnswer('{"foods":[{"name":"a"'), /No data|cut off/); assert.match(buildPrompt(['dal pitha'], 'n'), /1\. dal pitha/);
});
test('merging keeps both sides', () => {
  assert.deepEqual(asFields({ water: 3, food: { a: 1, b: 2 } }, { water: 5, food: { a: 9 } }), { 'food.b': 2 });
  assert.deepEqual(applyFields({ food: { a: { q: 1 }, b: { q: 1 } } }, { 'food.a': DEL, water: 2 }), { food: { b: { q: 1 } }, water: 2 });
});
test('Android app: versions match, only changed days are saved, counted steps are not a log', () => {
  const g = readFileSync(new URL('../android/app/build.gradle.kts', import.meta.url), 'utf8'); assert.equal(/versionName = "([^"]+)"/.exec(g)[1], APK.v); assert.ok(readFileSync(new URL('../' + APK.file, import.meta.url)).length > 5e5);
  assert.ok(newer('1.0.10', '1.0.9') && newer('1.1.0', '1.0.9') && !newer('1.0.0', '1.0.0') && !newer('1.0.0', '1.2.0'));
  const D = { a: { steps: { healthconnect: { v: 500 } } } }, r = (date, value) => ({ type: 'steps', date, value }); assert.deepEqual(changed([r('a', 500), r('a', 501), r('b', 0), r('c', 9)], D).map(x => x.value), [501, 9]);
  assert.equal(P.hasLog(D.a), false); assert.equal(P.hasLog({ steps: { manual: { v: 500, t: 1 } } }), true); assert.equal(P.hasLog({ walks: { a: { min: 10, steps: 900, t: 1 } } }), true); assert.equal(P.streak({ '2026-12-27': D.a, '2026-12-28': D.a }, '2026-12-28').n, 0);
});

test('barcodes: check digit, short and long forms', () => {
  assert.equal(cleanCode('8901491101837'), '8901491101837'); assert.equal(cleanCode(' 5449000 000996 '), '5449000000996'); assert.equal(cleanCode('96385074'), '96385074'); assert.equal(cleanCode('036000291452'), '0036000291452'); assert.equal(cleanCode('00036000291452'), '0036000291452');
  for (const x of ['8901491101838', '123', '', null, '0000000000000', 'abcdefgh', '890149110183<']) assert.equal(cleanCode(x), '');
});
test('product list: calories, kJ, wrong and missing numbers, margin, amounts', () => {
  const r = (nutriments, o = {}) => readProduct({ status: 1, product: { product_name: 'Masala <b>Munch', brands: 'Kurkure, PepsiCo', product_quantity: '40', product_quantity_unit: 'g', serving_quantity: 20, nutriments, ...o } });
  const a = r({ 'energy-kcal_100g': 558, proteins_100g: 6, carbohydrates_100g: 55, fat_100g: 35 }); assert.equal(a.n, 'Kurkure Masala b Munch'); assert.deepEqual(a.per, { k: 558, p: 6, ml: 0, one: 20, all: 40 }); assert.equal(a.odd, false);
  assert.equal(firstAmount(a.per), 40); assert.deepEqual(portion(a.per, 40), { u: '1 pack, 40 g', k: 250, p: 2.4 }); assert.equal(portion(a.per, 25).u, '25 g');   // 223 with 10% is 245.5, rounded up
  assert.equal(r({ energy_100g: 2255 }).per.k, 539); const kj = r({ 'energy-kcal_100g': 2255 }); assert.equal(kj.per.k, 539); assert.ok(kj.odd);
  const low = r({ 'energy-kcal_100g': 100, proteins_100g: 6, carbohydrates_100g: 55, fat_100g: 35 }); assert.equal(low.per.k, 559); assert.ok(low.odd); assert.equal(r({ proteins_100g: 6, carbohydrates_100g: 55, fat_100g: 35 }).per.k, 559);
  assert.equal(r({}).per, null); assert.equal(r({ 'energy-kcal_100g': 0 }).per.k, 0); assert.equal(readProduct({ status: 0 }), null); assert.equal(readProduct({ status: 1, product: {} }).n, ''); assert.equal(readProduct(null), null);
  assert.equal(r({ 'energy-kcal_100g': 44 }, { product_quantity: 750, product_quantity_unit: 'ml', serving_quantity: undefined }).per.ml, 1); assert.equal(firstAmount({ ml: 1, one: 0, all: 750 }), 200); assert.equal(r({ 'energy-kcal_100g': 44 }, { product_quantity: undefined, product_quantity_unit: undefined, serving_quantity: 330, serving_quantity_unit: 'ml' }).per.ml, 1); assert.equal(r({ 'energy-kcal_100g': 554 }, { product_name: 'Lays Classic', brands: 'Lay\'s' }).n, 'Lays Classic'); assert.equal(firstAmount({ one: 30, all: 400 }), 30);
});
test('packets in the notebook: prompt asks for the barcode, answer keeps or regains it', () => {
  const notes = [{ x: 'dal pitha' }, { x: 'Haldiram Aloo Bhujia 40 g, I had 1 pack', bc: '8901491101837' }], t = buildPrompt(notes, 'n'); assert.match(t, /2\. Haldiram.*\[packet, barcode 8901491101837\]/); assert.match(t, /"barcode":"8901491101837"/); assert.doesNotMatch(buildPrompt([{ x: 'dal' }], 'n'), /barcode/);
  const f = o => parseAnswer(JSON.stringify({ foods: o })).foods; assert.equal(f([{ name: 'A', kcal: 100, barcode: '8901491101837' }])[0].bc, '8901491101837'); assert.equal(f([{ name: 'A', kcal: 100, barcode: 'x' }])[0].bc, undefined);
  assert.equal(giveCodes(f([{ name: 'Aloo Bhujia', kcal: 250 }]), notes)[0].bc, '8901491101837'); assert.deepEqual(giveCodes(f([{ name: 'दाल', kcal: 90 }, { name: 'भुजिया', kcal: 250 }]), notes).map(x => x.bc), [undefined, '8901491101837']);
  assert.deepEqual(giveCodes(f([{ name: 'दाल', kcal: 90 }]), notes).map(x => x.bc), [undefined]); assert.equal(giveCodes(f([{ name: 'Other', kcal: 9, barcode: '5449000000996' }]), [notes[0]])[0].bc, undefined);
});

test('goals of the day are cheered once each, and eating less never is', async () => {
  const { reached } = await import('../src/cheer.js'), now = '2026-12-30', f = (k, ms) => Object.fromEntries(ms.map((m, i) => ['x' + i, { n: 'a', u: '1', k, p: 1, m, q: 1, t: 1 }])), t = { kcal: 1800, lo: 1700, hi: 1900 }, g = { water: 8, steps: 5000 }, r = (d, o, days = { [now]: d }) => reached(P, days, d, now, g, t, o).map(x => x[0]);
  assert.deepEqual(r({}), []); assert.deepEqual(r({ water: 8 }), ['water']); assert.deepEqual(r({ water: 8 }, { noWater: true }), []); assert.deepEqual(r({ steps: { manual: { v: 5000, t: 1 } } }), ['steps']);
  assert.deepEqual(r({ food: f(600, ['b', 'l', 'd']) }), ['food']); assert.deepEqual(r({ food: f(600, ['b', 'l', 'd']) }, { noK: true }), []); assert.deepEqual(r({ food: f(300, ['b', 'l', 'd']) }), []); assert.deepEqual(r({ food: f(900, ['b', 'l']) }), []);
  const y = { water: 2 }; assert.deepEqual(r(y, {}, { [now]: y, '2026-12-29': y }), ['streak']); assert.deepEqual(r({}, {}, { '2026-12-28': y, '2026-12-29': y }), []);
});
test('every dish gets a picture: by name, from an AI answer, or in its own colours', async () => {
  const { picOf, cleanPic, picUrl, ownDish, DISHES, LOOK } = await import('../src/pics.js'), of = n => picOf({ id: 'm1x', n });
  for (const [n, p] of [['Khaman dhokla', 'dhokla'], ['Dahi vada', 'dahivada'], ['Gulab jamun', 'gulabjamun'], ['Banana shake', 'shake'], ['Banana', 'banana'], ['Tacos', 'taco'], ['Vada pav', 'burger'], ['Zxqv', 'plate']]) assert.equal(of(n), p, n);
  assert.equal(picOf(byId.gulabjamun || FOODS.find(f => /gulab/i.test(f.n))), 'gulabjamun'); assert.equal(cleanPic(' Dhokla '), 'dhokla'); assert.equal(cleanPic('Squares #F2C230, #3E9B3A'), 'squares #f2c230 #3e9b3a');
  for (const x of ['trophy', 'plate', 'constructor #aabbcc', 'balls red', 'balls #aabbcc"/><script>', null, {}, 7]) assert.equal(cleanPic(x), '', String(x));
  assert.ok(picUrl('balls #aabbcc').length > 300 && picUrl('balls #aabbcc') !== picUrl('balls #112233') && !/NaN|undefined/.test(decodeURIComponent(picUrl('rolls #aabbcc #000000')))); assert.ok(DISHES.includes('dhokla') && LOOK.includes('dhokla') && buildPrompt(['x'], 'v').includes(LOOK));
  const f = parseAnswer(JSON.stringify({ foods: [{ name: 'Zxqv', kcal: 100, picture: 'balls #aabbcc #112233' }, { name: 'B', kcal: 100, picture: '<img>' }] })).foods; assert.equal(picOf({ id: 'm2', ...f[0] }), 'balls #aabbcc #112233'); assert.ok(!('pic' in f[1]));
  ownDish(id => id === 'm9' ? { pic: 'dhokla' } : null); assert.equal(picOf({ id: 'f1', fid: 'm9', n: 'Zxqv' }), 'dhokla'); ownDish(() => null);
});
test('the long walk: steps become kilometres on the real road, and the day of each arrival is known', async () => {
  const R = await import('../src/route.js'), pl = await import('../src/places.js'), { NAMES } = await import('../src/pics.js'), D = i => P.addDays('2026-12-01', i), st = v => ({ steps: { manual: { v, t: 1 } } });
  R.STOPS.forEach((s, i) => { assert.ok(i === 0 || s.km > R.STOPS[i - 1].km, s.n); assert.ok(pl.has(s.id) && NAMES.includes(s.p) && s.t.length < 260, s.n); assert.ok(!/NaN|undefined/.test(decodeURIComponent(pl.postcard(s.id))), s.n); });
  let j = R.journey({}, D(0), 172); assert.equal(j.steps, 0); assert.equal(j.next.id, 'golghar');
  const days = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [D(i), st(5000)])); days[D(9)] = st(99999); j = R.journey(days, D(4), 172);   // tomorrow does not count
  assert.equal(j.steps, 25000); assert.ok(Math.abs(j.km - 17.8) < .1, String(j.km)); assert.equal(j.last.id, 'sahib'); assert.equal(j.next.id, 'fatuha'); assert.equal(j.at.golghar, D(0)); assert.equal(j.at.sahib, D(2)); assert.ok(j.part > .5 && j.part < .6);
  assert.equal(R.journey({ [D(0)]: st(9e6) }, D(0), 172).next, null); assert.equal(R.pace(days, D(5), 4000), 5000); assert.equal(R.pace({}, D(5), 4000), 4000); assert.equal(R.daysTo(104, 5000, 172), 30); assert.ok(R.daysTo(5, 0, 172) < 30);
});
test('the ghost: the same weekday last week, at this hour, and never a scolding', async () => {
  const R = await import('../src/route.js'), now = '2026-12-29', st = v => ({ steps: { manual: { v, t: 1 } } }); assert.equal(R.ghost({}, now, 12), null);
  let g = R.ghost({ '2026-12-22': st(8000), '2026-12-28': st(2000) }, now, 14); assert.deepEqual([g.total, g.now, g.same], [8000, 4000, true]); g = R.ghost({ '2026-12-28': st(2000), '2026-12-27': st(4000) }, now, 22); assert.deepEqual([g.total, g.now, g.same], [3000, 3000, false]); assert.equal(R.ghost({ '2026-12-28': st(2000) }, now, 5).now, 0);
  g = { total: 8000, now: 4000, same: true }; assert.equal(R.race(8000, g, 14, 'last Tuesday')[0], 'won'); assert.match(R.race(5200, g, 14, 'last Tuesday')[1], /1,200 steps ahead of your ghost/); assert.match(R.race(3200, g, 14, 'x')[2], /about 8 minutes/); assert.match(R.race(100, g, 14, 'x')[2], /No need to catch it/); assert.match(R.race(3200, g, 21.5, 'x')[2], /Rest is fine/);
});
test('the shelf fills with the average, and nothing is ever taken off it', async () => {
  const { shelf, THINGS, thingUrl } = await import('../src/shelf.js'), w = l => Object.fromEntries(l.map((v, i) => [P.addDays('2026-10-01', i * 7), { weight: { v, t: 1 } }]));
  THINGS.forEach((t, i) => { assert.ok(!i || t.kg > THINGS[i - 1].kg); assert.ok(!/NaN|undefined/.test(decodeURIComponent(thingUrl(t)))); });
  let s = shelf({}, 84); assert.equal(s.on.length, 0); assert.equal(s.next.kg, .5); s = shelf(w([84, 83.4, 82.4, 81]), 84); assert.deepEqual(s.on.map(t => t.kg), [.5, 1, 1.5, 2, 3]); assert.equal(s.on[4].d, '2026-10-22'); assert.equal(s.next.kg, 4);
  s = shelf(w([84, 81, 83.8]), 84); assert.equal(s.on.length, 5); assert.ok(s.now < .3); assert.equal(shelf(w([84, 86]), 84).on.length, 0);
  assert.equal(shelf({ '2026-10-01': { weight: { v: 84 } }, '2026-10-02': { weight: { v: 82 } } }, 84).on.length, 2);   // one low day counts only as the average
});
test('the envelopes: right steps, no repeats, stories in order, late steps still count', async () => {
  const N = await import('../src/news.js'), st = v => ({ steps: { manual: { v, t: 1 } } }), put = (days, out) => { for (const [d, f] of Object.entries(out)) { days[d] = days[d] || {}; days[d].news = days[d].news || {}; for (const k in f) days[d].news[k.slice(5)] = f[k]; } };
  assert.deepEqual(N.slots(5000).map(x => x[1]), [500, 1500, 3000, 4000, 5000]); assert.deepEqual(N.slots(3000).map(x => x[1]), [500, 900, 1800, 2400, 3000]); for (const g of [2000, 4500, 8000, 12000]) assert.ok(N.slots(g).every((x, i, a) => !i || x[1] > a[i - 1][1]), String(g));
  const from = '2027-01-01', days = {}, m = { news: {} }; days['2026-12-31'] = st(9000); days[from] = st(1499); let o = N.hand(days, from, from, 5000, m); assert.deepEqual(o, { [from]: { 'news.a': 'i.0' } }); put(days, o); assert.deepEqual(N.hand(days, from, from, 5000, m), {});
  assert.equal(N.ahead(1499, 5000).left, 1); assert.equal(N.ahead(5000, 5000), null); days[from] = { ...days[from], ...st(5200) }; put(days, N.hand(days, P.addDays(from, 1), from, 5000, m)); assert.equal(N.got(days).length, 5); assert.equal(days[from].news.c, 't1.0'); assert.equal(days[from].news.e, 's.golghar');
  for (let i = 1; i < 28; i++) { const d = P.addDays(from, i); days[d] = st(6000); put(days, N.hand(days, d, from, 5000, m)); } const all = N.got(days), ids = all.map(x => x.id); assert.equal(ids.length, 140); assert.equal(new Set(ids).size, 140, 'four full weeks without a repeat'); assert.ok(all.every(x => N.piece(x.id, m)));
  assert.deepEqual(all.filter(x => x.s === 'c').map(x => x.id), Array.from({ length: 28 }, (_, i) => `${['t1', 't3', 't9', 't5'][Math.floor(i / 7)]}.${i % 7}`)); const k = ids.filter(x => x.startsWith('k.')); assert.deepEqual(k, k.map((_, i) => 'k.' + i)); assert.deepEqual(N.low(m, new Set(ids)), { t: false, k: false }); assert.deepEqual([...new Set(all.filter(x => x.s === 'a').map(x => x.id[0]))], ['i', 'w']); const mid = { '2026-12-31': { ...st(9000), news: { c: 't2.0' } }, [from]: st(3000) }; assert.equal(N.hand(mid, from, from, 5000, m)[from]['news.c'], 't2.1', 'a story that has begun goes on');
  for (let i = 28; i < 150; i++) { const d = P.addDays(from, i); days[d] = st(6000); put(days, N.hand(days, d, from, 5000, m)); } assert.ok(N.got(days).every(x => N.piece(x.id, m)), 'never empty, even when all is read');
  const q = { '2027-01-01': st(6000) }; o = N.hand(q, from, from, 5000, { news: { off: { t: 1, i: 1, w: 1, f: 1, s: 1 } } })[from]; assert.ok(!Object.values(o).some(x => /^[tiwfs]/.test(x)), JSON.stringify(o));
});
test('every written piece is clean and every place has a secret', async () => {
  const D = await import('../src/news-data.js'), { STOPS } = await import('../src/route.js'); assert.deepEqual(Object.keys(D.SECRETS), STOPS.map(s => s.id));
  const text = [...D.FACTS, ...D.HISTORY, ...D.FILMS, ...D.COLONY, ...D.TIPS, ...D.HEALTH, ...D.JOKES, ...D.RIDDLES.flat(), ...Object.values(D.SECRETS), ...Object.values(D.TALES).flatMap(t => t.c)]; assert.equal(new Set(text).size, text.length); for (const x of text) { assert.ok(x.length > 5 && x === x.trim(), x); assert.doesNotMatch(x, /[—<>]|calor|\bdiet\b|weight loss|undefined|  /i, x); } for (const t of Object.values(D.TALES)) assert.equal(t.c.length, 7);
});
test('the Sunday paper: own numbers, kind words, nothing about weight when it should not', async () => {
  const N = await import('../src/news.js'), from = '2026-12-29', sun = '2027-01-10', days = {}, o = { from, goal: 5000, cm: 172, noK: false, weight: true }; assert.equal(N.firstIssue(from), '2027-01-03'); assert.deepEqual(N.issues('2027-01-12', from), ['2027-01-10', '2027-01-03']); assert.deepEqual(N.issues('2027-01-02', from), []); assert.deepEqual(N.issues('2027-01-03', '2027-01-03'), []);
  for (let i = 1; i <= 14; i++) days[P.addDays(sun, -i)] = { steps: { manual: { v: i <= 7 ? 6000 : 4000, t: 1 } }, water: 4, weight: { v: 80 + i * .1, t: 1 }, news: { a: 'k.1', ao: 1, c: 't1.3' } }; let p = N.paper(sun, days, {}, o); const get = (p, k) => (p.list.find(x => x[0] === k) || [])[1] || '';
  assert.equal(p.no, 2); assert.equal(p.sum, 42000); assert.match(p.lead, /42,000 steps/); assert.match(get(p, 'Sport'), /You 7, Ghost 0/); assert.match(get(p, 'City'), /goal fell on 7 days/); assert.match(get(p, 'Water board'), /28 glasses/); assert.match(get(p, 'Markets'), /0\.\d kg lower/); assert.equal(p.gossip.id, 'k.1'); assert.equal(p.tale, null, 'a chapter that is not opened yet is not told');
  p = N.paper(sun, days, {}, { ...o, noK: true, weight: false }); assert.ok(!get(p, 'Markets') && !get(p, 'Sport')); p = N.paper(sun, {}, {}, o); assert.equal(p.sum, 0); assert.doesNotMatch(JSON.stringify(p), /NaN|undefined|Infinity/); assert.match(p.lead, /no hurry/);
});
test('new pieces from the coach: only good ones are kept, and they come after the written ones', async () => {
  const N = await import('../src/news.js'), c = Array.from({ length: 7 }, (_, i) => `Chapter ${i + 1}: ` + 'Ravi walked on and heard the bell again. '.repeat(8)), ok = N.readNews('t', '```json\n' + JSON.stringify({ title: 'The *bell*', chapters: c }) + '\n```', {}); assert.equal(ok.n, 'The bell'); assert.equal(ok.c.length, 7); assert.ok(ok.c[0].startsWith('Ravi'));
  assert.equal(N.readNews('t', JSON.stringify({ title: 'x', chapters: c.slice(0, 3) }), {}), null); assert.equal(N.readNews('t', JSON.stringify({ title: 'x', chapters: [...c.slice(0, 6), c[0] + ' He counted calories.'] }), {}), null); assert.equal(N.readNews('t', 'sorry', {}), null);
  const g = N.readNews('k', JSON.stringify({ parts: Array(8).fill('Mishra ji ne aaj phir ek naya notice lagaya, sab padhne aaye.') }), {}), m = { news: { tales: { xa: ok }, more: { xb: g } } }; assert.equal(N.tales(m).pop().id, 'xa'); assert.equal(N.piece('xa.2', m).n, 2); assert.equal(N.stock('k', m).pop(), 'xb.7'); assert.match(N.piece('xb.0', m).sub, /part 49/); assert.doesNotMatch(N.newsPrompt('t', m).msg + N.newsPrompt('k', m).msg, /undefined/);
});
test('novels: one part a day, the place in each book is kept, late steps of a day count once', async () => {
  const N = await import('../src/news.js'), { DAYS } = await import('../src/book-days.js'), B = await import('../src/book.js'), { readFileSync } = await import('node:fs'), st = (v, n) => ({ steps: { manual: { v, t: 1 } }, ...(n ? { news: { n, no: 1 } } : {}) }), a = '2027-01-01', b = '2027-01-02', c = '2027-01-03';
  assert.equal(N.novelAt(5000), 2000); assert.equal(N.novelAt(3000), 1200); assert.equal(N.novelAt(12000), 2000); assert.equal(N.handNovel({ [a]: st(1999) }, a, 5000, 'oz', 27), ''); assert.equal(N.handNovel({ [a]: st(2000) }, a, 5000, 'oz', 27), 'oz.0'); assert.equal(N.handNovel({ [a]: st(2000, 'oz.0') }, a, 5000, 'oz', 27), '');
  const d = { [a]: st(4000, 'oz.0'), [b]: st(4000, 'hound.0'), [c]: st(4000) }; assert.equal(N.handNovel(d, c, 5000, 'oz', 27), 'oz.1'); assert.equal(N.handNovel(d, c, 5000, 'hound', 28), 'hound.1'); assert.equal(N.handNovel({ [a]: st(4000, 'oz.26'), [b]: st(4000) }, b, 5000, 'oz', 27), ''); assert.equal(N.handNovel(d, c, 5000, '', 0), ''); assert.deepEqual(N.got(d), []);
  assert.deepEqual(Object.keys(DAYS).sort(), B.SHELF.map(x => x.id).sort()); for (const x of B.SHELF) { const j = JSON.parse(readFileSync(new URL(`../books/${x.id}.json`, import.meta.url))); assert.equal(j.c.length, DAYS[x.id], x.id); assert.ok(j.c.every(p => p[2].length > 200 && p[2].length < 26000 && !/<\/?\w|&\w+;/.test(p[2])), x.id); }
});
test('a book file of your own: EPUB and TXT are read, locked and wrong files are explained', async () => {
  const B = await import('../src/book.js'), { deflateRawSync } = await import('node:zlib'), u = s => new TextEncoder().encode(s), body = (t, n) => `<html><head><title>x</title></head><body><h2>${t}</h2>${('<p>Ravi &amp; Meera walked on, <i>slowly</i>, and nobody said a word about it.</p>').repeat(n)}</body></html>`;
  const zip = files => { const out = [], dir = []; let at = 0; for (const [n, s] of Object.entries(files)) { const raw = Buffer.from(s), z = deflateRawSync(raw), h = Buffer.alloc(30), e = Buffer.alloc(46), name = Buffer.from(n); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(name.length, 26); e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(8, 10); e.writeUInt32LE(z.length, 20); e.writeUInt32LE(raw.length, 24); e.writeUInt16LE(name.length, 28); e.writeUInt32LE(at, 42); out.push(h, name, z); dir.push(e, name); at += 30 + name.length + z.length; } const c = Buffer.concat(dir), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(c.length, 12); end.writeUInt32LE(at, 16); return new Uint8Array(Buffer.concat([...out, c, end])); };
  const files = { mimetype: 'application/epub+zip', 'META-INF/container.xml': '<container><rootfiles><rootfile full-path="OEBPS/a.opf" media-type="x"/></rootfiles></container>', 'OEBPS/a.opf': '<package><metadata><dc:title>Two &amp; Half</dc:title><dc:creator id="c">A. Writer</dc:creator></metadata><manifest><item id="c0" href="text/copy.xhtml" media-type="application/xhtml+xml"/><item id="c1" href="text/one%201.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="text/two.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c0"/><itemref idref="c1"/><itemref idref="c2"/></spine></package>', 'OEBPS/text/copy.xhtml': body('Copyright', 2) + 'All rights reserved', 'OEBPS/text/one 1.xhtml': body('The start', 40), 'OEBPS/text/two.xhtml': body('The long one', 400) };
  const b = await B.readFile('x.epub', zip(files)); assert.equal(b.n, 'Two & Half'); assert.equal(b.by, 'A. Writer'); assert.deepEqual(b.c.map(x => x.slice(0, 2)), [['The start', ''], ['The long one', 'part 1 of 2'], ['The long one', 'part 2 of 2']]); assert.match(b.c[0][2], /^Ravi & Meera walked on, slowly, and/);
  const w = n => 'word '.repeat(n).trim(); assert.deepEqual(B.join([['Prologue', '', w(100)], ['One', 'part 1 of 2', w(900)], ['One', 'part 2 of 2', w(900)], ['Two', '', w(500)], ['Note', '', w(20)]]).map(x => x.slice(0, 2)), [['Prologue and One', 'part 1 of 2'], ['One', 'part 2 of 2'], ['Two and Note', '']]);
  await assert.rejects(B.readFile('x.epub', zip({ ...files, 'META-INF/encryption.xml': '<e><CipherReference URI="OEBPS/text/two.xhtml"/></e>' })), /locked by the shop/); await assert.rejects(B.readFile('x.docx', u('hello')), /PDF, EPUB and TXT/); await assert.rejects(B.readFile('x.epub', u('PK nothing here at all, really')), /damaged/);
  const t = await B.readFile('my_great-book.txt', u('Chapter 1\n\n' + 'One two three four five six seven.\n\n'.repeat(80) + 'CHAPTER 2\n\n' + 'Eight nine ten eleven twelve.\n\n'.repeat(100))); assert.equal(t.n, 'my great book'); assert.deepEqual(t.c.map(x => x[0]), ['Chapter 1', 'CHAPTER 2']);
  const x = B.pageText('<body><h1>A</h1><p>x<script>bad()</script> &lt;img onerror=1&gt;</p></body>'); assert.deepEqual(x.p, ['x <img onerror=1>']);   // shown through esc() on the page
});
test('a PDF: lines become paragraphs, page numbers and headers go, chapters from the list or from the headings', async () => {
  const B = await import('../src/book.js'), L = (x, y, w, s, h = 12) => ({ x, y, w, h, s }), page = (n, top) => [L(200, 780, 100, 'MY GREAT NOVEL', 9), ...(top ? [L(280, 740, 60, top, 20)] : []), L(90, 700, 410, 'She opened the old green door and looked inside, but no-'), L(72, 684, 200, 'body was there. ') , L(276, 684, 224, 'She waited in the long dark hall and'), L(72, 668, 100, 'then went home.'), L(90, 652, 120, '‘Hello?’ she said.'), ...Array.from({ length: 12 }, (_, i) => L(90, 636 - i * 16, 380, `Line ${i} is a full sentence that stands alone here.`)), L(72, 60, 430, 'The last line of this page does not end, it goes on over'), L(300, 30, 10, String(n), 9)];
  const pages = Array.from({ length: 12 }, (_, i) => page(i + 1, i % 3 === 0 ? `Chapter ${i / 3 + 1}` : '')); const c = B.fromPages(pages); assert.deepEqual(c.map(x => x[0]), ['Chapter 1', 'Chapter 2', 'Chapter 3', 'Chapter 4']); const t = c[0][2].split('\n'); assert.equal(t[0], 'She opened the old green door and looked inside, but nobody was there. She waited in the long dark hall and then went home.'); assert.equal(t[1], '‘Hello?’ she said.'); assert.ok(!/MY GREAT|^\d+$/m.test(c[0][2]));
  const m = B.fromPages(pages, [{ n: 'Copyright', p: 0, y: 800 }, { n: '1', p: 3, y: 800 }, { n: 'The end', p: 6, y: null }]); assert.deepEqual(m.map(x => x[0]), ['Chapter 1', 'The end']);
  const j = B.fromPages(pages.map(q => q.filter(x => x.h !== 20))); assert.equal(j.length, 1);
  await assert.rejects(B.readFile('x.pdf', new Uint8Array([37, 80, 68, 70, 45, 49]), undefined, { getDocument: () => ({ promise: Promise.reject(Object.assign(new Error('x'), { name: 'PasswordException' })) }) }), /password/);
});
