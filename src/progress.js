// The page Me: the weight line, and the pages behind it: goal date, my weeks, tape measure, and the list of days.
import * as M from './measure.js';

import { mountain, donut, tapeBody, landscape, sky } from './scene.js'; import { foodPic } from './pics.js'; import chartsFor from './charts.js'; import timeline from './timeline.js'; import { segs, holdSegs } from './liquid.js';
export default H => {
  const { P, S, DEL, I, $, $$, esc, n0, n1, ls, ui, prof, goals, noK, waterByDoctor, target, targetFor, ring, niceDate, save, toast, sheet, close, head, render, A } = H;
  const signed = (v, f) => (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v));
  const seg = (act, list, on, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([v, n]) => `<button data-a="${act}" data-v="${v}" aria-pressed="${v === on}">${n}</button>`).join('')}</div>`;

  const { charts, slot, lineChart, mount, clear, after } = chartsFor(H, 'prog'), T1 = timeline(H);
  /** Redraw one card in place, and keep the keyboard on the button that was pressed. */
  function redo(card, html, b) { const el = $('#' + card), k = b && [b.dataset.a, b.dataset.v]; holdSegs(); el.outerHTML = html; mount(b ? ['mc'] : []); segs($('#' + card)); if (k) { const n = $$('#' + card + ' [data-a]').find(x => x.dataset.a === k[0] && x.dataset.v === k[1]); if (n) n.focus({ preventScroll: true }); } }

  // ---------- today's goals, as rings ----------
  function goalsCard() {
    const d = S.days[P.today()] || {}, t = targetFor(P.today()), g = goals(), k = P.totals(d).k, s = P.stepsOf(d).v, m = ['b', 'l', 'd'].filter(x => P.foodOf(d, x).length).length, w = d.water || 0;
    const one = (hue, ic, name, v, goal, id, note, act) => `<button class="goal ${hue}" data-a="${act}"${act === 'food' ? ` data-v="${H.nowSlot()}"` : ''} aria-label="${name}: ${n0(v)} of ${n0(goal)}. ${note}">${ring(92, 10, v / goal, `<span class="ic">${I(ic, 22)}</span>`)}<b class="num" data-n="g-${id}">${n0(v)}</b><span class="soft sm">of ${n0(goal)}</span><b class="sm">${name}</b><span class="soft sm">${note}</span></button>`, togo = (v, goal) => v >= goal ? 'Reached' : n0(goal - v) + ' to go';
    return `<section class="card" id="pg-g"><h2>Today’s goals</h2><div class="goals">${noK() || !t ? one('t-food', 'food', 'Meals', m, 3, 'm', togo(m, 3), 'food') : one('t-food', 'food', 'Calories', k, t.kcal, 'k', k > t.hi ? 'A bigger day' : k >= t.lo ? 'In your range' : n0(t.kcal - k) + ' left', 'food')}${one('t-steps', 'steps', 'Steps', s, g.steps, 's', togo(s, g.steps), 'pgsteps')}${waterByDoctor() ? '' : one('t-water', 'water', 'Water', w, g.water, 'w', togo(w, g.water), 'pgwater')}</div></section>`;
  }

  /** The graph again, on the same day, with the keyboard still on the button that was pressed. */
  const redraw = b => { holdSegs(); T1.redo(); segs($('#pg-w')); const n = $$('#pg-w [data-a]').find(x => x.dataset.a === b.dataset.a && x.dataset.v === b.dataset.v); if (n) n.focus({ preventScroll: true }); };

  // ---------- this week and last week ----------
  function weekCard() {
    const c = M.weekCompare(S.days, P.today()); if (!c.logged.now && !c.logged.was) return `<section class="card"><h2>This week and last week</h2><div class="soft">After a few logged days, this shows what changed.</div></section>`;
    const by = Object.fromEntries(c.rows.map(r => [r.id, r])), rows = [['weight', 'Weight, kg', n1, 0.05], ...(noK() ? [] : [['kcal', 'Calories a day', n0, 20]]), ['protein', 'Protein a day, g', n0, 1], ['steps', 'Steps a day', n0, 50], ['water', 'Glasses a day', n1, 0.1]].filter(r => by[r[0]].nNow || by[r[0]].nWas);
    const tr = (n, was, now, d) => `<tr><th scope="row">${n}</th><td>${was}</td><td>${now}</td><td><b>${d}</b></td></tr>`;
    return `<section class="card" style="gap:8px"><h2>This week and last week</h2><div class="soft sm">Seven days up to yesterday, next to the seven before. Averages use only the days you logged.</div><table class="pg-t"><thead><tr><th scope="col">Measure</th><th scope="col">Before</th><th scope="col">Now</th><th scope="col">Change</th></tr></thead><tbody>${rows.map(([id, n, f, same]) => { const r = by[id]; return tr(n, r.was === null ? '–' : f(r.was), r.now === null ? '–' : f(r.now), r.diff === null ? '–' : Math.abs(r.diff) < same ? 'Same' : signed(r.diff, f)); }).join('')}${c.work.now || c.work.was ? tr('Workout minutes', c.work.was, c.work.now, c.work.diff ? signed(c.work.diff, n0) : 'Same') : ''}${tr('Days logged', c.logged.was + ' of 7', c.logged.now + ' of 7', c.logged.diff ? signed(c.logged.diff, n0) : 'Same')}</tbody></table>${rows.some(([id]) => by[id].diff === null) ? `<div class="soft sm">A dash means too few logged days to compare fairly.${noK() ? '' : ' Food counts only days with all three meals.'}</div>` : ''}</section>`;
  }

  // ---------- milestone ----------
  function mileCard(now) {
    const t = target(), start = prof().startKg; if (t.mode !== 'lose' || noK()) return ''; const m = M.nextMilestone(start, t.goal, now); if (!m || start - m.kg < 0.3) return '';
    const total = start - m.kg, down = Math.max(0, start - now), r = P.tooFast(S.days, P.today()) ? null : M.reachRange(P.weights(S.days), m.kg, P.today()), a = r && M.roughDate(r.from, P.today()), b = r && M.roughDate(r.to, P.today());
    const when = !r ? `Slow is the plan: about ${t.perWeek.toFixed(1)} kg a week. A date guess appears after three weeks of regular weigh-ins.` : a === b ? `If the last six weeks continue, perhaps around ${a}. This is a guess, not a promise.` : `If the last six weeks continue, somewhere between ${a} and ${b}. This is a guess, not a promise.`;
    return `<section class="card" id="pg-m"><div class="row sp"><h2>${m.last ? 'Your goal' : m.nth === 1 ? 'First milestone' : 'Next milestone'}</h2><b>${n1(m.kg)} kg</b></div><div class="bar"><i style="width:${Math.max(0, Math.min(100, down / total * 100))}%"></i></div><div class="soft sm"><b>${n1(Math.min(down, total))} of ${n1(total)} kg.</b> ${when}</div>${m.nth > 1 ? '<div class="soft sm">You already passed 5% of your starting weight. That much helps blood pressure and sugar.</div>' : ''}</section>`;
  }

  // ---------- measurements ----------
  const unit = () => ls.get('unit') === 'in' ? 'in' : 'cm', U = () => unit() === 'in' ? 'inches' : 'cm', show = cm => n1(M.fromCm(cm, unit()));
  const HOW = '<b>Waist:</b> stand and breathe out normally. Put the tape halfway between your lowest rib and the top of your hip bone, about at the navel. Keep it level and snug, not tight.';
  function measCard() {
    const got = M.MEASURES.map(m => ({ ...m, r: M.readings(S.days, m.id) })), have = got.filter(m => m.r.length), can = got.filter(m => m.r.length > 1), waist = got[0].r; delete charts.mc; let chart = '', note = '';
    if (can.length) {
      const m = can.find(x => x.id === ls.get('prog.meas')) || can[0], a = m.r[0], b = m.r[m.r.length - 1];
      chart = `${can.length > 1 ? `<div class="chips pg-chips" role="group" aria-label="Measurement shown">${can.map(x => `<button class="chip" data-a="pgmeas" data-v="${x.id}" aria-pressed="${x === m}">${x.n}</button>`).join('')}</div>` : ''}${slot('mc', 160, `${m.n} in ${U()}. ${show(a.v)} on ${niceDate(a.d)}, ${show(b.v)} on ${niceDate(b.d)}.`, (W, h) => lineChart(W, h, { pts: m.r.map(p => ({ d: p.d, y: M.fromCm(p.v, unit()), tip: `${niceDate(p.d)}<br>${m.n} <b>${show(p.v)}</b> ${U()}` })), from: a.d, to: b.d, gap: 120 }))}`;
    }
    if (waist.length && !noK() && !(prof().cond || []).includes('pregnant')) { const w = M.waistNote(waist[waist.length - 1].v, prof().cm); note = `<div class="soft sm">${w.ok ? `Your waist is under half your height (${show(w.half)} ${U()}). That is a healthy place to be.` : `A good long-term aim is a waist under half your height, ${show(w.half)} ${U()} for you. No hurry. Every bit closer helps your heart and sugar.`}</div>`; }
    return `<section class="card" id="pg-b"><div class="row sp"><h2>${have.length ? 'My readings' : 'Where to measure'}</h2><button class="btn tint" data-a="pgmadd">${I('plus', 17)}Add</button></div>${tapeBody(have.length ? Object.fromEntries(have.map(m => [m.id, show(m.r[m.r.length - 1].v) + ' ' + U()])) : { chest: '', waist: '', hips: '' })}${have.length ? `<div>${`<div class="pg-mrow pg-h"><span>In ${U()}</span><span>First</span><span>Now</span><span>Change</span></div>`}${have.map(m => { const a = m.r[0], b = m.r[m.r.length - 1], c = P.r1(M.fromCm(b.v, unit()) - M.fromCm(a.v, unit())); return `<button class="pg-mrow" data-a="pgmlist" data-v="${m.id}" aria-label="${m.n}, see all readings"><b>${m.n}</b><span class="soft">${m.r.length > 1 ? show(a.v) : '–'}</span><span>${show(b.v)}</span><b>${m.r.length < 2 ? '–' : c ? signed(c, n1) : 'Same'}</b></button>`; }).join('')}</div>${chart}${note}<div class="soft sm">Tap a row to fix or remove a reading.</div>` : `<div class="row"><div class="soft">The tape often shows change before the scale does. Once every two weeks is enough. The waist matters most. The rest is optional.</div></div>`}</section>`;
  }
  function measSheet(date, only, unitNow, typed) {
    const u = unitNow || unit(), max = P.today(), d = date || max, x = (S.days[d] || {}).meas || {}, ids = only ? [only] : M.MEASURES.map(m => m.id);
    const field = id => { const m = M.measureOf(id), old = x[id] && x[id].v, r = M.readings(S.days, id).filter(p => p.d !== d), last = r.length && r[r.length - 1].v, v = typed && typed[id] !== undefined ? typed[id] : old ? n1(M.fromCm(old, u)) : ''; return `<label class="f">${m.n}${id === 'waist' || only ? '' : ', if you like'}<input class="in" id="pm-${id}" inputmode="decimal" maxlength="6" autocomplete="off" value="${esc(v)}" data-was="${old ? n1(M.fromCm(old, u)) : ''}" placeholder="${last ? 'Last ' + n1(M.fromCm(last, u)) : u === 'in' ? 'inches' : 'cm'}"></label>`; };
    sheet(`${head(only ? 'Edit ' + M.measureOf(only).n.toLowerCase() : 'Measure', only ? niceDate(d) : 'Fill in only what you measured.')}${seg('pgunit', [['cm', 'cm'], ['in', 'Inches']], u, 'Unit')}
      ${ids.includes('waist') ? `<div class="soft sm">${HOW}</div>` : ''}${field(ids[0])}${ids.length > 1 ? `<div class="two">${ids.slice(1).map(field).join('')}</div><label class="f">Day<input class="in" type="date" id="pm-date" max="${max}" value="${d}"></label>` : `<input type="hidden" id="pm-date" value="${d}">`}
      <input type="hidden" id="pm-only" value="${only || ''}"><div class="err" id="pm-e" role="alert"></div><button class="btn big" data-a="pgmsave">Save</button>${only ? `<button class="btn red" data-a="pgmrm" data-v="${only}" data-d="${d}">Remove this reading</button>` : ''}`);
  }
  const typedNow = () => Object.fromEntries(M.MEASURES.filter(m => $('#pm-' + m.id)).map(m => [m.id, $('#pm-' + m.id).value]));

  // ---------- what the last seven days were made of ----------
  function plateCard() {
    const days = M.lastDays(P.today(), 7), all = days.flatMap(d => P.foodOf(S.days[d])); if (all.length < 3) return ''; const meals = [['b', 'Breakfast', 'var(--c1)'], ['l', 'Lunch', 'var(--c2)'], ['s', 'Snack', 'var(--c3)'], ['d', 'Dinner', 'var(--c4)']].map(([m, n, c]) => ({ n, c, v: days.reduce((a, d) => a + P.foodOf(S.days[d], m).reduce((x, f) => x + (noK() ? 1 : P.kcalOf(f)), 0), 0) })), sum = meals.reduce((a, m) => a + m.v, 0), nd = days.filter(d => P.foodOf(S.days[d]).length).length;
    const by = {}; all.forEach(f => { const x = by[f.n] = by[f.n] || { f, n: 0, k: 0 }; x.n += 1; x.k += P.kcalOf(f); }); const top = Object.values(by).sort((a, b) => b.n - a.n || b.k - a.k).slice(0, 5), max = top[0].n;
    return `<section class="card" id="pg-p"><h2>My week on a plate</h2><div class="row wrap" style="gap:18px;justify-content:center">${donut(meals, noK() ? `<b class="num">${all.length}</b><span>dishes</span>` : `<b class="num">${n0(sum / nd)}</b><span>kcal a day</span>`)}<div class="col grow" style="gap:9px;min-width:150px">${meals.map(m => `<div class="row sm" style="gap:8px"><i class="key" style="background:${m.c}"></i><span class="grow">${m.n}</span><b>${sum ? Math.round(m.v / sum * 100) : 0}%</b></div>`).join('')}</div></div><hr class="hr"><b>What you had most</b>${top.map((t, i) => `<div class="row top5">${foodPic(t.f, 44)}<div class="col grow" style="gap:6px"><div class="row sp sm"><b>${esc(t.f.n)}</b><span class="soft" style="white-space:nowrap">${t.n} ${t.n === 1 ? 'time' : 'times'}</span></div><div class="bar"><i style="width:${t.n / max * 100}%;--d:${i * 80}ms"></i></div></div></div>`).join('')}</section>`;
  }

  // ---------- page ----------
  function daysCard() {
    const now = P.today(), first = Object.keys(S.days).sort()[0], days = []; for (let i = 0; i < (ui.more || 14); i++) { const d = P.addDays(now, -i); if (first && d < first && i > 6) break; days.push(d); }
    return `<section class="card" style="gap:0"><div class="dayrow h"><span>Day</span><span class="kc">kcal</span><span>Steps</span><span>Weight</span></div>${days.map(d => { const x = S.days[d], k = P.totals(x), s = P.stepsOf(x).v; return `<button class="dayrow" data-a="openday" data-v="${d}"><span>${d === now ? 'Today' : niceDate(d)}</span>${P.hasLog(x) || (x && P.vals(x.meas).some(Boolean)) ? `<span class="kc">${k.k ? n0(k.k) : '–'}</span><span>${s ? n0(s) : '–'}</span><span>${x.weight && x.weight.v ? n1(x.weight.v) : '–'}</span>` : '<span class="soft" style="grid-column:2/-1">Add something</span>'}</button>`; }).join('')}<div class="row sp" style="padding-top:8px"><span class="soft sm">Tap a day to fill or fix it.</span>${first && first < days[days.length - 1] ? '<button class="txt" data-a="moredays">Older</button>' : ''}</div></section>`;
  }
  const range = () => ({ '3m': 1, all: 1 }[ls.get('prog.range')] ? ls.get('prog.range') : '4w'), seeing = () => { const T = target(); return T.mode === 'lose' && !noK(); };
  /** The weight line on the sky: the average of seven days, a dot for each morning, and dots ahead where it goes if nothing changes. */
  function line() {
    const D = T1.data(), z = range(), n = Math.min(D.n, { '4w': 28, '3m': 91 }[z] || D.n), ds = D.days.slice(-n).map((x, i) => ({ ...x, i })), l = ds.filter(x => x.avg !== null); if (!l.length) return '';
    const on = sky(new Date().getHours() + new Date().getMinutes() / 60, H.dark())[7], col = parseInt(on.slice(1, 3), 16) > 128 ? '#C6F25E' : '#07593B', go = D.slope < -.005 && seeing() ? Math.round(n * .36) : 0, all = n - 1 + go || 1, end = l[l.length - 1].avg, to = Math.max(D.goal || 0, end + D.slope * go), vs = [...l.flatMap(x => [x.avg, x.dot]), ...(go ? [to] : [])], lo = Math.min(...vs), hi = Math.max(Math.max(...vs), lo + 1), X = i => +(i / all * 100).toFixed(2), Y = v => +(10 + (hi - v) / (hi - lo) * 78).toFixed(2), a = l[0], b = l[l.length - 1];
    return `<div class="me-l" role="img" aria-label="From ${n1(a.avg)} kilos on ${niceDate(a.d)} to ${n1(b.avg)} on average now"><svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${l.map(x => `M${X(x.i)} ${Y(x.dot)}h.01`).join('')}" stroke="${on}" stroke-opacity=".45" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${l.length > 1 ? `<path class="me-d" d="M${l.map(x => `${X(x.i)} ${Y(x.avg)}`).join('L')}" fill="none" stroke="${col}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}${go ? `<path d="M${X(b.i)} ${Y(b.avg)}L100 ${Y(to)}" fill="none" stroke="${col}" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : ''}</svg><i style="left:${X(b.i)}%;top:${Y(b.avg)}%"></i>${X(a.i) < 60 && l.length > 1 ? `<span style="left:${X(a.i)}%;top:${Y(a.avg)}%">${n1(a.avg)}</span>` : ''}</div><div class="me-x" aria-hidden="true"><span>${short(ds[0].d)}</span>${go ? `<span style="position:absolute;left:${X(n - 1)}%;transform:translateX(-50%)">Today</span><span>${short(P.addDays(P.today(), go))}</span>` : '<span>Today</span>'}</div>`;
  }
  const SD = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }), short = d => SD.format(P.toDate(d));
  function vProg() {
    clear(); const ws = P.weights(S.days), tr = P.trend(ws), now = tr.length ? tr[tr.length - 1].avg : null, last = ws[ws.length - 1], down = now === null ? 0 : P.r1(prof().startKg - now), T = P.today(), kg = ((S.days[T] || {}).weight || {}).v, w = M.readings(S.days, 'waist').pop();
    const big = down >= .1 && !noK() ? `Down ${n1(down)} kg` : last ? `${n1(last.v)} kg` : 'Your line starts here', sub = last ? `${n1(last.v)} ${last.d === T ? 'today' : `on ${niceDate(last.d)}`}, ${n1(now)} on average` : 'Two weigh-ins draw the first line. The same time each morning works best.';
    return `<div class="room">${H.stage('<i></i>', `<div class="me-h"><b class="sc-b">${big}</b><span>${sub}</span></div>${line()}${last ? seg('pgrange', [['4w', '4 weeks'], ['3m', '3 months'], ['all', 'All']], range(), 'Time shown') : ''}`, last ? 'low me' : 'low me bare')}
    <section class="lanes">${H.lane('t-kilo', 'scale', 'Weight', kg ? `<em data-n="pgkg">${n1(kg)}</em> kg today` : last ? `last ${n1(last.v)} kg` : 'not yet', kg ? 1 : 0, kg ? H.tick('pgweight', 'Logged. Change it') : H.pill('Add', 'pgweight'), 'data-a="pgweight"')}</section>
    <div class="two-c"><div>${H.list([!noK() && H.to('scale', 'body', H.part('scaleLine'), 't-kilo'), H.to('lab', 'flask', H.part('labLine'), 't-water'), seeing() && H.to('goal', 'target', goalLine(now), 't-move')])}</div><div>${H.list([H.to('weeks', 'prog', 'Graph, last week, my plate', 't-steps'), H.to('tape', 'edit', w ? `Waist ${show(w.v)} ${U()}, ${niceDate(w.d)}` : 'Once in two weeks', 't-food'), H.part('pdfLine') && H.to('pdf', 'copy', H.part('pdfLine'), 't-water')])}${H.sign()}</div></div></div>`;
  }
  const goalLine = now => { const t = target(), r = now === null || P.tooFast(S.days, P.today()) ? null : M.reachRange(P.weights(S.days), t.goal, P.today()); return r ? `${n1(t.goal)} kg, perhaps ${M.roughDate(r.from, P.today())}` : `${n1(t.goal)} kg, and when`; };
  function goalPage() {
    const tr = P.trend(P.weights(S.days)), start = prof().startKg, now = tr.length ? tr[tr.length - 1].avg : start, T = target(), climb = seeing() && start > T.goal, hr = new Date().getHours() + new Date().getMinutes() / 60, dk = H.dark(), way = kg => (start - kg) / (start - T.goal), marks = climb ? [.95, .9, .85, .8, .75, .7].map(x => start * x).filter(kg => kg > T.goal + .4).map(kg => ({ at: way(kg), done: now <= kg })) : [], left = P.r1(now - T.goal);
    return `<div class="room">${H.stage(climb ? mountain(Math.max(0, Math.min(1, way(now))), marks, n1(start), n1(T.goal), sky(hr, dk)) : landscape(hr, dk, .6, { bare: 1 }), climb ? `<b class="sc-b">${left > 0 ? `${n1(left)} kg to go` : 'Goal reached'}</b><span>${n1(now)} on average, goal ${n1(T.goal)}</span>` : `<b class="sc-b">${n1(T.goal)} kg</b><span>is what you aim for</span>`, 'climb')}<div class="two-c"><div>${H.part('futureCard')}</div><div>${mileCard(now)}${H.part('burnCard')}</div></div></div>`;
  }
  const weeksPage = () => { clear(); return `<div class="room">${T1.card()}<div class="two-c"><div>${weekCard()}${H.part('weekReview')}</div><div>${plateCard()}${goalsCard()}${H.list([H.to('days', 'book', 'A list, to fill or to fix', '', { t: 'All my days' })])}</div></div></div>`; };

  return {
    tab: { id: 'prog', label: 'Me', view: vProg }, rooms: { goal: goalPage, weeks: weeksPage, tape: () => { clear(); return `<div class="room stack">${measCard()}</div>`; } }, daysCard,
    after(tab) { if (tab === 'prog') { after(['mc']); T1.after(); } },
    actions: {
      moredays() { ui.more = (ui.more || 14) + 30; render(true); },
      pgweight() { ui.date = P.today(); A.weight(); }, pgsteps() { ui.date = P.today(); A.steps(); }, pgwater() { ui.date = P.today(); A.waterset(); },
      pgrange(b) { ls.set('prog.range', b.dataset.v); if (ui.room) return redraw(b); holdSegs(); render(true); }, pgmetric(b) { ls.set('prog.metric', b.dataset.v); redraw(b); },

      pgmeas(b) { ls.set('prog.meas', b.dataset.v); redo('pg-b', measCard(), b); },
      pgmadd() { measSheet(); },
      pgmlist(b) { const m = M.measureOf(b.dataset.v), r = M.readings(S.days, m.id).reverse(); sheet(`${head(m.n, r.length + (r.length === 1 ? ' reading' : ' readings') + ', in ' + U())}<div>${r.map(p => `<button class="item pg-read" data-a="pgmedit" data-v="${m.id}" data-d="${p.d}"><span class="grow">${niceDate(p.d)}${p.d.slice(0, 4) === P.today().slice(0, 4) ? '' : ' ' + p.d.slice(0, 4)}</span><b>${show(p.v)}</b><span class="soft">${I('edit', 18)}</span></button>`).join('')}</div>`); },
      pgmedit(b) { measSheet(b.dataset.d, b.dataset.v); },
      pgunit(b) {
        const from = unit(), to = b.dataset.v, only = $('#pm-only').value; if (from === to) return; const d = $('#pm-date').value; ls.set('unit', to);
        // what came from a saved reading is converted; what you typed yourself stays as typed
        const t = typedNow(); for (const id in t) if (t[id] === $('#pm-' + id).dataset.was) delete t[id]; measSheet(d, only, to, t); if ($('#pg-b')) redo('pg-b', measCard());
      },
      pgmsave(b) {
        const d = $('#pm-date').value, e = $('#pm-e'), f = {}, asks = []; if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > P.today()) { e.textContent = 'Please pick today or an earlier day.'; return; }
        for (const m of M.MEASURES) { const el = $('#pm-' + m.id); if (!el || !el.value.trim() || el.value.trim() === el.dataset.was) continue; const r = M.readings(S.days, m.id).filter(p => p.d !== d), near = r.filter(p => p.d < d).pop() || r[0], c = M.checkMeasure(m.id, el.value, unit(), near && near.v); if (c.err) { e.textContent = c.err; el.focus(); return; } if (c.ask) asks.push(c.ask); f['meas.' + m.id] = { v: c.cm, t: Date.now() }; }
        if (!Object.keys(f).length) { if ($('#pm-only').value) return close(); e.textContent = 'Type at least one number.'; return; }
        const key = JSON.stringify([d, typedNow()]); if (asks.length && b.dataset.sure !== key) { b.dataset.sure = key; e.textContent = asks.join(' '); return; }
        save(f, d); close(); toast('Measurement saved');
      },
      pgmrm(b) { const d = b.dataset.d, k = 'meas.' + b.dataset.v, old = S.days[d].meas[b.dataset.v]; save({ [k]: DEL }, d); close(); toast('Removed', 'Undo', () => save({ [k]: old }, d)); },
    },
  };
};
