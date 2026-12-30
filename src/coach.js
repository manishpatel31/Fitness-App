// Coach tab, weekly review, morning line and typed-meal estimates. Rules live in safety.js, prompts in coach-core.js.
import { PROVIDERS, IDS, readCfg, cleanKey, ready, listModels, ask } from './ai.js';
import { danger, advice, calls, gentle, screen, scolds, langOf } from './safety.js';
import { mentioned } from './foods.js';
import { summary, chatPrompt, review, reviewPrompt, parseReview, morningPrompt, estimatePrompt, parseEstimate, format, clip } from './coach-core.js';

import { beat, coachFace, foodPic } from './scene.js';
export default H => {
  const { P, S, DEL, store, I, $, esc, n0, n1, uid, qty, ls, ui, SLOT, prof, goals, noK, target, slot, day, save, toast, sheet, close, head, diet, entry, render, A } = H;
  const cfg = () => readCfg(ls.get('ai')), keep = c => ls.set('ai', JSON.stringify(c)), KEEP = 30;
  const st = { busy: '', err: '', jump: false, est: null, estFor: '', tried: '' };
  const online = () => navigator.onLine !== false, floor = () => P.LIMITS.minKcal[prof().sex] || 1500, ctx = () => ({ floor: floor(), noK: noK() });
  // "Delete everything" and "remove from this device" take the keys with them
  store.onChange(why => { if (why === 'wipe') { ls.set('ai', null); st.busy = st.err = ''; } });
  const sum = c => summary({ days: S.days, p: prof(), t: target(), goals: goals(), now: P.today(), share: c.share, noK: noK(), lab: c.share.lab === true && H.labs ? H.labs.coach() : '' });
  const msgs = () => Object.entries(S.main.chat || {}).filter(e => e[1] && typeof e[1].x === 'string').sort((a, b) => a[1].t - b[1].t);
  const redraw = () => { if (ui.tab === 'coach' && !ui.ob && prof()) render(true); };
  const run = async (c, q) => { if (!online()) throw new Error('You are offline. Your logs still save. The coach will be here when the internet is back.'); return ask(c, q, { save: x => { const n = cfg(); keep({ ...x, keys: n.keys, share: n.share, morning: n.morning }); } }); };

  // for the lab reports: unclear rows, and a question about the newest values
  H.aiReady = () => ready(cfg()).length > 0; H.askAi = q => run(cfg(), q); H.shares = k => cfg().share[k] === true; H.share = k => { const c = cfg(); c.share[k] = true; keep(c); }; H.toCoach = q => { ui.tab = 'coach'; ui.slot = null; render(); send(q); };

  // ---------- chat ----------
  function add(m) {
    const id = uid('c'), f = { ['chat.' + id]: { ...m, x: m.x.slice(0, 2500), t: Math.max(Date.now(), ...msgs().slice(-1).map(e => e[1].t + 1)) } };
    msgs().slice(0, Math.max(0, msgs().length + 1 - KEEP)).forEach(([i]) => { f['chat.' + i] = DEL; }); st.jump = true; return store.main(f);
  }
  async function reply() {
    const all = msgs(), last = all[all.length - 1]; if (st.busy || !last || last[1].r !== 'u') return; const text = last[1].x, d = danger(text); st.err = '';
    if (d) return add({ r: 'a', x: advice(d, text), s: d });
    const c = cfg(); if (!ready(c).length) { st.err = Object.keys(c.keys).length ? 'Your saved key was not accepted. Please check it in Settings.' : 'To get an answer, add a free AI key. It takes about two minutes, once.'; st.jump = true; return redraw(); }
    st.busy = 'chat'; st.jump = true; redraw();
    try {
      const h = all.slice(-9).map(e => ({ role: e[1].r === 'u' ? 'user' : 'assistant', text: e[1].x })); while (h[0].role !== 'user') h.shift();
      const r = await run(c, { sys: chatPrompt(sum(c), { ...ctx(), lang: langOf(h[h.length - 1].text), foods: noK() ? [] : mentioned(h[h.length - 1].text, H.allFoods()) }), msgs: h }), s = screen(r.text.slice(0, 4000), ctx()); st.busy = '';
      if (prof() && (S.main.chat || {})[last[0]]) await add({ r: 'a', x: s.text, n: s.cut.length ? 'I left out a part of the answer that was not safe. Your target in the app stays the same.' : gentle(text), p: r.provider });
    } catch (e) { st.busy = ''; st.err = e.message; st.jump = true; }
    redraw();
  }
  async function send(x) { const t = clipMsg(x); if (!t || st.busy) return; const i = $('#co-in'); if (i) i.value = ''; await add({ r: 'u', x: t }); await reply(); }
  const clipMsg = x => String(x || '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, 1000);
  document.addEventListener('keydown', e => { if (e.target.id === 'co-in' && e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(min-width:900px)').matches) { e.preventDefault(); send(e.target.value); } });

  const bubble = m => m.r === 'u' ? `<div class="co-m me">${esc(m.x)}</div>` : `<div class="co-m${m.s ? ' alert' : ''}">${m.s ? `<b class="row" style="gap:8px">${I('shield', 19)}Please read this first</b>` : ''}${format(m.x, esc)}${m.s ? `<div class="chips">${calls(m.s).map(n => `<a class="btn" href="tel:${n}">Call ${n}</a>`).join('')}</div>` : ''}${m.n ? `<div class="note">${I('shield', 19)}<div>${esc(m.n)}</div></div>` : ''}</div>`;
  function weekCard() {
    const r = review({ days: S.days, now: P.today(), t: target(), goals: goals(), noK: noK() }), sh = d => P.toDate(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    if (!r.enough) return `<section class="card"><h2>Your week</h2><div class="soft">Log on any three days and your weekly review shows up here. ${r.logged ? `You have ${r.logged} so far.` : ''}</div></section>`;
    const w = S.main.week, ai = w && w.x && P.dayGap(w.d, P.today()) < 7 && !w.noK === !noK() ? w : null, c = cfg(), has = ready(c).length, f = S.main.focus, next = ai ? ai.next : r.next, kept = f && f.x === next && P.dayGap(f.d, P.today()) < 7;
    const nums = [...(noK() || r.kg === null ? [] : [[(r.kg > 0 ? '+' : r.kg < 0 ? '−' : '') + n1(Math.abs(r.kg)) + ' kg', '7-day average']]), ...(noK() || !r.kcal ? [] : [[n0(r.kcal), 'kcal a day']]), [r.workouts, r.workouts === 1 ? 'workout' : 'workouts'], ...(r.steps ? [[n0(r.steps), 'steps a day']] : []), [r.logged + ' of 7', 'days logged']].slice(0, 3);
    return `<section class="card"><div class="row sp wrap" style="gap:4px 12px"><h2>Your week</h2><span class="soft sm">${sh(r.from)} to ${sh(r.to)}</span></div><div class="co-n">${nums.map(([a, b]) => `<div class="col" style="gap:5px"><span class="num">${a}</span><span class="soft sm">${b}</span></div>`).join('')}</div><hr class="hr">
    <div class="col"><b>What worked</b><div class="soft">${esc(ai ? ai.x : r.worked)}</div></div><div class="col"><b>One thing for this week</b><div class="soft">${esc(next)}</div></div>${r.rest ? `<div class="soft sm">${esc(r.rest)}</div>` : ''}${ai ? '<div class="soft sm">Worded by AI from your own numbers.</div>' : ''}
    <div class="row wrap" style="gap:10px"><button class="btn tint grow" data-a="coKeep"${kept ? ' disabled' : ''}>${kept ? I('check', 18) + 'On Today now' : 'Show on Today'}</button>${has && !(ai && ai.d === P.today()) ? `<button class="btn line" data-a="coWeek"${st.busy ? ' disabled' : ''}>${st.busy === 'week' ? 'Writing…' : ai ? 'Write again' : 'Write it with AI'}</button>` : ''}</div></section>`;
  }
  const ASK = ['What can I eat for dinner?', 'Protein kaise badhaun?', 'I ate a lot yesterday', 'मेरा हफ्ता कैसा रहा?'];
  function view() {
    const c = cfg(), has = ready(c), all = msgs(), open = all.length && all[all.length - 1][1].r === 'u' && !st.busy;
    const chat = `<div class="co-chat" aria-live="polite">${all.length ? '' : `<div class="co-m"><div>Hi. Ask me about food, workouts or your week. English, Hindi or Hinglish, all fine.</div></div>`}${all.map(e => bubble(e[1])).join('')}${st.busy === 'chat' ? '<div class="co-m co-dots" role="status" aria-label="The coach is writing"><i></i><i></i><i></i></div>' : ''}${st.err ? `<div class="card" role="alert"><div>${esc(st.err)}</div><div class="row wrap" style="gap:10px">${has.length ? '' : '<button class="btn" data-a="coSet">Add a free key</button>'}${open ? '<button class="btn line" data-a="coRetry">Try again</button>' : ''}</div></div>` : ''}</div>
    ${all.length ? '' : `<div class="chips">${ASK.map(q => `<button class="chip" data-a="coAsk" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}
    <div class="row sp wrap sm soft" style="gap:2px 12px"><span class="grow">${has.length ? `Goes to ${esc(PROVIDERS[has[0]].name)} with a summary of your logs. AI can be wrong.` : 'Not a doctor. In an emergency call 112.'}</span>${all.length ? '<button class="txt" data-a="coClear">Clear chat</button>' : ''}</div>
    <div class="co-foot"><textarea class="in" id="co-in" rows="1" maxlength="1000" placeholder="Ask about food or your week" aria-label="Message the coach"></textarea><button class="btn" data-a="coSend" aria-label="Send"${st.busy ? ' disabled' : ''}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 3.5L3.5 10.5l6.5 3 3 6.5z"/></svg></button></div>`;
    const hue = H.dark() ? ['#0E3B4A', '#1F7A78', '#FFFFFF'] : ['#6FD3E8', '#C6F1E4', '#04282F'];
    return `<div class="stack">${H.stage(`<div class="talk" style="${beat()};background:linear-gradient(150deg,${hue[0]},${hue[1]})"><i class="say s1"></i><i class="say s2"></i><i class="say s3"></i>${coachFace(148, st.busy ? 'think' : '')}</div>`, [hue[0], , , , , , , hue[2]], `<h1>Coach</h1><div class="soft">${st.busy ? 'Thinking…' : 'Ask me anything about food, workouts or your week.'}</div>`, 'chat')}${has.length || all.length ? '' : `<div class="note">${I('coach')}<div class="grow">The weekly review below works by itself. To chat, add a free AI key once.<br><button class="txt" style="color:inherit;text-decoration:underline" data-a="coSet">Set it up</button></div></div>`}<div class="g2 stack co-g"><div class="stack co-w">${weekCard()}</div><section class="stack co-c">${chat}</section></div></div>`;
  }
  function after(tab) {
    if (tab === 'coach' && st.jump) { st.jump = false; requestAnimationFrame(() => { const e = [...document.querySelectorAll('.co-chat > *')].pop(), f = $('.co-foot'); if (!e) return; const bottom = innerHeight - f.offsetHeight - (matchMedia('(min-width:900px)').matches ? 90 : 100), r = e.getBoundingClientRect(); scrollBy({ top: Math.min(r.top - 80, r.bottom - bottom) }); }); }
    if (tab === 'today') morning();
  }

  // ---------- morning line: at most one try a day, the app's own line shows until then ----------
  const own = () => P.checkin(S.days, P.today(), target());
  function checkin() { const m = S.main.morning; return m && m.d === P.today() && m.b === own() && !/very light|Eating too little/.test(m.b) ? m.x : own(); }
  async function morning() {
    const d = P.today(), c = cfg(), b = own(); if (ui.date !== d || st.tried === d || !c.morning || !ready(c).length || !online() || (S.main.morning && S.main.morning.d === d) || ls.get('morningTry') === d || /very light/.test(b)) return;
    st.tried = d; ls.set('morningTry', d); const q = morningPrompt(b, noK());
    try { const r = await run(c, { sys: q.sys, msgs: [{ role: 'user', text: q.msg }] }), x = clip(r.text.replace(/^["“]|["”]$/g, ''), 200), s = screen(x, ctx()); if (x.length < 8 || x.length > 160 || s.cut.length || s.text !== x || scolds(x) || danger(x) || /\d/.test(x)) return; if (prof()) store.main({ morning: { d, b, x } }); } catch (e) { /* the app's own line is already showing */ }
  }

  // ---------- typed meal ----------
  const estForm = (t, m = '') => sheet(`${head('Estimate a meal', 'Type it as you would say it.')}<textarea class="in" id="co-et" maxlength="300" style="min-height:84px" placeholder="2 roti, thoda paneer, half plate chowmein" aria-label="What you ate" data-focus>${esc(t)}</textarea><div class="err" id="co-ee" role="alert">${esc(m)}</div><button class="btn big" data-a="coEstGo"${st.busy === 'est' ? ' disabled' : ''}>${st.busy === 'est' ? 'Working it out…' : 'Estimate'}</button><div class="soft sm">Only this text and your veg or non-veg choice are sent.</div>`);
  const estList = () => sheet(`${head('Check and add', noK() ? 'Fix the portions if needed.' : 'An estimate, with 10% added to be safe. Fix anything.')}<div>${st.est.map((f, i) => `<div class="co-e"><div class="row"><input type="checkbox" class="tickbox" checked id="ec${i}" aria-label="Add ${esc(f.n)}">${foodPic(f, 40)}<input class="in" id="en${i}" maxlength="60" value="${esc(f.n)}" aria-label="Dish name"></div><div class="row sm soft"><span class="grow">${esc(f.u)}</span><label>Qty<input class="in" id="eq${i}" inputmode="decimal" value="${f.q}"></label><label class="kc">kcal each<input class="in" id="ek${i}" inputmode="numeric" value="${f.k}"></label></div></div>`).join('')}</div><label class="row" style="min-height:44px"><input type="checkbox" class="tickbox" id="em">Also keep in My dishes</label><div class="err" id="co-ee" role="alert"></div><button class="btn big" data-a="coEstAdd">Add to ${SLOT[slot()].toLowerCase()}</button>`);
  const numOf = (id, lo, hi) => { const v = parseFloat(String($(id).value).replace(/,/g, '.')); return v >= lo && v <= hi ? v : null; };

  // ---------- settings ----------
  const other = () => { try { return localStorage.getItem('pathshalaAI'); } catch (e) { return null; } };
  const sw = (k, on, a, b) => `<button class="opt" data-a="coSw" data-k="${k}" role="switch" aria-checked="${on}" aria-pressed="${on}"><span class="col"><b>${a}</b><span class="soft sm">${b}</span></span><span class="tick">${I('check', 20, 2.4)}</span></button>`;
  function settings() {
    const c = cfg(), any = Object.keys(c.keys).length;
    return `<section class="card" id="co-set"><h2>AI coach</h2><div class="soft sm">Free keys, kept only on this device. If one runs out, the next takes over. Everything else works without a key.</div>${IDS.map(p => `<div class="item wrap"><div class="col" style="flex:1 1 105px"><b>${PROVIDERS[p].name}</b><span class="soft sm${c.bad[p] ? ' err' : ''}">${c.bad[p] ? 'Key not accepted' : c.keys[p] ? 'Key saved' : PROVIDERS[p].note}</span></div>${c.keys[p] ? `<span class="row" style="gap:8px"><button class="btn tint" data-a="coTest" data-p="${p}">Test</button><button class="btn red" data-a="coDel" data-p="${p}">Remove</button></span>` : `<button class="btn line" data-a="coKey" data-p="${p}">Add key</button>`}</div>`).join('')}
    ${!any && other() ? '<button class="btn line" data-a="coOther">Use my key from पाठShala</button>' : ''}<div class="soft sm">When you chat, that company receives your message and a summary of your last 14 days. On free plans it may also use this to improve its models. Your name and email are never sent.</div>
    ${sw('weight', c.share.weight !== false, 'Share my weight', 'Weight trend and goal')}${noK() ? '' : sw('body', c.share.weight !== false && c.share.body !== false, 'Share my scale report', c.share.weight === false ? 'Needs “Share my weight” too' : 'Newest body report, and the first one')}${sw('lab', c.share.lab === true, 'Share my lab values', 'Newest values from your lab reports, without lab or name')}${sw('health', c.share.health !== false, 'Share health conditions', 'Conditions and old injuries, so advice fits')}${sw('morning', c.morning, 'Morning line by AI', 'One short message a day')}</section>`;
  }
  const keyForm = p => sheet(`${head('Add a ' + PROVIDERS[p].name + ' key', esc(PROVIDERS[p].steps))}<a class="btn line" href="${PROVIDERS[p].url}" target="_blank" rel="noopener noreferrer">Open ${PROVIDERS[p].name}</a><label class="f">Paste the key<input class="in" id="co-k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" data-focus></label><div class="err" id="co-ke" role="alert"></div><button class="btn big" data-a="coKeyOk" data-p="${p}">Save and test</button><div class="soft sm">Do not turn on billing there. The free plan is enough.</div>`);
  async function test(p, key) { const m = await listModels(p, key); if (!m.length) throw new Error('The key works, but this account has no free text model.'); return m.slice(0, 12); }
  const failMsg = e => online() ? e.message : 'You are offline. Try again when the internet is back.';
  const slow = (b, f) => { const old = b.innerHTML; b.disabled = true; b.textContent = 'Checking…'; f().finally(() => { b.disabled = false; b.innerHTML = old; }); };

  const actions = {
    // slow ones return at once, so the rest of the app stays usable while the AI thinks
    coSend() { const t = $('#co-in').value; send(t); }, coAsk(b) { send(b.dataset.q); }, coRetry() { reply(); },
    coClear() { const old = S.main.chat || {}, f = {}; Object.keys(old).forEach(i => { f['chat.' + i] = DEL; }); st.err = ''; store.main(f); toast('Chat cleared', 'Undo', () => store.main(Object.fromEntries(Object.entries(old).map(([i, m]) => ['chat.' + i, m])))); },
    coSet() { ui.tab = 'gear'; render(); requestAnimationFrame(() => { const e = $('#co-set'); if (e) e.scrollIntoView({ block: 'center' }); }); },
    coKeep() { const w = S.main.week, r = review({ days: S.days, now: P.today(), t: target(), goals: goals(), noK: noK() }), x = w && w.x && P.dayGap(w.d, P.today()) < 7 && !w.noK === !noK() ? w.next : r.next; store.main({ focus: { x, d: P.today() } }); toast('It is on your Today page now'); },
    coKept() { const old = S.main.focus; store.main({ focus: DEL }); toast('Nice. Done with that one.', 'Undo', () => store.main({ focus: old })); },
    coWeek() {
      if (st.busy) return; const c = cfg(), o = ctx(), r = review({ days: S.days, now: P.today(), t: target(), goals: goals(), noK: noK() }), q = reviewPrompt(r, sum(c), { ...o, weight: c.share.weight !== false }); st.busy = 'week'; redraw();
      run(c, { sys: q.sys, msgs: [{ role: 'user', text: q.msg }], json: true, check: t => !!parseReview(t) }).then(a => { const x = parseReview(a.text), ok = y => { const s = screen(y, o); return !s.cut.length && s.text === y && !scolds(y); }; st.busy = ''; return store.main({ week: { d: P.today(), x: ok(x.worked) ? x.worked : r.worked, next: ok(x.next) ? x.next : r.next, noK: noK() } }); }).catch(e => { st.busy = ''; toast(e.message); }).finally(redraw);
    },
    coEst() { const q = ui.q.trim(); if (!ready(cfg()).length) { sheet(`${head('Estimate with AI')}<div class="soft">This needs a free AI key. You add it once, in Settings. Or use Add it myself, or note it for Claude.</div><button class="btn big" data-a="coEstSet">Set up a free key</button>`); return; } estForm(q); },
    coEstSet() { close(); actions.coSet(); },
    coEstGo() {
      const t = clip($('#co-et').value, 300); if (!t || st.busy) { $('#co-ee').textContent = t ? 'The coach is busy. Try again in a moment.' : 'Type what you ate.'; return; } const q = estimatePrompt(t, diet()); st.busy = 'est'; estForm(t);
      const live = () => $('#sheet').open && $('#co-et');
      run(cfg(), { sys: q.sys, msgs: [{ role: 'user', text: q.msg }], json: true, check: x => !!parseEstimate(x) }).then(a => { st.busy = ''; const l = parseEstimate(a.text); if (!live()) return; if (!l.length) return estForm(t, 'I could not find a dish in that. Try simpler words.'); st.est = l; estList(); }).catch(e => { st.busy = ''; if (live()) estForm(t, e.message); });
    },
    coEstAdd() {
      const m = slot(), d = ui.date, f = {}, mine = {}, ids = [], own = $('#em').checked; let bad = false;
      st.est.forEach((x, i) => { if (!$('#ec' + i).checked) return; const n = clip($('#en' + i).value, 60), q = numOf('#eq' + i, 0.1, 50), k = numOf('#ek' + i, 0, 3000); if (!n || q === null || k === null) { bad = true; return; } const mid = own ? uid('m') + i : '', o = { n, u: x.u, k: Math.round(k), p: x.p, diet: x.diet, oil: x.oil, ...(x.pic ? { pic: x.pic } : {}) }, id = uid('f') + i; ids.push(id); if (own) mine['foods.' + mid] = o; f['food.' + id] = { ...entry({ ...o, id: mid }, q, m), src: own ? 'mine' : 'ai', t: Date.now() + i }; });
      if (bad) { $('#co-ee').textContent = 'Check the names and numbers. Quantity up to 50, kcal up to 3,000.'; return; } if (!ids.length) { $('#co-ee').textContent = 'Tick at least one dish.'; return; }
      if (own) store.main(mine); save(f, d); st.est = null; ui.q = ''; const i = $('#q'); if (i) i.value = ''; close(); toast(`Added to ${SLOT[m].toLowerCase()}`, 'Undo', () => save(Object.fromEntries(ids.map(i => ['food.' + i, DEL])), d));
    },
    // keys
    coKey(b) { keyForm(b.dataset.p); },
    coKeyOk(b) { const p = b.dataset.p, k = cleanKey($('#co-k').value), say = t => { const e = $('#co-ke'); if (e) e.textContent = t; }; if (!k) return say('That does not look like a key. Copy it again, with no spaces.'); say(''); slow(b, async () => { try { const m = await test(p, k), c = cfg(); c.keys[p] = k; c.models[p] = m; c.at[p] = Date.now(); delete c.bad[p]; Object.keys(c.cool).forEach(x => { if (x.startsWith(p + ' ')) delete c.cool[x]; }); keep(c); if ($('#co-k')) close(); render(true); toast(PROVIDERS[p].name + ' is ready'); } catch (e) { say(failMsg(e)); } }); },
    coTest(b) { const p = b.dataset.p; slow(b, async () => { const c = cfg(); try { c.models[p] = await test(p, c.keys[p]); c.at[p] = Date.now(); delete c.bad[p]; keep(c); toast(PROVIDERS[p].name + ' works'); } catch (e) { if (e.code === 'key') { c.bad[p] = 1; keep(c); } toast(failMsg(e)); } if (ui.tab === 'gear') render(true); }); },
    coDel(b) { const p = b.dataset.p, c = cfg(); delete c.keys[p]; delete c.models[p]; delete c.bad[p]; delete c.at[p]; keep(c); render(true); toast('Key removed from this device'); },
    coOther() { let o; try { o = JSON.parse(other()); } catch (e) {} const c = cfg(); let n = 0; IDS.forEach(p => { const k = cleanKey(o && o.keys && o.keys[p]); if (k) { c.keys[p] = k; n++; } }); if (!n) return toast('No key found there.'); keep(c); render(true); toast(n === 1 ? 'Key copied. Tap Test to check it.' : n + ' keys copied. Tap Test to check them.'); },
    coSw(b) { const c = cfg(), k = b.dataset.k; if (k === 'morning') c.morning = !c.morning; else if (k === 'lab') c.share.lab = c.share.lab !== true; else c.share[k] = c.share[k] === false; keep(c); render(true); },
  };
  const today = () => { const f = S.main.focus; return f && f.x && ui.date === P.today() && P.dayGap(f.d, P.today()) < 7 ? `<section class="card"><div class="row"><span class="ic gold">${I('coach', 21)}</span><div class="col grow"><b>This week’s one thing</b><div class="soft sm">${esc(f.x)}</div></div><button class="btn line" data-a="coKept">Done</button></div></section>` : ''; };
  return { tab: { id: 'coach', label: 'Coach', view }, actions, after, checkin, settings, today, searchFoot: () => `<button class="btn line" data-a="coEst">${I('spark', 17)}Estimate with AI</button>` };
};
