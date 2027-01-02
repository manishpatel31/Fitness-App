import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as B from '../src/body.js'; import { INFO, HOWTO } from '../src/body-data.js'; import { summary } from '../src/coach-core.js'; import * as P from '../src/plan.js';
const page = JSON.parse(readFileSync(new URL('./report-words.json', import.meta.url), 'utf8')), WANT = { kg: 90, score: 74, bmi: 30.17, ob: 'I Obesity', age: 35, fat: 27.1, fatKg: 24.39, sub: 23.1, visc: 13.4, lvl: 'Fat', mus: 62.25, musP: 69.17, skP: 46.2, skKg: 41.58, bone: 3.36, lean: 65.61, wat: 52.3, watKg: 47.07, proKg: 15.18, proP: 16.87, bmr: 1787, ideal: 65.6, tgt: 77, wC: -13, fC: -13, mC: 0, nP: 89, nC: 223, nF: 60 };
const near = (v, w, why) => { for (const k in w) typeof w[k] === 'string' ? assert.equal(v[k], w[k], why + ' ' + k) : assert.ok(Math.abs(v[k] - w[k]) < .011, `${why} ${k}: ${v[k]} is not ${w[k]}`); };
const read = (words, w = page.w, name = '') => B.readReport({ words, w, name });

test('report: all 29 values are read from the words of a real layout, and who it is for', () => {
  assert.equal(B.VALUES.length, 29); for (const words of [page.words, page.phone]) { const r = read(words, page.w, 'DrTrust-11-20-2026_071500.jpeg'); near(r.v, WANT, 'read'); assert.equal(r.found, 29); assert.deepEqual([r.flags, r.calc], [[], []]); assert.equal(r.date, '2026-11-20'); assert.deepEqual(r.who, { age: 31, cm: 172.7, sex: 'm' }); assert.equal(r.r.score, 'Good'); assert.equal(r.r.sub, 'High'); assert.equal(r.r.bone, 'Standard'); }
});
test('report: smaller, shaken, or with joined lines it reads the same, and never something wrong', () => {
  for (const s of [.42, .63, 1.5]) near(read(page.phone.map(([t, x, y, w, h, l]) => [t, x * s, y * s, w * s, h * s, l]), page.w * s).v, WANT, 'size ' + s);
  let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647 - .5; for (let i = 0; i < 40; i++) near(read(page[i % 2 ? 'words' : 'phone'].map(([t, x, y, w, h, l]) => [t, x + rnd() * 10, y + rnd() * 8, w, h, l])).v, WANT, 'shaken ' + i);
  const rows = page.words.map(([t, x, y, w, h]) => [t, x, y, w, h, Math.round(y / 14)]); near(read(rows).v, { kg: 90, fat: 27.1, fatKg: 24.39, lean: 65.61, wat: 52.3 }, 'one line across all boxes');
  let wrong = 0, miss = 0; for (let i = 0; i < page.words.length; i++) { const r = read(page.words.filter((_, j) => j !== i)); for (const k in WANT) { if (r.v[k] === undefined) miss++; else if (typeof WANT[k] === 'number' ? Math.abs(r.v[k] - WANT[k]) > 3.1 : r.v[k] !== WANT[k]) { wrong++; console.log('without', page.words[i][0], k, r.v[k]); } } } assert.ok(wrong < 3, wrong + ' wrong'); assert.ok(miss < 45, miss + ' missing, one lost word must not cost more than its own value');
});
test('report: a picture of something else gives nothing', () => { assert.equal(read([['Hello', 10, 10, 90, 20, 1], ['500', 10, 50, 40, 20, 2]]).found, 0); assert.equal(B.readReport({}).found, 0); assert.equal(B.readReport().found, 0); });
test('sums: a lost decimal point is put back, gaps are filled, and a wrong number is named', () => {
  assert.equal(B.mend({ ...WANT, mus: 6225 }).v.mus, 62.25); assert.equal(B.mend({ ...WANT, fat: 2.71 }).v.fat, 27.1); assert.deepEqual(B.mend({ ...WANT, fat: 21.7 }).flags, ['fat']); assert.equal(B.hint({ ...WANT, fat: 21.7 }, 'fat', ['fat']), 27.1);
  const m = B.mend({ kg: 90, fat: 27.1, musP: 69.17, wat: 52.3 }); near(m.v, { fatKg: 24.39, lean: 65.61, mus: 62.25, bone: 3.36, watKg: 47.07, bmr: 1787 }, 'filled'); assert.ok(m.calc.includes('lean')); assert.deepEqual(m.flags, []); const g = B.mend({ kg: 90, fat: 500 }); assert.equal(g.v.fat, 50); assert.deepEqual(g.flags, ['fat'], 'only a guess'); assert.equal(B.mend({ kg: 90, age: 900 }).v.age, undefined);
});
test('date: from the file name of Dr Trust or of a screenshot, never an impossible one', () => { assert.equal(B.whenOf('Screenshot_20261120-071500_DrTrust.jpg').date, '2026-11-20'); assert.equal(B.whenOf('DrTrust-01-02-2027_013000.jpeg').date, '2027-01-01', 'the day ends at 3 am'); for (const n of ['', 'photo.jpg', 'x-14-40-2026_990000.jpg']) assert.equal(B.whenOf(n).date, ''); });

