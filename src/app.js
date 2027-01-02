import * as P from './plan.js';
import * as store from './store.js'; import * as vale from './vale.js';
import { FOODS, GROUPS, STARTERS, byId, search, safeK, PIECE } from './foods.js';
import { buildPrompt, parseAnswer, giveCodes } from './notebook.js';
import { I } from './icons.js';
import { FIREBASE_CONFIG } from './config.js';
import workouts from './workouts.js'; import story from './story.js';
import coach from './coach.js';
import progress from './progress.js';
import reminders from './reminders.js'; import road from './road.js'; import orders from './orders.js'; import machine from './machine.js'; import doctor from './doctor.js'; import { MORE, listed } from './menu.js'; import press from './press.js'; import barcode from './barcode.js'; import * as Sc from './scene.js'; import { pic, foodPic, picOf, ownDish, cleanPic, DISHES } from './pics.js'; import { hold, settle, fly, again, start as startMotion } from './motion.js'; import { feel, buzz } from './feel.js'; import { segs } from './liquid.js'; import { paint } from './morph.js'; import { look as lookWins, reached } from './cheer.js'; import play from './play.js'; import { picUrl } from './pics.js';
import safe from './safe.js'; import back from './back.js'; import habit from './habit.js'; import nights from './nights.js'; import smart from './smart.js'; import plus from './plus.js'; import phoneIn from './phone.js'; import wake from './wake.js'; import fresh from './fresh.js'; import rungs from './rungs.js'; import { inKatori } from './plates.js'; import android from './android.js'; import scale from './scale.js'; import labs from './labs.js'; import rooms from './rooms.js'; import { MAIN, nameOf, track } from './map.js';
const { S, DEL } = store;

