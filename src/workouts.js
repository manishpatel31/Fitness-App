// Workout tab, the guided player, and the workout tile on Today. The moves and the rules live in moves.js.
import { beat } from './scene.js'; import { FEEL, proofOf, verdict } from './lamps.js'; import { sorter } from './sort.js'; import { spring } from './flow.js'; import { arrange, mergeOrder, repsIn, MOVES, moveById, drawMove, buildPlan, allowed, careText, easierMove, afterSession, clampLevel, isGentle, FIT, NEED } from './moves.js';

export default H => {
  const { P, S, store, I, $, esc, uid, buzz, ui, ls, day, prof, save, toast, sheet, close, head, confetti, ring, tile, isToday, render, A } = H;
  const PART = { warm: 'Warm-up', main: 'Main set', cool: 'Cool-down' }, WORD = { 5: 'Five easy minutes', 10: 'Ten minutes', 20: 'Twenty minutes', 30: 'Thirty minutes' }, INJ = { knee: 'knee', back: 'lower back', neck: 'neck', shoulder: 'shoulder', ankle: 'ankle', wrist: 'wrist' };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- choices, kept on main.fit ----------
  const fit = () => Object.assign({ lvl: 1, run: 0, hard: 0, offer: false, min: 10 }, S.main.fit);
  const setFit = f => store.main({ fit: { ...fit(), ...f } });
  const who = () => ({ inj: (prof() || {}).inj || [], cond: (prof() || {}).cond || [] });
  const lvl = () => clampLevel(fit().lvl, who());
  const lowOn = () => isGentle(who()) || (fit().low === undefined ? lvl() <= 2 || who().inj.some(i => i === 'knee' || i === 'ankle') : fit().low);
  const planFor = min => arrange((H.rung ? H.rung.plan : x => x)(buildPlan({ ...who(), level: lvl(), min, low: lowOn(), date: P.today() })), fit().ord);
  /** Heart disease and pregnancy need a doctor's yes before the first set. */
  const mustAsk = () => who().cond.some(c => c === 'heart' || c === 'pregnant') && !fit().okDoc;
  const doneOn = d => P.vals((S.days[d] || {}).workouts).filter(Boolean);
  const mins = l => l.reduce((t, x) => t + (x.min || 0), 0);

  const fig = (id, live) => `<svg class="fig" viewBox="0 -9 120 106" ${live ? `data-live="${id}" role="img" aria-label="${esc(moveById[id].name)}"` : 'aria-hidden="true"'}>${drawMove(moveById[id])}</svg>`;
  let raf = 0; const t00 = Date.now();
  function animate() {
    cancelAnimationFrame(raf); if (calm()) return; let last = 0;
    const go = t => { const l = document.querySelectorAll('.fig[data-live]'); if (!l.length) return; if (t - last > 30 && !(run && run.paused && dlg && dlg.open)) { last = t; l.forEach(e => { const m = moveById[e.dataset.live]; e.innerHTML = drawMove(m, (Date.now() - t00) / 1000 / m.cyc); }); } raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go);
  }

  // ---------- tab ----------
  function view() {
    const f = fit(), L = lvl(), pl = planFor(f.min), care = careText(who()), done = doneOn(P.today()), ask = mustAsk(), low = lowOn(), locked = isGentle(who());
    const free = new Set(pl.steps.filter(s => s.part === 'main' && s.round === 1).map(s => s.id)).size === pl.moves && pl.moves > 1;
    const row = s => { const m = moveById[s.id], key = s.part + s.id, open = ui.wkOpen === key, main = s.part === 'main', reps = repsIn(m, s.s); return `<div class="item wk-item${open ? ' open' : ''}" data-id="${s.id}"><div class="row" style="gap:0"><button class="wk-row" data-a="wkOpen" data-v="${key}" data-id="${s.id}" aria-expanded="${open}"><span class="wk-th">${fig(s.id)}</span><span class="col grow"><b>${m.name}</b><span class="soft sm">${s.s} seconds${m.sides ? ', both sides' : ''}</span></span><span class="chev">${I('next', 18)}</span></button>${main && free ? `<button class="grip" aria-label="Move ${m.name}. Drag, or use the up and down arrow keys."><i></i></button>` : ''}</div>
      <div class="wk-more"${open ? '' : ' inert'}><div><div class="wk-facts"><span><b>${main ? pl.rounds : 1}</b>${main && pl.rounds > 1 ? 'sets' : 'set'}</span><span><b>${reps || s.s + ' s'}</b>${reps ? m.sides ? 'reps a side' : 'reps, about' : 'hold or flow'}</span><span><b>${main ? s.rest + ' s' : '–'}</b>rest</span></div>${main ? `<div class="wk-rest" data-key="${key}" data-s="${s.rest}">${restUI(key, s.rest)}</div>` : ''}<button class="btn line full" data-a="wkMove" data-id="${s.id}">How to do it</button></div></div></div>`; };
    const block = part => `<div class="row sp wk-part"><span class="eye">${PART[part]}</span>${part === 'main' && pl.rounds > 1 ? `<span class="soft sm">${pl.rounds} rounds</span>` : ''}</div><div${part === 'main' && free ? ' data-sort="main"' : ''}>${pl.steps.filter(s => s.part === part && s.round <= 1).map(row).join('')}</div>${part === 'main' && pl.own ? '<button class="txt" data-a="wkUnsort">Back to the suggested order</button>' : ''}`;
    let days = 0; for (let i = 1; doneOn(P.addDays(P.today(), -i)).length; i++) days++;
    const star = pl.steps.find(s => s.part === 'main') || pl.steps[0], c = H.dark() ? ['#3A1650', '#7A2C6B', '#FFFFFF'] : ['#FF8A5B', '#FFC76B', '#3A1300'];
    return `<div class="stack">${H.stage(`<div class="gym" style="${beat()};background:linear-gradient(160deg,${c[0]},${c[1]})"><i class="ringout"></i><i class="ringout r2"></i><div class="act">${fig(star.id, true)}</div></div>`, [c[0], , , , , , , c[2]], `<span class="eye">Level ${L}, ${FIT[L - 1].n}</span><h1>${done.length ? 'Done for today' : WORD[f.min]}</h1>${done.length ? `<div class="soft">${mins(done)} minutes. Another set is optional.</div>` : days >= 3 ? '<div class="soft">Three days or more in a row. A rest day or five easy minutes is just as good today.</div>' : `<div class="soft">${moveById[star.id].name}, and ${pl.steps.filter(s => s.round <= 1).length - 1} more</div>`}`, 'move')}
    <div class="g2 stack"><div class="stack">
    ${care.length ? `<div class="note">${I('shield')}<div class="col" style="gap:8px">${care.map(c => `<div>${c}</div>`).join('')}${ask ? '<button class="btn line" data-a="wkDoc" style="align-self:flex-start">My doctor said it is fine</button>' : ''}</div></div>` : ''}
    <section class="card"><div class="seg" role="group" aria-label="Length">${[10, 20, 30].map(m => `<button data-a="wkMin" data-v="${m}" aria-pressed="${f.min === m}">${m} min</button>`).join('')}</div>
    <button class="wk-sw" data-a="wkLow" role="switch" aria-checked="${low}"${locked ? ' disabled' : ''}><span class="col grow"><b>Low impact</b><span class="soft sm">${locked ? 'Always on for you' : 'No jumping, quiet for the neighbours'}</span></span><i></i></button>
    <button class="btn big" data-a="wkGo" data-v="${f.min}"${ask ? ' disabled' : ''}>${I('play', 19)}Start ${f.min} minutes</button>
    <button class="btn line" data-a="wkGo" data-v="5"${ask ? ' disabled' : ''}>Low on energy? 5 easy minutes</button></section>
    <section class="card" style="gap:0"><div class="row sp"><h2>Today’s set</h2><span class="soft sm">about ${Math.round(pl.total / 60)} min</span></div>${['warm', 'main', 'cool'].map(block).join('')}</section></div>
    <div class="stack">${H.part('ladderCard')}
    <section class="card">${f.offer && L < clampLevel(9, who()) ? `<h2>Ready for level ${L + 1}?</h2><div class="soft">Three comfortable sessions in a row. Moving up is your choice.</div><div class="two"><button class="btn" data-a="wkUp">Move up</button><button class="btn line" data-a="wkStay">Stay here</button></div>` : `<div class="row sp"><h2>Next level</h2><span class="soft sm">${Math.min(NEED, f.run)} of ${NEED}</span></div><div class="wk-dots">${Array.from({ length: NEED }, (_, i) => `<i${i < f.run ? ' class="on"' : ''}></i>`).join('')}</div><div class="soft sm">${L >= clampLevel(9, who()) ? 'You are at the top level for you. Stay as long as you like.' : 'After each set you say easy, okay or hard. Three comfortable ones in a row and the next level is offered. Days off change nothing.'}</div>`}<button class="btn line" data-a="wkLevel">Choose my level</button></section>
    <section class="card"><h2>Did something else?</h2><div class="soft sm">Yoga, stretching, a game. It all counts.</div><button class="btn line" data-a="wkLog">${I('plus', 17)}Log it</button></section>
    <section class="card" style="gap:4px"><button class="wk-lib" data-a="wkLib" aria-expanded="${!!ui.wkLib}"><span class="col grow"><h2>All moves</h2><span class="soft sm">${MOVES.filter(m => allowed(m, who())).length} of ${MOVES.length} suit you</span></span>${I(ui.wkLib ? 'minus' : 'plus', 20)}</button>${ui.wkLib ? `<div class="wk-grid">${MOVES.map(m => { const ok = allowed(m, who()), bad = m.avoid.find(i => who().inj.includes(i)); return `<button data-a="wkMove" data-id="${m.id}"${ok ? '' : ' class="no"'}>${fig(m.id)}<b>${m.name}</b><span class="soft sm">${ok ? ['Easy', 'Medium', 'Hard'][m.d - 1] : bad ? 'Not for your ' + INJ[bad] : 'Left out for your health'}</span></button>`; }).join('')}</div>` : ''}</section>
    </div></div></div>`;
  }
  // ---------- rest timer inside a move's card ----------
  let rest = null, restT = 0; const restLeft = () => Math.max(0, Math.ceil((rest.end - Date.now()) / 1000));
  const restUI = (key, s) => { const on = rest && rest.key === key, n = on ? restLeft() : s; return `${ring(60, 6, on ? n / rest.all : 1, `<span class="num" style="font-size:19px"${on ? ' role="timer"' : ''}>${n}</span>`)}<span class="col grow"><b>Rest timer</b><span class="soft sm">${on ? 'Breathe slowly' : 'For between sets'}</span></span>${on ? '<button class="btn line" data-a="wkRestMore" aria-label="15 seconds more">+15</button><button class="btn" data-a="wkRestStop">Stop</button>' : `<button class="btn" data-a="wkRest" data-v="${key}" data-s="${s}">Start rest</button>`}`; };
  const restDraw = () => document.querySelectorAll('.wk-rest').forEach(e => { e.innerHTML = restUI(e.dataset.key, +e.dataset.s); });
  function restTick() { if (!rest) return; const n = restLeft(), e = document.querySelector(`.wk-rest[data-key="${rest.key}"]`); if (n) { if (e) { const f = e.querySelector('.f'), c = +f.getAttribute('stroke-dasharray'); f.setAttribute('stroke-dashoffset', c * (1 - n / rest.all)); e.querySelector('.num').textContent = n; } return; } restEnd(); H.feel('done'); toast('Rest is over. Next set'); }
  function restEnd() { clearInterval(restT); rest = null; restDraw(); }
  sorter({ feel: H.feel, tell: t => { const e = $('#said'); if (e) e.textContent = t; }, done(ids, id, key) { setFit({ ord: mergeOrder(fit().ord, ids) }); if (key) requestAnimationFrame(() => requestAnimationFrame(() => { const g = document.querySelector(`[data-sort] [data-id="${id}"] .grip`); if (g) g.focus({ preventScroll: true }); })); } });
  const tips = m => `<ul class="wk-tips">${m.tips.map(t => `<li>${t}</li>`).join('')}</ul>`;

  // ---------- player ----------
  let run = null, dlg = null, lock = null, timer = 0, ac = null;
  const segs = pl => pl.steps.flatMap((x, i) => [{ k: 'rest', i, s: x.rest }, { k: 'work', i, s: x.s }]);
  const cur = () => run.segs[run.at], step = (i = cur().i) => run.plan.steps[i];
  const leftMs = () => run.paused ? run.left : Math.max(0, run.ends - Date.now());
  const pref = k => ls.get('wk.' + k) === '1';
  function beep(f = 660, len = .12) { if (!pref('beep') || !ac) return; try { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.18, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + len); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + len); } catch (e) {} }
  function say(t) { if (!pref('voice') || !('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-IN'; speechSynthesis.speak(u); } catch (e) {} }
  const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} };
  async function awake(on) { try { if (on && !lock && 'wakeLock' in navigator && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; } }
  document.addEventListener('visibilitychange', () => { if (run && !document.hidden) { tick(); if (!run.paused) awake(true); } });

  // ---------- guess first: how will one minute feel, and how was it really ----------
  const MOUTH = ['M13 29q7-8 14 0', 'M13 27.500q7-4 14 0', 'M13 26.500h14', 'M13 25q7 5 14 0', 'M12 24q8 10 16 0z'], TINT = ['#EF6A5A', '#F29A4A', '#F2C63C', '#9CCB4C', '#3FB46E'];
  const faces = act => `<div class="gs-f" role="group" aria-label="How does it feel">${FEEL.map(([v, t], i) => `<button data-a="${act}" data-v="${v}"><svg viewBox="0 0 40 40" width="46" height="46" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="${TINT[i]}"/><circle cx="14" cy="17" r="2.300" fill="#2A1A10"/><circle cx="26" cy="17" r="2.300" fill="#2A1A10"/><path d="${MOUTH[i]}" fill="${i === 4 ? '#2A1A10' : 'none'}" stroke="#2A1A10" stroke-width="2.400" stroke-linecap="round"/></svg><span>${t}</span></button>`).join('')}</div>`;
  let want = 0; const asks = () => ls.get('guess.off') !== '1' && !P.vals((S.days[P.today()] || {}).guess).length;
  function guessSheet(min) { const p = proofOf(S.days); want = min; sheet(`${head('Guess first', 'How will the first minute feel?')}${faces('wkGuess')}<div class="soft sm">${p ? p.text : 'After one minute I ask how it really was. Then you know your own guesses.'}</div><button class="btn line" data-a="wkGuess">Just start</button>`); }
  const realRow = () => run.askReal ? `<section class="card gs-real"><b>One minute done. How is it really?</b>${faces('wkReal')}</section>` : run.told ? `<section class="card gs-real" role="status"><b>${run.told}</b>${run.worse ? '<button class="btn line" data-a="wkLeave">Stop here, it counts</button>' : ''}</section>` : '';
  const quietGuess = () => { if (run && run.asked && run.askReal && run.active - run.asked > 30000) { run.askReal = false; paint(); } else if (run && run.told && run.active - run.toldAt > 9000) { run.told = ''; paint(); } };
  function begin(min, guess) {
    if (rest) restEnd(); const pl = planFor(min); audio(); run = { plan: pl, segs: segs(pl), at: 0, paused: false, left: 0, ends: Date.now() + pl.steps[0].rest * 1000, seen: Date.now(), active: 0, work: 0, id: uid('k'), d: P.today(), lvl: pl.level, easy: pl.easy, screen: 'go', cue: '', keep: 0, guess: guess || 0 };
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'player'; document.body.appendChild(dlg);
      dlg.addEventListener('cancel', e => { if (run && run.screen !== 'end') { e.preventDefault(); A.wkLeave(); } });
      dlg.addEventListener('close', () => { if (run) { if (run.screen !== 'end') credit('stop'); shut(); } });
    }
    paint(); if (!dlg.open) dlg.showModal(); clearInterval(timer); timer = setInterval(tick, 200); awake(true); say('Get ready. ' + moveById[step().id].name); animate();
  }
  /** Real clock time, so a slowed-down tab still ends on time. A gap over two minutes means the phone was put away. */
  function tick() {
    if (!run || run.paused || run.screen !== 'go') return; const now = Date.now(), gap = now - run.seen;
    if (gap > 120000 || gap < -2000) { run.left = Math.max(0, Math.min(cur().s * 1000, run.ends - run.seen)); run.paused = true; run.seen = now; run.away = true; return paint(); }
    let from = run.seen, moved = false;
    while (now >= run.ends) { count(run.ends - from); from = run.ends; if (run.at === run.segs.length - 1) { run.seen = now; return finish(); } run.at++; run.ends += cur().s * 1000; moved = true; }
    count(now - from); run.seen = now; if (moved) enter(); else update(); if (!run) return; if (run.guess && !run.asked && run.active >= 60000) { run.asked = run.active; run.askReal = true; buzz('flip'); paint(); } else quietGuess();
    if (now - run.keep > 4000) { run.keep = now; ls.set('wk.live', JSON.stringify({ id: run.id, d: run.d, active: Math.round(run.active), lvl: run.lvl, easy: run.easy })); }
  }
  const count = ms => { run.active += Math.max(0, ms); if (cur().k === 'work') { run.work += Math.max(0, ms); run.seg = (run.segAt === run.at ? run.seg : 0) + Math.max(0, ms); run.segAt = run.at; } };
  /** The move that just ended was really done, not skipped: a ladder asks for its count. */
  const counted = () => { const w = run.segs[run.at - 1]; if (!w || w.k !== 'work' || run.segAt !== run.at - 1 || run.seg < w.s * 600 || !H.rung) return; const s = step(w.i); if (s.part === 'main') H.rung.after(run, s.id, s.s, s.round); run.seg = 0; };
  function enter() { counted(); run.cue = ''; const m = moveById[step().id]; if (cur().k === 'work') { beep(880, .3); buzz('thud'); say('Go'); } else { beep(520, .2); buzz('flip'); say((run.at ? 'Rest. Next, ' : '') + m.name); } paint(); }
  const jump = to => { run.at = to; const s = cur().s * 1000; run.left = s; run.ends = Date.now() + s; run.seen = Date.now(); enter(); };

  const clock = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const totalLeft = () => leftMs() + run.segs.slice(run.at + 1).reduce((t, x) => t + x.s * 1000, 0);
  function top(title, x = true) { return `<div class="wk-top">${x ? `<button class="icb" data-a="wkLeave" aria-label="Stop the workout">${I('x', 22)}</button>` : '<span style="width:12px"></span>'}<b class="grow">${title}</b>${x ? `<button class="wk-tog" data-a="wkSet" data-v="beep" aria-pressed="${pref('beep')}">${I('bell', 17)}Beep</button><button class="wk-tog" data-a="wkSet" data-v="voice" aria-pressed="${pref('voice')}">${I('coach', 17)}Voice</button>` : ''}</div>`; }
  function paint() {
    if (!run || !dlg) return; const c = cur(), s = step(), m = moveById[s.id], resting = c.k === 'rest', nx = run.plan.steps[c.i + 1], n = run.plan.steps.length;
    const name = run.plan.easy ? '5 easy minutes' : `${run.plan.min} minutes, level ${run.lvl}`;
    dlg.innerHTML = `${top(name)}<div class="wk-body"><div class="wk-prog"><div class="wk-bars">${run.plan.steps.map((_, i) => `<i${i < c.i ? ' class="on"' : i === c.i ? ' class="now"' : ''}></i>`).join('')}</div><div class="row sp sm soft"><span>${c.i + 1} of ${n}, ${s.part === 'main' && run.plan.rounds > 1 ? 'round ' + s.round + ' of ' + run.plan.rounds : PART[s.part].toLowerCase()}</span><span id="wkLeft"></span></div></div>
    <div class="wk-fig${resting ? ' rest' : ''}">${fig(s.id, true)}</div>
    <div class="wk-side"><div class="row" style="gap:14px"><div class="col grow" style="gap:5px"><span class="eye" id="wkState" aria-live="polite">${resting ? run.at ? 'Rest. Up next' : 'Get ready' : 'Go'}</span><h1>${m.name}</h1><div class="soft sm">${run.away ? 'You were away, so I paused here.' : resting ? s.s + ' seconds' + (m.sides ? ', both sides' : '') : nx ? 'Next: ' + moveById[nx.id].name.toLowerCase() : 'Last one'}</div></div><div id="wkRing"></div></div>${realRow()}${H.rung ? H.rung.row(run) : ''}
    <div class="card" style="gap:8px">${tips(m)}<div class="soft sm"><b>Easier:</b> ${m.ez}</div></div>
    <div class="wk-foot"><div class="wk-ctl"><button class="btn line" data-a="wkBack" aria-label="Previous move">${I('back', 20)}</button><button class="btn" data-a="wkPause">${I(run.paused ? 'play' : 'pause', 18)}${run.paused ? 'Continue' : 'Pause'}</button><button class="btn line" data-a="wkSkip">${resting ? 'Skip rest' : 'Skip'}</button></div>
    <div class="wk-ctl two2"><button class="btn line" data-a="wkSwap">Swap for easier</button><button class="btn red" data-a="wkUnwell">Pain or dizzy? Stop</button></div></div></div></div>`;
    update();
  }
  function update() {
    const c = cur(), ms = leftMs(), sec = Math.ceil(ms / 1000), r = $('#wkRing'); if (!r) return; const m = moveById[step().id];
    r.innerHTML = ring(92, 8, ms / (c.s * 1000), `<span class="num" role="timer">${sec}</span>`); $('#wkLeft').textContent = clock(totalLeft()) + ' left';
    if (c.k === 'work' && m.sides && ms <= c.s * 500) { $('#wkState').textContent = 'Other side'; if (run.cue !== 'side') { run.cue = 'side'; beep(740, .2); buzz('add'); say('Other side'); } }
    if (sec <= 3 && sec > 0 && run.cue !== 't' + sec && !run.paused) { run.cue = c.k === 'work' && m.sides ? run.cue : 't' + sec; if (run.beat !== run.at + '.' + sec) { run.beat = run.at + '.' + sec; beep(600, .08); } }
  }
  const pause = () => { if (!run.paused) { tick(); if (!run || run.screen !== 'go' || run.paused) return; run.left = leftMs(); run.paused = true; awake(false); } };
  const resume = () => { run.away = false; run.paused = false; run.ends = Date.now() + run.left; run.seen = Date.now(); run.screen = 'go'; awake(true); audio(); paint(); };
  const panel = (title, body, x = false) => { dlg.innerHTML = `${top(title, x)}<div class="wk-body wk-panel"><div class="stack">${body}</div></div>`; dlg.scrollTop = 0; };

  // ---------- ending ----------
  const planWork = () => run.plan.steps.reduce((t, x) => t + x.s * 1000, 0);
  /** Minutes really done always count, also when you stop early. Under half a minute is not saved. */
  function credit(how, feel) {
    ls.set('wk.live', null); const full = how === 'full' && run.work >= planWork() * .9, m = full ? run.plan.min : Math.max(1, Math.round(run.active / 60000)); run.full = full; run.min = m;
    if (run.active < 30000) { run.min = 0; return; }
    const e = { min: m, n: run.easy ? '5 easy minutes' : 'Home workout, level ' + run.lvl, src: 'guided', t: run.t || (run.t = Date.now()), lvl: run.lvl, full, ...(run.reps && Object.keys(run.reps).length ? { reps: run.reps } : {}) }; if (feel) e.feel = feel; save({ ['workouts.' + run.id]: e }, run.d);
  }
  const rate = feel => { const f = fit(), n = afterSession({ ...f, lvl: lvl() }, { full: !!run.full, feel, easy5: run.easy }, who()); setFit({ ...n, ...(feel === 'pain' ? { low: true } : {}) }); return n; };
  const stopAll = () => { clearInterval(timer); awake(false); try { speechSynthesis.cancel(); } catch (e) {} };
  const shut = () => { stopAll(); cancelAnimationFrame(raf); run = null; if (dlg && dlg.open) dlg.close(); if (dlg) dlg.innerHTML = ''; render(true); };
  function finish() {
    stopAll(); run.screen = 'end'; credit('full'); beep(990, .5); H.feel('win'); say('Well done');
    panel('Finished', `<div class="col" style="gap:8px;text-align:center;align-items:center"><span class="ic gold" style="width:64px;height:64px;border-radius:50%">${I('check', 32, 2.6)}</span><h1>${run.min ? run.min + (run.min === 1 ? ' minute done' : ' minutes done') : 'That is the end'}</h1><div class="soft">${run.full || !run.min ? 'You showed up. That is the hard part.' : 'You skipped a few, and it still counts.'}</div></div><section class="card"><h2>How did it feel?</h2><div class="wk-feel">${[['easy', 'Easy', 'I could do more'], ['okay', 'Okay', 'Just right'], ['hard', 'Hard', 'Too much today']].map(([v, a, b]) => `<button class="opt" data-a="wkFeel" data-v="${v}"><span class="col"><b>${a}</b><span class="soft sm">${b}</span></span></button>`).join('')}</div><button class="txt" data-a="wkHurt">Something hurt</button></section><button class="btn line" data-a="wkClose">Close without answering</button>`);
    if (run.min) { confetti(); const c = document.getElementById('confetti'); if (c) dlg.appendChild(c); }   // inside the dialog, or it would be hidden behind it
  }
  const advice = () => `<div class="note">${I('shield')}<div><b>Call 112 now</b> for chest pain or pressure, fainting, trouble breathing that does not settle, or pain going to the arm, jaw or back.</div></div><a class="btn red" href="tel:112">Call 112</a><section class="card"><div><b>Dizzy or sick?</b> <span class="soft">Sit or lie down. Sip water. Stand up slowly. If it happens again, see a doctor before the next workout.</span></div><div><b>A sharp or joint pain?</b> <span class="soft">Do not push through it. If it lasts more than a few days, or there is swelling, see a doctor.</span></div>${who().cond.includes('diabetes') ? '<div><b>Shaky or sweaty?</b> <span class="soft">It may be low sugar. Eat something sweet now and check your sugar.</span></div>' : ''}</section>`;

  const actions = {
    wkMin(b) { setFit({ min: +b.dataset.v }); }, wkLow() { setFit({ low: !lowOn() }); }, wkDoc() { setFit({ okDoc: true }); }, wkLib() { ui.wkLib = !ui.wkLib; render(true); },
    wkOpen(b) {
      const it = b.closest('.wk-item'), was = document.querySelector('.wk-item.open'), set = (e, on) => { const box = e.querySelector('.wk-more'), h0 = box.offsetHeight; e.classList.toggle('open', on); box.inert = !on; e.querySelector('.wk-row').setAttribute('aria-expanded', on); spring(box, { height: [h0 + 'px', on ? box.firstChild.offsetHeight + 'px' : '0px'] }, { visualDuration: .26, bounce: on ? .22 : 0 }); };
      const on = !it.classList.contains('open'); if (was && was !== it) set(was, false); set(it, on); ui.wkOpen = on ? b.dataset.v : '';
    },
    wkUnsort() { const o = fit().ord; setFit({ ord: null }); toast('Suggested order is back', 'Undo', () => setFit({ ord: o })); },
    wkRest(b) { clearInterval(restT); const s = +b.dataset.s; rest = { key: b.dataset.v, all: s, end: Date.now() + s * 1000 }; restDraw(); restT = setInterval(restTick, 250); }, wkRestMore() { if (rest) { rest.end += 15000; rest.all = Math.max(rest.all, restLeft()); restTick(); } }, wkRestStop() { restEnd(); },
    wkLog() { ui.date = P.today(); A.workout(); },
    wkGo(b) { close(); if (mustAsk()) { ui.tab = 'work'; return render(); } const min = +b.dataset.v || fit().min; if (asks()) return guessSheet(min); begin(min); },
    wkGuess(b) { close(); begin(want || fit().min, +b.dataset.v || 0); },
    wkReal(b) { const v = +b.dataset.v; run.askReal = false; run.told = verdict(run.guess, v); run.worse = v < run.guess || v === 1; run.toldAt = run.active; save({ ['guess.' + run.id]: { a: run.guess, b: v } }, run.d); paint(); },
    wkMove(b) { const m = moveById[b.dataset.id], bad = m.avoid.filter(i => who().inj.includes(i)); sheet(`${head(m.name, ['Easy', 'Medium', 'Hard'][m.d - 1] + (m.imp ? ', with jumps' : ', low impact'))}<div class="wk-fig">${fig(m.id, true)}</div>${bad.length ? `<div class="note">${I('shield')}<div>I leave this out of your sets because of your ${bad.map(i => INJ[i]).join(' and ')}.</div></div>` : ''}${tips(m)}<div><b>Common mistake:</b> <span class="soft">${m.bad}</span></div><div><b>${m.imp ? 'Low-impact way' : 'Easier'}:</b> <span class="soft">${m.ez}</span></div>`); animate(); },
    wkLevel() { sheet(`${head('Your level', 'Pick what feels right. You can change it any time.')}<div class="stack" style="gap:8px">${FIT.slice(0, clampLevel(9, who())).map((f, i) => `<button class="opt" data-a="wkPick" data-v="${i + 1}" aria-pressed="${lvl() === i + 1}"><span class="col"><b>${i + 1}. ${f.n}</b><span class="soft sm">${['Easy moves, longer rests', 'A few medium moves', 'Mostly medium moves', 'Some hard moves', 'Hard moves, short rests'][i]}</span></span><span class="tick">${I('check', 20, 2.4)}</span></button>`).join('')}</div>${isGentle(who()) ? '<div class="soft sm">Higher levels are hidden because of what you told me about your health.</div>' : ''}`); },
    wkPick(b) { setFit({ lvl: +b.dataset.v, run: 0, hard: 0, offer: false }); close(); toast('Level ' + b.dataset.v + ', ' + FIT[b.dataset.v - 1].n); },
    wkUp() { const l = clampLevel(lvl() + 1, who()); setFit({ lvl: l, run: 0, hard: 0, offer: false }); if (run) return shut(); toast('Welcome to level ' + l); }, wkStay() { setFit({ run: 0, offer: false }); if (run) shut(); },
    // player
    wkPause() { if (run.paused) resume(); else { pause(); if (run && run.screen === 'go') paint(); } },
    ldbump(b) { H.rung.bump(run, +b.dataset.v); paint(); }, ldsave() { H.rung.save(run); H.feel('add'); paint(); if (run.screen === 'end') credit('full'); },
    wkSkip() { if (run.paused) { run.paused = false; run.away = false; awake(true); } else tick(); if (!run || run.screen !== 'go') return; if (run.at === run.segs.length - 1) return finish(); jump(run.at + 1); },
    wkBack() { run.paused = false; run.away = false; awake(true); const c = cur(), i = c.k === 'work' && c.s * 1000 - leftMs() > 4000 ? c.i : Math.max(0, c.i - 1); jump(i * 2); },
    wkSet(b) { const k = b.dataset.v, on = !pref(k); ls.set('wk.' + k, on ? '1' : null); audio(); b.setAttribute('aria-pressed', on); if (on) k === 'beep' ? beep() : say('Voice is on'); else if (k === 'voice') try { speechSynthesis.cancel(); } catch (e) {} },
    wkSwap() { const i = cur().i, s = step(), to = easierMove(s.id, who(), run.plan.steps.map(x => x.id)); run.plan.steps.forEach((x, n) => { if (n >= i && x.id === s.id && x.part === s.part) x.id = to; }); run.cue = ''; say(moveById[to].name); paint(); },
    wkLeave() { pause(); if (!run || run.screen === 'end') return; run.screen = 'ask'; const m = Math.round(run.active / 60000); panel('Stop here?', `<h1>Stop here?</h1><div class="soft">${run.active < 30000 ? 'You only just started, so nothing is saved yet.' : `You did about ${Math.max(1, m)} ${m > 1 ? 'minutes' : 'minute'}. ${m > 1 ? 'They count' : 'It counts'}.`}</div><button class="btn big" data-a="wkResume">Keep going</button><button class="btn line big" data-a="wkQuit">${run.active < 30000 ? 'Stop' : 'Save and stop'}</button><button class="btn red" data-a="wkUnwell">I stopped because of pain or dizziness</button>`); },
    wkResume() { resume(); },
    wkQuit() { run.screen = 'end'; credit('stop'); const m = run.min; if (m && !run.easy) rate(); shut(); if (m) toast(m + (m === 1 ? ' minute saved' : ' minutes saved')); },
    wkUnwell() { pause(); if (!run || run.screen === 'end') return; run.screen = 'ask'; panel('Stop and sit down', `<h1>Stop and sit down</h1>${advice()}<button class="btn big" data-a="wkHurt">End the workout</button><button class="btn line" data-a="wkResume">I am fine, carry on</button>`); },
    wkHurt() { const was = lvl(); run.screen = 'end'; stopAll(); credit(run.full ? 'full' : 'stop', 'pain'); const n = rate('pain'); panel('Rest now', `<h1>Rest now</h1><div class="soft">${run.min ? 'Your ' + (run.min === 1 ? 'minute is' : run.min + ' minutes are') + ' saved. ' : ''}${n.lvl < was ? 'The next set will be one level easier.' : 'The next set stays gentle.'} Come back only when you feel well.</div>${advice()}<button class="btn big" data-a="wkClose">Close</button>`); },
    wkFeel(b) { const v = b.dataset.v, was = lvl(), easy = run.easy || !run.full; credit('full', v); const n = rate(v); if (n.offer) return panel('Nicely done', `<h1>Ready for level ${n.lvl + 1}?</h1><div class="soft">Three comfortable sessions in a row. Level ${n.lvl + 1} is ${FIT[n.lvl].n.toLowerCase()}. You can always come back down.</div><button class="btn big" data-a="wkUp">Move up</button><button class="btn line big" data-a="wkStay">Stay at level ${n.lvl}</button>`); const up = v !== 'hard' && H.rung && H.rung.offer(); if (up) return panel('Nicely done', `<h1>The next rung?</h1><div class="wk-fig">${fig(up.next, true)}</div><div class="soft">${moveById[up.id].name} has become easy. Next on your ladder: <b>${moveById[up.next].name}</b>. You can always step down again.</div><button class="btn big" data-a="ldclimb" data-v="${up.L.id}">Climb</button><button class="btn line big" data-a="ldwait" data-v="${up.L.id}">Stay here</button>`); shut(); toast(n.lvl < was ? 'Next time will be one level easier' : v === 'hard' ? 'Thanks. The level stays as it is' : easy ? 'Saved' : `Saved. ${n.run} of ${NEED} comfortable ones`); },
    ldclimb(b) { shut(); A.ldup(b); }, ldwait(b) { shut(); A.ldno(b); }, wkClose() { shut(); },
  };

  /** Today's tile: one tap starts the set, and other activity can still be typed in. */
  function workoutTile(d) {
    const l = P.vals(d.workouts).filter(Boolean), m = mins(l), f = fit();
    if (!isToday() || l.length) return tile('work', 'Workout', `<button class="num" data-a="workout" data-n="work">${m} <small>min</small></button>`, l.length ? esc(l[l.length - 1].n) : 'Nothing logged', l.length ? `<button class="btn tint" data-a="workout">${I('check', 18)}Done</button>` : '<button class="btn line" data-a="workout">I did one</button>');
    return tile('work', 'Workout', `<button class="num" data-a="tab" data-v="work">${f.min} <small>min</small></button>`, `Level ${lvl()}${lowOn() ? ', low impact' : ''}`, `<div class="two" style="gap:8px"><button class="btn main" style="padding:0 16px" data-a="wkGo" data-v="${f.min}">Start</button><button class="btn" style="padding:0 16px" data-a="workout">Log</button></div>`, '', `<div class="act">${fig((planFor(f.min).steps.find(s => s.part === 'main') || planFor(f.min).steps[0]).id, true)}</div>`);
  }
  /** If the app was closed in the middle of a set, the minutes done are saved the next time it opens. */
  let looked = false;
  function rescue() {
    if (looked || run || !prof()) return; looked = true; let l; try { l = JSON.parse(ls.get('wk.live')); } catch (e) {} if (!l) return; ls.set('wk.live', null);
    if (!/^\d{4}-\d\d-\d\d$/.test(l.d) || !/^k\w+$/.test(l.id) || !(l.active >= 30000 && l.active < 4e6) || ((S.days[l.d] || {}).workouts || {})[l.id]) return;
    const m = Math.max(1, Math.round(l.active / 60000)); save({ ['workouts.' + l.id]: { min: m, n: l.easy ? '5 easy minutes' : 'Home workout, level ' + (+l.lvl || 1), src: 'guided', t: Date.now(), lvl: +l.lvl || 1, full: false } }, l.d); toast(`Your last workout is saved: ${m} min`);
  }
  document.addEventListener('keydown', e => { if (e.key === ' ' && run && run.screen === 'go' && dlg.open && !/BUTTON|INPUT|A/.test(e.target.tagName)) { e.preventDefault(); actions.wkPause(); } });
  return { tab: { id: 'work', label: 'Workout', view }, actions, workoutTile, workoutLine: d => { const l = P.vals(d.workouts).filter(Boolean), f = fit(); return l.length ? { s: `${mins(l)} min, ${l[l.length - 1].n}` } : { s: (H.door && H.door.line(d)) || `${f.min} min, level ${lvl()}`, btn: `<button class="btn" data-a="wkGo" data-v="${f.min}">Start</button>` }; }, after: tab => { rescue(); if (document.querySelector('#view .fig[data-live]')) animate(); } };
};
