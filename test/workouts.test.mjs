import test from 'node:test'; import assert from 'node:assert/strict';
import { arrange, mergeOrder, repsIn, MOVES, moveById, buildPlan, allowed, easierMove, afterSession, clampLevel, frameAt, drawMove, careText, FIT } from '../src/moves.js';
const INJ = ['knee', 'back', 'neck', 'shoulder', 'ankle', 'wrist'], sets = Array.from({ length: 64 }, (_, i) => INJ.filter((_, b) => i >> b & 1)), CONDS = [[], ['pregnant'], ['heart'], ['eating'], ['bp'], ['pregnant', 'heart', 'eating', 'bp', 'diabetes']];

test('every plan fits the time, suits the body and has a warm-up and cool-down', () => {
  let n = 0;
  for (const inj of sets) for (const cond of CONDS) for (const min of [5, 10, 20, 30]) for (let level = 1; level <= 5; level++) for (const low of [true, false]) for (const date of ['2026-12-28', '2027-01-03']) {
    const p = { level, min, inj, cond, low, date }, r = buildPlan(p), tag = JSON.stringify(p); n++;
    assert.ok(Math.abs(r.total - min * 60) <= 60, r.total + tag); assert.equal(r.steps[0].part, 'warm'); assert.equal(r.steps.at(-1).part, 'cool'); assert.ok(r.steps.filter(s => s.part === 'main').length >= 3, tag);
    for (const s of r.steps) { const m = moveById[s.id]; assert.ok(!m.avoid.some(i => inj.includes(i)), s.id + tag); assert.ok(s.s >= 20 && s.s <= 75, s.s + tag); assert.ok(s.rest >= 5);
      if (low || cond.some(c => ['pregnant', 'heart', 'eating'].includes(c))) assert.ok(!m.imp, s.id + tag); if (cond.includes('pregnant')) assert.ok(!m.lie, s.id + tag); if (cond.includes('bp') || cond.includes('heart')) assert.ok(!m.hold, s.id + tag); if (s.part === 'main') assert.ok(m.d <= FIT[r.level - 1].max, s.id + tag); }
    for (let i = 1; i < r.steps.length; i++) if (r.moves > 1) assert.notEqual(r.steps[i].id === r.steps[i - 1].id && r.steps[i].part === 'main', true, 'same move twice in a row ' + tag);
  }
  assert.equal(n, 64 * 6 * 4 * 5 * 2 * 2);
});
test('same day gives the same set, another day changes it', () => { const p = { level: 2, min: 20, inj: [], cond: [], low: true, date: '2026-12-28' }; assert.deepEqual(buildPlan(p), buildPlan(p)); assert.notDeepEqual(buildPlan(p).steps.map(s => s.id), buildPlan({ ...p, date: '2026-12-29' }).steps.map(s => s.id)); });
test('higher levels are harder, with shorter rests', () => { const avg = l => { let t = 0, n = 0; for (let d = 1; d < 28; d++) buildPlan({ level: l, min: 20, inj: [], cond: [], low: false, date: '2027-02-' + d }).steps.filter(s => s.part === 'main').forEach(s => { t += moveById[s.id].d; n++; }); return t / n; }; const a = [1, 2, 3, 4, 5].map(avg); for (let i = 1; i < 5; i++) assert.ok(a[i] > a[i - 1], a.join()); });
test('easier swap is never harder and never hurts an injury', () => { for (const inj of sets) for (const cond of CONDS) for (const m of MOVES) { const e = moveById[easierMove(m.id, { inj, cond })]; assert.ok(allowed(e, { inj, cond, low: true }), m.id + '>' + e.id); assert.ok(e.d <= m.d); assert.notEqual(e.id, m.id); } });
test('level goes up only after three comfortable full sets, and only when accepted', () => {
  const ok = { full: true, feel: 'okay' }; let s = { lvl: 1, run: 0 }; s = afterSession(s, ok, {}); s = afterSession(s, { full: true, feel: 'easy' }, {}); assert.equal(s.offer, false); s = afterSession(s, ok, {}); assert.equal(s.offer, true); assert.equal(s.lvl, 1);
  assert.equal(afterSession({ lvl: 2, run: 2 }, { full: false, feel: 'easy' }, {}).run, 0); assert.equal(afterSession({ lvl: 2, run: 2 }, { full: true, feel: 'hard' }, {}).lvl, 2);
  assert.equal(afterSession(afterSession({ lvl: 3, run: 2 }, { full: true, feel: 'hard' }, {}), { full: true, feel: 'hard' }, {}).lvl, 2); assert.equal(afterSession({ lvl: 3, run: 2 }, { full: true, feel: 'pain' }, {}).lvl, 2); assert.equal(afterSession({ lvl: 1 }, { feel: 'pain' }, {}).lvl, 1);
  assert.deepEqual(afterSession({ lvl: 2, run: 2, hard: 0, offer: false }, { full: true, feel: 'okay', easy5: true }, {}), { lvl: 2, run: 2, hard: 0, offer: false }); assert.equal(afterSession({ lvl: 5, run: 2 }, ok, {}).offer, false); assert.equal(afterSession({ lvl: 2, run: 2 }, ok, { cond: ['heart'] }).offer, false);
});
test('conditions limit the level and always come with doctor advice', () => { assert.equal(clampLevel(5, { cond: ['pregnant'] }), 2); for (const c of ['heart', 'pregnant', 'bp', 'eating']) assert.match(careText({ cond: [c] })[0], /doctor/); assert.equal(careText({ cond: [] }).length, 0); });
test('every move is complete and its figure stays whole', () => {
  assert.equal(new Set(MOVES.map(m => m.id)).size, MOVES.length);
  for (const m of MOVES) { assert.ok(m.tips.length >= 2 && m.tips.length <= 3 && m.bad && m.ez, m.id); if (m.easier) assert.ok(moveById[m.easier].d < m.d || !moveById[m.easier].imp, m.id); assert.ok(m.d === 1 || m.easier, m.id); assert.doesNotMatch(m.name + m.tips.join() + m.bad + m.ez, /\u2014/); assert.doesNotMatch(drawMove(m, .3), /NaN|undefined/);
    for (let i = 0; i < 24; i++) { const b = frameAt(m, i / 24); for (const k of ['L', 'R', 'l', 'r']) { assert.ok(b[k].miss < 1.2, `${m.id} ${k} cannot reach at ${i}: ${b[k].miss}`); for (const q of [b[k].mid, b[k].end]) assert.ok(q[0] > 1 && q[0] < 119 && q[1] > -7 && q[1] < 94.5, `${m.id} ${k} off the picture at ${i}: ${q}`); } } }
});

