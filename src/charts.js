// Line and bar charts for the Progress and Body tabs. Drawn after the page is laid out, so the text keeps its size on every screen.
import * as M from './measure.js';
import { drawLine } from './flow.js';
/** One set of charts for one tab. The tab calls clear() before it builds its page, slot() for each chart, and after() once the page is there. */
export default (H, tab) => {
  const { P, n0, esc, ui, $ } = H, SD = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }), short = d => SD.format(P.toDate(d));
  const charts = {}, seen = new Map();
  const slot = (id, h, label, draw) => { charts[id] = draw; return `<div class="chart pg-chart" id="${id}" tabindex="0" role="group" aria-label="${esc(label)} Use the left and right arrow keys to read each point." style="height:${h}px"></div>`; };
  const grid = (ts, y, l, W, r, f = v => n0(v)) => ts.map(v => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)"/><text x="${l - 7}" y="${y(v) + 4}" text-anchor="end">${f(v)}</text>`).join('');
  const cursor = (t, b) => `<g class="pg-cur" style="display:none"><line y1="${t}" y2="${b}" stroke="var(--ink)" stroke-dasharray="3 3"/><circle r="5" fill="var(--go)" stroke="var(--card)" stroke-width="2"/></g>`;

  /** pts: [{ d, y (line), dot, tip }]. gap: days without a reading that break the line. */
  function lineChart(W, h, { pts, from, to, goal, goalText, gap, dots, bands = [], f, left = 36, ts: own }) {
    const l = left, r = 12, t = 10, b = 24, vs = pts.flatMap(p => dots ? [p.y, p.dot] : [p.y]); let lo = Math.min(...vs), hi = Math.max(...vs);
    const showGoal = goal && goal <= hi + 0.5 && goal >= lo - Math.max(1.5, (hi - lo) * 0.6); if (showGoal) { lo = Math.min(lo, goal); hi = Math.max(hi, goal); }
    const ts = own || M.ticks(lo - 0.2, Math.max(hi + 0.2, lo + 1.6)), y0 = ts[0], y1 = ts[ts.length - 1], span = Math.max(1, P.dayGap(from, to)), x = d => l + P.dayGap(from, d) * (W - l - r) / span, y = v => t + (y1 - v) * (h - t - b) / (y1 - y0);
    const xs = pts.map(p => x(p.d)), end = pts[pts.length - 1], rs = pts.length > 150 ? 1.7 : pts.length > 60 ? 2.1 : 2.7;
    const svg = `<svg width="${W}" height="${h}" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--go)" stop-opacity=".34"/><stop offset="1" stop-color="var(--go)" stop-opacity="0"/></linearGradient></defs>${bands.map(q => { const a = Math.max(t, Math.min(h - b, y(q.hi))), c = Math.max(t, Math.min(h - b, y(q.lo))); return c - a > 1 ? `<rect x="${l}" width="${W - l - r}" y="${a.toFixed(1)}" height="${(c - a).toFixed(1)}" fill="${q.c}" opacity=".16"/>` : ''; }).join('')}${grid(ts, y, l, W, r, f)}${M.runs(pts, gap).filter(q => q.length > 1).map(q => `<path class="under" d="M${x(q[0].d).toFixed(1)} ${h - b}L${q.map(p => x(p.d).toFixed(1) + ' ' + y(p.y).toFixed(1)).join('L')}L${x(q[q.length - 1].d).toFixed(1)} ${h - b}z" fill="url(#lg)"/>`).join('')}${dots ? pts.map((p, i) => `<circle cx="${xs[i].toFixed(1)}" cy="${y(p.dot).toFixed(1)}" r="${rs}" fill="var(--faint)" fill-opacity=".5"/>`).join('') : ''}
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
  let later = false; const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (!later && ui.tab === tab && Object.keys(charts).some(id => { const e = document.getElementById(id); return e && e.clientWidth && e.clientWidth !== seen.get(id); })) mount(); });
  return { charts, short, slot, lineChart, barChart, mount, clear() { for (const k in charts) delete charts[k]; },
    after(ids) { if (ui.entered) { later = true; H.soon(() => { later = false; if (ui.tab === tab) mount(ids); }); } else mount(); if (watch) { watch.disconnect(); watch.observe($('#view')); } } };
};
