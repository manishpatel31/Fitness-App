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
import safe from './safe.js'; import back from './back.js'; import habit from './habit.js'; import nights from './nights.js'; import smart from './smart.js'; import plus from './plus.js'; import phoneIn from './phone.js'; import wake from './wake.js'; import fresh from './fresh.js'; import rungs from './rungs.js'; import { inKatori } from './plates.js'; import android from './android.js'; import scale from './scale.js'; import labs from './labs.js';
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

const ui = { tab: 'today', date: P.today(), slot: null, q: '', group: 'usual', ob: null, sync: { state: 'none' } };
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
function sheet(html) { const d = $('#sheet'); d.innerHTML = `<div class="sheet"><i class="grab" aria-hidden="true"></i>${html}</div>`; if (!d.open) { d.style.transform = ''; d.showModal(); d.scrollTop = 0; } segs(d); const f = d.querySelector('[data-focus]'); if (f && matchMedia('(min-width:900px)').matches) f.focus(); return d; }
const close = () => { const d = $('#sheet'); if (d.open) d.close(); };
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
// Each feature file gets the helper object H and returns any of: tab {id,label,view}, actions, today(day), settings(),
// after(view), and named overrides (workoutTile, checkin, searchFoot). See src/features.md.
let F = [];
/** One broken part must never take the whole page with it: it is left out, and the rest works. */
const guard = (f, or = '') => { try { return f(); } catch (e) { console.error('Halfstep part', e); ls.set('oops', `${P.today()} ${String(e && e.message).slice(0, 160)}`); return typeof or === 'function' ? or() : or; } };
const resting = () => `<section class="card" id="resting"><div class="row"><span class="ic">${I('shield', 22)}</span><div class="col grow"><h2>This part is resting</h2><span class="soft sm">Something in it did not work just now. The rest is fine, and your data is safe.</span></div></div><button class="btn line" data-a="reload">Try again</button></section>`;
const part = (name, ...a) => F.filter(f => f[name]).map(f => guard(() => f[name](...a))).join(''), over = (name, own, ...a) => { const f = F.find(f => f[name]); return f ? guard(() => f[name](...a), own) : own(); };
const ORDER = ['today', 'food', 'work', 'prog', 'body', 'coach'];
const tabs = () => { const t = { today: 'Today', food: 'Food', prog: 'Progress' }; F.forEach(f => { if (f.tab && !(f.tab.off && f.tab.off())) t[f.tab.id] = f.tab.label; }); return ORDER.filter(k => t[k]).map(k => [k, t[k]]); };
const SYNC = { none: ['off', 'On this device'], out: ['off', 'Not signed in'], ok: ['cloud', 'Saved'], saving: ['cloud', 'Saving'], offline: ['off', 'Offline'], error: ['off', 'Sync problem'] };
const bars = {}, put = (q, h) => { if (bars[q] !== h) { bars[q] = h; $(q).innerHTML = h; } };
function shell() {
  const [ic, tx] = store.saveState.memory() || store.saveState.failed ? ['off', 'Not saving'] : navigator.onLine === false && ui.sync.state !== 'none' ? SYNC.offline : SYNC[ui.sync.state] || SYNC.none, s = `<button class="sync" data-a="tab" data-v="gear">${I(ic, 17)}<span>${tx}</span></button>`;
  put('#top', `<div class="brand"><i>Half</i>step</div>${document.body.classList.contains('setup') ? '' : s + `<button class="icb cf" data-a="tab" data-v="coach" aria-label="Coach"${ui.tab === 'coach' ? ' aria-current="page"' : ''}>${Sc.coachFace(38, '', 'hs-ct')}</button><button class="icb" data-a="tab" data-v="gear" aria-label="Settings"${ui.tab === 'gear' ? ' aria-current="page"' : ''}>${I('gear', 22)}</button>`}`);
  put('#nav', `<div class="brand"><i>Half</i>step</div><i class="pill"></i>` + [...tabs(), ['gear', 'Settings']].map(([id, n]) => `<button data-a="tab" data-v="${id}"${id === 'gear' ? ' class="navgear"' : id === 'body' || id === 'coach' ? ' class="wide"' : ''}${(phone.matches && ui.tab === 'body' ? 'prog' : ui.tab) === id ? ' aria-current="page"' : ''}>${id === 'prog' ? `<span class="only-ph nv">${I('body', 21)}Me</span><span class="only-pc nv">${I(id, 21)}${n}</span>` : I(id, 21) + n}</button>${id === 'food' ? `<button class="plusb" data-a="plus" aria-label="Add">${I('plus', 26, 2.4)}<span class="only-pc">Add</span></button>` : ''}`).join('') + s);
}
/** Everything about his body is one place with three parts. */
const meSeg = on => `<div class="seg lb-sw" role="group" aria-label="What to show about me"><button data-a="tab" data-v="prog" aria-pressed="${on === 'prog'}">Progress</button>${noK() ? '' : `<button data-a="lbpart" data-v="scale" aria-pressed="${on === 'scale'}">Scale</button>`}<button data-a="lbpart" data-v="lab" aria-pressed="${on === 'lab'}">Lab reports</button></div>`;
/** Right after the next picture on screen: the top of a page shows first, long lists and charts follow. */
const soon = f => requestAnimationFrame(() => setTimeout(f));
let drawn = '', inT = 0;
function render(keep) {
  const y = scrollY, setup = !prof() || !!ui.ob; document.body.classList.toggle('setup', setup); document.body.classList.toggle('nok', noK());
  const a = document.activeElement, typing = a && a.id && a.closest('#view') && /INPUT|TEXTAREA/.test(a.tagName) ? { id: a.id, v: a.value, s: a.selectionStart } : null;
  hold(); shell(); const was = drawn, page = setup ? 'setup' + (ui.ob ? ui.ob.step : 0) : ui.tab, ord = [...ORDER, 'gear']; ui.entered = page !== drawn; if (ui.entered) $('#view').style.setProperty('--dx', ord.includes(drawn) && ord.includes(page) ? Math.sign(ord.indexOf(page) - ord.indexOf(drawn)) : 0); if (ui.entered) { $('#view').classList.add('go-in'); clearTimeout(inT); inT = setTimeout(() => $('#view').classList.remove('go-in'), 900); } drawn = page; Sc.again(); if (ui.entered) vale.leave(); paint($('#view'), setup ? vSetup() : guard(({ today: vToday, food: vFood, gear: vSet })[ui.tab] || (F.find(f => f.tab && f.tab.id === ui.tab) || { tab: { view: vToday } }).tab.view, () => `<div class="stack">${resting()}</div>`), keep && !setup && !ui.entered);
  if (typing) { const e = document.getElementById(typing.id); if (e) { e.value = typing.v; e.focus(); try { e.setSelectionRange(typing.s, typing.s); } catch (x) {} } }
  if (ui.tab === 'food' && !setup) { if (ui.entered) soon(() => ui.tab === 'food' && paintFound()); else paintFound(); } F.forEach(f => f.after && !setup && guard(() => f.after(ui.tab))); scrollTo(0, keep ? y : 0);
  if (!setup) guard(() => { if (!scene) scene = over('roadScene', () => ({}), S.days[P.today()] || {}); vale.arrive(ui.tab, page !== was && !!was && !was.startsWith('setup'), { h: clock(), dark: dark(), days: Object.keys(S.days).length, place: scene.place || '', near: scene.near || 0 }); }); settle(ui.tab + ui.date + (setup ? 's' : ''), page !== was);
}
let queued = false;
store.onChange(why => { if (why === 'queued') { cloud && cloud.push(); return; } if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (ui.ob && (why === 'wipe' || (!ui.ob.edit && prof()))) ui.ob = null; if (!ui.ob) { render(true); celebrate(); goalsMet(); } }); });

