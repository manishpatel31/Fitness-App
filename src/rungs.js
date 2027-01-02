// The four ladders on the Workout tab, and the counting inside the guided player. The thinking is in ladder.js.
import { LADDERS, STEADY, climb, rung, goal, ladderOf, state, counts, good, open } from './ladder.js'; import { moveById, drawMove, clampLevel } from './moves.js';
export default H => {
  const { P, S, store, I, $, esc, n0, prof, sheet, close, head, toast, feel, niceDate } = H, fit = () => S.main.fit || {}, lad = () => fit().lad || {}, on = () => lad().off !== 1, who = () => ({ inj: (prof() || {}).inj || [], cond: (prof() || {}).cond || [] }), lvl = () => clampLevel(fit().lvl || 1, who());
  const all = () => LADDERS.map(L => state(L, lad(), who(), lvl(), S.days, P.today())).filter(Boolean), one = id => state(LADDERS.find(l => l.id === id), lad(), who(), lvl(), S.days, P.today()), setLad = f => store.main({ fit: { ...fit(), lad: { ...lad(), ...f } } });
  const fig = id => `<svg class="fig" viewBox="0 -9 120 106" aria-hidden="true">${drawMove(moveById[id])}</svg>`, last = s => s.list[s.list.length - 1], reps = c => c.n.join(' and '), sNow = s => (last(s) || {}).s || 35;
  const line = s => s.offer ? 'Ready for the next rung' : last(s) ? `Last time ${reps(last(s))}. ${s.next ? `Goal ${goal(s.id, sNow(s))}` : 'The top rung'}` : `Count it once. ${s.next ? `Goal ${goal(s.id, 35)}` : 'The top rung'}`;
  const dots = s => `<span class="ld-d" role="img" aria-label="Rung ${s.i + 1} of ${s.of}">${s.rungs.map((_, i) => `<i${i < s.i ? ' class="on"' : i === s.i ? ' class="now"' : ''}></i>`).join('')}</span>`;
  function ladderCard() {
    if (!on()) return `<section class="card"><div class="row"><div class="col grow"><h2>A few moves, counted</h2><span class="soft sm">The same ones in every set, one rung at a time.</span></div><button class="btn line" data-a="ldon">Turn on</button></div></section>`;
    const l = all(), up = l.find(s => s.offer); if (!l.length) return '';
    return `<section class="card ld" id="ladders"><div class="col"><h2>My ladders</h2><span class="soft sm">These moves come in every set, so I see myself getting stronger.</span></div>${up ? `<div class="ld-up"><span class="ld-f">${fig(up.next)}</span><div class="col grow"><b>${esc(moveById[up.next].name)}?</b><span class="soft sm">${esc(moveById[up.id].name)} has become easy: ${reps(last(up))}.</span></div><div class="two"><button class="btn" data-a="ldup" data-v="${up.L.id}">Climb</button><button class="btn line" data-a="ldno" data-v="${up.L.id}">Stay here</button></div></div>` : ''}<div>${l.map(s => `<button class="ln-b ld-r" data-a="ldopen" data-v="${s.L.id}"><span class="ld-f">${fig(s.id)}</span><span class="col grow"><b>${esc(moveById[s.id].name)}</b><span class="soft sm">${line(s)}</span>${dots(s)}</span><span class="ln-v">${I('next', 18)}</span></button>`).join('')}</div></section>`;
  }
  function page(id) {
    const s = one(id); if (!s) return; const g = goal(s.id, sNow(s)), l = s.list.slice(-12), max = Math.max(g, ...l.flatMap(c => c.n), 1), w = 300 / Math.max(6, l.length), y = v => 104 - v / max * 88;
    sheet(`${head(`${s.L.n} ladder`, s.L.why)}<ol class="ld-s">${s.rungs.map((r, i) => `<li class="${i < s.i ? 'done' : i === s.i ? 'now' : ''}" style="--i:${i}"><span class="ld-f">${fig(r)}</span><span class="col grow"><b>${esc(moveById[r].name)}</b><span class="soft sm">${i < s.i ? 'Climbed' : i === s.i ? 'You are here' : esc(moveById[r].tips[0])}</span></span>${i === s.i ? '' : `<button class="btn line" data-a="ldset" data-v="${s.L.id}" data-id="${r}">${i < s.i ? 'Back here' : 'Take this'}</button>`}</li>`).reverse().join('')}</ol>
    ${l.length ? `<h3>${esc(moveById[s.id].name)}, counted</h3><svg class="ld-g" viewBox="0 0 300 124" role="img" aria-label="Repetitions: ${l.map(c => reps(c)).join(', ')}"><path d="M0 ${y(g).toFixed(1)}H300" stroke="var(--go)" stroke-width="1.500" stroke-dasharray="4 4"/>${l.map((c, i) => c.n.map((n, k) => { const bw = Math.min(15, (w - 8) / c.n.length - 2), x = i * w + 4 + k * (bw + 2); return `<rect x="${x.toFixed(1)}" y="${y(n).toFixed(1)}" width="${bw.toFixed(1)}" height="${(104 - y(n)).toFixed(1)}" rx="3" fill="var(--go)" opacity="${n >= g ? 1 : .45}"/>`; }).join('') + `<text x="${(i * w + w / 2).toFixed(1)}" y="119" text-anchor="middle">${P.toDate(c.d).getDate()}</text>`).join('')}</svg><div class="soft sm">Each group is one workout, one bar for each set. The line is the goal: ${g}.${s.next ? ` ${s.n} of ${STEADY} good days for the next rung.` : ''}</div>` : `<div class="soft">In your next guided workout I ask after this move how many clean ones you did. Two good days with ${g} or more, and the next rung opens.</div>`}
    <div class="note">${I('shield')}<div>Clean ones count, not fast ones. With pain, take the rung below.</div></div><button class="txt" data-a="ldoff">No ladders, mixed moves only</button>`);
  }
  // ---------- inside the player ----------
  const pace = (id, s) => { const c = counts(S.days, id), x = c[c.length - 1]; return x ? x.n[0] : Math.max(1, goal(id, s) - 1); };
  H.rung = {
    plan: pl => on() ? climb(pl, lad(), who(), lvl()) : pl,
    /** After a move of a ladder was really done: ask for the count. It waits quietly, also during the next move. */
    after(run, id, s, round) { if (on() && ladderOf(id)) { const got = (run.reps || {})[id]; run.count = { id, s, round, n: got && got.n.length ? got.n[got.n.length - 1] : pace(id, s) }; } },
    row(run) { const c = run.count; return c ? `<section class="card ld-c"><b>${esc(moveById[c.id].name)}: how many clean ones?</b><div class="ld-n"><button class="btn line" data-a="ldbump" data-v="-1" aria-label="One less">${I('minus', 20)}</button><b class="num" role="status">${c.n}</b><button class="btn line" data-a="ldbump" data-v="1" aria-label="One more">${I('plus', 20)}</button><button class="btn" data-a="ldsave">Save</button></div>${moveById[c.id].sides ? '<span class="soft sm">On each side</span>' : ''}</section>` : ''; },
    bump(run, by) { if (run.count) run.count.n = Math.max(0, Math.min(60, run.count.n + by)); },
    save(run) { const c = run.count; if (!c) return; run.reps = run.reps || {}; const r = run.reps[c.id] = run.reps[c.id] || { n: [], s: c.s }; if (c.n) r.n.push(c.n); if (!r.n.length) delete run.reps[c.id]; run.count = null; },
    offer: () => on() ? all().find(s => s.offer) || null : null, name: id => moveById[id].name,
  };
  const go = (L, id, how) => { setLad({ [L]: id, at: { ...(lad().at || {}), [L]: P.today() } }); feel('win'); toast(`${moveById[id].name}${how ? '. Well climbed' : ' from the next set on'}`); };
  return {
    rooms: { strong: () => `<div class="room stack">${ladderCard()}</div>` }, strongLine: () => on() ? 'A few moves, counted' : 'Off. A few moves, counted', csv: (x, add) => P.vals(x.workouts).filter(w => w && w.reps).forEach(w => Object.entries(w.reps).forEach(([id, r]) => moveById[id] && (r.n || []).forEach((n, i) => add('Strength', n, `set ${i + 1}`, moveById[id].name)))),
    actions: {
      ldopen(b) { page(b.dataset.v); }, ldup(b) { const s = one(b.dataset.v); if (s && s.next) go(s.L.id, s.next, 1); }, ldno(b) { setLad({ no: { ...(lad().no || {}), [b.dataset.v]: P.today() } }); toast('You stay. I ask again in two weeks'); },
      ldset(b) { const L = LADDERS.find(l => l.id === b.dataset.v); if (!open(L, who()).includes(b.dataset.id)) return; close(); go(L.id, b.dataset.id); }, ldoff() { setLad({ off: 1 }); close(); toast('Ladders are off. Your counts are kept'); }, ldon() { setLad({ off: 0 }); toast('Ladders are on'); },
    },
  };
};
