// One small habit: the card on top of Today, its sheet, the lamps, the gift, and the evening door of a workout day. The thinking is in lamps.js.
import { ACTS, WHEN, DEF, moment, does, small, sentence, habits, current, doneOn, lamps, timesOf, health, ready, DOOR, door, proofOf } from './lamps.js'; import { reminder, clock, goodTime } from './measure.js'; import { gift } from './news.js'; import { screen } from './safety.js';
export default H => {
  const { P, S, store, DEL, I, $, esc, ui, ls, uid, isToday, noK, sheet, head, close, toast, feel, niceDate, goals, A } = H, app = window.HalfstepApp || null;
  const now = () => P.today(), paused = () => P.holdOn(now()), cur = () => current(S.main), hour = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 3 ? h + 24 : h; }, n1 = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const LAMP = (on, s = 40) => `<svg class="lampic${on ? ' on' : ''}" viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><circle class="gl" cx="20" cy="15" r="14"/><path d="M6 23c0 8 6 11 14 11s14-3 14-11c-4 2-9 3-14 3S10 25 6 23z" fill="#B5562B"/><path d="M6 23c4 2 9 3 14 3s10-1 14-3c-2-2-8-3-14-3S8 21 6 23z" fill="#8A3D1C"/><path class="fl" d="M20 22c-4-3-4-8 0-15 4 7 4 12 0 15z" fill="#FFC933"/><path class="fl" d="M20 21c-2-2-2-4 0-8 2 4 2 6 0 8z" fill="#FFF3B8"/></svg>`;
  H.habit = { cur, sentence, small, does, doneOn: (d, id) => doneOn(d, id), lamps: () => lamps(S.days), LAMP, started: () => habits(S.main).length > 0 };

  // ---------- its seat on Today, and its card on the page "Keep going" ----------
  const skip = d => ls.set('habit.skip', P.addDays(now(), d));
  function seat(d) {
    if (!isToday() || !H.prof()) return null; const h = cur(), asks = H.asks && H.asks(), min = (S.main.fit || {}).min || 10, out = [], say = h && esc(sentence(h)), how = h && doneOn(d, h.id), st = h && health(S.days, now(), h), x = (id, at, k, pic, t, s, b, alt) => out.push({ id, at, k, pic, t, s, b, alt });
    if (!h) { if (!asks && !paused() && !(ls.get('habit.skip') > now()) && Object.keys(S.days).filter(x => P.hasLog(S.days[x])).length >= 3) x('habit0', 64, 'one small habit', LAMP(true, 44), 'Choose one small habit', 'Each time you do it, a lamp lights up and a small gift opens', ['hbedit', 'Choose']); }
    else if (how) { if (d.news && d.news.g && !d.news.go) x('gift', 24, 'my habit', GIFT, 'Your lamp is lit', 'A small gift is waiting', ['newsopen', 'Open it', ` data-v="${now()}.g"`]); }
    else if (!asks && st.ripe) x('ripe', 62, 'my habit', LAMP(true, 44), say, `Done ${st.n} times. Is it easy now, without thinking?`, ['hbripe', 'Yes, mostly', ' data-v="1"'], [['hbripe', 'Not yet']]);
    else if (ready(h, d) && !asks && !paused()) x('habit', 26, 'my habit', LAMP(false, 44), say, `Tired? ${esc(small(h)).replace(/^./, c => c.toUpperCase())} counts the same.`, ['hbdo', 'Did it', ' data-v="full"'], [['hbdo', 'Only the tiny size', ' data-v="small"'], st.hard && ['hbedit', 'Move it?']]);
    if (!paused() && which(d) === 'e' && !late() && !asks) { const p = proofOf(S.days), r = reminder(S.main.reminders, 'work'), set = r.on && r.time >= '12:00'; x('door', 34, 'your evening', DOOR_, '5 easy minutes', p ? p.text : 'That is all of it. Mornings count too.', ['wkGo', 'Start', ' data-v="5"'], [['wkGo', `All ${min} minutes`, ` data-v="${min}"`], !set && ['rmedit', 'Choose my hour', ' data-v="work"']]); }
    return out;
  }
  /** Seven days as lamps, and the one tap of today. */
  function card() {
    const h = cur(), d = S.days[now()] || {}; if (!h) return `<section class="card hb" id="habit"><div class="row">${LAMP(true, 54)}<div class="col grow"><h2>One small habit</h2><div class="soft sm">Like: after dinner, I walk for 2 minutes. Each time, a lamp lights up on your path.</div></div></div><button class="btn" data-a="hbedit">Choose mine</button></section>`;
    const how = doneOn(d, h.id), all = lamps(S.days), g = d.news && d.news.g && !d.news.go; return `<section class="card hb" id="habit"><button class="dr" data-a="hbopen"><span class="col grow"><b class="mid-t">${esc(sentence(h))}</b><span class="soft sm">${n1(all, 'lamp', 'lamps')} on your path. None goes out.</span></span><span class="dr-v">${I('next', 18)}</span></button><div class="hb-7" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => LAMP(!!doneOn(S.days[P.addDays(now(), i - 6)], h.id), 34)).join('')}</div>${how ? g ? `<button class="btn hb-gift" data-a="newsopen" data-v="${now()}.g">${GIFT}<span>Open your gift</span></button>` : '<div class="soft sm">Done today.</div>' : `<div class="hb-go"><button class="btn tint" data-a="hbdo" data-v="full">${I('check', 18)}Did it</button><button class="btn line" data-a="hbdo" data-v="small">Tiny size</button></div>`}</section>`;
  }
  const GIFT = '<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path d="M4 14h24v14H4z" fill="#FFD34E"/><path d="M2 9h28v6H2z" fill="#FFE48A"/><path d="M13.500 9h5v19h-5z" fill="#EF4D6A"/><path d="M16 9C9 9 8 2 12 2c3 0 4 4 4 7 0-3 1-7 4-7 4 0 3 7-4 7z" fill="#EF4D6A"/></svg>';

  // ---------- choosing ----------
  let pick = null;
  function edit() {
    const h = cur() || DEF; pick = { when: WHEN[h.when] ? h.when : 'own', act: ACTS[h.act] ? h.act : 'own' }; paintEdit(h);
  }
  function paintEdit(h) {
    const chips = (k, list) => `<div class="chips" role="group">${Object.entries(list).map(([v, t]) => `<button class="chip" data-a="hbpick" data-k="${k}" data-v="${v}" aria-pressed="${pick[k] === v}">${Array.isArray(t) ? t[0] : t}</button>`).join('')}<button class="chip" data-a="hbpick" data-k="${k}" data-v="own" aria-pressed="${pick[k] === 'own'}">My own</button></div>`, own = (k, v, ph) => `<input class="in" id="hb-${k}" maxlength="60" placeholder="${ph}" value="${esc(v)}" aria-label="My own words"${pick[k] === 'own' ? '' : ' hidden'}>`;
    sheet(`${head('Choose my habit', 'Tie it to something you do every day anyway.')}<h3>When</h3>${chips('when', WHEN)}${own('when', WHEN[h.when] ? '' : h.when, 'Like: After I lock the door')}<h3>What I do</h3>${chips('act', ACTS)}${own('act', ACTS[h.act] ? '' : h.act, 'Like: do 5 wall push-ups')}
    <div class="hb-say" aria-live="polite" id="hb-say"></div><div class="err" role="alert" id="hb-e"></div><button class="btn big" data-a="hbsave">This is my habit</button><div class="soft sm">Keep it so small that you can do it on your worst day. Bigger comes later, by itself.</div>`);
    const s = $('#sheet'); s.querySelectorAll('input.in').forEach(i => { i.oninput = tellNow; }); tellNow();
  }
  const words = () => ({ when: pick.when === 'own' ? $('#hb-when').value.trim() : pick.when, act: pick.act === 'own' ? $('#hb-act').value.trim().replace(/^i /i, '') : pick.act });
  function tellNow() { const e = $('#hb-say'), w = words(); if (e) e.innerHTML = w.when && w.act ? `<b>${esc(sentence(w))}</b><span class="soft sm">On a tired day: ${esc(small(w))}</span>` : '<span class="soft">Write it in your own words.</span>'; }
  /** A habit is something he does. Eating less, skipping or stopping is never one. */
  const unfit = t => screen(t + '.', { floor: 1500 }).cut.length || /\b(skip|stop|quit|avoid|fast|less|not|no|never|don.?t|without|limit)\b/i.test(t);
  async function saveIt() {
    const w = words(), e = $('#hb-e'), h = cur(); if (!w.when || !w.act) { e.textContent = 'Please fill in both parts.'; return; }
    if (!ACTS[w.act] && unfit(w.act)) { e.textContent = 'A habit is something you do, not something you leave out. Like: eat a fruit, walk, stretch.'; return; }
    const n = h ? timesOf(S.days, h.id) : 0, f = {};
    if (h && (h.act === w.act || n < 3)) Object.assign(f, { [`habits.${h.id}`]: { ...strip(h), ...w } });
    else { if (h) f[`habits.${h.id}`] = { ...strip(h), end: now(), why: 'changed' }; f[`habits.${uid('h')}`] = { ...w, t: Date.now(), from: now() }; }
    await store.main(f); ls.set('habit.skip', null); close(); toast('Your first lamp is waiting');
  }
  const strip = ({ id, ...h }) => h;

  // ---------- its page ----------
  function open() {
    const h = cur(), all = lamps(S.days), old = habits(S.main).filter(x => x.end), days = Array.from({ length: 14 }, (_, i) => P.addDays(now(), i - 13)).filter(d => !h || !h.from || d >= P.addDays(h.from, -1)); if (!h) return edit();
    const r = ring(h), st = health(S.days, now(), h);
    sheet(`${head('My habit', esc(sentence(h)))}<div class="row">${LAMP(all > 0, 62)}<div class="col grow"><b style="font:700 26px/1.15 var(--fd)">${n1(all, 'lamp', 'lamps')}</b><span class="soft sm">${st.n === all ? 'Each one is a day you did it. None ever goes out.' : `${st.n} with this habit. None ever goes out.`}</span></div></div>
    <h3>Forgot to tap? Tap the day</h3><div class="hb-days">${days.map(d => `<button data-a="hbday" data-v="${d}" aria-pressed="${!!doneOn(S.days[d], h.id)}" aria-label="${niceDate(d, true)}">${LAMP(!!doneOn(S.days[d], h.id), 34)}<span>${P.toDate(d).getDate()}</span></button>`).join('')}</div>
    <div class="soft sm">A new habit needs about two months on average, and a missed day does no harm.</div>
    ${app ? `<div class="row"><div class="col grow"><b>Ring me once a day</b><span class="soft sm">${r ? `At ${clock(r)}. Quiet when the lamp is lit.` : h.when === 'dinner' && reminder(S.main.reminders, 'dinner').on ? 'Not needed: your dinner ring says it too.' : 'Off'}</span></div><button class="rm-sw" role="switch" aria-checked="${!!r}" aria-label="Ring for the habit" data-a="hbring"><i></i></button></div>${r ? `<label class="f">Time<input class="in" type="time" id="hb-t" value="${r}" min="03:00" max="23:00"></label>` : ''}` : ''}
    <button class="btn line" data-a="hbedit">Change it</button>${old.length ? `<h3>Earlier habits</h3>${old.map(x => `<div class="item"><span class="col grow"><b>${esc(sentence(x))}</b><span class="soft sm">${n1(timesOf(S.days, x.id), 'lamp', 'lamps')}${x.why === 'kept' ? ', now it runs by itself' : ''}</span></span></div>`).join('')}` : ''}`);
    const t = $('#hb-t'); if (t) t.onchange = () => { if (goodTime(t.value) && t.value <= '23:00') store.main({ [`habits.${h.id}.ring`]: t.value }); };
  }
  const RING = { dinner: '21:30', lunch: '14:30', brush: '10:00', chai: '10:00', home: '19:30', work: '19:00' }, ring = h => h && h.ring || '';

  // ---------- the evening door ----------
  const work = () => { const r = reminder(S.main.reminders, 'work'); return r.time < '12:00' ? { ...r, time: DOOR.time, was: r.time } : r; }, which = d => door(hour(), d, work(), P.toDate(now()).getDay());
  /** The last hour before bed belongs to sleep, not to a workout. */
  const late = () => { const n = H.night && H.night.next(), h = hour(); return !!n && h * 60 - 720 > n.bed - 60; };
  const DOOR_ = '<svg class="doorpic" viewBox="0 0 54 64" width="50" height="60" aria-hidden="true"><path d="M5 62V22C5 10 15 3 27 3s22 7 22 19v40z" fill="#5B2E8C"/><path d="M11 62V24c0-9 7-15 16-15s16 6 16 15v38z" fill="#FFE9A8"/><path d="M11 62V24c0-9 7-15 16-15v53z" fill="#FFC94D"/><path d="M11 62V24c0-7 4-12 10-14v46z" fill="#8A4B2A"/><circle cx="17.500" cy="36" r="1.800" fill="#FFD34E"/></svg>';
  /** One line for the workout row in the morning. */
  const doorLine = d => { const w = which(d); return w === 'm' ? 'Morning door is open. 5 minutes count' : ''; };
  H.door = { which, line: doorLine, work };

  if (H.rings) H.rings.push(() => {
    const h = cur(), out = []; if (!h || paused()) return out; const r = ring(h);
    if (r) out.push({ id: 'habit', pri: 2, time: r, days: [0, 1, 2, 3, 4, 5, 6], title: sentence(h), text: `Tiny size counts: ${small(h)}.`, done: !!doneOn(S.days[now()], h.id) }); return out;
  });

  return {
    csv: (x, one) => Object.entries(x.hab || {}).forEach(([id, v]) => { const h = (S.main.habits || {})[id]; if (v && h) one('Habit', 1, v === 'small' ? 'tiny size' : '', sentence(h)); }),
    now: seat, habitCard: card, nowNo(id) { if (id === 'habit0') skip(4); }, lampScene: () => ({ lamps: lamps(S.days) }),
    actions: {
      hbedit: edit, hbopen: open, hbsave: saveIt,
      hbpick(b) { const h = cur() || DEF; pick[b.dataset.k] = b.dataset.v; b.parentNode.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === b))); const i = $('#hb-' + b.dataset.k); i.hidden = b.dataset.v !== 'own'; if (!i.hidden) i.focus(); tellNow(); },
      async hbdo(b) {
        const h = cur(), d = now(); if (!h || doneOn(S.days[d], h.id)) return; const g = !(S.days[d] || {}).news || !S.days[d].news.g ? gift(S.days, S.main) : ''; H.justLit = Date.now();
        await store.day(d, { [`hab.${h.id}`]: b.dataset.v === 'small' ? 'small' : 'full', ...(g ? { 'news.g': g } : {}) }); feel('win');
        toast(`Lamp ${lamps(S.days)} is lit`, 'Undo', () => store.day(d, { [`hab.${h.id}`]: DEL, ...(g && !((S.days[d] || {}).news || {}).go ? { 'news.g': DEL } : {}) }));
      },
      async hbday(b) { const h = cur(), d = b.dataset.v, on = !!doneOn(S.days[d], h.id); await store.day(d, { [`hab.${h.id}`]: on ? DEL : 'full' }); feel(on ? 'flip' : 'add'); open(); },
      async hbripe(b) { const h = cur(); if (!b.dataset.v) { await store.main({ [`habits.${h.id}.ask`]: timesOf(S.days, h.id) + 20 }); return toast('Good to know. It goes on as it is'); } await store.main({ [`habits.${h.id}.end`]: now(), [`habits.${h.id}.why`]: 'kept' }); H.confetti(); edit(); },
      async hbring() { const h = cur(), on = !!ring(h); await store.main({ [`habits.${h.id}.ring`]: on ? DEL : RING[h.when] || '20:00' }); if (!on && app) { const p = await app.notify(); if (p !== 'granted') app.notifySettings(); } open(); },
    },
  };
};