// ---------- Today ----------
const ring = (s, w, part, inner) => { const r = (s - w) / 2, c = 2 * Math.PI * r; return `<div class="ring" style="width:${s}px;height:${s}px"><svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" stroke-width="${w}"/><circle class="f" cx="${s / 2}" cy="${s / 2}" r="${r}" stroke-width="${w}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.max(0.001, Math.min(1, part)))}" transform="rotate(-90 ${s / 2} ${s / 2})"/></svg><div>${inner}</div></div>`; };
function headline(d) {
  const has = m => P.foodOf(d, m).length > 0, h = new Date().getHours();
  if (!isToday()) return niceDate(ui.date, true);
  if (has('b') && has('l') && has('d')) return 'All meals are logged';
  if (has('b') && has('l') && (h >= 16 || h < 3)) return 'Only dinner is left';
  const s = nowSlot(); if (s !== 's' && has(s)) return SLOT[s] + ' is logged';
  return { b: 'Good morning', l: 'Good afternoon', s: 'Good evening', d: 'Good evening' }[s];
}
let plated = {};   // what the thali showed last time, so only a new dish drops in
const some = (its, n = 2, w = 34) => `<span class="pile">${[...new Map(its.map(f => [picOf(f), f])).values()].slice(0, n).map(f => foodPic(f, w)).join('')}</span>`;
function kcalCard(d, short) {
  const t = targetFor(ui.date), sum = P.totals(d), left = t.kcal - sum.k;
  const meals = ['b', 'l', 'd'].filter(x => P.foodOf(d, x).length).length;
  let say = t.mode === 'keep' ? `About ${n0(t.kcal)} keeps your weight steady.` : `Aim for about ${n0(t.kcal)}. Anywhere from ${n0(t.lo)} to ${n0(t.hi)} is a good day.`;
  if (sum.k > t.hi) say = 'A bigger day. That happens. Tomorrow’s target stays exactly the same.';
  else if (meals === 3 && sum.k < t.kcal * 0.7) say = 'That is on the low side. If you are hungry, please eat something more.';
  else if (sum.k >= t.lo && meals >= 2) say = 'You are in today’s range.';
  const icon = { b: 'rise', l: 'sun', s: 'cup', d: 'moon' }, cal = f => n0(f.reduce((a, x) => a + P.kcalOf(x), 0));
  const mid = noK() ? `<span class="num">${meals}</span><span>of 3 meals</span>` : left >= 0 ? `<span class="num" data-n="left">${n0(left)}</span><span>kcal left</span>` : `<span class="num" data-n="left">${n0(sum.k)}</span><span>kcal eaten</span>`;
  const items = Object.entries(d.food || {}).filter(x => x[1]).sort((a, b) => a[1].t - b[1].t).map(([id, f]) => ({ ...f, id })), had = plated.d === ui.date ? plated.ids : {}; plated = { d: ui.date, ids: Object.fromEntries(items.map(f => [f.id, 1])) };
  return `<div class="stack"><section class="hero${short ? noK() ? ' hero-s' : ' hero-s wide' : ''}">${Sc.thali(items, noK() ? meals / 3 : sum.k / t.kcal, mid, !noK() && sum.k > t.hi, had)}
  ${noK() ? '<div style="text-align:center"><b>Regular meals matter most</b><div class="soft sm">Calorie numbers are hidden. A doctor or dietitian can guide amounts.</div></div>' : `<div class="soft" style="text-align:center;text-wrap:balance">${say}</div>`}
  ${noK() && !t.protein ? '' : `<div class="duo"${noK() || !t.protein ? ' style="grid-template-columns:1fr"' : ''}>${noK() ? '' : `<div><span>Eaten</span><b><span data-n="eaten">${n0(sum.k)}</span> <small style="font-size:.7em;font-weight:500">kcal</small></b><div class="bar"><i style="width:${Math.min(100, sum.k / t.kcal * 100)}%"></i></div></div>`}${t.protein ? `<div><span>Protein</span><b><span data-n="protein">${n0(sum.p)}</span> <small style="font-size:.7em;font-weight:500">of ${t.protein} g</small></b><div class="bar"><i style="width:${Math.min(100, sum.p / t.protein * 100)}%"></i></div></div>` : ''}</div>`}
  <div class="meals only-ph">${P.MEALS.map(x => { const f = P.foodOf(d, x); return `<button data-a="food" data-v="${x}" class="${f.length ? 'on' : ''}" aria-label="${SLOT[x]}, ${f.length ? 'logged' : 'not logged'}"><span>${f.length ? foodPic(f[0], 46) : I(icon[x], 23)}</span><b>${SLOT[x]}</b>${f.length ? noK() ? 'Logged' : cal(f) : 'Add'}</button>`; }).join('')}</div></section>${short ? '' : `${isToday() ? `<div class="only-ph">${halfCard(d)}</div>` : ''}${usualCard(d)}`}</div>`;
}
function usualCard(d, n = 3) {
  const m = slot(), us = usuals(m, n), done = P.foodOf(d, m).length > 0;
  return `<section class="card" id="usual"><h2>${done ? SLOT[m] + ' is logged' : 'Your usual ' + (m === 's' ? 'snacks' : SLOT[m].toLowerCase())}</h2>
  ${done ? `<div class="row">${some(P.foodOf(d, m), 3, 46)}<div class="soft grow">${esc(plateText(P.foodOf(d, m)))}</div></div><button class="btn line" data-a="food" data-v="${m}">Change or add</button>` : us.map(u => `<button class="pick" data-a="usual" data-id="${esc(u.id)}" data-m="${m}">${some(u.items.map(x => ({ ...x, fid: x.id })))}<span class="grow">${esc(u.last ? 'Same as yesterday: ' + u.n : u.n)}</span><span class="k kc">${n0(sumK(u.items))}</span><span class="plus">${I('plus', 18, 2.4)}</span></button>`).join('') + `<div class="row us-f"><button class="txt" data-a="food" data-v="${m}">Something else</button>${isToday() ? part('platesLink', m) : ''}</div>`}</section>`;
}
/** The last seven days. Each ring shows how much of the target was logged; a tap opens that day. */
function weekStrip() {
  const now = P.today(), r = 18, c = 2 * Math.PI * r; return `<div class="week" role="group" aria-label="Last seven days">${Array.from({ length: 7 }, (_, i) => { const d = P.addDays(now, i - 6), x = S.days[d], k = x ? P.totals(x).k : 0, n = x ? ['b', 'l', 'd'].filter(m => P.foodOf(x, m).length).length : 0, t = targetFor(d), v = Math.min(1, noK() || !t ? n / 3 : k / t.kcal), D = P.toDate(d); return `<button data-a="openday" data-v="${d}" aria-pressed="${d === ui.date}" aria-label="${niceDate(d, true)}, ${n ? n + ' of 3 meals logged' : 'no meals logged'}">${D.toLocaleDateString('en-IN', { weekday: 'short' })}<span><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="${r}"/>${v ? `<circle class="f" cx="20" cy="20" r="${r}" stroke-dasharray="${v * c} ${c}" transform="rotate(-90 20 20)"/>` : ''}</svg>${D.getDate()}</span></button>`; }).join('')}</div>`;
}
const HUE = { scale: 't-kilo', water: 't-water', steps: 't-steps', work: 't-move' };
const tile = (ic, name, val, sub, act, extra = '', back = '') => `<section class="card tile ${HUE[ic] || ''}"><div class="row" style="gap:8px"><span class="ic">${I(ic, 22)}</span><b>${name}</b></div><div class="col" style="gap:5px">${val}<div class="soft sm">${sub}</div>${extra}</div>${act}${back}</section>`;
function tileSet(d) {
  const g = goals(), tr = P.trend(P.weights(S.days)), last = tr[tr.length - 1], w = d.weight && d.weight.v, st = P.stepsOf(d), wk = P.vals(d.workouts).filter(Boolean), wmin = wk.reduce((a, x) => a + (x.min || 0), 0), start = prof().startKg;
  const diff = last ? P.r1(start - last.avg) : 0;
  const av = tr.slice(-14).map(x => x.avg), lo = Math.min(...av), hi = Math.max(...av, lo + 0.5), line = av.length > 1 ? (p => `<svg class="spark" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><path class="under" d="M0 36L${p}L100 36z"/><path d="M${p}"/></svg>`)(av.map((v, i) => P.r1(i / (av.length - 1) * 100) + ' ' + P.r1(32 - (v - lo) / (hi - lo) * 28)).join('L')) : '';
  const wet = waterByDoctor() ? '' : Sc.sea((d.water || 0) / g.water);
  return {
  water: () => tile('water', 'Water', `<button class="num" data-a="waterset"><span data-n="water">${d.water || 0}</span> <small>${waterByDoctor() ? 'glasses' : 'of ' + g.water + ' glasses'}</small></button>`, waterByDoctor() ? 'Follow your doctor’s limit' : (d.water || 0) >= g.water ? 'Done for today' : '1 glass is about 250 ml', `<button class="btn main" data-a="water">${I('plus', 18)}One glass</button>`, '', wet),
  weight: () => tile('scale', 'Weight', `<button class="num" data-a="weight" data-n="weight">${w ? n1(w) : last ? n1(last.v) : n1(start)} <small>kg</small></button>`, last ? `Average ${n1(last.avg)}` + (diff > 0 && !noK() ? `, down ${n1(diff)}` : '') : 'Starting weight', w ? `<button class="btn" data-a="weight">${I('check', 18)}Logged</button>` : `<button class="btn" data-a="weight">Add today’s</button>`, line),
  steps: () => tile('steps', 'Steps', `<button class="num" data-a="steps" data-n="steps">${n0(st.v)}</button>`, st.src === 'healthconnect' ? 'From your phone' : st.v >= g.steps ? 'Goal reached' : 'Goal ' + n0(g.steps), `<div class="two" style="gap:8px"><button class="btn" style="padding:0 6px" data-a="steps">Total</button><button class="btn" style="padding:0 6px" data-a="walk">Walk</button></div>`, Sc.path(st.v / g.steps)),
  work: () => over('workoutTile', () => tile('work', 'Workout', `<button class="num" data-a="workout" data-n="work">${wmin} <small>min</small></button>`, wk.length ? wk.map(x => esc(x.n)).slice(-1)[0] : 'Even 5 minutes counts', wk.length ? `<button class="btn tint" data-a="workout">${I('check', 18)}Done</button>` : `<button class="btn line" data-a="workout">I did one</button>`), d) };
}
const tiles = d => `<div class="tiles">${Object.values(tileSet(d)).map(f => f()).join('')}</div>`;

