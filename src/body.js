// The body report from a smart scale (Dr Trust): reading the picture's words, checking that the numbers fit together, and what they say.
// No screen and no storage here. The words come from the phone's own text reader; the picture itself never reaches this file.
import * as P from './plan.js';

/** Every value of the report. k key, n name, u unit, g group, lo/hi what is possible, d decimals, same: a change smaller than this means nothing, good: which way is better. */
export const VALUES = [
  { k: 'kg', n: 'Weight', u: 'kg', g: 'w', lo: 25, hi: 300, d: 2, same: .4, good: 'down' },
  { k: 'score', n: 'Body score', u: 'of 100', g: 'w', lo: 1, hi: 100, d: 0, same: 1, good: 'up' },
  { k: 'bmi', n: 'BMI', u: '', g: 'w', lo: 10, hi: 80, d: 2, same: .2, good: 'down' },
  { k: 'ob', n: 'Obesity grade', text: 1, u: '', g: 'w' },
  { k: 'age', n: 'Body age', u: 'years', g: 'w', lo: 8, hi: 100, d: 0, same: 1, good: 'down' },
  { k: 'fat', n: 'Body fat', u: '%', g: 'f', lo: 3, hi: 70, d: 2, same: .7, good: 'down' },
  { k: 'fatKg', n: 'Fat mass', u: 'kg', g: 'f', lo: 1, hi: 200, d: 2, same: .7, good: 'down' },
  { k: 'sub', n: 'Subcutaneous fat', u: '%', g: 'f', lo: 1, hi: 65, d: 2, same: .7, good: 'down' },
  { k: 'visc', n: 'Visceral fat', u: 'level', g: 'f', lo: 1, hi: 60, d: 2, same: .5, good: 'down' },
  { k: 'lvl', n: 'Obesity level', text: 1, u: '', g: 'f' },
  { k: 'mus', n: 'Muscle mass', u: 'kg', g: 'm', lo: 10, hi: 150, d: 2, same: .8, good: 'keep' },
  { k: 'musP', n: 'Muscle rate', u: '%', g: 'm', lo: 20, hi: 95, d: 2, same: .7, good: 'up' },
  { k: 'skP', n: 'Skeletal muscle', u: '%', g: 'm', lo: 10, hi: 75, d: 2, same: .6, good: 'up' },
  { k: 'skKg', n: 'Skeletal muscle mass', u: 'kg', g: 'm', lo: 5, hi: 110, d: 2, same: .7, good: 'keep' },
  { k: 'bone', n: 'Bone mass', u: 'kg', g: 'm', lo: .5, hi: 8, d: 2, same: .15, good: '' },
  { k: 'lean', n: 'Weight without fat', u: 'kg', g: 'm', lo: 15, hi: 160, d: 2, same: .8, good: 'keep' },
  { k: 'wat', n: 'Body water', u: '%', g: 'a', lo: 20, hi: 80, d: 2, same: .7, good: 'up' },
  { k: 'watKg', n: 'Water weight', u: 'kg', g: 'a', lo: 8, hi: 130, d: 2, same: .8, good: '' },
  { k: 'proKg', n: 'Protein mass', u: 'kg', g: 'a', lo: 2, hi: 50, d: 2, same: .3, good: 'keep' },
  { k: 'proP', n: 'Protein', u: '%', g: 'a', lo: 5, hi: 35, d: 2, same: .3, good: 'up' },
  { k: 'bmr', n: 'BMR', u: 'kcal', g: 'e', lo: 600, hi: 4500, d: 0, same: 20, good: '' },
  { k: 'ideal', n: 'Ideal body weight', u: 'kg', g: 'e', lo: 25, hi: 150, d: 2, same: .3, good: '' },
  { k: 'tgt', n: 'Recommended target', u: 'kg', g: 'e', lo: 25, hi: 200, d: 1, same: .5, good: '' },
  { k: 'wC', n: 'Weight control', u: 'kg', g: 'e', lo: -150, hi: 80, d: 1, same: .5, good: '' },
  { k: 'fC', n: 'Fat control', u: 'kg', g: 'e', lo: -150, hi: 60, d: 1, same: .5, good: '' },
  { k: 'mC', n: 'Muscle control', u: 'kg', g: 'e', lo: -60, hi: 60, d: 1, same: .5, good: '' },
  { k: 'nP', n: 'Protein a day', u: 'g', g: 'n', lo: 10, hi: 400, d: 0, same: 3, good: '' },
  { k: 'nC', n: 'Carbs a day', u: 'g', g: 'n', lo: 20, hi: 800, d: 0, same: 5, good: '' },
  { k: 'nF', n: 'Fats a day', u: 'g', g: 'n', lo: 5, hi: 300, d: 0, same: 3, good: '' },
];
export const GROUPS = [['w', 'Weight', 'scale'], ['f', 'Fat', 'flame'], ['m', 'Muscle and bone', 'work'], ['a', 'Water and protein', 'water'], ['e', 'Energy and goal', 'prog'], ['n', 'Food', 'food']];
export const byKey = Object.fromEntries(VALUES.map(x => [x.k, x]));
const r2 = n => Math.round(n * 100) / 100, has = (v, ...ks) => ks.every(k => typeof v[k] === 'number');
/** The number as the report writes it, without empty decimals. */
export const show = (k, v) => v == null ? '–' : typeof v === 'string' ? v : byKey[k].d === 0 ? Math.round(v).toLocaleString('en-IN') : String(r2(v)).replace('-', '−');

