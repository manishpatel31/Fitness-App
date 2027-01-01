// The way back after a thin week, the pause, and two lines he writes to himself. The thinking is in slip.js.
import { card, slipping, knockDay, PAUSE, pausedDays } from './slip.js'; import { scolds, screen } from './safety.js';
export default H => {
  const { P, S, store, DEL, I, $, esc, n0, ui, uid, isToday, noK, sheet, head, close, toast, niceDate, feel } = H, app = window.HalfstepApp || null;
  const now = () => P.today(), pause = () => P.holdOn(now()), opt = () => ({ holds: S.main.holds || null, noK: noK() }), way = () => pause() ? null : card(S.days, now(), S.main.ways, opt()), lines = () => ((S.main.note || {}).l || []).filter(Boolean);
  H.asks = () => isToday() && !!way() && way().back < 3;
  const WHY = { quiet: ['A few quiet days', 'Nothing is lost, and nothing has to be made up for.'], fewer: ['A thin week', 'You logged less than usual. That is all it is.'], scale: ['The scale had a holiday', 'One number tomorrow morning, and it goes on.'] };

  function pauseRow() {
    const h = pause(); if (!h) return ''; const w = PAUSE.why[h.why] || 'A break';
    return `<section class="card hold" id="hold"><div class="row">${I('pause', 22)}<div class="col grow"><b>Pause until ${niceDate(h.to)}</b><span class="soft sm">${w}. Your streak is safe and your weight target stands still.</span></div><button class="btn line" data-a="bkend">End it</button></div></section>`;
  }
  function today() {
    if (!isToday() || !H.prof()) return ''; if (pause()) return pauseRow(); const w = way(); if (!w || w.back >= 3) return '';
    const st = P.streak(S.days, now()), [t, s] = WHY[w.why] || WHY.quiet, l = lines(), line = l.length ? l[new Date(now() + 'T12:00:00').getDate() % l.length] : '', dots = `<div class="bk-dots" role="img" aria-label="${w.back} of 3 days">${[0, 1, 2].map(i => `<i${i < w.back ? ' class="on"' : ''}>${i < w.back ? I('check', 15, 3) : i + 1}</i>`).join('')}<span class="soft sm grow">${w.back ? `${w.back} of 3 days` : 'Three days with any log'}${st.old ? ` bring your ${st.old}-day streak back` : ' and you are back'}</span></div>`;
    return `<section class="card bk" id="way"><div class="row" style="align-items:flex-start"><div class="col grow"><h2>${t}</h2><div class="soft sm">${s}</div></div><button class="icb" data-a="bkshut" aria-label="Close this card">${I('x', 20)}</button></div>
    ${line ? `<blockquote class="bk-line">${esc(line)}<cite>You, to yourself</cite></blockquote>` : ''}${dots}${w.pick ? told(w) : `<b>What was it?</b><div class="bk-3">${noK() ? '' : '<button class="btn line" data-a="bkpick" data-v="ate">I ate a lot</button>'}<button class="btn line" data-a="bkpick" data-v="tired">No energy</button><button class="btn line" data-a="bkpick" data-v="away">I was away</button></div>`}
    ${w.often ? `<div class="note">${I('shield')}<div>This comes back often. That is not about will. Poor sleep, a low mood, thyroid or sugar can all do it. It is worth one talk with a doctor.</div></div>` : ''}</section>`;
  }
  /** After his answer: one thing to do now, never more. Nothing is ever taken away from his plate. */
  function told(w) {
    const d = S.days[now()] || {}, h = H.habit && H.habit.cur(), did = h && H.habit.doneOn(d, h.id);
    if (w.pick === 'ate') return d.big ? '<div><b>Noted, and closed.</b> <span class="soft">Your next meal is a normal one, full size. Your target stays the same.</span></div>' : '<div class="soft">Most of a big day on the scale is water, and it leaves within a few days. You do not have to count it.</div><button class="btn" data-a="bkbig">Note it: a big meal, not counted</button>';
    if (w.pick === 'tired') return `<div class="soft">Then only the smallest thing today.</div>${h && !did ? `<button class="btn" data-a="hbdo" data-v="small">I did it: ${esc(H.habit.small(h))}</button>` : '<button class="btn" data-a="water">One glass of water</button>'}<div class="soft sm">And an early night, if you can.</div>`;
    return `<div><b>Welcome home.</b> <span class="soft">Old envelopes are in the drawer, nothing waits for you. Log your next meal, that is all.</span></div><div class="hb-go"><button class="btn" data-a="food">Log a meal</button><button class="btn line" data-a="bkpause">I go away again</button></div>`;
  }
  const keep = (w, f) => store.main({ [`ways.${w.id || uid('w')}`]: { from: w.from, why: w.why, ...(w.pick ? { pick: w.pick } : {}), ...f } });

  // ---------- pause ----------
  let pd = 7, pw = 'trip';
  function pauseSheet() {
    const much = pausedDays(S.main.holds, now()) >= 21;
    sheet(`${head('Take a pause', 'For a trip, a wedding, Chhath, or when you are ill.')}<div class="seg" role="group" aria-label="How long">${PAUSE.days.map(n => `<button data-a="bkset" data-k="d" data-v="${n}" aria-pressed="${n === pd}">${n} days</button>`).join('')}</div><div class="chips">${Object.entries(PAUSE.why).map(([k, t]) => `<button class="chip" data-a="bkset" data-k="w" data-v="${k}" aria-pressed="${k === pw}">${t}</button>`).join('')}</div>
    <div class="soft">Your streak cannot break, nothing rings, and ${noK() ? 'nothing is asked of you' : 'your target holds your weight where it is'}. You can still log, if you like.</div>${much ? `<div class="note">${I('shield')}<div>You had three weeks of pause in the last six. Two small logs a week may help you more than another long break.</div></div>` : ''}<button class="btn big" data-a="bkgo">Start the pause</button>`);
  }
  function noteSheet() {
    const l = (S.main.note || {}).l || [];
    sheet(`${head('Two lines to yourself', 'You write them on a good day. You read them in a bad week.')}<label class="f">Why I do this<input class="in" id="bk-a" maxlength="120" value="${esc(l[0] || '')}" placeholder="Like: I want to climb stairs without stopping"></label><label class="f">What I tell a friend after a bad week<input class="in" id="bk-b" maxlength="120" value="${esc(l[1] || '')}" placeholder="Like: one good day is enough to start"></label><div class="err" role="alert" id="bk-e"></div><button class="btn big" data-a="bknote">Save</button><div class="soft sm">Only you see them. On the lock screen there is never more than “A note from you is waiting”.</div>`);
  }
  const knock = () => (S.main.note || {}).off !== 1 && (lines().length > 0 || !!(H.habit && H.habit.started()));
  function settings() {
    const h = pause(), c = H.habit && H.habit.cur();
    return `<section class="card" id="bk-card"><h2>Habit, pause and a bad week</h2><div><button class="ln-b bk-row" data-a="hbopen">${H.habit.LAMP(true, 34)}<span class="col grow"><b>My one habit</b><span class="soft sm">${c ? esc(H.habit.sentence(c)) : 'Not chosen yet'}</span></span>${I('next', 18)}</button>
    <button class="ln-b bk-row" data-a="${h ? 'bkend' : 'bkpause'}"><span class="ic s">${I('pause', 19)}</span><span class="col grow"><b>${h ? 'End the pause' : 'Take a pause'}</b><span class="soft sm">${h ? 'Until ' + niceDate(h.to) : 'Trip, wedding, ill. The streak is safe'}</span></span>${I('next', 18)}</button>
    <button class="ln-b bk-row" data-a="bkwrite"><span class="ic s">${I('edit', 19)}</span><span class="col grow"><b>Two lines to yourself</b><span class="soft sm">${lines().length ? esc(lines()[0]) : 'For a bad week, in your own words'}</span></span>${I('next', 18)}</button></div>
    ${app ? `<div class="row"><div class="col grow"><b>Knock once after three quiet days</b><span class="soft sm">At 7 in the evening. It never asks why.</span></div><button class="rm-sw" role="switch" aria-checked="${knock()}" aria-label="Knock after three quiet days" data-a="bkknock"><i></i></button></div>` : ''}</section>`;
  }
  // The ring sits on the weekday of today plus three, and moves with every opening: it only rings after three silent days.
  if (H.rings) H.rings.push(() => knock() && !pause() ? [{ id: 'knock', pri: 9, time: '19:00', days: [knockDay(now())], title: 'Halfstep', text: lines().length ? 'A note from you is waiting.' : 'Your place on the road is where you left it.' }] : []);

  /** Three days logged after a slip: a short cheer, and the card is done. */
  const wins = () => { const w = way(), st = P.streak(S.days, now()); return w && !w.fresh && w.back >= 3 ? [['back' + w.from, 'star', 'You are back', st.n > 3 ? `${st.n} days in a row again` : 'Three days with a log']] : []; };
  function tell() { const w = way(); if (w && w.fresh && w.back < 3 && isToday()) keep(w, {}); }   // the seven days of the card start when it is first seen

  return {
    first: today, settings, wins, tell,
    actions: {
      bkpick(b) { const w = way(); if (!w) return; const v = b.dataset.v; keep(w, { pick: v }); if (v === 'away') store.main({ 'news.clear': now() }); },
      async bkshut() { const w = way(); if (!w) return; await keep(w, { shut: 1 }); toast('Closed. You find a pause and your lines in Settings'); },
      async bkbig() { const d = now(); await store.day(d, { big: 1 }); feel('add'); toast('Noted. Nothing to make up for', 'Undo', () => store.day(d, { big: DEL })); },
      bkpause: pauseSheet, bkwrite: noteSheet,
      bkset(b) { const k = b.dataset.k; if (k === 'd') pd = +b.dataset.v; else pw = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); },
      async bkgo() { await store.main({ [`holds.${uid('p')}`]: { from: now(), to: P.addDays(now(), pd - 1), why: pw } }); close(); toast('Pause is on. See you soon'); },
      async bkend() { const e = Object.entries(S.main.holds || {}).find(([, h]) => h && h.from <= now() && now() <= h.to); if (!e) return; const y = P.addDays(now(), -1); await store.main({ [`holds.${e[0]}`]: e[1].from > y ? DEL : { ...e[1], to: y } }); toast('Welcome back'); },
      async bknote() { const l = [$('#bk-a').value.trim(), $('#bk-b').value.trim()], e = $('#bk-e'); if (l.some(x => x && (scolds(x) || screen(x + '.', { floor: 1500 }).cut.length))) { e.textContent = 'Write it the way you would say it to a good friend: kind, and without “must” or “failed”.'; return; } await store.main({ 'note.l': l }); close(); toast('Saved for a bad week'); },
      bkknock() { store.main({ 'note.off': knock() ? 1 : 0 }); },
    },
  };
};
