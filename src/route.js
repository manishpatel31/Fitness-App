// The long walk: a real road from Patna to Nainital, moved by the steps that are already saved. Nothing new is stored for it.
// Also the ghost: you, one week ago. Pure, so the tests can call it.
import { stepsOf, addDays, vals } from './plan.js';
/** km: road distance from Patna, rounded. f: what to eat there, p: its picture. */
export const STOPS = [
  { id: 'golghar', n: 'Golghar, Patna', km: 0, t: 'Your walk starts at this huge beehive of brick. Captain John Garstin built it in 1786 to store grain after a famine. Two stairways curl up the outside, one to climb and one to come down.', f: 'Litti chokha', p: 'litti' },
  { id: 'sahib', n: 'Patna Sahib', km: 10, t: 'Guru Gobind Singh, the tenth Sikh Guru, was born here in December 1666. The white takht is one of the most important places in Sikhism, and the langar feeds anyone who walks in.', f: 'Langar: dal, roti and kheer', p: 'dal' },
  { id: 'fatuha', n: 'Fatuha', km: 24, t: 'The first small town outside Patna. The Ganga runs beside the road, wide and slow. You have left the city on foot.', f: 'Mirjai, a crisp sweet of maida and gud', p: 'thekua' },
  { id: 'turn', n: 'Bakhtiyarpur', km: 47, t: 'Here you leave the Ganga behind. The road turns south, and from now on it runs through open fields towards the hills.', f: 'A glass of sattu for the road', p: 'sattu' },
  { id: 'sharif', n: 'Bihar Sharif', km: 75, t: 'The great Buddhist school of Odantapuri stood here, founded by the Pala kings more than a thousand years ago. Almost nothing of it is left above the ground.', f: 'Chura and dahi', p: 'dahi' },
  { id: 'nalanda', n: 'Nalanda', km: 90, t: 'Students came here from all over Asia, and teaching went on for about 800 years. The red brick stairs you see are what is left. It has been a World Heritage site since 2016.', f: 'Rice, dal and a slow lunch in the shade', p: 'rice' },
  { id: 'silao', n: 'Silao', km: 97, t: 'One long street of khaja shops. A good khaja is made of 12 to 16 sheets of dough, each thin as paper. It has had its own GI tag since 2018.', f: 'Silao khaja', p: 'barfi' },
  { id: 'rajgir', n: 'Rajgir', km: 104, t: 'The first hills of the walk. A ropeway climbs to the white Peace Pagoda of 1969, and hot springs wait at the bottom. An old stone wall of about 40 km once ran around these hills.', f: 'Hot chai by the springs', p: 'chai' },
  { id: 'gehlour', n: 'Gehlour', km: 140, t: 'Dashrath Manjhi cut a road through this hill by hand, with a hammer and a chisel. It took him 22 years, from 1960 to 1982. People said it could not be done. One small hit a day, and the mountain opened.', f: 'Sattu, onion and green chilli', p: 'sattu' },
  { id: 'gaya', n: 'Gaya', km: 170, t: 'The tall dark tower is the Vishnupad temple, beside the Phalgu river. For much of the year the river hides its water under the sand.', f: 'Tilkut, pounded sesame and sugar', p: 'barfi' },
  { id: 'bodh', n: 'Bodh Gaya', km: 185, t: 'The Buddha found his answer here, sitting still under a tree. The temple beside it is about 55 m tall and a World Heritage site. The story says a woman named Sujata ended his long fast with a bowl of kheer.', f: 'Kheer, like Sujata’s', p: 'kheer' },
  { id: 'deo', n: 'Deo', km: 260, t: 'Most sun temples look towards the sunrise. This one, about 100 feet tall, looks west to the setting sun. At Chhath the whole town fills up.', f: 'Thekua', p: 'thekua' },
  { id: 'sasaram', n: 'Sasaram', km: 305, t: 'Emperor Sher Shah Suri sleeps in the middle of a lake. His red sandstone tomb was finished in 1545 and stands 122 feet high.', f: 'Aloo paratha with achar', p: 'paratha' },
  { id: 'mundeshwari', n: 'Mundeshwari hill', km: 355, t: 'An eight-sided stone temple on a hill of 608 feet. It is one of the oldest temples in India where people still pray every day.', f: 'Rice prasad', p: 'rice' },
  { id: 'varanasi', n: 'Varanasi', km: 430, t: 'Bihar is behind you. Stone steps run down to the Ganga for almost 7 km, from Assi to the Varuna. The Buddha gave his first talk at Sarnath, just outside the city.', f: 'Malaiyo, a winter foam of milk and saffron', p: 'rabri' },
  { id: 'jaunpur', n: 'Jaunpur', km: 495, t: 'You cross the Gomti on a stone bridge from the time of Akbar, finished in 1568 or 1569. People and carts have used it ever since.', f: 'Jaunpur imarti, soft and made of urad dal', p: 'jalebi' },
  { id: 'ayodhya', n: 'Ayodhya', km: 630, t: 'The town on the Saryu. At Diwali in 2025 more than 26 lakh diyas were lit along the river, a world record.', f: 'Laddu', p: 'laddu' },
  { id: 'lucknow', n: 'Lucknow', km: 765, t: 'You walk in through the Rumi Darwaza, 60 feet high. Nawab Asaf-ud-Daula built it in 1784, in a famine year, to give people work.', f: 'Makkhan malai, a cloud you can eat', p: 'custard' },
  { id: 'naimish', n: 'Naimisharanya', km: 855, t: 'A quiet forest town with a round holy pool. Old stories say the wise men of India met here to listen to the Mahabharata.', f: 'Puri and aloo sabzi', p: 'puri' },
  { id: 'bareilly', n: 'Bareilly', km: 1025, t: 'A film song from 1966 lost an earring in this town. In 2020 the town put up a 14 foot jhumka at the crossing, so now it has been found.', f: 'Chaat', p: 'chaat' },
  { id: 'nainital', n: 'Nainital', km: 1165, t: 'The Himalayas. A green lake, small sailing boats, and snow far behind. You walked here from Patna, one ordinary day at a time.', f: 'Bal mithai', p: 'barfi' },
];
export const END = STOPS[STOPS.length - 1].km;
/** Length of one step in km, from height. */
export const strideKm = cm => (+cm || 165) * .414 / 1e5;
/** Everything walked so far: steps, km, the day each place was reached. */
export function journey(days, now, cm) {
  const s = strideKm(cm), at = {}; let steps = 0, i = 0, first = '';
  for (const d of Object.keys(days).filter(d => d <= now).sort()) { const v = stepsOf(days[d]).v; if (!v) continue; first = first || d; steps += v; while (i < STOPS.length && STOPS[i].km <= steps * s) at[STOPS[i++].id] = d; }
  const km = steps * s, last = STOPS[Math.max(0, i - 1)], next = STOPS[i] || null;
  return { steps, km, at, first, n: i, last, next, left: next ? next.km - km : 0, part: next ? (km - last.km) / (next.km - last.km) : 1 };
}
/** Usual steps a day: the last seven days that have steps, or the goal when there are too few. */
export function pace(days, now, goal) { const l = Array.from({ length: 7 }, (_, i) => stepsOf(days[addDays(now, -1 - i)]).v).filter(v => v > 0); return l.length >= 3 ? l.reduce((a, b) => a + b, 0) / l.length : goal || 5000; }
/** Days to the next place at that pace. */
export const daysTo = (left, steps, cm) => Math.max(1, Math.ceil(left / Math.max(.2, steps * strideKm(cm))));
/** How much of a usual day of walking is over at this hour. Awake from 6 to 22, or [up, bed] in hours (bed can be 24.5). */
export const dayPart = (h, [a, b] = [6, 22]) => Math.max(0, Math.min(1, ((h < 3 ? h + 24 : h) - a) / (b - a)));
/**
 * You, one week ago: total is that whole day, now is about where that day stood at this hour.
 * Without steps on that weekday it is the usual day of the last week. Without that, there is no ghost.
 */