// ---------- do the numbers fit together? ----------
/** The scale works most values out from a few, so each sum below must hold. [the value, what it needs, how, how far it may be off] */
const SUMS = [
  ['fatKg', ['kg', 'fat'], v => v.kg * v.fat / 100, .08], ['lean', ['kg', 'fatKg'], v => v.kg - v.fatKg, .08], ['mus', ['kg', 'musP'], v => v.kg * v.musP / 100, .08],
  ['skKg', ['kg', 'skP'], v => v.kg * v.skP / 100, .08], ['watKg', ['kg', 'wat'], v => v.kg * v.wat / 100, .08], ['proKg', ['kg', 'proP'], v => v.kg * v.proP / 100, .08],
  ['bone', ['lean', 'mus'], v => v.lean - v.mus, .08], ['wC', ['tgt', 'kg'], v => v.tgt - v.kg, .12],
  // the same sums the other way round, for filling a gap
  ['fat', ['kg', 'fatKg'], v => v.fatKg / v.kg * 100, .08], ['fatKg', ['kg', 'lean'], v => v.kg - v.lean, .08], ['musP', ['kg', 'mus'], v => v.mus / v.kg * 100, .08], ['skP', ['kg', 'skKg'], v => v.skKg / v.kg * 100, .08],
  ['wat', ['kg', 'watKg'], v => v.watKg / v.kg * 100, .08], ['proP', ['kg', 'proKg'], v => v.proKg / v.kg * 100, .08], ['mus', ['lean', 'bone'], v => v.lean - v.bone, .08], ['tgt', ['kg', 'wC'], v => v.kg + v.wC, .12],
  ['bmr', ['lean'], v => Math.round(370 + 21.6 * v.lean), 40],
];
const sumsOf = v => SUMS.slice(0, 8).filter(([k, n]) => has(v, k, ...n)).map(([k, n, f, t]) => ({ ks: [k, ...n], ok: Math.abs(f(v) - v[k]) <= t }));
const count = (v, k) => { const s = sumsOf(v).filter(x => x.ks.includes(k)); return { good: s.filter(x => x.ok).length, bad: s.filter(x => !x.ok).length }; };
/** Repairs a lost decimal point when the sums prove it, fills gaps, and names what still does not fit. Returns { v, calc: worked out here, flags: please look }. */
export function mend(raw) {
  const v = { ...raw }, calc = [], flags = new Set();
  for (const { k, lo, hi, text, d } of VALUES) { if (text || v[k] == null) continue; if (v[k] > hi && d) { const t = [10, 100].map(n => r2(v[k] / n)).find(x => x >= lo && x <= hi && (count({ ...v, [k]: x }, k).good || !sumsOf({ ...v, [k]: x }).some(s => s.ks.includes(k)))); if (t) { v[k] = t; if (!count(v, k).good) flags.add(k); } } if (v[k] < lo || v[k] > hi) delete v[k]; }
  for (const s of sumsOf(v).filter(x => !x.ok)) for (const k of s.ks) { const now = count(v, k); if (now.bad && !now.good) { const t = [v[k] / 10, v[k] / 100, v[k] * 10, v[k] * 100].map(r2).find(x => { const c = count({ ...v, [k]: x }, k); return c.good && !c.bad; }); if (t) v[k] = t; } }
  for (let round = 0; round < 3; round++) for (const [k, n, f] of SUMS) if (v[k] == null && has(v, ...n)) { const x = r2(f(v)), b = byKey[k]; if (x >= b.lo && x <= b.hi) { v[k] = b.d === 1 ? P.r1(x) : x; calc.push(k); } }
  for (const s of sumsOf(v).filter(x => !x.ok)) { const w = s.ks.filter(k => !count(v, k).good); (w.length ? w : s.ks).forEach(k => flags.add(k)); }
  return { v, calc, flags: [...flags] };
}
/** What the other numbers say this value should be, or null. */
export function hint(v, k, flags) { for (const [q, n, f, t] of SUMS) if (q === k && has(v, ...n) && !n.some(x => flags.includes(x))) { const x = r2(f(v)); if (Math.abs(x - v[k]) > t) return x; } return null; }

