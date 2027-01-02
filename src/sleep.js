// Earlier mornings without a fight: bed and getting up move together, 15 minutes at a time, and only when it works. Pure, so the tests can call it.
import { addDays, dayGap, toDate, holdOn } from './plan.js';
/** Minutes after noon, so a night is one line: 22:30 is 630, 00:30 is 750, 08:00 is 1200. */
export const mins = t => { const m = +t.slice(0, 2) * 60 + +t.slice(3); return (m + 720) % 1440; };
export const hhmm = m => { const x = ((Math.round(m) - 720) % 1440 + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
const of = ms => { const d = new Date(ms); return mins(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')); };
export const STEP = 15, LATE = 15, VERY = 45, NEED = 4, IN_BED = 450, WEEK = 7;   // minutes, minutes, minutes, good mornings, 7.5 hours, days
/** The night that ends on day d: { bed, up } in minutes after noon. A tap after 3 am belongs to the next app day, so both days are looked at. */
export function night(days, d) { const a = ((days[addDays(d, -1)] || {}).slp || {}), b = ((days[d] || {}).slp || {}), i = a.in || (b.in && (!b.up || b.in < b.up) ? b.in : 0); return { bed: i ? of(i) : null, up: b.up ? of(b.up) : null, len: i && b.up && b.up > i && b.up - i < 16 * 36e5 ? Math.round((b.up - i) / 6e4) : null }; }
/** Never less than seven and a half hours in bed: if his own times give less, the bed goes earlier first. */
export const fair = s => { const up = mins(s.up), bed = Math.min(mins(s.bed), up - IN_BED); return { bed, up }; };
/**
 * The plan for the morning of `now`, worked out from the days so nothing has to be stored: { bed, up, moved, good, need, from, done, week, last }.
 * The first week nothing moves. Then, after four good mornings (at most 15 minutes late), both times go 15 minutes earlier.
 * Two mornings in a row more than 45 minutes late, or two short nights in three: one step back. A pause freezes everything. Sunday may be half an hour later.
 */
export function plan(s, days, now, holds) {
  if (!s || !s.bed || !s.up) return null; const base = fair(s), goal = s.goal ? Math.min(base.up, mins(s.goal)) : base.up; let { bed, up } = base, good = 0, late = 0, short = [], moved = '', last = null, back = '';
  const from = s.from && s.from <= now ? s.from : now;
  for (let d = addDays(from, 1); d <= now; d = addDays(d, 1)) {
    if (holdOn(d, holds || null)) continue; const n = night(days, d), sun = toDate(d).getDay() === 0 ? 30 : 0;
    if (n.up != null) {
      const by = n.up - up - sun; last = { d, by: n.up - up, ok: by <= LATE, len: n.len }; if (by <= LATE) { good++; late = 0; } else if (by > VERY) late++; else late = 0;
      if (n.len != null) { short.push(n.len < IN_BED); short = short.slice(-3); }
    }
    if (d === now) break;   // what happens this morning changes tonight, not this morning
    if ((late >= 2 || short.filter(Boolean).length >= 2) && up < base.up) { bed += STEP; up += STEP; good = 0; late = 0; short = []; back = addDays(d, 1); }
    else if (good >= NEED && up > goal && dayGap(from, d) >= WEEK - 1 && !short.slice(-1)[0]) { const k = Math.min(STEP, up - goal); bed -= k; up -= k; good = 0; late = 0; moved = addDays(d, 1); }
  }
  return { bed, up, goal, good: Math.min(good, NEED), need: NEED, moved, back, week: dayGap(from, now) < WEEK, done: up <= goal && base.up > goal, same: base.up <= goal, last, steps: Math.ceil((up - goal) / STEP) };
}
/** The plan for tonight and tomorrow morning: what the phone clock should be set to. h: the hour now, 3 to 27. */
export const tonight = (s, days, now, holds) => plan(s, days, addDays(now, 1), holds);
/** When the phone may ring for bed: an hour before, and always before midnight, because a ring after that belongs to the next day. */
export const ringAt = bed => hhmm(Math.min(bed - 60, mins('23:45')));
/** The last n nights for the picture: [{ d, bed, up, plan }]. */
export const nights = (s, days, now, holds, n = 14) => Array.from({ length: n }, (_, i) => addDays(now, i - n + 1)).filter(d => !s.from || d >= s.from).map(d => { const p = plan(s, days, d, holds), x = night(days, d); return { d, ...x, pb: p.bed, pu: p.up }; });
/** After a morning: one line, never a scolding. */
export function said(p) {
  if (!p.last) return ''; const { by, ok } = p.last;
  if (ok) return p.same || p.done ? 'On time. This is your morning now.' : p.week ? 'On time. The first week only keeps the hour.' : p.good >= p.need ? 'Four good mornings. From tomorrow, 15 minutes earlier.' : `On time. ${p.good} of ${p.need} good mornings for the next 15 minutes.`;
  return by > VERY ? 'A long night. Tonight the same bed time, nothing else.' : 'A little later than planned. It still counts as a morning.';
}