// ---------- the short Today on a phone: open is what fits the hour, all the rest is one line each and opens with a tap ----------
const phone = matchMedia('(max-width:899px)'), day0 = { key: '', now: [], open: new Set(), quiet: 0 }; phone.addEventListener('change', () => prof() && render(true));
const FIRST = { b: ['usual', 'weight', 'water', 'steps', 'work'], l: ['usual', 'water', 'steps', 'work', 'weight'], s: ['usual', 'door', 'water', 'steps', 'work', 'weight'], d: ['usual', 'door', 'work', 'steps', 'water'] }, PLAY = ['news', 'half', 'up', 'road', 'streak', 'proof', 'fidget'], TILE = ['water', 'weight', 'steps', 'work'];
/** What each block is in one line: { pic or icon, title, text, ready (done for today), btn, news (something waits) }. */
function lines(d, st, pr) {
  const g = goals(), m = slot(), fed = P.foodOf(d, m), w = d.weight && d.weight.v, tr = P.trend(P.weights(S.days)), last = tr[tr.length - 1], sv = P.stepsOf(d).v, wk = P.vals(d.workouts).filter(Boolean), wm = wk.reduce((a, x) => a + (x.min || 0), 0), wa = d.water || 0, doc = waterByDoctor(), s = P.smallStep(S.days, ui.date), won = P.wonSmall(d), b = (a, t, x = '') => `<button class="btn" data-a="${a}"${x}>${t}</button>`;
  return { usual: { ic: 'food', t: fed.length ? `${SLOT[m]} is logged` : `Your usual ${m === 's' ? 'snacks' : SLOT[m].toLowerCase()}`, s: fed.length ? plateText(fed) : 'Not logged yet', ready: !!fed.length },
    half: { pic: 'sprout', t: won ? 'Half step taken' : s.t, s: won ? 'That is a real win' : 'Today’s half step', ready: won, btn: won ? '' : b('win', 'Did it', ` data-v="${s.id}"`) },
    water: { ic: 'water', hue: HUE.water, t: 'Water', s: doc ? `${wa} glasses` : `${wa} of ${g.water} glasses`, part: doc ? 0 : wa / g.water, ready: !doc && wa >= g.water, btn: b('water', I('plus', 20), ' aria-label="One glass of water more"') },
    weight: { ic: 'scale', hue: HUE.scale, t: 'Weight', s: w ? `${n1(w)} kg today` : last ? `Last: ${n1(last.v)} kg` : 'Not logged yet', ready: !!w, btn: w ? '' : b('weight', 'Add') },
    steps: { ic: 'steps', hue: HUE.steps, t: 'Steps', s: `${n0(sv)} of ${n0(g.steps)}`, part: sv / g.steps, ready: sv >= g.steps, btn: sv >= g.steps ? '' : b('walk', 'Walk') },
    work: { ic: 'work', hue: HUE.work, t: 'Workout', s: wk.length ? `${wm} min done` : 'A few minutes count', ready: !!wk.length, btn: wk.length ? '' : b('tab', 'Start', ' data-v="work"'), ...over('workoutLine', () => ({}), d) },
    ...Object.assign({}, ...F.filter(f => f.todayLines).map(f => guard(() => f.todayLines(d), () => ({})))), ...(stepUp() ? { up: { ic: 'steps', hue: HUE.steps, t: `Ready for ${n0(g.steps + 500)} steps?`, s: 'You often pass your goal' } } : {}), ...(part('doorCard', d) ? { door: {} } : {}),
    streak: { pic: 'fire', t: st.n ? `${st.n}-day streak` : 'Your streak', s: `Level ${st.level.n}: ${st.level.name}` }, ...(pr ? { proof: { pic: 'star', t: 'Proof it is working', s: pr[0][0] === 'Weight' ? 'Your weight and more' : 'Look what changed' } } : {}) };
}
function shortToday(d, st, pr) {
  const L = lines(d, st, pr), T = tileSet(d), html = { usual: () => usualCard(d, 2), door: () => part('doorCard', d), up: stepUp, half: () => halfCard(d), road: () => part('roadCard', d), news: () => part('newsCard', d), streak: () => streakCard(st), proof: () => proofCard(pr) }, m = slot(), key = ui.date + m;
  // The order is set when the page opens, and stays while you tap: nothing may jump away under a finger.
  if (day0.key !== key || ui.entered || !day0.quiet) {
    if (day0.key !== key || ui.entered) { day0.open.clear(); day0.quiet = 0; } day0.key = key; const todo = FIRST[m].filter(k => L[k] && !L[k].ready && !(k === 'work' && L.door)), t = todo.filter(k => TILE.includes(k)).slice(0, m === 'd' && todo.includes('door') && todo.includes('usual') ? 0 : 2);
    day0.now = [...todo.filter(k => !TILE.includes(k)), ...(t.length === 1 ? [...t, TILE.find(k => k !== t[0] && !L[k].ready) || TILE.find(k => k !== t[0])] : t)];
  }
  const now = day0.now.filter(k => L[k]), big = now.filter(k => !TILE.includes(k)), sm = now.filter(k => TILE.includes(k)), rest = ['usual', 'water', 'weight', 'steps', 'work'].filter(k => L[k] && !now.includes(k) && !(k === 'work' && L.door)), sort = [...rest.filter(k => !L[k].ready), ...rest.filter(k => L[k].ready)], more = PLAY.filter(k => L[k]), all = day0.open.has('play'), wait = (L.news || {}).n || 0;
  const row = k => { const x = L[k], op = day0.open.has(k); return `<div class="ln${x.ready ? ' ready' : ''}${op ? ' open' : ''}"><button class="ln-b" ${x.act ? `data-a="${x.act}"` : `data-a="unfold" data-v="${k}" aria-expanded="${op}"`}>${x.img || (x.pic ? pic(x.pic, 38) : `<span class="ic s ${x.hue || ''}">${I(x.ic, 20)}</span>`)}<span class="col grow"><b>${esc(x.t)}</b><span class="soft sm">${esc(x.s)}</span>${x.part ? `<span class="bar"><i style="width:${Math.min(100, x.part * 100).toFixed(0)}%"></i></span>` : ''}</span>${x.ready ? `<span class="ln-ok" role="img" aria-label="Done">${I('check', 17)}</span>` : ''}${x.btn ? '' : `<span class="ln-v">${I('next', 18)}</span>`}</button>${x.btn || ''}</div>${op ? `<div class="ln-in">${TILE.includes(k) ? `<div class="tiles solo">${T[k]()}</div>` : html[k]()}</div>` : ''}`; };
  // Stories, streak, level, ghost and games wait behind one line: they are there when he wants them, and never ask for anything.
  const fun = `<div class="ln ln-play${all ? ' open' : ''}"><button class="ln-b" data-a="unfold" data-v="play" aria-expanded="${all}">${(L.news || {}).img || pic('star', 38)}<span class="col grow"><b>Stories, streak and more</b><span class="soft sm">${wait ? esc(L.news.t) : st.n ? `${st.n}-day streak, level ${st.level.n}` : `Level ${st.level.n}: ${esc(st.level.name)}`}</span></span>${wait ? `<span class="ln-n" aria-hidden="true">${wait}</span>` : ''}<span class="ln-v">${I('next', 18)}</span></button></div>${all ? `<div class="ln-sub">${more.map(row).join('')}</div>` : ''}`;
  return `${big.map(k => html[k]()).join('')}${sm.length ? `<div class="tiles${sm.filter(k => k === 'weight' || k === 'steps').length === 1 ? ' solo' : ''}">${sm.map(k => T[k]()).join('')}</div>` : ''}<section class="card lines" id="rest"><h2>${m === 'd' ? 'The rest of today' : 'Also today'}</h2><div>${sort.map(row).join('')}${fun}</div><button class="txt" data-a="fulltoday" data-v="1">Open everything</button></section>`;
}
function halfCard(d) {
  if (!isToday()) return '';
  const s = P.smallStep(S.days, ui.date);
  if (P.wonSmall(d)) return `<section class="card"><div class="row"><span class="sway">${pic('sprout', 54)}</span><div class="col grow"><b>Half step taken</b><div class="soft sm">${esc((P.SMALL[d.win.id] || [s.t])[0])}. That is a real win.</div></div></div></section>`;
  return `<section class="card half"><div class="row"><span class="sway">${pic('sprout', 54)}</span><div class="col grow"><span class="eye">Today’s half step</span><b style="font:700 20px/1.2 var(--fd)">${s.t}</b><div class="soft sm">${s.s}</div></div><button class="btn" data-a="win" data-v="${s.id}">Did it</button></div></section>`;
}
function streakCard(st) {
  const lv = st.level;
  return `<section class="card"><div class="row">${Sc.flame(58)}<div class="col grow"><b style="font:700 20px/1.2 var(--fd)">${st.n ? `<span data-n="streak">${st.n}</span>-day streak` : st.best ? 'A fresh start' : 'Your streak starts today'}</b><div class="soft sm">${st.n || !st.best ? 'One log a day keeps it. Two rest days a week never break it.' : 'Your best so far is ' + st.best + ' days. Any log starts a new one.'}</div></div></div>
  <button class="col" data-a="badges" style="border:0;background:none;padding:0;text-align:left;gap:7px;width:100%;min-height:44px;justify-content:center"><span class="row sp sm" style="width:100%"><b>Level ${lv.n}: ${lv.name}</b><span class="soft">${lv.next ? lv.next - lv.points + ' to ' + lv.nextName : 'Top level'}</span></span><span class="bar" style="width:100%"><i style="width:${Math.round(lv.part * 100)}%"></i></span></button></section>`;
}
function eatenCard(d) {
  return `<section class="card only-pc" style="gap:0"><div class="row sp" style="margin-bottom:8px"><h2>Eaten</h2><button class="btn tint" data-a="food" data-v="${slot()}">${I('plus', 18)}Add food</button></div>${P.MEALS.map(m => { const f = P.foodOf(d, m); return `<button class="item" data-a="food" data-v="${m}" style="background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;width:100%">${f.length ? some(f, 2, 40) : ''}<span class="col grow"><b>${SLOT[m]}</b><span class="soft sm">${f.length ? esc(plateText(f)) : 'Not logged'}</span></span><b class="kc">${f.length ? n0(f.reduce((a, x) => a + P.kcalOf(x), 0)) : ''}</b></button>`; }).join('')}</section>`;
}
/** His average passes the goal: a small raise is offered, never forced. */
function stepUp() {
  const has = k => (S.main.seen || {})[k], g = goals(), l14 = Array.from({ length: 14 }, (_, i) => P.stepsOf(S.days[P.addDays(P.today(), -1 - i)]).v).filter(v => v > 0);
  if (l14.length >= 8 && g.steps < 8000 && l14.reduce((a, b) => a + b, 0) / l14.length >= g.steps && !has('st' + g.steps)) return `<section class="card"><div class="col"><b>Ready for ${n0(g.steps + 500)} steps?</b><div class="soft sm">You have averaged ${n0(l14.reduce((a, b) => a + b, 0) / l14.length)} lately.</div></div><div class="two"><button class="btn" data-a="stepup">Yes, raise it</button><button class="btn line" data-a="stepno">Stay here</button></div></section>`;
  return '';
}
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
let scene = null;   // the next place of the long walk, far away behind the hills
function vToday() {
  const d = day(), t = targetFor(ui.date), st = P.stats(S.days, P.today(), goals(), mine().length), pr0 = isToday() ? P.proof(S.days, ui.date) : null, pr = pr0 && noK() ? (x => x.length ? x : null)(pr0.filter(x => x[0] !== 'Weight')) : pr0;
  const h = clock(), short = phone.matches && isToday() && ls.get('today.full') !== '1';
  if (ui.entered) day0.open.clear();   // also before the picture is drawn: the ghost belongs to the folded part
  return `<div class="stack">${stage(Sc.landscape(h, dark(), P.stepsOf(d).v / goals().steps, { bare: 1, ghost: (scene = over('roadScene', () => ({}), d)).ghost, ...over('lampScene', () => ({}), d), lit: Date.now() - (H.justLit || 0) < 1500 ? 1 : 0 }), `<span class="eye">${isToday() ? niceDate(ui.date, true) : 'Editing a past day'}</span><h1>${headline(d)}</h1>${isToday() ? `<div class="soft">${esc(over('checkin', () => P.checkin(S.days, ui.date, t), t))}</div>` : `<button class="btn" data-a="backtoday">Back to today</button>`}`, 'day')}${weekStrip()}
  ${isToday() ? planNotes(t) + part('first', d) : ''}
  ${short ? kcalCard(d, true) + part('today', d) + shortToday(d, st, pr) + '</div>' : `<div class="g3 stack">${kcalCard(d)}<div class="stack only-pc" style="flex-direction:column">${eatenCard(d)}${pr ? proofCard(pr) : ''}</div><div class="stack only-pc" style="flex-direction:column">${halfCard(d)}${streakCard(st)}</div></div>
  ${isToday() ? stepUp() + part('today', d) : ''}${part('doorCard', d)}${part('roadCard', d)}${part('newsCard', d)}${tiles(d)}<div class="stack only-ph">${streakCard(st)}${pr ? proofCard(pr) : ''}</div>${isToday() && phone.matches ? '<button class="txt" data-a="fulltoday" data-v="">Make this page short again</button>' : ''}${over('fidgetRow', () => '')}</div>`}`;
}
const proofCard = pr => `<section class="card"><span class="eye">Proof it is working</span>${pr.slice(0, 2).map(([a, b]) => `<div class="col"><b>${a}</b><div class="soft">${b}</div></div>`).join('')}</section>`;

