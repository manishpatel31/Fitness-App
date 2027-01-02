// What is new: one question on Today after a big change, and the whole list in Settings. Each row opens the thing itself.
import { MAP, MOVED, nameOf } from './map.js';
const V = 'new3';
export default H => {
  const { I, S, P, ls, store, sheet, head, close, isToday, noK, esc, A } = H, seen = () => !!(S.main.seen || {})[V], days = () => Object.keys(S.days).filter(d => d < P.today() && P.hasLog(S.days[d])).length;
  const PLACES = [['today', 'Today', 'Always the same order: your plate, one thing to do now, then water, steps, workout, weight and habit.'], ['food', 'Food', 'Log a meal, find out what fits, all dishes.'], ['work', 'Move', 'Workout, the long walk, strength, all moves.'], ['body', 'Me', 'Weight, body report, lab reports, goal date, doctor.'], ['coach', 'Coach', 'The face at the top. Ask anything.'], ['gear', 'Settings', 'One short list with a search. Type a word, like alarm.']];
  const row = ([old, id]) => `<button class="dr" data-a="nwgo" data-v="${id}"><span class="col grow"><b>${esc(MAP[id].n)}</b><span class="soft sm">${old === MAP[id].n ? '' : `Before: ${esc(old)}. `}Now in ${esc(nameOf(MAP[id].at))}</span></span><span class="dr-v">${I('next', 18)}</span></button>`;
  const open = () => { mark(); sheet(`${head('Everything has one place', 'And it stays there')}<section class="grp">${PLACES.map(([ic, n, s]) => `<div class="dr nw-p"><span class="ic s">${I(ic, 20)}</span><span class="col grow"><b>${n}</b><span class="soft sm">${s}</span></span></div>`).join('')}</section><h3>Where did it go?</h3><label class="find">${I('search')}<input id="nq" type="search" autocomplete="off" placeholder="Old name, like: envelopes" aria-label="Search for an old name"></label><section class="grp" id="nw-l">${MOVED.filter(m => !(noK() && /scale|burn|goal|katori/.test(m[1]))).map(row).join('')}</section>`); };
  document.addEventListener('input', e => { if (e.target.id !== 'nq') return; const v = e.target.value.toLowerCase().trim(); document.querySelectorAll('#nw-l .dr').forEach(b => { b.hidden = !!v && !b.textContent.toLowerCase().includes(v) && !MAP[b.dataset.v].w.includes(v); }); });
  const mark = () => { if (!seen()) store.main({ ['seen.' + V]: 1 }); if (!ls.get('moved.at')) ls.set('moved.at', P.today()); };
  return {
    now: () => isToday() && days() > 2 && !seen() ? { id: 'new', at: 2, k: 'new', pic: 'spark', t: 'Everything has one place now', s: 'Today looks different. Nothing is gone.', b: ['nwopen', 'Show me'] } : null,
    nowNo(id) { if (id === 'new') mark(); },
    newCards: () => `<section class="card"><h2>New layout</h2><div class="soft">Everything has one place, and Today keeps its order. Nothing was removed.</div><button class="btn" data-a="nwopen">See where it is now</button></section><section class="card"><h2>Good to try</h2><div class="col nw-t">${[['plus', 'The plus in the menu', 'Write “2 roti, 1 dal, 3 glass pani” in one line', 'plus'], ...(window.HalfstepApp || /Android/i.test(navigator.userAgent) ? [['check', 'Log from the ring', 'Dinner, habit and workout have buttons on the notification', 'nwapp'], ['coach', 'Share words and pictures', 'Any text or several screenshots: Share, then Halfstep', 'nwapp']] : []), ['shield', 'A copy of every day', 'If something goes missing, you can bring it back', 'rwopen']].map(([ic, t, s, a]) => `<button class="dr" data-a="${a}"><span class="ic s">${I(ic, 20)}</span><span class="col grow"><b>${t}</b><span class="soft sm">${s}</span></span><span class="dr-v">${I('next', 18)}</span></button>`).join('')}</div></section>`,
    actions: {
      nwopen: open,
      nwapp() { const app = window.HalfstepApp; if (!app || !app.inbox) return app ? A.anupdate() : A.anget(); sheet(`${head('It works by itself')}<div class="soft">When a reminder rings, pull the notification down a little. The buttons are under it: one tap, and it is saved. Halfstep stays closed.</div><div class="soft">From WhatsApp, Zomato or your gallery: <b>Share</b>, then <b>Halfstep</b>.</div><button class="btn big" data-a="close">Good</button>`); },
      nwgo(b) { close(); return A.goto(b); },
    },
  };
};
