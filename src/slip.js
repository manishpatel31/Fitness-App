// The way back: noticing a slip early, and a pause that breaks nothing. Pure, so the tests can call it.
import { addDays, dayGap, hasLog, weights, holdOn } from './plan.js';
/**
 * Is he slipping? null, or { why }.
 * quiet: two full days without any log. fewer: three logged days a week less than in the four weeks before. scale: eight days without the scale, when it was a habit before.
 * o: { holds, noK }. Needs two weeks and eight logged days first: before that, nothing is a slip.
 */
export function slipping(days, now, o = {}) {
  const on = d => hasLog(days[d]), paused = d => !!holdOn(d, o.holds || null), back = n => addDays(now, -n), first = Object.keys(days).filter(d => d <= now && on(d)).sort()[0];
  if (!first || dayGap(first, now) < 14 || paused(now) || paused(back(1))) return null;
  const count = (a, b) => { let n = 0, all = 0; for (let i = a; i <= b; i++) { if (paused(back(i))) continue; all++; if (on(back(i))) n++; } return all ? n / all * 7 : 7; }, before = count(8, 35), old = Math.max(0, Math.min(28, dayGap(first, now) - 7));
  const were = old ? before * 28 / old : 0; if (were < 3) return null;
  if (!on(back(1)) && !on(back(2))) { let n = 2; while (n < 400 && !on(back(n + 1))) n++; return { why: 'quiet', n }; }
  if (count(1, 7) <= Math.min(7, were) - 3) return { why: 'fewer', n: Math.round(count(1, 7)) };
  const w = weights(days); if (!o.noK && w.length >= 4 && dayGap(w[w.length - 1].d, now) >= 8 && dayGap(w[w.length - 1].d, now) < 30 && w.filter(x => dayGap(x.d, w[w.length - 1].d) < 28).length >= 4) return { why: 'scale', n: dayGap(w[w.length - 1].d, now) };
  return null;
}
/** The card stays at most seven days, and a new one comes at least a week after the last. ways: { id: { from, why, pick } }. */
export function card(days, now, ways, o = {}) {
  const l = Object.entries(ways || {}).filter(e => e[1] && e[1].from).map(([id, w]) => ({ id, ...w })).sort((a, b) => a.from < b.from ? -1 : 1), last = l[l.length - 1];
  if (last && dayGap(last.from, now) < 7) { let back = 0; for (let d = last.from; d <= now; d = addDays(d, 1)) if (hasLog(days[d])) back++; return last.shut ? null : { ...last, back, often: often(l, now) }; }
  if (last && dayGap(last.from, now) < 14) return null; const s = slipping(days, now, o); return s ? { fresh: 1, ...s, from: now, back: hasLog(days[now]) ? 1 : 0, often: often([...l, { from: now }], now) } : null;
}
/** Three or more slips in sixty days: that is a reason to talk to a doctor, not a question of will. */
export const often = (l, now) => l.filter(w => dayGap(w.from, now) < 60).length >= 3;
/** Ring once when he has been silent for three days: the weekday of today plus three. It moves with every opening. */
export const knockDay = now => (new Date(now + 'T12:00:00').getDay() + 3) % 7;
export const PAUSE = { days: [3, 7, 14], why: { trip: 'Travel', feast: 'Festival or wedding', ill: 'Ill', rest: 'Just a break' } };
/** At most three weeks of pause in any six weeks: a pause is a rest, not an end. */
export const pausedDays = (holds, now, span = 42) => { let n = 0; for (let i = 0; i < span; i++) if (holdOn(addDays(now, -i), holds || null)) n++; return n; };
