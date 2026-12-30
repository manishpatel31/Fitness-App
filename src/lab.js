// Lab reports of any layout. Pure code: words with their places in, tests with values, units, ranges and the date out. Also the arithmetic behind the review.
// Nothing here knows a certain lab. It looks for test names it knows, then for the number, the unit and the range that stand in the same row.
import { TESTS, WORDS, labBy, UNITS, BANDS, TODAY } from './lab-data.js'; import * as P from './plan.js';

// ---------- names ----------
const SUPS = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 }, sup = s => String(s).replace(/[⁰¹²³⁴-⁹]+/g, m => '^' + [...m].map(c => SUPS[c]).join(''));
const one = w => w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w;
/** "Haemoglobin (Hb)," -> "hemoglobin hb" */
export const plain = s => sup(s).toLowerCase().normalize('NFKC').replace(/haem/g, 'hem').replace(/oest/g, 'est').replace(/leuco/g, 'leuko').replace(/calcaemia/g, 'calcemia').replace(/ch?ol[ea]?str?[ea]?r?ole?\b/g, 'cholesterol').replace(/phosph[ao]t(?:as|s|ac)e\b/g, 'phosphatase').replace(/creat[ie]?nine?\b/g, 'creatinine').replace(/bil[iu]r[iu]bin/g, 'bilirubin').replace(/tr[iy]gl[iy]c[ei]r[iy]de?/g, 'triglyceride').replace(/['’`´]/g, '').replace(/[^a-z0-9%+]+/g, ' ').trim().split(' ').map(one).join(' ');
/** The same for letters that a camera mixes up: 1 l I, 0 O, 5 S, 8 B. */
const ocr = k => k.replace(/ /g, '').replace(/[il1|]/g, 'l').replace(/[o0]/g, 'o').replace(/[s5]/g, 's').replace(/[b8]/g, 'b').replace(/[z2]/g, 'z').replace(/rn/g, 'm');
const SKIP = /^(serum|plasma|sr|test|name|of|the)$/, HARM = /^(ultrasensitive|ultra|sensitive|calculated|calc|direct|total|automated|level|quantitative|edta|whole|blood|clia|eclia|cmia|elisa|hplc|method|by|with|without|enzymatic|colorimetric|ifcc|kinetic|photometry|chod|pap|third|3rd|generation)$/;
const book = list => { const a = new Map(), o = new Map(), z = new Map(); for (const t of list) for (const n of t.al.flatMap(n => { const k = plain(n), j = k.split(' ').filter(w => !SKIP.test(w)).join(' '); return j && j !== k ? [k, j] : [k]; })) { const k = plain(n), q = ocr(k); if (!a.has(k)) a.set(k, t.id); if (!z.has(k.replace(/ /g, ''))) z.set(k.replace(/ /g, ''), t.id); if (!o.has(q)) o.set(q, t.id); else if (o.get(q) !== t.id) o.set(q, ''); } return { a, o, z }; };
const UR = ['uph', 'usg', 'acr', 'malb'], isU = t => t.g === 'urine', BLOOD = book([...TESTS.filter(t => !isU(t)), ...WORDS.filter(t => !isU(t)), ...WORDS.filter(t => isU(t)).map(t => ({ ...t, al: t.al.filter(n => /urine|pus|epithelial|cast|crystal|ketone|acetone|nitrite|urobilin|bile salt|bile pigment/.test(n)) }))]), URINE = book([...WORDS.filter(isU), ...TESTS.filter(t => UR.includes(t.id))]);
const DENY = /^(ratio|electrophoresis|antibody|antibodie|antigen|urine|urinary|24|24hr|fluid|csf|ionized|ionised|free|binding|index|clearance|crystal|cast|morphology|variant|receptor|isoenzyme|oxalate|igg|igm|ige|iga|spot|nucleated|nrbc|esterase|age|sex|patient|person|immature|large|giant|blast|band|fraction|reticulocyte|retic|electro|target|goal|risk|mb|carbohydrate|saturation|percentage|absolute)$/;
const near = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const r = [i]; let m = i; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (r[j] < m) m = r[j]; } if (m > max) return 9; p = r; } return p[b.length]; };

