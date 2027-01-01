// The kitchen alarm: set by the "Good night" tap, stopped by scanning one packet in the kitchen. The ringing itself is in android/…/Wake.kt.
import { hhmm, IN_BED } from './sleep.js'; import { clock } from './measure.js';
/** What the phone needs to know. up: minutes after noon, as in sleep.js. */
export const planFor = (w, up, live) => ({ on: !!(live && w && w.on && w.what && up != null), up: up == null ? '' : hhmm(up), min: IN_BED, code: (w || {}).code || '', what: (w || {}).what || '' });
/** The ring log of the phone as plain lines, newest first: [{ d, t, ok, text }]. */
export const story = (log, dayOf) => (log || []).slice().reverse().map(x => { const late = x.off && x.rang ? Math.max(0, Math.round((x.off - x.rang) / 60000)) : 0; return { d: dayOf(x.due || x.rang), t: x.rang || x.due, ok: x.how === 'scan' || x.how === 'sum', text: x.how === 'scan' ? (late < 1 ? 'Stopped in the kitchen at once' : `Stopped in the kitchen after ${late} min`) : x.how === 'sum' ? `Stopped with three sums after ${late} min` : x.how === 'slept' ? 'It rang, nobody came' : 'The phone was off' }; });
export const PROVEN = 14;
export default H => {
  const { P, S, store, I, $, esc, sheet, head, close, toast, feel, niceDate, mine, A } = H, app = window.HalfstepApp || null, can = !!(app && app.wakePlan);
  const w = () => (S.main.sleep || {}).wake || {}, on = () => can && !!(w().on && w().what), at = ms => clock(`${new Date(ms).getHours()}:${new Date(ms).getMinutes()}`), up = () => { const p = H.night && H.night.next(); return p ? p.up : null; };
  let st = {}, sent = '';
  const PIC = '<svg viewBox="0 0 300 104" class="wk-pic" aria-hidden="true"><rect width="300" height="104" rx="22" fill="#26215C"/><path d="M0 82h300v22H0z" fill="#3A3380"/><g><rect x="20" y="58" width="74" height="20" rx="8" fill="#7C6BE0"/><rect x="20" y="46" width="26" height="16" rx="7" fill="#FFF3CF"/><path d="M18 42v42M96 66v18" stroke="#B9AEF5" stroke-width="5" stroke-linecap="round"/></g><path d="M110 74c22-26 50-26 74 0" fill="none" stroke="#FFD34E" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11"/><g><path d="M198 50h88M198 84h88" stroke="#B9AEF5" stroke-width="5" stroke-linecap="round"/><rect x="214" y="14" width="30" height="34" rx="5" fill="#FF9A5B"/><path d="M220 24v14M225 24v14M229 24v14M234 24v14M238 24v14" stroke="#26215C" stroke-width="2.200"/><rect x="252" y="24" width="22" height="24" rx="5" fill="#58C48D"/></g><circle cx="62" cy="26" r="13" fill="#FFD34E"/><path d="M62 18v8l5 3" stroke="#26215C" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  async function send() { if (!can || !H.prof()) return; const j = JSON.stringify(planFor(w(), up(), !!(H.night && H.night.on()))); if (j !== sent) { sent = j; st = await app.wakePlan(j) || {}; } }
  /** After the night: what happened, and the hour of getting up, which is known exactly when the packet was scanned. */
  async function look() {
    if (!can || !H.prof()) return; st = await app.wakeState() || {}; const l = (st.log || []).slice(-1)[0]; if (!l || !l.off || !(l.how === 'scan' || l.how === 'sum') || !H.night || !H.night.on()) return;
    const d = P.today(new Date(l.off)); if (d === P.today() && !((S.days[d] || {}).slp || {}).up) { await store.day(d, { 'slp.up': l.off }); if (H.onUp) H.onUp(); }
  }
  /** Good night. Returns when it will ring, or 0. early: at the planned hour, even if the night gets short. */
  async function night(early) {
    if (!on() || up() == null) return 0; const h = new Date().getHours(); if (h >= 5 && h < 18) return 0; sent = '';
    if (early) { await app.wakePlan(JSON.stringify({ ...planFor(w(), up(), true), min: 0 })); st.at = await app.wakeNight(); } else { await send(); st.at = await app.wakeNight(); }
    if (early) await send(); return st.at || 0;
  }
  H.wake = {
    on, night, at: () => st.at > Date.now() ? st.at : 0, say: at, can,
    row: () => !app ? '' : `<button class="ln-b bk-row" data-a="wkopen"><span class="ic s t-kilo">${I('bell', 19)}</span><span class="col grow"><b>Kitchen alarm</b><span class="soft sm">${!can ? 'Needs the new Android app' : on() ? `On. Stops at ${esc(w().what)}` : 'Stops only when you stand in the kitchen'}</span></span>${I('next', 18)}</button>`,
  };
  const own = code => { const f = mine().find(f => f.bc === code); return f ? 'the ' + f.n.toLowerCase().slice(0, 30) + ' packet' : ''; };
  async function open() {
    if (!app) return toast('The kitchen alarm works in the Android app'); if (!can) return sheet(`${head('Kitchen alarm', 'It needs the new Android app')}${PIC}<div class="soft">It rings until you scan one packet in the kitchen. Update the app once, then it is here.</div><button class="btn big" data-a="anupdate">Update the app</button>`);
    await send(); st = await app.wakeState() || {}; const p = H.night.on(), u = up(), l = story(st.log, t => P.today(new Date(t))), good = (st.log || []).filter(x => x.how !== 'off').length, warn = [];
    if (w().what) { if (st.notify === false) warn.push(['Notifications are off, so the alarm screen cannot open.', 'wkallow', 'Allow']); if (st.full === false) warn.push(['Android does not let it show over the lock screen.', 'wkfull', 'Open setting']); if (st.exact === false) warn.push(['Exact alarms are not allowed for Halfstep.', 'wkfull', 'Open setting']); }
    sheet(`${head('Kitchen alarm', st.at > Date.now() ? `Set for ${at(st.at)}` : on() && u != null ? `Tonight: ${clock(hhmm(u))}, after your Good night tap` : 'You turn alarms off in bed. This one stops in the kitchen.')}${PIC}
    ${!p ? '<div class="soft">It rings at the hour of your plan, so please choose your hours first.</div><button class="btn big" data-a="slopen">Choose my hours</button>' : w().what ? `<div class="row"><span class="ic s">${I('barcode', 19)}</span><div class="col grow"><b>${esc(w().what[0].toUpperCase() + w().what.slice(1))}</b><span class="soft sm">${w().code ? 'Scan it, and the ringing stops' : 'No barcode: it stops with three small sums'}</span></div><button class="txt" data-a="wkpick">Change</button></div>
    <div class="row"><div class="col grow"><b>Kitchen alarm</b><span class="soft sm">${w().on ? 'Good night sets it' : 'Off'}</span></div><button class="rm-sw" role="switch" aria-checked="${!!w().on}" aria-label="Kitchen alarm" data-a="wkflip"><i></i></button></div>${warn.map(([t, a, b]) => `<div class="note bad">${I('info', 20)}<div class="grow">${t}</div><button class="txt" data-a="${a}">${b}</button></div>`).join('')}
    <button class="btn line" data-a="wktest">Try it: rings in 15 seconds</button>${st.at > Date.now() ? '<button class="txt" data-a="wkoff">No alarm this time</button>' : ''}` : '<button class="btn big" data-a="wkpick">Choose the packet</button>'}
    <ol class="rm-ol"><li>In the evening, tap <b>Good night</b>. That sets it, never earlier than seven and a half hours later.</li><li>In the morning it starts softly and gets louder. Five more minutes work one time.</li><li>Scan the packet and it is quiet. If the packet is lost, three small sums stop it after ten minutes.</li></ol>
    <div class="note">${I('shield')}<div>${good >= PROVEN ? `It has rung ${good} times on this phone. You can trust it.` : `Keep the alarm of your phone as well, ten minutes later, until this one has rung ${PROVEN} times. So far: ${good}.`}</div></div>
    ${l.length ? `<h3>Your last mornings</h3><div>${l.slice(0, 5).map(x => `<div class="item"><span class="ic s ${x.ok ? 's' : ''}">${I(x.ok ? 'check' : 'bell', 18)}</span><span class="col grow"><b>${niceDate(x.d)}, ${at(x.t)}</b><span class="soft sm">${x.text}</span></span></div>`).join('')}</div>` : ''}`);
  }
  let code = '';
  async function pick() {
    const r = app.scan ? await app.scan() : { error: 1 }; if (r.cancel) return; code = r.code && /^\d{8,14}$/.test(r.code) ? r.code : '';
    sheet(`${head('What is it?', code ? 'The packet was read. Give it a name, so the alarm can tell you.' : 'The camera scanner did not read a packet. Without one, three sums stop the alarm.')}<label class="f">Name<input class="in" id="wk-n" maxlength="40" autocomplete="off" value="${esc(own(code))}" placeholder="the salt packet"></label><div class="chips">${['the salt packet', 'the tea packet', 'the atta bag', 'the dal packet'].map(t => `<button class="chip" data-a="wkname" data-v="${t}">${t}</button>`).join('')}</div><div class="err" id="wk-e" role="alert"></div>${code ? '<div class="soft sm">Choose one that always stands in the kitchen, not one that is empty next week. If you buy a new one of the same kind, it works too.</div>' : ''}<button class="btn big" data-a="wksave">Use this one</button>${code ? '' : '<button class="txt" data-a="wkpick">Scan again</button>'}`);
  }
  const put = o => store.main({ 'sleep.wake': { ...w(), ...o } });
  if (can) {
    store.onChange(why => { if (why === 'wipe') { sent = ''; app.wakePlan('{"on":false}'); return; } setTimeout(send, 350); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); }); app.on('hello', () => setTimeout(look, 250)); setTimeout(() => { send().then(look); }, 800);
  }
  return { actions: {
    wkopen: open, wkpick: pick, wkname(b) { $('#wk-n').value = b.dataset.v; $('#wk-e').textContent = ''; },
    async wksave() { const n = $('#wk-n').value.trim(); if (!n) { $('#wk-e').textContent = 'Please give it a short name.'; return; } await put({ on: 1, code, what: n }); feel('win'); await open(); },
    async wkflip() { const off = w().on; await put({ on: off ? 0 : 1 }); if (off && !await app.wakeOff()) toast('It is ringing now. Only the kitchen stops it'); await open(); },
    async wktest() { const p = await app.notify(); if (p !== 'granted') return app.notifySettings(); const ok = await app.wakeTest(); if (!ok) return toast('It could not be set. Please look at the settings above'); close(); toast('Lock the phone now. It rings in 15 seconds'); },
    async wkoff() { if (await app.wakeOff()) { st.at = 0; close(); H.render(true); toast('No kitchen alarm this time'); } else toast('It is ringing now. Only the kitchen stops it'); },
    async wkallow() { const p = await app.notify(); if (p !== 'granted') app.notifySettings(); await open(); }, wkfull() { app.wakeFull(); },
    async wkset() { const t = await night(); H.render(true); toast(t ? `Kitchen alarm at ${at(t)}` : 'It could not be set. Open the kitchen alarm to see why'); },
    async wkearly() { const t = await night(1); close(); H.render(true); toast(t ? `It rings at ${at(t)}` : 'It could not be set'); },
  } };
};