// ---------- helpers ----------
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = n => Math.round(n).toLocaleString('en-IN'), n1 = n => (Math.round(n * 10) / 10).toFixed(1);
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const qty = q => { const w = Math.floor(q), f = q - w; return f === 0.5 ? (w || '') + '½' : String(Math.round(q * 100) / 100); };
const ls = { get: k => { try { return localStorage.getItem('halfstep.' + k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem('halfstep.' + k) : localStorage.setItem('halfstep.' + k, v); } catch (e) {} } };
const SLOT = { b: 'Breakfast', l: 'Lunch', s: 'Snack', d: 'Dinner' };
const DF = [{ weekday: 'short', day: 'numeric', month: 'short' }, { weekday: 'long', day: 'numeric', month: 'long' }].map(o => new Intl.DateTimeFormat('en-IN', o)), dateText = new Map();
const niceDate = (d, long) => { const k = d + (long ? 'L' : ''); if (!dateText.has(k)) dateText.set(k, DF[long ? 1 : 0].format(P.toDate(d))); return dateText.get(k); };

/** Where he is (ui.tab, ui.room) and what he is looking at. Setting ui.tab opens that page; the way back is kept in map.js. */
const ui = track({ date: P.today(), slot: null, q: '', group: 'usual', ob: null, sync: { state: 'none' } }), phone = matchMedia('(max-width:899px)');
phone.addEventListener('change', () => prof() && render(true));
const isToday = () => ui.date === P.today();
const day = () => S.days[ui.date] || {};
const prof = () => S.main.profile || null;
const goals = () => Object.assign({ water: 8, steps: 5000 }, S.main.goals);
const noK = () => (prof() && (prof().cond || []).includes('eating')) || false;
const waterByDoctor = () => prof() && P.WATER_DOCTOR.some(c => (prof().cond || []).includes(c));
const target = () => { const p = prof(); if (!p) return null; return P.plan(p, P.currentKg(S.days, p.startKg), { tooFast: P.tooFast(S.days, P.today()), hold: P.holdOn(P.today()), bf: H.bf ? H.bf() : 1 }); };
P.useHolds(() => S.main.holds);
/** A past day keeps the target it had. */
const targetFor = d => { const t = target(), old = (S.days[d] || {}).tgt; return old && d !== P.today() && t ? { ...t, ...old } : t; };
const nowSlot = () => { const h = new Date().getHours(); return h >= 3 && h < 11 ? 'b' : h < 16 && h >= 11 ? 'l' : h < 19 && h >= 16 ? 's' : 'd'; };
const slot = () => { if (ui.slot) return ui.slot; const s = nowSlot(); if (!isToday()) return ['b', 'l', 'd'].find(m => !P.foodOf(day(), m).length) || 'd'; return s; };

/** Every edit goes through here, so each day also remembers its own target. */
function save(fields, d = ui.date) {
  const t = target();
  if (t && d === P.today() && (!S.days[d] || !S.days[d].tgt || S.days[d].tgt.kcal !== t.kcal)) fields = { ...fields, tgt: { kcal: t.kcal, lo: t.lo, hi: t.hi, protein: t.protein } };
  return store.day(d, fields);
}

// ---------- look ----------
const FONTS = 'Outfit:wght@500;600;700;800&family=Work+Sans:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500';
const look = () => ({ theme: /violet|indigo/.test(ls.get('theme')) ? 'violet' : 'fresh', mode: ls.get('mode') || 'auto' });
/** Colours the phone's own top bar: the scene's colour while a picture is under it. Android app 1.0.0 always draws white icons there, so it keeps a dark bar. */
let sceneTop = '';
function tint(c = sceneTop) { sceneTop = c; const app = window.HalfstepApp, v = app && !app.check ? '' : c, m = $('meta[name=theme-color]'), x = v || getComputedStyle(document.body).getPropertyValue(app && !app.check ? '--hero' : '--bg').trim(); if (m.content !== x) m.content = x; }
function paintLook() {
  const { theme, mode } = look(), dark = mode === 'dark' || (mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  ['fresh', 'violet'].forEach(c => document.body.classList.toggle('theme-' + c, c === theme)); document.body.classList.toggle('dark', dark);
  tint();
  if (!$('#fonts')) { const l = document.createElement('link'); l.id = 'fonts'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + FONTS + '&display=swap'; document.head.appendChild(l); }
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintLook);

// ---------- toast, sheet, confetti ----------
let toastT = 0;
function toast(msg, label, fn) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>` + (label ? `<button type="button">${esc(label)}</button>` : '');
  if (label) t.querySelector('button').onclick = () => { t.classList.remove('on'); fn(); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), label ? 5500 : 2600);
}
/** What opens over the page. Behind a row with an arrow it is a whole page on the phone, with a way back: hand is set by such a tap. */
let hand = false, under = [];
function sheet(html) {
  const d = $('#sheet'), h2 = n => { const h = n && n.querySelector('h2'); return h ? h.textContent : ''; }, t = document.createElement('template'); t.innerHTML = html; const now = h2(t.content); let top = !d.open;
  if (!d.open) { under = []; d.classList.toggle('page', hand && phone.matches); }
  else if (d.classList.contains('page')) { const old = d.querySelector('.sheet'), was = h2(old), i = under.findIndex(x => x.t === now); if (i >= 0) { under.length = i; top = true; } else if (now !== was) { under.push({ n: old, t: was, y: d.scrollTop }); old.remove(); top = true; } }
  d.innerHTML = `<div class="sheet"><i class="grab" aria-hidden="true"></i>${d.classList.contains('page') ? `<div class="sh-b"><button class="icb" data-a="shback" aria-label="Back">${I('back', 24)}</button></div>` : ''}${html}</div>`; if (!d.open) { d.style.transform = ''; d.showModal(); } if (top) d.scrollTop = 0;
  segs(d); const f = d.querySelector('[data-focus]'); if (f && matchMedia('(min-width:900px)').matches) f.focus(); return d;
}
const close = () => { const d = $('#sheet'); under = []; if (d.open) d.close(); };
const head = (t, s) => `<div class="row sp"><div class="col"><h2>${t}</h2>${s ? `<div class="soft sm">${s}</div>` : ''}</div><button class="icb" data-a="close" aria-label="Close">${I('x', 22)}</button></div>`;
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.id = 'confetti'; document.body.appendChild(c); const w = c.width = innerWidth, h = c.height = innerHeight, g = c.getContext('2d'), cs = getComputedStyle(document.body);
  const col = ['--go', '--gold', '--steps-m', '--pop'].map(v => cs.getPropertyValue(v)), bits = Array.from({ length: 80 }, () => ({ x: w / 2 + (Math.random() - .5) * 80, y: h * .5, vx: (Math.random() - .5) * 13, vy: -Math.random() * 14 - 5, a: Math.random() * 6, s: 6 + Math.random() * 6, c: col[Math.floor(Math.random() * 4)] }));
  let t = 0; (function f() { g.clearRect(0, 0, w, h); bits.forEach(b => { b.x += b.vx; b.y += b.vy; b.vy += .42; b.a += .2; g.save(); g.globalAlpha = Math.min(1, (88 - t) / 30); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore(); }); if (++t < 88) requestAnimationFrame(f); else c.remove(); })();
}

// ---------- food data ----------
const mine = () => Object.entries(S.main.foods || {}).filter(e => e[1]).map(([id, f]) => ({ id, ...f, g: 'mine', al: f.al || '' }));
ownDish(id => (S.main.foods || {})[id]);
/** The dish list in his own katori. Built anew only when the katori changes. */
let inK = { ml: 0, l: FOODS, by: byId }; const katoried = () => { const ml = (S.main.kit || {}).kat || 0; if (ml !== inK.ml) { const l = FOODS.map(f => inKatori(f, ml)); inK = { ml, l, by: Object.fromEntries(l.map(f => [f.id, f])) }; } return inK; };
const allFoods = () => [...mine(), ...katoried().l];
const foodById = id => katoried().by[id] || listed(id) || mine().find(f => f.id === id);
/** A dish from an old plate, with the numbers of his katori today. */
const nowK = i => { const f = inK.ml && i.id && katoried().by[i.id]; return f && f !== byId[i.id] ? { ...i, k: f.k, p: f.p, u: f.u } : i; };
const diet = () => (prof() && prof().diet) || 'n';
const OIL = { less: 0.88, normal: 1, more: 1.2 };
const oilOf = (d, m) => ((d.oil || {})[m]) || 'normal';
const entry = (f, q, m, d = day()) => { const e = { m, n: f.n, u: f.u, q, k: f.k, p: f.p, fid: f.id, t: Date.now(), src: f.g === 'mine' ? 'mine' : 'list' }; if (f.pic) e.pic = f.pic; if (f.oil) { e.k0 = f.k; e.k = Math.round(f.k * OIL[oilOf(d, m)]); } return e; };
const stepBy = u => PIECE.test(u) ? 1 : 0.5;
const plateText = its => its.map(i => i.n + (i.q === 1 ? '' : ' ×' + qty(i.q))).join(', ');
/** Usual meals for a slot: yours first (most used), then the last plates you logged there, then starters. */
function usuals(m, max = 3) {
  const own = Object.entries(S.main.usuals || {}).filter(([, u]) => u && u.m === m).sort((a, b) => (b[1].uses || 0) - (a[1].uses || 0)).map(([id, u]) => ({ id: 'u:' + id, n: u.n, items: u.items.map(nowK) }));
  const seen = new Set(own.map(u => plateKey(u.items))), past = [];
  for (let i = 1; i <= 21 && past.length < 3; i++) {
    const its = P.foodOf(S.days[P.addDays(ui.date, -i)], m).filter(f => f.src !== 'quick'); if (!its.length) continue;
    const items = its.map(f => ({ id: f.fid, n: f.n, u: f.u, q: f.q, k: f.k0 || f.k, p: f.p, oil: !!f.k0 })).map(nowK), key = plateKey(items); if (seen.has(key)) continue;
    seen.add(key); past.push({ id: 'p:' + P.addDays(ui.date, -i), n: plateText(items), items, last: i === 1 });
  }
  const yes = diet() === 'v' ? 'v' : diet() === 'e' ? 've' : 'ven', hidden = S.main.seen || {};
  const st = STARTERS.filter(s => s.m === m && yes.includes(s.diet) && !hidden[s.id]).map(s => ({ id: 's:' + s.id, n: s.n, items: s.items.map(i => ({ id: i.id, q: i.q, n: byId[i.id].n, u: byId[i.id].u, k: byId[i.id].k, p: byId[i.id].p, oil: byId[i.id].oil })).map(nowK) }));
  return [...own, ...past, ...(own.length + past.length >= 4 ? [] : st)].slice(0, max);
}
const plateKey = its => its.map(i => i.n + i.q).sort().join('|');
const sumK = its => its.reduce((a, i) => a + i.k * i.q, 0);

// ---------- shell ----------
// Each feature file gets the helper object H and returns any of: tab {id,label,view}, rooms, actions, now(day),
// after(view), and named parts and overrides (scaleLine, checkin, searchFoot). See src/features.md.
let F = [];
/** One broken part must never take the whole page with it: it is left out, and the rest works. */
const guard = (f, or = '') => { try { return f(); } catch (e) { console.error('Halfstep part', e); ls.set('oops', `${P.today()} ${String(e && e.message).slice(0, 160)}`); return typeof or === 'function' ? or() : or; } };
const resting = () => `<section class="card" id="resting"><div class="row"><span class="ic">${I('shield', 22)}</span><div class="col grow"><h2>This part is resting</h2><span class="soft sm">Something in it did not work just now. The rest is fine, and your data is safe.</span></div></div><button class="btn line" data-a="reload">Try again</button></section>`;
const part = (name, ...a) => F.filter(f => f[name]).map(f => guard(() => f[name](...a))).join(''), over = (name, own, ...a) => { const f = F.find(f => f[name]); return f ? guard(() => f[name](...a), own) : own(); };
const all = (name, ...a) => F.filter(f => f[name]).map(f => guard(() => f[name](...a), null)).flat().filter(Boolean);
const SYNC = { none: ['off', 'On this device'], out: ['off', 'Not signed in'], ok: ['cloud', 'Saved'], saving: ['cloud', 'Saving'], offline: ['off', 'Offline'], error: ['off', 'Sync problem'] };
const bars = {}, put = (q, h) => { if (bars[q] !== h) { bars[q] = h; $(q).innerHTML = h; } };
const unsaved = () => store.saveState.memory() || store.saveState.failed;
function shell() {
  const [ic, tx] = unsaved() ? ['off', 'Not saving'] : navigator.onLine === false && ui.sync.state !== 'none' ? SYNC.offline : SYNC[ui.sync.state] || SYNC.none, s = `<button class="sync" data-a="go" data-v="data">${I(ic, 17)}<span>${tx}</span></button>`, on = ui.tab === 'body' ? 'prog' : ui.tab, set = document.body.classList.contains('setup');
  put('#top', set ? '<div class="brand"><i>Half</i>step</div>' : H.bar(unsaved() || ui.sync.state === 'error' ? s : '')); document.title = set ? 'Halfstep' : (ui.room ? nameOf(ui.room) : MAIN[ui.tab] || nameOf(ui.tab)) + ' – Halfstep';
  put('#nav', `<div class="brand"><i>Half</i>step</div><i class="pill"></i>` + [...Object.entries(MAIN), ['coach', 'Coach'], ['gear', 'Settings']].map(([id, n]) => `<button data-a="tab" data-v="${id}"${id === 'gear' ? ' class="navgear"' : id === 'coach' ? ' class="wide"' : ''}${on === id ? ' aria-current="page"' : ''}>${I(id === 'prog' ? 'body' : id, 21) + n}</button>${id === 'food' ? `<button class="plusb" data-a="plus" aria-label="Add">${I('plus', 26, 2.4)}<span class="only-pc">Add</span></button>` : ''}`).join('') + s);
}
/** Right after the next picture on screen: the top of a page shows first, long lists and charts follow. */
const soon = f => requestAnimationFrame(() => setTimeout(f));
let drawn = '', inT = 0, scene = null;   // scene: the next place of the long walk, far away behind the hills
/** The page he is on: a page of the menu, or the one behind a row. Every feature can bring pages of its own (rooms). */
const pageOf = () => ui.room ? (F.map(f => f.rooms && f.rooms[ui.room]).find(Boolean) || ROOMS[ui.room] || H.today) : ({ today: H.today, food: vFood, gear: vSet })[ui.tab] || (F.find(f => f.tab && f.tab.id === ui.tab) || { tab: { view: H.today } }).tab.view;
function render(keep) {
  const y = scrollY, setup = !prof() || !!ui.ob; document.body.classList.toggle('setup', setup); document.body.classList.toggle('nok', noK());
  const a = document.activeElement, typing = a && a.id && a.closest('#view') && /INPUT|TEXTAREA/.test(a.tagName) ? { id: a.id, v: a.value, s: a.selectionStart } : null;
  hold(); shell(); const was = drawn, page = setup ? 'setup' + (ui.ob ? ui.ob.step : 0) : ui.room ? 'r:' + ui.room : ui.tab, ord = Object.keys(MAIN), a0 = ord.indexOf(drawn), a1 = ord.indexOf(page); ui.entered = page !== drawn;
  if (ui.entered) { $('#view').style.setProperty('--dx', a0 >= 0 && a1 >= 0 ? Math.sign(a1 - a0) : ui.dir || 0); $('#view').classList.add('go-in'); clearTimeout(inT); inT = setTimeout(() => $('#view').classList.remove('go-in'), 900); } drawn = page; Sc.again(); if (ui.entered) vale.leave();
  document.body.dataset.page = setup ? 'setup' : ui.room || ui.tab; paint($('#view'), setup ? vSetup() : guard(pageOf(), () => `<div class="stack">${resting()}</div>`), keep && !setup && !ui.entered);
  if (typing) { const e = document.getElementById(typing.id); if (e) { e.value = typing.v; e.focus(); try { e.setSelectionRange(typing.s, typing.s); } catch (x) {} } }
  if (ui.tab === 'food' && !setup) { if (ui.entered) soon(() => ui.tab === 'food' && paintFound()); else paintFound(); } F.forEach(f => f.after && !setup && guard(() => f.after(ui.tab))); scrollTo(0, keep ? y : ui.y || 0); ui.y = 0;
  if (!setup) guard(() => { if (!scene || ui.entered) scene = over('roadScene', () => ({}), S.days[P.today()] || {}); vale.arrive(ui.tab, page !== was && !!was && !was.startsWith('setup'), { h: clock(), dark: dark(), days: Object.keys(S.days).length, place: scene.place || '', near: scene.near || 0 }); }); settle(page + ui.date, page !== was);
}
let queued = false;
store.onChange(why => { if (why === 'queued') { cloud && cloud.push(); return; } if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (ui.ob && (why === 'wipe' || (!ui.ob.edit && prof()))) ui.ob = null; if (!ui.ob) { render(true); celebrate(); goalsMet(); } }); });

// ---------- pieces of Today that other pages use too: the page itself is in rooms.js ----------
const ring = (s, w, part, inner) => { const r = (s - w) / 2, c = 2 * Math.PI * r; return `<div class="ring" style="width:${s}px;height:${s}px"><svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" stroke-width="${w}"/><circle class="f" cx="${s / 2}" cy="${s / 2}" r="${r}" stroke-width="${w}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.max(0.001, Math.min(1, part)))}" transform="rotate(-90 ${s / 2} ${s / 2})"/></svg><div>${inner}</div></div>`; };
const some = (its, n = 2, w = 34) => `<span class="pile">${[...new Map(its.map(f => [picOf(f), f])).values()].slice(0, n).map(f => foodPic(f, w)).join('')}</span>`;
function planNotes(t) {
  const p = prof(), out = [], has = k => (S.main.seen || {})[k];
  if (t.why === 'doctor') out.push(`<div class="note">${I('shield')}<div class="grow">You told me about a health condition. Until your doctor says a gentle calorie cut is fine, your target keeps your weight steady.<br><button class="txt" style="color:inherit;text-decoration:underline" data-a="doctorok">My doctor said yes</button></div></div>`);
  if (t.why === 'goal' && P.weights(S.days).length) out.push(`<div class="note">${I('star')}<div>You reached your goal weight. Your target now keeps you there. It will not go lower.</div></div>`);
  if (t.why === 'under') out.push(`<div class="note">${I('shield')}<div>Your weight is below the healthy range for your height. Please talk to a doctor. This app will not set a loss target.</div></div>`);
  if (P.tooFast(S.days, P.today())) out.push(`<div class="note">${I('shield')}<div>You are losing weight faster than is comfortable, so your target went up a little. If you did not expect this, see a doctor.</div></div>`);
  return out.join('');
}
const dark = () => document.body.classList.contains('dark');
const clock = () => new Date().getHours() + new Date().getMinutes() / 60;
/** The top of a page: its title over the valley. back: the things that stand there, the sky and the hills come from vale.js. */
const stage = (back, inner, cls = '') => { const c = Sc.sky(clock(), dark()); return `<header class="stage ${cls}" data-top="${c[0]}" style="--sky:${c[0]};--on:${c[7]}">${back}<div class="stage-in">${inner}</div></header>`; };
// ---------- Food ----------
let tray = {}, listEdit = false;
const itsOf = (d, m) => Object.entries(d.food || {}).filter(([, f]) => f && f.m === m).sort((a, b) => a[1].t - b[1].t), sumIts = its => its.reduce((a, [, f]) => a + P.kcalOf(f), 0), things = n => `${n} ${n === 1 ? 'thing' : 'things'}`;
const mealSeg = m => `<div class="seg" role="group" aria-label="Meal">${P.MEALS.map(x => `<button data-a="slot" data-v="${x}" aria-pressed="${x === m}">${SLOT[x]}</button>`).join('')}</div>`;
const stepper = (id, f) => `<div class="step"><button data-a="less" data-id="${id}" aria-label="Less ${esc(f.n)}">${I(f.q <= stepBy(f.u) ? 'trash' : 'minus', 18)}</button><button class="q" data-n="q${id}" data-a="qty" data-id="${id}" aria-label="Quantity of ${esc(f.n)}: ${f.q}">${qty(f.q)}</button><button data-a="more" data-id="${id}" aria-label="More ${esc(f.n)}">${I('plus', 18)}</button></div>`;
/** What is left today and what this meal holds. A dish you add flies to the small pile at the right. */
function foodStage(m, its, d) {
  const hint = { b: ['paratha', 'chai', 'banana'], l: ['roti', 'dal', 'rice'], s: ['samosa', 'chai', 'apple'], d: ['roti', 'dal', 'salad'] }[m], got = [...new Set(its.map(x => picOf(x[1])))], t = targetFor(ui.date), sum = P.totals(d).k, left = t.kcal - sum, when = isToday() ? 'today' : 'that day', tap = got.length && phone.matches;   // the pile opens the meal, also while he is still searching
  return stage('<i></i>', `<div class="fd-h"><div class="col grow"><b class="sc-b">${noK() ? `${['b', 'l', 'd'].filter(x => P.foodOf(d, x).length).length} of 3 meals ${when}` : left >= 0 ? `<span data-n="left">${n0(left)}</span> left ${when}` : `<span data-n="left">${n0(sum)}</span> eaten ${when}`}</b><span>${SLOT[m]}: ${its.length ? `${things(its.length)}<span class="kc">, ${n0(sumIts(its))} kcal</span>` : 'nothing yet'}</span></div>${tap ? `<button class="float" data-a="go" data-v="meal" aria-label="This meal: change or remove">` : `<div class="float${got.length ? '' : ' hint'}" aria-hidden="true">`}${(got.length ? got.slice(-3) : hint).map(p => `<span>${pic(p, 46)}</span>`).join('')}</${tap ? 'button' : 'div'}></div>${mealSeg(m)}`, 'low meal');
}
/** What is in this meal, with plus and minus. Its own page on a phone, beside the search on a PC. */
function plate(d, m) {
  const its = itsOf(d, m), oil = its.some(([, f]) => f.k0), fresh = tray.k === ui.date + m ? tray.ids : Object.fromEntries(its.map(x => [x[0], 1])); tray = { k: ui.date + m, ids: Object.fromEntries(its.map(x => [x[0], 1])) };
  return `<section class="card" id="plate" style="gap:0"><div class="row sp" style="margin-bottom:8px"><h2>${isToday() ? 'Today’s' : niceDate(ui.date)} ${SLOT[m].toLowerCase()}</h2><b class="kc"><span data-n="plate">${n0(sumIts(its))}</span> kcal</b></div>
  ${its.length ? its.map(([id, f]) => `<div class="item${fresh[id] ? '' : ' pop'}">${foodPic(f, 48)}<div class="col grow"><b>${esc(f.n)}</b><span class="soft sm">${f.guess ? 'A guess: ' : ''}${esc(f.u)}<span class="kc">, ${n0(f.k)} kcal</span></span></div>${stepper(id, f)}</div>`).join('') : `<div class="soft" style="padding:4px 0 2px">Nothing yet. What you tap with a plus lands here, and saves by itself.</div>`}
  ${oil ? `<div class="col" style="gap:6px;padding-top:12px;border-top:1px dashed var(--rule)"><span class="soft sm">Oil in this meal</span><div class="seg">${[['less', 'Less'], ['normal', 'Normal'], ['more', 'More']].map(([v, n]) => `<button data-a="oil" data-v="${v}" aria-pressed="${oilOf(d, m) === v}">${n}</button>`).join('')}</div></div>` : ''}
  ${its.length ? `<div class="row" style="padding-top:12px"><button class="btn line grow" data-a="keep">Save as one tap</button>${isToday() ? '' : '<button class="btn grow" data-a="backday">Done</button>'}</div>` : ''}</section>`;
}
const pastRow = () => isToday() ? '' : `<div class="row sp wrap past-b"><b>Editing ${niceDate(ui.date, true)}</b><button class="btn tint" data-a="backtoday">Back to today</button></div>`;
const findBox = () => `<label class="find">${I('search')}<input id="q" type="search" autocomplete="off" placeholder="Search, or: 2 roti, 1 dal" value="${esc(ui.q)}" aria-label="Search food, or write what you had">${H.listen ? `<button class="icb" data-a="qmic" aria-label="Say it">${I('mic', 21)}</button>` : ''}<button class="icb" data-a="pkscan" aria-label="Scan a packet barcode">${I('barcode', 22)}</button></label>`;
function vFood() {
  const d = day(), m = slot(), its = itsOf(d, m), list = usuals(m, 99), us = list.slice(0, ui.allUsual === m ? 99 : 5), own = u => !/^p:/.test(u.id);
  const usual = `<section class="card grp" id="usual"><div class="row sp grp-t"><h2>One tap</h2>${us.some(own) ? `<button class="txt" data-a="listedit" aria-pressed="${listEdit}">${listEdit ? 'Done' : 'Edit this list'}</button>` : ''}</div>${us.map(u => `<div class="us-r"><button class="dr tall" data-a="usual" data-id="${esc(u.id)}" data-m="${m}">${some(u.items.map(x => ({ ...x, fid: x.id })), 2, 42)}<span class="col grow"><b>${esc(u.n)}</b><span class="soft sm">${u.last ? 'Same as yesterday' : /^u:/.test(u.id) ? 'Your usual' : own(u) ? 'A usual plate here' : 'You had it before'}<span class="kc">, ${n0(sumK(u.items))} kcal</span></span></span>${listEdit ? '' : `<span class="plus">${I('plus', 18, 2.4)}</span>`}</button>${listEdit && own(u) ? `<button class="icb soft" data-a="unusual" data-id="${esc(u.id)}" aria-label="Remove ${esc(u.n)} from this list">${I('x', 20)}</button>` : ''}</div>`).join('') || '<div class="soft dr-0">Log this meal once. From then on it is one tap.</div>'}${list.length > us.length ? `<button class="txt" data-a="allusual">Show ${list.length - us.length} more</button>` : ''}</section>`;
  const more = H.list([H.to('ideas', 'spark', 'Or take a photo of a menu', 't-move'), H.to('dishes', pic('mixveg', 42), 'Roti, rice, dal. Or add a dish'), phone.matches ? H.to('meal', its.length ? some(its.map(x => x[1]), 1, 42) : 'food', its.length ? `${things(its.length)}<span class="kc">, ${n0(sumIts(its))} kcal</span>. Change or remove` : 'Nothing yet', 't-food') : '']);
  return `<div class="room fd${ui.q.trim() ? ' typing' : ''}">${foodStage(m, its, d)}${pastRow()}<div class="two-c"><div>${findBox()}<section class="card" style="gap:0" id="found"></section><div id="fd-rest">${usual}</div></div><div class="fd-2">${phone.matches ? '' : plate(d, m)}${more}${H.sign()}</div></div></div>`;
}
/** Every dish, by kind, and the ones that are not in the list yet. */
function vDishes() {
  const notes = Object.entries(S.main.notes || {}).filter(e => e[1]), m = slot();
  const book = `<section class="card" id="book"><div class="row"><span class="sway">${pic('packet', 48)}</span><div class="col grow"><h2>My missing dishes</h2><span class="soft sm">Note them now. Claude turns them into data later.</span></div></div>
  <div class="row" style="gap:8px"><input class="in" id="note" placeholder="Like: office canteen thali" maxlength="200" aria-label="Dish to note"><button class="btn tint" data-a="noteadd">Note</button></div>
  ${notes.length ? `<div>${notes.map(([id, n]) => `<div class="item"><span class="col grow"><span>${esc(n.x)}</span>${n.bc ? `<span class="soft sm">Packet, barcode ${esc(n.bc)}</span>` : ''}</span><button class="icb soft" data-a="notedel" data-id="${id}" aria-label="Remove ${esc(n.x)}">${I('x', 18)}</button></div>`).join('')}</div>` : ''}
  <div class="two"><button class="btn line" style="padding:0 8px" data-a="prompt"${notes.length ? '' : ' disabled'}>${I('copy', 17)}Copy prompt</button><button class="btn line" style="padding:0 8px" data-a="paste">Paste answer</button></div></section>`;
  return `<div class="room">${pastRow()}<div class="two-c"><div>${findBox()}<div class="row sp wrap"><span class="soft sm">A plus adds it to ${SLOT[m].toLowerCase()}</span><button class="txt" data-a="newfood">Add a new dish</button></div><div class="chips scroll" id="groups"></div><section class="card" style="gap:0" id="found"></section></div><div>${book}</div></div></div>`;
}
const vMeal = () => `<div class="room">${pastRow()}${mealSeg(slot())}${plate(day(), slot())}<button class="btn big" data-a="food" data-v="${slot()}">${I('plus', 19)}Add something</button></div>`;
function paintFound() {
  const el = $('#found'); if (!el) return; const q = ui.q.trim(), m = slot(), box = $('.fd'), g = $('#groups'); if (box) { box.classList.toggle('typing', !!q); el.hidden = !q; if (!q) { el.innerHTML = ''; return; } }
  if (g) {
    g.innerHTML = q ? '' : [['usual', 'Recent'], ...(mine().length ? [['mine', 'My dishes']] : []), ...GROUPS].filter(g => !(g[0] === 'nonveg' && diet() === 'v')).map(([id, n]) => `<button class="chip" data-a="group" data-v="${id}" aria-pressed="${ui.group === id}">${pic({ usual: 'plate', mine: 'aloo', bread: 'roti', rice: 'rice', dal: 'dal', sabzi: 'mixveg', bihari: 'litti', nonveg: 'chickenleg', breakfast: 'poha', snack: 'samosa', drink: 'chai', dairy: 'dahi', fruit: 'apple', sweet: 'gulabjamun' }[id], 26)}${n}</button>`).join('');
    g.style.display = q ? 'none' : '';
  }
  const foot = says => `<div class="item wrap" style="padding-top:12px"><span class="grow soft">${says}</span><button class="btn line" data-a="newfood">Add it myself</button><button class="btn line" data-a="noteq">Note it for Claude</button>${part('searchFoot', q)}</div>`;
  const line = q ? part('sayCard', q) : ''; if (line) { el.innerHTML = line + foot('Not right?'); return; }
  let list; const have = Object.fromEntries(itsOf(day(), m).filter(([, f]) => f.fid).map(([id, f]) => [f.fid, [id, f]]));
  if (q) list = search(q, [...allFoods(), ...MORE], diet()).slice(0, 30);
  else if (ui.group === 'usual') {
    const c = {}; Object.keys(S.days).sort().slice(-45).forEach(d => P.foodOf(S.days[d]).forEach(f => { if (f.fid) c[f.fid] = (c[f.fid] || 0) + 1; }));
    list = Object.keys(c).sort((a, b) => c[b] - c[a]).map(foodById).filter(Boolean).slice(0, 14);
    if (list.length < 8) list = [...new Set([...list, ...['roti', 'rice', 'arhardal', 'aloobhujia', 'dahi', 'salad', 'chai', 'sattuparatha', 'egg', 'banana'].map(i => byId[i])])].filter(f => search(f.n, [f], diet()).length).slice(0, 12);
  } else list = search('', allFoods(), diet()).filter(f => f.g === ui.group);
  el.innerHTML = `<div class="found">${list.map(f => `<div class="item${have[f.id] ? ' in' : ''}">${foodPic(f, 50)}<div class="col grow"><b>${esc(f.n)} <span class="hi soft">${esc(f.hi || '')}</span></b><span class="soft sm">${esc(f.u)}<span class="kc">, ${n0(f.k)} kcal</span></span></div>${f.g === 'mine' ? `<button class="icb soft" data-a="editfood" data-id="${esc(f.id)}" aria-label="Edit ${esc(f.n)}">${I('edit', 18)}</button>` : ''}${have[f.id] ? stepper(...have[f.id]) : `<button class="plus" style="width:44px;height:44px" data-a="add" data-id="${esc(f.id)}" aria-label="Add ${esc(f.n)}">${I('plus', 20, 2.4)}</button>`}</div>`).join('')}</div>`
    + (q ? foot(list.length ? 'Not the one?' : 'No dish called “' + esc(q) + '” yet.') : '');
}

