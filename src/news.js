// The Halfstep Times: which steps open which envelope, what is inside, and the Sunday paper made from the week. Pure, so the tests can call it.
import { stepsOf, addDays, dayGap, hasLog, didWorkout, weights, trend, toDate, r1 } from './plan.js'; import { STOPS, journey, strideKm } from './route.js';
import { FACTS, HISTORY, FILMS, COLONY, JOKES, RIDDLES, SECRETS, TALES, TIPS, HEALTH } from './news-data.js';
export const KINDS = { i: 'Health tip', w: 'Health fact', f: 'Fact', k: 'Colony gossip', h: 'Gossip from history', b: 'Old film gossip', t: 'Story', j: 'Joke', r: 'Riddle', s: 'Secret of the road' };
const LIST = { i: TIPS, w: HEALTH, f: FACTS, h: HISTORY, b: FILMS, k: COLONY, j: JOKES, r: RIDDLES };
/** The five envelopes of a day: [key, steps, name]. Easy goals bring them closer together. */
export const slots = goal => { const g = Math.max(2500, goal || 5000), r = v => Math.round(v / 100) * 100; return [['a', 500, 'Health'], ['b', Math.min(1500, r(g * .3)), 'Gossip'], ['c', Math.min(3000, r(g * .6)), 'Story'], ['d', Math.min(4000, r(g * .8)), 'Surprise'], ['e', g, 'Bonus']]; };
const extra = m => ((m || {}).news || {}).more || {}, own = m => ((m || {}).news || {}).tales || {};
/** All stories in the order they come: the written ones, then those the coach wrote. */
const ORDER = ['t1', 't3', 't9', 't5', 't2', 't8', 't6', 't4', 't7'];
export const tales = m => [...ORDER.map(k => [k, TALES[k]]), ...Object.entries(own(m)).filter(e => e[1] && Array.isArray(e[1].c)).sort((a, b) => a[0] < b[0] ? -1 : 1)].map(([id, t]) => ({ id, ...t }));
/** Every piece of one kind, in order. */
export const stock = (k, m) => k === 't' ? tales(m).flatMap(t => t.c.map((_, i) => `${t.id}.${i}`)) : k === 's' ? STOPS.map(s => 's.' + s.id) : [...LIST[k].map((_, i) => `${k}.${i}`), ...Object.entries(extra(m)).filter(e => e[1] && e[1].k === k && Array.isArray(e[1].l)).sort((a, b) => a[0] < b[0] ? -1 : 1).flatMap(([id, e]) => e.l.map((_, i) => `${id}.${i}`))];
/** What an id stands for: { k, name, sub, x text, a answer }, or null. */
export function piece(id, m) {
  const cut = String(id).lastIndexOf('.'), g = String(id).slice(0, cut), i = String(id).slice(cut + 1), t = tales(m).find(t => t.id === g), e = extra(m)[g];
  if (t) return t.c[i] ? { k: 't', name: t.n, sub: `${t.g}, chapter ${+i + 1} of ${t.c.length}`, x: t.c[i], tale: t.id, n: +i } : null;
  if (g === 's') return SECRETS[i] ? { k: 's', name: STOPS.find(s => s.id === i).n, sub: KINDS.s, x: SECRETS[i] } : null;
  const k = e ? e.k : g, v = e ? e.l[i] : (LIST[g] || [])[i]; if (!v || !KINDS[k]) return null;
  return { k, name: { i: 'A small tip', w: 'Good for you to know', f: 'Did you know?', k: 'Shanti Kunj Colony', h: 'Have you heard?', b: 'Filmi khabar', j: 'One joke', r: 'A riddle' }[k], sub: k === 'k' ? `${KINDS.k}, part ${stock('k', m).indexOf(id) + 1}` : KINDS[k], x: Array.isArray(v) ? v[0] : v, a: Array.isArray(v) ? v[1] : '' };
}
const KEYS = ['a', 'b', 'c', 'd', 'e', 'g'];
/** Every envelope so far, oldest first: { d date, s slot, id, open }. */
export const got = (days, upto = '9') => Object.keys(days).filter(d => d <= upto && days[d] && days[d].news).sort().flatMap(d => KEYS.filter(s => typeof days[d].news[s] === 'string').map(s => ({ d, s, id: days[d].news[s], open: !!days[d].news[s + 'o'] })));
/** Pieces of a kind not given out yet. A story stays in its order, and a new kind of story can be switched off only before it starts. */
export const left = (k, m, used) => stock(k, m).filter(id => !used.has(id));
/** The gift after the habit (news.g): a story or gossip, and never something he has had before. Steps do not matter here. */
export function gift(days, m) {
  const all = got(days), used = new Set(all.map(x => x.id)), off = ((m || {}).news || {}).off || {}, n = all.filter(x => x.s === 'g').length, begun = tales(m).find(t => used.has(t.id + '.0') && t.c.some((_, i) => !used.has(`${t.id}.${i}`)));
  for (const k of [['t', 'k'][n % 2], 't', 'k', 'h', 'b', 'f', 'r', 'j', 'i', 'w'].filter(k => !off[k])) { const l = left(k, m, used); if (l.length) return (k === 't' && begun && l.find(x => x.startsWith(begun.id + '.'))) || l[0]; }
  return all.length ? all[n % all.length].id : 'f.0';
}
/** Envelopes earned by steps but not handed out yet, as { date: { 'news.a': id } }. Late steps of the last week still count. */
export function hand(days, now, from, goal, m) {
  const out = {}, all = got(days), used = new Set(all.map(x => x.id)), off = ((m || {}).news || {}).off || {}, on = k => !off[k], num = { a: all.filter(x => x.s === 'a').length, b: all.filter(x => x.s === 'b').length, d: all.filter(x => x.s === 'd').length }; if (!from) return out;
  const j = journey(days, now, 165), near = Math.max(0, j.n - 1);
  const begun = tales(m).find(t => used.has(t.id + '.0') && t.c.some((_, i) => !used.has(`${t.id}.${i}`)));   // a story that has begun is finished first
  const take = ks => { const l = [...ks, 'k', 'h', 'b', 'f', 'r', 'j', 't'].filter(on); for (const k of l.length ? l : ['f']) { const n = left(k, m, used); if (n.length) return (k === 't' && begun && n.find(x => x.startsWith(begun.id + '.'))) || n[0]; } const first = all.filter(x => l.some(k => k === (piece(x.id, m) || {}).k))[0]; return first ? first.id : 'f.0'; };
  for (let d = addDays(now, -6); d <= now; d = addDays(d, 1)) {
    if (d < from) continue; const v = stepsOf(days[d]).v, have = (days[d] || {}).news || {};
    for (const [s, at] of slots(goal)) {
      if (v < at || have[s]) continue; let id;
      if (s === 'a') id = take(num.a++ % 2 ? ['w', 'i'] : ['i', 'w']); else if (s === 'c') id = take(['t']);
      else if (s === 'b') id = take([['k', 'k', 'h', 'k', 'k', 'b'][num.b++ % 6]]); else if (s === 'd') id = take([['f', 'j', 'k', 'f', 'r', 'k'][num.d++ % 6]]);
      else { const road = [...STOPS.slice(0, near + 1).reverse(), STOPS[near + 1]].filter(Boolean).map(x => 's.' + x.id).find(x => !used.has(x)); id = on('s') && road || take([['h', 'b', 'r', 'j'][used.size % 4]]); }
      used.add(id); (out[d] = out[d] || {})['news.' + s] = id;
    }
  }
  return out;
}
/** The novel: one chapter a day, earned with steps. Its days are saved as news.n = 'book.3', so changing the book keeps the place in each. */
export const novelAt = goal => Math.min(2000, Math.round(Math.max(2500, goal || 5000) * .4 / 100) * 100);
export const chapters = (days, book) => Object.keys(days).sort().map(d => ({ d, id: String(((days[d] || {}).news || {}).n || ''), open: !!((days[d] || {}).news || {}).no })).filter(x => x.id.startsWith(book + '.')).map(x => ({ ...x, i: +x.id.slice(book.length + 1) }));
/** The chapter to hand out today, or ''. total: days in the book. */
export function handNovel(days, now, goal, book, total) { if (!book || !total || ((days[now] || {}).news || {}).n || stepsOf(days[now]).v < novelAt(goal)) return ''; const l = chapters(days, book), i = l.length ? Math.max(...l.map(x => x.i)) + 1 : 0; return i < total ? `${book}.${i}` : ''; }
/** The next envelope of today: { name, at, left, part }, or null when all five are there. */
export function ahead(v, goal) { const l = slots(goal), i = l.findIndex(x => v < x[1]); if (i < 0) return null; const [, at, name] = l[i], was = i ? l[i - 1][1] : 0; return { i, name, at, left: at - v, part: Math.max(0, (v - was) / (at - was)) }; }