/** ws: the words of a row. Finds the longest known test name near its start: { id, end (words used), n (how many words matched), sure } or null. */
function nameIn(ws, B, far) {
  const T = []; ws.forEach((w, i) => { for (const t of plain(w.s).split(' ')) if (t) T.push([t, i]); }); while (T.length && (/^\d{1,3}$/.test(T[0][0]) && T[1] && /[a-z]/.test(T[1][0]) && !/^(25|17|2|3)$/.test(T[0][0]) || (T[0][0] === 's' && T[1] && T[1][0].length > 1))) T.shift();
  const U = T.filter(t => !SKIP.test(t[0])); let best = null;
  for (let s = 0; s < Math.min(U.length, 6); s++) {
    for (let e = Math.min(U.length, s + 9); e > s; e--) {
      const k = U.slice(s, e).map(t => t[0]).join(' '); let id = B.a.get(k), sure = 1; if (!id && /^\w( \w)+( |$)/.test(k) && !(U[e] && /^[a-z]$/.test(U[e][0]) && /^\w$/.test(U[e - 1][0]))) id = B.z.get(k.replace(/ /g, '')); if (!id && k.length > 5) id = B.z.get(k.replace(/ /g, '')); if (!id && k.length > 2 && !s && /[a-z0-9]{2}/.test(k)) { id = B.o.get(ocr(k)); sure = 0; } if (!id || (s && e - s < 2 && (k.length < 3 || !/^\(|^\[/.test(ws[U[s][1]].s)) && !(s === 1 && /^\d+$/.test(U[0][0])))) continue;
      if (!best || (e - s > best.n && !best.s) || (e - s > best.n + 1)) best = { id, n: e - s, s, end: U[e - 1][1] + 1, sure, rest: U.slice(e).filter(t => t[1] < ws.length).map(t => t[0]), key: k }; break;
    }
    if (best && !s) break;
  }
  if (best) return best; if (!far) return null;
  // nothing fits exactly: a name with one or two wrong letters
  const k = ocr(U.map(t => t[0]).join('')), max = k.length > 11 ? 2 : k.length > 5 ? 1 : 0; if (!max) return null; let a = 9, id = '', tie = 0; for (const [q, i] of B.o) { if (!i || q.length < 6) continue; const d = near(k, q, max); if (d < a) { a = d; id = i; tie = 0; } else if (d === a && i !== id) tie = 1; } return a <= max && !tie ? { id, n: U.length, s: 0, end: ws.length, sure: 0, rest: [], key: k } : null;
}

// ---------- numbers and units ----------
/** "1,50,000" -> 150000, "0,9" -> 0.9 */
export function numb(s) { let t = String(s).trim().replace(/[.,]+$/, ''); if (/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(t)) t = t.replace(/,/g, ''); else t = t.replace(/,/g, '.'); const n = parseFloat(t); return /^\d*\.?\d+$/.test(t) && Number.isFinite(n) ? n : NaN; }
const V = '(?:u[l1i|]|µl|c(?:u\\.?\\s?)?\\.?\\s?mm|cu\\.? ?mm|mm\\s?\\^?3|mcl|microl\\w*|cmm)', S = '\\s?[\\/l|1]?\\s?', DL = '(?:d[l1i|]|100\\s?m[l1i])', ML = 'm[l1i|]', X = '(?:x|×|\\*)?\\s?10\\s?[\\^*~\'’e]?\\s?';
const UN = [['lakh/ul', `la(?:kh|c)s?\\s?(?:\\/|per)?\\s?${V}`], ['10^3/ul', `(?:${X}3|thou(?:sand)?s?|\\bk)\\s?(?:\\/|per)?\\s?${V}`], ['mill/ul', `(?:${X}6|mill?(?:ion)?s?)\\s?(?:\\/|per)?\\s?${V}`], ['10^9/l', `${X}9\\s?\\/?\\s?l\\b`], ['10^12/l', `${X}12\\s?\\/?\\s?l\\b`], ['10^6/l', `${X}6\\s?\\/\\s?l\\b`], ['/ul', `(?:cells?\\s?(?:\\/|per)?|\\/|per)\\s?${V}`], ['/ul', '\\b(?:cumm|cu\\.? ?mm|cmm)\\b'],
  ['ml/min', `\\b${ML}\\s?\\/\\s?min(?:ute)?(?:\\s?\\/?\\s?1[.,]73\\s?(?:m\\s?\\^?2|sq\\.?\\s?m\\w*)?)?`], ['mm/hr', 'mm\\s?(?:\\/|at|in|for|per|after)?\\s?(?:the\\s)?(?:end of\\s)?(?:1\\s?st|first|1)?\\s?(?:hrs?|hours?|h)\\b\\.?'], ['mmol/mol', 'mmol\\s?\\/\\s?mol'], ['ug/mg', 'ug\\s?\\/\\s?mg(?:\\s?(?:of\\s)?creat\\w*)?'], ['mg/mmol', 'mg\\s?\\/\\s?mmol'], ['mg/g', 'mg\\s?\\/\\s?gm?\\b(?:\\s?(?:of\\s)?creat\\w*)?'],
  ['uiu/ml', `(?:\\b[upµ]|micro)\\s?[il1|]?u\\s?\\/\\s?${ML}\\b`], ['miu/ml', `\\bm\\s?[il1|]?u\\s?\\/\\s?${ML}\\b`], ['miu/l', '\\bm\\s?[il1|]?u\\s?\\/\\s?l\\b'], ['kiu/l', '\\bk[il1]?u\\s?\\/\\s?l\\b'], ['iu/ml', `\\b[il1|]\\.?u\\.?\\s?\\/\\s?${ML}\\b`], ['u/ml', `\\bu\\s?\\/\\s?${ML}\\b`], ['iu/l', '\\b[il1|]\\.?u\\.?\\s?\\/\\s?l\\b'], ['u/l', '\\b(?:u|units?)\\s?\\/\\s?l(?:it\\w*)?\\b'],
  ['mg/dl', `\\bmgs?${S}${DL}\\b|\\bmgs?\\.?\\s?%`], ['ug/dl', `\\b(?:u|mc)gs?${S}${DL}\\b|\\b(?:u|mc)g\\s?%`], ['ng/dl', `\\bng${S}${DL}\\b`], ['pg/dl', `\\bpg${S}${DL}\\b`], ['g/dl', `\\bg(?:ms?|rams?)?\\.?${S}${DL}\\b|\\bg(?:ms?|rams?)?\\.?\\s?%`], ['ng/ml', `\\bng\\s?[\\/l|1]?\\s?${ML}\\b`], ['pg/ml', `\\bpg\\s?[\\/l|1]?\\s?${ML}\\b`], ['ug/ml', `\\b(?:u|mc)g\\s?\\/\\s?${ML}\\b`], ['ng/l', '\\bng\\s?\\/\\s?l\\b'], ['ug/l', '\\b(?:u|mc)g\\s?\\/\\s?l\\b'], ['mg/l', '\\bmgs?\\s?\\/\\s?l\\b'], ['g/l', '\\bg(?:ms?)?\\s?\\/\\s?l\\b'],
  ['mmol/l', '\\bm\\s?mols?\\s?\\/\\s?l(?:it\\w*)?\\b'], ['umol/l', '\\b(?:u|mc|micro)\\s?mols?\\s?\\/\\s?l(?:it\\w*)?\\b'], ['nmol/l', '\\bnmols?\\s?\\/\\s?l\\b'], ['pmol/l', '\\bpmols?\\s?\\/\\s?l\\b'], ['meq/l', '\\bm\\.?\\s?eq\\.?\\s?\\/\\s?l(?:it\\w*)?\\b'], ['fl', '\\bf\\.?[l1i|]\\b\\.?|femto\\w*|cu\\.?\\s?micron\\w*|\\bum\\^?3\\b'], ['pg', '\\bpg\\b\\.?|\\bpico\\s?grams?'], ['sec', '\\bsec(?:onds?|s)?\\b\\.?'], ['/hpf', '\\/?\\s?h\\.?p\\.?f\\b\\.?'], ['ratio', '\\bratio\\b'], ['%', '%']].map(([u, r]) => [u, new RegExp(r, 'g')]);
const SHOW = { '/ul': '/µL', '10^3/ul': '10³/µL', '10^9/l': '10⁹/L', '10^12/l': '10¹²/L', '10^6/l': '10⁶/L', 'lakh/ul': 'lakh/µL', 'mill/ul': 'million/µL', 'uiu/ml': 'µIU/mL', 'miu/ml': 'mIU/mL', 'miu/l': 'mIU/L', 'iu/ml': 'IU/mL', 'iu/l': 'IU/L', 'kiu/l': 'kIU/L', 'u/l': 'U/L', 'u/ml': 'U/mL', 'ug/dl': 'µg/dL', 'ug/ml': 'µg/mL', 'ug/l': 'µg/L', 'ug/mg': 'µg/mg', 'umol/l': 'µmol/L', 'meq/l': 'mEq/L', fl: 'fL', 'ml/min': 'mL/min', 'mmol/mol': 'mmol/mol', ratio: '' };
export const unitText = u => !u ? '' : SHOW[u] !== undefined ? SHOW[u] : u.replace(/\/dl$/, '/dL').replace(/\/ml$/, '/mL').replace(/\/l$/, '/L');
const lowU = s => sup(s).toLowerCase().replace(/[µμ]/g, 'u');
/** All units in a text: [{ u, a, b }], the most exact ones first. */
function unitsIn(s) { const t = lowU(s), o = []; for (const [u, r] of UN) for (const m of t.matchAll(r)) { const a = m.index, b = a + m[0].length; if (m[0].trim() && !o.some(q => a < q.b && b > q.a)) o.push({ u, a, b }); } return o; }
export const cleanUnit = s => { const l = unitsIn(' ' + s + ' '); return l.length ? l[0].u : ''; };

// ---------- one value: units, sense, colour ----------
const BIG = 1e-9, r3 = n => +n.toPrecision(4);
/** The value in the unit that Halfstep uses for this test. e: { v, u, lo, hi }. */
export function norm(id, n, u) { const m = UNITS[id]; if (n == null || Number.isNaN(n)) return n; if (id === 'a1c' && u === 'mmol/mol') return n / 10.929 + 2.15; return m && u && m[u] ? n * m[u] : n; }
export const range = (id, sex) => { const t = labBy[id]; return t ? (sex === 'f' ? t.f : t.m) || null : null; };
const fits = (id, n) => { const t = labBy[id]; return !t || !t.may || (n >= t.may[0] - BIG && n <= t.may[1] + BIG); };
/** Which unit makes the printed range look like the usual one? Used when a report prints no unit, or a wrong one. */
function guess(id, v, lo, hi, sex) { const d = range(id, sex), m = UNITS[id], top = hi != null ? hi : lo; if (!d || !m || top == null) return ''; const want = hi != null ? d[1] : d[0] || d[1]; let b = '', c = .6; for (const u in m) { if (!fits(id, norm(id, v, u))) continue; const q = Math.abs(Math.log(norm(id, top, u) / want)); if (q < c - .01) { c = q; b = u; } } return b; }

const ONLYHI = new Set('ast alt alp ggt ldh tbil dbil ibil tg tc ldl vldl nonhdl tchdl ldlhdl tghdl apob lpa crp hscrp esr homo uric tpo psa raf aso ddimer acr malb homa insulin inr aptt pt amy lip ck creat urea bun bunc eos baso mono abaso amono aeos rdw rdwsd astalt pdw'.split(' ')), ONLYLO = new Set(['hdl', 'egfr', 'apoa']);
const FAR = { ast: 3, alt: 3, ggt: 3, alp: 2, ck: 4, ldh: 2, tsh: 2.5, crp: 4, hscrp: 3, esr: 3, ferr: 3, b12: 9, folate: 9, tg: 2, creat: 1.5, uric: 1.4, tpo: 5, eos: 2.5, aeos: 3, vitd: 2, acr: 5, malb: 5, prl: 3, na: 1.04, k: 1.1, cl: 1.08, ca: 1.08, ica: 1.1, hb: 1.1, hct: 1.12, mcv: 1.12, mchc: 1.1, rbc: 1.15, tp: 1.2, alb: 1.2, inr: 2, hco3: 1.2, plt: 1.4, rdw: 1.3 }, FARLO = { na: .96, k: .92, cl: .94, ca: .93, ica: .92, hb: .8, hct: .8, mcv: .88, mch: .85, mchc: .92, rbc: .85, alb: .85, tp: .85, hdl: .8, egfr: .75, hco3: .85, plt: .75, wbc: .75, aneut: .75, b12: .8, vitd: .6, tsh: .2, ferr: .6 };
/** How a saved value stands: { n number in our unit, lo, hi, own (range from the report), w word, c colour b|g|y|r, side -1|0|1, rel how far outside, today }. */
export function state(id, e, sex) {
  const t = labBy[id]; if (e.x !== undefined && e.v === undefined) { const k = plain(e.x), ok = t && t.ok ? id === 'bgrp' || id === 'rh' || t.ok.some(o => k === plain(o) || (k.startsWith(plain(o) + ' ') && plain(o).length > 2)) : /^(negative|non ?reactive|nil|absent|normal|not detected|not seen)$/.test(k); return { x: e.x, w: id === 'bgrp' || id === 'rh' ? '' : ok ? 'Fine' : 'Look', c: id === 'bgrp' || id === 'rh' ? '' : ok ? 'g' : 'y', side: ok ? 0 : 1, rel: ok ? 0 : .3 }; }
  const n = norm(id, e.v, e.u), own = e.lo != null || e.hi != null, d = range(id, sex), lo = own ? (e.lo != null ? norm(id, e.lo, e.u) : null) : d ? d[0] : null, hi = own ? (e.hi != null ? norm(id, e.hi, e.u) : null) : d ? d[1] : null, o = { n, lo, hi, own, side: 0, rel: 0, w: '', c: '' };
  const td = TODAY[id]; if (td && ((n < td[0] && !ONLYHI.has(id)) || (n > td[1] && !ONLYLO.has(id)))) o.today = n < td[0] ? -1 : 1; if (id === 'egfr' && n < 15) o.today = -1;
  if (lo == null && hi == null) return o; const band = BANDS[id], bz = band && (band.find(z => n < z[0]) || band[band.length - 1]);
  if (lo != null && n < lo - BIG) { if (ONLYHI.has(id)) return { ...o, w: 'Low, that is fine', c: 'g' }; const far = n / lo < (FARLO[id] || .7); return { ...o, side: -1, rel: Math.max(.01, 1 - n / (lo || 1)), w: far ? 'Well below' : 'Below', c: far || o.today ? 'r' : 'y' }; }
  if (hi != null && n > hi + BIG) { if (ONLYLO.has(id)) return { ...o, w: 'High, that is fine', c: 'g' }; const far = bz ? bz[2] === 'r' : n / hi > (FAR[id] || 1.5); return { ...o, side: 1, rel: hi ? n / hi - 1 : 1, w: far ? 'Well above' : 'Above', c: far || o.today ? 'r' : 'y' }; }
  return { ...o, w: 'In range', c: o.today ? 'r' : 'g' };
}
/** Coloured parts for the scale under a value: { from, to, z: [[until, colour]] }. */
export function scaleOf(id, st) {
  if (st.n == null || (st.lo == null && st.hi == null)) return null; const w = st.lo != null && st.hi != null ? st.hi - st.lo : (st.hi || st.lo) * .8, a = st.lo != null ? st.lo : null, b = st.hi != null ? st.hi : null; let from = a != null ? Math.max(0, a - w * .6) : 0, to = b != null ? b + w * .8 : a + w * 1.5; if (st.n > to) to = st.n * 1.08; if (st.n < from) from = Math.max(0, st.n * .9); if (a != null && a <= from) from = Math.max(0, a);
  const z = []; if (a != null && a > from) z.push([a, ONLYHI.has(id) ? 'g' : 'y']); z.push([b != null ? b : to, 'g']); if (b != null) z.push([to, ONLYLO.has(id) ? 'g' : 'y']); return { from, to, z };
}
export const fmt = (n, d) => { if (n == null) return ''; const a = Math.abs(n), s = d === undefined ? (a >= 100 ? 0 : a >= 10 ? 1 : 2) : d; return a >= 1000 ? Math.round(n).toLocaleString('en-IN') : String(+n.toFixed(Math.max(s, a && a < 1 ? 2 : 0))); };

// ---------- do the numbers fit together? ----------
const SUMS = [
  [['hb', 'hct', 'mchc'], v => v.hb / v.hct * 100 / v.mchc, .06], [['hct', 'rbc', 'mcv'], v => v.hct / v.rbc * 10 / v.mcv, .06], [['hb', 'rbc', 'mch'], v => v.hb / v.rbc * 10 / v.mch, .06], [['neut', 'lymph', 'mono', 'eos'], v => (v.neut + v.lymph + v.mono + v.eos + (v.baso || 0)) / 100, .05], [['wbc', 'neut', 'aneut'], v => v.wbc * v.neut / 100 / v.aneut, .12], [['wbc', 'lymph', 'alymph'], v => v.wbc * v.lymph / 100 / v.alymph, .12],
  [['tc', 'hdl', 'nonhdl'], v => (v.tc - v.hdl) / v.nonhdl, .05], [['tg', 'vldl'], v => v.tg / 5 / v.vldl, .15], [['tc', 'hdl', 'ldl', 'vldl'], v => (v.hdl + v.ldl + v.vldl) / v.tc, .12], [['tc', 'hdl', 'tchdl'], v => v.tc / v.hdl / v.tchdl, .08], [['tbil', 'dbil', 'ibil'], v => (v.dbil + v.ibil + .3) / (v.tbil + .3), .1], [['tp', 'alb', 'glob'], v => (v.alb + v.glob) / v.tp, .05], [['alb', 'glob', 'agr'], v => v.alb / v.glob / v.agr, .1], [['urea', 'bun'], v => v.urea / 2.14 / v.bun, .1], [['a1c', 'eag'], v => (28.7 * v.a1c - 46.7) / v.eag, .08], [['iron', 'tibc', 'tsat'], v => v.iron / v.tibc * 100 / v.tsat, .12],
];
const bad = v => SUMS.filter(([ks, f, tol]) => ks.every(k => v[k] > 0) && Math.abs(f(v) - 1) > tol && Number.isFinite(f(v)));
/** v: { id: number in our units }. -> { id: { say, fix } } for values that do not fit with the others. fix: the number with the point in another place, when that solves everything. */
export function doubts(v) {
  const b = bad(v), o = {}; if (!b.length) return o; const ids = [...new Set(b.flatMap(x => x[0]))], count = k => b.filter(x => x[0].includes(k)).length, fixes = [];
  for (const k of ids) for (const f of [10, .1, 100, .01]) { const w = { ...v, [k]: v[k] * f }; if (fits(k, w[k]) && bad(w).length <= b.length - count(k) && !bad(w).some(x => x[0].includes(k))) fixes.push([k, w[k]]); }
  const top = Math.max(...ids.map(count)); if (fixes.length) { const g = fixes.sort((x, y) => count(y[0]) - count(x[0]))[0]; o[g[0]] = { fix: r3(g[1]) }; return o; }
  for (const k of ids) if (count(k) === top) o[k] = { say: 'Does not fit with the values next to it' }; return Object.keys(o).length > 4 ? {} : o;
}

// ---------- words to rows ----------
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
/** Words of one page -> rows of words. A photo of paper is never quite straight, so every line brings its own slope. */
function rowsOf(W) {
  const by = new Map(); W.forEach((w, i) => { const k = w.l === undefined ? 'w' + i : w.l; by.has(k) ? by.get(k).push(w) : by.set(k, [w]); });
  const cut = []; for (const l of by.values()) { l.sort((a, b) => a.x - b.x); cut.push(l); }
  const L = cut.map(ws => { const a = ws[0], z = ws[ws.length - 1], h = med(ws.map(w => w.h)), o = { ws, h, x0: a.x, x1: z.x + z.w, y0: a.y + a.h / 2, y1: z.y + z.h / 2 }; o.wide = o.x1 - o.x0 > h * 7 && ws.length > 1; o.s = o.wide ? (o.y1 - o.y0) / (z.x + z.w / 2 - a.x - a.w / 2 || 1) : 0; return o; });
  const wide = L.filter(l => l.wide && Math.abs(l.s) < .35); for (const l of L) { const q = [...wide].sort((a, b) => Math.abs(a.y0 - l.y0) - Math.abs(b.y0 - l.y0)).slice(0, 7); l.k = q.length ? med(q.map(a => a.s)) : 0; if (l.wide) l.k = (l.k + l.s) / 2; }
  L.sort((a, b) => a.x0 - b.x0); const R = [];
  for (const l of L) { let b = null, c = .58; for (const r of R) { const e = r[r.length - 1]; if (l.x0 < e.x1 - Math.min(l.h, e.h) * .8) continue; const y = e.y1 + (l.x0 - e.x1) * (e.k + l.k) / 2, d = Math.abs(y - l.y0) / Math.max(4, Math.min(l.h, e.h, 60)); if (d < c) { c = d; b = r; } } b ? b.push(l) : R.push([l]); }
  return R.map(r => { const ws = r.flatMap(l => l.ws).sort((a, b) => a.x - b.x), h = med(ws.map(w => w.h)); ws.forEach((w, i) => { w.g = i ? w.x - (ws[i - 1].x + ws[i - 1].w) : 99; w.c = !i || w.g > h * .85; }); return { ws, h, y: r[0].y0 - r[0].k * r[0].x0, k: r[0].k }; }).sort((a, b) => a.y - b.y);
}
/** Items of pdf.js (one page, y from the bottom) -> words with places. */
export function pdfWords(items, H, p = 0) {
  const o = []; for (const it of items) { const s = it.s, n = s.length || 1; for (const m of s.matchAll(/\S+/g)) o.push({ s: m[0], x: it.x + it.w * m.index / n, y: H - it.y - it.h, w: it.w * m[0].length / n, h: it.h || 8, p }); } return o;
}
/** The words of the phone's text reader: [text, x, y, w, h, line]. */
export const camWords = (words, p = 0) => upright(words.map(([s, x, y, w, h, l]) => ({ s: String(s), x, y, w, h, l, p })));
/** A photo that was taken lying down: long words are then taller than wide. The way the words of a line go tells how to turn it back. */
function upright(W) {
  const long = W.filter(w => w.s.length > 3); if (long.length < 6 || long.filter(w => w.h > w.w * 1.3).length < long.length * .7) return W; const by = {}; let down = 0; for (const w of W) (by[w.l] = by[w.l] || []).push(w); for (const l of Object.values(by)) if (l.length > 1) down += Math.sign(l[l.length - 1].y - l[0].y);
  const X = Math.max(...W.map(w => w.x + w.w)), Y = Math.max(...W.map(w => w.y + w.h)); return W.map(w => down >= 0 ? { ...w, x: w.y, y: X - w.x - w.w, w: w.h, h: w.w } : { ...w, x: Y - w.y - w.h, y: w.x, w: w.h, h: w.w });
}

// ---------- columns ----------
const COLS = [['prev', /^(previous|past|last|earlier|history|trend)$/], ['ref', /^(reference|ref|refer|biological|bio|interval|intervals|normal|range|ranges|desirable|limits)$/], ['unit', /^(unit|units|uom)$/], ['res', /^(result|results|value|values|observed|observation|reading|finding|findings)$/], ['meth', /^(method|methodology|technology|specimen|technique)$/], ['flag', /^(status|flag|indicator)$/], ['name', /^(test|tests|investigation|investigations|parameter|parameters|description|analyte|examination|particulars|name)$/]];
function headOf(row) {
  if (row.ws.length > 16) return null; const c = []; let bare = 0;
  for (const w of row.ws) { const t = w.s.toLowerCase().replace(/[^a-z]/g, ''), k = COLS.find(q => q[1].test(t)); if (!t) continue; if (!k) { bare++; const l = c[c.length - 1]; if (l && !w.c) l.x1 = w.x + w.w; continue; } const l = c[c.length - 1]; if (l && !w.c && (l.k === k[0] || (l.k === 'ref' && k[0] === 'res') || (l.k === 'res' && k[0] === 'res') || l.k === 'prev' || (l.k === 'name' && k[0] === 'name'))) l.x1 = w.x + w.w; else c.push({ k: k[0], x0: w.x, x1: w.x + w.w }); }
  const has = k => c.some(q => q.k === k); return c.length >= 2 && (has('res') || (has('ref') && (has('name') || has('unit')))) && bare <= 5 ? c : null;
}
/** The column a word stands in: the one whose left edge, middle or right edge is closest. */
const colOf = (x0, x1, hd) => { let b = '', d = 1e9; for (const c of hd) { const q = Math.min(Math.abs(c.x0 - x0), Math.abs((c.x0 + c.x1) / 2 - (x0 + x1) / 2), Math.abs(c.x1 - x1), x0 >= c.x0 && x1 <= c.x1 ? 0 : 1e9); if (q < d) { d = q; b = c.k; } } return b; };

// ---------- one row ----------
const NUM = '\\d[\\d.,]*', DASH = '(?:\\s?(?:-|–|—|−|~|to)\\s?|\\s¦\\s(?:-|–|—|−|to)\\s¦\\s)', R2 = new RegExp(`(?<![\\d.])(${NUM})${DASH}(${NUM})(?![\\d/-])`, 'gi'), RL = new RegExp(`(?:<\\s?\\/?|≤|\\bup\\s?to|\\bless than|\\bbelow|\\bunder|\\bupper limit)\\s?=?\\s?(?:or equal to\\s)?(${NUM})`, 'gi'), RG = new RegExp(`(?:>\\s?\\/?|≥|\\bmore than|\\babove|\\bgreater than|\\bover|\\batleast|\\bat least)\\s?=?\\s?(?:or equal to\\s)?(${NUM})`, 'gi');
const DATE = /(?<![\d.])(\d{1,2})(?:\/|\.|-|\s\/\s|\s-\s)(\d{1,2})(?:\/|\.|-|\s\/\s|\s-\s)(\d{4}|\d{2})(?![\d.]*\d)|\b(\d{1,2})[\s\/.-]{0,2}(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}[\s,\/.-]{0,3}(\d{4}|\d{2})\b|\b(\d{4})-(\d{2})-(\d{2})\b|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}\s(\d{1,2}),?\s(\d{4})\b/gi;
const WORDY = /^(negative|positive|non|nonreactive|reactive|nil|absent|present|normal|not|detected|seen|clear|turbid|hazy|pale|yellow|straw|amber|colou?rless|light|dark|slightly|trace|occasional|few|many|plenty|none|acidic|alkaline|adequate|a|b|ab|o|\+{1,4}|\d\+|yes|no)$/i, FLAG = /^(h|l|hh|ll|high|low|\*+|↑|↓|abnormal|borderline|n|normal|critical|h\*|l\*|#|\^)$/i;
const fixDigits = s => /\d/.test(s) && /^[<>]?[\dlIO|o.,]+[*]?$/.test(s) && /[lIO|o]/.test(s) ? s.replace(/[lI|]/g, '1').replace(/[Oo]/g, '0') : s;
/** The part of a row after the name, as a text with " ¦ " where a new column begins, and a way back from a letter to its place. */
function tailOf(ws) { let s = '', at = []; ws.forEach((w, i) => { const t = fixDigits(w.s), p = i ? (w.c ? ' ¦ ' : ' ') : ''; s += p; w.a = s.length; s += t; at.push({ a: w.a, b: s.length, x0: w.x, x1: w.x + w.w, fixed: t !== w.s, c: w.c }); }); return { s, x: (a, b) => { const q = at.filter(w => w.b > a && w.a < b); return q.length ? [q[0].x0, q[q.length - 1].x1] : [0, 0]; }, fixed: (a, b) => at.some(w => w.fixed && w.b > a && w.a < b), at }; }
const isDate = m => !!dateOf(m) && !(m[1] && (/\s/.test(m[0]) || new Set(m[0].replace(/\d/g, '')).size > 1));
function rangesIn(s, sex, age) {
  const o = [], used = []; const lab = (i, j) => { const a = s.slice(Math.max(0, i - 34), i).replace(/.*[¦;]|.*\d/, '').toLowerCase(); return /[a-z]/.test(a) && !/^\W*(high|low|h|l)\W*$/.test(a) ? a : s.slice(j, j + 26).replace(/^\s*[:=-]?\s*/, '').replace(/[¦;§\d<>≤≥].*/, '').toLowerCase(); }, add = (m, lo, hi) => { if (used.some(u => m.index < u[1] && m.index + m[0].length > u[0])) return; used.push([m.index, m.index + m[0].length]); if ((lo != null && Number.isNaN(lo)) || (hi != null && Number.isNaN(hi)) || (lo != null && hi != null && lo >= hi)) return; o.push({ lo, hi, a: m.index, b: m.index + m[0].length, t: lab(m.index, m.index + m[0].length) }); };
  for (const m of s.matchAll(R2)) add(m, /[<≤]\s?$/.test(s.slice(0, m.index)) ? null : numb(m[1]), numb(m[2])); for (const m of s.matchAll(RL)) add(m, null, numb(m[1])); for (const m of s.matchAll(RG)) add(m, numb(m[1]), null); for (const r of o) { const t = r.t; if (r.lo == null && /^\W*(low|deficien)/.test(t)) { r.lo = r.hi; r.hi = null; r.good = r.soft = 1; } else if (r.hi == null && /^\W*(high|raised|elevated)/.test(t)) { r.hi = r.lo; r.lo = null; r.good = r.soft = 1; } r.sex = /\b(female|women|woman|f)\b/.test(t) ? 'f' : /\b(male|men|man|m)\b/.test(t) ? 'm' : ''; r.good = r.good || (/normal|desirable|optimal|non.?diabetic|sufficien|adult|low risk|ideal|acceptable|negative|healthy|euthyroid/.test(t) && !/near|above|borderline|abnormal|insuff|control/.test(t) ? 1 : /\bgood\b|control|deficien|insuff|borderline|high|risk|diabet|toxic|poor|raised|trimester|pregnan|child|new.?born|infant|month|elevated|moderate|near|positive|abnormal|intoxic/.test(t) ? -1 : 0); r.score = r.good * 2 + (r.sex ? (r.sex === sex ? 3 : -5) : 0); } return o;
}
const bestRange = rs => { const l = rs.filter(r => r.score >= 0); if (!l.length) return null; return l.reduce((a, b) => b.score > a.score ? b : a); };
const NOT = /^(page|age|sex|gender|phone|mobile|tel|date|id|reg|registration|address|barcode|sample|visit|bill|lab|pin|patient|name|ref|referred|dr|doctor|collected|received|reported|report|printed|uhid|mr|time|no|sid|vid|order|client|customer|center|centre|email|www|http|https|fax|nabl|note|interpretation|comment|comments|reference|remark|version|copyright|road|street|floor|near|dob|passport|aadhaar|invoice|amount|rs|inr)$/;

/** Reads one row: { m (known name), name, v, s, x, u, r (range), xs } */
function readRow(row, hd, B, sec, sex, far) {
  const ws = row.ws; if (hd) ws.forEach((w, i) => { if (i && !w.c && w.g > row.h * .1 && hd.some(c => c.k !== 'name' && Math.abs(c.x0 - w.x) < row.h * .5)) w.c = true; }); let m = nameIn(ws, B, false), end = m ? m.end : 0; const first = ws.findIndex((w, i) => i && (w.c || /[:=]$/.test(ws[i - 1].s) || ws[i - 1].s === ':') && (/^[<>≤≥]?\s?=?[\dlIO|.,]*\d/.test(w.s) || WORDY.test(w.s) || cleanUnit(w.s)));
  const gap0 = ws.findIndex((w, i) => i && w.c && !(i === 1 && /^\d{1,3}[.)]?$/.test(ws[0].s)));
  if (m && m.rest.length) { const stop = ws.slice(end).findIndex(w => w.c || /\d/.test(w.s)), r = plain(ws.slice(end, stop < 0 ? undefined : end + stop).map(w => w.s).join(' ')).split(' '); if (r.some(t => DENY.test(t)) && !/^(ratio)/.test(m.key)) m = null; else if (stop > 0) end += stop; }
  if (!m && far && first > 0) { m = nameIn(ws.slice(0, gap0 > 0 ? gap0 : first), B, true); if (m && m.rest.some(t => DENY.test(t))) m = null; end = gap0 > 0 ? gap0 : first; } if (!m) end = gap0 > 0 ? gap0 : first > 0 ? first : ws.length;
  const name = ws.slice(0, end).map(w => w.s).join(' ').replace(/^[\d.)\s*•-]+(?=[A-Za-z(])/, '').replace(/[:\s*]+$/, ''), tail = ws.slice(end), T = tailOf(tail), o = { m, name, u: '', r: null, first: tail[0], ends: end, rest: tail.length }; if (!tail.length) return o;
  let s = T.s.replace(/(\d):1\b/g, '$1  '); for (const d of s.matchAll(DATE)) if (isDate(d)) s = s.slice(0, d.index) + '#'.repeat(d[0].length) + s.slice(d.index + d[0].length);
  const us = unitsIn(s); let t = s.replace(/\b1\s?(?:st|hours?|hr)\b/gi, q => '§'.repeat(q.length)); for (const q of us) t = t.slice(0, q.a) + '§'.repeat(q.b - q.a) + t.slice(q.b); const rs = rangesIn(t, sex), known = m && labBy[m.id], isText = known && known.text;
  // the result
  const cand = [...t.matchAll(new RegExp(`([<>≤≥]\\s?=?\\s?)?(?<![A-Za-z\\d.§#-])(${NUM})(?![\\d%]*[A-Za-gi-km-zI-KM-Z#])`, 'g'))].filter(c => !rs.some(r => r.lo != null && r.hi != null && c.index < r.b && c.index + c[0].length > r.a)).map(c => { const a = c.index, b = a + c[0].length, [x0, x1] = T.x(a, b); return { v: numb(c[2]), s: (c[1] || '').trim().replace('≤', '<').replace('≥', '>').slice(0, 1), a, b, col: hd ? colOf(x0, x1, hd) : '', fixed: T.fixed(a, b), top: T.at.some(w => w.a <= a && w.b > a && (w.c || w.a === 0)), one: rs.find(r => a < r.b && b > r.a) }; }).filter(c => !Number.isNaN(c.v));
  let v = null; if (hd && hd.some(c => c.k === 'res')) v = cand.find(c => c.col === 'res') || (cand.length === 1 && !cand[0].one && cand[0].top && !['prev', 'ref'].includes(cand[0].col) ? cand[0] : null); else v = cand.find((c, i) => !c.one) || (cand[0] && cand[0].s && cand[0].one && us.length ? cand[0] : null); if (hd && !v) v = cand.find(c => !c.one && c.top && !['prev', 'ref', 'name'].includes(c.col)) || null;
  if (isText || (!v && known) || (!known && !v)) { const a = tail.findIndex(w => (w.c || w.a === 0 || /[:=]$/.test(T.s.slice(0, w.a).trim())) && (!hd || !hd.some(c => c.k === 'res') || colOf(w.x, w.x + w.w, hd) === 'res') && (isText || WORDY.test(w.s))); if (a >= 0) { let b = a + 1; while (b < tail.length && !tail[b].c && b - a < 5) b++; const x = tail.slice(a, b).map(w => w.s).join(' ').replace(/^[:=\s]+/, '').replace(/\s*\/?\s*h\.?p\.?f\.?$/i, '').trim(); if (x && x.length < 28 && (isText || /^(negative|positive|non[- ]?reactive|reactive|nil|absent|present|not detected|detected)$/i.test(x))) { o.x = x; if (isText) return o; } } }
  if (v) { if (!v.s) { const b = T.s.slice(0, v.a); if (/\b(less than|below)\s*$/i.test(b)) v.s = '<'; else if (/\b(more than|greater than|above)\s*$/i.test(b)) v.s = '>'; } o.v = v.v; o.s = v.s; o.fixed = v.fixed; o.gap = tail[0].c || /[:=]/.test((ws[end - 1] || { s: '' }).s.slice(-1)) || tail.some(w => w.c && w.a <= v.a); const good = us.filter(q => !known || !UNITS[m.id] || UNITS[m.id][q.u] !== undefined), l = (good.length ? good : us).sort((a, b) => (a.a < v.a) - (b.a < v.a) || a.a - b.a); if (l.length) { o.u = l[0].u; o.uOk = good.length > 0; } o.after = us.length > 0; }
  o.rs = rs.filter(r => !v || !(v.a < r.b && v.b > r.a)); if (hd && hd.some(c => c.k === 'prev')) o.rs = o.rs.filter(r => colOf(...T.x(r.a, r.b), hd) !== 'prev'); o.r = bestRange(o.rs); return o;
}

// ---------- the whole report ----------
/** Small things that labs do to words: H or L glued to a number, dotted lines, quotes. */
function tidyWord(w) { let s = w.s.replace(/^["'“”‘]+(?=\w)|(?<=\w)["'”’]+$/g, ''), x = w.x, W = w.w; const a = /^[.·_…]{3,}/.exec(s) || /^[.]{2,}(?=\D)/.exec(s), z = /[.·_…]{3,}$/.exec(s), n = s.length || 1; if (a) { x += W * a[0].length / n; W -= W * a[0].length / n; s = s.slice(a[0].length); } if (z && s) { W -= W * z[0].length / n; s = s.slice(0, -z[0].length); } s = s.replace(/^([<>]?\d[\d.,]*)(?:HH?|LL?)\*?$/, '$1'); return s === w.s ? w : { ...w, s, x, w: Math.max(1, W) }; }
/** Two tables next to each other on one page are read one after the other. */
function panels(rows) {
  const at = []; rows.forEach((r, k) => { const ws = r.ws; for (let i = 2; i < ws.length - 1; i++) { if (!ws[i].c || !/[A-Za-z]{2}|[A-Z]\.[A-Z]/.test(ws[i].s) || !ws.slice(0, i).some(w => /\d/.test(w.s))) continue; const m = nameIn(ws.slice(i), BLOOD, false); if (m && ws.slice(i + m.end).some(w => /^\W?\d/.test(w.s)) && nameIn(ws.slice(0, i), BLOOD, false)) { at.push({ k, x: ws[i].x, h: r.h }); break; } } });
  const hk = rows.findIndex(r => { const h = headOf(r); return h && h.filter(c => c.k === 'name').length === 2 && h.filter(c => c.k === 'res').length === 2; }), hx = hk >= 0 ? headOf(rows[hk]).filter(c => c.k === 'name')[1].x0 : 0; let best = []; for (const a of at) { const l = at.filter(b => Math.abs(b.x - a.x) < a.h * 1.6); if (l.length > best.length) best = l; } if (!hx && (best.length < 4 || best.length < at.length * .6)) return rows;
  let from = hx ? hk : best[0].k, to = hx ? hk : best[best.length - 1].k; const X = hx ? hx - rows[hk].h * .7 : Math.min(...best.map(b => b.x)) - best[0].h * .7; if (!hx) for (let k = from - 1; k >= Math.max(0, from - 3); k--) if (headOf(rows[k])) { from = k; break; } while (to + 1 < rows.length && !(headOf(rows[to + 1]) || []).some(c => c.k === 'name') && (hx || rows[to + 1].ws.some(w => w.x < X) !== rows[to + 1].ws.some(w => w.x >= X))) to++;
  const cut = f => rows.slice(from, to + 1).map(r => { const ws = r.ws.filter(f); if (ws[0]) { ws[0].c = true; ws[0].g = 99; } return { ...r, ws }; }).filter(r => r.ws.length); return [...rows.slice(0, from), ...cut(w => w.x < X), ...cut(w => w.x >= X), ...rows.slice(to + 1)];
}
const M3 = 'janfebmaraprmayjunjulaugsepoctnovdec', dateOf = m => { let y, mo, d; if (m[1]) { d = +m[1]; mo = +m[2]; y = +m[3]; if (mo > 12 && d <= 12) [d, mo] = [mo, d]; } else if (m[4]) { d = +m[4]; mo = M3.indexOf(m[5].toLowerCase()) / 3 + 1; y = +m[6]; } else if (m[7]) { y = +m[7]; mo = +m[8]; d = +m[9]; } else { mo = M3.indexOf(m[10].toLowerCase()) / 3 + 1; d = +m[11]; y = +m[12]; } if (y < 100) y += 2000; if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1990) return ''; return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
const SECT = [['urine', /\burine\b|\burinalysis\b/], ['stool', /\bstool\b|f(a)?ecal|f(a)?eces/], ['semen', /\bsemen\b|\bsperm/], ['fluid', /\b(csf|pleural|ascitic|cerebrospinal|synovial)\b/], ['blood', /h(a)?emogram|\bcbc\b|complete blood|blood count|lipid|liver|kidney|renal|thyroid|bio ?chem|h(a)?emato|immuno|serolog|vitamin|diabet|electrolyte|iron|hba1c|coagul|\bserum\b|\bplasma\b|whole blood|hormone|cardiac/]];
/**
 * words: [{ s, x, y, w, h, l?, p }] of all pages, p = page. my: { sex, age }, now: today.
 * -> { kind: 'lab' | 'text' | 'none', rows: [{ id or '', n name as printed, v, s, x, u, lo, hi, d: doubt, fix, own }], date, dates, who, title, text }
 */
export function readLab(o) {
  const r = readPages(o), pages = new Set((o.words || []).map(w => w.p || 0)); if (r.kind !== 'lab' || pages.size < 2) return r;
  // a report inside a longer file (a policy, a discharge summary): only its own pages count
  const n = {}, own = {}; for (const e of r.rows) if (e.id) n[e.p] = (n[e.p] || 0) + 1; else if (e.lo != null || e.hi != null) own[e.p] = (own[e.p] || 0) + 1; const keep = p => n[p] || (own[p] > 2 && r.heads.has(p)); if (![...pages].some(p => !keep(p))) return r;
  const q = readPages({ ...o, words: o.words.filter(w => keep(w.p || 0)) }); if (q.kind !== 'lab') return r; return { ...q, date: q.date || r.date, dates: q.dates.length ? q.dates : r.dates, who: { ...r.who, ...q.who } };
}
function readPages({ words = [], my = {}, now = P.today() }) {
  const pages = new Map(); for (const w0 of words) { if (!w0.s || !w0.s.trim()) continue; const w = tidyWord(w0); if (!w.s) continue; pages.has(w.p || 0) ? pages.get(w.p || 0).push(w) : pages.set(w.p || 0, [w]); }
  const rows = [...pages.values()].flatMap(W => panels(rowsOf(W))), texts0 = rows.map(r => r.ws.map(w => w.s).join(' ')), who = whoIs(texts0), sex = who.sex || my.sex || 'm';
  for (let i = 0; i + 1 < rows.length; i++) for (const w of rows[i].ws) if (/\d\s?[-–—]$|^[-–—]$|^to$/i.test(w.s)) { const q = rows[i].ws, k = q.indexOf(w), n = rows[i + 1].ws; if (q[k + 1] && !q[k + 1].c) continue; let a = k; while (a && !q[a].c) a--; const j = n.findIndex(x => /^\d[\d.,]*$/.test(x.s) && x.c !== false && Math.abs(x.x - q[a].x) < rows[i].h * 2.5); if (j < 0 || rows[i + 1].y - rows[i].y > rows[i].h * 2.2) continue; const [x] = n.splice(j, 1); if (n[j]) n[j].c = true; x.c = false; x.x = w.x + w.w + 1; q.splice(k + 1, 0, x); break; }
  const texts = rows.map(r => r.ws.map(w => w.s).join(' ')), all = texts.join('\n'), used = new Set();
  let hd = null, sec = '', out = [], wait = null, lastV = null, cur = 0, hdAt = -9; const heads = new Set(), miss = [], cam = words.some(w => w.l !== undefined);
  const put = (r, q) => { const t = labBy[q.id] || null, e = { p: rows[cur].ws[0].p || 0, id: q.id || '', n: r.name, u: q.u || '', sec, d: '', sure: q.sure, k: q.k || 0 }; if (r.x !== undefined && (r.v === undefined || (t && t.text))) e.x = r.x; else { e.v = r.v; if (r.s) e.s = r.s; } if (r.r) { e.lo = r.r.lo; e.hi = r.r.hi; } if (r.fixed) e.d = 'digits'; out.push(e); return e; };
  for (let i = 0; i < rows.length; i++) {
    cur = i; const row = rows[i], h = headOf(row); if (h && !row.ws.some(w => /^\d+\.\d+$/.test(w.s))) { // the head of a table can have two lines
      if (hd && hdAt >= i - 2 && row.y - rows[hdAt].y < row.h * 3) for (const c of h) { const o = hd.find(q => q.x0 < c.x1 && q.x1 > c.x0); if (o) { o.x0 = Math.min(o.x0, c.x0); o.x1 = Math.max(o.x1, c.x1); if (o.k !== 'prev' && o.k !== 'ref' && /prev|ref/.test(c.k)) o.k = c.k; } else hd.push(c); } else hd = h; hdAt = i; heads.add(row.ws[0].p || 0); wait = null; continue; }
    if (!row.ws.length) continue; if (/\b(name|age|sex|gender|dob|uhid|phone|mobile|address|ref(erred)?\.? ?by)\b\W{0,4}(\/\s?\w+\W{0,3})?:/i.test(texts[i]) && !nameIn(row.ws, BLOOD, false)?.sure) { wait = null; continue; } if (/^\W*(pt\.?|patient) ?('s)? ?name/i.test(texts[i])) continue;
    const low = texts[i].toLowerCase(), B = sec === 'urine' || (/\burine\b/.test(low) && !/24/.test(low)) ? URINE : BLOOD, foreign = /stool|semen|fluid/.test(sec), r = readRow(row, hd, B, sec, sex, true), id = r.m && !foreign ? r.m.id : '', val = r.v !== undefined || r.x !== undefined;
    if (!val && row.ws.length < 12) { const s = SECT.find(q => q[1].test(low)); if (s && !/^(note|comment|interpret)/.test(low) && !(sec === 'urine' && s[0] === 'blood' && /examination|microscop|sediment/.test(low) && !/blood|serum/.test(low))) sec = s[0]; }
    const bare = k => { const q = rows[k]; if (!q || !q.ws.length || headOf(q)) return false; if (q.bare === undefined) { const z = readRow(q, hd, B, sec, sex, false); q.bare = z.v === undefined && z.x === undefined; } return q.bare; }, first1 = q => q ? q.ws.slice(0, (q.ws.findIndex((w, k) => k && w.c) + 1 || q.ws.length + 1) - 1) : [], nx = rows[i + 1], nw = nx ? nx.ws.slice(0, (nx.ws.findIndex((w, k) => k && w.c) + 1 || nx.ws.length + 1) - 1) : [], two = () => { // the name may go on below, or have begun above
      const a = row.ws.slice(0, r.ends), fit = (p, n) => p && n && p.length && p.length < 8 && Math.abs(p[0].x - row.ws[0].x) < row.h * 4 && !p.some(w => /^\d+\.\d+$/.test(w.s)) && n < row.h * 3.4, pr = rows[i - 1], pw = first1(pr), pp = rows[i - 2], ppw = first1(pp), up = pr && !used.has(i - 1) && bare(i - 1) && fit(pw, row.y - pr.y), dn = nx && bare(i + 1) && fit(nw, nx.y - row.y), up2 = up && pp && !used.has(i - 2) && bare(i - 2) && fit(ppw, row.y - pp.y) && pr.ws.length < 8, n2 = rows[i + 2], n2w = first1(n2), dn2 = dn && n2 && bare(i + 2) && fit(n2w, n2.y - row.y), has = r.m && !r.m.s ? r.m.n : 0; let best = null;
      for (const [on, l, us] of [[dn, [a, nw], [i + 1]], [up, [pw, a], [i - 1]], [up && dn, [pw, a, nw], [i - 1, i + 1]], [dn2, [a, nw, n2w], [i + 1, i + 2]], [up2, [ppw, pw, a], [i - 2, i - 1]], [up2 && dn, [ppw, pw, a, nw], [i - 2, i - 1, i + 1]]]) {
        if (!on) continue; const ws = l.flat(), j = nameIn(ws, B, false), need = ws.length - l[l.length - 1].length; if (!j || j.s || j.n <= Math.max(has, best ? best.j.n : 0) || j.end <= need || (j.rest.length && !/^[\[(]/.test(ws[j.end] ? ws[j.end].s : '') && !j.rest.every(t => HARM.test(t)) && (nameIn(ws.slice(j.end), B, false) || {}).id !== j.id)) continue; if (j.rest.some(t => DENY.test(t))) continue; best = { id: j.id, j, us, name: ws.map(w => w.s).join(' ') };
      } return best; };
    // a row with a number but no name: it belongs to the name above, or to a name that is written around it
    const bareName = !r.name || /^\(/.test(r.name) || !/[A-Za-z]{3}/.test(r.name);
    if (val && !id && bareName && wait && i - wait.i <= 2) { const j = nx && nx.ws.length < 7 ? nameIn([...wait.ws, ...nx.ws], B, false) : null, q = j && !j.s && j.n > wait.m.n && j.end > wait.ws.length ? j.id : wait.m.id; take({ ...r, name: wait.name }, q, wait.m.sure); wait = null; continue; }
    if (cam && !val && r.r && row.ws.length < 13 && !foreign) { const j = (r.name && two()) || (id ? { id, name: r.name } : null); if (j && !(labBy[j.id] || {}).text) miss.push({ id: j.id, n: j.name, u: r.u || '', lo: r.r.lo, hi: r.r.hi }); }
    if (id && !val) { if (used.has(i)) continue; wait = { i, m: r.m, ws: row.ws.slice(0, r.ends || row.ws.length), name: r.name }; if (r.r) { /* a range without a result: nothing to save */ } continue; }
    if (!val) { // more of a range: "Desirable: < 200"
      if (lastV && i - lastV.i <= 7 && ((lastV.e.lo == null && lastV.e.hi == null) || lastV.soft) && row.ws.length < 10 && /\d/.test(texts[i])) { const q = bestRange(rangesIn(texts[i], sex)); if (q && (q.good > 0 || q.sex || (/\bref|interval|\brange|normal|biological/i.test(texts[i]) && i - lastV.i <= 2)) && !(lastV.soft && q.soft)) { setRange(lastV.e, q); lastV.soft = q.soft; } } continue; }
    if (id) { const j = two(); if (j && (j.id !== id || !r.m.sure)) { j.us.forEach(k => used.add(k)); take({ ...r, name: j.name }, j.id, 1); wait = null; continue; } take(r, id, r.m.sure); continue; }
    if (wait && i - wait.i === 1 && r.name && /^\(|^(total|direct|serum|plasma|automated|calculated|by|method)/i.test(r.name)) { take({ ...r, name: wait.name }, wait.m.id, wait.m.sure); wait = null; continue; }
    const j = foreign ? null : two(); if (j) { j.us.forEach(k => used.add(k)); take({ ...r, name: j.name }, j.id, 1); wait = null; continue; }
    // a test that Halfstep does not know
    const k = plain(r.name).split(' '); if (r.v === undefined && r.x && hd && r.name && k.length < 6 && hd.some(c => c.k === 'res') && !r.m && !k.some(t => NOT.test(t))) { put({ ...r, r: null }, { id: '', u: '', sure: 0 }).own = 1; lastV = null; continue; } if (r.v === undefined || !r.gap || r.name.length < 2 || r.name.length > 64 || !/[A-Za-z]{2}/.test(r.name) || k.length > 9 || k.some(t => NOT.test(t)) || (!r.u && !r.r)) continue;
    if (row.ws.slice(0, r.ends).some(w => /[.?!]$/.test(w.s) && w.s.length > 4)) continue; const e = put(r, { id: '', u: r.u, sure: 0 }); e.own = 1; if (sec && sec !== 'blood') e.n = e.n; lastV = { i, e };
    if (r.m && foreign) e.n = `${e.n} (${sec})`;
  }
  function setRange(e, q) { if (!e.id) { e.lo = q.lo; e.hi = q.hi; return; } const f = tidy(e.id, e.v, e.u, q.lo, q.hi, sex); if (f.lo != null || f.hi != null) { e.lo = f.lo; e.hi = f.hi; } }
  function take(r, id, sure) {
    const t = labBy[id]; if (t.text || r.v === undefined) { if (r.x === undefined) return; const old = out.find(q => q.id === id); if (old) return; put(r, { id, sure, k: 2 }); lastV = null; return; }
    if (/^(rbs)$/.test(id) && r.name) { const q = r.name.toLowerCase(); if (/fast/.test(q)) id = 'fbs'; else if (/\bpp\b|post|after|2 ?h/.test(q)) id = 'ppbs'; }
    if (!r.gap && !r.u && !(r.r && r.ends + r.rest < 9)) return; if (r.m && !r.m.sure && !r.u && !r.r) return;
    if (/^(neut|lymph|mono|eos|baso)$/.test(id) && UNITS.wbc[r.u]) id = 'a' + id;
    const f = tidy(id, r.v, r.u, r.r ? r.r.lo : null, r.r ? r.r.hi : null, sex, r.s); if (!f) return; const k = (f.uOk ? 2 : 0) + (r.r ? 2 : 0) + (r.gap ? 1 : 0) + (hd ? 1 : 0) + (sure ? 1 : 0); if (k < 2 && !(hd && r.gap)) return;
    if (r.u && !f.d && UNITS[id] && Object.keys(UNITS[id]).length && UNITS[id][r.u] === undefined) { if (!f.uOk) return; f.d = 'unit'; } const e = { p: rows[cur].ws[0].p || 0, id, n: r.name, u: f.u, v: f.v, sec, k, d: r.fixed && !f.d ? 'digits' : f.d || (sure ? '' : 'name') }; if (r.s) e.s = r.s; if (f.lo != null) e.lo = f.lo; if (f.hi != null) e.hi = f.hi; if (f.fix) e.was = r.v;
    const old = out.findIndex(q => q.id === id); if (old >= 0) { const q = out[old]; if (q.k >= k) { if (q.v !== e.v && !e.d && k >= 4 && Math.abs(norm(id, q.v, q.u) / norm(id, e.v, e.u) - 1) > .02) q.d = q.d || 'twice'; return; } out.splice(old, 1); } out.push(e); lastV = { i: cur, e };
  }
  // do they fit together?
  const v = {}; for (const e of out) if (e.id && e.v !== undefined && !e.s) v[e.id] = norm(e.id, e.v, e.u); const D = doubts(v); for (const e of out) if (D[e.id]) { if (D[e.id].fix !== undefined) { const f = D[e.id].fix / v[e.id]; e.d = 'point'; e.was = e.v; e.v = r3(e.v * f); } else e.d = e.d || 'sum'; }
  const known = out.filter(e => e.id), dates = datesIn(rows, texts, now), labby = /laborator|patholog|diagnos|specimen|biological|reference|interval|serum|haemat|hemat|investigation|sample/i.test(all), n = words.length;
  const kind = known.length >= 3 || (known.length && (labby || known.some(e => e.lo != null || e.hi != null))) || (labby && heads.size && out.filter(e => e.lo != null || e.hi != null).length >= 2) ? 'lab' : n >= 40 ? 'text' : 'none';
  // on a photo a small number can stay unread: the test is shown without it, so that it is not forgotten
  const lost = kind === 'lab' ? miss.filter((m, i) => !out.some(e => e.id === m.id) && miss.findIndex(q => q.id === m.id) === i).slice(0, 12).map(m => ({ ...m, d: 'none', sec: '' })) : [];
  return { kind, heads, lost, rows: kind === 'lab' ? out.filter(e => e.id || labby || known.length > 2) : [], known: known.length, date: dates[0] || '', dates, who, labby, impression: kind === 'text' ? impression(texts) : '', words: n };
}
/** Puts value, unit and range into order: a missing unit is taken from the range, a lost decimal point is put back and marked. null: this cannot be the value of this test. */
function tidy(id, v, u, lo, hi, sex, sign) {
  const t = labBy[id], m = UNITS[id] || {}, dr = range(id, sex); let uOk = !Object.keys(m).length || (u && m[u] !== undefined), d = '', fix = 0; if (!uOk) u = '';
  if (!uOk || !fits(id, norm(id, v, u))) { const g = guess(id, v, lo, hi, sex); if (g) { u = g; uOk = true; } else if (!uOk && fits(id, v)) u = Object.keys(m)[0] || ''; }
  if (!fits(id, norm(id, v, u)) && !sign) { const f = (uOk || hi != null || lo != null) && [.1, 10, .01, 100].find(q => { const n = norm(id, v * q, u); return fits(id, n) && dr && n > dr[0] * .5 && n < dr[1] * 1.7; }); if (!f) return null; v = r3(v * f); d = 'point'; fix = 1; }
  // a printed range that is far away from what is usual was read wrong, or belongs to something else
  if (dr && (lo != null || hi != null)) { const ok = (a, b) => { const x = b != null ? norm(id, b, u) / (dr[1] || 1) : norm(id, a, u) / (dr[0] || dr[1] || 1); return x > .22 && x < 4.5; }; if (!ok(lo, hi)) { const f = [.1, 10, .01].find(q => ok(lo != null ? lo * q : null, hi != null ? hi * q : null)); if (f && lo != null && hi != null) { lo = r3(lo * f); hi = r3(hi * f); } else lo = hi = null; } else if (lo != null && hi != null && norm(id, lo, u) > dr[1] * 1.4) lo = hi = null; }
  if (!d && dr && !fix && lo != null && hi != null && Number.isInteger(v) && v > hi * 4 && v / 10 >= lo * .7 && v / 10 <= hi * 1.4 && !/^(alt|ast|ggt|alp|ck|ldh|crp|hscrp|ferr|tsh|tpo|prl|esr|b12|insulin|acr|malb|lip|amy|tg|ddimer|raf|psa)$/.test(id)) d = 'ten';
  if (id === 'rbs' && !d) d = ''; return { v, u, lo, hi, uOk, d, fix };
}
function whoIs(texts) {
  const o = {}; for (const t of texts.slice(0, 45)) { const s = t.toLowerCase(); if (!o.age) { const m = /\bage\b[^a-z\d]{0,6}(?:(?:sex|gender)[^a-z\d]{0,6})?(\d{1,3})\b/.exec(s) || /(\d{1,3})\s?(?:years?|yrs?|y)\b[^a-z\d]{0,4}(?:male|female|m|f)\b/.exec(s) || /\b(?:male|female|m|f)\s?[\/,]\s?(\d{1,3})\s?(?:years?|yrs?|y)\b/.exec(s) || /(?<![\d\/.-])(\d{1,2})\s?(?:y\s?)?\/\s?(?:male|female|m|f)\b/.exec(s); if (m && +m[1] > 0 && +m[1] < 110) o.age = +m[1]; }
    if (!o.sex) { const m = /\b(?:sex|gender)\b[^a-z]{0,6}(?:\d{1,3}\s?(?:years?|yrs?|y)?\b[^a-z]{0,5})?(male|female|m|f)\b/.exec(s) || /\d{1,3}\s?(?:years?|yrs?|y)\b(?:\s?\d{1,2}\s?m\w*\s?\d{1,2}\s?d\w*)?[^a-z\d]{0,4}(male|female|m|f)\b/.exec(s) || /\b(male|female|m|f)\s?[\/,]\s?\d{1,3}\s?(?:years?|yrs?|y)\b/.exec(s) || /(?<![\d\/.-])\d{1,2}\s?(?:y\s?)?\/\s?(male|female|m|f)\b/.exec(s); if (m) o.sex = m[1][0]; } } return o;
}
/** Days printed on the report, the best guess for the day of the blood test first. */
function datesIn(rows, texts, now) {
  const f = {}; texts.forEach((t, i) => { for (const m of t.matchAll(DATE)) { const d = dateOf(m); if (!d || d > now || !isDate(m)) continue; let l = t.slice(Math.max(0, m.index - 30), m.index).toLowerCase(); const up = i && !/[a-z]{4}/.test(l) ? texts[i - 1].toLowerCase() : ''; if (!/[a-z]{3}/.test(l)) l = up; const s = /birth|dob/.test(l) ? -9 : /collect|drawn|sampl|taken/.test(l) ? 6 : /receiv|regist|book|visit|accession/.test(l) ? 5 : /report|releas|print|approv|authent/.test(l) ? 4 : /date/.test(l) ? 3 : 1; if (s > (f[d] || -8)) f[d] = s; } });
  return Object.keys(f).filter(d => f[d] > 0).sort((a, b) => f[b] - f[a] || (a < b ? -1 : 1)).slice(0, 4);
}
/** Reports in sentences (x-ray, ultrasound): the lines under "Impression", as a start for a note. */
function impression(texts) { const i = texts.findIndex(t => /^\W*(impression|conclusion|opinion|final diagnosis|summary)\b/i.test(t)); if (i < 0) return ''; const o = [texts[i].replace(/^\W*(impression|conclusion|opinion|final diagnosis|summary)\W*/i, '')]; for (let k = i + 1; k < texts.length && k < i + 9; k++) { if (/^\W*(dr\b|note|advi[sc]e|consultant|signature|\*+|end of|disclaimer|page)/i.test(texts[k])) break; o.push(texts[k]); } return o.join(' ').replace(/\s+/g, ' ').trim().slice(0, 600); }

// ---------- saved reports ----------
/** Newest last. */
export const labs = main => Object.entries((main || {}).labs || {}).filter(([, r]) => r && r.d && (r.v || r.note)).map(([id, r]) => ({ id, ...r, v: r.v || {} })).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.t || 0) - (b.t || 0));
/** Every reading of one test: [{ d, e, rid }], oldest first, one a day (the later report wins). */
export function history(list, k) { const o = {}; for (const r of list) if (r.v[k]) o[r.d] = { d: r.d, e: r.v[k], rid: r.id }; return Object.values(o).sort((a, b) => a.d < b.d ? -1 : 1); }
/** The newest reading of every test. */
export function newest(list) { const o = {}; for (const r of list) for (const k in r.v) o[k] = { d: r.d, e: r.v[k], rid: r.id }; return o; }
export const nameOf = (k, e) => labBy[k] ? labBy[k].n : (e && e.n) || k;
export const ownKey = n => 'o_' + (plain(n).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'test');
/** "13.5 g/dL" as printed on the report. */
export const said = (k, e) => e.x !== undefined && e.v === undefined ? e.x : `${e.s || ''}${fmtOwn(e.v)}${e.u && unitText(e.u) ? ' ' + unitText(e.u) : ''}`;
const fmtOwn = v => Math.abs(v) >= 1000 ? (+v).toLocaleString('en-IN') : String(+(+v).toFixed(3));
export const rangeText = e => e.lo != null && e.hi != null ? `${fmtOwn(e.lo)} to ${fmtOwn(e.hi)}` : e.hi != null ? `up to ${fmtOwn(e.hi)}` : e.lo != null ? `${fmtOwn(e.lo)} or more` : '';
