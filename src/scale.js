// The Body tab: reports from a smart scale. They arrive from the share menu of the phone (Android app), from a picture chosen in the app, or typed by hand.
// The reading and the thinking are in body.js, the texts in body-data.js. With an eating disorder history the whole tab is left out.
import { VALUES, GROUPS, byKey, show, readReport, mend, hint, whenOf, reports, series, ends, verdict, zones, zoneOf, lines, kgAtFat, diary, insights } from './body.js';
import { INFO, HOWTO } from './body-data.js'; import chartsFor from './charts.js'; import { beat, bodyFill } from './scene.js'; import { calm } from './flow.js'; import { stack } from './phone.js';

export default H => {
  const { P, S, DEL, I, $, $$, esc, n0, n1, ui, prof, goals, noK, target, niceDate, save, toast, sheet, close, head, render } = H, app = window.HalfstepApp || null, C = chartsFor(H, 'body'), open = new Set();
  let group = 'all', cur = null, was = 0; const canRead = () => !!(app && app.report), all = () => reports(S.days), num = v => typeof v === 'number';
  const COL = { b: 'var(--water-m)', g: 'var(--go)', y: 'var(--gold)', r: 'var(--red)' }, unit = (k, v) => { const u = byKey[k].u; return u ? ` <small>${u === 'level' ? '' : u}</small>` : ''; }, nice = d => niceDate(d) + (d.slice(0, 4) === P.today().slice(0, 4) ? '' : ' ' + d.slice(0, 4)), dayName = d => d === P.today() ? 'today' : nice(d);

  /** Everything the texts need to speak about this person. */
  function me(list) {
    const last = list[list.length - 1], p = prof(), T = target(), v = last.v, log = diary(S.days, P.today()), lean = v.lean;
    return { v, r: last.r || {}, who: last.who || {}, p, T, log, L: lines(p.sex), veg: p.diet === 'v', f: n1, n: n0, at: q => kgAtFat(lean, q), wk: kg => kg > .5 && T.perWeek > 0 ? Math.ceil(kg / T.perWeek) : 0, now: P.today(), nice };
  }
  const say = (k, x) => { try { return esc(INFO[k].me(x)); } catch (e) { return ''; } };
  /** The word next to a value: the range it is in, or what the report itself says. */
  const word = (k, x) => { const z = zoneOf(k, x.v[k], x.p.sex); return z ? { t: z[1], c: z[2] } : x.r[k] ? { t: x.r[k], c: /excellent|standard|good|normal|healthy/i.test(x.r[k]) ? 'g' : 'y', own: 1 } : null; };
  const chip = w => w ? `<span class="bd-tag ${w.c}">${esc(w.t)}</span>` : '';
  const change = (list, k) => { const e = ends(list, k); if (!e || e.n < 2) return ''; const g = verdict(k, e.diff); if (!byKey[k].good) return `<span class="bd-ch">${g === 'same' ? `The same as on ${nice(e.a.d)}` : `Was ${show(k, e.from)} on ${nice(e.a.d)}`}</span>`; return `<span class="bd-ch ${g}">${g === 'same' ? 'About the same' : `${e.diff < 0 ? 'Down' : 'Up'} ${show(k, Math.abs(byKey[k].d ? P.r1(e.diff) : e.diff))}`} since ${nice(e.a.d)}</span>`; };

  // ---------- pictures ----------
  const spark = (list, k) => { const s = series(list, k).slice(-12); if (s.length < 2 || !num(s[0].v)) return '<svg class="bd-spark" viewBox="0 0 56 20" aria-hidden="true"></svg>'; const lo = Math.min(...s.map(p => p.v)), hi = Math.max(...s.map(p => p.v)), sp = Math.max(hi - lo, byKey[k].same * 2 || 1), m = (lo + hi) / 2, w = Math.max(1, P.dayGap(s[0].d, s[s.length - 1].d)), at = p => `${(3 + P.dayGap(s[0].d, p.d) / w * 48).toFixed(1)} ${(10 - (p.v - m) / sp * 13).toFixed(1)}`; return `<svg class="bd-spark" viewBox="0 0 56 20" aria-hidden="true"><path d="M${s.map(at).join('L')}" fill="none" stroke="var(--go)" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${at(s[s.length - 1]).split(' ')[0]}" cy="${at(s[s.length - 1]).split(' ')[1]}" r="2.800" fill="var(--go)"/></svg>`; };
  function gauge(k, v, sex) {
    const z = zones(k, sex); if (!z || !num(v)) return ''; const end = z.z[z.z.length - 1][0], w = end - z.from, at = Math.max(1.5, Math.min(98.5, (v - z.from) / w * 100)); let a = z.from;
    return `<div class="bd-g" role="img" aria-label="${byKey[k].n} ${show(k, v)}, ${zoneOf(k, v, sex)[1]}. ${z.z.map((q, i) => `${q[1]}: ${i === z.z.length - 1 ? 'from ' + z.z[i - 1][0] : 'under ' + q[0]}`).join(', ')}"><div class="bd-z">${z.z.map(q => { const h = `<i style="flex:${q[0] - a};background:${COL[q[2]]}"></i>`; a = q[0]; return h; }).join('')}</div><b style="left:${at.toFixed(1)}%"></b><div class="bd-n">${z.z.slice(0, -1).map(q => `<span style="left:${((q[0] - z.from) / w * 100).toFixed(1)}%">${q[0]}</span>`).join('')}</div></div>`;
  }
  const RANK = { thin: 0, underweight: 0, normal: 1, standard: 1, healthy: 1, overweight: 2, fat: 2, obese: 3, iobesity: 3, iiobesity: 4, iiiobesity: 5 }, rank = s => RANK[String(s).toLowerCase().replace(/[^a-z]/g, '')];
  function graph(list, k) {
    const s = series(list, k), txt = byKey[k].text; if (!s.length) return ''; const id = 'b-' + k, one = s.length < 2, from = one ? P.addDays(s[0].d, -21) : s[0].d, to = s[s.length - 1].d, tip = p => `${nice(p.d)}<br><b>${esc(show(k, p.v))}</b> ${byKey[k].u === 'level' ? '' : byKey[k].u}`;
    if (txt && s.some(p => rank(p.v) === undefined)) return `<div class="bd-words">${s.slice(-6).map(p => `<span><b>${esc(p.v)}</b> <span class="soft sm">${nice(p.d)}</span></span>`).join('')}</div>`;
    const names = {}; if (txt) s.forEach(p => { names[rank(p.v)] = p.v; }); const z = zones(k, prof().sex); let a = z && z.from;
    const opts = { pts: s.map(p => ({ d: p.d, y: txt ? rank(p.v) : p.v, tip: tip(p) })), from, to, gap: 60, left: txt ? 74 : byKey[k].hi > 999 ? 46 : 38, ...(txt ? { ts: [0, 1, 2, 3, 4, 5].filter(i => i >= Math.min(...Object.keys(names)) - 1 && i <= Math.min(k === 'ob' ? 5 : 3, Math.max(...Object.keys(names)) + 1)), f: i => names[i] || (k === 'ob' ? ['Thin', 'Normal', 'Overweight', 'I Obesity', 'II Obesity', 'III Obesity'] : ['Thin', 'Standard', 'Fat', 'Obese', '', ''])[i] } : { f: v => byKey[k].d ? String(+v.toFixed(1)).replace('-', '−') : n0(v) }), bands: z ? z.z.map(q => { const r = { lo: a, hi: q[0], c: COL[q[2]] }; a = q[0]; return r; }) : [] };
    return C.slot(id, 132, `${byKey[k].n}: ${s.slice(-4).map(p => `${show(k, p.v)} on ${nice(p.d)}`).join(', ')}.`, (W, h) => C.lineChart(W, h, opts)) + (one ? '<div class="soft sm">One dot so far. The line starts with your second report.</div>' : '');
  }

  // ---------- cards ----------
  function madeOf(x) {
    const { v } = x, rows = num(v.watKg) && num(v.proKg) && num(v.bone) && num(v.fatKg) ? [['Water', v.watKg, 'var(--c4)', 'watKg'], ['Fat', v.fatKg, 'var(--c1)', 'fatKg'], ['Protein', v.proKg, 'var(--c3)', 'proKg'], ['Bone', v.bone, 'var(--c2)', 'bone']] : num(v.fatKg) && num(v.lean) ? [['Everything else', v.lean, 'var(--c4)', 'lean'], ['Fat', v.fatKg, 'var(--c1)', 'fatKg']] : []; if (!rows.length) return '';
    return `<section class="card"><h2>What your ${n1(v.kg)} kg is made of</h2><div class="bd-stack" aria-hidden="true">${rows.map(r => `<i style="flex:${r[1]};background:${r[2]}"></i>`).join('')}</div><div>${rows.map(r => `<button class="bd-row" data-a="bdopen" data-v="${r[3]}"><i class="bd-key" style="background:${r[2]}"></i><span class="grow">${r[0]}</span><span class="soft">${Math.round(r[1] / v.kg * 100)}%</span><b>${n1(r[1])} kg</b>${I('next', 16)}</button>`).join('')}</div>${rows.length > 2 ? '<div class="soft sm">Muscle is mostly water and protein, so both together are your muscle mass.</div>' : ''}</section>`;
  }
  function insightCard(list, x) {
    const l = insights(list, x).slice(0, 6); if (!l.length) return ''; const ic = { good: 'check', look: 'target', info: 'spark' };
    return `<section class="card bd-in"><h2>What stands out</h2>${l.map(i => `<button class="bd-i ${i.tone}" data-a="bdopen" data-v="${i.k}"><span class="ic s">${I(ic[i.tone], 19)}</span><span class="col grow"><b>${esc(i.t)}</b><span class="soft">${esc(i.x)}</span></span></button>`).join('')}</section>`;
  }
  function sinceCard(list) {
    if (list.length < 2) return ''; const ks = ['kg', 'fatKg', 'lean', 'watKg', 'fat', 'visc'].filter(k => { const e = ends(list, k); return e && e.n > 1; }), W = ends(list, 'kg'), t = { better: 'Better', worse: 'Watch it', same: 'Same', moved: 'Moved' };
    return `<section class="card" style="gap:8px"><h2>From first to newest</h2><div class="soft sm">${nice(W.a.d)} to ${nice(W.b.d)}, ${list.length} reports${W.n > 4 ? '. Each end is an average of nearby reports' : ''}.</div><table class="pg-t"><thead><tr><th scope="col">Value</th><th scope="col">First</th><th scope="col">Now</th><th scope="col">Change</th></tr></thead><tbody>${ks.map(k => { const e = ends(list, k), g = verdict(k, e.diff), d = P.r1(e.diff); return `<tr><th scope="row">${byKey[k].n}${byKey[k].u && byKey[k].u !== 'level' ? ', ' + byKey[k].u : ''}</th><td>${n1(e.from)}</td><td>${n1(e.to)}</td><td><b>${d ? (d > 0 ? '+' : '−') + n1(Math.abs(d)) : '0'}</b><br><span class="bd-ch ${g}">${t[g]}</span></td></tr>`; }).join('')}</tbody></table></section>`;
  }
  const rowsCard = (list, x) => `<section class="card" style="gap:4px"><h2>All your values</h2><div class="soft sm">Tap one for its graph, what it means and what to do.</div>${GROUPS.map(([g, n]) => { const ks = VALUES.filter(q => q.g === g && x.v[q.k] !== undefined); return ks.length ? `<h3 class="bd-h">${n}</h3>${ks.map(q => { const w = word(q.k, x); return `<button class="bd-row" data-a="bdopen" data-v="${q.k}"><span class="grow">${q.n}${w ? `<i class="bd-dot ${w.c}" role="img" aria-label="${esc(w.t)}" title="${esc(w.t)}"></i>` : ''}</span>${spark(list, q.k)}<b>${esc(show(q.k, x.v[q.k]))}${unit(q.k)}</b>${I('next', 16)}</button>`; }).join('')}` : ''; }).join('')}</section>`;
  const howCard = () => `<section class="card"><h2>For a report you can trust</h2><ol class="rm-ol"><li>Once a week, on the same morning.</li><li>After the toilet, before breakfast and before exercise.</li><li>Dry bare feet, on a hard floor.</li><li>Not after alcohol, a fever or a night with little sleep.</li></ol><div class="soft sm">The scale weighs you exactly. Everything else it estimates with a tiny electric current. Studies found home scales wrong by several kilos of fat or muscle, but the direction over weeks is useful. If you have a pacemaker, do not use this kind of scale.</div></section>`;
  const listCard = list => `<section class="card" style="gap:6px"><div class="row sp"><h2>Your reports</h2><button class="btn tint" data-a="bdadd">${I('plus', 17)}Add</button></div><div>${[...list].reverse().slice(0, ui.bdMore ? 999 : 6).map(r => `<button class="bd-row" data-a="bdrep" data-v="${r.d}"><span class="grow">${nice(r.d)}</span><span class="soft">${num(r.v.fat) ? n1(r.v.fat) + '% fat' : ''}</span><b>${n1(r.v.kg)} kg</b>${I('next', 16)}</button>`).join('')}</div>${list.length > 6 && !ui.bdMore ? '<button class="txt" data-a="bdmore">Show older ones</button>' : ''}</section>`;
  const fold = (k, id, t, l) => `<details class="bd-d" data-d="${k}.${id}"${open.has(k + '.' + id) ? ' open' : ''}><summary>${t}${I('next', 18)}</summary><ul>${l.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>`;
  function valueCard(list, k, x) {
    const q = byKey[k], i = INFO[k], v = x.v[k], w = word(k, x), way = i.down ? 'down' : i.up ? 'up' : 'steady';
    return `<section class="card bd-v" id="bv-${k}"><div class="row sp"><h2>${q.n}</h2>${chip(w)}</div><div class="row wrap" style="gap:4px 14px;align-items:baseline"><b class="num${q.text ? ' bd-w' : ''}">${esc(show(k, v))}${unit(k)}</b>${change(list, k)}</div>${gauge(k, v, x.p.sex)}${graph(list, k)}<div class="col"><h3>What it is</h3><p class="soft">${esc(i.what)}</p></div><div class="bd-me"><h3>What it means for you</h3><p>${say(k, x)}</p></div>${fold(k, 'how', HOWTO[way], i[way](x))}${fold(k, 'tips', 'Tips and tricks', i.tips)}</section>`;
  }

  // ---------- the tab ----------
  const steps = () => canRead() ? `<ol class="rm-ol"><li>Open the Dr Trust app and tap <b>Share</b> on your body report.</li><li>Choose <b>Halfstep</b>.</li><li>Choose the day of the report, look over the numbers and tap <b>Save</b>.</li></ol><button class="btn big" data-a="bdpick">Choose a report picture</button><button class="btn line" data-a="bdtype">Type the numbers</button><div class="soft sm">The picture is read on this phone and never uploaded. Only the numbers are saved, in your own account.</div>`
    : `${app ? `<div class="note">${I('down')}<div class="grow">Sharing from Dr Trust needs the newest Halfstep app.<br><button class="txt" style="color:inherit;text-decoration:underline" data-a="anupdate">Update the app</button></div></div>` : `<div class="soft">On your phone, the Halfstep app reads a shared report by itself. Here you can type the numbers. Everything you add on the phone shows up here too.</div>`}<button class="btn big" data-a="bdtype">Type the numbers</button>`;
  function view() {
    C.clear(); const list = all(), last = list[list.length - 1], dk = H.dark(), top = (h, s, fig) => H.stage(`<div class="bd-sky" style="${beat()}"><i class="glowy"></i>${fig}</div>`, `<h1>${h}</h1><div class="soft">${s}</div>`, 'bodyst');
    if (!last) return `<div class="stack">${top('Your body, in numbers', 'Share a report from your smart scale. Halfstep saves all 29 values and explains each one.', bodyFill([], dk))}${H.labs.sw()}<div class="g2 stack"><div class="stack"><section class="card"><h2>Add your first report</h2>${steps()}</section></div><div class="stack">${howCard()}</div></div></div>`;
    if (group !== 'all' && !VALUES.some(q => q.g === group && last.v[q.k] !== undefined)) group = 'all';
    const x = me(list), v = x.v, parts = num(v.watKg) && num(v.proKg) && num(v.bone) && num(v.fatKg) ? [[v.bone, 'var(--c2)'], [v.proKg, 'var(--c3)'], [v.watKg, 'var(--c4)'], [v.fatKg, 'var(--c1)']] : num(v.fatKg) ? [[v.kg - v.fatKg, 'var(--c4)'], [v.fatKg, 'var(--c1)']] : [], tabs = [['all', 'Overview'], ...GROUPS.filter(g => VALUES.some(q => q.g === g[0] && v[q.k] !== undefined))];
    const nav = `<div class="bd-nav"><div class="chips scroll bd-tabs" role="group" aria-label="Part of the report">${tabs.map(([id, n]) => `<button class="chip" data-a="bdgroup" data-v="${id}" aria-pressed="${group === id}">${n}</button>`).join('')}</div></div>`, hd = top(`${n1(v.kg)} kg, explained`, `${last.d === P.today() ? 'Today' : nice(last.d)}, ${list.length === 1 ? 'your first report' : 'report number ' + list.length}`, bodyFill(parts, dk));
    if (group === 'all') return `<div class="stack">${hd}${H.labs.sw()}${nav}<div class="g2 stack"><div class="stack">${H.part('bodyTourCard')}${madeOf(x)}${insightCard(list, x)}${sinceCard(list)}${listCard(list)}</div><div class="stack">${rowsCard(list, x)}${howCard()}</div></div></div>`;
    const ks = VALUES.filter(q => q.g === group && v[q.k] !== undefined).map(q => q.k), half = Math.ceil(ks.length / 2), i = tabs.findIndex(t => t[0] === group), nx = tabs[(i + 1) % tabs.length], extra = group === 'm' ? `<button class="btn tint" data-a="tab" data-v="work">Open my workouts</button>` : '';
    return `<div class="stack">${hd}${H.labs.sw()}${nav}<div class="g2 stack"><div class="stack">${ks.slice(0, half).map(k => valueCard(list, k, x)).join('')}</div><div class="stack">${ks.slice(half).map(k => valueCard(list, k, x)).join('')}${extra}<button class="btn line" data-a="bdgroup" data-v="${nx[0]}">Next: ${nx[1]}${I('next', 17)}</button></div></div></div>`;
  }

  // ---------- look over the numbers, then save ----------
  const rows = () => GROUPS.map(([g, n]) => `<h3>${n}</h3><div class="bd-form">${VALUES.filter(q => q.g === g).map(q => { const bad = cur.flags.includes(q.k), t = cur.v[q.k]; return `<label class="f${bad ? ' bad' : ''}">${q.n}<span class="bd-fi"><input class="in" id="bi-${q.k}" ${q.text ? '' : 'inputmode="decimal"'} autocomplete="off" maxlength="16" value="${esc(t == null ? '' : typeof t === 'number' ? String(t) : t)}"><i>${q.u === 'of 100' ? '/100' : q.u === 'level' ? '' : q.u}</i></span>${bad ? (h => `<span class="bd-why">${h !== null ? `The other numbers say ${show(q.k, h)}` : (cur.why || {})[q.k] || 'Please compare with the report'}</span>`)(hint(cur.v, q.k, cur.flags)) : cur.calc.includes(q.k) ? '<span class="bd-why ok">Worked out from the others</span>' : q.k === 'age' && num(cur.gap) && (cur.who || {}).age ? `<span class="bd-why ok">${Math.abs(cur.gap)} years ${cur.gap < 0 ? 'younger' : 'older'} than ${cur.who.age}, your own age in Dr Trust</span>` : ''}</label>`; }).join('')}</div>`).join('');
  function check(r, how) {
    // The picture has no date, and its file name only tells when it was shared. So the day is always asked, unless this very report is saved already.
    const same = x => x.v.kg === r.v.kg && x.v.fat === r.v.fat && VALUES.filter(q => x.v[q.k] !== r.v[q.k]).length < 5, twin = how === 'read' && all().find(same), date = twin ? twin.d : how === 'edit' ? r.date : '', td = P.today(), days = [[td, 'Today'], [P.addDays(td, -1), 'Yesterday']]; if (how === 'read' && r.date && r.date < days[1][0]) days.push([r.date, nice(r.date)]);
    cur = { ...r, how, from: how === 'edit' ? date : twin ? twin.d : '' }; const n = VALUES.filter(q => r.v[q.k] !== undefined).length, names = r.flags.map(k => byKey[k].n);
    sheet(`${head(how === 'edit' ? 'Edit report' : how === 'type' ? 'Type your report' : 'Look over your report', how === 'read' ? `${n} of ${VALUES.length} values read${names.length ? '' : r.found === VALUES.length ? ', and the sums fit' : ''}` : how === 'type' ? 'Weight is needed. Leave empty what you do not have.' : nice(date))}
      ${names.length ? `<div class="note">${I('target')}<div>Please check ${names.length > 3 ? names.length + ' marked values' : `<b>${names.join(', ')}</b>`}. ${names.length > 1 ? 'These numbers were' : 'This number was'} not clear, so compare with your report.</div></div>` : ''}
      <div class="bd-day" role="group" aria-label="Day of the report"><b>Which day is this report from?</b><div class="chips">${days.map(([d, n]) => `<button class="chip" data-a="bdday" data-v="${d}">${n}</button>`).join('')}</div><label class="f">Or another day<input class="in" type="date" id="bi-date" max="${td}" value="${date}"></label><div class="sm" id="bi-day" aria-live="polite"></div></div>${rows()}
      <label class="bd-tick"><input type="checkbox" id="bi-w"${how === 'edit' && ((S.days[date] || {}).weight || {}).src !== 'scale' ? '' : ' checked'}><span>Use this weight in my weight log too</span></label><div class="bd-save"><div class="err" id="bi-e" role="alert"></div><button class="btn big" data-a="bdsave">Save</button></div>${how === 'edit' ? `<button class="btn red" data-a="bdrm" data-v="${date}">Remove this report</button>` : ''}`); $('#sheet').scrollTop = 0; $('#bi-date').onchange = daySaid; daySaid();
  }
  /** Marks the chosen day, and says at once when that day already has another report. */
  function daySaid() {
    const d = $('#bi-date').value, o = d && d !== cur.from && (S.days[d] || {}).scale, box = $('.bd-day'); box.classList.toggle('ask', !d || !!o); box.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === d));
    $('#bi-day').textContent = o ? `There is already a report for ${dayName(d)}, with ${n1(o.v.kg)} kg. Saving would replace it.` : cur.from ? (cur.from !== d ? `The report moves from ${dayName(cur.from)} to this day.` : cur.how === 'edit' ? 'Change the day to move this report.' : `You already saved this report under ${dayName(cur.from)}. Save again to update it, or change the day to move it.`) : d ? 'Each day keeps its own report.' : cur.how === 'read' ? 'The picture has no date on it, so please choose the day.' : 'Please choose the day.';
  }
  function typed() {
    const v = {}; for (const q of VALUES) { const el = $('#bi-' + q.k), t = el ? el.value.trim() : ''; if (!t) continue; if (q.text) { v[q.k] = t.replace(/[^\p{L}\p{N} ]/gu, '').slice(0, 24); continue; } const n = parseFloat(t.replace('−', '-').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')); if (!Number.isFinite(n) || n < q.lo || n > q.hi) return { err: `${q.n}: please check this number.`, k: q.k }; v[q.k] = n; }
    return { v };
  }
  const sorry = (t, s) => sheet(`${head(t)}<div class="soft">${s}</div>${canRead() ? '<button class="btn big" data-a="bdpick">Choose another picture</button>' : ''}<button class="btn line" data-a="bdtype">Type the numbers</button>`);
  /** What to save so that report b takes the place of a. The account merges entry by entry, so values that are gone must be removed by name. */
  function swap(a, b) {
    if (!a || !b) return { scale: b || DEL }; const f = { 'scale.t': b.t, 'scale.src': b.src };
    for (const m of ['v', 'r', 'who']) { const x = a[m] || {}, y = b[m] || {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) f[`scale.${m}.${k}`] = y[k] === undefined ? DEL : y[k]; } return f;
  }
  /** The tab has two parts: the scale, and lab reports (labs.js). Without calories only the lab part is there. */
  const onLab = () => noK() || ui.bdPart === 'lab' || (!ui.bdPart && !all().length && H.labs.any());
  let busy = false;
  /** Several pictures: one long page, or only the first when two of them are whole reports of their own. */
  function several(l) { const own = l.filter(p => p.words && (o => num(o.v.kg) && o.found >= 4)(readReport({ ...p, my: { age: prof().age }, last: null }))); if (own.length > 1) { toast(`${own.length} reports. This is the first, please share the others one by one`); return own[0]; } return stack(l); }
  /** Picks up what the phone has read: a report, a menu, or words. */
  async function pull() {
    if (!canRead() || busy) return; busy = true; let r = null; try { r = await app.report(); } catch (e) {} busy = false; if (!r || (!r.words && !r.error && !r.pdf && !r.text && !r.pages)) return; setTimeout(pull, 1200);   // another one may wait behind it
    if (!prof() || ui.ob) return toast('Finish the setup first, then share the picture again');
    if (r.text) return H.heard(r.text); if (r.pages) r = several(r.pages);
    if (r.pdf || r.error === 'pdf') { const b = r.pdf && app.sharedPdf && await app.sharedPdf(r.pdf); return b ? H.labs.pdf(b) : sorry('The PDF could not be opened', 'Please share it again, or save it on the phone and choose it in Body, Lab reports.'); } if (H.labs.waits() && H.labs.photo(r)) return; if (r.error) return sorry('The picture could not be read', 'Please share it again, or choose it from your pictures.'); const list = all(), o = readReport({ ...r, my: { age: prof().age }, last: list.length ? list[list.length - 1].v : null }); const report = num(o.v.kg) && o.found >= 4;
    if (!report && H.labs.photo(r)) return;
    if (!report && o.found < 6 && H.menuFrom && H.menuFrom(r)) return; if (noK()) return toast('Body reports are turned off in your plan');   // not a report: a menu or an order?
    if (!report) return sorry(o.found > 2 ? 'This does not look like a whole body report' : 'Halfstep could not use this picture', o.found > 2 ? `Only ${o.found} ${o.found === 1 ? 'value was' : 'values were'} found. Share the whole report from the Dr Trust app, not a part of it.` : 'It reads the body report from the Dr Trust app, lab reports, and menus or food orders written in English. A clear, straight picture works best.');
    check(o, 'read');
  }
  if (app && app.on) { app.on('report', pull); app.on('hello', () => setTimeout(pull, 300)); setTimeout(pull, 900); }
  document.addEventListener('toggle', e => { const d = e.target.dataset && e.target.dataset.d; if (d) e.target.open ? open.add(d) : open.delete(d); }, true);
  /** Another part of the report: the page is written anew, and the chosen name is brought into view. */
  const turn = () => { render(); const n = $('.bd-tabs'), on = n && n.querySelector('[aria-pressed=true]'); if (on) n.scrollLeft = on.offsetLeft - n.clientWidth / 2 + on.offsetWidth / 2; };
  /** For the Progress tab. */
  const bodyCard = () => { if (noK()) return ''; const l = all(), b = l[l.length - 1]; return `<section class="card" style="gap:10px"><div class="row"><span class="ic s">${I('body', 20)}</span><div class="col grow"><b>Scale report</b><span class="soft sm">${b ? `${nice(b.d)}${num(b.v.fat) ? `, ${n1(b.v.fat)}% fat` : ''}${num(b.v.lean) ? `, ${n1(b.v.lean)} kg without fat` : ''}` : 'Fat, muscle, water and more from your smart scale'}</span></div></div><div class="two"><button class="btn tint" data-a="bdadd">Add report</button><button class="btn line" data-a="lbpart" data-v="scale">Open</button></div></section>`; };

  return {
    tab: { id: 'body', get label() { return noK() ? 'Lab' : 'Body'; }, view: () => { if (!onLab()) return view(); C.clear(); return H.labs.view(); } }, bodyCard,
    csv(x, one) { const r = x.scale && x.scale.v; if (r) VALUES.forEach(q => r[q.k] !== undefined && one('Body report', r[q.k], q.u, q.n)); },
    /** The phone's back button goes from one value back to the overview. */
    back() { if (ui.tab !== 'body' || onLab() || group === 'all' || $('#sheet').open) return false; group = 'all'; turn(); scrollTo(0, was); return true; },
    after(tab) { if (tab === 'body') onLab() ? H.labs.after() : C.after(Object.keys(C.charts)); },
    actions: {
      bdgroup(b) { const y = scrollY; group = b.dataset.v; turn(); const n = $('.bd-nav'); if (n) scrollTo(0, Math.min(y, n.getBoundingClientRect().top + scrollY - 76)); },
      bdopen(b) { const k = b.dataset.v; if (!byKey[k]) return; if (group === 'all') was = scrollY; group = byKey[k].g; turn(); const el = document.getElementById('bv-' + k); if (!el) return; el.scrollIntoView({ block: 'start', behavior: 'instant' }); if (!calm()) el.classList.add('bd-hit'); },
      bdmore() { ui.bdMore = 1; render(true); }, bdadd() { sheet(`${head('Add a report')}${steps()}`); }, bdpick() { close(); app.pickReport(); },
      bdtype() { check({ v: {}, r: {}, who: {}, calc: [], flags: [], found: 0, date: '' }, 'type'); }, bdrep(b) { const r = S.days[b.dataset.v].scale; check({ v: r.v, r: r.r || {}, who: r.who || {}, calc: [], flags: [], found: 0, date: b.dataset.v, at: r.t }, 'edit'); },
      bdday(b) { $('#bi-date').value = b.dataset.v; $('#bi-e').textContent = ''; daySaid(); },
      bdsave(b) {
        const t = typed(), e = $('#bi-e'), d = $('#bi-date').value, no = (m, k) => { e.textContent = m; const el = k && $('#bi-' + k); if (el) el.focus(); }; if (t.err) return no(t.err, t.k); if (!d) return no('Please choose the day of this report.', 'date'); if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > P.today()) return no('Please pick today or an earlier day.', 'date'); if (!num(t.v.kg)) return no('Please add your weight.', 'kg');
        const m = mend(t.v), key = JSON.stringify([t.v, d]), ws = P.weights(S.days).filter(w => w.d < d), near = ws.length ? ws[ws.length - 1].v : prof().startKg, old = S.days[d] || {}, moved = cur.from && cur.from !== d ? cur.from : '', gone = moved && JSON.parse(JSON.stringify(S.days[moved] || {}));
        if (old.scale && cur.from !== d && b.dataset.over !== key) { b.dataset.over = key; return no(`${dayName(d)[0].toUpperCase() + dayName(d).slice(1)} already has a report with ${n1(old.scale.v.kg)} kg. Choose another day, or tap Save again to replace it.`); }
        if (m.flags.length && b.dataset.sure !== key) { b.dataset.sure = key; cur.flags = m.flags; return no(`${m.flags.slice(0, 3).map(k => byKey[k].n).join(', ')} ${m.flags.length === 1 ? 'does' : 'do'} not fit with the others. Tap Save again if the report really says so.`); }
        if (Math.abs(t.v.kg - near) > 6 && cur.how !== 'edit' && b.dataset.far !== key) { b.dataset.far = b.dataset.sure = key; return no(`That is ${n1(Math.abs(t.v.kg - near))} kg from your last weight. Tap Save again if it is right.`); }
        const r = {}; for (const k in cur.r || {}) if (t.v[k] === cur.v[k]) r[k] = cur.r[k];
        const now = { v: m.v, r, who: cur.who || {}, t: cur.at && P.today(new Date(cur.at)) === d ? cur.at : Date.now(), src: cur.how === 'edit' ? ((S.days[cur.from] || {}).scale || {}).src || 'typed' : cur.how === 'type' ? 'typed' : 'drtrust' }, was = old.scale && JSON.parse(JSON.stringify(old.scale)), f = swap(was, now); if ($('#bi-w').checked) f.weight = { v: P.r1(t.v.kg), t: Date.now(), src: 'scale' };
        const back = { ...swap(now, was), ...(f.weight ? { weight: old.weight || DEL } : {}) }; save(f, d); if (moved) save({ scale: DEL, ...((gone.weight || {}).src === 'scale' ? { weight: DEL } : {}) }, moved); close(); group = 'all'; ui.tab = 'body'; ui.bdPart = 'scale'; render();
        toast(`Report ${moved ? 'moved to' : was && cur.from !== d ? 'replaced for' : 'saved for'} ${dayName(d)}`, 'Undo', () => { save(back, d); if (moved) save({ scale: gone.scale, ...(gone.weight ? { weight: gone.weight } : {}) }, moved); });
      },
      bdrm(b) { const d = b.dataset.v, x = S.days[d], old = { scale: x.scale, weight: x.weight || DEL }; save({ scale: DEL, ...((x.weight || {}).src === 'scale' ? { weight: DEL } : {}) }, d); close(); toast('Report removed', 'Undo', () => save(old, d)); },
    },
  };
};
