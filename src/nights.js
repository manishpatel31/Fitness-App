// Evening and morning: closing the day, the good-night tap, the first five minutes, and the plan that moves by itself. The thinking is in sleep.js.
import { mins, hhmm, plan, tonight, night, nights, ringAt, said, IN_BED } from './sleep.js'; import { clock } from './measure.js'; import { painting, paintingText } from './painting.js';
export default H => {
  const { P, S, store, DEL, I, $, esc, n0, ui, ls, uid, isToday, noK, sheet, head, close, toast, feel, goals, usuals, sumK, SLOT, niceDate, A } = H, app = window.HalfstepApp || null;
  const sl = () => S.main.sleep || {}, on = () => !!(sl().on && sl().bed && sl().up), now = () => P.today(), holds = () => S.main.holds || null, slp = d => ((S.days[d] || {}).slp || {}), hm = () => { const d = new Date(); return mins(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')); };
  const hhmm24 = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }, t = m => clock(hhmm(m)), dur = m => `${Math.floor(m / 60)} h${m % 60 ? ` ${Math.round(m % 60)} min` : ''}`, today0 = () => plan(sl(), S.days, now(), holds()), next = () => tonight(sl(), S.days, now(), holds());
  H.night = { on, next: () => on() ? next() : null, t };

  // ---------- on Today ----------
  /** What cannot wait: the card of the morning and the one that closes the day. */
  function first() {
    if (!isToday() || !H.prof() || !on() || P.holdOn(now())) return ''; const m = hm(), d = now(), x = slp(d);
    if (m < 360 || m >= 900) return morning(d, x, m); return m >= next().bed - 135 ? evening(d, x) : '';
  }
  /** Offered by itself only when the habit already runs: two new things at once help nobody. */
  function offer() {
    const h = H.habit; if (sl().on === 0 || ls.get('sleep.skip') > now() || (H.asks && H.asks()) || P.holdOn(now()) || !h || h.lamps() < 7) return '';
    return `<section class="card sl" id="sleep"><div class="row">${SUN}<div class="col grow"><h2>Earlier mornings?</h2><div class="soft sm">Bed and alarm move together, 15 minutes at a time, and only when it works.</div></div></div><div class="two"><button class="btn" data-a="slopen">Show me</button><button class="btn line" data-a="slskip">Later</button></div></section>`;
  }
  const SUN = '<svg viewBox="0 0 48 40" width="52" height="44" aria-hidden="true"><circle cx="24" cy="25" r="10" fill="#FFC933"/><path d="M24 5v6M8 12l4 4M40 12l-4 4M3 26h6M39 26h6" stroke="#FF9A1F" stroke-width="3" stroke-linecap="round"/><path d="M2 32h44v4H2z" fill="#2FA36B"/></svg>', MOON = '<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="#26215C"/><path d="M28 31a12 12 0 0 1-6-22 13 13 0 1 0 14 17 12 12 0 0 1-8 5z" fill="#FFE9A8"/><circle cx="33" cy="13" r="1.600" fill="#fff"/><circle cx="37" cy="20" r="1.100" fill="#fff"/></svg>';
  /** In the morning: one button, then the three things of the first five minutes. Gone by itself three hours after the planned hour. */
  const FIRST = [['feet', 'Both feet on the floor', 'Stand up once. That is the hardest part, and it is over.'], ['glass', 'One glass of water', 'It counts for today.'], ['light', 'Two minutes of daylight', 'Balcony or open window. Light tells the body the night is over.']];
  function morning(d, x, m) {
    const p = today0(); if (!x.up) return m > p.up + 240 || m < p.up - 240 && m >= 900 ? '' : `<section class="card sl" id="sleep"><div class="row">${SUN}<div class="col grow"><b class="sl-t">Good morning</b><span class="soft sm">Planned for ${t(p.up)}. Tap when your feet are on the floor.</span></div></div><button class="btn" data-a="slup">I am up</button></section>`;
    const left = FIRST.filter(f => !x[f[0]]); if (!left.length || hm() > night(S.days, d).up + 90 && m < 1439) return ''; const f = left[0];
    return `<section class="card sl" id="sleep"><div class="row sp"><span class="eye">The first five minutes</span><span class="soft sm">${3 - left.length + 1} of 3</span></div><div class="row"><div class="col grow"><b class="sl-t">${f[1]}</b><span class="soft sm">${f[2]}</span></div><button class="btn" data-a="sl5" data-v="${f[0]}">Done</button></div><div class="soft sm">${esc(said(p))}</div></section>`;
  }
  function evening(d, x) {
    const p = next(), K = H.wake ? H.wake.at() : 0; if (x.in && !x.again) return `<section class="card sl" id="sleep"><div class="row">${MOON}<div class="col grow"><b>Good night was at ${t(night({ [P.addDays(d, 1)]: {}, [d]: S.days[d] }, P.addDays(d, 1)).bed)}</b><span class="soft sm">${K ? `Kitchen alarm at ${H.wake.say(K)}. Good night.` : H.wake && H.wake.on() ? 'Your kitchen alarm is not set for this night.' : `Alarm at ${t(p.up)}. Put the phone where you have to stand up for it.`}</span></div></div>${K ? '<button class="txt" data-a="wkopen">Change the alarm</button>' : H.wake && H.wake.on() ? '<button class="btn line" data-a="wkset">Set it now</button>' : ''}<button class="txt" data-a="slin" data-v="1">I go to bed only now</button></section>`;
    return `<section class="card sl" id="sleep"><div class="row">${MOON}<div class="col grow"><b>Bed at ${t(p.bed)}</b><span class="soft sm">${p.moved === P.addDays(d, 1) ? `New tonight: 15 minutes earlier. Alarm to ${t(p.up)}.` : `Alarm at ${t(p.up)}`}</span></div><button class="btn" data-a="slclose">Close the day</button></div></section>`;
  }

  // ---------- closing the day ----------
  function closing(still) {
    const d = now(), x = S.days[d] || {}, p = on() ? next() : null, miss = ['b', 'l', 'd'].filter(m => !P.foodOf(x, m).length), h = H.habit && H.habit.cur(), lit = h && H.habit.doneOn(x, h.id);
    const guess = miss.map(m => { const u = usuals(m, 1)[0]; return u ? `<button class="pick" data-a="slguess" data-v="${m}" data-id="${esc(u.id)}"><span class="grow"><b>${SLOT[m]}:</b> roughly ${esc(u.n)}</span><span class="k kc">${n0(sumK(u.items))}</span><span class="plus">${I('check', 18, 2.4)}</span></button>` : ''; }).join('');
    sheet(`${head('Close the day', niceDate(d, true))}<div class="dusk${still ? ' still' : ''}" aria-hidden="true"><i class="d-sun"></i><i class="d-moon"></i><b></b></div>
    ${guess ? `<h3>Not logged</h3><div class="soft sm">Tap what was about right. It is kept as a guess. If you did not have it, leave it.</div>${guess}` : `<div class="row">${I('check', 20)}<span>All three meals are logged.</span></div>`}
    ${h && !lit ? `<div class="row"><span class="grow">${esc(H.habit.sentence(h))}</span><button class="btn line" data-a="sldid">Did it</button></div>` : ''}
    <h3>For the morning</h3><div class="soft">${H.wake && H.wake.on() && p ? `Good night sets the kitchen alarm to <b>${t(p.up)}</b>. Put a glass of water next to the bed.` : `Put a glass of water next to the bed${p ? `, set the alarm to <b>${t(p.up)}</b>,` : ''} and leave the phone at the other end of the room.`}</div>
    <button class="btn big" data-a="slin">Good night</button>${!on() ? '<button class="txt" data-a="slopen">I want earlier mornings</button>' : ''}`);
  }
  /** at: when the kitchen alarm rings, if it is set. */
  function bye(at) {
    const d = now(), p = on() ? next() : null, bed = hm(), K = at ? H.wake.say(at) : '', late = at && p ? mins(hhmm24(at)) - p.up : 0, len = p ? p.up - bed : 0;
    sheet(`${head('Good night', `Your painting of ${niceDate(d, true)}`)}<div class="paint">${painting(d, sum(d))}</div><div class="soft sm">${paintingText(sum(d))}</div>${at ? `<div><b>Kitchen alarm at ${K}.</b> <span class="soft">${late > 1 ? `Planned was ${t(p.up)}, but seven and a half hours in bed come first.` : `It stops at ${esc(S.main.sleep.wake.what)}.`}</span></div>${late > 1 ? `<button class="btn line" data-a="wkearly">I must get up at ${t(p.up)}</button>` : ''}` : p ? `<div><b>Alarm at ${t(p.up)}.</b> <span class="soft">${len >= IN_BED ? `That is ${dur(len)} in bed.` : len > 0 ? `That is only ${dur(len)}. Get up at the same time anyway, tomorrow night will be longer.` : ''}</span></div>` : ''}<button class="btn big" data-a="close">Phone away</button>`);
  }
  /** What the day gives to its painting. */
  const sum = d => { const x = S.days[d] || {}; return { water: x.water || 0, meals: ['b', 'l', 'd'].filter(m => P.foodOf(x, m).length).length, steps: P.stepsOf(x).v, goal: goals().steps, lamp: P.vals(x.hab).some(Boolean), move: P.didWorkout(x) }; };

  // ---------- its page ----------
  function open() {
    const s = sl(); if (!on()) return setup(); const p = next(), ns = nights(s, S.days, now(), holds()), b0 = Math.min(...ns.flatMap(n => [n.bed, n.pb].filter(x => x != null))) - 20, b1 = Math.max(...ns.flatMap(n => [n.up, n.pu].filter(x => x != null))) + 20, y = m => ((m - b0) / (b1 - b0) * 128 + 4).toFixed(1), done = ns.filter(n => n.up != null), closed = Object.keys(S.days).filter(d => (S.days[d].slp || {}).in).sort().slice(-6).reverse();
    sheet(`${head('Earlier mornings', p.same ? 'You keep your hour' : p.done ? 'You are at your hour' : `To ${t(p.goal)}, in about ${n0(p.steps)} small ${p.steps === 1 ? 'step' : 'steps'}`)}<div class="sl-now"><div><span>Bed tonight</span><b>${t(p.bed)}</b></div><div><span>Alarm</span><b>${t(p.up)}</b></div></div>
    <div class="soft">${p.week ? 'First week: nothing moves. The same two times every day, Sunday may be half an hour later.' : p.same || p.done ? 'Nothing moves any more. The same hour every day keeps it easy.' : `${p.good} of ${p.need} good mornings. Then both go 15 minutes earlier. A late morning changes nothing, two very late ones go one step back.`}</div>
    ${done.length ? `<svg class="sl-g" viewBox="0 0 ${ns.length * 24} 158" role="img" aria-label="Your nights: ${done.length} mornings, ${done.filter(n => n.up - n.pu <= 15).length} on time">${ns.map((n, i) => { const cx = i * 24 + 12; return `<path d="M${cx - 9} ${y(n.pu)}h18" stroke="var(--go)" stroke-width="2.500" stroke-linecap="round"/>${n.up != null ? `<rect x="${cx - 6}" y="${y(n.bed ?? n.pb)}" width="12" height="${Math.max(6, y(n.up) - y(n.bed ?? n.pb)).toFixed(1)}" rx="5" fill="${n.bed == null ? 'none' : '#7C6BE0'}"${n.bed == null ? ' stroke="#7C6BE0" stroke-width="1.500" stroke-dasharray="3 3"' : ''}/>` : ''}<text x="${cx}" y="153" text-anchor="middle">${P.toDate(n.d).getDate()}</text>`; }).join('')}</svg><div class="soft sm">Each bar is one night, from bed at the top to getting up. The line is the plan.</div>` : '<div class="soft sm">Your nights appear here, from tomorrow on.</div>'}
    ${closed.length ? `<h3>Your paintings</h3><div class="paints">${closed.map(d => `<div><div class="paint">${painting(d, sum(d))}</div><span class="soft sm">${niceDate(d)}</span></div>`).join('')}</div>` : ''}
    ${app ? `<div class="row"><div class="col grow"><b>Ring before bed</b><span class="soft sm">At ${clock(ringAt(p.bed))}. Quiet when the day is closed.</span></div><button class="rm-sw" role="switch" aria-checked="${s.ring !== 0}" aria-label="Ring before bed" data-a="slring"><i></i></button></div>` : ''}
    ${H.wake ? H.wake.row() : ''}<button class="btn line" data-a="slset">Change the times</button><button class="txt" data-a="sloff">Switch this off</button><div class="note">${I('shield')}<div>Loud snoring with pauses in the breath, or sleepy all day after a full night? That is a reason to see a doctor, not a question of will.</div></div>`);
  }
  function setup() {
    const s = sl();
    sheet(`${head('Earlier mornings', 'Turning off the alarm is not weakness. The body clock is set late, so we move the clock.')}<label class="f">I usually go to bed at<input class="in" type="time" id="sl-b" value="${esc(s.bed || '00:00')}"></label><label class="f">I usually get up at<input class="in" type="time" id="sl-u" value="${esc(s.up || '08:00')}"></label><label class="f">I would like to get up at<input class="in" type="time" id="sl-g" value="${esc(s.goal || '07:00')}"></label><div class="err" role="alert" id="sl-e"></div>
    <ol class="rm-ol"><li>One week at your usual times, every day the same.</li><li>After four good mornings, bed and alarm move 15 minutes together.</li><li>It waits when life is busy, and never takes sleep away: always at least seven and a half hours in bed.</li></ol><button class="btn big" data-a="slsave">Start tonight</button>`);
  }
  async function saveTimes() {
    const b = $('#sl-b').value.slice(0, 5), u = $('#sl-u').value.slice(0, 5), g = $('#sl-g').value.slice(0, 5), e = $('#sl-e'), bad = x => !/^\d\d:\d\d$/.test(x); if (bad(b) || bad(u) || bad(g)) { e.textContent = 'Please fill in all three times.'; return; }
    const B = mins(b), U = mins(u), G = mins(g); if (B < 480 || B > 1020 || U <= B + 180) { e.textContent = 'Bed between 8 in the evening and 5 in the morning, and up at least three hours later. With night shifts, this plan does not fit.'; return; } if (U - B > 690) { e.textContent = 'That is more than eleven and a half hours in bed. Please check the times.'; return; } if (G > U) { e.textContent = 'The wished time is later than now. Choose the same or an earlier one.'; return; } if (G < 900) { e.textContent = 'Earlier than 3 in the morning is night. Please choose a later hour.'; return; }
    await store.main({ sleep: { ...sl(), on: 1, bed: b, up: u, goal: g, from: now() } }); ls.set('sleep.skip', null); open(); const P0 = plan(sl(), S.days, now(), holds()); if (P0.bed < B) toast(`Bed comes first: ${t(P0.bed)}, for enough sleep`);
  }
  function settings() {
    const p = on() ? next() : null;
    return `<section class="card" id="sl-card"><h2>Evening and morning</h2><div><button class="ln-b bk-row" data-a="slopen"><span class="ic s">${I('rise', 19)}</span><span class="col grow"><b>Earlier mornings</b><span class="soft sm">${p ? `Bed ${t(p.bed)}, alarm ${t(p.up)}` : 'Off. 15 minutes at a time'}</span></span>${I('next', 18)}</button>${H.wake ? H.wake.row() : ''}<button class="ln-b bk-row" data-a="slclose"><span class="ic s">${I('moon', 19)}</span><span class="col grow"><b>Close the day</b><span class="soft sm">Fill the gaps, see your painting</span></span>${I('next', 18)}</button></div></section>`;
  }
  if (H.rings) H.rings.push(() => { if (!on() || sl().ring === 0 || P.holdOn(now())) return []; const p = next(); return [{ id: 'bed', pri: 5, time: ringAt(p.bed), days: [0, 1, 2, 3, 4, 5, 6], title: 'Close the day', text: `Bed at ${t(p.bed)}. One minute, then the phone goes away.`, done: !!slp(now()).in }]; });

  return {
    first, today: () => isToday() && H.prof() && !on() ? offer() : '', settings, csv: (x, one) => { const s = x.slp || {}; const o = ms => { const d = new Date(ms); return Math.round((d.getHours() + d.getMinutes() / 60) * 10) / 10; }; if (s.in) one('Good night', o(s.in), 'hour'); if (s.up) one('Up', o(s.up), 'hour'); },
    actions: {
      slopen: open, slset: setup, slsave: saveTimes, slclose: () => closing(), slskip() { ls.set('sleep.skip', P.addDays(now(), 7)); H.render(true); toast('You find it in Settings, whenever you like'); },
      async sloff() { await store.main({ 'sleep.on': 0 }); close(); toast('Earlier mornings is off. Your nights are kept'); }, async slring() { await store.main({ 'sleep.ring': sl().ring === 0 ? 1 : 0 }); open(); },
      async slup() { await store.day(now(), { 'slp.up': Date.now() }); feel('win'); if (H.onUp) H.onUp(); },
      async sl5(b) { const k = b.dataset.v, d = now(), g = k === 'glass' && !H.waterByDoctor() ? { water: Math.min(60, ((S.days[d] || {}).water || 0) + 1) } : {}; await store.day(d, { ['slp.' + k]: 1, ...g }); feel(k === 'glass' ? 'water' : 'add'); if (k === 'light') toast('That was the hardest part of the day'); },
      async slguess(b) { const m = b.dataset.v, u = usuals(m, 9).find(x => x.id === b.dataset.id); if (!u) return; const f = {}; for (const i of u.items) f['food.' + uid('f')] = { m, n: i.n, u: i.u, q: i.q, k: i.k, p: i.p, fid: i.id, t: Date.now(), src: 'list', guess: 1 }; await store.day(now(), f); feel('add'); closing(1); },
      async sldid() { await A.hbdo({ dataset: { v: 'full' } }); closing(1); },
      async slin(b) { const d = now(); await store.day(d, { 'slp.in': Date.now() }); feel('win'); const at = H.wake && on() ? await H.wake.night() : 0; if (at) H.render(true); if (b.dataset.v) { return toast(at ? `Good night. Kitchen alarm at ${H.wake.say(at)}` : 'Good night'); } bye(at); },
    },
  };
};