// ---------- the Sunday paper ----------
/** Sundays that have a paper, newest first. A paper is about the seven days before it. */
export function issues(now, from) { const l = []; if (!from) return l; let d = addDays(now, -toDate(now).getDay()); for (; d > from && l.length < 520; d = addDays(d, -7)) l.push(d); return l; }
export const firstIssue = from => addDays(from, 7 - toDate(from).getDay());
const f = n => Math.round(n).toLocaleString('en-IN'), day = d => toDate(d).toLocaleDateString('en-IN', { weekday: 'long' });
/** Everything on the front page, worked out from the saved days. o: { from, goal, cm, noK, weight } weight: may the paper speak about weight? */
export function paper(sun, days, m, o) {
  const w = Array.from({ length: 7 }, (_, i) => addDays(sun, i - 7)), v = w.map(d => stepsOf(days[d]).v), sum = v.reduce((a, b) => a + b, 0), old = w.map(d => stepsOf(days[addDays(d, -7)]).v), before = old.reduce((a, b) => a + b, 0), top = v.indexOf(Math.max(...v)), no = Math.max(1, Math.round(dayGap(firstIssue(o.from), sun) / 7) + 1), pick = l => l[(no + Math.round(sum / 10)) % l.length];
  const past = Object.fromEntries(Object.entries(days).filter(e => e[0] < sun)), j = journey(past, addDays(sun, -1), o.cm), km = sum * strideKm(o.cm), met = STOPS.filter(s => s.km && j.at[s.id] >= w[0] && j.at[s.id] <= w[6]), town = met.length ? met[met.length - 1] : null, short = s => s.n.split(',')[0];
  const goal = v.filter(x => x >= o.goal).length, up = before ? sum - before : 0, races = w.filter((d, i) => v[i] && old[i]), won = w.filter((d, i) => v[i] && old[i] && v[i] > old[i]).length, logged = w.filter(d => hasLog(days[d])).length, gym = w.filter(d => didWorkout(days[d])).length, water = w.reduce((a, d) => a + ((days[d] || {}).water || 0), 0);
  let head, lead; const total = `The feet reported ${f(sum)} steps in seven days, about ${f(km)} km.`, best = sum ? ` ${day(w[top])} was the big day, with ${f(v[top])}.` : '';
  if (!sum) { head = pick(['Road reports it is still there', 'Shoes enjoy quiet week at home', 'Local walker on holiday, chair honoured']); lead = 'No steps reached our desk this week. Our reporter visited the road. It is in good condition, it said to say hello, and it is in no hurry.'; }
  else if (town) { head = pick([`Walker reaches ${short(town)}, asks for lunch`, `${short(town)} surprised by visitor on foot`, `“I just kept walking”: scenes from ${short(town)}`]); lead = `${total}${best} It was enough to reach ${town.n}. Witnesses describe the walker as calm and slightly hungry.`; }
  else if (up > 1500) { head = pick([`Shoes demand overtime pay after ${f(sum)} steps`, 'Sofa files missing person report', `Pavement confirms: ${f(up)} more steps than last week`]); lead = `${total}${best} That is ${f(up)} more than the week before. The sofa was not available for comment.`; }
  else if (races.length && won * 2 > races.length) { head = pick(['Local walker beats own ghost, ghost refuses to comment', 'Ghost seen buying new shoes', 'Ghost blames the weather']); lead = `${total}${best} The ghost of last week lost ${won} of ${races.length} races and has asked for a recount.`; }
  else { head = pick([`${f(sum)} steps, and not one of them wasted`, 'Experts agree: it still counts', 'Quiet hero walks on, chair jealous']); lead = `${total}${best} No records fell this week, and nobody was asked to break one. Showing up made the front page.`; }
  const l = [['Travel', `${j.next ? `${f(j.km)} km from Patna, and ${f(Math.max(1, j.left))} km to ${short(j.next)}.` : 'The whole road is walked. Nainital sends its regards.'}${town ? ` New postcard${met.length > 1 ? 's' : ''}: ${met.map(short).join(', ')}.` : ''}`]];
  if (races.length && !o.noK) l.push(['Sport', `You ${won}, Ghost ${races.length - won}. ${won * 2 > races.length ? 'The home side wins the week.' : won * 2 === races.length ? 'A fair draw. Both sides had chai.' : 'The ghost takes the cup. It must give it back next week.'}`]);
  l.push(['City', [`${logged} of 7 days in the logbook.`, goal ? `The step goal fell on ${goal} ${goal === 1 ? 'day' : 'days'}.` : '', gym ? `${gym} ${gym === 1 ? 'workout' : 'workouts'}, neighbours heard counting.` : ''].filter(Boolean).join(' ')]);
  if (water) l.push(['Water board', `${f(water)} glasses delivered, about ${f(water / 4)} litres. All pipes working.`]);
  const read = w.filter(d => ((days[d] || {}).news || {}).no).length; if (read) l.push(['Books', `${read} ${read === 1 ? 'chapter' : 'chapters'} of a novel read this week. The librarian is impressed.`]);
  if (o.weight) { const t = trend(weights(past)), a = t[t.length - 1], b = t.filter(x => a && dayGap(x.d, a.d) >= 6).pop(); if (a && b && a.d >= w[0]) { const c = r1(a.avg - b.avg); l.push(['Markets', c < 0 ? `The Weight Index closed ${Math.abs(c).toFixed(1)} kg lower on the 7-day average. Slow and steady, say traders.` : c > 0 ? `The Weight Index closed ${c.toFixed(1)} kg higher. Traders blame salt, water and one very good wedding.` : 'The Weight Index did not move. Traders went home early.']); } }
  const mine = got(days).filter(x => x.open && x.d >= w[0] && x.d <= w[6]), P = mine.map(x => ({ ...x, ...piece(x.id, m) })).filter(x => x.x), talk = P.filter(x => 'khb'.includes(x.k)), ch = P.filter(x => x.k === 't').pop();
  const ads = pick([['LOST', 'One excuse. Last seen on Monday next to the door. Owner does not want it back.'], ['FOR SALE', 'Chair, hardly missed. Reason: owner discovered legs.'], ['WANTED', 'Company for evening walk. Must like chai and be quiet on hills. Dogs welcome.'], ['FOUND', 'Second wind, near the last lamp post. Collect any evening.'], ['TO LET', 'Large sofa, free every day after dinner for about 15 minutes.'], ['LESSONS', 'Learn to whistle while climbing stairs. First lesson on the third floor.']]);
  return { sun, no, head, lead, sum, km, days: w.map((d, i) => ({ d, v: v[i] })), place: (town || j.last).id, town: short(town || j.last), list: l, gossip: talk.length ? talk[(no * 3) % talk.length] : null, tale: ch ? { ...ch, x: ch.x.split('\n').pop() } : null, ads };
}