const PRIZE = { first: 'star', d3: 'fire', d7: 'medal', d14: 'gold', d30: 'trophy', d100: 'trophy', back: 'sprout', w10: 'target', walk10: 'shoe', work10: 'biceps', win10: 'sprout', dish: 'chole' };
const badgesHtml = st => `<div class="badges">${P.BADGES.map((b, i) => `<div class="badge${st.badges.includes(b[0]) ? '' : ' off'}"><span style="--d:${i * 60}ms">${pic(PRIZE[b[0]] || 'star', 46)}</span>${b[1]}</div>`).join('')}</div>`;

// ---------- Settings: one short list, and a page behind each row ----------
function vSet() {
  const t = target(), g = goals(), L = look(), y = ui.sync, [, tx] = unsaved() ? [0, 'Not saving'] : navigator.onLine === false && y.state !== 'none' ? [0, 'Offline. It saves here, and syncs later'] : [0, { none: 'Only on this device', out: 'Not signed in', ok: 'Saved to your Firebase', saving: 'Saving…', offline: 'Offline. It saves here, and syncs later', error: 'Sync problem. Tap to see it' }[y.state] || 'Only on this device'];
  return H.settingsPage(`${unsaved() ? `<div class="note">${I('shield')}<div>This browser is not letting the app save. You may be in a private window, or storage may be full. Download a backup before you close it.</div></div>` : ''}<div class="two-c"><div>${H.list([H.to('plan', 'target', noK() || !t ? 'Details, water and steps' : `${n0(t.kcal)} kcal, ${n0(g.steps)} steps, goal ${n1(t.goal)} kg`, 't-food'), H.to('remind', 'bell', part('remindLine') || 'Dinner, workout and more', 't-kilo'), H.to('look', 'sun', `${L.theme === 'violet' ? 'Violet' : 'Fresh'}, ${{ light: 'light', dark: 'dark', auto: 'light or dark like the phone' }[L.mode]}`, 't-steps'), H.to('keys', 'coach', part('keysLine') || 'For the coach', 't-water')])}</div><div>${H.list([H.to('phone', 'steps', part('phoneLine'), 't-move'), H.to('data', 'cloud', tx), H.to('about', 'info', 'And where things are')])}${H.sign()}</div></div>`);
}
const two = (a, b) => `<div class="room"><div class="two-c"><div>${a}</div><div>${b}</div></div></div>`;
function vPlan() {
  const t = target(), g = goals();
  return two(`<section class="card"><h2>What I aim for</h2><div class="col" style="gap:6px">${[...(noK() ? [] : [['Daily target', t.mode === 'lose' ? n0(t.lo) + ' to ' + n0(t.hi) + ' kcal' : 'About ' + n0(t.kcal) + ' kcal, to hold']]), ['Goal weight', n1(t.goal) + ' kg'], ['Protein', t.protein ? 'about ' + t.protein + ' g' : 'As your doctor says'], ['Water', waterByDoctor() ? 'As your doctor says' : g.water + ' glasses'], ['Steps', n0(g.steps)]].map(([a, b]) => `<div class="row sp"><span class="soft">${a}</span><b>${b}</b></div>`).join('')}</div><div class="two"><button class="btn line" data-a="editplan">My details</button><button class="btn line" data-a="editgoals">Water, steps</button></div></section>`, part('planCards'));
}
function vLook() {
  const L = look(); return two(`<section class="card"><h2>Look</h2><div class="two">${[['fresh', 'Fresh', ['#0B3B2A', '#0B7A53', '#C6F25E']], ['violet', 'Violet', ['#26125C', '#6236D9', '#FFD34E']]].map(([id, n, c]) => `<button class="opt" data-a="theme" data-v="${id}" aria-pressed="${L.theme === id}"><span style="display:flex">${c.map((x, i) => `<i style="width:16px;height:16px;border-radius:50%;background:${x};border:1px solid var(--rule);margin-left:${i ? -5 : 0}px"></i>`).join('')}</span><b>${n}</b></button>`).join('')}</div><div class="seg">${['light', 'dark', 'auto'].map(m => `<button data-a="mode" data-v="${m}" aria-pressed="${L.mode === m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div></section>`, part('lookCards'));
}
function vData() {
  const y = ui.sync, on = !!cfg();
  const sync = !on ? `<div class="soft sm">Your data is only on this device now. Connect your own free Firebase project to sync phone and PC.</div><button class="btn tint" data-a="fbsetup">Connect Firebase</button>`
    : y.state === 'out' || (y.state === 'error' && !y.email) ? `<div class="soft sm">Sign in once on each device. After that it works offline too.</div>${y.err ? `<div class="err">${esc(y.err)}</div>` : ''}<button class="btn" data-a="signin">Sign in with Google</button>${FIREBASE_CONFIG ? '' : '<button class="txt" data-a="fbsetup">Change Firebase project</button>'}`
      : `<div class="row"><span class="ic">${I('cloud', 21)}</span><div class="col grow"><b style="overflow-wrap:anywhere">${esc(y.email)}</b><span class="soft sm">${{ ok: 'Everything is saved to your Firebase', saving: 'Saving…', offline: 'Offline. It will sync by itself later.', error: '' }[y.state] || ''}</span></div></div>${y.err && y.state === 'error' ? `<div class="err">${esc(y.err)}</div>` : ''}<button class="btn line" data-a="signout">Sign out</button>`;
  return two(`<section class="card"><h2>Account</h2>${sync}</section>`, `<section class="card"><h2>My data</h2><div class="two"><button class="btn line" style="padding:0 8px" data-a="backup">${I('down', 17)}Backup</button><button class="btn line" style="padding:0 8px" data-a="csv">${I('down', 17)}Excel (CSV)</button></div><button class="btn line" data-a="restore">${I('up', 17)}Restore a backup</button>${part('dataRow')}<button class="btn red" data-a="wipe">${I('trash', 17)}Delete everything</button></section>`);
}
const vAbout = () => two(part('newCards'), `<section class="card"><h2>Good to know</h2><div class="soft sm">Dish calories are estimates for the portion shown, with 10% added so you never count too little. Your own plate can differ, so watch the weekly trend.</div><div class="soft sm">Halfstep is not medical advice. If you feel chest pain, faint, very dizzy, or have pain that stays, stop and see a doctor. In an emergency in India call 112.</div></section><div class="ab-v"><div class="brand"><i>Half</i>step</div><span class="soft sm">Version ${esc(window.__V || 'dev')}</span></div>`);
const ROOMS = { dishes: vDishes, meal: vMeal, plan: vPlan, look: vLook, data: vData, about: vAbout, remind: () => `<div class="room stack">${part('remindCards')}</div>`, keys: () => `<div class="room stack">${part('keysCard')}</div>`, phone: () => `<div class="room stack">${part('phoneCards')}</div>` };

// ---------- First setup (also "Edit details") ----------
const COND = [['diabetes', 'Diabetes'], ['bp', 'High blood pressure'], ['heart', 'Heart disease'], ['kidney', 'Kidney disease'], ['liver', 'Liver disease'], ['thyroid', 'Thyroid'], ['asthma', 'Asthma'], ['pcos', 'PCOS'], ['pregnant', 'Pregnant or breastfeeding'], ['eating', 'Eating disorder, now or before']];
const INJ = [['knee', 'Knee'], ['back', 'Lower back'], ['neck', 'Neck'], ['shoulder', 'Shoulder'], ['ankle', 'Ankle or foot'], ['wrist', 'Wrist']];
const opt = (k, v, label, sub, on) => `<button class="opt" data-a="obset" data-k="${k}" data-v="${v}" aria-pressed="${!!on}"><span class="col"><b>${label}</b>${sub ? `<span class="soft sm">${sub}</span>` : ''}</span><span class="tick">${I('check', 20, 2.4)}</span></button>`;
function vSetup() {
  const o = ui.ob || (ui.ob = { step: 0, p: { activity: 'desk', diet: 'n', cond: [], inj: [] } }), p = o.p, s = o.step;
  const titles = ['Small steps, every day', 'About you', 'Your weight', 'How you spend the day', 'What you eat', 'Your health', 'Your plan'];
  let b = '', next = 'Next';
  if (s === 0) { b = `<div class="soft" style="font-size:16px">Halfstep helps you lose weight slowly and safely. Logging takes under a minute a day.</div><section class="card">${[['roti', 'One tap for the meals you repeat', 'Roti, dal, litti, sattu, all in home portions'], ['sprout', 'One half step a day', 'Small enough for the days you do not feel like it'], ['star', 'Never punishes a missed day', 'Your target does not drop, whatever happened yesterday']].map(([i, t, u]) => `<div class="row">${pic(i, 48)}<div class="col"><b>${t}</b><span class="soft sm">${u}</span></div></div>`).join('')}</section>`; next = 'Start'; }
  if (s === 1) b = `<label class="f">Age<input class="in" id="ob-age" inputmode="numeric" maxlength="3" value="${p.age || ''}" placeholder="Years"></label><div class="col" style="gap:6px"><span class="f soft sm b">Sex, for the calorie formula</span><div class="seg">${[['m', 'Male'], ['f', 'Female']].map(([v, n]) => `<button data-a="obset" data-k="sex" data-v="${v}" aria-pressed="${p.sex === v}">${n}</button>`).join('')}</div></div><label class="f">Height in cm<input class="in" id="ob-cm" inputmode="decimal" maxlength="5" value="${p.cm || ''}" placeholder="Like 172"></label><div class="soft sm">5 feet 6 inches is 168 cm. Each inch is 2.5 cm.</div>`;
  if (s === 2) b = `<label class="f">Weight now, in kg<input class="in" id="ob-kg" inputmode="decimal" maxlength="5" value="${p.kg || ''}" placeholder="Like 84"></label><div class="soft sm">Morning, after the toilet, before breakfast is the most steady time.</div>`;
  if (s === 3) b = [['desk', 'Mostly sitting', 'Desk job, short walks'], ['light', 'On my feet a little', 'Desk job plus a daily walk or housework'], ['active', 'Moving most of the day', 'Or exercise 3 to 5 days a week'], ['heavy', 'Hard physical work', 'Most days']].map(([v, a, c]) => opt('activity', v, a, c, p.activity === v)).join('');
  if (s === 4) b = [['n', 'Veg and non-veg', 'Chicken, fish, mutton, egg'], ['e', 'Veg and egg', ''], ['v', 'Only veg', '']].map(([v, a, c]) => opt('diet', v, a, c, p.diet === v)).join('') + '<div class="soft sm">This decides which dishes you see first. You can add your own any time.</div>';
  if (s === 5) b = `<div class="soft">Pick any that apply, or none. This stays private and keeps your target and workouts safe.</div><div class="chips">${COND.map(([v, n]) => `<button class="chip" data-a="obset" data-k="cond" data-v="${v}" aria-pressed="${p.cond.includes(v)}">${n}</button>`).join('')}</div><b>Any old injury or pain?</b><div class="chips">${INJ.map(([v, n]) => `<button class="chip" data-a="obset" data-k="inj" data-v="${v}" aria-pressed="${p.inj.includes(v)}">${n}</button>`).join('')}</div>${P.DOCTOR_FIRST.some(c => p.cond.includes(c)) ? opt('doctorOk', '1', 'My doctor is fine with slow weight loss', 'Until you tick this, the app only keeps your weight steady. If you take medicine for sugar or BP, the dose may need to change as you lose weight.', p.doctorOk) : ''}`;
  if (s === 6) {
    const r = P.goalRange(p.cm), top = Math.floor(p.kg * 2) / 2; if (!p.goalKg || p.goalKg > top || p.goalKg < r.min) p.goalKg = Math.max(r.min, Math.min(top, r.healthyMax));
    const t = P.plan({ ...p, startKg: p.startKg || p.kg }, p.kg), hold = t.mode === 'keep', why = { age: 'This app does not set a weight-loss target under 18. Please talk to a doctor.', pregnant: 'No calorie cut during pregnancy or breastfeeding. Your doctor can guide you.', eating: 'No calorie target here. Calorie numbers stay hidden. Please have a doctor or dietitian with you on this.', under: 'Your weight is below the healthy range. Please see a doctor before changing anything.', goal: 'Your weight is already in a good place, so the plan is to stay there.', doctor: 'Until your doctor agrees to a slow loss, the plan keeps your weight steady.' }[t.why];
    b = `${top > r.min && !['age', 'pregnant', 'eating', 'under'].includes(t.why) ? `<section class="card"><span class="eye">Goal weight</span><div class="row sp"><span class="num" style="font-size:36px" id="gk">${n1(p.goalKg)} kg</span><span class="soft" id="gb">BMI ${n1(P.bmi(p.goalKg, p.cm))}</span></div><input type="range" id="ob-goal" min="${r.min}" max="${top}" step="0.5" value="${p.goalKg}" aria-label="Goal weight"><div class="row sp sm soft"><span>${n1(r.min)}, the lowest allowed</span><span>${n1(p.kg)} now</span></div><div class="soft sm">Up to ${n1(r.healthyMax)} kg is the healthy range for your height by Indian standards. You can start with a nearer goal.</div></section>` : ''}
    ${hold ? `<div class="note">${I('shield')}<div>${why}</div></div>` : ''}<section class="card"><span class="eye">What that means each day</span><div class="two" style="gap:16px 12px" id="obplan">${planGrid(t, p)}</div></section>
    <section class="card"><div class="row"><span class="ic gold">${I('shield', 21)}</span><b>Safety limits, always on</b></div><div class="soft sm">Never more than 500 kcal below what you burn. Never under 1,500 kcal for men or 1,200 for women. At your goal it switches to keeping the weight. A missed day never lowers your target.</div></section>`; next = o.edit ? 'Save' : 'Start with this plan';
  }
  const hr = new Date().getHours();
  return `<div class="start">${s === 0 ? stage(Sc.landscape(hr, dark(), .45), '', 'day hello') : `<div class="trek">${Sc.path(s / 6)}</div>`}<div class="col" style="gap:6px">${s ? `<span class="eye">Step ${s} of 6</span>` : ''}<h1>${titles[s]}</h1></div><div class="stack">${b}${o.err ? `<div class="err" role="alert">${o.err}</div>` : ''}</div>${s === 0 && cfg() && !ui.sync.email ? `<button class="txt" data-a="signin">I already use Halfstep. Sign in</button>${ui.sync.err ? `<div class="err">${esc(ui.sync.err)}</div>` : ''}` : ''}<div class="foot">${s || o.edit ? `<button class="btn line big" data-a="obback">${s > (o.edit ? 1 : 0) ? 'Back' : 'Cancel'}</button>` : ''}<button class="btn big grow" data-a="obnext">${next}</button></div></div>`;
}
const planGrid = (t, p) => (p.cond.includes('eating') ? [['3', 'regular meals'], [t.protein ? t.protein + ' g' : '–', 'protein, about']] : [[n0(t.kcal), 'kcal a day, about'], t.mode === 'lose' ? [t.perWeek.toFixed(1) + ' kg', 'a week, about'] : ['Steady', 'weight'], [t.protein ? t.protein + ' g' : '–', t.protein ? 'protein a day' : 'protein: ask your doctor'], ['5,000', 'steps, built up slowly']]).map(([a, b]) => `<div class="col" style="gap:4px"><span class="num">${a}</span><span class="soft sm">${b}</span></div>`).join('');
function readSetup() {
  const o = ui.ob, p = o.p, v = id => { const e = $('#' + id); return e ? parseFloat(String(e.value).replace(',', '.')) : NaN; }; o.err = '';
  if (o.step === 1) { p.age = Math.round(v('ob-age')); p.cm = v('ob-cm'); if (!(p.age >= 13 && p.age <= 100)) o.err = 'Please enter an age from 13 to 100.'; else if (!p.sex) o.err = 'Please pick one for the formula.'; else if (!(p.cm >= 120 && p.cm <= 220)) o.err = 'Please enter your height in cm, from 120 to 220.'; }
  if (o.step === 2) { p.kg = v('ob-kg'); if (!(p.kg >= 30 && p.kg <= 250)) o.err = 'Please enter your weight in kg, from 30 to 250.'; }
  return !o.err;
}

// ---------- sync ----------
let cloud = null;
const cfg = () => { let own = null; try { own = JSON.parse(ls.get('firebase') || 'null'); } catch (e) {} return own && own.emulator && location.hostname === 'localhost' ? own : FIREBASE_CONFIG || own; };
function startCloud() {
  const c = cfg(); if (!c || cloud) return; if (c.emulator && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  try {
    if (!window.HSCloud) { const s = document.createElement('script'); s.textContent = $('#cloud-src').textContent; document.head.appendChild(s); }
    ui.sync = { state: 'out' }; cloud = window.HSCloud.connect(c, store, st => { ui.sync = st; shell(); if (ui.tab === 'gear' || !prof() || (ui.ob && !ui.ob.edit && ui.ob.step === 0)) { if (prof() && ui.ob && !ui.ob.edit) ui.ob = null; if (!(ui.ob && ui.ob.step > 0)) render(true); } });
  } catch (e) { cloud = null; ui.sync = { state: 'error', err: 'Firebase could not start. Check the config.' }; }
}
/** Reads the config whether it is pasted as JSON or as the JavaScript snippet Firebase shows. */
function readConfig(t) {
  const out = {}; for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) { const m = new RegExp('["\']?' + k + '["\']?\\s*:\\s*["\']([^"\']{3,200})["\']').exec(t); if (m) out[k] = m[1]; }
  if (!out.apiKey || !out.projectId || !out.authDomain || !out.appId) throw new Error('Copy the whole firebaseConfig block. It has apiKey, authDomain, projectId and appId.');
  return out;
}

// ---------- celebrate new levels and badges once ----------
/** A goal reached today, by your own tap or by steps from the phone, gets one short celebration. */
let tellT = 0;
function goalsMet() { if (!prof() || ui.ob) return; const now = P.today(); lookWins(ls, now, [...reached(P, S.days, S.days[now] || {}, now, goals(), targetFor(now), { noWater: waterByDoctor(), noK: noK() }), ...F.flatMap(f => f.wins ? f.wins() : [])], feel); clearTimeout(tellT); tellT = setTimeout(() => F.forEach(f => f.tell && f.tell()), 900);   // many days can arrive at once from the phone or the cloud: one look at them all
  }
let partyT = 0;
function celebrate() {
  if (!prof() || !Object.keys(S.days).length) return;
  // never push away an Undo that is still on screen
  if ($('#toast').classList.contains('on') && $('#toast button')) { clearTimeout(partyT); partyT = setTimeout(celebrate, 700); return; }
  const st = P.stats(S.days, P.today(), goals(), mine().length), seen = S.main.seen || {}, fresh = st.badges.filter(b => !seen['b_' + b]), lv = st.level.n > (seen.lv || 1);
  if (!fresh.length && !lv) return; const f = {}; fresh.forEach(b => f['seen.b_' + b] = 1); if (lv) f['seen.lv'] = st.level.n; store.main(f);
  if (fresh.length > 3) return; confetti(); feel('win'); const b = P.BADGES.find(x => x[0] === fresh[0]); toast(lv ? `Level ${st.level.n}: ${st.level.name}` : `Badge: ${b[1]}. ${b[2]}.`, 'See', () => { close(); ui.open('today', 'keep'); render(); });
}

// ---------- files ----------
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const cell = v => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s) && isNaN(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export function csv() {
  const rows = [['Date', 'Type', 'Meal', 'Item', 'Portion', 'Quantity', 'kcal', 'Protein g', 'Value', 'Unit']];
  Object.keys(S.days).sort().forEach(d => { const x = S.days[d]; P.foodOf(x).sort((a, b) => a.t - b.t).forEach(f => rows.push([d, 'Food', SLOT[f.m], f.n, f.u, f.q, Math.round(P.kcalOf(f)), P.r1((f.p || 0) * f.q), '', '']));
    const one = (t, v, u, i = '') => rows.push([d, t, '', i, '', '', '', '', v, u]); if (x.weight && x.weight.v) one('Weight', x.weight.v, 'kg'); if (x.water) one('Water', x.water, 'glasses'); F.forEach(f => f.csv && f.csv(x, one)); if (P.stepsOf(x).v) one('Steps', P.stepsOf(x).v, 'steps'); Object.entries(x.meas || {}).forEach(([k, m]) => m && one('Measurement', m.v, 'cm', k)); P.vals(x.walks).filter(Boolean).forEach(w => one('Walk', w.min, 'min')); P.vals(x.workouts).filter(Boolean).forEach(w => one('Workout', w.min, 'min', w.n)); if (P.wonSmall(x)) one('Half step', 1, '', (P.SMALL[x.win.id] || [''])[0]); });
  F.forEach(f => f.csvAll && f.csvAll(rows));
  return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
}

// ---------- actions ----------
const numIn = (id, v, unit, step) => `<div class="bigin"><button data-a="bump" data-id="${id}" data-v="${-step}" aria-label="Less">${I('minus', 22)}</button><input id="${id}" inputmode="decimal" value="${v}" aria-label="${unit}" data-focus onfocus="this.select()"><button data-a="bump" data-id="${id}" data-v="${step}" aria-label="More">${I('plus', 22)}</button></div><div class="soft" style="text-align:center">${unit}</div>`;
const val = id => parseFloat(String($('#' + id).value).replace(/,/g, m => /\.\d*$/.test($('#' + id).value) || /,\d{3}/.test($('#' + id).value) ? '' : '.'));
const foodForm = (f, title) => `${head(title)}<div class="row pic-now"><span id="nf-now">${foodPic(f, 56)}</span><div class="col grow"><b>Picture</b><span class="soft sm" id="nf-why">${f.pic ? 'Chosen for this dish' : 'Found from the name'}</span></div><button class="btn tint" data-a="picks" aria-expanded="false" aria-controls="nf-grid">Change</button></div><input type="hidden" id="nf-pic" data-bc="${esc(f.bc || '')}" value="${esc(cleanPic(f.pic))}"><div id="nf-grid" class="pic-grid" role="group" aria-label="Pictures" hidden></div><label class="f">Dish<input class="in" id="nf-n" maxlength="60" value="${esc(f.n || '')}"></label><label class="f">One portion<input class="in" id="nf-u" maxlength="40" placeholder="1 katori, 1 piece, 1 plate" value="${esc(f.u || '')}"></label><div class="two"><label class="f">kcal in one portion<input class="in" id="nf-k" inputmode="numeric" maxlength="4" value="${f.k == null ? '' : f.k}"></label><label class="f">Protein g, if you know<input class="in" id="nf-p" inputmode="decimal" maxlength="5" value="${f.p || ''}"></label></div><div class="soft sm">${f.id ? '' : 'From a packet? Type it as printed. If it is a guess, go a little higher.'}</div><div class="err" id="nf-e" role="alert"></div>`;
function readFood() { const n = $('#nf-n').value.trim().slice(0, 60), k = parseFloat($('#nf-k').value), p = parseFloat($('#nf-p').value) || 0; if (!n || !(k >= 0 && k <= 3000) || p < 0 || p > 300) { $('#nf-e').textContent = 'Please add a name, and kcal from 0 to 3,000.'; return null; } return { n, u: $('#nf-u').value.trim().slice(0, 40) || '1 portion', k: Math.round(k), p, pic: cleanPic($('#nf-pic').value) }; }
const findUsual = (id, m) => { const all = usuals(m, 99); let u = all.find(x => x.id === id); if (!u && id.startsWith('s:')) { const s = STARTERS.find(x => 's:' + x.id === id); if (s) u = { id, n: s.n, items: s.items.map(i => ({ ...foodById(i.id), id: i.id, q: i.q })) }; } return u; };
let pasted = null, busy = false;

const A = {
  tab(b) { close(); ui.tab = b.dataset.v; ui.slot = null; ui.q = ''; if (ui.tab !== 'food') ui.date = P.today(); render(); },
  close, shback() { const d = $('#sheet'), p = under.pop(); if (!p) return close(); d.innerHTML = ''; d.appendChild(p.n); d.scrollTop = p.y; }, backtoday() { ui.date = P.today(); ui.tab = 'today'; ui.slot = null; render(); }, backday() { ui.tab = 'today'; render(); },
  openday(b) { ui.date = b.dataset.v; ui.tab = 'today'; ui.slot = null; render(); },
  food(b) { close(); ui.tab = 'food'; ui.slot = b.dataset.v; ui.q = ''; render(); }, slot(b) { ui.slot = b.dataset.v; render(true); }, group(b) { ui.group = b.dataset.v; paintFound(); },
  // food
  usual(b) {
    if (b.querySelector) fly((b.closest('#now') || b).querySelector('.pic'), ui.tab === 'food' ? '.float' : '.thali');
    const m = b.dataset.m, u = findUsual(b.dataset.id, m); if (!u) return; const d = ui.date, f = {}, ids = [];
    u.items.forEach((i, n) => { const id = uid('f'); ids.push(id); f['food.' + id] = { ...entry({ id: i.id || '', n: i.n, u: i.u, k: i.k, p: i.p, oil: i.oil }, i.q, m), t: Date.now() + n }; });
     save(f, d); if (u.id.startsWith('u:')) store.main({ ['usuals.' + u.id.slice(2) + '.uses']: ((S.main.usuals[u.id.slice(2)] || {}).uses || 0) + 1 });
    toast(`${SLOT[m]} logged`, 'Undo', () => save(Object.fromEntries(ids.map(i => ['food.' + i, DEL])), d));
  },
  allusual() { ui.allUsual = slot(); render(true); }, listedit() { listEdit = !listEdit; render(true); }, async qmic() { const t = await H.listen('2 roti, 1 dal, 3 glass pani'); if (!t || !$('#q')) return; ui.q = $('#q').value = t; paintFound(); },
  unusual(b) { const id = b.dataset.id; if (id.startsWith('u:')) { const k = 'usuals.' + id.slice(2), old = S.main.usuals[id.slice(2)]; store.main({ [k]: DEL }); toast('Removed from usuals', 'Undo', () => store.main({ [k]: old })); } else { const k = 'seen.' + id.slice(2); store.main({ [k]: 1 }); toast('Hidden', 'Undo', () => store.main({ [k]: DEL })); } },
  add(b) {
    if (b.closest) fly(b.closest('.item') && b.closest('.item').querySelector('.pic'), '.float');
    const f = foodById(b.dataset.id); if (!f) return; const m = slot(), d = ui.date, same = Object.entries(day().food || {}).find(([, x]) => x && x.m === m && x.fid === f.id); 
    if (same) { save({ ['food.' + same[0]]: { ...same[1], q: same[1].q + stepBy(f.u) } }, d); toast(`${f.n}: ${qty(same[1].q + stepBy(f.u))}`, 'Undo', () => save({ ['food.' + same[0]]: same[1] }, d)); }
    else { const id = uid('f'); save({ ['food.' + id]: entry(f, 1, m) }, d); toast(`${f.n} added to ${SLOT[m].toLowerCase()}`, 'Undo', () => save({ ['food.' + id]: DEL }, d)); }
  },
  more(b) { const f = day().food[b.dataset.id]; save({ ['food.' + b.dataset.id]: { ...f, q: Math.min(50, f.q + stepBy(f.u)) } }); },
  less(b) { const id = b.dataset.id, f = day().food[id], q = f.q - stepBy(f.u), d = ui.date; if (q > 0) save({ ['food.' + id]: { ...f, q } }); else { save({ ['food.' + id]: DEL }); toast(f.n + ' removed', 'Undo', () => save({ ['food.' + id]: f }, d)); } },
  qty(b) { const f = day().food[b.dataset.id]; sheet(`${head(esc(f.n), esc(f.u) + ' each')}${numIn('qv', f.q, 'How many portions? 0.5 is half.', 0.5)}<div class="chips" style="justify-content:center">${[0.5, 1, 1.5, 2, 3].map(q => `<button class="chip" data-a="setv" data-id="qv" data-v="${q}">${qty(q)}</button>`).join('')}</div><button class="btn big" data-a="qtyok" data-id="${b.dataset.id}">Save</button>`); },
  qtyok(b) { const q = val('qv'), id = b.dataset.id; if (!(q > 0 && q <= 50)) return; save({ ['food.' + id]: { ...day().food[id], q } }); close(); },
  oil(b) { const m = slot(), v = b.dataset.v, f = { ['oil.' + m]: v }; Object.entries(day().food || {}).forEach(([id, x]) => { if (x && x.m === m && x.k0) f['food.' + id] = { ...x, k: Math.round(x.k0 * OIL[v]) }; }); save(f); },
  keep() { const its = P.foodOf(day(), slot()); sheet(`${head('Save as a usual', 'Next time it is one tap.')}<label class="f">Name<input class="in" id="un" maxlength="60" value="${esc(plateText(its)).slice(0, 60)}" data-focus></label><button class="btn big" data-a="keepok">Save</button>`); },
  keepok() { const m = slot(), its = P.foodOf(day(), m), n = $('#un').value.trim() || plateText(its); store.main({ ['usuals.' + uid('u')]: { n, m, uses: 1, items: its.map(f => ({ id: f.fid || '', n: f.n, u: f.u, q: f.q, k: f.k0 || f.k, p: f.p || 0, oil: !!f.k0 })) } }); close(); toast('Saved. Next time it is one tap'); },
  picks(b) { const g = $('#nf-grid'), show = g.hidden; b.setAttribute('aria-expanded', show); b.textContent = show ? 'Close' : 'Change'; g.hidden = !show; if (show && !g.firstChild) { const now = $('#nf-pic').value; g.innerHTML = `<button data-a="pickpic" data-v="" aria-pressed="${!now}">Find from name</button>` + [...new Set([now, ...DISHES])].filter(Boolean).map(p => `<button data-a="pickpic" data-v="${esc(p)}" aria-pressed="${p === now}" aria-label="${esc(p.split(' ')[0])}">${pic(p, 46)}</button>`).join(''); } },
  pickpic(b) { $('#nf-pic').value = b.dataset.v; $('#nf-now').innerHTML = foodPic({ n: $('#nf-n').value, pic: b.dataset.v, bc: $('#nf-pic').dataset.bc }, 56); $('#nf-why').textContent = b.dataset.v ? 'Chosen for this dish' : 'Found from the name'; A.picks($('[data-a=picks]')); $$('#nf-grid button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  newfood() { sheet(foodForm({ n: ui.q.trim() }, 'Add a dish') + `<button class="btn big" data-a="newok">Save and add to ${SLOT[slot()].toLowerCase()}</button>`); },
  newok() { const f = readFood(); if (!f) return; const id = uid('m'); store.main({ ['foods.' + id]: f }); save({ ['food.' + uid('f')]: { ...entry({ ...f, id, g: 'mine' }, 1, slot()) } }); ui.q = ''; close(); toast(f.n + ' added'); },
  editfood(b) { const f = foodById(b.dataset.id); sheet(foodForm(f, 'Edit dish') + `<div class="two"><button class="btn red" data-a="foodrm" data-id="${esc(f.id)}">Remove</button><button class="btn" data-a="foodok" data-id="${esc(f.id)}">Save</button></div><div class="soft sm">Days you already logged stay as they are.</div>`); },
  foodok(b) { const f = readFood(); if (!f) return; const id = b.dataset.id, old = S.main.foods[id]; store.main({ ['foods.' + id]: { ...old, ...f, ...(old.per && (f.k !== old.k || f.u !== old.u) ? { per: null } : {}) } }); close(); },
  foodrm(b) { const id = b.dataset.id, old = S.main.foods[id]; store.main({ ['foods.' + id]: DEL }); close(); toast(old.n + ' removed', 'Undo', () => store.main({ ['foods.' + id]: old })); },
  // notebook
  gobook() { if (ui.room !== 'dishes') { ui.open('food', 'dishes'); render(); } requestAnimationFrame(() => $('#book') && $('#book').scrollIntoView({ block: 'center' })); },
  noteadd() { const x = $('#note').value.trim().slice(0, 200); if (!x) return; $('#note').value = ''; store.main({ ['notes.' + uid('n')]: { x, t: Date.now() } }); toast('Noted'); },
  noteq() { const x = ui.q.trim().slice(0, 200); ui.q = ''; $('#q').value = ''; store.main({ ['notes.' + uid('n')]: { x, t: Date.now() } }); toast('Noted. Copy the prompt when ready.'); },
  notedel(b) { const k = 'notes.' + b.dataset.id, old = S.main.notes[b.dataset.id]; store.main({ [k]: DEL }); toast('Removed', 'Undo', () => store.main({ [k]: old })); },
  async prompt() { const ns = Object.entries(S.main.notes || {}).filter(e => e[1]), t = buildPrompt(ns.map(e => e[1]), diet()); ls.set('asked', JSON.stringify(ns.map(e => e[0]))); let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { ok = false; } sheet(`${head(ok ? `<span class="okay"><svg class="drawn" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>Prompt copied` : 'Copy this prompt', 'Paste it in Claude or any AI. Then copy the whole answer and come back.')}<textarea class="in" readonly id="pt" aria-label="Prompt">${esc(t)}</textarea><a class="btn big" href="https://claude.ai/new" target="_blank" rel="noopener">Open Claude</a><button class="btn line" data-a="paste">I have the answer</button>`); if (!ok) $('#pt').select(); },
  paste() { sheet(`${head('Paste the answer', 'You check everything before it is added.')}<textarea class="in" id="pa" placeholder="Paste here" aria-label="Answer from Claude" data-focus></textarea><div class="err" id="pe" role="alert"></div><button class="btn big" data-a="pasteread">Read it</button>`); },
  pasteread() { try { pasted = parseAnswer($('#pa').value); giveCodes(pasted.foods, askedNotes()); } catch (e) { $('#pe').textContent = e.message; return; } sheet(`${head('Check and add', 'The 10% safety margin is already in these numbers.')}<div>${pasted.foods.map((f, i) => `<div class="item"><input type="checkbox" class="tickbox" checked id="pc${i}" aria-label="Add ${esc(f.n)}">${foodPic(f, 42)}<div class="col grow"><b>${esc(f.n)} <span class="hi soft">${esc(f.hi)}</span></b><span class="soft sm">${esc(f.u)}, ${f.p} g protein${f.bc && waits(f.bc) ? `. Also goes in ${niceDate(waits(f.bc).d)}, ${SLOT[waits(f.bc).m].toLowerCase()}` : ''}</span></div><input class="in" style="width:86px;text-align:center;min-height:44px;padding:6px" id="pk${i}" inputmode="numeric" value="${f.k}" aria-label="kcal for ${esc(f.n)}"></div>`).join('')}</div>${pasted.meals.length ? `<div class="soft sm">Also adds ${pasted.meals.length} usual ${pasted.meals.length === 1 ? 'meal' : 'meals'}: ${esc(pasted.meals.map(m => m.n).join(', '))}</div>` : ''}<button class="btn big" data-a="pasteok">Add these</button>`); },
  pasteok() {
    const f = {}, by = {}, late = []; pasted.foods.forEach((x, i) => { const k = parseFloat($('#pk' + i).value); if (!$('#pc' + i).checked || !(k >= 0 && k <= 3000)) return; const old = mine().find(y => x.bc ? y.bc === x.bc : y.n.toLowerCase() === x.n.toLowerCase()), id = old ? old.id : x.bc ? 'b' + x.bc : uid('m') + i, o = { ...x, k: Math.round(k) }, w = x.bc && waits(x.bc); if (w) late.push([w.d, { ['food.' + uid('f') + i]: entry({ ...o, id, g: 'mine' }, 1, w.m, S.days[w.d] || {}) }]); f['foods.' + id] = o; by[x.n.toLowerCase()] = { ...o, id }; });
    let skipped = 0; pasted.meals.forEach((m, i) => { const items = m.items.map(it => { const x = by[it.n.toLowerCase()] || search(it.n, allFoods(), 'n')[0]; return x && { id: x.id, n: x.n, u: x.u, q: it.q, k: x.k, p: x.p, oil: !!x.oil }; }); const same = Object.entries(S.main.usuals || {}).find(([, u]) => u && u.m === m.m && u.n.toLowerCase() === m.n.toLowerCase()); if (items.every(Boolean)) f['usuals.' + (same ? same[0] : uid('u') + i)] = { n: m.n, m: m.m, uses: 1, items }; else skipped++; });
    const n = Object.keys(f).filter(k => k.startsWith('foods.')).length; let asked = []; try { asked = JSON.parse(ls.get('asked') || '[]'); } catch (e) {} asked.forEach(id => { if ((S.main.notes || {})[id]) f['notes.' + id] = DEL; }); ls.set('asked', null); store.main(f); late.forEach(([d, x]) => save(x, d)); ui.group = 'mine'; pasted = null; close(); toast(`${n} ${n === 1 ? 'dish' : 'dishes'} added` + (skipped ? `. ${skipped} meal had an unknown dish.` : ''));
  },
  // numbers
  bump(b) { const e = $('#' + b.dataset.id), s = +b.dataset.v, v = (val(b.dataset.id) || 0) + s; e.value = Math.max(0, Math.round(v * 10) / 10); if (e.oninput) e.oninput(); }, setv(b) { $('#' + b.dataset.id).value = b.dataset.v; },
  weight() { const ws = P.weights(S.days), v = (day().weight && day().weight.v) || (ws.length ? ws[ws.length - 1].v : prof().startKg); sheet(`${head('Weight', isToday() ? 'Once a day is plenty. Skip it any time.' : niceDate(ui.date, true))}${numIn('wv', n1(v), 'kg', 0.1)}<div class="err" id="we" role="alert" style="text-align:center"></div><button class="btn big" data-a="weightok">Save</button>${day().weight && day().weight.v ? '<button class="btn red" data-a="weightrm">Remove this weigh-in</button>' : ''}`); },
  weightok(b) { const v = val('wv'), ws = P.weights(S.days).filter(w => w.d !== ui.date), near = ws.length ? ws[ws.length - 1].v : prof().startKg; if (!(v >= 30 && v <= 250)) { $('#we').textContent = 'Please enter kg, from 30 to 250.'; return; } if (Math.abs(v - near) > 4 && b.dataset.sure !== String(v)) { $('#we').textContent = `That is ${n1(Math.abs(v - near))} kg from your last one. Tap Save again if it is right.`; b.dataset.sure = String(v); return; } save({ weight: { v: P.r1(v), t: Date.now(), src: 'manual' } }); close(); feel('done'); toast('Weight saved'); },
  weightrm() { const old = day().weight, d = ui.date; save({ weight: DEL }); close(); toast('Removed', 'Undo', () => save({ weight: old }, d)); },
  water() { const n = (day().water || 0) + 1, d = ui.date;  save({ water: n }); toast(n + (n === 1 ? ' glass' : ' glasses'), 'Undo', () => save({ water: n - 1 }, d)); },
  waterset() { const lv = n => Math.max(0, Math.min(1, n / (goals().water || 8))); sheet(`${head('Water', 'Glasses of about 250 ml')}<div class="wa-t t-water">${Sc.sea(lv(day().water || 0))}</div>${numIn('wa', day().water || 0, 'glasses', 1)}<button class="btn big" data-a="waterok">Save</button>`); $('#wa').oninput = () => { $('.wa-t .sea').style.setProperty('--h', Math.max(6, lv(val('wa') || 0) * 100) + '%'); }; }, waterok() { const v = Math.round(val('wa')); if (!(v >= 0 && v <= 40)) return; save({ water: v }); close(); },
  steps() { const s = P.stepsOf(day()); if (s.src === 'healthconnect') return toast('Your phone counts these by itself.'); sheet(`${head('Total steps today', 'Copy the number from your phone or band.')}${numIn('sv', s.v || '', 'steps', 500)}<button class="btn big" data-a="stepsok">Save</button>${walkList()}`); },
  stepsok() { const v = Math.round(val('sv')); if (!(v >= 0 && v < 200000)) return; save({ 'steps.manual': { v, t: Date.now() } }); close(); feel('done'); },
  walk() { sheet(`${head('Add a walk', 'About 100 steps a minute at an easy pace.')}<div class="chips">${[5, 10, 15, 20, 30, 45, 60].map(m => `<button class="chip" style="flex:1 0 28%" data-a="walkok" data-v="${m}">${m} min</button>`).join('')}</div><div class="row"><input class="in" id="wm" inputmode="numeric" placeholder="Other minutes" aria-label="Minutes"><button class="btn" data-a="walkok">Add</button></div>${walkList()}`); },
  walkok(b) { const m = Math.round(b.dataset.v ? +b.dataset.v : val('wm')), d = ui.date; if (!(m > 0 && m <= 600)) return; const id = uid('w'); save({ ['walks.' + id]: { min: m, steps: m * 100, src: 'manual', t: Date.now() } }); close(); feel('done'); toast(`${m} min walk added`, 'Undo', () => save({ ['walks.' + id]: DEL }, d)); },
  walkrm(b) { save({ [b.dataset.k + '.' + b.dataset.id]: DEL }); close(); },
  workout() { const w = Object.entries(day().workouts || {}).filter(e => e[1]); sheet(`${head('Log a workout', 'Yoga, stretching, a game. It all counts.')}<div class="chips">${[5, 10, 20, 30, 45].map(m => `<button class="chip" style="flex:1 0 28%" data-a="workok" data-v="${m}">${m} min</button>`).join('')}</div><label class="f">What was it?<input class="in" id="wn" maxlength="60" placeholder="Stretching, yoga, badminton"></label>${w.length ? `<div>${w.map(([id, x]) => `<div class="item"><span class="grow">${esc(x.n)}, ${x.min} min</span><button class="icb soft" data-a="walkrm" data-k="workouts" data-id="${id}" aria-label="Remove">${I('trash', 18)}</button></div>`).join('')}</div>` : ''}<div class="soft sm">Pain, dizziness or chest tightness means stop. If it stays, see a doctor.</div>`); },
  workok(b) { const id = uid('k'), d = ui.date, n = $('#wn').value.trim() || 'Workout'; save({ ['workouts.' + id]: { min: +b.dataset.v, n, src: 'manual', t: Date.now() } }); close(); feel('done'); toast('Workout logged', 'Undo', () => save({ ['workouts.' + id]: DEL }, d)); },
  win(b) { const d = ui.date; save({ win: { id: b.dataset.v, done: true, t: Date.now() } });  confetti(); toast('Done. A real win', 'Undo', () => save({ win: DEL }, d)); },
  badges() { const st = P.stats(S.days, P.today(), goals(), mine().length); sheet(`${head('Level ' + st.level.n + ': ' + st.level.name, st.points + ' points. You earn them for logging, water, walks and workouts, never for eating less.')}${badgesHtml(st)}`); },
  doctorok() { sheet(`${head('Your doctor agreed?')}<div class="soft">Then the target allows a slow loss of up to about half a kilo a week. If you take medicine for sugar or BP, ask how it should change as your weight drops. Shaking, sweating or dizziness can mean low sugar: eat something sweet and call your doctor.</div><button class="btn big" data-a="doctoryes">Yes, my doctor agreed</button><button class="btn line" data-a="close">Not yet</button>`); }, doctoryes() { store.main({ 'profile.doctorOk': true }); close(); },
  stepup() { const s = goals().steps; store.main({ 'goals.steps': s + 500 }); toast('New goal: ' + n0(s + 500)); }, stepno() { store.main({ ['seen.st' + goals().steps]: 1 }); },
  // settings
  theme(b) { ls.set('theme', b.dataset.v); paintLook(); render(true); }, mode(b) { ls.set('mode', b.dataset.v); paintLook(); render(true); },
  editplan() { const p = structuredClone(prof()); ui.ob = { step: 1, edit: true, p: { ...p, cond: p.cond || [], inj: p.inj || [], kg: P.r1(P.currentKg(S.days, p.startKg)) } }; render(); },
  editgoals() { const g = goals(); sheet(`${head('Water and steps')}${waterByDoctor() ? '<div class="soft">Water: follow the limit your doctor gave you.</div>' : `<label class="f">Glasses of water a day<input class="in" id="g-w" inputmode="numeric" value="${g.water}"></label>`}<label class="f">Steps a day<input class="in" id="g-s" inputmode="numeric" value="${g.steps}"></label><button class="btn big" data-a="goalsok">Save</button>`); },
  goalsok() { const w = $('#g-w') ? Math.round(+$('#g-w').value) : goals().water, s = Math.round(+$('#g-s').value.replace(/,/g, '')); if (!(w >= 1 && w <= 16) || !(s >= 500 && s <= 30000)) return toast('Water 1 to 16, steps 500 to 30,000.'); store.main({ 'goals.water': w, 'goals.steps': s }); close(); },
  reload() { location.reload(); },
  backup() { download(`halfstep-backup-${P.today()}.json`, JSON.stringify(store.backup(), null, 1), 'application/json'); toast('Backup downloaded'); }, csv() { download(`halfstep-${P.today()}.csv`, csv(), 'text/csv'); toast('CSV downloaded'); },
  restore() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { const n = await store.restore(JSON.parse(await i.files[0].text())); ui.ob = null; render(); toast(`Restored ${n} days`); } catch (e) { toast(/JSON/.test(e.message) ? 'That file could not be read.' : e.message); } }; i.click(); },
  wipe() { sheet(`${head('Delete everything?')}<div class="soft">This removes every log, dish and setting${ui.sync.email ? ' from this device, your Firebase and your other devices' : ' from this device'}. It cannot be undone.</div>${ui.sync.email && ui.sync.state === 'offline' ? '<div class="err">You are offline. Go online first so the cloud copy is deleted too.</div>' : ''}<button class="btn line" data-a="backup">${I('down', 17)}Download a backup first</button><label class="f">Type DELETE to confirm<input class="in" id="dw" autocapitalize="characters" autocomplete="off"></label><div class="err" id="de" role="alert"></div><button class="btn red big" data-a="wipeok">Delete everything</button>`); },
  async wipeok(b) { if ($('#dw').value.trim().toUpperCase() !== 'DELETE') { $('#de').textContent = 'Type the word DELETE first.'; return; } b.disabled = true; try { if (ui.sync.email) await cloud.deleteAll(); else await store.wipeLocal(); close(); ui.ob = null; ui.tab = 'today'; render(); toast('Everything is deleted'); } catch (e) { b.disabled = false; $('#de').textContent = 'Could not reach Firebase, so nothing was finished. Check the internet and try again.'; } },
  fbsetup() { sheet(`${head('Connect Firebase', 'In Firebase: Project settings, Your apps, SDK setup. Copy the firebaseConfig block.')}<textarea class="in" id="fc" placeholder="const firebaseConfig = { apiKey: …" aria-label="Firebase config" data-focus></textarea><div class="err" id="fe" role="alert"></div><div class="soft sm">This is not a password. It only says which project to use. The Firestore rules protect your data.</div><button class="btn big" data-a="fbok">Connect</button>`); },
  fbok() { let c; try { c = readConfig($('#fc').value); } catch (e) { $('#fe').textContent = e.message; return; } ls.set('firebase', JSON.stringify(c)); if (cloud) return location.reload(); close(); startCloud(); render(true); },
  async signin() { if (cloud) await cloud.signIn(); }, async signout() { const n = await cloud.pending(); sheet(`${head('Sign out?')}<div class="soft">${n ? 'Some changes have not reached the cloud yet, so they stay on this device.' : 'You can keep the copy on this device, or remove it from here. The cloud copy is safe either way.'}</div><button class="btn big" data-a="outkeep">Sign out, keep data here</button>${n ? '' : '<button class="btn red" data-a="outclear">Sign out and remove from this device</button>'}`); },
  async outkeep() { close(); await cloud.signOut(); }, async outclear() { close(); await cloud.signOut(); await store.wipeLocal(); ui.ob = null; render(); },
  // setup
  obset(b) { const o = ui.ob, { k, v } = b.dataset; readSetup(); o.err = ''; if (k === 'cond' || k === 'inj') { const a = o.p[k]; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); if (k === 'cond') o.p.doctorOk = false; } else if (k === 'doctorOk') o.p.doctorOk = !o.p.doctorOk; else o.p[k] = v; render(true); },
  obback() { const o = ui.ob; o.err = ''; if (o.edit && o.step === 1) { ui.ob = null; return render(); } o.step--; render(); },
  async obnext() {
    const o = ui.ob, p = o.p; if (!readSetup()) return render(true); if (o.step < 6) { o.step++; return render(); }
    const { kg, ...keep } = p, first = !o.edit; keep.startKg = keep.startKg || kg; ui.ob = null; if (first) ui.tab = 'today'; ui.date = P.today();
    const now = P.currentKg(S.days, keep.startKg); await store.main({ profile: keep }); if (first || Math.abs(kg - now) >= 0.1) await save({ weight: { v: P.r1(kg), t: Date.now(), src: 'manual' } }, P.today()); render(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  },
};
/** Notes that went into the last copied prompt. A packet note can also hold the day and meal it was eaten. */
function askedNotes() { let a = []; try { a = JSON.parse(ls.get('asked') || '[]'); } catch (e) {} const n = S.main.notes || {}; return (a.length ? a.map(i => n[i]) : Object.values(n)).filter(Boolean); }
const waits = bc => Object.values(S.main.notes || {}).find(n => n && n.bc === bc && n.d && SLOT[n.m]);
const H = { soon, P, store, S, DEL, FOODS, byId, search, safeK, I, $, $$, esc, n0, n1, uid, qty, ls, buzz, feel, picUrl, ui, SLOT, niceDate, isToday, day, prof, goals, noK, waterByDoctor, target, targetFor, slot, nowSlot, save, look, toast, sheet, close, head, confetti, ring, numIn, val, download, mine, allFoods, foodById, diet, entry, plateText, usuals, sumK, badgesHtml, render, foodForm, readFood, stage, foodPic, pic, some, dark, clock, phone, planNotes, part, all, over, guard, cloud: () => cloud, A, rings: [], playing: () => ui.room === 'walk',
  /** The hours he is awake, [up, bed], from his sleep plan: bed can be 24.5 for half past midnight. */
  awake: () => { const s = S.main.sleep || {}, h = x => +x.slice(0, 2) + +x.slice(3) / 60; return s.up && s.bed ? [h(s.up), h(s.bed) < 12 ? h(s.bed) + 24 : h(s.bed)] : [7, 23]; } };
F = [safe, fresh, back, wake, nights, habit, smart, plus, phoneIn, rungs, scale, labs, play, workouts, coach, progress, barcode, reminders, android, road, press, orders, machine, doctor, story, rooms].map(f => f(H)); F.forEach(f => Object.assign(A, f.actions));
const walkList = () => { const w = Object.entries(day().walks || {}).filter(e => e[1]); return w.length ? `<div>${w.map(([id, x]) => `<div class="item"><span class="grow">${x.min} min walk</span><button class="icb soft" data-a="walkrm" data-k="walks" data-id="${id}" aria-label="Remove">${I('trash', 18)}</button></div>`).join('')}</div>` : ''; };

// what each button sounds like. null: the action decides, for example only after the number is right.
const VOICE = { add: 'add', usual: 'add', more: 'more', less: 'less', water: 'water', win: 'win', close: 'close', theme: 'flip', mode: 'flip', wkLow: 'flip', bump: 'tick', setv: 'tick', weightok: null, stepsok: null, walkok: null, workok: null, feelsw: null, fidrock: null, fidsquish: null, fidflick: null, hbdo: null, hbday: null, bkbig: null, slup: null, sl5: null, slin: null, slguess: null, wipe: 'no', unusual: 'gone', foodrm: 'gone' };
function touch(b) { const a = b.dataset.a, k = a in VOICE ? VOICE[a] : a === 'tab' ? 'tab' : 'tap'; if (k) feel(k, a === 'tab' ? [...Object.keys(MAIN), 'body', 'coach', 'gear'].indexOf(b.dataset.v) : a === 'more' ? +(b.parentNode.querySelector('.q') || {}).textContent || 0 : 0); again(b); }
document.addEventListener('click', async e => {
  if (e.target === $('#sheet')) return close(); const b = e.target.closest('[data-a]'); if (!b || busy) return; const f = A[b.dataset.a]; if (!f) return; touch(b);
  hand = !!b.closest('.dr'); busy = true; try { await f(b); } finally { busy = hand = false; }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.q = e.target.value; paintFound(); }
  if (e.target.id === 'ob-goal') { const p = ui.ob.p; p.goalKg = +e.target.value; $('#gk').textContent = n1(p.goalKg) + ' kg'; $('#gb').textContent = 'BMI ' + n1(P.bmi(p.goalKg, p.cm)); $('#obplan').innerHTML = planGrid(P.plan({ ...p, startKg: p.startKg || p.kg }, p.kg), p); }
});
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.isComposing || (e.target.id === 'q' || e.target.type === 'checkbox')) return; e.preventDefault(); if (e.target.id === 'note') A.noteadd(); else if (ui.ob && e.target.closest('#view')) A.obnext(); else { const s = e.target.closest('.sheet'), b = s && s.querySelector('.btn.big'); if (b && !b.classList.contains('red')) b.click(); } });
// a new day while the app stays open in the background
let lastDay = P.today(); const roll = () => { const t = P.today(); if (t !== lastDay) { if (ui.date === lastDay) ui.date = t; lastDay = t; ui.slot = null; if (!ui.ob && !$('#sheet').open) render(); } };
/** The question on Today and the sky follow the clock, also when the app was open all the time. */
let lastH = new Date().getHours(); const hour = () => { const h = new Date().getHours(); if (h === lastH) return; lastH = h; if (prof() && !ui.ob && !$('#sheet').open && !document.hidden && ui.tab === 'today' && isToday()) render(true); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { roll(); hour(); cloud && cloud.fresh(); } }); setInterval(() => { roll(); hour(); }, 60000); setInterval(() => { if (!document.hidden && cloud) cloud.fresh(); }, 300000);
addEventListener('online', shell); addEventListener('offline', shell);