const rep = (kg, fat, more = {}) => ({ scale: { v: B.mend({ kg, fat, musP: 100 - fat - 3.7, wat: 52, visc: 13, bmr: 1787, ...more }).v, who: {}, r: {}, t: 1 } }), T = { goal: 75, mode: 'lose', protein: 100, perWeek: .5, burn: 2400 }, about = (days, now, o = {}) => B.insights(B.reports(days), { p: { sex: 'm', age: 31, cm: 173, ...o.p }, T: { ...T, ...o.T }, log: { protein: 0, steps: 0, work: 3, days: 9, ...o.log }, now });
test('insights: fat, muscle and water are told apart', () => {
  const ids = l => l.map(x => x.id); assert.ok(ids(about({ '2027-01-01': rep(90, 27.1) }, '2027-01-02')).includes('line'));
  const good = about({ '2027-01-01': rep(90, 27.1), '2027-02-01': rep(87, 24.9) }, '2027-02-01'); assert.match(good[0].t, /% of what you lost was fat/); assert.equal(good[0].tone, 'good');
  const lost = about({ '2027-01-01': rep(90, 27.1), '2027-02-01': rep(87, 27.1) }, '2027-02-01'); assert.equal(lost[0].id, 'muscle'); assert.match(lost[0].x, /strength exercises/);
  const jump = about({ '2027-01-01': rep(90, 27.1), '2027-01-02': rep(91.4, 27.1) }, '2027-01-02'); assert.equal(jump[0].id, 'water'); assert.match(jump[0].t, /1.4 kg more in one day/);
  const swap = about({ '2027-01-01': rep(90, 27.1), '2027-02-01': rep(90, 25.6) }, '2027-02-01'); assert.equal(swap[0].id, 'swap'); assert.ok(ids(about({ '2027-01-01': rep(90, 27.1) }, '2027-03-01')).includes('old'));
  assert.ok(ids(about({ '2027-01-01': rep(90, 27.1) }, '2027-01-01', { T: { goal: 66 } })).includes('goal')); assert.ok(ids(about({ '2027-01-01': { scale: { ...rep(90, 27.1).scale, who: { cm: 165 } } } }, '2027-01-01')).includes('who')); assert.ok(ids(about({ '2027-01-01': rep(90, 27.1) }, '2027-01-01', { log: { protein: 50 } })).includes('protein'));
});
test('change: small moves mean nothing, and many reports are averaged at the ends', () => {
  assert.equal(B.verdict('fat', .3), 'same'); assert.equal(B.verdict('fat', -1), 'better'); assert.equal(B.verdict('fat', 1), 'worse'); assert.equal(B.verdict('mus', -1), 'worse'); assert.equal(B.verdict('bmr', -90), 'moved');
  const days = {}; [90, 91.5, 90.2, 89.5, 88.9, 88, 88.4].forEach((kg, i) => { days[P.addDays('2027-01-01', i * 3)] = rep(kg, 27); }); const e = B.ends(B.reports(days), 'kg'); assert.equal(e.from, 90.75); assert.equal(e.to, 88.2);
});
test('texts: every value has all its parts, for man and woman, with and without the other numbers', () => {
  const v = WANT; for (const sex of ['m', 'f']) for (const data of [v, null]) for (const mode of ['lose', 'keep']) for (const q of B.VALUES) {
    const only = data || { kg: 90, [q.k]: v[q.k] }, x = { v: only, r: {}, who: {}, p: { sex, age: 31, cm: 173 }, T: { ...T, mode, protein: mode === 'keep' ? 0 : 100 }, log: { protein: 0, steps: 0, work: 0 }, L: B.lines(sex), veg: sex === 'f', f: n => n.toFixed(1), n: n => String(Math.round(n)), at: p => B.kgAtFat(only.lean, p), wk: k => k > .5 ? Math.ceil(k / .5) : 0 }, i = INFO[q.k], way = ['down', 'up', 'steady'].filter(h => i[h]);
    assert.equal(way.length, 1, q.k); assert.ok(HOWTO[way[0]] && i.what.length > 25 && i.tips.length); const all = [i.what, i.me(x), ...i[way[0]](x), ...i.tips]; assert.ok(i.me(x).length > 15, q.k); for (const t of all) assert.ok(typeof t === 'string' && !/undefined|NaN|null|Infinity|\[object/.test(t), q.k + ': ' + t); }
});
test('coach: sees the report only when it may', () => {
  const days = { '2027-01-01': rep(90, 27.1), '2027-02-01': rep(87, 24.9) }, o = { days, p: { sex: 'm', age: 31, cm: 173, activity: 'desk', diet: 'n' }, t: { ...T, lo: 1800, hi: 2000 }, goals: { steps: 6000 }, now: '2027-02-01' }; assert.match(summary(o), /Body report .* body fat 24.9%.*First report, 31 days ago: weight 90 kg/); assert.doesNotMatch(summary(o), /undefined/);
  for (const x of [{ share: { body: false } }, { share: { weight: false } }, { noK: true }]) assert.doesNotMatch(summary({ ...o, ...x }), /Body report|body fat/);
});
test('the body age is proven by "4y older" and the own age, or it is marked', () => {
  const go = (swap, more = {}) => B.readReport({ words: page.phone.map(w => swap[w[0]] === null ? null : [swap[w[0]] || w[0], ...w.slice(1)]).filter(Boolean), w: page.w, my: { age: 31 }, ...more }), at = r => [r.v.age, r.who.age, r.flags.includes('age')];
  assert.deepEqual(at(go({})), [35, 31, false]); assert.deepEqual(at(go({ 31: '37' })), [35, 31, false], 'own age misread'); assert.deepEqual(at(go({ 31: null })), [35, 31, false]);
  const bad = go({ 35: '85' }); assert.deepEqual(at(bad), [85, 31, true]); assert.match(bad.why.age, /4 years older than 31, which makes 35/);
  const gone = go({ 35: null }); assert.deepEqual(at(gone), [35, 31, true], 'only one proof, so it is marked'); assert.ok(gone.calc.includes('age'));
  for (const t of ['4 y', '4y.', '14 y']) { const r = go({ 35: null, '4y': t }); assert.ok(r.v.age === 35 || r.v.age === undefined || r.flags.includes('age'), t + ' became ' + r.v.age); }
  assert.deepEqual(at(go({ '4y': null })), [35, 31, true], 'nothing to prove it with'); assert.deepEqual(at(go({ '4y': '2y', older: 'younger', 35: '29' })), [29, 31, false]); assert.deepEqual(at(go({ 31: '36', '4y': 'Sy', 35: '41' }, { my: { age: 36 } })), [41, 36, false], 'S is a 5');
  assert.equal(go({ 31: '81', '4y': null }).who.age, undefined, 'an own age that cannot be right is dropped');
});
test('values without an exact sum are held against their neighbours and the last report', () => {
  const go = (swap, more = {}) => B.readReport({ words: page.phone.map(w => [swap[w[0]] || w[0], ...w.slice(1)]), w: page.w, my: { age: 31 }, ...more }), last = go({}).v;
  assert.deepEqual(go({}, { last }).flags, []); assert.equal(go({ '1787.00': '1737.00' }).v.bmr, 1787, 'the report says it twice'); assert.deepEqual(go({ '30.17': '36.17' }).flags, ['bmi']); assert.deepEqual(go({ '65.60': '85.60' }).flags, ['ideal']); assert.deepEqual(go({ 223: '228' }).flags, []); assert.deepEqual(go({ 223: '273' }).flags, ['nP', 'nC', 'nF']);
  const far = go({ '13.40': '18.40', '74no0': '14no0' }, { last }); assert.deepEqual(far.flags.sort(), ['score', 'visc']); assert.match(far.why.visc, /last report said 13\.4/); assert.deepEqual(go({ '23.10': '28.10' }).flags, ['sub']);
});
