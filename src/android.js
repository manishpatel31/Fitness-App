// The Android app (code in android/). Inside it, window.HalfstepApp talks to the phone: steps, sign-in, reminders.
// In a browser that object does not exist, and this file only offers the download.
import * as M from './measure.js';
/** Change this together with Halfstep.apk. test/unit.test.mjs checks that it matches android/app/build.gradle.kts. */
export const APK = { v: '1.5.0', date: '2 Jan 2027', file: 'Halfstep.apk' };
export const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
/** Only days whose number really changed, so an unchanged day never causes a write. */
export const changed = (records, days) => (records || []).filter(r => r && r.type === 'steps' && +r.value > 0 && Math.round(+r.value) !== (((days[r.date] || {}).steps || {}).healthconnect || {}).v);

export default H => {
  const { P, S, I, $, esc, n0, ls, ui, prof, toast, sheet, close, head, render, A } = H, app = window.HalfstepApp || null;
  const st = { state: '', at: 0, busy: false }, url = () => new URL(APK.file, location.href.split(/[?#]/)[0]).href;
  document.addEventListener('click', e => { if (e.target.closest('[data-a=theme]')) setTimeout(() => snap(), 50); });
  const quietDraw = () => { if (!ui.ob && !$('#sheet').open && (ui.tab === 'gear' || ui.tab === 'today')) render(true); };

  // ---------- steps ----------
  async function pull() {
    if (!app || st.busy || !prof() || document.hidden) return; st.busy = true; const was = st.state;
    try { const r = await app.steps(14); st.state = r.state || 'off'; if (st.state === 'on') { st.at = Date.now(); st.none = !(r.records || []).some(x => +x.value > 0); const c = changed(r.records, S.days); if (c.length) await window.Halfstep.importHealth(c); } } catch (e) {}
    st.busy = false; if (st.state !== was) quietDraw();
  }
  const WAIT = { ask: 'Let Halfstep read your steps. It asks for steps only, nothing else.', update: 'Your phone needs the Health Connect app first. It is free, from Google.', off: 'This phone does not have Health Connect, so steps must be typed. Everything else works.' };
  const stepCard = () => st.state === 'on' ? `<div class="row"><span class="ic s">${I('steps', 19)}</span><div class="col grow"><b>Steps come from your phone</b><span class="soft sm">${st.none ? 'Connected, but no steps have arrived yet.' : 'Read each time you open the app.'}</span></div></div>${st.none ? '<div class="soft sm">Walk a little and open Halfstep again. If it stays empty, open your step app, such as Samsung Health, and turn on sharing with Health Connect.</div>' : ''}<button class="txt" data-a="anhealth">Health Connect settings</button>`
    : `<div class="row"><span class="ic s">${I('steps', 19)}</span><div class="col grow"><b>Count steps by itself</b><span class="soft sm">${WAIT[st.state] || 'Checking your phone…'}</span></div></div>${st.state === 'ask' ? '<button class="btn" data-a="anconnect">Connect my steps</button>' : st.state === 'update' ? '<button class="btn" data-a="anstore">Get Health Connect</button>' : ''}`;

  const has = () => app && app.version(), stale = () => app && has() && newer(APK.v, has());
  const phoneLine = () => !app ? 'Get the Android app' : stale() ? `Update ${APK.v} is ready` : st.state === 'on' ? 'Steps come by themselves' : st.state === 'ask' ? 'Connect my steps' : 'Widget, steps, version';
  function phoneCards() {
    return app ? `<section class="card" id="an-card"><h2>Android app</h2>${stepCard()}${widgetRow()}<hr class="hr"><div class="row sp"><span class="soft">App version</span><b>${esc(has() || '…')}</b></div>${stale() ? `<button class="btn" data-a="anupdate">Update to ${APK.v}</button>` : '<div class="soft sm">New Halfstep features arrive by themselves. You rarely need a new app.</div>'}</section>`
      : `<section class="card" id="an-card"><h2>Android app</h2><div class="soft sm">All of Halfstep as a phone app. It counts steps by itself and rings your reminders even when it is closed.</div><button class="btn line" data-a="anget">${I('down', 18)}Get the app</button></section>`;
  }
  function seat() {
    if (!app || ui.date !== P.today()) return null;
    if (stale() && ls.get('apkskip') !== APK.v) return { id: 'apk', at: 76, k: 'the phone app', pic: 'down', t: `Halfstep ${APK.v} is ready`, s: 'A new version of the Android app', b: ['anupdate', 'Update'], alt: [['anskip', 'Skip this one']] };
    return st.state === 'ask' && ls.get('stepskip') !== '1' ? { id: 'link', at: 65, k: 'your steps', pic: 'steps', hue: 't-steps', t: 'Count my steps by itself?', s: 'Your phone can fill them in', b: ['anconnect', 'Connect'], alt: [['anno', 'No, I type them']] } : null;
  }

  // ---------- reminders ring from the phone itself ----------
  let sent = '';
  /** Which reminders are on, and which are already done today, so the phone stays quiet when you have logged. */
  function plan() {
    if (!app || !prof()) return; const d = P.today(), x = S.days[d], after = H.habit && H.habit.cur() && H.habit.cur().when === 'dinner' ? H.habit.cur() : null, paused = P.holdOn(d);
    const list = paused ? [] : Object.keys(M.REMIND).map(id => M.reminder(S.main.reminders, id)).filter(r => r.on).map(r => ({ id: r.id, time: r.time, days: r.days, title: M.REMIND[r.id].title, text: r.id === 'dinner' && after ? `One tap if it was a usual meal. Then your lamp: ${H.habit.does(after)}.` : M.REMIND[r.id].text })), offers = H.rings.flatMap(f => f() || []);
    const one = M.oneRing(list, offers), done = [P.foodOf(x, 'd').length ? 'dinner' : '', P.didWorkout(x) ? 'work' : '', ...offers.filter(o => o.done).map(o => o.id)].filter(Boolean), acts = r => { const a = H.acts && H.acts(r.id); return a ? { ...r, acts: a } : r; };
    // the postman rings only on days without another ring of this kind, unless he was asked to come every day
    const post = app.inbox && H.post && !paused ? H.post(day => one.some(r => r.days.includes(P.toDate(day).getDay()) && !(day === d && done.includes(r.id)))) : null;
    const j = JSON.stringify({ list: [...list, ...one].map(acts), day: d, done, ...(post && post.length ? { post } : {}) }); if (j !== sent) { sent = j; app.reminders(j); }
  }

  /** Android's back button: closes what is open, then goes to Today, then leaves the app. */
  function back() {
    const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d && d.id === 'sheet' && d.classList.contains('page')) { A.shback(); return true; } if (d) { if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); return true; }
    if (ui.ob) { if (ui.ob.edit && !ui.ob.step) { ui.ob = null; render(); return true; } if (ui.ob.step) { A.obback && A.obback(); return true; } return false; }
    if (ui.back()) { render(); return true; } if (ui.tab !== 'today') { ui.tab = 'today'; render(); return true; } return false;
  }
  // ---------- the home-screen widget ----------
  let shown = '', drinking = false;
  /** The colours of the big block on Today, for the widget. */
  const LOOK = { fresh: { card: '#0B3B2A', ink: '#F3FBF6', soft: '#B7D3C5', track: '#1E5742', go: '#C6F25E', goInk: '#12310A' }, violet: { card: '#26125C', ink: '#F8F5FF', soft: '#CBBFEC', track: '#43298A', go: '#FFD34E', goInk: '#3A2700' } };
  function snap(took) {
    if (!app || !app.widget || !prof()) return; const d = P.today(), x = S.days[d] || {}, t = H.targetFor(d), g = H.goals();
    const o = { day: d, hide: !!H.noK(), target: t ? Math.round(t.kcal) : 0, ate: Math.round(P.totals(x).k), water: x.water || 0, waterGoal: H.waterByDoctor() ? 0 : g.water, steps: P.stepsOf(x).v, stepGoal: g.steps, look: LOOK[H.look().theme] }, j = JSON.stringify(o);
    if (j !== shown || took) { shown = j; app.widget(JSON.stringify({ ...o, took: took || {} })); }
  }
  /** Glasses added on the widget while the page was closed. They are saved first, then the phone forgets them. */
  async function drink() {
    if (!app || !app.glasses || drinking || !prof()) return; drinking = true;
    try { const g = await app.glasses(), took = {}; for (const d in g) if (/^\d{4}-\d\d-\d\d$/.test(d) && g[d] > 0) { await H.store.day(d, { water: Math.min(60, ((S.days[d] || {}).water || 0) + g[d]) }); took[d] = g[d]; } snap(took); } catch (e) {} drinking = false;
  }
  const phone = {}; async function ask() { if (app && app.check) try { const n = await app.check(), was = phone.w + phone.bg; phone.w = n.widgets; phone.bg = n.bg; if (phone.w + phone.bg !== was) quietDraw(); } catch (e) {} }
  const widgetRow = () => !app || phone.w === undefined ? '' : `<hr class="hr">${phone.w ? `<div class="row"><span class="ic s">${I('home', 19)}</span><div class="col grow"><b>Home-screen widget is on</b><span class="soft sm">${phone.bg === 'on' ? 'Its steps update by themselves, about every half hour.' : phone.bg === 'ask' && st.state === 'on' ? 'Its steps change only when you open Halfstep.' : 'It shows calories left, water and steps.'}</span></div></div>${phone.bg === 'ask' && st.state === 'on' ? '<button class="btn line" data-a="anback">Let it count steps when closed</button>' : ''}` : `<div class="row"><span class="ic s">${I('home', 19)}</span><div class="col grow"><b>Home-screen widget</b><span class="soft sm">Calories left, steps, and a one-tap glass of water.</span></div></div><button class="btn line" data-a="anplace">Add the widget</button>`}`;

  function open(id) { if (!prof() || ui.ob) return; close(); ui.date = P.today(); if (id === 'food') { ui.tab = 'food'; ui.slot = null; render(); } else if (id === 'today') { ui.tab = 'today'; ui.slot = null; render(); } else if (id === 'post') { ui.tab = 'today'; ui.open('today', 'book'); ui.slot = null; render(); if (H.postOpen) H.postOpen(); } else if (id === 'dinner') A.food({ dataset: { v: 'd' } }); else if (id === 'work') { ui.tab = H.door && H.door.which(S.days[P.today()] || {}) === 'e' ? 'today' : 'work'; ui.slot = null; render(); } else { ui.tab = 'today'; ui.slot = null; render(); scrollTo(0, 0); } }

  if (app) {
    H.store.onChange(why => { if (why === 'wipe') { sent = ''; app.reminders('{"list":[],"done":[]}'); shown = ''; if (app.widget) app.widget('{"clear":true}'); } setTimeout(() => { plan(); if (!drinking) snap(); if (!st.state) pull(); }, 300); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { pull(); plan(); drink(); ask(); } }); setInterval(pull, 120000); setTimeout(() => { pull(); plan(); drink(); ask(); }, 600);
    app.on('open', m => open(m.v)); app.on('hello', quietDraw);
  }

  return {
    phoneCards, phoneLine, now: seat, back,
    actions: {
      async anconnect() { const r = await app.connect(); st.state = r.state || st.state; if (st.state === 'on') { toast('Steps are connected'); await pull(); } else if (r.blocked) sheet(`${head('Allow steps in Health Connect')}<div class="soft">Android will not ask again by itself. Open Health Connect, choose <b>Halfstep</b>, and turn on <b>Steps</b>.</div><button class="btn big" data-a="anhealth">Open Health Connect</button>`); render(true); },
      anhealth() { close(); app.health(); }, anstore() { app.store(); }, anno() { ls.set('stepskip', '1'); render(true); toast('You can connect later in Settings'); },
      async anplace() { const r = await app.place(); if (!r.ok) sheet(`${head('Add the widget by hand')}<ol class="rm-ol"><li>Press and hold an empty place on your home screen.</li><li>Tap <b>Widgets</b> and find <b>Halfstep</b>.</li><li>Drag it to the home screen.</li></ol><button class="btn big" data-a="close">Done</button>`); else setTimeout(ask, 4000); },
      async anback() { const r = await app.background(); await ask(); toast(r.ok ? 'The widget now counts steps by itself' : 'Not allowed. The widget still updates when you open Halfstep.'); },
      anskip() { ls.set('apkskip', APK.v); render(true); }, anupdate() { app.open(url()); toast('Open the file when it has downloaded'); },
      anget() {
        const phone = /Android/i.test(navigator.userAgent);
        sheet(`${head('Halfstep for Android', `Version ${APK.v}, ${APK.date}`)}${phone ? '' : '<div class="note">' + I('shield') + '<div>Open this page on your Android phone, then download it there.</div></div>'}<ol class="rm-ol"><li>Tap <b>Download</b>, then open the file.</li><li>Android says it does not know this app. Allow your browser to install it, once.</li><li>Open Halfstep and sign in with the same Google account. Your data appears.</li><li>Tap <b>Connect</b> to count steps.</li></ol><a class="btn big" id="an-dl" href="${esc(url())}" download="${APK.file}">${I('down', 19)}Download</a><div class="soft sm">It is not from the Play Store, so the warning is normal. The app asks for steps and notifications only. Your AI key stays on each device, so add it again there.</div>`);
      },
    },
  };
};
