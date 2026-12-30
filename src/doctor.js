// The monthly check-up on the screen, and the same page as a picture or a PDF. It is made on the device, holds no name and no email, and goes nowhere by itself.
import { checkup, months, monthName, pdfOf } from './checkup.js'; import { ticks } from './measure.js'; import { forCheckup } from './lab-look.js';

export default H => {
  const { P, S, $, I, esc, n0, n1, ls, prof, goals, noK, target, sheet, head } = H; let ym = ''; const withLab = () => ls.get('cklab') !== 'off', nd = d => P.toDate(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const make = () => { const c = checkup(S.days, ym, P.today(), { goals: goals(), target: target(), cm: prof().cm, noK: noK() }), l = forCheckup(S.main, c.from, c.to, prof().sex); return { ...c, hasLab: l.length > 0, lab: withLab() ? l : [] }; }, list = () => months(S.days, P.today()), span = c => `${P.toDate(c.from).getDate()} to ${P.toDate(c.to).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const who = () => { const p = prof(); return [`Age ${p.age}`, p.sex === 'm' ? 'male' : 'female', `${p.cm} cm`, ...(noK() ? [] : [`goal ${n1(target().goal)} kg`])].join(', '); };
  function page() {
    const c = make(), l = list(), i = l.indexOf(ym);
    return `<div class="row sp ck-m"><button class="icb" data-a="ckmonth" data-v="${l[i + 1] || ''}" aria-label="Month before"${l[i + 1] ? '' : ' disabled'}>${I('back', 22)}</button><div class="col" style="text-align:center"><b class="ck-t">${c.name}</b><span class="soft sm">${c.open ? `${span(c)}, the month is not over` : `${c.logged} of ${c.total} days logged`}</span></div><button class="icb" data-a="ckmonth" data-v="${l[i - 1] || ''}" aria-label="Next month"${l[i - 1] ? '' : ' disabled'}>${I('next', 22)}</button></div>
    ${c.rows.length ? `${c.says.length ? `<ul class="ck-s">${c.says.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}<table class="ck"><thead><tr><td></td><th scope="col">${c.name.split(' ')[0].slice(0, 3)}</th><th scope="col">Before</th></tr></thead><tbody>${c.rows.map(r => `<tr><th scope="row">${esc(r.n)}${r.note ? `<span>${esc(r.note)}</span>` : ''}</th><td><b>${esc(r.a)}</b>${r.c ? `<span>${esc(r.c)}</span>` : ''}</td><td>${esc(r.b)}</td></tr>`).join('')}</tbody></table>
    ${c.lab.length ? `<table class="ck ck-l"><thead><tr><th scope="col">Lab values</th><th scope="col">Newest</th><th scope="col">Before</th></tr></thead><tbody>${c.lab.map(r => `<tr><th scope="row">${esc(r.n)}<span>${esc(nd(r.d))}${r.r ? `, range ${esc(r.r)}` : ''}</span></th><td><b>${esc(r.a)}</b><span>${r.c}</span></td><td>${esc(r.b || '–')}</td></tr>`).join('')}</tbody></table>` : ''}${c.hasLab ? `<label class="bd-tick"><input type="checkbox" data-ck="lab"${withLab() ? ' checked' : ''}><span>Lab values on this page</span></label>` : ''}
    <div class="two"><button class="btn" data-a="ckpdf">Save as PDF</button><button class="btn tint" data-a="ckpic">Save as picture</button></div><div class="ck-i" id="ck-i" role="status"></div><div class="soft sm">The saved page also has ${noK() ? 'the step chart' : 'charts of weight and steps'} and an empty line for a name. No name, email or account is on it. It stays on this device until you share it.</div>` : '<div class="soft">Nothing was logged in this month.</div>'}`;
  }
  const show = first => { const el = !first && $('#ck'); if (el) el.innerHTML = page(); else sheet(`${head('Monthly check-up', 'One clean page, for you or your doctor')}<div id="ck" class="ck-w">${page()}</div>`).scrollTop = 0; };

  /** One A4 page, 1240 wide: always black on white, so it prints well. */
  function draw() {
    const c = make(), W = 1240, M = 84, IN = '#14201A', SO = '#4A5A51', GO = '#0B7A53', LI = '#D5DDD7', cv = document.createElement('canvas'), x = cv.getContext('2d'), F = (s, b = '') => { x.font = `${b} ${s}px "Work Sans",Roboto,Arial,sans-serif`; };
    const wrap = (t, w) => { const o = []; let l = ''; for (const a of t.split(' ')) { if (l && x.measureText(l + ' ' + a).width > w) { o.push(l); l = a; } else l = l ? l + ' ' + a : a; } return [...o, l]; };
    const run = real => {
      let y = M; const T = (t, X, Y, s, b, col = IN, al = 'left') => { F(s, b); if (real) { x.fillStyle = col; x.textAlign = al; x.fillText(t, X, Y); } }, L = (x1, y1, x2, y2, col = LI, w = 2, dash = []) => { if (!real) return; x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); x.setLineDash([]); };
      if (real) { x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height); }
      T('Monthly check-up', M, y + 44, 54, '700'); T(c.name, W - M, y + 44, 40, '600', GO, 'right'); y += 74; T(`${who()}. ${span(c)}.`, M, y + 26, 26, '', SO); y += 58; T('Name:', M, y + 26, 26, '600'); L(M + 90, y + 32, W / 2 + 60, y + 32, SO, 1.5); T(`${c.logged} of ${c.total} days logged`, W - M, y + 26, 26, '', SO, 'right'); y += 60; L(M, y, W - M, y, IN, 3); y += 18;
      for (const s of c.says) { F(28); wrap(s, W - 2 * M - 34).forEach((l, i) => { y += 40; if (!i && real) { x.fillStyle = GO; x.beginPath(); x.arc(M + 9, y - 9, 6, 0, 7); x.fill(); } T(l, M + 34, y, 28); }); } if (c.says.length) y += 34;
      const PX = d => M + 70 + (c.days.indexOf(d) + .5) * (W - 2 * M - 80) / c.days.length, dayAxis = Y => c.days.forEach((d, i) => { const n = i + 1; if (n === 1 || n % 5 === 0) T(String(n), PX(d), Y, 21, '', SO, 'center'); });
      if (c.w.length > 1) {
        const h = 250, vs = c.w.flatMap(p => [p.v, p.avg]), ts = ticks(Math.min(...vs) - .2, Math.max(...vs) + .2), lo = ts[0], hi = ts[ts.length - 1]; T('Weight in kg', M, y + 30, 30, '700'); T('dots: weigh-ins, line: 7-day average', W - M, y + 30, 22, '', SO, 'right'); y += 52; const Y = v => y + 10 + (hi - v) / (hi - lo) * (h - 20);
        ts.forEach(v => { L(M + 70, Y(v), W - M, Y(v)); T(n1(v), M + 56, Y(v) + 8, 21, '', SO, 'right'); }); if (real) { x.fillStyle = '#8A978F'; c.w.forEach(p => { x.beginPath(); x.arc(PX(p.d), Y(p.v), 6, 0, 7); x.fill(); }); x.strokeStyle = GO; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath(); c.w.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](PX(p.d), Y(p.avg))); x.stroke(); }
        y += h + 26; dayAxis(y); y += 40;
      }
      if (c.steps.some(v => v > 0)) {
        const h = 180, g = goals().steps, ts = ticks(0, Math.max(g, ...c.steps)), hi = ts[ts.length - 1], Y = v => y + 10 + (1 - v / hi) * (h - 10), bw = Math.min(26, (W - 2 * M - 80) / c.days.length * .66); T('Steps on each day', M, y + 30, 30, '700'); T(`dashed line: goal ${n0(g)}, reached on ${c.goalDays} ${c.goalDays === 1 ? 'day' : 'days'}`, W - M, y + 30, 22, '', SO, 'right'); y += 52;
        ts.forEach(v => { L(M + 70, Y(v), W - M, Y(v)); T(n0(v), M + 56, Y(v) + 8, 21, '', SO, 'right'); }); if (real) { x.fillStyle = GO; c.steps.forEach((v, i) => { if (v) { const b = Y(0), t = Y(v), X = PX(c.days[i]) - bw / 2, r = Math.min(5, b - t); x.beginPath(); x.moveTo(X, b); x.lineTo(X, t + r); x.quadraticCurveTo(X, t, X + r, t); x.lineTo(X + bw - r, t); x.quadraticCurveTo(X + bw, t, X + bw, t + r); x.lineTo(X + bw, b); x.fill(); } }); } L(M + 70, Y(g), W - M, Y(g), IN, 2.5, [10, 8]);
        y += h + 26; dayAxis(y); y += 40;
      }
      const C = [M, 660, 880, W - M]; y += 8; T(c.name.split(' ')[0], C[1], y + 24, 23, '600', SO); T('Month before', C[2], y + 24, 23, '600', SO); T('Change', C[3], y + 24, 23, '600', SO, 'right'); y += 40; L(M, y, W - M, y, IN, 2);
      for (const r of c.rows) { const two = r.note && (F(27, '600'), x.measureText(r.n).width) + (F(20), x.measureText(r.note).width) > 540; T(r.n, C[0], y + 34, 27, '600'); if (r.note) { F(27, '600'); T(r.note, two ? C[0] : C[0] + x.measureText(r.n).width + 14, y + (two ? 60 : 34), 20, '', SO); } T(r.a, C[1], y + 34, 27, '700'); T(r.b, C[2], y + 34, 27, '', SO); T(r.c, C[3], y + 34, 27, '600', IN, 'right'); y += two ? 74 : 50; L(M, y, W - M, y); }
      if (c.lab.length) {
        const D = [M, 590, 790, W - M], put = (t, i, w, wt, max, al) => { F(27, wt); T(t, D[i], y + 34, Math.min(27, Math.floor(27 * max / (x.measureText(t).width || 1))), wt, w, al); }; y += 34; T('Lab values', D[0], y + 26, 30, '700'); T('Newest', D[1], y + 24, 23, '600', SO); T('Before', D[2], y + 24, 23, '600', SO); T('Range on the report', D[3], y + 24, 23, '600', SO, 'right'); y += 44; L(M, y, W - M, y, IN, 2);
        for (const r of c.lab) { F(27, '600'); const w = x.measureText(r.n).width; put(r.n, 0, IN, '600', 490); F(20); const n = nd(r.d), two = w + x.measureText(n).width + 14 > 490; T(n, two ? D[0] : D[0] + w + 14, y + (two ? 60 : 34), 20, '', SO); put(r.a, 1, IN, '700', 186); put(r.b || '–', 2, SO, '', 176); put(r.r || '–', 3, IN, '', 176, 'right'); if (r.c !== 'in range') T(r.c, D[1], y + 60, 20, '600', IN); y += two || r.c !== 'in range' ? 74 : 50; L(M, y, W - M, y); }
      }
      y += 24; F(21); for (const l of wrap('Made with Halfstep, a private logbook. The numbers come from the person’s own notes, a phone, a home scale and lab reports. This is not a medical report.', W - 2 * M)) { y += 28; T(l, M, y, 21, '', SO); } return y + 60;
    };
    cv.width = W; cv.height = 10; cv.height = Math.max(1754, Math.ceil(run(false))); run(true); return cv;
  }
  const blob = (cv, t, q) => new Promise(r => cv.toBlob(r, t, q)), file = e => `halfstep-checkup-${ym}.${e}`, tell = t => { const e = $('#ck-i'); if (e) e.textContent = t; };
  const busy = async (b, f) => { b.disabled = true; try { await (document.fonts ? document.fonts.ready : 0); await f(); tell(window.HalfstepApp ? 'The page is ready.' : 'Saved. Look in your downloads.'); } catch (e) { tell('The page could not be made. Please try again.'); } b.disabled = false; };
  const card = () => list().length ? `<section class="card" style="gap:10px"><div class="row"><span class="ic s">${I('book', 20)}</span><div class="col grow"><b>Monthly check-up</b><span class="soft sm">One clean page for you or your doctor, as PDF or picture</span></div></div><button class="btn tint" data-a="ckopen">Open ${monthName(list()[0]).split(' ')[0]}</button></section>` : '';
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.ck === 'lab') { ls.set('cklab', e.target.checked ? 'on' : 'off'); show(); } });
  return { checkupCard: card, actions: { ckopen() { ym = list()[0]; show(true); }, ckmonth(b) { if (b.dataset.v) { ym = b.dataset.v; show(); } },
    ckpic(b) { return busy(b, async () => H.download(file('png'), await blob(draw(), 'image/png'), 'image/png')); },
    ckpdf(b) { return busy(b, async () => { const cv = draw(), j = await blob(cv, 'image/jpeg', .92), pdf = pdfOf(new Uint8Array(await j.arrayBuffer()), cv.width, cv.height, 'Check-up ' + monthName(ym)); H.download(file('pdf'), new Blob([pdf], { type: 'application/pdf' }), 'application/pdf'); }); } } };
};
