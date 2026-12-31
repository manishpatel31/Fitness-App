// "Tour of my body": which parts of the body the saved lab and scale values belong to, and what is said there. Pure, so the tests can call it.
// It never makes a diagnosis. It shows the own values against the range of the own report, with the same words as the Lab and Body pages.
import { labs, state, scaleOf, said, nameOf } from './lab.js'; import { bundle, review, tips, keyWeight, shortName } from './lab-look.js'; import { reports, byKey, show, zones, zoneOf } from './body.js';
// ks: lab values, bk: scale values, the ones worth showing first
export const PARTS = [
  { id: 'thyroid', n: 'Thyroid', line: 'A small butterfly in your neck. It sets the speed at which the whole body runs.', g: 'thyroid', ks: ['tsh', 'ft4', 't4', 'ft3', 't3', 'tpo'] },
  { id: 'heart', n: 'Heart and vessels', line: 'It beats about 100,000 times a day. The fats in your blood decide how smooth its pipes stay.', g: 'lipid', ks: ['ldl', 'tg', 'hdl', 'nonhdl', 'tc', 'hscrp', 'crp', 'homo', 'apob', 'lpa'] },
  { id: 'blood', n: 'Inside your blood', line: 'Red cells bring oxygen, white cells keep watch, and tiny platelets close every small cut.', g: 'blood', ks: ['hb', 'wbc', 'plt', 'b12', 'ferr', 'iron', 'folate', 'rbc', 'hct', 'mcv', 'esr', 'rdw', 'mch', 'mchc', 'aneut', 'alymph', 'aeos'] },
  { id: 'liver', n: 'Liver', line: 'Your chemical factory. It stores sugar, cleans the blood, and it can heal itself.', g: 'liver', ks: ['alt', 'ast', 'ggt', 'tbil', 'alp', 'alb', 'dbil', 'ibil', 'tp', 'glob'] },
  { id: 'sugar', n: 'Pancreas and sugar', line: 'It makes insulin, the key that lets sugar into your cells.', g: 'sugar', ks: ['a1c', 'fbs', 'ppbs', 'rbs', 'homa', 'insulin', 'eag'] },
  { id: 'kidney', n: 'Kidneys', line: 'Two filters, each the size of a fist. They clean about 180 litres a day and give almost all of it back.', g: 'kidney', ks: ['creat', 'egfr', 'urea', 'bun', 'uric', 'k', 'na', 'acr', 'malb', 'cl', 'mg', 'phos'] },
  { id: 'bones', n: 'Bones', line: 'Alive, not stone. They rebuild themselves all the time, with calcium, vitamin D and walking.', g: 'vit', ks: ['vitd', 'ca', 'ica', 'pth'], bk: ['bone'] },
  { id: 'muscle', n: 'Muscles', line: 'They burn energy even while you sit. Protein and strength exercises keep them while the weight goes down.', bg: 'm', bk: ['skP', 'musP', 'mus', 'proP'] },
  { id: 'fat', n: 'Fat', line: 'It stores energy, keeps you warm and makes hormones, so some of it is needed. The part deep in the belly usually goes first.', bg: 'f', bk: ['fat', 'visc', 'sub'] },
  { id: 'water', n: 'Water', line: 'Most of you is water. Muscle holds a lot of it, fat only a little.', bg: 'a', bk: ['wat', 'watKg'] },
];
const bars = (z, from, to, v) => { let a = from; const w = to - from; return { at: Math.max(2, Math.min(98, (v - from) / w * 100)), z: z.map(([b, c]) => { const r = [Math.max(.5, (b - a) / w * 100), c]; a = b; return r; }) }; };
const lab = (k, e, sex) => { const s = state(k, e, sex), q = scaleOf(k, s); return { k, kind: 'lab', n: shortName(k, e), full: nameOf(k, e), say: said(k, e), w: s.w, c: s.c, side: s.side, today: !!s.today, bar: q && q.to > q.from ? bars(q.z, q.from, q.to, s.n) : null }; };
const own = (k, x, sex) => { const z = zones(k, sex), o = zoneOf(k, x.v[k], sex), t = byKey[k]; return { k, kind: 'body', n: t.n, full: t.n, say: `${show(k, x.v[k])}${t.u === '%' ? '%' : t.u && t.u !== 'level' ? ' ' + t.u : ''}`, w: o ? o[1] : (x.r || {})[k] || '', c: o ? o[2] : '', side: o && o[2] !== 'g' ? 1 : 0, bar: z ? bars(z.z.map(q => [q[0], q[2]]), z.from, z.z[z.z.length - 1][0], x.v[k]) : null }; };
/** -> null without reports, or { parts: [{ id, n, line, vals, tone, go }], lab: day of the lab report, scale: day of the scale report, n, ok, good, look, tip } */
export function tour({ main, days, now, p, noK, ctx }) {
  const list = labs(main), b = bundle(list), sc = noK ? null : reports(days).filter(r => r.d <= now).pop(), v = b ? b.v : {}, sex = p.sex, parts = []; if (!b && !sc) return null;
  for (const q of PARTS) {
    const l = q.ks ? q.ks.filter(k => v[k] && (v[k].v !== undefined || v[k].x !== undefined)).map((k, i) => ({ ...lab(k, v[k], sex), i })) : [], s = sc && q.bk ? q.bk.filter(k => sc.v[k] != null && typeof sc.v[k] === 'number').map((k, i) => ({ ...own(k, sc, sex), i: i + 20 })) : []; if (!l.length && !s.length) continue;
    const all = [...l, ...s].sort((a, c) => (c.side ? 1 : 0) - (a.side ? 1 : 0) || a.i - c.i), out = all.filter(x => x.side), red = all.some(x => x.c === 'r');
    parts.push({ id: q.id, n: q.n, line: q.line, vals: all.slice(0, 3), more: Math.max(0, all.length - 3), out: out.length, tone: all.some(x => x.today) ? 'now' : out.length ? red ? 'r' : 'y' : all.some(x => x.c) ? 'g' : '', go: l.length ? ['lab', all.find(x => x.kind === 'lab').k] : ['body', all[0].k] });
  }
  if (!parts.length) return null; const r = b ? review({ id: b.id, d: b.d, v: b.v }, b.before, ctx) : null, ks = r ? [...r.ks, ...r.near.map(i => i.k)] : [], tip = ks.length ? tips(ks, { ...ctx, date: b.d }, 1)[0] : null;
  const look = r ? r.ks.filter(k => keyWeight(k) > 1).slice(0, 3).map(k => shortName(k, v[k])) : [];
  return { parts, lab: b ? b.d : '', scale: sc ? sc.d : '', n: r ? r.n : 0, ok: r ? r.ok : 0, urgent: r ? r.urgent.length : 0, good: parts.filter(x => x.tone === 'g').map(x => x.n), look, tip: tip && !(r && r.urgent.length) ? { t: tip.t, x: tip.x.split(/(?<=[.!?]) /).slice(0, 2).join(' ') } : null };
}