test('your own order holds in every round, on other days too, and never loses a move', () => {
  const p = date => buildPlan({ inj: [], cond: [], level: 3, min: 20, low: true, date }), main = pl => pl.steps.filter(s => s.part === 'main' && s.round === 1).map(s => s.id), days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']; let ord = null;
  for (const d of days) { const base = p(d), want = main(base).reverse(); ord = mergeOrder(ord, want); const q = arrange(base, ord); assert.deepEqual(main(q), want); assert.equal(new Set(ord).size, ord.length);
    assert.equal(q.total, base.total); assert.deepEqual(q.steps.map(s => s.id).sort(), base.steps.map(s => s.id).sort()); assert.deepEqual(q.steps.map(s => s.part + s.round), base.steps.map(s => s.part + s.round)); for (let r = 1; r <= q.rounds; r++) assert.deepEqual(q.steps.filter(s => s.part === 'main' && s.round === r).map(s => s.id), want); }
  const b = p('2026-12-28'); assert.equal(arrange(b, null), b); assert.equal(arrange(b, ['gone']), b); assert.deepEqual(mergeOrder(['squat', 'lunge', 'bridge'], ['bridge', 'squat']), ['bridge', 'lunge', 'squat']);
});
test('repetitions are only guessed for moves that repeat', () => { for (const m of MOVES) { const n = repsIn(m, 40); assert.ok(Number.isInteger(n) && n >= 0 && n <= 60, m.id + n); } assert.ok(repsIn(moveById.squat, 40) >= 5); });
