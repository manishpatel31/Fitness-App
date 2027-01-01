// One small habit, and the two doors of a workout day. Pure, so the tests can call it.
// A habit is tied to something that happens anyway (after dinner). Each time it is done, one lamp is lit, and no lamp ever goes out.
import { addDays, dayGap, vals, foodOf, didWorkout } from './plan.js';
/** What can become a habit: [what I do, the small size for a tired day]. Eating less is never one. */
export const ACTS = {
  walk: ['walk for 2 minutes', 'walk to the door and back'], sit: ['sit down and stand up 5 times', 'stand up once, slowly'], stretch: ['stretch for 2 minutes', 'stretch my arms once'],
  water: ['drink a glass of water', 'take three sips of water'], salad: ['eat some sabzi or salad', 'eat two spoons of it'], log: ['log what I ate', 'log one thing'],
};
export const WHEN = { dinner: 'After dinner', lunch: 'After lunch', brush: 'After I brush my teeth', chai: 'After my first chai', home: 'After I come home', work: 'After I close my work' };
export const DEF = { when: 'dinner', act: 'walk' };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
/** The sentence: "After dinner, I walk for 2 minutes." */
export const moment = h => WHEN[h.when] || cap(h.when || WHEN.dinner), does = h => (ACTS[h.act] || [h.act])[0], small = h => h.small || (ACTS[h.act] || [, 'do the first half minute of it'])[1];
export const sentence = h => `${moment(h)}, I ${does(h)}`;
/** The habit he works on now, and those that run by themselves. */
export const habits = m => Object.entries((m && m.habits) || {}).filter(e => e[1] && e[1].act).map(([id, h]) => ({ id, ...h })).sort((a, b) => (a.t || 0) - (b.t || 0));
export const current = m => habits(m).filter(h => !h.end).pop() || null;
export const doneOn = (day, id) => ((day || {}).hab || {})[id] || '';
/** Every lamp lit so far, over all habits. A day gives one lamp for one habit. */
export const lamps = days => Object.values(days || {}).reduce((n, d) => n + vals((d || {}).hab).filter(Boolean).length, 0);
export const timesOf = (days, id) => Object.keys(days || {}).filter(d => doneOn(days[d], id)).length;
/** How the habit goes: times done, times in the last seven days, days since it began. */
export function health(days, now, h) { let last7 = 0; for (let i = 0; i < 7; i++) if (doneOn(days[addDays(now, -i)], h.id)) last7++; const age = h.from ? dayGap(h.from, now) : 0; return { n: timesOf(days, h.id), last7, age, hard: age >= 7 && last7 <= 2, ripe: timesOf(days, h.id) >= (h.ask || 60) }; }
/** Lamps on the path: every ten small ones become one tall street lamp, so many still fit. */
export const posts = n => { const tall = Math.floor(n / 10), low = n % 10; return { tall: Math.min(14, tall), low }; };
/** The moment has come: only the meals can be seen in the log, the rest is always possible. */
export const ready = (h, day) => h.when === 'dinner' ? foodOf(day, 'd').length > 0 : h.when === 'lunch' ? foodOf(day, 'l').length > 0 : true;

// ---------- two doors ----------
export const DOOR = { time: '20:00', days: [1, 3, 5] };
/** Which door is open at this hour: 'm' until noon, 'e' from an hour before his time until bed, '' between, 'done' after a workout. h: 3 to 27. */
export function door(h, day, r, dow) {
  if (didWorkout(day)) return 'done'; if (h < 12) return 'm'; const t = +r.time.slice(0, 2) + +r.time.slice(3) / 60; return h >= t - 1 && r.days.includes(dow) ? 'e' : '';
}

// ---------- guess first ----------
export const FEEL = [['1', 'Awful'], ['2', 'Hard'], ['3', 'Okay'], ['4', 'Good'], ['5', 'Great']];
/** All guesses with their answer, newest last: [{ d, a: guess, b: how it was }]. */
export const pairs = days => Object.keys(days || {}).sort().flatMap(d => vals(((days[d] || {}).guess)).filter(g => g && g.a && g.b).map(g => ({ d, a: +g.a, b: +g.b })));
/** The proof from his own days: of the last low guesses, how often was it better? Honest: also when it was not. */
export function proofOf(days, n = 8) { const l = pairs(days).filter(g => g.a <= 3).slice(-n), up = l.filter(g => g.b > g.a).length; return l.length >= 3 ? { n: l.length, up, text: `On your last ${l.length} low guesses, it was better ${up} ${up === 1 ? 'time' : 'times'}.` } : null; }
export const verdict = (a, b) => +b > +a ? 'Better than you guessed.' : +b === +a ? 'You guessed it right.' : 'Harder than you guessed. That happens. You can stop here, and it counts.';
