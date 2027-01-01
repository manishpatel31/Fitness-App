// One sentence, many entries: "2 roti aur ek katori dal, 3 glass pani, 10 min walk". Works without internet. Pure.
import { FOODS, NORM } from './foods.js'; import { MORE, dishFor } from './menu.js';
const N = o => Object.fromEntries(Object.entries(o).flatMap(([v, w]) => w.split(' ').map(x => [NORM(x), +v])));
const NUM = N({ .5: 'aadha adha aadhi adhi half', 1: 'ek one a an', 1.5: 'dedh derh', 2: 'do two double dono', 2.5: 'dhai adhai', 3: 'teen tin three', 4: 'char chaar four', 5: 'paanch panch five', 6: 'chhe chhah che six', 7: 'saat sat seven', 8: 'aath ath eight', 9: 'nau nine', 10: 'das dus ten', 12: 'barah twelve', 15: 'pandrah fifteen', 20: 'bees twenty', 30: 'tees thirty' });
const W = s => new Set(s.split(' ').map(NORM)), SADHE = NORM('sadhe'), SAVA = NORM('sava');
const UNIT = W('katori bowl plate glass cup piece pieces pcs pc slice spoon chammach chamach tukda tukde gram grams gm gms g ml bite portion serving packet pkt pack'), GRAM = W('gram grams gm gms g ml');
const AND = W('aur and plus with sath saath phir then evam evan bhi also'), FILL = W('ke ki ka ko se me mein mai maine i had have ate eat eaten khaya khayi khaye khali kha liya li liye kiya kiye ki hai the thi tha drank piya pi pee peeya pee some thoda thodi today aaj in for of my meal food total approx about around lagbhag karib bas only just was');
const SLOT = { b: W('breakfast nashta naashta nasta subah morning'), l: W('lunch dopahar dopaher afternoon'), s: W('snack snacks shaam sham evening'), d: W('dinner raat rat night') };
const WATER = W('pani paani water jal'), WEIGH = W('wajan vajan weight vazan wazan wt'), WALK = W('walk walked walking tahla tahle tehla tahalna paidal ghuma chala'), STEPS = W('steps step kadam'), MINS = W('min mins minute minutes'), HOUR = W('ghanta ghante hour hours hr'), KG = W('kg kilo kgs'), LITRE = W('litre liter litres liters l ltr'), KAL = W('kal yesterday');
/** Words of every day that stand for one dish. */
const PLAIN = Object.fromEntries(Object.entries({ rice: 'chawal bhat rice', dahi: 'dahi curd yogurt', egg: 'anda ande egg eggs andaa', mixveg: 'sabzi sabji subji sabjee vegetable', arhardal: 'dal daal', fishcurry: 'machli machhli fish', chickencurry: 'chicken murga murgi', milk: 'doodh dudh milk', salad: 'salad', chai: 'chai tea', roti: 'roti rotiyan chapati phulka', muttoncurry: 'mutton', banana: 'kela kele', apple: 'seb' }).flatMap(([id, w]) => w.split(' ').map(x => [NORM(x), id])));
let index = null; const phrase = f => [f.n, ...String(f.al || '').split(/\s*,\s*|\s+/).filter(x => x.length > 2)];
/** Every name and every other spelling, his own dishes first. A longer phrase always wins over a shorter one. */
function build(own) {
  const m = new Map(), all = [...FOODS, ...MORE], key = n => NORM(n).split(/\s+/).filter(Boolean).slice(0, 6).join(' '), put = (k, f) => { if (k && NUM[k] === undefined && !m.has(k)) m.set(k, f); };
  own.forEach(f => put(key(f.n), f)); all.forEach(f => put(key(f.n), f)); Object.entries(PLAIN).forEach(([k, id]) => put(k, all.find(f => f.id === id)));
  // other spellings: the dish with the shortest name wins, so "bhat" is rice and not a dish with rice in it
  [...own, ...all].sort((a, b) => NORM(a.n).split(' ').length - NORM(b.n).split(' ').length).forEach(f => phrase(f).slice(1).forEach(n => put(key(n), f))); return m;
}
const num = w => w === undefined ? null : /^\d+(\.\d+)?$/.test(w) ? +w : NUM[w] !== undefined ? NUM[w] : null;
/**
 * -> { items: [{ f, q, m, sure, said }], water, kg, walk, steps, kal, unknown: [words], n } or null when it is only a name to search for.
 * own: his own dishes. find: gives the food with his own numbers for an id. diet filter stays with the caller.
 */