export function ghost(days, now, h, awake) {
  const d = addDays(now, -7), v = stepsOf(days[d]).v, l = Array.from({ length: 7 }, (_, i) => stepsOf(days[addDays(now, -1 - i)]).v).filter(x => x > 0), total = v || (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0);
  return total ? { total, now: Math.round(total * dayPart(h, awake)), same: !!v, d } : null;
}
/** What to say about the race. Never a scolding: a big gap or a late hour means rest. */
export function race(me, g, h, who) {
  const f = n => Math.round(n).toLocaleString('en-IN'), gap = me - g.now;
  if (me >= g.total) return ['won', 'You passed your ghost', `${f(me - g.total)} steps more than ${who}. Nothing left to chase today.`];
  if (gap >= 0) return ['up', gap < 50 ? 'Side by side with your ghost' : `${f(gap)} steps ahead of your ghost`, g.same ? `By night ${who} had ${f(g.total)}.` : `Your usual day is ${f(g.total)}.`];
  if (h >= 21) return ['down', 'Your ghost takes this one', 'It is late. Rest is fine too, there is a new race tomorrow.'];
  if (-gap > 3000) return ['down', 'Your ghost had a big day', 'No need to catch it. Walk what feels good.'];
  return ['down', `Your ghost is ${f(-gap)} steps ahead`, `A walk of about ${Math.max(1, Math.ceil(-gap / 100))} minutes catches up.`];
}
export const hasSteps = days => vals(days).some(d => stepsOf(d).v > 0);
