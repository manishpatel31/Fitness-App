// The frame of the app: the bar at the top, Today with its fixed order, the pages behind the rows, and the search in Settings.
// What is where, and how it is called, comes from map.js. Rule of the house: a row with an arrow opens a page, a plus logs, and nothing on Today moves.
import { MAP, MAIN, TOP, nameOf, rootOf, find } from './map.js'; import { thali, coachFace, flame } from './scene.js'; import { calm } from './flow.js';
export default H => {
  const { P, S, I, $, esc, n0, n1, ls, ui, day, isToday, goals, noK, waterByDoctor, target, targetFor, slot, nowSlot, SLOT, niceDate, usuals, sumK, plateText, pic, some, stage, part, all, over, render, A } = H;
  const off = id => noK() && ['scale', 'tour', 'burn', 'goal', 'katori'].includes(id) || id === 'pdf' && !part('pdfLine');

  // ---------- pieces every page is made of ----------
  const isPic = x => /^</.test(x);
  /** A row that opens a page. ic: the name of an icon, or a small picture. o: { t another title, n how many are new, a another action }. */
  const to = (id, ic, s, hue = '', o = {}) => `<button class="dr ${hue}${isPic(ic) ? ' tall' : ''}" data-a="${o.a || 'go'}" data-v="${id}"><span class="ic s${isPic(ic) ? ' art' : ''}">${isPic(ic) ? ic : I(ic, 20)}</span><span class="col grow"><b>${o.t || esc(nameOf(id))}</b><span class="soft sm">${s}</span></span>${o.n ? `<span class="ln-n" aria-hidden="true">${o.n}</span>` : ''}<span class="dr-v">${I('next', 18)}</span></button>`;
  const list = (rows, t = '') => { const l = rows.filter(Boolean); return l.length ? `${t ? `<h2 class="grp-h">${t}</h2>` : ''}<section class="card grp">${l.join('')}</section>` : ''; };
  const pill = (t, a, x = '') => `<button class="do" data-a="${a}"${x}>${t}</button>`, plus = (a, n, x = '') => `<button class="do one" data-a="${a}"${x} aria-label="${n}">${I('plus', 20, 2.4)}</button>`, tick = (a = '', n = 'Done') => a ? `<button class="do ok" data-a="${a}" aria-label="${n}">${I('check', 21, 2.6)}</button>` : `<span class="do ok" role="img" aria-label="${n}">${I('check', 21, 2.6)}</span>`;
  /** One thing of the day in one line. It fills with its colour. w: 0 to 1. open: what a tap on the words does. */
  const lane = (hue, ic, n, s, w, ctrl, open) => `<div class="lane ${hue}${w >= 1 ? ' full' : ''}"><i style="transform:scaleX(${Math.max(0, Math.min(1, w || 0)).toFixed(3)})"></i>${hue === 't-water' ? '<span class="tank" aria-hidden="true"></span>' : ''}<button class="lane-t" ${open}>${I(ic, 22)}<b>${n}</b><span>${s}</span></button>${ctrl}</div>`;
  Object.assign(H, { to, list, lane, pill, plusTo: plus, tick });

  // ---------- the bar at the top ----------
  const title = () => ui.room ? nameOf(ui.room) : ui.tab === 'body' ? (noK() || ui.bdPart === 'lab' ? MAP.lab.n : MAP.scale.n) : MAIN[ui.tab] || TOP[ui.tab];
  H.bar = warn => `${ui.sub() ? `<button class="icb tb-b" data-a="goback" aria-label="Back">${I('back', 24)}</button>` : ''}<div class="tb-n" role="heading" aria-level="1"><span>${esc(title())}</span>${ui.tab === 'today' && !ui.room ? `<button class="tb-d" data-a="go" data-v="days" aria-label="${niceDate(ui.date, true)}. Open another day">${niceDate(ui.date)}</button>` : ''}</div>${warn || ''}${ui.sub() ? '' : `<button class="tb-c" data-a="tab" data-v="coach">${coachFace(32, '', 'hs-ct')}<span>Coach</span></button><button class="icb" data-a="tab" data-v="gear" aria-label="Settings">${I('gear', 22)}</button>`}`;

  // ---------- Today ----------
  let plated = {};   // what the plate showed last time, so only a new dish drops in
  function scene(d) {
    const t = targetFor(ui.date), sum = P.totals(d), left = t.kcal - sum.k, meals = ['b', 'l', 'd'].filter(x => P.foodOf(d, x).length).length, cal = f => n0(f.reduce((a, x) => a + P.kcalOf(x), 0));
    let say = t.mode === 'keep' ? 'It keeps your weight steady' : `${n0(t.lo)} to ${n0(t.hi)} is a good day`;
    if (sum.k > t.hi) say = 'A bigger day. That happens. Tomorrow’s target stays the same.'; else if (meals === 3 && sum.k < t.kcal * .7) say = 'On the low side. If you are hungry, please eat more.'; else if (sum.k >= t.lo && meals >= 2) say = 'You are in today’s range';
    const mid = noK() ? `<span class="num">${meals}</span><span>of 3 meals</span>` : `<span class="num" data-n="left">${n0(left >= 0 ? left : sum.k)}</span><span>${left >= 0 ? 'kcal left' : 'kcal eaten'}</span>`;
    const items = Object.entries(d.food || {}).filter(x => x[1]).sort((a, b) => a[1].t - b[1].t).map(([id, f]) => ({ ...f, id })), had = plated.d === ui.date ? plated.ids : {}; plated = { d: ui.date, ids: Object.fromEntries(items.map(f => [f.id, 1])) };
    const words = noK() ? '<b class="sc-b">Regular meals matter most</b><span class="sc-s">Calorie numbers are hidden. A doctor or dietitian can guide amounts.</span>' : `<b class="sc-b">${sum.k ? `<span data-n="eaten">${n0(sum.k)}</span> eaten` : 'Nothing eaten yet'}</b><button class="sc-t" data-a="go" data-v="plan">Target ${n0(t.kcal)}</button>${t.protein ? `<span>Protein <span data-n="protein">${n0(sum.p)}</span> of ${t.protein} g</span>` : ''}<span class="sc-s">${say}</span>`, cur = isToday() ? nowSlot() : '';
    return stage('<i></i>', `<div class="sc-h">${thali(items, noK() ? meals / 3 : sum.k / t.kcal, mid, !noK() && sum.k > t.hi, had)}<div class="sc-w">${words}</div><div class="only-pc sc-g"><b>${hello(d)}</b><span>${esc(line())}</span></div></div>
    <div class="meals" role="group" aria-label="Meals">${P.MEALS.map(x => { const f = P.foodOf(d, x); return `<button data-a="food" data-v="${x}" class="${f.length ? 'on' : ''}${x === cur ? ' cur' : ''}" aria-label="${SLOT[x]}, ${f.length ? 'logged' : 'not logged'}"><b>${SLOT[x]}</b><span>${f.length ? noK() ? 'Logged' : cal(f) : 'Add'}</span></button>`; }).join('')}</div>`, 'low today');
  }
  function hello(d) {
    const has = m => P.foodOf(d, m).length > 0, h = new Date().getHours(); if (!isToday()) return niceDate(ui.date, true);
    if (has('b') && has('l') && has('d')) return 'All meals are logged'; if (has('b') && has('l') && (h >= 16 || h < 3)) return 'Only dinner is left';
    return { b: 'Good morning', l: 'Good afternoon', s: 'Good evening', d: 'Good evening' }[nowSlot()];
  }
  /** The one line of the day, from the coach or from the app itself. */
  const line = () => over('checkin', () => P.checkin(S.days, P.today(), target()));

  /** "Not now" counts for today. It is kept on this device only. */
  const no = () => { try { const x = JSON.parse(ls.get('now.no')); return x && x.d === P.today() ? x.l : []; } catch (e) { return []; } };
  /** What could be asked now. Smaller numbers come first; there is one seat only, so the rest waits. */
  function queue(d) {
    const l = [], m = nowSlot(), fed = P.foodOf(d, m).length, h = new Date().getHours(), kg = d.weight && d.weight.v, hold = P.holdOn(P.today()), asks = H.asks && H.asks(), g = goals(), seen = S.main.seen || {};
    if (!noK() && !kg && !hold && !asks && h >= 4 && h < 11) l.push({ id: 'weight', at: 18, k: 'weight', pic: 'scale', t: 'Weigh yourself', s: 'Before breakfast is the most steady time', b: ['weight', 'Type it'] });
    const often = m !== 's' || Object.keys(S.days).sort().slice(-14).filter(x => P.foodOf(S.days[x], 's').length).length > 2;
    if (!fed && often) { const u = usuals(m, 1)[0], x = ` data-v="${m}"`; l.push({ id: 'meal-' + m, at: m === 's' ? 78 : 20, k: SLOT[m].toLowerCase(), pic: u ? some(u.items.map(i => ({ ...i, fid: i.id })), 2, 42) : 'food', t: esc(u ? u.n : SLOT[m]), s: u ? `${u.last ? 'Same as yesterday' : 'Your usual'}<span class="kc">, ${n0(sumK(u.items))} kcal</span>` : 'Not logged yet', b: u ? ['usual', 'Log it', ` data-id="${esc(u.id)}" data-m="${m}"`] : ['food', 'Add', x], alt: [['food', 'Something else', x], ['plopen', 'What can I eat?', x]] }); }
    if (!hold && !asks) {
      const l14 = Array.from({ length: 14 }, (_, i) => P.stepsOf(S.days[P.addDays(P.today(), -1 - i)]).v).filter(v => v > 0), av = l14.reduce((a, b) => a + b, 0) / (l14.length || 1);
      if (l14.length >= 8 && g.steps < 8000 && av >= g.steps && !seen['st' + g.steps]) l.push({ id: 'up', at: 66, k: 'your steps', pic: 'steps', hue: 't-steps', t: `Ready for ${n0(g.steps + 500)} steps?`, s: `Your average was ${n0(av)} lately`, b: ['stepup', 'Yes, raise it'], alt: [['stepno', 'Stay here']] });
      const s = P.smallStep(S.days, P.today()); if (!P.wonSmall(d)) l.push({ id: 'small', at: 80, k: 'one small task', pic: pic('sprout', 44), t: s.t, s: s.s, b: ['win', 'Did it', ` data-v="${s.id}"`] });
    }
    return [...l, ...all('now', d)].filter(x => x && !no().includes(x.id)).sort((a, b) => a.at - b.at);
  }
  H.queue = queue; let was = '', since = 0;
  function nowCard(d) {
    const x = queue(d)[0] || { id: 'rest', k: '', pic: H.habit.LAMP(true, 46), t: 'All done', s: `Nothing waits for you. ${esc(line())}`, no: 0 }; if (was && was !== x.id && !ui.entered) since = performance.now(); was = x.id;
    const one = ([a, t, v = ''], c = '') => `<button${c ? ` class="${c}"` : ''} data-a="${a}"${v}>${t}</button>`;
    return `<section class="card now" id="now" data-k="${x.id}"><div class="now-k"><span>Now${x.k ? ': ' + x.k : ''}</span>${x.no === 0 ? '' : one(['nownot', 'Not now', ` data-v="${x.id}"`])}</div><div class="now-r">${isPic(x.pic) ? x.pic : `<span class="ic ${x.hue || ''}">${I(x.pic, 22)}</span>`}<span class="col grow"><b>${x.t}</b><span class="soft">${x.s}</span></span>${x.b ? one(x.b, 'btn') : ''}</div><div class="now-a">${(x.alt || []).filter(Boolean).slice(0, 2).map(a => one(a)).join('')}</div></section>`;
  }
  // the next question takes the same seat: a second quick tap must not answer it
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#now') && performance.now() - since < 420) { e.stopPropagation(); e.preventDefault(); } }, true);

  function lanes(d) {
    const g = goals(), wa = d.water || 0, doc = waterByDoctor(), st = P.stepsOf(d), wk = P.vals(d.workouts).filter(Boolean), wm = wk.reduce((a, x) => a + (x.min || 0), 0), kg = d.weight && d.weight.v, ws = P.weights(S.days), last = ws[ws.length - 1], h = H.habit.cur(), did = h && H.habit.doneOn(d, h.id), fit = S.main.fit || {}, T = isToday();
    return `<section class="lanes" id="lanes" aria-label="${T ? 'Today' : niceDate(ui.date, true)}">${lane('t-water', 'water', 'Water', doc ? `<em data-n="water">${wa}</em> ${wa === 1 ? 'glass' : 'glasses'}` : `<em data-n="water">${wa}</em> of ${g.water}`, doc ? 0 : wa / g.water, plus('water', 'One glass of water more'), 'data-a="waterset"')}
    ${lane('t-steps', 'steps', 'Steps', `<em data-n="steps">${n0(st.v)}</em> of ${n0(g.steps)}`, st.v / g.steps, st.v >= g.steps ? tick('', 'Goal reached') : pill('Add', st.src === 'healthconnect' ? 'walk' : 'steps'), 'data-a="go" data-v="walk"')}
    ${lane('t-move', 'work', 'Workout', wk.length ? `<em data-n="work">${wm}</em> min done` : over('workoutSay', () => `${fit.min || 10} min`, d), wk.length ? 1 : 0, wk.length ? tick('workout', 'Done. See or change it') : T ? pill('Start', 'wkGo', ` data-v="${fit.min || 10}"`) : pill('Add', 'workout'), 'data-a="tab" data-v="work"')}
    ${lane('t-kilo', 'scale', 'Weight', kg ? `<em data-n="weight">${n1(kg)}</em> kg ${T ? 'today' : 'that day'}` : last ? `last ${n1(last.v)} kg` : 'not yet', kg ? 1 : 0, kg ? tick('weight', 'Logged. Change it') : pill('Add', 'weight'), 'data-a="tab" data-v="prog"')}
    ${lane('t-lamp', 'lamp', 'My habit', h ? esc(H.habit.does(h)) : 'not chosen yet', did ? 1 : 0, did ? tick('', 'Done, the lamp is lit') : h ? T ? pill('Did it', 'hbdo', ' data-v="full"') : '' : pill('Choose', 'hbedit'), 'data-a="hbopen"')}</section>`;
  }
  const past = () => `<section class="card now past" id="past"><div class="now-k"><span>${niceDate(ui.date, true)}</span></div><div class="now-r"><span class="ic">${I('edit', 21)}</span><span class="col grow"><b>An earlier day</b><span class="soft">Fill or fix it. Everything you tap here counts for that day.</span></span><button class="btn" data-a="backtoday">Back to today</button></div><div class="now-a"></div></section>`;
  /** The last seven days. Each ring shows how much of the target was logged; a tap opens that day. */
  function week() {
    const now = P.today(), r = 17, c = 2 * Math.PI * r; return `<div class="week" role="group" aria-label="Last seven days">${Array.from({ length: 7 }, (_, i) => { const d = P.addDays(now, i - 6), x = S.days[d], k = x ? P.totals(x).k : 0, n = x ? ['b', 'l', 'd'].filter(m => P.foodOf(x, m).length).length : 0, t = targetFor(d), v = Math.min(1, noK() || !t ? n / 3 : k / t.kcal), D = P.toDate(d); return `<button data-a="openday" data-v="${d}" aria-pressed="${d === ui.date}" aria-label="${niceDate(d, true)}, ${n ? n + ' of 3 meals logged' : 'no meals logged'}">${D.toLocaleDateString('en-IN', { weekday: 'short' })}<span><svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="${r}"/>${v ? `<circle class="f" cx="19" cy="19" r="${r}" stroke-dasharray="${v * c} ${c}" transform="rotate(-90 19 19)"/>` : ''}</svg>${D.getDate()}</span></button>`; }).join('')}</div>`;
  }
  const stats = () => P.stats(S.days, P.today(), goals(), H.mine().length), runOf = st => st.n ? `${st.n} ${st.n === 1 ? 'day' : 'days'} in a row` : st.best ? 'A fresh start' : 'Starts with your first log';
  const doors = () => { const st = stats(), b = all('bookLine')[0] || {}; return list([to('book', b.pic || 'book', b.s || 'One chapter a day', '', { n: b.n }), to('keep', pic('fire', 40), `${runOf(st)}, level ${st.level.n}, my habit, pause`), to('night', H.night.MOON, all('nightLine')[0] || '')]); };
  /** For two weeks after the change: the way to the list of new places, at the end of every main page. */
  const sign = () => { const d = ls.get('moved.at'); return d && P.dayGap(d, P.today()) < 14 ? `<button class="txt sign" data-a="nwopen">Cannot find something? See where it is now</button>` : ''; }; H.sign = sign;
  H.today = () => {
    const d = day(), t = targetFor(ui.date), T = isToday(), eaten = `<section class="card only-pc eat"><div class="row sp"><h2>Eaten</h2><button class="btn tint" data-a="food" data-v="${slot()}">${I('plus', 18)}Add food</button></div>${P.MEALS.map(m => { const f = P.foodOf(d, m); return `<button class="item" data-a="food" data-v="${m}">${f.length ? some(f, 2, 40) : ''}<span class="col grow"><b>${SLOT[m]}</b><span class="soft sm">${f.length ? esc(plateText(f)) : 'Not logged'}</span></span><b class="kc">${f.length ? n0(f.reduce((a, x) => a + P.kcalOf(x), 0)) : ''}</b></button>`; }).join('')}</section>`;
    return `<div class="room tdy">${scene(d)}${T ? H.planNotes(t) : ''}<div class="two-c"><div>${T ? nowCard(d) : past()}${lanes(d)}</div><div>${doors()}${week()}${eaten}${sign()}</div></div></div>`;
  };

  // ---------- behind Today ----------
  const streakCard = st => `<section class="card stk"><div class="row">${flame(58)}<div class="col grow"><b class="big-t">${st.n ? `<span data-n="streak">${st.n}</span> ${st.n === 1 ? 'day' : 'days'} in a row` : runOf(st)}</b><span class="soft sm">${st.n || !st.best ? 'One log a day keeps it. Two rest days a week never break it.' : `Your best so far is ${st.best} days. Any log starts a new one.`}</span></div></div>
  <button class="dr" data-a="badges"><span class="col grow"><span class="row sp sm"><b>Level ${st.level.n}: ${st.level.name}</b><span class="soft">${st.level.next ? st.level.next - st.level.points + ' to ' + st.level.nextName : 'Top level'}</span></span><span class="bar"><i style="width:${Math.round(st.level.part * 100)}%"></i></span></span><span class="dr-v">${I('next', 18)}</span></button></section>`;
  function smallCard() { const d = S.days[P.today()] || {}, s = P.smallStep(S.days, P.today()), won = P.wonSmall(d); return `<section class="card half" id="small"><div class="row"><span class="sway">${pic('sprout', 52)}</span><div class="col grow"><span class="soft sm b">One small task</span><b class="mid-t">${won ? esc((P.SMALL[d.win.id] || [s.t])[0]) : s.t}</b><span class="soft sm">${won ? 'Done. That is a real win.' : s.s}</span></div>${won ? tick() : `<button class="btn line" data-a="win" data-v="${s.id}">Did it</button>`}</div></section>`; }
  const proof = () => (P.proof(S.days, P.today()) || []).filter(x => !noK() || x[0] !== 'Weight');
  const keep = () => { const st = stats(), pr = proof(), h = P.holdOn(P.today()); return `<div class="room"><p class="say1">${esc(line())}</p><div class="two-c"><div class="stack">${streakCard(st)}${part('habitCard')}${part('journeyCard')}</div><div class="stack">${list([to('changed', 'spark', pr.length ? pr[0][1] : 'What is different since you began')])}${smallCard()}${list([to('pause', 'pause', h ? `On until ${niceDate(h.to)}` : 'Trip, wedding, ill. The streak is safe', '', h ? { t: 'End the pause' } : {}), to('myself', 'edit', part('noteLine')), to('toys', 'spark', 'Pop, spin and squish'), to('eggs', 'star', part('eggLine'))], 'For a hard day')}</div></div></div>`; };
  const changed = () => { const pr = proof(), shelf = part('shelfCard'); return `<div class="room stack">${shelf}${pr.length ? `<section class="card"><h2>It is working</h2>${pr.slice(0, 4).map(([a, b]) => `<div class="col"><b>${a}</b><div class="soft">${b}</div></div>`).join('')}</section>` : ''}${shelf || pr.length ? '' : '<section class="card"><h2>Give it two weeks</h2><div class="soft">Here you will see what is different since you began: weight, steps, the tape, and how the days feel.</div></section>'}</div>`; };
  const days = () => `<div class="room stack">${ui.date === P.today() ? '' : '<button class="btn" data-a="backtoday">Back to today</button>'}${part('daysCard')}</div>`;

  // ---------- the search ----------
  const hit = m => `<button class="dr" data-a="goto" data-v="${m.id}"><span class="col grow"><b>${esc(m.n)}</b><span class="soft sm">In ${esc(nameOf(m.at))}</span></span><span class="dr-v">${I('next', 18)}</span></button>`;
  const hits = q => { const l = find(q, off); return q.trim().length < 2 ? '' : `<section class="card grp" role="status">${l.map(hit).join('') || '<div class="soft dr-0">Nothing with this word. Try another one.</div>'}</section>`; };
  document.addEventListener('input', e => { if (e.target.id !== 'fq') return; const h = hits(e.target.value); $('#fr').innerHTML = h; $('#fl').hidden = !!h; });
  H.settingsPage = rows => `<div class="room"><label class="find">${I('search')}<input id="fq" type="search" autocomplete="off" placeholder="Where is…? Try: shaadi, alarm" aria-label="Search for anything in Halfstep"></label><div id="fr"></div><div id="fl">${rows}</div></div>`;

  return {
    rooms: { keep, changed, days },
    after() {
      if (ui.tab === 'today' && !ui.room && since && !calm()) { const e = $('#now .now-r'); if (e && e.dataset.at !== String(since) && performance.now() - since < 200) { e.dataset.at = since; e.animate([{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); } }
      const s = $('#view .stage.low'); if (s && watch) { watch.disconnect(); watch.observe(s); } else { if (watch) watch.disconnect(); document.body.style.removeProperty('--vh'); }
    },
    actions: {
      go(b) { const v = b.dataset.v, m = MAP[v]; if (!m) { ui.tab = v; ui.slot = null; if (v !== 'food') ui.date = P.today(); return render(); } if (!m.room) return m.a === 'go' ? A.go({ dataset: { v: m.v } }) : A[m.a]({ dataset: m.v ? { v: m.v } : {} }); if (v !== 'meal') ui.q = ''; ui.open(rootOf(v), v); if (!['days', 'meal', 'dishes'].includes(v)) ui.date = P.today(); render(); },   // only food and the list of days belong to an earlier day
      /** From the search: first the place where it lives, so that he knows it next time, then the thing itself. */
      goto(b) { const m = MAP[b.dataset.v], at = m.at; if (!m.room && m.a !== 'go' && m.a !== 'lbpart') { if (MAIN[at]) ui.tab = at; else if (MAP[at].room) ui.open(rootOf(at), at); else A.go({ dataset: { v: at } }); render(); } return A.go(b); },
      goback() { if (ui.back()) render(); },
      nownot(b) { ls.set('now.no', JSON.stringify({ d: P.today(), l: [...no(), b.dataset.v] })); all('nowNo', b.dataset.v); render(true); },
    },
  };
};
/** The valley behind a page is as tall as the words on it, also with big letters on the phone. */
const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(l => { const e = l[0].target, h = e.offsetHeight - (innerWidth < 900 ? parseFloat(getComputedStyle(e).paddingTop) - 56 : 0); if (h > 40) document.body.style.setProperty('--vh', h + 'px'); });