export function readLine(text, own = []) {
  const clean = String(text).toLowerCase().replace(/\band[ae]+\b/g, 'egg').replace(/½/g, ' .5 ').replace(/¼/g, ' .25 ').replace(/(\d)\s*\/\s*(\d)/g, (m, a, b) => ' ' + (+a / +b || 1).toFixed(2) + ' ').replace(/[०-९]/g, c => c.charCodeAt(0) - 2406).replace(/(\d)[,](\d{3})\b/g, '$1$2').replace(/(\d+(?:\.\d+)?|\.\d+)\s*(?=[a-z\u0900-\u097f])/g, ' $1 ').replace(/[x×*]\s*(\d)/g, ' $1').replace(/(^|[^\d])\.(\d)/g, '$10.$2').replace(/(\d)\.(?!\d)/g, '$1 ').replace(/[,;+\n|&()]/g, ' , ');
  const raw = clean.split(/\s+/).filter(Boolean), pairs = raw.flatMap(w => (w === ',' || /^\d/.test(w) ? [w] : NORM(w.replace(/-/g, ' ')).split(' ')).filter(Boolean).map(x => [x, w])), T = pairs.map(x => x[0]); if (!T.length || T.length > 60) return null;
  if (!index || index.own !== own.map(f => f.id + f.n + f.al).join()) { index = { own: own.map(f => f.id + f.n + f.al).join(), m: build(own) }; } const m = index.m;
  const out = { items: [], water: 0, kg: 0, walk: 0, steps: 0, kal: false, unknown: [] }; let q = null, unit = '', slot = '', loose = [], heard = [], marks = 0, last = null;
  const at = i => { for (let n = Math.min(6, T.length - i); n; n--) { const w = T.slice(i, i + n); if (w.includes(',')) continue; const f = m.get(w.join(' ')) || (n === 1 && w[0].length > 3 && /s$/.test(w[0]) ? m.get(w[0].slice(0, -1)) : null); if (f) return { f, n }; } return null; };
  const amount = (f, k, u) => { if (k === null) return 1; if (!GRAM.has(u)) return k; const g = /(\d+)\s*(g|ml)\b/.exec(f.u); return g ? Math.max(.1, Math.round(k / +g[1] * 10) / 10) : Math.max(.5, Math.round(k / 100 * 2) / 2); };
  const add = (f, sure, said) => { const e = { f, q: Math.min(50, amount(f, q, unit)), m: slot, sure: sure && !(q !== null && GRAM.has(unit) && !/\d+\s*(g|ml)\b/.test(f.u)), said }; if (q !== null) marks++; last = q === null ? e : null; const same = out.items.find(x => x.f.id === f.id && x.m === slot); same ? same.q += e.q : out.items.push(e); q = null; unit = ''; };
  const flush = () => { if (!loose.length) return; const said = loose.join(' '), r = said.length > 2 ? dishFor(said, own) : null, words = heard.join(' '); loose = []; heard = []; r && r.sure ? add(r.f, true, said) : r ? add(r.f, false, said) : (out.unknown.push(words), q = null, unit = '', last = null); };
  const first = T.findIndex(w => w !== ',' && (num(w) !== null || at(T.indexOf(w)))), after = first >= 0 && num(T[first]) === null;   // "roti 2, dal 1": the number stands behind the name
  for (let i = 0; i < T.length; i++) {
    const w = T[i], k = w === SADHE && num(T[i + 1]) ? (i++, num(T[i]) + .5) : w === SAVA ? 1.25 : num(w);
    const hit = k !== null && /^[a-z]/.test(w) ? null : at(i);   // "a", "do" are numbers first
    if (w === ',') { flush(); last = null; q = null; unit = ''; continue; }
    if (k !== null) {
      flush(); const nx = T[i + 1], n2 = T[i + 2];
      if (MINS.has(nx) || HOUR.has(nx)) { const v = k * (HOUR.has(nx) ? 60 : 1); if (WALK.has(n2) || WALK.has(T[i - 1]) || (FILL.has(n2) && WALK.has(T[i + 3]))) { out.walk += v; marks++; i++; continue; } }
      if (STEPS.has(nx) || STEPS.has(T[i - 1]) && k > 99) { out.steps = Math.round(k); marks++; if (STEPS.has(nx)) i++; continue; }
      if (k >= 30 && k <= 250 && (KG.has(nx) || WEIGH.has(T[i - 1]) || (WEIGH.has(T[i - 2]) && FILL.has(T[i - 1])))) { out.kg = Math.round(k * 10) / 10; marks++; if (KG.has(nx)) i++; continue; }
      if (LITRE.has(nx) && (WATER.has(n2) || WATER.has(T[i - 1]))) { out.water += Math.round(k * 4); marks++; i += WATER.has(n2) ? 2 : 1; continue; }
      if (last && (after || nx === undefined || nx === ',' || AND.has(nx)) && !(UNIT.has(nx) && at(i + 2))) { last.q = Math.min(50, k); marks++; last = null; continue; }
      q = k; continue;
    }
    const sl = Object.keys(SLOT).find(s => SLOT[s].has(w)); if (sl && !(hit && hit.n > 1)) { flush(); slot = sl; last = null; continue; }
    if (KAL.has(w)) { flush(); out.kal = true; continue; }
    if (WATER.has(w)) { flush(); const nx = num(T[i + 1]); if (q === null && nx !== null && (UNIT.has(T[i + 2]) || T[i + 2] === undefined || T[i + 2] === ',')) { out.water += Math.round(nx); i++; if (UNIT.has(T[i + 1])) i++; } else if (q === null && LITRE.has(T[i + 2])) { continue; } else out.water += Math.max(1, Math.round(GRAM.has(unit) ? (q || 250) / 250 : q || 1)); marks++; q = null; unit = ''; continue; }
    if (hit) { flush(); add(hit.f, true, T.slice(i, i + hit.n).join(' ')); i += hit.n - 1; continue; }
    if (UNIT.has(w)) { if (loose.length) flush(); unit = w; if (q === null && last) continue; if (q !== null) marks++; continue; }
    if (WEIGH.has(w) || WALK.has(w) || STEPS.has(w) || MINS.has(w) || HOUR.has(w) || KG.has(w) || LITRE.has(w)) { flush(); continue; }
    if (AND.has(w)) { flush(); last = null; continue; } if (FILL.has(w)) { continue; }
    loose.push(w); heard.push(pairs[i][1]);
  }
  flush(); const things = out.items.length + (out.water ? 1 : 0) + (out.kg ? 1 : 0) + (out.walk ? 1 : 0) + (out.steps ? 1 : 0); out.n = things;
  return things && (things > 1 || marks || out.unknown.length) ? out : null;
}
