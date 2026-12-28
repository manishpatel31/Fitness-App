// Progress tab: weight trend, days list, badges. Measurements and more charts belong here.
export default H => {
  const { P, S, I, $, n0, n1, ui, prof, goals, target, niceDate, mine, badgesHtml, proofCard, render } = H;
let chartData = null;
function weightChart() {
  const t = P.trend(P.weights(S.days)).slice(-90); chartData = t.length > 1 ? t : null;
  if (t.length < 2) return `<div class="soft">Two weigh-ins draw the first line. Same time each morning works best.</div>`;
  const W = 340, H = 190, l = 34, r = 14, tp = 12, b = 24, vs = t.flatMap(x => [x.v, x.avg]); let lo = Math.floor(Math.min(...vs) - 0.3), hi = Math.ceil(Math.max(...vs) + 0.3); if (hi - lo < 2) hi = lo + 2;
  const st = Math.ceil((hi - lo) / 4), x = d => l + P.dayGap(t[0].d, d) * (W - l - r) / Math.max(1, P.dayGap(t[0].d, t[t.length - 1].d)), y = v => tp + (hi - v) * (H - tp - b) / (hi - lo);
  const g = []; for (let v = lo; v <= hi; v += st) g.push(v);
  chartData.x = x; chartData.y = y; chartData.W = W; const end = t[t.length - 1], sh = d => P.toDate(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `<div class="chart" id="wc"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight, 7-day average from ${n1(t[0].avg)} to ${n1(end.avg)} kilograms">${g.map(v => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)"/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--faint)">${v}</text>`).join('')}${t.map(p => `<circle cx="${x(p.d)}" cy="${y(p.v)}" r="2.6" fill="var(--faint)" fill-opacity=".5"/>`).join('')}<polyline points="${t.map(p => x(p.d) + ',' + y(p.avg)).join(' ')}" fill="none" stroke="var(--go)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(end.d)}" cy="${y(end.avg)}" r="4.5" fill="var(--go)" stroke="var(--card)" stroke-width="2"/><text x="${l}" y="${H - 5}" font-size="11" fill="var(--faint)">${sh(t[0].d)}</text><text x="${W - r}" y="${H - 5}" text-anchor="end" font-size="11" fill="var(--faint)">${sh(end.d)}</text><g id="cur" style="display:none"><line y1="${tp}" y2="${H - b}" stroke="var(--ink)" stroke-dasharray="3 3"/><circle r="4.5" fill="var(--go)" stroke="var(--card)" stroke-width="2"/></g></svg></div><div class="legend"><span><i></i>7-day average</span><span><i class="dot"></i>Each weigh-in</span></div>`;
}
function hookChart() {
  const c = $('#wc'); if (!c || !chartData) return; const cur = c.querySelector('#cur'), svg = c.querySelector('svg');
  const hide = () => { cur.style.display = 'none'; const t = c.querySelector('.tip'); if (t) t.remove(); };
  c.onpointermove = c.onpointerdown = e => {
    const b = svg.getBoundingClientRect(), k = b.width / chartData.W, px = (e.clientX - b.left) / k; let best = chartData[0]; chartData.forEach(p => { if (Math.abs(chartData.x(p.d) - px) < Math.abs(chartData.x(best.d) - px)) best = p; });
    const X = chartData.x(best.d); cur.style.display = ''; cur.querySelector('line').setAttribute('x1', X); cur.querySelector('line').setAttribute('x2', X); cur.querySelector('circle').setAttribute('cx', X); cur.querySelector('circle').setAttribute('cy', chartData.y(best.avg));
    let t = c.querySelector('.tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; c.appendChild(t); } t.innerHTML = `${niceDate(best.d)}<br>Average <b>${n1(best.avg)}</b>, that day ${n1(best.v)}`; t.style.left = Math.max(90, Math.min(b.width - 90, X * k)) + 'px';
  };
  c.onpointerleave = hide;
}
function vProg() {
  const t = target(), tr = P.trend(P.weights(S.days)), now = tr.length ? tr[tr.length - 1].avg : prof().startKg, start = prof().startKg, down = P.r1(start - now), st = P.stats(S.days, P.today(), goals(), mine().length), pr = P.proof(S.days, P.today());
  const first = Object.keys(S.days).sort()[0], days = []; for (let i = 0; i < (ui.more || 14); i++) { const d = P.addDays(P.today(), -i); if (first && d < first && i > 6) break; days.push(d); }
  const mile = t.milestone, toMile = start - mile, h = down >= 0.1 ? `Down ${n1(down)} kg so far` : st.logged ? `${st.logged} ${st.logged === 1 ? 'day' : 'days'} logged` : 'Your progress starts here';
  return `<div class="stack"><div class="col" style="gap:5px"><span class="eye">Progress</span><h1>${h}</h1></div><div class="g2 stack"><div class="stack">
  <section class="card"><div class="row sp"><h2>Weight</h2><button class="btn tint" data-a="weight">${I('plus', 17)}Add</button></div>${weightChart()}<div class="soft sm">One heavy morning is usually salt or water. Watch the line, not the dots.</div></section>
  ${t.mode === 'lose' && toMile > 0.2 ? `<section class="card"><div class="row sp"><h2>First milestone</h2><b>${n1(mile)} kg</b></div><div class="bar"><i style="width:${Math.max(0, Math.min(100, down / toMile * 100))}%"></i></div><div class="soft sm">${now <= mile ? 'Reached. This much already helps blood pressure and sugar.' : `${n1(Math.max(0, down))} of ${n1(toMile)} kg. Slow is the plan: about ${t.perWeek.toFixed(1)} kg a week.`}</div></section>` : ''}
  ${pr ? proofCard(pr) : ''}</div><div class="stack">
  <section class="card" style="gap:0"><h2 style="margin-bottom:6px">Your days</h2><div class="dayrow h"><span>Day</span><span class="kc">kcal</span><span>Steps</span><span>Weight</span></div>${days.map(d => { const x = S.days[d], k = P.totals(x), s = P.stepsOf(x).v; return `<button class="dayrow" data-a="openday" data-v="${d}"><span>${d === P.today() ? 'Today' : niceDate(d)}</span>${P.hasLog(x) ? `<span class="kc">${k.k ? n0(k.k) : '–'}</span><span>${s ? n0(s) : '–'}</span><span>${x.weight && x.weight.v ? n1(x.weight.v) : '–'}</span>` : '<span class="soft" style="grid-column:2/-1">Add something</span>'}</button>`; }).join('')}<div class="row sp" style="padding-top:8px"><span class="soft sm">Tap a day to fill or fix it.</span>${first && first < days[days.length - 1] ? '<button class="txt" data-a="moredays">Older</button>' : ''}</div></section>
  <section class="card"><div class="row sp"><h2>Level ${st.level.n}: ${st.level.name}</h2><b>${st.points} points</b></div>${badgesHtml(st)}</section></div></div></div>`;
}
  return { tab: { id: 'prog', label: 'Progress', view: vProg }, after: hookChart, actions: { moredays() { ui.more = (ui.more || 14) + 30; render(true); } } };
};
