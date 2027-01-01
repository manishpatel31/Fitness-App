// The page part of the daily copies (copies.js): makes one a day, and "Go back in time" in Settings.
import * as C from './copies.js';
export default H => {
  const { P, store, S, I, esc, n0, n1, ls, sheet, head, toast, niceDate, noK, ui, $ } = H;
  const now = () => ({ main: S.main, days: S.days }), uid = () => S.meta.uid || '';
  let busy = false, gone = null, list = [], at = 0, view = null, said = '';

  /** One copy a day. When many entries vanished since the last copy, that copy is kept as it is and the app asks first. */
  async function daily(force) {
    if (busy || !H.prof() || (!force && ls.get('copied') === P.today())) return; const n = C.count(S.main, S.days); if (!n) return; busy = true;
    try {
      const old = (await C.all()).filter(c => (c.uid || '') === uid() && c.slot !== 'now').sort((a, b) => a.at - b.at).pop();
      if (!force && C.looksLost(n, old)) { if (!gone) { gone = { n: old.n - n, day: old.day }; H.render(true); } busy = false; return; }
      const z = await C.pack(now()), c = { day: P.today(), at: Date.now(), n, days: C.daysLogged(S.days), z, uid: uid() };
      await C.put(C.slots(c.day).map(slot => ({ ...c, slot }))); ls.set('copied', P.today()); ls.set('copycloud', null);
    } catch (e) { /* no room or no storage: the live data is not touched, tomorrow is another try */ }
    busy = false; up();
  }
  /** The same copy goes to the user's own Firebase, once it is really connected. */
  async function up() {
    const cl = H.cloud(); if (!cl || ui.sync.state !== 'ok' || ls.get('copycloud') === P.today() || ls.get('copied') !== P.today()) return;
    try { const mine = (await C.all()).filter(c => c.day === P.today() && c.slot !== 'now' && c.z.length < 9e5); for (const c of mine) await cl.safePut(c.slot, c); ls.set('copycloud', P.today()); } catch (e) { /* offline: later */ }
  }
  H.safe = { _daily: daily };
  setTimeout(daily, 7000); setInterval(() => { if (!document.hidden) { daily(); up(); } }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(daily, 4000); });
  store.onChange(why => { if (why === 'wipe') { C.clear().catch(() => {}); ls.set('copied', null); ls.set('copycloud', null); gone = null; } });

  const line = c => `${n0(c.days)} ${c.days === 1 ? 'day' : 'days'} with a log, ${n0(c.n)} entries`;
  async function show(i) {
    at = Math.max(0, Math.min(list.length - 1, i)); const c = list[at]; view = null; paint(); try { view = await C.unpack(c.z); } catch (e) { view = 'bad'; } if (list[at] === c) paint();
  }
  const weightLine = v => { const w = !noK() && C.lastWeight(v.days); return w ? `<div class="row sp"><span class="soft">Last weight</span><b>${n1(w.v)} kg, ${niceDate(w.d)}</b></div>` : ''; };
  function paint() {
    const el = $('#rw-body'); if (!el) return; const c = list[at];
    el.innerHTML = !c ? '<div class="soft">The first copy is made today. Come back tomorrow.</div>' : `<div class="col" style="gap:4px"><span class="eye">The diary on</span><b style="font:700 24px/1.2 var(--fd)">${niceDate(c.day, true)}</b><span class="soft sm">${c.slot === 'now' ? 'Just before you went back in time. ' : ''}${line(c)}</span></div>
    ${view && view !== 'bad' ? `<div class="col" style="gap:6px">${weightLine(view)}<div class="row sp"><span class="soft">Today</span><b>${line({ days: C.daysLogged(S.days), n: C.count(S.main, S.days) })}</b></div></div>
    <button class="btn big" data-a="rwadd">Bring back what is missing</button><div class="soft sm">Adds what the copy has and today’s diary has not. Nothing of today is changed.</div>
    <div class="row" style="gap:8px"><input class="in grow" type="date" id="rw-day" max="${P.today()}" value="${esc(c.day)}" aria-label="Day to bring back"><button class="btn line" data-a="rwday">Only this day</button></div>
    <button class="btn line" data-a="rwexact">Make everything as it was that day</button>` : view === 'bad' ? '<div class="err">This copy could not be read. Please try another one.</div>' : '<div class="soft">Opening…</div>'}
    <div class="soft" role="status" id="rw-say">${esc(said)}</div>`;
  }
  async function open() {
    said = ''; sheet(`${head('Go back in time', 'A copy of your diary is kept every day, without you doing anything.')}<div class="col" style="gap:8px"><input type="range" id="rw" min="0" max="0" value="0" aria-label="Day of the copy" hidden><div class="row sp soft sm"><span id="rw-a"></span><span id="rw-b"></span></div></div><div class="stack" id="rw-body" style="gap:14px"><div class="soft">Looking for copies…</div></div>`);
    const mine = (await C.all().catch(() => [])).filter(c => (c.uid || '') === uid()); let far = []; try { if (H.cloud() && ui.sync.state === 'ok') far = await H.cloud().safeAll(); } catch (e) {}
    const by = new Map(); [...far, ...mine].sort((a, b) => a.at - b.at).forEach(c => by.set(c.slot === 'now' ? 'now' : c.day, c)); list = [...by.values()].sort((a, b) => a.at - b.at);
    const r = $('#rw'); if (!r) return; if (list.length > 1) { r.hidden = false; r.max = list.length - 1; r.value = list.length - 1; $('#rw-a').textContent = niceDate(list[0].day); $('#rw-b').textContent = niceDate(list[list.length - 1].day); r.oninput = () => show(+r.value); } show(list.length - 1);
  }
  /** Before anything goes back, today is kept as well, so going back can be undone. */
  async function apply(list2, text) {
    const z = await C.pack(now()); await C.put([{ slot: 'now', day: P.today(), at: Date.now(), n: C.count(S.main, S.days), days: C.daysLogged(S.days), z, uid: uid() }]).catch(() => {});
    for (const [k, f] of list2) await store.patch(k, f, true); gone = null; ls.set('copied', null); await store.patch('main', { 'seen.rw': 1 }); said = text; paint();
  }
  const sure = b => { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = 'Tap again to change everything'; return false; };
  return {
    dataRow: () => `<button class="btn line" data-a="rwopen">${I('clock', 17)}Go back in time</button>${S.meta.aside && S.meta.aside.length ? `<div class="soft sm">${S.meta.aside.length} ${S.meta.aside.length === 1 ? 'change' : 'changes'} could not go to the cloud and stay on this device.</div>` : ''}`,
    today: () => gone ? `<section class="card"><div class="row"><span class="ic">${I('shield', 22)}</span><div class="col grow"><b>Is something missing?</b><span class="soft sm">About ${n0(gone.n)} entries from ${niceDate(gone.day)} are not here now.</span></div></div><div class="two"><button class="btn" data-a="rwopen">Look at the copy</button><button class="btn line" data-a="rwok">That is right</button></div></section>` : '',
    actions: {
      rwopen: open, rwok() { gone = null; daily(true); H.render(true); },
      async rwadd() { const p = C.plan(now(), view, false); await apply(p, p.length ? 'Done. What was missing is back.' : 'Nothing was missing.'); },
      async rwday() { const d = $('#rw-day').value, x = view.days[d]; if (!x) { said = 'That day has no log in this copy.'; return paint(); } const f = C.back(S.days[d] || {}, x, false); await apply(Object.keys(f).length ? [['days/' + d, f]] : [], Object.keys(f).length ? `${niceDate(d)} is back.` : 'Nothing was missing on that day.'); },
      async rwexact(b) { if (!sure(b)) return; await apply(C.plan(now(), view, true), 'Done. To undo it, open this page again and pick the newest copy.'); },
    },
  };
};