/** A striped mat on the grass. What is logged for this meal stands on it. */
const MAT = `<svg viewBox="0 0 240 64" aria-hidden="true"><path d="M34 6h172l30 50H4z" fill="#C2410C"/><path d="M62 6h20L48 56H14zM110 6h20v50H98zM158 6h20l34 50h-36z" fill="#FFD27A"/><path d="M4 56h232v4H4z" fill="#7C2D12"/></svg>`;
function foodStage(m, its) {
  const hint = { b: ['paratha', 'chai', 'banana', 'egg'], l: ['roti', 'dal', 'rice', 'mixveg'], s: ['samosa', 'chai', 'apple', 'bhuja'], d: ['roti', 'chicken', 'dal', 'salad'] }[m], got = [...new Set(its.map(x => picOf(x[1])))], show = got.length ? got.slice(-4) : hint, k = its.reduce((a, [, f]) => a + P.kcalOf(f), 0);
  return stage(`<div class="mealbox"><div class="mat">${MAT}<div class="float${got.length ? '' : ' hint'}">${show.map((p, i) => `<span style="--i:${i}">${pic(p, 62)}</span>`).join('')}</div></div></div>`, `<h1>${SLOT[m]}</h1><div class="soft">${got.length ? `${its.length} ${its.length === 1 ? 'thing' : 'things'}<span class="kc">, ${n0(k)} kcal</span>` : 'What did you have?'}</div>`, 'meal');
}