/** For the Android app: hands Health Connect records to the same day documents. See healthPatches in plan.js. */
window.Halfstep = { importHealth: async r => { const p = P.healthPatches(r); for (const x of p) await store.day(x.date, x.fields); return p.length; }, back: () => F.some(f => f.back && f.back()), _test: { store, csv, get cloud() { return cloud; }, ui, render, H } };

(async () => {
  startMotion(tint, () => feel('boing', .2), ls, close); paintLook(); await store.start(); render(); window.__up = 1; goalsMet();
  setTimeout(startCloud, 60);   // the diary is on screen first, sync joins right after
  if (prof() && navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(y => y || navigator.storage.persist()).catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(r => { const go = () => (r.active || navigator.serviceWorker.controller) && (navigator.serviceWorker.controller || r.active).postMessage('keep'); go(); setTimeout(go, 4000); }).catch(() => {});
    setTimeout(() => { const V = window.__V, c = navigator.serviceWorker.controller; if (c && !/[?&]old=/.test(location.search) && ls.get('good') !== V) c.postMessage({ good: V }); }, 9000);   // this version works: keep a copy of it, for the day a newer one does not
    navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.kept) ls.set('good', e.data.kept); if (e.data === 'new') toast('A new version is ready', 'Reload', () => location.reload()); });
  }
})();
