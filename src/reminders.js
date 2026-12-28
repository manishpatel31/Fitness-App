// Optional reminders. A closed web app cannot ring, so they go to the phone's calendar. While Halfstep is open it can also say it itself.
import * as M from './measure.js';

export default H => {
  const { P, store, S, I, $, esc, ls, ui, day, isToday, prof, toast, sheet, close, head, download, render, A } = H;
  const IDS = ['dinner', 'work'], get = id => M.reminder(S.main.reminders, id), keep = r => store.main({ ['reminders.' + r.id]: { on: r.on, time: r.time, days: r.days, t: r.t, cal: r.cal } });
  const app = window.HalfstepApp || null, link = () => /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const canAsk = () => 'Notification' in window, allowed = () => canAsk() && Notification.permission === 'granted' && ls.get('alerts') === '1';
  const when = r => `${M.clock(r.time)}, ${M.dayText(r.days)}`;
  const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];

  function settings() {
    return `<section class="card" id="rm-card"><h2>Reminders</h2>${IDS.map(id => { const r = get(id), n = M.REMIND[id].n; return `<div class="row"><button class="rm-name" data-a="rmedit" data-v="${id}"><span class="ic s">${I(id === 'work' ? 'work' : 'bell', 19)}</span><span class="col"><b>${n}</b><span class="soft sm">${r.on ? when(r) : 'Off'}</span></span></button><button class="rm-sw" role="switch" aria-checked="${r.on}" aria-label="${n} reminder" data-a="rmflip" data-v="${id}"><i></i></button></div>`; }).join('')}
    <div class="soft sm">Both are optional. ${app ? 'Your phone rings them, even when Halfstep is closed, and stays quiet if you have already logged.' : 'Your calendar app does the ringing, so it works when Halfstep is closed.'}</div>
    ${!app && IDS.some(id => get(id).on) ? `<hr class="hr"><div class="row"><div class="col grow"><b>Also tell me while Halfstep is open</b><span class="soft sm">${!canAsk() ? 'You will see a small message inside the app.' : Notification.permission === 'denied' ? 'Alerts are blocked for this site on this device. You will still see a small message inside the app. To allow alerts, open the site settings in your browser.' : 'An alert on this device, if the app is open in the background.'}</span></div>${canAsk() && Notification.permission !== 'denied' ? `<button class="rm-sw" role="switch" aria-checked="${allowed()}" aria-label="Alerts on this device" data-a="rmalert"><i></i></button>` : ''}</div>` : ''}</section>`;
  }
  function editSheet(id) {
    const r = get(id), n = M.REMIND[id].n;
    sheet(`${head(n + ' reminder', id === 'work' ? 'Pick days you can really keep. Three is plenty.' : 'About the time you finish eating works well.')}<label class="f">Time<input class="in" type="time" id="rm-time" value="${r.time}" min="03:00" max="23:59"></label><div class="col" style="gap:8px"><span class="soft sm b">Days</span><div class="rm-days" role="group" aria-label="Days">${DAYS.map(([d, t]) => `<button class="chip" data-a="rmday" data-v="${d}" aria-pressed="${r.days.includes(d)}">${t}</button>`).join('')}</div></div>
    ${r.cal ? '<div class="soft sm">You added this to your calendar before. If you change it, delete the old event there so it does not ring twice.</div>' : ''}<div class="err" id="rm-e" role="alert"></div><button class="btn big" data-a="rmsave" data-v="${id}">${r.on ? 'Save' : 'Turn on'}</button>`);
  }
  function calSheet(id) {
    const r = get(id);
    sheet(`${head('Now make it ring', M.REMIND[id].n + ', ' + when(r))}<a class="btn big" id="rm-g" target="_blank" rel="noopener" data-a="rmadded" data-v="${id}" href="${esc(M.calendarUrl(r, link()))}">${I('bell', 19)}Add to Google Calendar</a><div class="soft sm">Google Calendar opens with everything filled in. Tap <b>Save</b> there. It uses your usual calendar alert, often 30 minutes before. To ring on time, change the alert to “At time of event” before you save.</div>
    <button class="btn line" data-a="rmfile" data-v="${id}">${I('down', 18)}Calendar file instead (.ics)</button><div class="soft sm">For iPhone, Outlook and other calendars. The alert on time is already inside. If you change the time later, open the new file and it replaces the old event in most calendars.</div>
    <button class="txt" data-a="close">Skip, only remind me inside the app</button>`);
  }
  const offSheet = r => sheet(`${head(M.REMIND[r.id].n + ' reminder is off')}<div class="soft">Halfstep will not mention it any more.${r.cal ? '' : ' If you added it to a calendar, delete it there too:'}</div>${r.cal ? '<div class="soft">Your calendar still has the event. Halfstep cannot remove it, so please do this once:</div>' : ''}<ol class="rm-ol"><li>Open your calendar app and tap “${esc(M.REMIND[r.id].title)}”.</li><li>Tap delete.</li><li>Choose <b>All events</b>.</li></ol><button class="btn big" data-a="close">Done</button>`);

  const calOff = r => sheet(`${head('One small clean-up')}<div class="soft">You added this to your calendar before. Your phone app rings it now, so delete the calendar event, or it rings twice.</div><ol class="rm-ol"><li>Open your calendar app and tap “${esc(M.REMIND[r.id].title)}”.</li><li>Tap delete, then <b>All events</b>.</li></ol><button class="btn big" data-a="rmcalgone" data-v="${r.id}">Done</button>`);

  // ---------- while the app is open ----------
  const said = r => ls.get('said.' + r.id) === P.today();
  let shown = '';
  async function tick() {
    if (!prof() || ui.ob) return; const now = new Date(), d = S.days[P.today()], due = IDS.map(get).filter(r => M.due(r, d, now)), key = P.today() + due.map(r => r.id);
    if (key !== shown) { shown = key; if (ui.tab === 'today' && !$('#sheet').open) render(true); }
    for (const r of due) {
      if (said(r)) continue; const x = M.REMIND[r.id];
      if (document.hidden) {
        if (!allowed()) continue; ls.set('said.' + r.id, P.today());
        try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(), o = { body: x.text, tag: 'halfstep-' + r.id, icon: 'icon-192.png' }; if (reg) await reg.showNotification(x.title, o); else new Notification(x.title, o); } catch (e) {}
      } else if (!$('#sheet').open) { ls.set('said.' + r.id, P.today()); toast(r.id === 'dinner' ? 'Dinner is not logged yet' : 'Time for a small workout?', r.id === 'dinner' ? 'Log it' : 'Open', () => { ui.date = P.today(); r.id === 'dinner' ? A.food({ dataset: { v: 'd' } }) : A.workout({ dataset: {} }); }); break; }
    }
  }
  setInterval(tick, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(tick, 800); }); setTimeout(tick, 2500);

  return {
    settings,
    today(d) { return isToday() && M.due(get('dinner'), d) ? `<div class="rm-soft row"><span class="grow">Dinner is not logged yet. A guess is fine.</span><button class="txt" data-a="food" data-v="d">Log dinner</button></div>` : ''; },
    actions: {
      rmedit(b) { editSheet(b.dataset.v); },
      rmflip(b) { const r = get(b.dataset.v); if (!r.on) return editSheet(r.id); keep({ ...r, on: false, cal: 0, t: Date.now() }); if (app && !r.cal) toast('Reminder is off'); else offSheet(r); },
      rmday(b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); },
      async rmsave(b) {
        const r = get(b.dataset.v), time = $('#rm-time').value.slice(0, 5), days = [...document.querySelectorAll('.rm-days [aria-pressed=true]')].map(x => +x.dataset.v), e = $('#rm-e');
        if (!M.goodTime(time)) { e.textContent = 'Please pick a time from 3:00 am to 11:59 pm.'; return; } if (!days.length) { e.textContent = 'Pick at least one day.'; return; }
        const same = r.on && r.cal && r.time === time && r.days.join() === M.reminder({ [r.id]: { days } }, r.id).days.join(); if (same) return close();
        const past = r.on && r.cal; keep({ ...r, on: true, time, days, cal: past ? r.cal : 0, t: Date.now() }); if (app) { close(); const p = await app.notify(); toast(p === 'granted' ? 'Your phone will remind you' : 'Allow notifications for Halfstep in Android settings', p === 'granted' ? '' : 'Open', () => app.notifySettings()); if (past) calOff(r); return; } calSheet(r.id); if (past) toast('Remember to delete the old event');
      },
      rmcalgone(b) { keep({ ...get(b.dataset.v), cal: 0 }); close(); },
      rmadded(b) { const r = get(b.dataset.v); keep({ ...r, cal: Date.now() }); },
      rmfile(b) { const r = get(b.dataset.v); download(`halfstep-${r.id === 'work' ? 'workout' : 'dinner'}.ics`, M.ics([r], link()), 'text/calendar'); keep({ ...r, cal: Date.now() }); toast('Open the file to add it'); },
      async rmalert() {
        if (allowed()) { ls.set('alerts', null); return render(true); } let p = Notification.permission; if (p !== 'granted') p = await Notification.requestPermission();
        if (p === 'granted') { ls.set('alerts', '1'); toast('Alerts are on for this device'); } else toast('No problem. You will see it inside the app.'); render(true);
      },
    },
  };
};