// ---------- Food ----------
let tray = {};
function vFood() {
  const d = day(), m = slot(), its = Object.entries(d.food || {}).filter(([, f]) => f && f.m === m).sort((a, b) => a[1].t - b[1].t), oil = its.some(([, f]) => f.k0), notes = Object.values(S.main.notes || {}).filter(Boolean).length, all = usuals(m, 99), us = all.slice(0, ui.allUsual === m ? 99 : 5);
  const fresh = tray.k === ui.date + m ? tray.ids : Object.fromEntries(its.map(x => [x[0], 1])); tray = { k: ui.date + m, ids: Object.fromEntries(its.map(x => [x[0], 1])) };
  const plate = `<section class="card" id="plate" style="gap:0"><div class="row sp" style="margin-bottom:8px"><h2>${isToday() ? 'Today’s' : niceDate(ui.date)} ${SLOT[m].toLowerCase()}</h2><b class="kc"><span data-n="plate">${n0(its.reduce((a, [, f]) => a + P.kcalOf(f), 0))}</span> kcal</b></div>
  ${its.length ? its.map(([id, f]) => `<div class="item${fresh[id] ? '' : ' pop'}">${foodPic(f, 48)}<div class="col grow"><b>${esc(f.n)}</b><span class="soft sm">${f.guess ? 'A guess: ' : ''}${esc(f.u)}<span class="kc">, ${n0(f.k)} kcal</span></span></div><div class="step"><button data-a="less" data-id="${id}" aria-label="Less ${esc(f.n)}">${I(f.q <= stepBy(f.u) ? 'trash' : 'minus', 18)}</button><button class="q" data-n="q${id}" data-a="qty" data-id="${id}" aria-label="Quantity of ${esc(f.n)}: ${f.q}">${qty(f.q)}</button><button data-a="more" data-id="${id}" aria-label="More ${esc(f.n)}">${I('plus', 18)}</button></div></div>`).join('') : `<div class="soft" style="padding:4px 0 2px">Nothing yet. Tap a usual, or search below. It saves by itself.</div>`}
  ${oil ? `<div class="col" style="gap:6px;padding-top:12px;border-top:1px dashed var(--rule)"><span class="soft sm">Oil in this meal</span><div class="seg">${[['less', 'Less'], ['normal', 'Normal'], ['more', 'More']].map(([v, n]) => `<button data-a="oil" data-v="${v}" aria-pressed="${oilOf(d, m) === v}">${n}</button>`).join('')}</div></div>` : ''}
  ${its.length ? `<div class="row" style="padding-top:12px"><button class="btn line grow" data-a="keep">Save as a usual</button>${isToday() ? '' : '<button class="btn grow" data-a="backday">Done</button>'}</div>` : ''}</section>`;
  const usual = `<section class="card"><h2>One tap ${m === 's' ? 'snacks' : SLOT[m].toLowerCase()}</h2>${us.map(u => `<div class="row" style="gap:6px"><button class="pick" data-a="usual" data-id="${esc(u.id)}" data-m="${m}">${some(u.items.map(x => ({ ...x, fid: x.id })))}<span class="grow">${esc(u.last ? 'Same as yesterday: ' + u.n : u.n)}</span><span class="k kc">${n0(sumK(u.items))}</span><span class="plus">${I('plus', 18, 2.4)}</span></button>${/^p:/.test(u.id) ? '' : `<button class="icb soft" data-a="unusual" data-id="${esc(u.id)}" aria-label="Remove ${esc(u.n)} from usuals">${I('x', 18)}</button>`}</div>`).join('')}${all.length > us.length ? `<button class="txt" data-a="allusual">Show ${all.length - us.length} more</button>` : ''}${isToday() && !its.length ? part('platesLink', m) : ''}</section>`;
  const book = `<section class="card" id="book"><div class="row"><span class="sway">${pic('packet', 48)}</span><div class="col grow"><h2 style="font-size:18px">Food notebook</h2><span class="soft sm">Jot dishes now. Claude turns them into data later.</span></div></div>
  <div class="row" style="gap:8px"><input class="in" id="note" placeholder="Like: office canteen thali" maxlength="200" aria-label="Dish to note"><button class="btn tint" data-a="noteadd">Note</button></div>
  ${notes ? `<div>${Object.entries(S.main.notes).filter(e => e[1]).map(([id, n]) => `<div class="item"><span class="col grow"><span>${esc(n.x)}</span>${n.bc ? `<span class="soft sm">Packet, barcode ${esc(n.bc)}</span>` : ''}</span><button class="icb soft" data-a="notedel" data-id="${id}" aria-label="Remove ${esc(n.x)}">${I('x', 18)}</button></div>`).join('')}</div>` : ''}
  <div class="two"><button class="btn line" style="padding:0 8px" data-a="prompt"${notes ? '' : ' disabled'}>${I('copy', 17)}Copy prompt</button><button class="btn line" style="padding:0 8px" data-a="paste">Paste answer</button></div></section>`;
  const find = `<section class="stack" style="gap:12px"><button class="btn line full only-ph" data-a="gobook">${I('book', 18)}Food notebook${notes ? ', ' + notes + (notes === 1 ? ' note' : ' notes') : ''}</button><div class="row" style="gap:8px"><label class="find grow">${I('search')}<input id="q" type="search" autocomplete="off" placeholder="Search, or: 2 roti, 1 dal, 3 glass pani" value="${esc(ui.q)}" aria-label="Search food"></label><button class="btn tint scan" data-a="pkscan" aria-label="Scan a packet barcode">${I('barcode', 20)}Scan</button></div>${part('foodTop')}<div class="chips scroll" id="groups"></div><section class="card" style="gap:0" id="found"></section></section>`;
  return `<div class="stack">${foodStage(m, its)}${isToday() ? '' : `<div class="row sp wrap"><b>Editing ${niceDate(ui.date, true)}</b><button class="btn tint" data-a="backtoday">Back to today</button></div>`}<div class="seg">${P.MEALS.map(x => `<button data-a="slot" data-v="${x}" aria-pressed="${x === m}">${SLOT[x]}</button>`).join('')}</div>
  <div class="g2 stack"><div class="stack">${plate}<div class="only-ph stack">${usual}</div>${find}</div><div class="stack"><div class="only-pc stack" style="flex-direction:column">${usual}</div>${book}</div></div></div>`;
}
function paintFound() {
  const el = $('#found'); if (!el) return; const q = ui.q.trim();
  $('#groups').innerHTML = q ? '' : [['usual', 'Recent'], ...(mine().length ? [['mine', 'My dishes']] : []), ...GROUPS].filter(g => !(g[0] === 'nonveg' && diet() === 'v')).map(([id, n]) => `<button class="chip" data-a="group" data-v="${id}" aria-pressed="${ui.group === id}">${pic({ usual: 'plate', mine: 'aloo', bread: 'roti', rice: 'rice', dal: 'dal', sabzi: 'mixveg', bihari: 'litti', nonveg: 'chickenleg', breakfast: 'poha', snack: 'samosa', drink: 'chai', dairy: 'dahi', fruit: 'apple', sweet: 'gulabjamun' }[id], 26)}${n}</button>`).join('');
  $('#groups').style.display = q ? 'none' : '';
  const foot = says => `<div class="item wrap" style="padding-top:12px"><span class="grow soft">${says}</span><button class="btn line" data-a="newfood">Add it myself</button><button class="btn line" data-a="noteq">Note it for Claude</button>${part('searchFoot', q)}</div>`;
  const line = q ? part('sayCard', q) : ''; if (line) { el.innerHTML = line + foot('Not right?'); return; }
  let list;
  if (q) list = search(q, [...allFoods(), ...MORE], diet()).slice(0, 30);
  else if (ui.group === 'usual') {
    const c = {}; Object.keys(S.days).sort().slice(-45).forEach(d => P.foodOf(S.days[d]).forEach(f => { if (f.fid) c[f.fid] = (c[f.fid] || 0) + 1; }));
    list = Object.keys(c).sort((a, b) => c[b] - c[a]).map(foodById).filter(Boolean).slice(0, 14);
    if (list.length < 8) list = [...new Set([...list, ...['roti', 'rice', 'arhardal', 'aloobhujia', 'dahi', 'salad', 'chai', 'sattuparatha', 'egg', 'banana'].map(i => byId[i])])].filter(f => search(f.n, [f], diet()).length).slice(0, 12);
  } else list = search('', allFoods(), diet()).filter(f => f.g === ui.group);
  el.innerHTML = `<div class="found">${list.map(f => `<div class="item">${foodPic(f, 50)}<div class="col grow"><b>${esc(f.n)} <span class="hi soft">${esc(f.hi || '')}</span></b><span class="soft sm">${esc(f.u)}<span class="kc">, ${n0(f.k)} kcal</span></span></div>${f.g === 'mine' ? `<button class="icb soft" data-a="editfood" data-id="${esc(f.id)}" aria-label="Edit ${esc(f.n)}">${I('edit', 18)}</button>` : ''}<button class="plus" style="width:44px;height:44px" data-a="add" data-id="${esc(f.id)}" aria-label="Add ${esc(f.n)}">${I('plus', 20, 2.4)}</button></div>`).join('')}</div>`
    + (q ? foot(list.length ? 'Not the one?' : 'No dish called “' + esc(q) + '” yet.') : '');
}

