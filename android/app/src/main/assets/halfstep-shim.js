// Runs before Halfstep's own scripts, only inside the Android app and only on https://manishpatel31.github.io/Fitness-App/.
// It gives the page window.HalfstepApp and replaces the few browser features an Android WebView does not have.
(function () {
  var N = window.HalfstepNative;
  if (window.HalfstepApp || !N || window.top !== window || location.pathname.indexOf('/Fitness-App/') !== 0) return;
  var calls = {}, seq = 0, on = {}, version = '', silent = false;
  function send(type, data, cb) {
    var m = { type: type }; for (var k in data || {}) m[k] = data[k];
    if (cb) { m.id = 'c' + (++seq); calls[m.id] = cb; }
    N.postMessage(JSON.stringify(m));
  }
  function ask(type, data) { return new Promise(function (ok) { send(type, data, ok); }); }
  function tell(type, m) { (on[type] || []).forEach(function (f) { try { f(m); } catch (e) {} }); }
  N.onmessage = function (e) {
    var m; try { m = JSON.parse(e.data); } catch (x) { return; }
    var f = m.id && calls[m.id]; if (f) { if (!m.keep) delete calls[m.id]; f(m); } else { if (m.type === 'quiet') silent = !!m.v; tell(m.type, m); }
  };
  window.HalfstepApp = {
    version: function () { return version; },
    on: function (type, f) { (on[type] = on[type] || []).push(f); },
    steps: function (days) { return ask('steps', { days: days }); },            // { state: on|ask|update|off, records }
    connect: function () { return ask('connect'); },                            // { state, blocked }
    health: function () { send('health'); }, store: function () { send('store'); },
    reminders: function (json) { send('reminders', { json: json }); },
    notify: function () { return ask('notify').then(function (m) { return m.value; }); }, notifySettings: function () { send('notifySettings'); },
    scan: function () { return ask('scan'); }, widget: function (json) { send('widget', { json: json }); }, glasses: function () { return ask('glasses').then(function (m) { return m.glasses || {}; }); },
    haptic: function (kind) { send('haptic', { kind: kind }); }, quiet: function () { return silent; },   // quiet: the phone is on silent or vibrate
    report: function () { return ask('report'); }, pickReport: function () { send('pickReport'); },   // report: { words: [[text, x, y, w, h, line]], w, h, name } or {}
    readPicture: function (data) { return ask('readPicture', { data: data }); },   // a page of a PDF that is only a photo: { words, w, h } or { error }
    sharedPdf: function (size) {                                                  // the PDF from the share menu, as bytes
      var out = new Uint8Array(size), at = 0;
      return new Promise(function (ok) { (function next() { ask('pdfPart', { at: at }).then(function (m) { if (!m.data) return ok(at === size ? out : null); var s = atob(m.data); for (var i = 0; i < s.length; i++) out[at + i] = s.charCodeAt(i); at += s.length; next(); }); })(); });
    },
    // what was tapped on notifications: [{ id, day, t, data }], kept until inboxDone. 'inbox' tells the open page about a new one
    inbox: function () { return ask('inbox').then(function (m) { return m.list || []; }); }, inboxDone: function (ids) { send('inboxDone', { ids: ids }); },
    listen: function (hint) { return ask('listen', { hint: hint, lang: 'en-IN' }); },   // { text }, { cancel } or { error }
    // the kitchen alarm. plan: { on, up, min, code, what }. state: { at, log, exact, full, notify, volume }
    wakePlan: function (json) { return ask('wakePlan', { json: json }); }, wakeState: function () { return ask('wakeState'); }, wakeNight: function () { return ask('wakeNight').then(function (m) { return +m.at || 0; }); },
    wakeOff: function () { return ask('wakeOff').then(function (m) { return !m.rings; }); }, wakeTest: function () { return ask('wakeTest').then(function (m) { return !!m.ok; }); }, wakeFull: function () { send('wakeFull'); },
    place: function () { return ask('place'); }, background: function () { return ask('background'); },
    check: function () { return ask('check'); }, testRing: function () { return ask('testRing'); }, battery: function () { send('battery'); }, autostart: function () { send('autostart'); },
    signIn: function () { return ask('signIn').then(function (m) { if (m.idToken) return m.idToken; throw new Error(m.error || 'Sign-in did not finish.'); }); },
    signOut: function () { send('signOut'); }, open: function (url) { send('open', { url: url }); }
  };

  // ---------- voice for workouts ----------
  var cur = null;
  window.SpeechSynthesisUtterance = function (t) { this.text = String(t); this.lang = ''; this.rate = 1; };
  var synth = { speaking: false, getVoices: function () { return []; }, cancel: function () { cur = null; send('hush'); },
    speak: function (u) { cur = u; send('say', { text: u.text, lang: u.lang || 'en-IN', rate: u.rate || 1 }); } };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });

  // ---------- keep the screen on during a workout ----------
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: function () {
    send('awake', { on: true }); var l = [], s = { released: false, addEventListener: function (t, f) { l.push(f); }, removeEventListener: function () {},
      release: function () { if (!s.released) { s.released = true; send('awake', { on: false }); l.forEach(function (f) { f(); }); } return Promise.resolve(); } };
    return Promise.resolve(s);
  } } });

  // ---------- copy, and files saved to Downloads ----------
  var copy = function (t) { send('copy', { text: String(t) }); return Promise.resolve(); };
  try { Object.defineProperty(navigator.clipboard, 'writeText', { configurable: true, value: copy }); } catch (e) {}
  var blobs = {}, make = URL.createObjectURL;
  URL.createObjectURL = function (b) { var u = make.call(URL, b); if (b instanceof Blob) blobs[u] = b; return u; };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[download]'), b = a && blobs[a.href]; if (!b) return;
    e.preventDefault(); delete blobs[a.href];
    var r = new FileReader(); r.onload = function () { send('save', { name: a.download, mime: (b.type || 'application/octet-stream').split(';')[0], data: String(r.result).split(',')[1] || '' }); }; r.readAsDataURL(b);
  }, true);

  // ---------- the phone's own bars take the colour of the chosen look ----------
  document.addEventListener('DOMContentLoaded', function () {
    var t = document.querySelector('meta[name=theme-color]'); if (!t) return;
    var paint = function () { send('bar', { color: t.content }); }; new MutationObserver(paint).observe(t, { attributes: true }); paint();
  });

  send('hello', {}, function (m) { version = m.version || ''; tell('hello', m); if (m.open) setTimeout(function () { tell('open', { v: m.open }); }, 1200); });
})();
