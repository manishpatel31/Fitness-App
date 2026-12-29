// Progress tab: weight trend, day by day charts, this week against last week, body measurements, days list, badges.
import * as M from './measure.js';

import { mountain, donut, tapeBody, landscape, sky } from './scene.js'; import { foodPic, picOf } from './pics.js'; import { drawLine } from './flow.js'; import { segs, holdSegs } from './liquid.js';
export default H => {
  const { P, S, DEL, I, $, $$, esc, n0, n1, ls, ui, prof, goals, noK, waterByDoctor, target, targetFor, ring, niceDate, save, toast, sheet, close, head, mine, badgesHtml, proofCard, render, A } = H;
  const SD = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }), short = d => SD.format(P.toDate(d)), signed = (v, f) => (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v));
  const pick = (k, list, own) => { const v = ls.get(k); return list.includes(v) ? v : own; };
  const seg = (act, list, on, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([v, n]) => `<button data-a="${act}" data-v="${v}" aria-pressed="${v === on}">${n}</button>`).join('')}</div>`;

  // ---------- charts: drawn after the page is laid out, so the text keeps its size on every screen ----------
  let charts = {}; const seen = new Map();
  const slot = (id, h, label, draw) => { charts[id] = draw; return `<div class="chart pg-chart" id="${id}" tabindex="0" role="group" aria-label="${esc(label)} Use the left and right arrow keys to read each point." style="height:${h}px"></div>`; };
  const grid = (ts, y, l, W, r, f = v => n0(v)) => ts.map(v => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)"/><text x="${l - 7}" y="${y(v) + 4}" text-anchor="end">${f(v)}</text>`).join('');
  const cursor = (t, b) => `<g class="pg-cur" style="display:none"><line y1="${t}" y2="${b}" stroke="var(--ink)" stroke-dasharray="3 3"/><circle r="5" fill="var(--go)" stroke="var(--card)" stroke-width="2"/></g>`;

  /** pts: [{ d, y (line), dot, tip }]. gap: days without a reading that break the line. */
  function lineChart(W, h, { pts, from, to, goal, goalText, gap, dots }) {
    const l = 36, r = 12, t = 10, b = 24, vs = pts.flatMap(p => dots ? [p.y, p.dot] : [p.y]); let lo = Math.min(...vs), hi = Math.max(...vs);
    const showGoal = goal && goal <= hi + 0.5 && goal >= lo - Math.max(1.5, (hi - lo) * 0.6); if (showGoal) { lo = Math.min(lo, goal); hi = Math.max(hi, goal); }
    const ts = M.ticks(lo - 0.2, Math.max(hi + 0.2, lo + 1.6)), y0 = ts[0], y1 = ts[ts.length - 1], span = Math.max(1, P.dayGap(from, to)), x = d => l + P.dayGap(from, d) * (W - l - r) / span, y = v => t + (y1 - v) * (h - t - b) / (y1 - y0);
    const xs = pts.map(p => x(p.d)), end = pts[pts.length - 1], rs = pts.length > 150 ? 1.7 : pts.length > 60 ? 2.1 : 2.7;
    const svg = `<svg width="${W}" height="${h}" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--go)" stop-opacity=".34"/><stop offset="1" stop-color="var(--go)" stop-opacity="0"/></linearGradient></defs>${grid(ts, y, l, W, r)}${M.runs(pts, gap).filter(q => q.length > 1).map(q => `<path class="under" d="M${x(q[0].d).toFixed(1)} ${h - b}L${q.map(p => x(p.d).toFixed(1) + ' ' + y(p.y).toFixed(1)).join('L')}L${x(q[q.length - 1].d).toFixed(1)} ${h - b}z" fill="url(#lg)"/>`).join('')}${dots ? pts.map((p, i) => `<circle cx="${xs[i].toFixed(1)}" cy="${y(p.dot).toFixed(1)}" r="${rs}" fill="var(--faint)" fill-opacity=".5"/>`).join('') : ''}
      ${showGoal ? `<line x1="${l}" x2="${W - r}" y1="${y(goal)}" y2="${y(goal)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${l + 4}" y="${y(goal) + (y(goal) < 26 ? 15 : -6)}" class="pg-ink">${goalText}</text>` : ''}
      ${M.runs(pts, gap).map(run => run.length > 1 ? `<polyline points="${run.map(p => x(p.d).toFixed(1) + ',' + y(p.y).toFixed(1)).join(' ')}" fill="none" stroke="var(--go)" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" pathLength="1" class="ink"/>` : `<circle cx="${x(run[0].d)}" cy="${y(run[0].y)}" r="3.5" fill="var(--go)"/>`).join('')}${dots ? '' : pts.map((p, i) => `<circle cx="${xs[i]}" cy="${y(p.y)}" r="3.5" fill="var(--go)"/>`).join('')}
      <circle class="end" cx="${x(end.d)}" cy="${y(end.y)}" r="5" fill="var(--go)" stroke="var(--card)" stroke-width="2"/><text x="${l}" y="${h - 6}">${short(from)}</text>${span > 45 && W > 420 ? `<text x="${(l + W - r) / 2}" y="${h - 6}" text-anchor="middle">${short(P.addDays(from, Math.round(span / 2)))}</text>` : ''}<text x="${W - r}" y="${h - 6}" text-anchor="end">${to === P.today() ? 'Today' : short(to)}</text>${cursor(t, h - b)}</svg>`;
    return { svg, pts: pts.map((p, i) => ({ x: xs[i], y: y(p.y), tip: p.tip })) };
  }
  /** cols: [{ v or null, lo, hi, tip, label }]. line: one goal for all of them. lo and hi draw the range behind each bar. */
  function barChart(W, h, { cols, line, f }) {
    const l = 42, r = 6, t = 10, b = 24, top = Math.max(1, line || 0, ...cols.map(c => Math.max(c.v || 0, c.hi || 0))), ts = M.ticks(0, top), y1 = ts[ts.length - 1], g = (W - l - r) / cols.length, bw = Math.min(26, Math.max(3, g * 0.62)), y = v => t + (1 - v / y1) * (h - t - b), q = Math.min(4, bw / 2);
    const xs = cols.map((c, i) => l + g * i + g / 2), base = h - b;
    const svg = `<svg width="${W}" height="${h}" aria-hidden="true">${grid(ts, y, l, W, r, f)}<g opacity=".4">${cols.map((c, i) => c.hi ? `<rect x="${(l + g * i).toFixed(1)}" width="${(g + 0.3).toFixed(1)}" y="${y(c.hi).toFixed(1)}" height="${(y(c.lo) - y(c.hi)).toFixed(1)}" fill="var(--gold)"/>` : '').join('')}</g>
      ${cols.map((c, i) => { if (!c.v) return ''; const Y = y(c.v), k = Math.min(q, base - Y), X = xs[i] - bw / 2; return `<path d="M${X.toFixed(1)} ${base}V${(Y + k).toFixed(1)}q0-${k} ${k}-${k}h${(bw - 2 * k).toFixed(1)}q${k} 0 ${k} ${k}V${base}z" fill="var(--go)" class="grow-up" style="animation-delay:${i * 22}ms;transform-origin:0 ${base}px"/>`; }).join('')}
      ${line ? `<line x1="${l}" x2="${W - r}" y1="${y(line)}" y2="${y(line)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/>` : ''}${cols.map((c, i) => c.label ? `<text x="${i === cols.length - 1 ? W - r : i ? xs[i] : l}" y="${h - 6}" text-anchor="${i === cols.length - 1 ? 'end' : i ? 'middle' : 'start'}">${c.label}</text>` : '').join('')}${cursor(t, base)}</svg>`;
    return { svg, pts: cols.map((c, i) => ({ x: xs[i], y: c.v ? y(c.v) : null, tip: c.tip })) };
  }
  /** fresh: the chart ids that should draw themselves in. A plain redraw, or a new window size, stays still. */
  function mount(fresh = []) {
    const all = Object.keys(charts).map(id => [id, document.getElementById(id)]).filter(x => x[1]).map(([id, el]) => [id, el, el.clientWidth, el.clientHeight]).filter(x => x[2]);
    for (const [id, el, W, h] of all) {
      const { svg, pts } = charts[id](W, h); el.innerHTML = svg + '<div class="tip" role="status" hidden></div>'; el.classList.toggle('fresh', fresh.includes(id)); if (fresh.includes(id)) drawLine(el);
      const cur = el.querySelector('.pg-cur'), tip = el.querySelector('.tip'); let at = -1;
      const show = i => { at = i; const p = pts[i]; cur.style.display = ''; const ln = cur.firstChild, c = cur.lastChild; ln.setAttribute('x1', p.x); ln.setAttribute('x2', p.x); c.style.display = p.y === null ? 'none' : ''; c.setAttribute('cx', p.x); c.setAttribute('cy', p.y || 0); tip.hidden = false; tip.innerHTML = p.tip; const w = tip.offsetWidth / 2; tip.style.left = Math.max(w, Math.min(W - w, p.x)) + 'px'; tip.style.top = p.y !== null && p.y < tip.offsetHeight + 12 && p.x > w && p.x < W - w ? h - 24 - tip.offsetHeight + 'px' : '0'; };
      const hide = () => { at = -1; cur.style.display = 'none'; tip.hidden = true; };
      el.onpointermove = el.onpointerdown = e => { const x = e.clientX - el.getBoundingClientRect().left; let n = 0; pts.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(pts[n].x - x)) n = i; }); show(n); };
      el.onpointerleave = e => { if (e.pointerType !== 'touch') hide(); }; el.onblur = hide;
      el.onkeydown = e => { const last = pts.length - 1, to = { ArrowLeft: at < 0 ? last : Math.max(0, at - 1), ArrowRight: at < 0 ? 0 : Math.min(last, at + 1), Home: 0, End: last }[e.key]; if (to !== undefined) { e.preventDefault(); show(to); } else if (e.key === 'Escape') hide(); };
      seen.set(id, W);
    }
  }
  let later = false; const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (!later && ui.tab === 'prog' && Object.keys(charts).some(id => { const e = document.getElementById(id); return e && e.clientWidth && e.clientWidth !== seen.get(id); })) mount(); });
  /** Redraw one card in place, and keep the keyboard on the button that was pressed. */
  function redo(card, html, b) { const el = $('#' + card), k = b && [b.dataset.a, b.dataset.v]; holdSegs(); el.outerHTML = html; mount(b ? { 'pg-w': ['wc'], 'pg-d': ['dc'], 'pg-b': ['mc'] }[card] : []); segs($('#' + card)); if (k) { const n = $$('#' + card + ' [data-a]').find(x => x.dataset.a === k[0] && x.dataset.v === k[1]); if (n) n.focus({ preventScroll: true }); } }

  // ---------- today's goals, as rings ----------
  function goalsCard() {
    const d = S.days[P.today()] || {}, t = targetFor(P.today()), g = goals(), k = P.totals(d).k, s = P.stepsOf(d).v, m = ['b', 'l', 'd'].filter(x => P.foodOf(d, x).length).length, w = d.water || 0;
    const one = (hue, ic, name, v, goal, id, note, act) => `<button class="goal ${hue}" data-a="${act}"${act === 'food' ? ` data-v="${H.nowSlot()}"` : ''} aria-label="${name}: ${n0(v)} of ${n0(goal)}. ${note}">${ring(92, 10, v / goal, `<span class="ic">${I(ic, 22)}</span>`)}<b class="num" data-n="g-${id}">${n0(v)}</b><span class="soft sm">of ${n0(goal)}</span><b class="sm">${name}</b><span class="soft sm">${note}</span></button>`, togo = (v, goal) => v >= goal ? 'Reached' : n0(goal - v) + ' to go';
    return `<section class="card" id="pg-g"><h2>Today’s goals</h2><div class="goals">${noK() || !t ? one('t-food', 'food', 'Meals', m, 3, 'm', togo(m, 3), 'food') : one('t-food', 'food', 'Calories', k, t.kcal, 'k', k > t.hi ? 'A bigger day' : k >= t.lo ? 'In your range' : n0(t.kcal - k) + ' left', 'food')}${one('t-steps', 'steps', 'Steps', s, g.steps, 's', togo(s, g.steps), 'pgsteps')}${waterByDoctor() ? '' : one('t-water', 'water', 'Water', w, g.water, 'w', togo(w, g.water), 'pgwater')}</div></section>`;
  }

  // ---------- weight ----------
  const RANGE = [['4w', '4 weeks'], ['3m', '3 months'], ['all', 'All']];
  function weightCard() {
    const all = P.trend(P.weights(S.days)), rg = pick('prog.range', ['4w', '3m', 'all'], '4w'), now = P.today(), start = rg === 'all' ? '' : P.addDays(now, rg === '4w' ? -27 : -90), t = all.filter(x => x.d >= start && x.d <= now); let body;
    delete charts.wc;
    if (all.length < 2) body = `<div class="soft">${all.length ? 'One weigh-in is saved. One more starts the line.' : 'Two weigh-ins draw the first line.'} Same time each morning works best.</div>`;
    else if (!t.length) body = `<div class="soft">No weigh-ins in this time. Pick a longer range to see the older ones.</div>`;
    else {
      const a = t[0], b = t[t.length - 1], ch = P.r1(b.avg - a.avg), T = target(), goal = T.mode === 'lose' || T.why === 'goal' ? T.goal : 0;
      const say = t.length < 2 ? `One weigh-in here: ${n1(b.v)} kg on ${niceDate(b.d)}.` : `Weight, 7-day average. ${n1(a.avg)} kg on ${niceDate(a.d)}, ${n1(b.avg)} kg on ${niceDate(b.d)}. Change ${signed(ch, n1)} kg.`;
      body = slot('wc', 210, say, (W, h) => lineChart(W, h, { pts: t.map(x => ({ d: x.d, y: x.avg, dot: x.v, tip: `${niceDate(x.d)}<br>Average <b>${n1(x.avg)}</b>, that day ${n1(x.v)}` })), from: a.d, to: now, goal, goalText: 'Goal ' + n1(goal), gap: 14, dots: true })) + `<div class="legend"><span><i></i>7-day average</span><span><i class="dot"></i>Each weigh-in</span></div>`;
    }
    return `<section class="card" id="pg-w"><div class="row sp"><h2>Weight</h2><button class="btn tint" data-a="pgweight">${I('plus', 17)}Add</button></div>${all.length > 1 ? seg('pgrange', RANGE, rg, 'Time shown') : ''}${body}<div class="soft sm">One heavy morning is usually salt or water. Watch the line, not the dots.</div></section>`;
  }

  // ---------- day by day ----------
  const METRIC = () => [...(noK() ? [] : [['kcal', 'Calories']]), ['steps', 'Steps'], ['water', 'Water'], ['work', 'Workouts']];
  function dayCard() {
    const ms = METRIC(), m = pick('prog.metric', ms.map(x => x[0]), ms[0][0]), n = +pick('prog.days', ['14', '28'], '14'), now = P.today(), T = target(), ds = M.lastDays(now, n), lab = i => i === n - 1 ? 'Today' : i % 7 === 0 && i < n - 4 ? short(ds[i]) : ''; let cols, line = 0, say = '', leg = '', none = false, f = v => n0(v); delete charts.dc;
    if (m === 'kcal') {
      cols = ds.map((d, i) => { const x = S.days[d], k = P.totals(x).k, g = (x && x.tgt && d !== now) ? x.tgt : T; return { v: k || null, full: M.fullDay(x), lo: g.lo, hi: g.hi, label: lab(i), tip: `${niceDate(d)}<br>${k ? `<b>${n0(k)}</b> kcal` : 'No food logged'}, range ${n0(g.lo)} to ${n0(g.hi)}` }; });
      const full = cols.filter((c, i) => c.full && ds[i] !== now), inn = full.filter(c => c.v >= c.lo && c.v <= c.hi).length, avg = full.length ? full.reduce((a, c) => a + c.v, 0) / full.length : 0; none = !cols.some(c => c.v);
      say = full.length ? `${full.length === 1 ? 'One day has' : full.length + ' days have'} all three meals logged, average <b>${n0(avg)}</b> kcal. ${inn} of them ${inn === 1 ? 'was' : 'were'} in your range.` : 'Days with only some meals look short here. That is fine.'; leg = '<span><i class="pg-bar"></i>Eaten</span><span><i class="pg-band"></i>Your range that day</span>';
    } else if (m === 'work') {
      const w = M.workWeeks(S.days, now, 8); cols = w.map((x, i) => ({ v: x.v || null, label: i === 7 ? 'This week' : i % 2 === 0 && i < 6 ? short(x.d) : '', tip: `Week of ${short(x.d)}<br><b>${x.v}</b> min` })); none = !cols.some(c => c.v); say = `Minutes each week, Monday to Sunday. This week so far: <b>${w[7].v}</b> min.`;
    } else {
      const get = m === 'steps' ? d => P.stepsOf(S.days[d]).v : d => (S.days[d] || {}).water || 0, unit = m === 'steps' ? 'steps' : 'glasses', vs = ds.map(get), had = vs.slice(0, -1).filter(v => v > 0); line = m === 'steps' ? goals().steps : waterByDoctor() ? 0 : goals().water;
      cols = ds.map((d, i) => ({ v: vs[i] || null, label: lab(i), tip: `${niceDate(d)}<br>${vs[i] ? `<b>${n0(vs[i])}</b> ${vs[i] === 1 ? unit.replace(/(es|s)$/, '') : unit}` : 'Not logged'}` })); none = !vs.some(v => v > 0); say = had.length ? `Average <b>${m === 'steps' ? n0(had.reduce((a, b) => a + b, 0) / had.length) : n1(had.reduce((a, b) => a + b, 0) / had.length)}</b> ${unit} on the ${had.length === 1 ? 'one day' : had.length + ' days'} you logged before today.` : 'Today is the first day here.'; leg = line ? `<span><i class="pg-goal"></i>Goal ${n0(line)}</span>` : '';
    }
    const name = ms.find(x => x[0] === m)[1], text = say.replace(/<[^>]+>/g, '');
    return `<section class="card" id="pg-d"><h2>${m === 'work' ? 'Week by week' : 'Day by day'}</h2><div class="chips pg-chips" role="group" aria-label="What to show">${ms.map(([v, t]) => `<button class="chip" data-a="pgmetric" data-v="${v}" aria-pressed="${v === m}">${t}</button>`).join('')}</div>${m === 'work' ? '' : seg('pgdays', [['14', '14 days'], ['28', '28 days']], String(n), 'Days shown')}
    ${none ? `<div class="soft">Nothing logged here yet. It fills up as you go.</div>` : slot('dc', 180, `${name}. ${text}`, (W, h) => barChart(W, h, { cols, line, f })) + (leg ? `<div class="legend">${leg}</div>` : '') + `<div class="soft sm">${say}</div>`}</section>`;
  }

  // ---------- this week and last week ----------
  function weekCard() {
    const c = M.weekCompare(S.days, P.today()); if (!c.logged.now && !c.logged.was) return `<section class="card"><h2>This week vs last week</h2><div class="soft">After a few logged days, this shows what changed.</div></section>`;
    const by = Object.fromEntries(c.rows.map(r => [r.id, r])), rows = [['weight', 'Weight, kg', n1, 0.05], ...(noK() ? [] : [['kcal', 'Calories a day', n0, 20]]), ['protein', 'Protein a day, g', n0, 1], ['steps', 'Steps a day', n0, 50], ['water', 'Glasses a day', n1, 0.1]].filter(r => by[r[0]].nNow || by[r[0]].nWas);
    const tr = (n, was, now, d) => `<tr><th scope="row">${n}</th><td>${was}</td><td>${now}</td><td><b>${d}</b></td></tr>`;
    return `<section class="card" style="gap:8px"><h2>This week vs last week</h2><div class="soft sm">Seven days up to yesterday, next to the seven before. Averages use only the days you logged.</div><table class="pg-t"><thead><tr><th scope="col">Measure</th><th scope="col">Before</th><th scope="col">Now</th><th scope="col">Change</th></tr></thead><tbody>${rows.map(([id, n, f, same]) => { const r = by[id]; return tr(n, r.was === null ? '–' : f(r.was), r.now === null ? '–' : f(r.now), r.diff === null ? '–' : Math.abs(r.diff) < same ? 'Same' : signed(r.diff, f)); }).join('')}${c.work.now || c.work.was ? tr('Workout minutes', c.work.was, c.work.now, c.work.diff ? signed(c.work.diff, n0) : 'Same') : ''}${tr('Days logged', c.logged.was + ' of 7', c.logged.now + ' of 7', c.logged.diff ? signed(c.logged.diff, n0) : 'Same')}</tbody></table>${rows.some(([id]) => by[id].diff === null) ? `<div class="soft sm">A dash means too few logged days to compare fairly.${noK() ? '' : ' Food counts only days with all three meals.'}</div>` : ''}</section>`;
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
    return `<section class="card" id="pg-b"><div class="row sp"><h2>Measurements</h2><button class="btn tint" data-a="pgmadd">${I('plus', 17)}Add</button></div>${tapeBody(have.length ? Object.fromEntries(have.map(m => [m.id, show(m.r[m.r.length - 1].v) + ' ' + U()])) : { chest: '', waist: '', hips: '' })}${have.length ? `<div>${`<div class="pg-mrow pg-h"><span>In ${U()}</span><span>First</span><span>Now</span><span>Change</span></div>`}${have.map(m => { const a = m.r[0], b = m.r[m.r.length - 1], c = P.r1(M.fromCm(b.v, unit()) - M.fromCm(a.v, unit())); return `<button class="pg-mrow" data-a="pgmlist" data-v="${m.id}" aria-label="${m.n}, see all readings"><b>${m.n}</b><span class="soft">${m.r.length > 1 ? show(a.v) : '–'}</span><span>${show(b.v)}</span><b>${m.r.length < 2 ? '–' : c ? signed(c, n1) : 'Same'}</b></button>`; }).join('')}</div>${chart}${note}<div class="soft sm">Tap a row to fix or remove a reading.</div>` : `<div class="row"><div class="soft">The tape often shows change before the scale does. Once every two weeks is enough. The waist matters most. The rest is optional.</div></div>`}</section>`;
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
    return `<section class="card" id="pg-p"><h2>Your week on a plate</h2><div class="row wrap" style="gap:18px;justify-content:center">${donut(meals, noK() ? `<b class="num">${all.length}</b><span>dishes</span>` : `<b class="num">${n0(sum / nd)}</b><span>kcal a day</span>`)}<div class="col grow" style="gap:9px;min-width:150px">${meals.map(m => `<div class="row sm" style="gap:8px"><i class="key" style="background:${m.c}"></i><span class="grow">${m.n}</span><b>${sum ? Math.round(m.v / sum * 100) : 0}%</b></div>`).join('')}</div></div><hr class="hr"><b>What you had most</b>${top.map((t, i) => `<div class="row top5">${foodPic(t.f, 44)}<div class="col grow" style="gap:6px"><div class="row sp sm"><b>${esc(t.f.n)}</b><span class="soft" style="white-space:nowrap">${t.n} ${t.n === 1 ? 'time' : 'times'}</span></div><div class="bar"><i style="width:${t.n / max * 100}%;--d:${i * 80}ms"></i></div></div></div>`).join('')}</section>`;
  }

  // ---------- page ----------
  function daysCard() {
    const now = P.today(), first = Object.keys(S.days).sort()[0], days = []; for (let i = 0; i < (ui.more || 14); i++) { const d = P.addDays(now, -i); if (first && d < first && i > 6) break; days.push(d); }
    return `<section class="card" style="gap:0"><h2 style="margin-bottom:6px">Your days</h2><div class="dayrow h"><span>Day</span><span class="kc">kcal</span><span>Steps</span><span>Weight</span></div>${days.map(d => { const x = S.days[d], k = P.totals(x), s = P.stepsOf(x).v; return `<button class="dayrow" data-a="openday" data-v="${d}"><span>${d === now ? 'Today' : niceDate(d)}</span>${P.hasLog(x) || (x && P.vals(x.meas).some(Boolean)) ? `<span class="kc">${k.k ? n0(k.k) : '–'}</span><span>${s ? n0(s) : '–'}</span><span>${x.weight && x.weight.v ? n1(x.weight.v) : '–'}</span>` : '<span class="soft" style="grid-column:2/-1">Add something</span>'}</button>`; }).join('')}<div class="row sp" style="padding-top:8px"><span class="soft sm">Tap a day to fill or fix it.</span>${first && first < days[days.length - 1] ? '<button class="txt" data-a="moredays">Older</button>' : ''}</div></section>`;
  }
  function vProg() {
    charts = {}; const tr = P.trend(P.weights(S.days)), start = prof().startKg, now = tr.length ? tr[tr.length - 1].avg : start, down = P.r1(start - now), st = P.stats(S.days, P.today(), goals(), mine().length), pr = (P.proof(S.days, P.today()) || []).filter(x => !noK() || x[0] !== 'Weight');
    const h = down >= 0.1 && !noK() ? `Down ${n1(down)} kg so far` : st.logged ? `${st.logged} ${st.logged === 1 ? 'day' : 'days'} logged` : 'Your progress starts here', first = Object.keys(S.days).filter(d => P.hasLog(S.days[d])).sort()[0], n = first ? P.dayGap(first, P.today()) + 1 : 0;
    const T = target(), climb = T.mode === 'lose' && !noK() && start > T.goal, hr = new Date().getHours(), dk = H.dark(), S7 = climb ? sky(12, dk) : sky(hr, dk), way = kg => (start - kg) / (start - T.goal), marks = climb ? [.95, .9, .85, .8, .75, .7].map(x => start * x).filter(kg => kg > T.goal + .4).map(kg => ({ at: way(kg), done: now <= kg })) : [];
    return `<div class="stack">${H.stage(climb ? mountain(Math.max(0, Math.min(1, way(now))), marks, n1(start), n1(T.goal), dk) : landscape(hr, dk, .6), S7, `<span class="eye">${n > 1 ? n + ' days in' : 'Progress'}</span><h1>${h}</h1>`, 'climb')}<div class="g2 stack"><div class="stack">${goalsCard()}${weightCard()}${mileCard(now)}${H.part('shelfCard')}${dayCard()}${pr.length ? proofCard(pr) : ''}<section class="card"><div class="row sp"><h2>Level ${st.level.n}: ${st.level.name}</h2><b>${st.points} points</b></div>${badgesHtml(st)}</section></div>
    <div class="stack">${plateCard()}${weekCard()}${measCard()}${daysCard()}</div></div></div>`;
  }

  return {
    tab: { id: 'prog', label: 'Progress', view: vProg },
    after(tab) { if (tab !== 'prog') return; if (ui.entered) { later = true; H.soon(() => { later = false; if (ui.tab === 'prog') mount(['wc', 'dc', 'mc']); }); } else mount(); if (watch) { watch.disconnect(); watch.observe($('#view')); } },
    actions: {
      moredays() { ui.more = (ui.more || 14) + 30; render(true); },
      pgweight() { ui.date = P.today(); A.weight(); }, pgsteps() { ui.date = P.today(); A.steps(); }, pgwater() { ui.date = P.today(); A.waterset(); },
      pgrange(b) { ls.set('prog.range', b.dataset.v); redo('pg-w', weightCard(), b); },
      pgmetric(b) { ls.set('prog.metric', b.dataset.v); redo('pg-d', dayCard(), b); }, pgdays(b) { ls.set('prog.days', b.dataset.v); redo('pg-d', dayCard(), b); },
      pgmeas(b) { ls.set('prog.meas', b.dataset.v); redo('pg-b', measCard(), b); },
      pgmadd() { measSheet(); },
      pgmlist(b) { const m = M.measureOf(b.dataset.v), r = M.readings(S.days, m.id).reverse(); sheet(`${head(m.n, r.length + (r.length === 1 ? ' reading' : ' readings') + ', in ' + U())}<div>${r.map(p => `<button class="item pg-read" data-a="pgmedit" data-v="${m.id}" data-d="${p.d}"><span class="grow">${niceDate(p.d)}${p.d.slice(0, 4) === P.today().slice(0, 4) ? '' : ' ' + p.d.slice(0, 4)}</span><b>${show(p.v)}</b><span class="soft">${I('edit', 18)}</span></button>`).join('')}</div>`); },
      pgmedit(b) { measSheet(b.dataset.d, b.dataset.v); },
      pgunit(b) {
        const from = unit(), to = b.dataset.v, only = $('#pm-only').value; if (from === to) return; const d = $('#pm-date').value; ls.set('unit', to);
        // what came from a saved reading is converted; what you typed yourself stays as typed
        const t = typedNow(); for (const id in t) if (t[id] === $('#pm-' + id).dataset.was) delete t[id]; measSheet(d, only, to, t); if (ui.tab === 'prog') redo('pg-b', measCard());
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