const PRIZE = { first: 'star', d3: 'fire', d7: 'medal', d14: 'gold', d30: 'trophy', d100: 'trophy', back: 'sprout', w10: 'target', walk10: 'shoe', work10: 'biceps', win10: 'sprout', dish: 'chole' };
const badgesHtml = st => `<div class="badges">${P.BADGES.map((b, i) => `<div class="badge${st.badges.includes(b[0]) ? '' : ' off'}"><span style="--d:${i * 60}ms">${pic(PRIZE[b[0]] || 'star', 46)}</span>${b[1]}</div>`).join('')}</div>`;

// ---------- Settings ----------
function vSet() {
  const p = prof(), t = target(), g = goals(), L = look(), y = ui.sync, on = !!cfg();
  const sync = !on ? `<div class="soft sm">Your data is only on this device now. Connect your own free Firebase project to sync phone and PC.</div><button class="btn tint" data-a="fbsetup">Connect Firebase</button>`
    : y.state === 'out' || (y.state === 'error' && !y.email) ? `<div class="soft sm">Sign in once on each device. After that it works offline too.</div>${y.err ? `<div class="err">${esc(y.err)}</div>` : ''}<button class="btn" data-a="signin">Sign in with Google</button>${FIREBASE_CONFIG ? '' : '<button class="txt" data-a="fbsetup">Change Firebase project</button>'}`
      : `<div class="row"><span class="ic">${I('cloud', 21)}</span><div class="col grow"><b style="overflow-wrap:anywhere">${esc(y.email)}</b><span class="soft sm">${{ ok: 'Everything is saved to your Firebase', saving: 'Saving…', offline: 'Offline. It will sync by itself later.', error: '' }[y.state] || ''}</span></div></div>${y.err && y.state === 'error' ? `<div class="err">${esc(y.err)}</div>` : ''}<button class="btn line" data-a="signout">Sign out</button>`;
  return `<div class="stack"><h1>Settings</h1>${store.saveState.memory() || store.saveState.failed ? `<div class="note">${I('shield')}<div>This browser is not letting the app save. You may be in a private window, or storage may be full. Download a backup before you close it.</div></div>` : ''}<div class="g3 stack">
  <section class="card"><h2>Look</h2><div class="two">${[['fresh', 'Fresh', ['#0B3B2A', '#0B7A53', '#C6F25E']], ['violet', 'Violet', ['#26125C', '#6236D9', '#FFD34E']]].map(([id, n, c]) => `<button class="opt" data-a="theme" data-v="${id}" aria-pressed="${L.theme === id}"><span style="display:flex">${c.map((x, i) => `<i style="width:16px;height:16px;border-radius:50%;background:${x};border:1px solid var(--rule);margin-left:${i ? -5 : 0}px"></i>`).join('')}</span><b>${n}</b></button>`).join('')}</div><div class="seg">${['light', 'dark', 'auto'].map(m => `<button data-a="mode" data-v="${m}" aria-pressed="${L.mode === m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div></section>
  <section class="card"><h2>Your plan</h2><div class="col" style="gap:6px">${[...(noK() ? [] : [['Daily target', t.mode === 'lose' ? n0(t.lo) + ' to ' + n0(t.hi) + ' kcal' : 'About ' + n0(t.kcal) + ' kcal, to hold']]), ['Goal weight', n1(t.goal) + ' kg'], ['Protein', t.protein ? 'about ' + t.protein + ' g' : 'As your doctor says'], ['Water', waterByDoctor() ? 'As your doctor says' : g.water + ' glasses'], ['Steps', n0(g.steps)]].map(([a, b]) => `<div class="row sp"><span class="soft">${a}</span><b>${b}</b></div>`).join('')}</div><div class="two"><button class="btn line" data-a="editplan">Edit details</button><button class="btn line" data-a="editgoals">Water, steps</button></div></section>
  <section class="card"><h2>Sync</h2>${sync}</section>
  ${part('settings')}<section class="card"><h2>Your data</h2><div class="two"><button class="btn line" style="padding:0 8px" data-a="backup">${I('down', 17)}Backup</button><button class="btn line" style="padding:0 8px" data-a="csv">${I('down', 17)}Excel (CSV)</button></div><button class="btn line" data-a="restore">${I('up', 17)}Restore a backup</button>${part('dataRow')}<button class="btn red" data-a="wipe">${I('trash', 17)}Delete everything</button></section>
  <section class="card"><h2>Good to know</h2><div class="soft sm">Dish calories are estimates for the portion shown, with 10% added so you never count too little. Your own plate can differ, so watch the weekly trend.</div><div class="soft sm">Halfstep is not medical advice. If you feel chest pain, faint, very dizzy, or have pain that stays, stop and see a doctor. In an emergency in India call 112.</div><div class="soft sm">Version ${esc(window.__V || 'dev')}</div></section></div></div>`;
}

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
  if (fresh.length > 3) return; confetti(); feel('win'); const b = P.BADGES.find(x => x[0] === fresh[0]); toast(lv ? `Level ${st.level.n}: ${st.level.name}` : `Badge: ${b[1]}. ${b[2]}.`, 'See', () => { ui.tab = 'prog'; render(); });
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
  tab(b) { ui.tab = b.dataset.v; ui.slot = null; if (ui.tab !== 'food') ui.q = ''; if (ui.tab === 'today') ui.date = P.today(); render(); },
  unfold(b) { const k = b.dataset.v, o = day0.open; o.has(k) ? o.delete(k) : o.add(k); render(true); }, fulltoday(b) { ls.set('today.full', b.dataset.v || null); day0.quiet = 0; render(); },
  close, backtoday() { ui.date = P.today(); ui.tab = 'today'; ui.slot = null; render(); }, backday() { ui.tab = 'today'; render(); },
  openday(b) { ui.date = b.dataset.v; ui.tab = 'today'; ui.slot = null; render(); },
  food(b) { ui.tab = 'food'; ui.slot = b.dataset.v; render(); }, slot(b) { ui.slot = b.dataset.v; render(true); }, group(b) { ui.group = b.dataset.v; paintFound(); },
  // food
  usual(b) {
    if (b.querySelector) fly(b.querySelector('.pic'), ui.tab === 'food' ? '.float' : '.thali');
    const m = b.dataset.m, u = findUsual(b.dataset.id, m); if (!u) return; const d = ui.date, f = {}, ids = [];
    u.items.forEach((i, n) => { const id = uid('f'); ids.push(id); f['food.' + id] = { ...entry({ id: i.id || '', n: i.n, u: i.u, k: i.k, p: i.p, oil: i.oil }, i.q, m), t: Date.now() + n }; });
     save(f, d); if (u.id.startsWith('u:')) store.main({ ['usuals.' + u.id.slice(2) + '.uses']: ((S.main.usuals[u.id.slice(2)] || {}).uses || 0) + 1 });
    toast(`${SLOT[m]} logged`, 'Undo', () => save(Object.fromEntries(ids.map(i => ['food.' + i, DEL])), d));
  },
  allusual() { ui.allUsual = slot(); render(true); },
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
  keepok() { const m = slot(), its = P.foodOf(day(), m), n = $('#un').value.trim() || plateText(its); store.main({ ['usuals.' + uid('u')]: { n, m, uses: 1, items: its.map(f => ({ id: f.fid || '', n: f.n, u: f.u, q: f.q, k: f.k0 || f.k, p: f.p || 0, oil: !!f.k0 })) } }); close(); toast('Saved. Look for it on Today.'); },
  picks(b) { const g = $('#nf-grid'), show = g.hidden; b.setAttribute('aria-expanded', show); b.textContent = show ? 'Close' : 'Change'; g.hidden = !show; if (show && !g.firstChild) { const now = $('#nf-pic').value; g.innerHTML = `<button data-a="pickpic" data-v="" aria-pressed="${!now}">Find from name</button>` + [...new Set([now, ...DISHES])].filter(Boolean).map(p => `<button data-a="pickpic" data-v="${esc(p)}" aria-pressed="${p === now}" aria-label="${esc(p.split(' ')[0])}">${pic(p, 46)}</button>`).join(''); } },
  pickpic(b) { $('#nf-pic').value = b.dataset.v; $('#nf-now').innerHTML = foodPic({ n: $('#nf-n').value, pic: b.dataset.v, bc: $('#nf-pic').dataset.bc }, 56); $('#nf-why').textContent = b.dataset.v ? 'Chosen for this dish' : 'Found from the name'; A.picks($('[data-a=picks]')); $$('#nf-grid button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  newfood() { sheet(foodForm({ n: ui.q.trim() }, 'Add a dish') + `<button class="btn big" data-a="newok">Save and add to ${SLOT[slot()].toLowerCase()}</button>`); },
  newok() { const f = readFood(); if (!f) return; const id = uid('m'); store.main({ ['foods.' + id]: f }); save({ ['food.' + uid('f')]: { ...entry({ ...f, id, g: 'mine' }, 1, slot()) } }); ui.q = ''; close(); toast(f.n + ' added'); },
  editfood(b) { const f = foodById(b.dataset.id); sheet(foodForm(f, 'Edit dish') + `<div class="two"><button class="btn red" data-a="foodrm" data-id="${esc(f.id)}">Remove</button><button class="btn" data-a="foodok" data-id="${esc(f.id)}">Save</button></div><div class="soft sm">Days you already logged stay as they are.</div>`); },
  foodok(b) { const f = readFood(); if (!f) return; const id = b.dataset.id, old = S.main.foods[id]; store.main({ ['foods.' + id]: { ...old, ...f, ...(old.per && (f.k !== old.k || f.u !== old.u) ? { per: null } : {}) } }); close(); },
  foodrm(b) { const id = b.dataset.id, old = S.main.foods[id]; store.main({ ['foods.' + id]: DEL }); close(); toast(old.n + ' removed', 'Undo', () => store.main({ ['foods.' + id]: old })); },
  // notebook
  gobook() { $('#book').scrollIntoView({ behavior: 'smooth', block: 'center' }); },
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
  bump(b) { const e = $('#' + b.dataset.id), s = +b.dataset.v, v = (val(b.dataset.id) || 0) + s; e.value = Math.max(0, Math.round(v * 10) / 10); }, setv(b) { $('#' + b.dataset.id).value = b.dataset.v; },
  weight() { const ws = P.weights(S.days), v = (day().weight && day().weight.v) || (ws.length ? ws[ws.length - 1].v : prof().startKg); sheet(`${head('Weight', isToday() ? 'Once a day is plenty. Skip it any time.' : niceDate(ui.date, true))}${numIn('wv', n1(v), 'kg', 0.1)}<div class="err" id="we" role="alert" style="text-align:center"></div><button class="btn big" data-a="weightok">Save</button>${day().weight && day().weight.v ? '<button class="btn red" data-a="weightrm">Remove this weigh-in</button>' : ''}`); },
  weightok(b) { const v = val('wv'), ws = P.weights(S.days).filter(w => w.d !== ui.date), near = ws.length ? ws[ws.length - 1].v : prof().startKg; if (!(v >= 30 && v <= 250)) { $('#we').textContent = 'Please enter kg, from 30 to 250.'; return; } if (Math.abs(v - near) > 4 && b.dataset.sure !== String(v)) { $('#we').textContent = `That is ${n1(Math.abs(v - near))} kg from your last one. Tap Save again if it is right.`; b.dataset.sure = String(v); return; } save({ weight: { v: P.r1(v), t: Date.now(), src: 'manual' } }); close(); feel('done'); toast('Weight saved'); },
  weightrm() { const old = day().weight, d = ui.date; save({ weight: DEL }); close(); toast('Removed', 'Undo', () => save({ weight: old }, d)); },
  water() { const n = (day().water || 0) + 1, d = ui.date;  save({ water: n }); toast(n + (n === 1 ? ' glass' : ' glasses'), 'Undo', () => save({ water: n - 1 }, d)); },
  waterset() { sheet(`${head('Water', 'Glasses of about 250 ml')}${numIn('wa', day().water || 0, 'glasses', 1)}<button class="btn big" data-a="waterok">Save</button>`); }, waterok() { const v = Math.round(val('wa')); if (!(v >= 0 && v <= 40)) return; save({ water: v }); close(); },
  steps() { const s = P.stepsOf(day()); if (s.src === 'healthconnect') return toast('Your phone counts these by itself.'); sheet(`${head('Total steps today', 'Copy the number from your phone or band.')}${numIn('sv', s.v || '', 'steps', 500)}<button class="btn big" data-a="stepsok">Save</button>${walkList()}`); },
  stepsok() { const v = Math.round(val('sv')); if (!(v >= 0 && v < 200000)) return; save({ 'steps.manual': { v, t: Date.now() } }); close(); feel('done'); },
  walk() { sheet(`${head('Add a walk', 'About 100 steps a minute at an easy pace.')}<div class="chips">${[5, 10, 15, 20, 30, 45, 60].map(m => `<button class="chip" style="flex:1 0 28%" data-a="walkok" data-v="${m}">${m} min</button>`).join('')}</div><div class="row"><input class="in" id="wm" inputmode="numeric" placeholder="Other minutes" aria-label="Minutes"><button class="btn" data-a="walkok">Add</button></div>${walkList()}`); },
  walkok(b) { const m = Math.round(b.dataset.v ? +b.dataset.v : val('wm')), d = ui.date; if (!(m > 0 && m <= 600)) return; const id = uid('w'); save({ ['walks.' + id]: { min: m, steps: m * 100, src: 'manual', t: Date.now() } }); close(); feel('done'); toast(`${m} min walk added`, 'Undo', () => save({ ['walks.' + id]: DEL }, d)); },
  walkrm(b) { save({ [b.dataset.k + '.' + b.dataset.id]: DEL }); close(); },
  workout() { const w = Object.entries(day().workouts || {}).filter(e => e[1]); sheet(`${head('Log a workout', 'Yoga, stretching, a game. It all counts.')}<div class="chips">${[5, 10, 20, 30, 45].map(m => `<button class="chip" style="flex:1 0 28%" data-a="workok" data-v="${m}">${m} min</button>`).join('')}</div><label class="f">What was it?<input class="in" id="wn" maxlength="60" placeholder="Stretching, yoga, badminton"></label>${w.length ? `<div>${w.map(([id, x]) => `<div class="item"><span class="grow">${esc(x.n)}, ${x.min} min</span><button class="icb soft" data-a="walkrm" data-k="workouts" data-id="${id}" aria-label="Remove">${I('trash', 18)}</button></div>`).join('')}</div>` : ''}<div class="soft sm">Pain, dizziness or chest tightness means stop. If it stays, see a doctor.</div>`); },
  workok(b) { const id = uid('k'), d = ui.date, n = $('#wn').value.trim() || 'Workout'; save({ ['workouts.' + id]: { min: +b.dataset.v, n, src: 'manual', t: Date.now() } }); close(); feel('done'); toast('Workout logged', 'Undo', () => save({ ['workouts.' + id]: DEL }, d)); },
  win(b) { const d = ui.date; save({ win: { id: b.dataset.v, done: true, t: Date.now() } });  confetti(); toast('Half step taken', 'Undo', () => save({ win: DEL }, d)); },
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
    const { kg, ...keep } = p, first = !o.edit; keep.startKg = keep.startKg || kg; ui.ob = null; ui.tab = first ? 'today' : 'gear'; ui.date = P.today();
    const now = P.currentKg(S.days, keep.startKg); await store.main({ profile: keep }); if (first || Math.abs(kg - now) >= 0.1) await save({ weight: { v: P.r1(kg), t: Date.now(), src: 'manual' } }, P.today()); render(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  },
};
/** Notes that went into the last copied prompt. A packet note can also hold the day and meal it was eaten. */
function askedNotes() { let a = []; try { a = JSON.parse(ls.get('asked') || '[]'); } catch (e) {} const n = S.main.notes || {}; return (a.length ? a.map(i => n[i]) : Object.values(n)).filter(Boolean); }
const waits = bc => Object.values(S.main.notes || {}).find(n => n && n.bc === bc && n.d && SLOT[n.m]);
const H = { soon, P, store, S, DEL, FOODS, byId, search, safeK, I, $, $$, esc, n0, n1, uid, qty, ls, buzz, feel, picUrl, ui, SLOT, niceDate, isToday, day, prof, goals, noK, waterByDoctor, target, targetFor, slot, nowSlot, save, look, toast, sheet, close, head, confetti, ring, tile, numIn, val, download, mine, allFoods, foodById, diet, entry, plateText, usuals, sumK, badgesHtml, proofCard, render, foodForm, readFood, stage, meSeg, foodPic, pic, dark, part, guard, cloud: () => cloud, A, rings: [], playing: () => !phone.matches || ls.get('today.full') === '1' || day0.open.has('play'),
  /** The hours he is awake, [up, bed], from his sleep plan: bed can be 24.5 for half past midnight. */
  awake: () => { const s = S.main.sleep || {}, h = x => +x.slice(0, 2) + +x.slice(3) / 60; return s.up && s.bed ? [h(s.up), h(s.bed) < 12 ? h(s.bed) + 24 : h(s.bed)] : [7, 23]; } };
F = [safe, fresh, back, wake, nights, habit, smart, plus, phoneIn, rungs, scale, labs, play, workouts, coach, progress, barcode, reminders, android, road, press, orders, machine, doctor, story].map(f => f(H)); F.forEach(f => Object.assign(A, f.actions));
const walkList = () => { const w = Object.entries(day().walks || {}).filter(e => e[1]); return w.length ? `<div>${w.map(([id, x]) => `<div class="item"><span class="grow">${x.min} min walk</span><button class="icb soft" data-a="walkrm" data-k="walks" data-id="${id}" aria-label="Remove">${I('trash', 18)}</button></div>`).join('')}</div>` : ''; };

// what each button sounds like. null: the action decides, for example only after the number is right.
const VOICE = { add: 'add', usual: 'add', more: 'more', less: 'less', water: 'water', win: 'win', close: 'close', theme: 'flip', mode: 'flip', wkLow: 'flip', bump: 'tick', setv: 'tick', weightok: null, stepsok: null, walkok: null, workok: null, feelsw: null, fidrock: null, fidsquish: null, fidflick: null, hbdo: null, hbday: null, bkbig: null, slup: null, sl5: null, slin: null, slguess: null, wipe: 'no', unusual: 'gone', foodrm: 'gone' };
function touch(b) { const a = b.dataset.a, k = a in VOICE ? VOICE[a] : a === 'tab' ? 'tab' : 'tap'; if (k) feel(k, a === 'tab' ? [...ORDER, 'gear'].indexOf(b.dataset.v) : a === 'more' ? +(b.parentNode.querySelector('.q') || {}).textContent || 0 : 0); again(b); }
for (const n of ['pointerdown', 'click']) document.addEventListener(n, e => { if (e.target.closest && e.target.closest('#view')) day0.quiet = 1; }, true);
document.addEventListener('click', async e => {
  if (e.target === $('#sheet')) return close(); const b = e.target.closest('[data-a]'); if (!b || busy) return; const f = A[b.dataset.a]; if (!f) return; touch(b);
  busy = true; try { await f(b); } finally { busy = false; }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.q = e.target.value; paintFound(); }
  if (e.target.id === 'ob-goal') { const p = ui.ob.p; p.goalKg = +e.target.value; $('#gk').textContent = n1(p.goalKg) + ' kg'; $('#gb').textContent = 'BMI ' + n1(P.bmi(p.goalKg, p.cm)); $('#obplan').innerHTML = planGrid(P.plan({ ...p, startKg: p.startKg || p.kg }, p.kg), p); }
});
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.isComposing || (e.target.id === 'q' || e.target.type === 'checkbox')) return; e.preventDefault(); if (e.target.id === 'note') A.noteadd(); else if (ui.ob && e.target.closest('#view')) A.obnext(); else { const s = e.target.closest('.sheet'), b = s && s.querySelector('.btn.big'); if (b && !b.classList.contains('red')) b.click(); } });
// a new day while the app stays open in the background
let lastDay = P.today(); const roll = () => { const t = P.today(); if (t !== lastDay) { if (ui.date === lastDay) ui.date = t; lastDay = t; ui.slot = null; if (!ui.ob && !$('#sheet').open) render(); } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { roll(); if (phone.matches && prof() && !ui.ob && ui.tab === 'today' && isToday() && !$('#sheet').open && day0.key && day0.key !== ui.date + slot()) { day0.quiet = 0; render(true); } cloud && cloud.fresh(); } }); setInterval(roll, 60000); setInterval(() => { if (!document.hidden && cloud) cloud.fresh(); }, 300000);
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
