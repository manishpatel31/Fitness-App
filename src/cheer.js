// A short, light celebration when a goal of the day is reached or a streak grows. It never blocks a tap and leaves by itself.
// Each one shows once a day. Eating less is never celebrated: food counts only with three meals logged inside the range.
import { spring, calm, $$ } from './flow.js'; import { pic } from './pics.js';
/** What is reached now: [key, picture, title, line]. Pure, so the tests can call it. */
export function reached(P, days, d, now, g, t, o = {}) {
  const l = [], s = P.stepsOf(d).v, sum = P.totals(d).k, st = P.streak(days, now), f = n => Math.round(n).toLocaleString('en-IN');
  if (!o.noWater && g.water && (d.water || 0) >= g.water) l.push(['water', 'water', 'Water goal reached', `${g.water} glasses today`]);
  if (g.steps && s >= g.steps) l.push(['steps', 'shoe', 'Step goal reached', `${f(s)} steps today`]);
  if (!o.noK && t && ['b', 'l', 'd'].every(m => P.foodOf(d, m).length) && sum >= t.lo && sum <= t.hi) l.push(['food', 'plate', 'Right in your range', 'Three meals, all logged']);
  if (st.n >= 2 && P.hasLog(d)) l.push(['streak', 'fire', `${st.n} days in a row`, 'Your streak is alive']);
  return l;
}
let line = [], on = false, timer = 0;
const words = (t, d = 0) => t.split(' ').map((w, i, a) => { const n = a.slice(0, i).join('').length; return `<span class="w">${[...w].map((c, k) => `<i style="--n:${d + n + k}">${c}</i>`).join('')}</span>`; }).join(' ');
function next() {
  clearTimeout(timer); if (on || !line.length) return; if (document.hidden || document.querySelector('dialog[open]') || document.querySelector('.turning')) { timer = setTimeout(next, 600); return; }
  const [, p, t, s] = line.shift(), e = document.createElement('div'); on = true; e.id = 'cheer'; e.innerHTML = `<span class="ch-pic">${pic(p, 52)}</span><span class="col"><b aria-hidden="true">${words(t)}</b><span class="soft sm">${s}</span></span>${calm() ? '' : Array.from({ length: 14 }, (_, i) => `<u style="--a:${i * 25.7 + 8}deg;--r:${74 + i * 37 % 46}px;--c:var(--${['go', 'gold', 'steps-m', 'water-m'][i % 4]})"></u>`).join('')}`;
  const say = document.querySelector('#said'); if (say) say.textContent = `${t}. ${s}`; document.body.appendChild(e); spring(e, { transform: ['translate(-50%,-130%) scale(.7)', 'translate(-50%,0%) scale(1)'] }, { visualDuration: .34, bounce: .45 });
  setTimeout(() => { e.classList.add('bye'); setTimeout(() => { e.remove(); on = false; next(); }, 260); }, 2100);
}
export function cheer(item) { line.push(item); next(); }
/** Looks for something new and remembers it for today, so a second look or an undo never repeats it. */
export function look(ls, today, list, feel) {
  let was; try { was = JSON.parse(ls.get('cheer')); } catch (e) {} if (!was || was.d !== today) was = { d: today, k: [] }; const fresh = list.filter(x => !was.k.includes(x[0])); if (!fresh.length) return;
  was.k.push(...fresh.map(x => x[0])); ls.set('cheer', JSON.stringify(was)); feel('win'); fresh.slice(0, 2).forEach(cheer);
}