// ---------- when the stock gets low, the coach can write more ----------
const BAN = /calor|\bdiet|weight loss|\bfat\b|\bmota\b|\bmoti\b|obes|suicid|\bsex|https?:|<|>/i;
export const low = (m, used) => ({ t: left('t', m, used).length <= 3, k: left('k', m, used).length <= 3 });
const TASTE = ['Horror', 'Thriller', 'Romance', 'Horror', 'Mystery', 'Comedy', 'Adventure'], taste = m => TASTE[tales(m).length % TASTE.length];
export function newsPrompt(kind, m) {
  if (kind === 't') { const l = tales(m), g = taste(m), seen = l.slice(-6).map(t => t.n).join('; '); return { sys: 'You write short serial stories for one adult reader who opens one chapter a day after walking. Plain simple English, short sentences, warm, no lessons, no real living people, nothing sexual, no gore, nothing about body weight, dieting or calories.', msg: `Write a new ${g.toLowerCase()} story in exactly 7 chapters, set in India today, in a town, a college, an office or on a train. Every chapter has 100 to 140 words and ends on a cliffhanger, except the last, which ends the story well. It must be different from: ${seen}.\nReply with ONLY this JSON: {"title":"under 40 characters","chapters":["chapter 1","chapter 2","chapter 3","chapter 4","chapter 5","chapter 6","chapter 7"]}` }; }
  return { sys: 'You write a funny daily gossip column in Hinglish (Hindi in Latin letters) about a made-up housing colony. Everybody in it is invented. Kind humour, never about anyone’s body, weight, religion, caste or politics.', msg: `Shanti Kunj Colony has: Mishra ji (complains, puts up notices), Kamla aunty (suspects everybody), Colonel the dog is the elected president, Guddu (11, detective, paid in kulfi), Ramdhani (sleepy watchman), Farhan (cook in 3B), Pinky didi, Sinha ji (sends good-morning flowers), Colonel (the dog), three kittens EMI, OTP and Refund.\nWrite 14 new parts of one running plot, one for each day, 25 to 45 words each.\nReply with ONLY this JSON: {"parts":["part 1","part 2"]}` };
}
const tidy = (s, n) => String(s || '').replace(/[*_#`]/g, '').replace(/^\s*(chapter|part)\s*\d+\s*[:.\-]\s*/i, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
/** The answer of the coach as something to save, or null when it is not good enough. */
export function readNews(kind, text, m) {
  const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}'); let j; try { j = JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
  if (kind === 't') { const c = (Array.isArray(j.chapters) ? j.chapters : []).map(x => tidy(x, 1600)), n = tidy(j.title, 60); return n && c.length >= 5 && c.length <= 9 && c.every(x => x.length > 200) && !BAN.test(n + c.join(' ')) ? { g: taste(m), n, c } : null; }
  const l = (Array.isArray(j.parts) ? j.parts : []).map(x => tidy(x, 400)).filter(x => x.length > 40 && !BAN.test(x)).slice(0, 20); return l.length >= 5 ? { k: 'k', l } : null;
}
