// The food notebook: jot dishes, copy one prompt for Claude (or any AI), paste the answer back.
import { safeK } from './foods.js';
export function buildPrompt(notes, diet) {
  return `I keep a calorie log in my own app. Please turn my food notes into data for it.

I live in Patna, Bihar. ${diet === 'v' ? 'I eat vegetarian food.' : diet === 'e' ? 'I eat vegetarian food and eggs.' : 'I eat both veg and non-veg.'} The food is normal home or street style unless a note says otherwise.

My notes:
${notes.map((n, i) => (i + 1) + '. ' + n).join('\n')}

For each dish give one everyday portion (1 piece, 1 katori of about 150 g, 1 plate, 1 glass, 1 cup), with the weight if you can. Count the oil, ghee and sugar normally used. If you are unsure between two values, use the higher one. Do not add any extra safety margin, because my app adds its own.
If a note describes a whole meal, list its dishes, and also add it under "meals".

Reply with ONLY this JSON, no other words:
{"halfstep":1,
 "foods":[{"name":"Sattu paratha","hindi":"सत्तू पराठा","portion":"1 medium, 110 g","kcal":300,"protein":8,"diet":"veg","oily":true}],
 "meals":[{"name":"My usual breakfast","when":"breakfast","items":[{"name":"Sattu paratha","qty":2}]}]}
"diet" is "veg", "egg" or "nonveg". "when" is "breakfast", "lunch", "snack" or "dinner". Leave "meals" as [] if there are none.`;
}
const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const num = (v, max) => { const n = typeof v === 'number' ? v : parseFloat(v); return isFinite(n) && n >= 0 && n <= max ? n : null; };
/** Reads the answer even when it comes with extra words or a code block around it. The 10% margin is added here. */
export function parseAnswer(text) {
  const t = String(text || '').replace(/[\u201c\u201d]/g, '"'), a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('No data found. Copy the whole answer, from the first { to the last }.');
  let j; try { j = JSON.parse(t.slice(a, b + 1).replace(/,\s*([}\]])/g, '$1')); } catch (e) { throw new Error('The answer looks cut off. Copy all of it and paste again.'); }
  const foods = (Array.isArray(j.foods) ? j.foods : []).slice(0, 100).map(f => {
    const n = clip(f && f.name, 60), k = num(f && f.kcal, 2500), p = num(f && f.protein, 200);
    if (!n || k === null) return null;
    return { n, hi: clip(f.hindi, 60), u: clip(f.portion, 40) || '1 portion', k: safeK(k), p: p === null ? 0 : Math.round(p * 10) / 10, diet: /non/i.test(f.diet) ? 'n' : /egg/i.test(f.diet) ? 'e' : 'v', oil: f.oily === true };
  }).filter(Boolean);
  const W = { breakfast: 'b', lunch: 'l', snack: 's', dinner: 'd' };
  const meals = (Array.isArray(j.meals) ? j.meals : []).slice(0, 30).map(m => {
    const n = clip(m && m.name, 60), items = (m && Array.isArray(m.items) ? m.items : []).slice(0, 15).map(i => ({ n: clip(i && i.name, 60), q: num(i && i.qty, 30) || 1 })).filter(i => i.n);
    return n && items.length ? { n, m: W[String(m.when || '').toLowerCase()] || 'l', items } : null;
  }).filter(Boolean);
  if (!foods.length && !meals.length) throw new Error('No dishes found in that answer.');
  return { foods, meals };
}
