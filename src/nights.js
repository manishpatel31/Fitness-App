// Evening and morning: closing the day, the good-night tap, the first five minutes, and the plan that moves by itself. The thinking is in sleep.js.
import { mins, hhmm, plan, tonight, night, nights, ringAt, said, IN_BED } from './sleep.js'; import { clock } from './measure.js'; import { painting, paintingText } from './painting.js';
export default H => {
  const { P, S, store, DEL, I, $, esc, n0, ui, ls, uid, isToday, noK, sheet, head, close, toast, feel, goals, usuals, sumK, SLOT, niceDate, A } = H, app = window.HalfstepApp || null;
  const sl = () => S.main.sleep || {}, on = () => !!(sl().on && sl().bed && sl().up), now = () => P.today(), holds = () => S.main.holds || null, slp = d => ((S.days[d] || {}).slp || {}), hm = () => { const d = new Date(); return mins(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')); };
  const hhmm24 = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }, t = m => clock(hhmm(m)), dur = m => `${Math.floor(m / 60)} h${m % 60 ? ` ${Math.round(m % 60)} min` : ''}`, today0 = () => plan(sl(), S.days, now(), holds()), next = () => tonight(sl(), S.days, now(), holds());


  // ---------- its seat on Today ----------
  const SUN = '<svg viewBox="0 0 48 40" width="52" height="44" aria-hidden="true"><circle cx="24" cy="25" r="10" fill="#FFC933"/><path d="M24 5v6M8 12l4 4M40 12l-4 4M3 26h6M39 26h6" stroke="#FF9A1F" stroke-width="3" stroke-linecap="round"/><path d="M2 32h44v4H2z" fill="#2FA36B"/></svg>', MOON = '<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="#26215C"/><path d="M28 31a12 12 0 0 1-6-22 13 13 0 1 0 14 17 12 12 0 0 1-8 5z" fill="#FFE9A8"/><circle cx="33" cy="13" r="1.600" fill="#fff"/><circle cx="37" cy="20" r="1.100" fill="#fff"/></svg>'; H.night = { on, next: () => on() ? next() : null, t, MOON, SUN };
  /** In the morning: one button, then the three things of the first five minutes. Gone by itself four hours after the planned hour. */
  const FIRST = [['feet', 'Both feet on the floor', 'Stand up once. That is the hardest part.'], ['glass', 'One glass of water', 'It counts for today'], ['light', 'Two minutes of daylight', 'Balcony or open window: the night is over']];
  function morning(d, x, m) {
    const p = today0(), late = v => v < 360 ? v + 1440 : v; m = late(m); if (!x.up) return m > p.up + 240 || m < p.up - 240 ? null : { id: 'up', at: 10, k: 'good morning', pic: SUN, t: 'Good morning', s: `Planned for ${t(p.up)}. Feet on the floor?`, b: ['slup', 'I am up'] };
    const left = FIRST.filter(f => !x[f[0]]); if (!left.length || m > late(night(S.days, d).up) + 90) return null; const f = left[0]; return { id: 'five', at: 11, k: `first five minutes, ${3 - left.length + 1} of 3`, pic: SUN, t: f[1], s: f[2], b: ['sl5', 'Done', ` data-v="${f[0]}"`] };
  }
  /** In the evening: two hours before bed it waits behind the rest, in the last three quarters of an hour it goes first. */
  function evening(d, x, m) {
    const p = next(), K = H.wake ? H.wake.at() : 0, wk = H.wake && H.wake.on(); if (x.in && !x.again) return { id: 'slept', at: 9, k: 'good night', pic: MOON, t: `Good night was at ${t(night({ [P.addDays(d, 1)]: {}, [d]: S.days[d] }, P.addDays(d, 1)).bed)}`, s: K ? `Kitchen alarm at ${H.wake.say(K)}` : wk ? 'The kitchen alarm is not set for this night' : `Alarm at ${t(p.up)}. Put the phone far from the bed.`, b: K || !wk ? null : ['wkset', 'Set it'], alt: [['slin', 'I go to bed only now', ' data-v="1"'], K && ['wkopen', 'Change the alarm']] };
    return { id: 'bed', at: m > p.bed - 45 ? 17 : 30, k: 'good night', pic: MOON, t: `Bed at ${t(p.bed)}`, s: p.moved === P.addDays(d, 1) ? `New tonight: 15 minutes earlier. Alarm to ${t(p.up)}.` : `Alarm at ${t(p.up)}`, b: ['slclose', 'Good night'] };
  }
  /** Offered by itself only when the habit already runs: two new things at once help nobody. */
  const offer = () => { const h = H.habit; return sl().on === 0 || ls.get('sleep.skip') > now() || (H.asks && H.asks()) || P.holdOn(now()) || !h || h.lamps() < 7 ? null : { id: 'early', at: 72, k: 'your mornings', pic: SUN, t: 'Wake up earlier?', s: 'Bed and alarm move together, 15 minutes at a time', b: ['slopen', 'Show me'] }; };
  function seat() { if (!isToday() || !H.prof()) return null; if (!on()) return offer(); if (P.holdOn(now())) return null; const m = hm(), d = now(), x = slp(d); return m < 360 || m >= 900 ? morning(d, x, m) : m >= next().bed - 135 ? evening(d, x, m) : null; }
  const nightLine = () => { const K = H.wake ? H.wake.at() : 0, p = on() ? next() : null; return K ? `Alarm rings at ${H.wake.say(K)}` : p ? `Bed ${t(p.bed)}, alarm ${t(p.up)}` : 'Kitchen alarm, good night'; };

  // ---------- closing the day ----------
  function closing(still) {
    const d = now(), x = S.days[d] || {}, p = on() ? next() : null, miss = ['b', 'l', 'd'].filter(m => !P.foodOf(x, m).length), h = H.habit && H.habit.cur(), lit = h && H.habit.doneOn(x, h.id);
    const guess = miss.map(m => { const u = usuals(m, 1)[0]; return u ? `<button class="pick" data-a="slguess" data-v="${m}" data-id="${esc(u.id)}"><span class="grow"><b>${SLOT[m]}:</b> roughly ${esc(u.n)}</span><span class="k kc">${n0(sumK(u.items))}</span><span class="plus">${I('check', 18, 2.4)}</span></button>` : ''; }).join('');
    sheet(`${head('Good night', niceDate(d, true))}<div class="dusk${still ? ' still' : ''}" aria-hidden="true"><i class="d-sun"></i><i class="d-moon"></i><b></b></div>
    ${guess ? `<h3>Not logged</h3><div class="soft sm">Tap what was about right. It is kept as a guess. If you did not have it, leave it.</div>${guess}` : `<div class="row">${I('check', 20)}<span>All three meals are logged.</span></div>`}
    ${h && !lit ? `<div class="row"><span class="grow">${esc(H.habit.sentence(h))}</span><button class="btn line" data-a="sldid">Did it</button></div>` : ''}
    <h3>For the morning</h3><div class="soft">${H.wake && H.wake.on() && p ? `Good night sets the kitchen alarm to <b>${t(p.up)}</b>. Put a glass of water next to the bed.` : `Put a glass of water next to the bed${p ? `, set the alarm to <b>${t(p.up)}</b>,` : ''} and leave the phone at the other end of the room.`}</div>
    <button class="btn big" data-a="slin">Good night</button>${!on() ? '<button class="txt" data-a="slopen">I want to wake up earlier</button>' : ''}`);
  }
  /** at: when the kitchen alarm rings, if it is set. */
  function bye(at) {
    const d = now(), p = on() ? next() : null, bed = hm(), K = at ? H.wake.say(at) : '', late = at && p ? mins(hhmm24(at)) - p.up : 0, len = p ? p.up - bed : 0;
    sheet(`${head('My painting', niceDate(d, true))}<div class="paint">${painting(d, sum(d))}</div><div class="soft sm">${paintingText(sum(d))}</div>${at ? `<div><b>Kitchen alarm at ${K}.</b> <span class="soft">${late > 1 ? `Planned was ${t(p.up)}, but seven and a half hours in bed come first.` : `It stops at ${esc(S.main.sleep.wake.what)}.`}</span></div>${late > 1 ? `<button class="btn line" data-a="wkearly">I must get up at ${t(p.up)}</button>` : ''}` : p ? `<div><b>Alarm at ${t(p.up)}.</b> <span class="soft">${len >= IN_BED ? `That is ${dur(len)} in bed.` : len > 0 ? `That is only ${dur(len)}. Get up at the same time anyway, tomorrow night will be longer.` : ''}</span></div>` : ''}<button class="btn big" data-a="close">Phone away</button>`);
  }
  /** What the day gives to its painting. */
  const sum = d => { const x = S.days[d] || {}; return { water: x.water || 0, meals: ['b', 'l', 'd'].filter(m => P.foodOf(x, m).length).length, steps: P.stepsOf(x).v, goal: goals().steps, lamp: P.vals(x.hab).some(Boolean), move: P.didWorkout(x) }; };

  // ---------- its page ----------
  function open() {
    const s = sl(); if (!on()) return setup(); const p = next(), ns = nights(s, S.days, now(), holds()), b0 = Math.min(...ns.flatMap(n => [n.bed, n.pb].filter(x => x != null))) - 20, b1 = Math.max(...ns.flatMap(n => [n.up, n.pu].filter(x => x != null))) + 20, y = m => ((m - b0) / (b1 - b0) * 128 + 4).toFixed(1), done = ns.filter(n => n.up != null), shut = 0;
    sheet(`${head('Wake up earlier', p.same ? 'You keep your hour' : p.done ? 'You are at your hour' : `To ${t(p.goal)}, in about ${n0(p.steps)} small ${p.steps === 1 ? 'step' : 'steps'}`)}<div class="sl-now"><div><span>Bed tonight</span><b>${t(p.bed)}</b></div><div><span>Alarm</span><b>${t(p.up)}</b></div></div>
    <div class="soft">${p.week ? 'First week: nothing moves. The same two times every day, Sunday may be half an hour later.' : p.same || p.done ? 'Nothing moves any more. The same hour every day keeps it easy.' : `${p.good} of ${p.need} good mornings. Then both go 15 minutes earlier. A late morning changes nothing, two very late ones go one step back.`}</div>
    ${done.length ? `<svg class="sl-g" viewBox="0 0 ${ns.length * 24} 158" role="img" aria-label="Your nights: ${done.length} mornings, ${done.filter(n => n.up - n.pu <= 15).length} on time">${ns.map((n, i) => { const cx = i * 24 + 12; return `<path d="M${cx - 9} ${y(n.pu)}h18" stroke="var(--go)" stroke-width="2.500" stroke-linecap="round"/>${n.up != null ? `<rect x="${cx - 6}" y="${y(n.bed ?? n.pb)}" width="12" height="${Math.max(6, y(n.up) - y(n.bed ?? n.pb)).toFixed(1)}" rx="5" fill="${n.bed == null ? 'none' : '#7C6BE0'}"${n.bed == null ? ' stroke="#7C6BE0" stroke-width="1.500" stroke-dasharray="3 3"' : ''}/>` : ''}<text x="${cx}" y="153" text-anchor="middle">${P.toDate(n.d).getDate()}</text>`; }).join('')}</svg><div class="soft sm">Each bar is one night, from bed at the top to getting up. The line is the plan.</div>` : '<div class="soft sm">Your nights appear here, from tomorrow on.</div>'}
    ${app ? `<div class="row"><div class="col grow"><b>Ring before bed</b><span class="soft sm">At ${clock(ringAt(p.bed))}. Quiet when the day is closed.</span></div><button class="rm-sw" role="switch" aria-checked="${s.ring !== 0}" aria-label="Ring before bed" data-a="slring"><i></i></button></div>` : ''}
    <button class="btn line" data-a="slset">Change the times</button><button class="txt" data-a="sloff">Switch this off</button><div class="note">${I('shield')}<div>Loud snoring with pauses in the breath, or sleepy all day after a full night? That is a reason to see a doctor, not a question of will.</div></div>`);
  }
  function setup() {
    const s = sl();
    sheet(`${head('Wake up earlier', 'Turning off the alarm is not weakness. The body clock is set late, so we move the clock.')}<label class="f">I usually go to bed at<input class="in" type="time" id="sl-b" value="${esc(s.bed || '00:00')}"></label><label class="f">I usually get up at<input class="in" type="time" id="sl-u" value="${esc(s.up || '08:00')}"></label><label class="f">I would like to get up at<input class="in" type="time" id="sl-g" value="${esc(s.goal || '07:00')}"></label><div class="err" role="alert" id="sl-e"></div>
    <ol class="rm-ol"><li>One week at your usual times, every day the same.</li><li>After four good mornings, bed and alarm move 15 minutes together.</li><li>It waits when life is busy, and never takes sleep away: always at least seven and a half hours in bed.</li></ol><button class="btn big" data-a="slsave">Start tonight</button>`);
  }
  async function saveTimes() {
    const b = $('#sl-b').value.slice(0, 5), u = $('#sl-u').value.slice(0, 5), g = $('#sl-g').value.slice(0, 5), e = $('#sl-e'), bad = x => !/^\d\d:\d\d$/.test(x); if (bad(b) || bad(u) || bad(g)) { e.textContent = 'Please fill in all three times.'; return; }
    const B = mins(b), U = mins(u), G = mins(g); if (B < 480 || B > 1020 || U <= B + 180) { e.textContent = 'Bed between 8 in the evening and 5 in the morning, and up at least three hours later. With night shifts, this plan does not fit.'; return; } if (U - B > 690) { e.textContent = 'That is more than eleven and a half hours in bed. Please check the times.'; return; } if (G > U) { e.textContent = 'The wished time is later than now. Choose the same or an earlier one.'; return; } if (G < 900) { e.textContent = 'Earlier than 3 in the morning is night. Please choose a later hour.'; return; }
    await store.main({ sleep: { ...sl(), on: 1, bed: b, up: u, goal: g, from: now() } }); ls.set('sleep.skip', null); open(); const P0 = plan(sl(), S.days, now(), holds()); if (P0.bed < B) toast(`Bed comes first: ${t(P0.bed)}, for enough sleep`);
  }
  /** Every closed day leaves a picture. */
  const painted = () => Object.keys(S.days).filter(d => (S.days[d].slp || {}).in).sort().reverse();
  function gallery() { const l = painted(); sheet(`${head('My day paintings', l.length ? 'Every Good night leaves one' : '')}${l.length ? `<div class="paints">${l.slice(0, 30).map(d => `<div><div class="paint">${painting(d, sum(d))}</div><span class="soft sm">${niceDate(d)}</span></div>`).join('')}</div>` : '<div class="soft">Tap Good night in the evening, and the day becomes a small painting: water, meals, steps and your lamp are in it.</div><button class="btn big" data-a="slclose">Good night</button>'}`); }
  function room() {
    const p = on() ? next() : null, K = H.wake ? H.wake.at() : 0, wk = H.wake && H.wake.on(), m = hm(), eve = p ? m >= p.bed - 180 && m < p.up : m >= 540 && m < 900, x = slp(now()), n = painted().length;
    return `<div class="room"><div class="two-c"><div><section class="card sl-top">${MOON}<div class="col grow"><span class="soft sm b">${m >= 900 || m < 360 ? p && !K && x.up ? 'Every morning' : 'This morning' : 'Tomorrow morning'}</span><b class="big-t">${K ? H.wake.say(K) : p ? t(p.up) : 'No plan yet'}</b><span class="soft sm">${K ? 'The kitchen alarm rings. It stops at the packet.' : p ? wk ? 'Good night sets the kitchen alarm' : `Bed at ${t(p.bed)}` : 'The alarm stops only in the kitchen'}</span></div></section>
    <button class="btn big${eve ? '' : ' tint'}" data-a="slclose">${I('moon', 20)}Good night</button></div><div>${H.list([H.wake && app ? H.to('kitchen', 'bell', H.wake.line(), 't-kilo') : H.to('kitchen', 'bell', 'Only in the Android app', 't-kilo'), H.to('earlier', 'rise', p ? p.done || p.same ? 'You are at your hour' : `To ${t(p.goal)}, 15 minutes at a time` : 'Off. 15 minutes at a time', 't-move'), H.to('paint', 'image', n ? `${n} ${n === 1 ? 'day' : 'days'} so far` : 'Every Good night leaves one', 't-steps'), H.to('remind', 'clock', 'Before bed, dinner and more')])}</div></div></div>`;
  }
  if (H.rings) H.rings.push(() => { if (!on() || sl().ring === 0 || P.holdOn(now())) return []; const p = next(); return [{ id: 'bed', pri: 5, time: ringAt(p.bed), days: [0, 1, 2, 3, 4, 5, 6], title: 'Good night', text: `Bed at ${t(p.bed)}. One minute, then the phone goes away.`, done: !!slp(now()).in }]; });

  return {
    now: seat, nightLine, rooms: { night: room }, nowNo(id) { if (id === 'early') ls.set('sleep.skip', P.addDays(now(), 7)); }, csv: (x, one) => { const s = x.slp || {}; const o = ms => { const d = new Date(ms); return Math.round((d.getHours() + d.getMinutes() / 60) * 10) / 10; }; if (s.in) one('Good night', o(s.in), 'hour'); if (s.up) one('Up', o(s.up), 'hour'); },
    actions: {
      slopen: open, slset: setup, slsave: saveTimes, slclose: () => closing(), slpaint: gallery,
      async sloff() { await store.main({ 'sleep.on': 0 }); close(); toast('Switched off. Your nights are kept'); }, async slring() { await store.main({ 'sleep.ring': sl().ring === 0 ? 1 : 0 }); open(); },
      async slup() { await store.day(now(), { 'slp.up': Date.now() }); feel('win'); if (H.onUp) H.onUp(); },
      async sl5(b) { const k = b.dataset.v, d = now(), g = k === 'glass' && !H.waterByDoctor() ? { water: Math.min(60, ((S.days[d] || {}).water || 0) + 1) } : {}; await store.day(d, { ['slp.' + k]: 1, ...g }); feel(k === 'glass' ? 'water' : 'add'); if (k === 'light') toast('That was the hardest part of the day'); },
      async slguess(b) { const m = b.dataset.v, u = usuals(m, 9).find(x => x.id === b.dataset.id); if (!u) return; const f = {}; for (const i of u.items) f['food.' + uid('f')] = { m, n: i.n, u: i.u, q: i.q, k: i.k, p: i.p, fid: i.id, t: Date.now(), src: 'list', guess: 1 }; await store.day(now(), f); feel('add'); closing(1); },
      async sldid() { await A.hbdo({ dataset: { v: 'full' } }); closing(1); },
      async slin(b) { const d = now(); await store.day(d, { 'slp.in': Date.now() }); feel('win'); const at = H.wake && on() ? await H.wake.night() : 0; if (at) H.render(true); if (b.dataset.v) { return toast(at ? `Good night. Kitchen alarm at ${H.wake.say(at)}` : 'Good night'); } bye(at); },
    },
  };
};
