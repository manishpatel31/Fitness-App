// The long walk from Patna, the race against last week, and the shelf of lost weight. The maths is in route.js and shelf.js.
import { STOPS, END, journey, pace, daysTo, ghost, race, hasSteps } from './route.js'; import { postcard } from './places.js'; import { shelf, thingUrl, THINGS } from './shelf.js'; import { pic } from './pics.js'; import { landscape } from './scene.js'; import { cheer } from './cheer.js';
const GHOST = '<svg class="gh-pic" width="38" height="46" viewBox="-14 -58 32 62" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M0-34Q2-26 0-17" stroke-width="12"/><path d="M0-17L6-7 4 1M0-17L-5-8-10 0" stroke-width="6"/><path d="M0-33L-6-23-2-16M0-33L7-24 11-29" stroke-width="5"/></g><circle cx="2.500" cy="-46" r="8" fill="currentColor"/></svg>';
export default H => {
  const { P, S, I, esc, n0, n1, ls, ui, prof, goals, noK, target, isToday, niceDate, sheet, head, store } = H;
  const hour = () => new Date().getHours() + new Date().getMinutes() / 60, cm = () => prof().cm, walk = () => journey(S.days, P.today(), cm());
  const far = km => km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : km < 10 ? `${n1(km).replace('.0', '')} km` : `${n0(km)} km`, photo = (id, w, h, c = '') => `<img class="pcard ${c}" src="${postcard(id)}" width="${w}" height="${h}" alt="" draggable="false" decoding="async">`;
  const spirit = () => !isToday() || noK() ? null : ghost(S.days, P.today(), hour(), H.awake()), who = g => g.same ? 'last ' + P.toDate(g.d).toLocaleDateString('en-IN', { weekday: 'long' }) : 'your usual day';
  const unopened = () => { const id = ls.get('card.new'); return STOPS.find(s => s.id === id); };
  const eta = j => { const n = daysTo(j.left, pace(S.days, P.today(), goals().steps), cm()); return n === 1 ? 'Today or tomorrow' : `About ${n0(n)} days to go`; };

  function ghostRow(d) {
    const g = spirit(); if (!g) return isToday() && !noK() ? `<div class="row gh">${GHOST}<div class="soft sm grow">Your ghost arrives tomorrow. It walks exactly like you did before.</div></div>` : '';
    const me = P.stepsOf(d).v, [k, t, s] = race(me, g, hour(), who(g)), top = Math.max(me, g.total, goals().steps), at = v => (Math.min(1, v / top) * 100).toFixed(1);
    return `<div class="col gh ${k}" style="gap:10px"><div class="row">${GHOST}<div class="col grow"><b>${t}</b><span class="soft sm">${s}</span></div></div><div class="gh-l" aria-hidden="true"><i style="width:${at(me)}%"></i><u style="left:${at(g.now)}%"></u><b style="left:${at(me)}%"></b></div><div class="row sp sm soft lane-key"><span><i class="k-me"></i>You, ${n0(me)}</span><span><i class="k-gh"></i>Ghost, about ${n0(g.now)}</span></div></div>`;
  }
  function roadCard(d) {
    if (!isToday()) return ''; const fresh = unopened();
    if (!hasSteps(S.days)) return `<section class="card road" id="road"><button class="road-go" data-a="road">${photo('golghar', 104, 65)}<span class="col grow"><b>Walk out of Patna</b><span class="soft sm">Your steps move you along the real road, all the way to the Himalayas.</span></span></button><button class="btn tint" data-a="steps">Add your first steps</button></section>`;
    const j = walk(), e = j.next || j.last;
    return `<section class="card road" id="road"><button class="road-go" data-a="road" aria-label="The long walk. ${esc(j.next ? `${e.n} in ${far(j.left)}` : `You reached ${e.n}`)}. See the whole road">${photo(e.id, 104, 65, j.next ? 'dim' : '')}<span class="col grow"><span class="soft sm b">${far(j.km)} so far</span><b>${j.next ? `${e.n} in ${far(j.left)}` : `You reached ${e.n}`}</b><span class="bar"><i style="width:${(j.part * 100).toFixed(1)}%"></i></span><span class="soft sm">${j.next ? eta(j) : 'The whole road, on your own feet'}</span></span></button>
    ${fresh ? `<button class="btn tint" data-a="postcard" data-v="${fresh.id}">${pic('star', 24)}Open your postcard from ${esc(fresh.n.split(',')[0])}</button>` : ''}${ghostRow(d)}</section>`;
  }
  /** For the picture of the walk: the ghost on the path, and the next place on the horizon. */
  function roadScene(d) { const g = spirit(), j = hasSteps(S.days) ? walk() : null, goal = goals().steps; return { ghost: g && H.playing() ? g.now / goal : null, place: j && isToday() ? (j.next || j.last).id : '', near: j ? j.part : 0 }; }

  /** The page of the walk: the valley with him in it, how far the next place is, and his ghost. */
  function room() {
    const d = S.days[P.today()] || {}, st = P.stepsOf(d), g = goals().steps, dark = H.dark(); return `<div class="room">${H.stage(landscape(H.clock(), dark, st.v / g, { bare: 1, ghost: roadScene(d).ghost, ...H.over('lampScene', () => ({}), d), lit: Date.now() - (H.justLit || 0) < 1500 ? 1 : 0 }), `<b class="sc-b"><span data-n="rsteps">${n0(st.v)}</span> steps</b><span>${st.v >= g ? 'Goal reached today' : `of ${n0(g)} today`}</span>`, 'day walking')}<div class="two-c"><div>${roadCard(d)}</div><div>${st.src === 'healthconnect' ? '' : '<div class="two"><button class="btn tint" data-a="walk">Add a walk</button><button class="btn line" data-a="steps">Type my steps</button></div>'}${H.list([hasSteps(S.days) && H.to('', 'image', 'Every place, and my postcards', 't-water', { t: 'The whole road', a: 'road' }), H.to('road', 'play', 'Fly along my road', 't-steps')])}</div></div></div>`;
  }
  const walkLine = () => { if (!hasSteps(S.days)) return `${photo('golghar', 44, 34)}|Patna to the Himalayas`; const j = walk(), e = j.next || j.last, f = unopened(); return `${photo(e.id, 44, 34)}|${f ? `A postcard from ${esc(f.n.split(',')[0])} is waiting` : j.next ? `${esc(e.n.split(',')[0])} in ${far(j.left)}` : `You reached ${esc(e.n.split(',')[0])}`}`; };

  function roadSheet() {
    const j = walk(), days = j.first ? P.dayGap(j.first, P.today()) + 1 : 0;
    sheet(`${head('My long walk', j.km ? `${far(j.km)} on foot since ${niceDate(j.first)}, ${days} ${days === 1 ? 'day' : 'days'}` : `Patna to Nainital, about ${n0(END)} km`)}<button class="btn" data-a="journey" data-v="${j.steps ? 'here' : ''}">${I('play', 18)}Fly there in 3D</button><ol class="stops">${STOPS.map((s, i) => { const on = i < j.n && j.steps, now = j.next === s && j.steps;
      return on ? `<li class="on"><button data-a="postcard" data-v="${s.id}">${photo(s.id, 80, 50)}<span class="col grow"><b>${s.n}</b><span class="soft sm">${s.km ? `${niceDate(j.at[s.id])}, ${n0(s.km)} km` : 'Where it began'}</span></span>${I('next', 18)}</button></li>`
        : now ? `<li class="now" id="stop-now"><div>${photo(s.id, 80, 50, 'dim')}<span class="col grow"><b>${s.n}</b><span class="bar"><i style="width:${(j.part * 100).toFixed(1)}%"></i></span><span class="soft sm">${far(j.left)} left. ${eta(j)}</span></span></div></li>`
          : `<li><div><span class="col grow"><b>${s.n}</b><span class="soft sm">${s.km ? `${n0(s.km - j.km)} km from you` : 'The start'}</span></span></div></li>`; }).join('')}</ol><div class="soft sm">Every step you have saved counts, also the ones from before today. Kilometres come from your steps and height. Road distances are rounded.</div>`);
    const l = H.$('.stops'), e = H.$('#stop-now'); H.$('#sheet').scrollTop = 0; if (e) l.scrollTop = e.offsetTop - l.clientHeight * .55;
  }
  function cardSheet(id) {
    const s = STOPS.find(x => x.id === id), j = walk(); if (!s || !j.at[id]) return; if (ls.get('card.new') === id) ls.set('card.new', null);
    sheet(`${head(s.n, s.km ? `Reached on ${niceDate(j.at[id], true)}, ${n0(s.km)} km from home` : 'The start of your road')}${photo(id, 320, 200, 'big')}<p class="tale">${s.t}</p><div class="row">${pic(s.p, 46)}<div class="col"><span class="soft sm">What people eat here</span><b>${s.f}</b></div></div><button class="btn" data-a="journey" data-v="${id}">${I('play', 18)}Fly there in 3D</button><button class="btn line" data-a="road">See the whole road</button>`); H.$('#sheet').scrollTop = 0;
  }

  // ---------- the shelf, on Progress ----------
  const lightOk = () => { const t = target(); return !noK() && (t.mode === 'lose' || t.why === 'goal'); };
  function shelfCard() {
    if (!lightOk()) return ''; const s = shelf(S.days, prof().startKg), is = THINGS.filter(t => t.kg <= s.now + .001).pop(), slow = P.tooFast(S.days, P.today()), next = !slow && s.next, cells = [...s.on.map(t => `<button data-a="thing" data-v="${t.id}" aria-label="${n1(t.kg)} kg, ${t.n}"><img src="${thingUrl(t)}" width="60" height="60" alt="" draggable="false" decoding="async"><span>${n1(t.kg)} kg</span></button>`), ...(next ? [`<div class="soon" role="img" aria-label="Next: ${n1(next.kg)} kg"><img src="${thingUrl(next)}" width="60" height="60" alt="" decoding="async"><span>${n1(next.kg)} kg</span></div>`] : [])];
    while (cells.length % 4) cells.push('<div aria-hidden="true"></div>');
    const say = is ? `<b>You are ${n1(s.now)} kg lighter.</b> That is as much as ${is.n}, and you no longer carry it upstairs.` : s.on.length ? 'What you put on this shelf stays here. Weight goes up and down a little, that is normal.' : 'Half a kilo less, and a pack of butter lands here. The shelf uses your 7-day average, so one odd day changes nothing.';
    return `<section class="card" id="pg-s"><h2>What I put down</h2><div class="soft">${say}</div><div class="shelf">${cells.join('')}</div>${s.now >= 1 ? `<div class="soft sm">Your knees notice too. In a study of walking, each kilo lost took about 4 kg of load off the knee at every step. For you that is about ${n0(s.now * 4)} kg.</div>` : ''}</section>`;
  }

  // ---------- arrivals: told once, on any device ----------
  function tell() {
    if (!prof() || ui.ob) return; const seen = S.main.seen || {}, f = {};
    if (hasSteps(S.days)) { const j = walk(), fresh = STOPS.slice(0, j.n).filter(s => !seen['pc_' + s.id]), began = !Object.keys(seen).some(k => k.startsWith('pc_')); if (fresh.length) { const s = fresh[fresh.length - 1]; fresh.forEach(x => f['seen.pc_' + x.id] = 1); ls.set('card.new', s.id); cheer(began ? ['road', 'shoe', 'Your long walk began', j.km >= 1 ? `${far(j.km)} out of Patna already` : 'Patna to the Himalayas'] : ['road', 'shoe', `You reached ${s.n.split(',')[0]}`, 'A postcard is waiting']); } }
    if (lightOk() && !P.tooFast(S.days, P.today())) { const l = shelf(S.days, prof().startKg).on.filter(t => !seen['sh_' + t.id]); if (l.length) { l.forEach(t => f['seen.sh_' + t.id] = 1); const t = l[l.length - 1]; cheer(['shelf', 'star', 'New on your shelf', `As heavy as ${t.n}`]); } }
    if (Object.keys(f).length) store.main(f);
  }
  /** One more thing for the daily celebrations. */
  function wins() { const g = noK() ? null : ghost(S.days, P.today(), 24), v = P.stepsOf(S.days[P.today()]).v; return g && v > g.total ? [['ghost', 'shoe', 'You passed your ghost', `More steps than ${who(g)}`]] : []; }

  /** One line for the short Today. */
  return { rooms: { walk: room }, walkLine, roadScene, shelfCard, tell, wins,
    actions: { road: roadSheet, postcard(b) { cardSheet(b.dataset.v); H.render(true); }, thing(b) { const t = shelf(S.days, prof().startKg).on.find(x => x.id === b.dataset.v); if (t) sheet(`${head(n1(t.kg) + ' kg', 'On your shelf since ' + niceDate(t.d))}<div style="text-align:center"><img src="${thingUrl(t)}" width="190" height="190" alt=""></div><p class="tale" style="text-align:center">By then you had lost as much as <b>${t.n}</b> weighs.</p>`); } } };
};
