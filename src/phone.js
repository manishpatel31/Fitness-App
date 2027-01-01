// What only the phone can do: buttons on a notification, words and several pictures from the share menu, and the microphone.
// The phone keeps what was tapped while the page was closed (Inbox.kt). Here it is saved into the right day, then the phone forgets it.
import { gift } from './news.js';
const short = (s, n = 24) => s.length <= n ? s : s.slice(0, n - 1).replace(/[\s,]+\S*$/, '') + '…';
/** The buttons of one ring. data comes back from the phone as it is, so the page can save it even days later. */
export const meals = (list, m, slot, hide) => list.slice(0, 2).map(u => ({
  t: short(u.n), say: `${slot} is logged`, kcal: hide ? 0 : Math.round(u.items.reduce((a, i) => a + i.k * i.q, 0)),
  data: JSON.stringify({ do: 'food', m, items: u.items.map(i => ({ id: i.id || '', n: i.n, u: i.u, q: i.q, k: i.k, p: i.p || 0 })) }),
}));
export const act = (t, say, data, more) => ({ t, say, data: JSON.stringify(data), ...more });
/** What one tap writes: the fields of its day, or null. The same entry always gives the same names, so saving twice changes nothing. */
export function fields(e, day) {
  let x; try { x = JSON.parse(e.data); } catch (q) { return null; } if (!x || !/^\d{4}-\d\d-\d\d$/.test(e.day) || !/^[\w-]{4,40}$/.test(e.id)) return null; const t = +e.t || Date.now(), ok = (v, max) => typeof v === 'number' && v >= 0 && v <= max;
  if (x.do === 'food') { const l = (x.items || []).filter(i => i && typeof i.n === 'string' && ok(i.k, 5000) && ok(i.q, 50) && i.q > 0).slice(0, 20); return l.length && 'blsd'.includes(x.m) ? { what: 'food', m: x.m, set: Object.fromEntries(l.map((i, n) => [`food.n${e.id}${n}`, { m: x.m, n: i.n, u: String(i.u || ''), q: i.q, k: i.k, p: ok(i.p, 500) ? i.p : 0, fid: String(i.id || ''), t: t + n, src: 'list' }])) } : null; }
  if (x.do === 'hab') return typeof x.id === 'string' && /^[\w-]+$/.test(x.id) ? { what: 'hab', set: (day && day.hab && day.hab[x.id]) ? {} : { ['hab.' + x.id]: x.v === 'small' ? 'small' : 'full' } } : null;
  if (x.do === 'work') return ok(x.min, 300) && x.min > 0 ? { what: 'work', set: { [`workouts.n${e.id}`]: { min: x.min, n: x.min === 5 ? '5 easy minutes' : 'Workout', src: 'manual', t } } } : null;
  if (x.do === 'night') return { what: 'night', set: { 'slp.in': t } };
  return null;
}
/** Several pictures of one thing become one long page, so the readers need no change. */
export function stack(pages) {
  const ok = pages.filter(p => p && p.words && p.words.length && p.w > 0 && p.h > 0); if (!ok.length) return { error: 'picture' }; const W = ok[0].w;
  const one = pick => { let y = 0, n = 0; const words = []; for (const p of ok) { const q = pick(p), k = W / q.w; let last = -1; for (const [t, x, top, w, h, l] of q.words) { words.push([t, x * k, top * k + y, w * k, h * k, n + (l || 0)]); last = Math.max(last, l || 0); } y += q.h * k; n += last + 2; } return { words, w: W, h: y }; };
  return { ...one(p => p), ...(ok.some(p => p.big && p.big.words) ? { big: one(p => p.big && p.big.words && p.big.w > 0 ? p.big : p) } : {}), name: ok[0].name || '', many: ok.length };
}

export default H => {
  const { P, S, ui, prof, store, toast, usuals, SLOT, noK, feel } = H, app = window.HalfstepApp || null, can = !!(app && app.inbox);
  /** For the ring with this id. Older apps do not know buttons, and simply ignore them. */
  H.acts = id => {
    if (!can) return null; if (id === 'dinner') { const was = ui.date; ui.date = P.today(); try { const l = meals(usuals('d', 2), 'd', SLOT.d, noK()); return l.length ? l : null; } finally { ui.date = was; } }
    if (id === 'work') return [act('Did 5 minutes', '5 minutes are logged', { do: 'work', min: 5 }), act('Did 15', '15 minutes are logged', { do: 'work', min: 15 })];
    if (id === 'habit') { const h = H.habit && H.habit.cur(); return h ? [act('Did it', 'Your lamp is lit', { do: 'hab', id: h.id, v: 'full' }), act('Tiny size', 'Your lamp is lit. Tiny counts', { do: 'hab', id: h.id, v: 'small' })] : null; }
    if (id === 'bed') return [act('Going to bed now', 'Good night', { do: 'night' }, { arm: !!(H.wake && H.wake.on()) })];
    return null;
  };

  let busy = false; const WORD = { work: 'Your workout', hab: 'Your lamp', night: 'Good night' };
  async function fetchIn() {
    if (!can || busy || !prof() || ui.ob) return; busy = true;
    try {
      const l = await app.inbox(), ids = [], said = [];
      for (const e of l) {
        const f = fields(e, S.days[e.day]); ids.push(e.id); if (!f) continue;
        if (f.what === 'hab' && Object.keys(f.set).length && !((S.days[e.day] || {}).news || {}).g) f.set['news.g'] = gift(S.days, S.main);
        if (Object.keys(f.set).length) { await store.day(e.day, f.set); said.push(f.what === 'food' ? SLOT[f.m] : WORD[f.what]); }
      }
      if (ids.length) app.inboxDone(ids); if (said.length && !document.hidden) { toast(`${[...new Set(said)].join(', ')}: saved from your notification`); feel('add'); }
    } catch (e) {} busy = false;
  }
  /** Words from another app: one line goes to the plus, a list of dishes goes where menus go. */
  H.heard = text => {
    const t = String(text || '').replace(/https?:\/\/\S+/g, ' ').replace(/[ \t]+/g, ' ').trim(), lines = t.split('\n').map(x => x.trim()).filter(Boolean); if (!t) return toast('There were no words in it, only a link');
    if (lines.length > 3 && H.menuText && H.menuText(lines.join('\n'))) return; H.plus(lines.join(', ').slice(0, 300));
  };
  H.listen = app && app.listen ? async hint => { const r = await app.listen(hint); if (r.error) toast('This phone has no voice typing. The microphone on your keyboard does the same'); return r.text || ''; } : null;
  if (can) { document.addEventListener('visibilitychange', () => { if (!document.hidden) fetchIn(); }); app.on('inbox', fetchIn); app.on('hello', () => setTimeout(fetchIn, 200)); setTimeout(fetchIn, 700); }
  return {};
};