// ---------- the words of the picture ----------
const plain = s => s.toLowerCase().replace(/[^a-z]/g, '');
/** How many letters differ, up to 4. */
function off(a, b) { if (Math.abs(a.length - b.length) > 3) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(q[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
const LABEL = { weight: 'kg', bodyscore: 'score', bmi: 'bmi', obesity: 'ob', bodyage: 'age', bodyfat: 'fat', fatmass: 'fatKg', subcutaneousfat: 'sub', visceralfat: 'visc', obesitylevel: 'lvl', musclemass: 'mus', musclerate: 'musP', skeletalmuscle: 'skP', skeletalmusclemass: 'skKg', bonemass: 'bone', weightwithoutfat: 'lean', fatfreemass: 'lean', bodywater: 'wat', waterweight: 'watKg', proteinmass: 'proKg', protein: 'proP', bmr: 'bmr', idealbodyweight: 'ideal', recommendedtargetweight: 'tgt', recommendedtargetwei: 'tgt', recommendedtarget: 'tgt', targetweight: 'tgt', weightcontrol: 'wC', fatcontrol: 'fC', musclecontrol: 'mC', carbs: 'nC', fats: 'nF' };
const keyOf = t => { const p = plain(t); if (LABEL[p]) return [LABEL[p], 0]; let best = ['', 9]; if (p.length > 4) for (const l in LABEL) if (l.length > 4) { const n = off(p, l); if (n < best[1]) best = [LABEL[l], n]; } return best[1] <= (p.length > 9 ? 3 : 1) ? best : ['', 9]; };
/** A number at the start of a piece of text. The reader sometimes sees O for 0, or l for 1. */
function numOf(s) { const m = /^\s*([-–−]?)\s*([\dOoIl|][\dOoIl|.,]*)(.*)$/.exec(s); if (!m || !/\d/.test(m[2])) return null; const t = m[2].replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.').replace(/\.$/, ''); return /^\d+(\.\d+)?$/.test(t) && !/^\s*(?!kcal|years|grams)[a-z]{4,}/i.test(m[3]) && !/^\s*y\b|older|younger/i.test(m[3]) ? { v: (m[1] ? -1 : 1) * +t, unit: m[3].trim() } : null; }
const RATE = ['excellent', 'standard', 'normal', 'good', 'high', 'low', 'obese', 'overweight', 'insufficient', 'adequate', 'healthy', 'poor', 'average', 'fat', 'thin', 'veryhigh', 'alert', 'lean'];
const grade = s => { const m = /^\s*([Il1|]{1,3})\s*[- ]?\s*obes/i.exec(s); return m ? 'I'.repeat(m[1].length) + ' Obesity' : s.replace(/[^A-Za-z ]/g, '').trim().slice(0, 24); };

/** "5y older" is 5 and "2y younger" is -2. The small line can come out as "Sy older", so letters that look like a digit count as that digit. */
function gapOf(s) { const m = /^\s*([\dOoIl|SsZzBgq]{1,2})\s*y[a-z]*\s*(o[l1I|]d|y?oun)/i.exec(s); if (!m) return null; const n = +[...m[1]].map(c => /\d/.test(c) ? c : 'Oo'.includes(c) ? 0 : 'Il|'.includes(c) ? 1 : 'Ss'.includes(c) ? 5 : 'Zz'.includes(c) ? 2 : c === 'B' ? 8 : 9).join(''); return /^o/i.test(m[2]) ? n : -n; }
/** The report gives the body age twice: as a number, and as "5y older" than the age at the top. Both must agree. my: the age in Halfstep. */
function checkAge(v, who, gap, my, why, calc) {
  const near = n => !my || Math.abs(n - my) <= 1, A = v.age, W = who.age;
  if (gap === null) { if (A !== undefined && A !== W) why.age = 'Please compare with the report'; if (W && !near(W)) delete who.age; return; }
  if (A !== undefined && W && W + gap === A) return;
  if (A !== undefined && my && near(A - gap)) { who.age = A - gap; return; }
  const own = W && near(W) ? W : my || W; if (!own) { if (A !== undefined) who.age = A - gap; return; } const x = own + gap; if (own !== W) delete who.age;
  if (x < byKey.age.lo || x > byKey.age.hi) { if (A !== undefined) why.age = 'Please compare with the report'; return; }
  if (A === undefined) { v.age = x; calc.push('age'); why.age = `Worked out from "${Math.abs(gap)}y ${gap < 0 ? 'younger' : 'older'}". Please compare`; } else why.age = `The report says ${Math.abs(gap)} years ${gap < 0 ? 'younger' : 'older'} than ${own}, which makes ${x}`;
}
/** Values without an exact sum are held against what they must be close to, and against the report before. */
const JUMP = { age: 6, score: 15, sub: 4, visc: 3 };
function doubts(v, who, kcal, last, why, proven) {
  const say = (k, x) => { if (!why[k]) why[k] = `The other numbers say about ${show(k, x)}`; }, away = (k, x, part) => { if (has(v, k) && Math.abs(v[k] - x) > Math.abs(x) * part) say(k, x); };
  if (has(v, 'lean')) { const x = 370 + 21.6 * v.lean; if (kcal && has(v, 'bmr') && Math.abs(kcal - v.bmr) > 1 && Math.abs(kcal - x) < Math.abs(v.bmr - x)) v.bmr = kcal; if (!(kcal && Math.abs(kcal - v.bmr) <= 1)) away('bmr', x, .03); }
  if (has(v, 'kg') && who.cm) away('bmi', v.kg / (who.cm / 100) ** 2, .04); if (has(v, 'kg', 'bmi') && !why.bmi) away('ideal', 22 * v.kg / v.bmi, .03);
  if (has(v, 'wC', 'fC', 'mC') && Math.abs(v.fC + v.mC - v.wC) > .15) { say('fC', v.wC - v.mC); say('mC', v.wC - v.fC); }
  if (has(v, 'bmr', 'nP', 'nC', 'nF') && Math.abs(4 * v.nP + 4 * v.nC + 9 * v.nF - v.bmr) > v.bmr * .03) for (const [k, x] of [['nP', (v.bmr - 4 * v.nC - 9 * v.nF) / 4], ['nC', (v.bmr - 4 * v.nP - 9 * v.nF) / 4], ['nF', (v.bmr - 4 * v.nP - 4 * v.nC) / 9]]) say(k, x);
  if (has(v, 'fat', 'sub') && v.sub > v.fat) why.sub = why.sub || 'This should be less than your body fat';
  if (last) for (const k in JUMP) if (has(v, k) && has(last, k) && Math.abs(v[k] - last[k]) > JUMP[k] && !(k === 'age' && proven)) why[k] = why[k] || `Your last report said ${show(k, last[k])}`;
}

/** words: [[text, x, y, w, h, line]] on a picture w wide. my: { age } from the plan and last: the values of the report before, both only for checking.
 *  Returns { v, r: the report's own words like "High", who, calc, flags, why: a line for each doubtful value, found }. */
export function readReport({ words = [], w = 1000, name = '', my = {}, last = null } = {}) {
  const lines = {}; for (const [s, x, y, ww, h, l] of words) (lines[l] = lines[l] || []).push({ s: String(s), x, y, w: ww, h });
  // pieces: words of one line, cut where the gap is wide, because two boxes can stand side by side
  const T = []; for (const l of Object.values(lines)) { l.sort((a, b) => a.x - b.x); let o = null; for (const p of l) { if (o && p.x - (o.x + o.w) < Math.max(o.h, p.h) * 1.6) { o.s += ' ' + p.s; const y = Math.min(o.y, p.y); o.h = Math.max(o.y + o.h, p.y + p.h) - y; o.y = y; o.w = p.x + p.w - o.x; } else { o = { ...p }; T.push(o); } } }
  for (const t of T) t.n = numOf(t.s.replace(/^[•●·.\s]+(?=\D)/, ''));
  const tol = w * .02, left = (a, b) => Math.abs(a.x - b.x) < tol, end = t => t.y + t.h, v = {}, r = {}, far = {}, who = {};
  /** The piece right above, starting at the same left edge. */
  const above = (t, gap) => T.filter(q => q !== t && !q.n && left(q, t) && end(q) <= t.y + t.h * .35 && t.y - end(q) < gap).sort((a, b) => end(b) - end(a))[0];
  const labelOf = t => { const a = above(t, w * .032); if (!a) return ['', 9]; const b = above(a, w * .016), one = keyOf(a.s), two = b ? keyOf(b.s + a.s) : ['', 9]; return two[1] < one[1] || (two[1] === one[1] && two[0] && plain(b.s + a.s).length > plain(a.s).length) ? two : one; };
  for (const t of T) {
    if (!t.n) continue; let [k, miss] = labelOf(t); if (k === 'proP') k = /^k/i.test(t.n.unit) ? 'proKg' : /^g/i.test(t.n.unit) || t.n.v > 40 ? 'nP' : k; if (!k || byKey[k].text || (far[k] !== undefined && far[k] <= miss)) continue; far[k] = miss; v[k] = t.n.v;
    const u = T.filter(q => !q.n && q.x > t.x - tol && q.x < t.x + w * .05 && q.y > t.y + t.h * .6 && q.y - end(t) < w * .035).sort((a, b) => a.y - b.y)[0]; if (u && RATE.includes(plain(u.s))) r[k] = u.s.replace(/[^A-Za-z ]/g, '').trim(); else delete r[k];
  }
  // the two values that are words
  for (const t of T) { if (t.n) continue; const [k, m] = keyOf(t.s); if ((k !== 'ob' && k !== 'lvl') || m > 1) continue; const u = T.filter(q => q !== t && left(q, t) && q.y > t.y + t.h * .6 && q.y - end(t) < w * .032).sort((a, b) => a.y - b.y)[0], x = u && grade(u.s); if (x && !v[k]) v[k] = x; }
  // who the scale thinks you are: the number stands above its name
  const mid = t => t.x + t.w / 2, over = q => T.filter(t => t !== q && Math.abs(mid(t) - mid(q)) < w * .05 && end(t) <= q.y + q.h * .4 && q.y - end(t) < w * .04).sort((a, b) => b.y - a.y)[0];
  for (const t of T) { const p = plain(t.s), o = /^(age|height|gender)/.test(p) && over(t); if (!o) continue; if (p === 'age' && o.n && o.n.v > 4 && o.n.v < 110) who.age = o.n.v; if (/^height/.test(p) && o.n) { const m = /^(\d)\D+(\d{1,2})/.exec(o.s.trim()); if (/ft/.test(p) && m && +m[2] < 12) who.cm = P.r1((+m[1] * 12 + +m[2]) * 2.54); else if (o.n.v > 90 && o.n.v < 230) who.cm = o.n.v; } if (/^gender/.test(p) && /^(fe)?male$/.test(plain(o.s))) who.sex = plain(o.s)[0]; }
  const found = VALUES.filter(x => v[x.k] !== undefined).length, m = mend(v), why = {}, gap = T.map(t => gapOf(t.s)).find(g => g !== null), day = T.find(t => t.n && /^kcal\s*\/?\s*day/i.test(t.n.unit));
  checkAge(m.v, who, gap === undefined ? null : gap, my.age, why, m.calc); doubts(m.v, who, day && day.n.v, last, why, gap !== undefined);
  return { v: m.v, r, who, gap: gap === undefined ? null : gap, calc: m.calc, flags: [...new Set([...m.flags, ...Object.keys(why)])], why, found, ...whenOf(name) };
}
/** "DrTrust-11-20-2026_071500.jpeg": month, day, year and the time. Other names: { date: '' }. */
export function whenOf(name) {
  const s = String(name || ''), a = /(\d{2})-(\d{2})-(20\d{2})[_ -](\d{2})(\d{2})(\d{2})?/.exec(s), b = /(20\d{2})-?(\d{2})-?(\d{2})[_ -](\d{2})-?(\d{2})-?(\d{2})?/.exec(s), m = a ? [a[3], a[1], a[2], a[4], a[5]] : b ? b.slice(1, 6) : null; if (!m) return { date: '', at: 0 };
  const [y, mo, d, h, mi] = m.map(Number); if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return { date: '', at: 0 }; const t = new Date(y, mo - 1, d, h, mi); return { date: P.today(t), at: t.getTime() };
}

// ---------- the saved reports ----------
export const reports = days => Object.keys(days).filter(d => days[d] && days[d].scale && days[d].scale.v && typeof days[d].scale.v.kg === 'number').sort().map(d => ({ d, ...days[d].scale }));
export const series = (list, k) => list.filter(x => x.v[k] !== undefined && x.v[k] !== null).map(x => ({ d: x.d, v: x.v[k] }));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
/** The first and the newest reading. With five or more reports each end is the average of its reports within four days, so one odd morning weighs less. */
export function ends(list, k) {
  const s = series(list, k); if (!s.length || typeof s[0].v === 'string') return null; const a = s[0], b = s[s.length - 1], near = (q, at) => mean(s.filter(x => Math.abs(P.dayGap(x.d, at)) <= 4 && (q === a ? x.d < b.d : x.d > a.d || s.length < 2)).map(x => x.v));
  const from = s.length > 4 ? near(a, a.d) : a.v, to = s.length > 4 ? near(b, b.d) : b.v; return { from, to, diff: r2(to - from), days: P.dayGap(a.d, b.d), a, b, n: s.length };
}
/** 'better', 'worse', 'same', or 'moved' when no direction is better. */
export function verdict(k, diff) { const x = byKey[k]; if (Math.abs(diff) < x.same) return 'same'; if (!x.good) return 'moved'; if (x.good === 'keep') return diff > 0 ? 'better' : 'worse'; return (diff < 0) === (x.good === 'down') ? 'better' : 'worse'; }

/** Ranges that several sources agree on, for the coloured scale: [[up to, name, colour]]. Others get no range, because every maker counts them in its own way. */
export function zones(k, sex) {
  const f = sex === 'f'; return { bmi: { from: 15, z: [[18.5, 'Low', 'b'], [23, 'Healthy', 'g'], [25, 'Raised', 'y'], [40, 'High', 'r']] }, fat: { from: f ? 10 : 3, z: f ? [[14, 'Low', 'b'], [25, 'Fit', 'g'], [32, 'Average', 'g'], [50, 'High', 'r']] : [[6, 'Low', 'b'], [18, 'Fit', 'g'], [25, 'Average', 'g'], [40, 'High', 'r']] },
    visc: { from: 1, z: [[10, 'Normal', 'g'], [15, 'High', 'y'], [25, 'Very high', 'r']] }, wat: { from: f ? 35 : 40, z: f ? [[45, 'Low', 'y'], [60, 'Usual', 'g'], [70, 'High', 'b']] : [[50, 'Low', 'y'], [65, 'Usual', 'g'], [75, 'High', 'b']] } }[k] || null;
}
export const zoneOf = (k, v, sex) => { const z = zones(k, sex); return z && typeof v === 'number' ? z.z.find(x => v < x[0]) || z.z[z.z.length - 1] : null; };
/** Your weight at another share of fat, when everything that is not fat stays. */
export const kgAtFat = (lean, pct) => lean / (1 - pct / 100);
export const lines = sex => sex === 'f' ? { high: 32, good: 28, fit: 22, least: 18 } : { high: 25, good: 20, fit: 15, least: 10 };

// ---------- what stands out ----------
/** What the last two weeks of the diary say. Only days that were really logged count. */
export function diary(days, now) {
  const ds = Array.from({ length: 14 }, (_, i) => P.addDays(now, -1 - i)).map(d => days[d]).filter(Boolean), full = ds.filter(d => ['b', 'l', 'd'].filter(m => P.foodOf(d, m).length).length >= 2), st = ds.map(d => P.stepsOf(d).v).filter(v => v > 0);
  return { protein: full.length >= 3 ? Math.round(mean(full.map(d => P.totals(d).p))) : 0, steps: st.length >= 3 ? Math.round(mean(st) / 50) * 50 : 0, work: P.r1(ds.filter(P.didWorkout).length / 2), days: full.length };
}
const kg1 = n => P.r1(Math.abs(n)).toFixed(1);
/** [{ id, tone: good | look | info, t title, x text, k value to open }]. x: { p profile, T plan, log diary, now }. */
export function insights(list, { p, T, log, now, nice = d => d }) {
  const out = [], add = (id, tone, t, x, k) => out.push({ id, tone, t, x, k }); if (!list.length) return out; const last = list[list.length - 1], v = last.v, L = lines(p.sex), W = ends(list, 'kg'), F = ends(list, 'fatKg'), M = ends(list, 'lean'), A = ends(list, 'watKg'), V = ends(list, 'visc');
  const age = P.dayGap(last.d, now), quick = P.r1; if (age > 13) add('old', 'info', 'Time for a new report', `The last one is ${age} days old. Once a week, in the morning before breakfast, is a good rhythm.`, 'kg');
  // what changed
  if (W && F && M && W.n > 1) {
    const prev = list[list.length - 2], gap = P.dayGap(prev.d, last.d), dk = v.kg - prev.v.kg;
    if (gap < 7 && Math.abs(dk) >= .8) add('water', 'info', `${kg1(dk)} kg ${dk > 0 ? 'more' : 'less'} in ${gap === 1 ? 'one day' : gap + ' days'} is mostly water`, `Fat cannot change that fast: one kilo of fat is about 7,700 kcal. Salt, a late dinner or a hard workout explain it. Wait for the next weeks.`, 'watKg');
    if (W.days >= 10 && W.diff <= -.8) {
      const part = Math.round(Math.max(0, Math.min(1, F.diff / W.diff)) * 100);
      if (part >= 70) add('split', 'good', `${part}% of what you lost was fat`, `You are ${kg1(W.diff)} kg lighter since ${nice(F.a.d)}, and ${kg1(F.diff)} kg of it was fat. That is the right kind of loss. Keep your protein and strength exercises as they are.`, 'fatKg');
      else if (M.diff <= -1 && W.days >= 14) add('muscle', 'look', 'Some of the loss was not fat', `Of ${kg1(W.diff)} kg, about ${kg1(M.diff)} kg was muscle and water. ${T.protein ? `Two things help most: about ${T.protein} g of protein a day and strength exercises twice a week.` : 'Strength exercises twice a week help most. Ask your doctor about protein.'} Losing weight more slowly helps too.`, 'lean');
      else add('split', 'info', `${kg1(W.diff)} kg down, about ${part}% of it fat`, 'In the first weeks a part of every loss is water. The share of fat becomes clearer with more reports.', 'fatKg');
    } else if (W.days >= 14 && Math.abs(W.diff) < .8 && F.diff <= -.8 && M.diff >= .5) add('swap', 'good', 'The scale stands still, but you are changing', `Your weight is about the same, yet there is ${kg1(F.diff)} kg less fat and ${kg1(M.diff)} kg more muscle and water. That is progress the weight alone would hide.`, 'fat');
    else if (W.days >= 14 && W.diff >= 1) add('up', 'info', `Your weight is up ${kg1(W.diff)} kg`, `${F.diff >= .7 ? `About ${kg1(F.diff)} kg of it is fat.` : 'Most of it is water and muscle, not fat.'} Nothing to make up for. Your target today is the same as before.`, 'kg');
    if (V && V.days >= 14 && V.diff <= -.5) add('viscdown', 'good', 'Belly fat around the organs is falling', `Visceral fat went from ${quick(V.from)} to ${quick(V.to)}. For your heart and sugar this is the most useful change in the whole report.`, 'visc');
  }
  // what the newest report says
  if (has(v, 'fat', 'lean', 'kg')) {
    if (v.fat >= L.high) { const go = v.kg - kgAtFat(v.lean, L.high - .1); add('line', 'info', go < 3 ? `Only ${kg1(go)} kg of fat to the first line` : `The first line is ${kg1(go)} kg of fat away`, `Above ${L.high}% body fat counts as high. You are at ${quick(v.fat)}%. If your muscle stays, you cross that line at about ${kg1(kgAtFat(v.lean, L.high - .1))} kg.`, 'fat'); }
    else if (v.fat > L.good) add('line', 'good', 'Your body fat is in the average range', `${quick(v.fat)}% is under the line of ${L.high}%. A comfortable place to aim for is about ${L.good}%, near ${kg1(kgAtFat(v.lean, L.good))} kg with the same muscle.`, 'fat');
    else add('line', 'good', 'Your body fat is in a fit range', `${quick(v.fat)}% needs no more dieting. Keeping it, and your muscle, is the job now.`, 'fat');
  }
  if (v.visc >= 10) add('visc', 'look', 'Visceral fat is the number to watch', `It is ${quick(v.visc)}, and under 10 is normal. This is the fat around your organs. It often falls early when you walk briskly on most days.${log.steps ? ` You walk about ${log.steps.toLocaleString('en-IN')} steps a day now.` : ''}`, 'visc');
  if (has(v, 'lean') && T.goal && T.mode !== 'keep' && T.goal < kgAtFat(v.lean, L.least)) add('goal', 'look', 'Your goal weight may be too low for your body', `Without any fat you would weigh ${kg1(v.lean)} kg, says the scale. Your goal of ${kg1(T.goal)} kg would cost muscle. About ${kg1(kgAtFat(v.lean, L.good))} kg fits you better for now. The scale can be wrong by a few kilos, so take it as a hint.`, 'lean');
  else if (has(v, 'ideal', 'lean') && v.ideal < kgAtFat(v.lean, L.least)) add('ideal', 'info', `You can ignore the “ideal weight” of ${kg1(v.ideal)} kg`, `It comes from your height only. Your body without any fat already weighs ${kg1(v.lean)} kg, so that number does not fit you.`, 'ideal');
  if (has(v, 'mus') && T.protein && log.protein && log.protein < T.protein * .85) add('protein', 'look', 'Protein is where you can help your muscle', `You log about ${log.protein} g a day. Your plan says ${T.protein} g. One more katori of dal and a bowl of dahi is about 12 g.`, 'nP');
  else if (has(v, 'mus') && log.days >= 3 && log.work < 2) add('strength', 'look', 'Your muscle needs a reason to stay', `You have ${kg1(v.mus)} kg of muscle and water, a strong base. ${log.work ? `You did about ${log.work} workouts a week.` : 'No workout is logged in the last two weeks.'} Two short ones a week tell your body to keep it.`, 'mus');
  const w = last.who || {}; if (w.cm && p.cm && Math.abs(w.cm - p.cm) >= 2.5) add('who', 'look', 'Two different heights', `Dr Trust has ${Math.round(w.cm)} cm, Halfstep has ${Math.round(p.cm)} cm. The scale needs your height for every value here, so please correct the one that is wrong.`, 'bmi'); else if (w.age && p.age && Math.abs(w.age - p.age) >= 2) add('who', 'look', 'Two different ages', `Dr Trust has ${w.age}, Halfstep has ${p.age}. Both use it in their sums, so please correct the one that is wrong.`, 'age');
  if (list.length > 3 && P.dayGap(list[list.length - 4].d, last.d) < 6) add('often', 'info', 'Once a week is enough', 'Several reports in a few days mostly show water going up and down. You can relax about them.', 'watKg');
  return out;
}
/** A few lines for the coach. */
export function forCoach(days, now) {
  const l = reports(days); if (!l.length) return ''; const b = l[l.length - 1], v = b.v, a = l.length > 1 ? l[0] : null, one = x => `weight ${x.kg} kg, body fat ${x.fat}% (${x.fatKg} kg), visceral fat level ${x.visc}, muscle and water ${x.mus} kg, weight without fat ${x.lean} kg, body water ${x.wat}%, resting burn ${x.bmr} kcal`.replace(/, [^,]*undefined[^,]*/g, '');
  return `Body report from a home smart scale, ${P.dayGap(b.d, now)} days ago (an estimate, the trend counts more than one reading): ${one(v)}.${a ? ` First report, ${P.dayGap(a.d, now)} days ago: ${one(a.v)}.` : ''}`;
}
