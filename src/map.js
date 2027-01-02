// Where everything lives. Each thing has one name and one place; the pages, the search in Settings, "What is new" and the tests read it from here.
// This map stays as it is for weeks at a time: a thing that moves has to be found again.
/** The four pages of the menu, and the three that open on top of any page. */
export const MAIN = { today: 'Today', food: 'Food', work: 'Move', prog: 'Me' }, TOP = { coach: 'Coach', gear: 'Settings', body: 'Body report' };
/** id: [name, where its row is, how it opens ('' = a page of its own, else an action and its value), other words for it]. */
const LIST = {
  // behind Today
  book: ['My book and stories', 'today', '', 'novel kitab story letters envelope gossip horror halfstep times news'],
  keep: ['Keep going', 'today', '', 'motivation streak habit pause level'],
  night: ['Sleep and alarm', 'today', '', 'sleep alarm wake sona neend bed morning'],
  days: ['Another day', 'today', '', 'yesterday kal date past old day fix forgot'],
  novel: ['My book', 'book', 'books', 'novel kitab chapter reading pdf epub add'], letters: ['New letters', 'book', 'go:book', 'envelope gossip horror tips health facts surprise halfstep times'], paper: ['Sunday paper', 'book', 'papers', 'newspaper case missing kilo detective'], old: ['All old stories', 'book', 'newsall', 'archive drawer history postman'],
  habit: ['My habit', 'keep', 'hbopen', 'lamp diya aadat small habit'], badges: ['Streak, level and badges', 'keep', 'badges', 'points medal days in a row'], road: ['My road in 3D', 'keep', 'journey', 'my journey film fly'], changed: ['What already changed', 'keep', '', 'what you put down shelf proof working lighter'], small: ['One small task', 'keep', 'go:keep', 'half step today'],
  pause: ['Take a pause', 'keep', 'bkpause', 'wedding shaadi trip travel ill bimar fever holiday chhath break'], myself: ['A note to myself', 'keep', 'bkwrite', 'two lines bad week'], toys: ['Fidget toys', 'keep', 'fidopen', 'fidget box bubble spinner craving'], eggs: ['Surprises', 'keep', 'egghint', 'secrets easter eggs hidden'],
  kitchen: ['Kitchen alarm', 'night', 'wkopen', 'alarm wake subah jaagna uthna packet'], earlier: ['Wake up earlier', 'night', 'slopen', 'earlier mornings sleep time sona uthna jaldi'], close: ['Good night', 'night', 'slclose', 'close the day bed time end'], paint: ['My day paintings', 'night', 'slpaint', 'painting picture'],
  // behind Food
  ideas: ['What can I eat now?', 'food', 'plopen', 'ideas that fit menu order swiggy zomato suggestion kya khau'], dishes: ['All dishes', 'food', '', 'food list roti rice dal sabzi bihari snacks khana new dish calories'], meal: ['This meal', 'food', '', 'plate change remove oil save usual'],
  menu: ['Photo of a menu or order', 'food', 'mnopen', 'menu order swiggy zomato restaurant hotel'], scan: ['Scan a packet', 'food', 'pkscan', 'barcode packet'], missing: ['My missing dishes', 'dishes', 'gobook', 'food notebook prompt paste claude not found'],
  // behind Move
  walk: ['My long walk', 'work', '', 'ghost postcard patna nainital gaya road steps kadam'], set: ['Today’s moves', 'work', '', 'exercise order reorder swap workout set'], strong: ['Get stronger', 'work', '', 'strength ladders push up squat count'], moves: ['My level and all moves', 'work', '', 'level low impact jumping library exercise injury'], easy: ['5 easy minutes', 'work', 'wkGo:5', 'low energy tired short'], other: ['Something else', 'work', 'wkLog', 'yoga game cricket badminton activity did log'],
  // behind Me
  scale: ['Body report', 'prog', 'lbpart:scale', 'scale fat muscle water bone weighing machine dr trust share'], tour: ['Tour of my body in 3D', 'scale', 'bodytour', 'inside fly organs'], lab: ['Lab reports', 'prog', 'lbpart:lab', 'blood test khoon sugar vitamin cholesterol thyroid report doctor'], goal: ['Goal date', 'prog', '', 'time machine milestone when reach burn calories metabolism future'], burn: ['Calories my body burns', 'goal', 'go:goal', 'what your body really burns tdee metabolism'],
  weeks: ['My weeks', 'prog', '', 'last week review graph plate history all days compare'], tape: ['Tape measure', 'prog', '', 'waist measurements kamar chest hips arm inches'], pdf: ['PDF for the doctor', 'prog', 'ckopen', 'check-up checkup monthly doctor print'],
  // behind Settings
  plan: ['My plan', 'gear', '', 'calories target goal weight protein water steps edit details height age'], katori: ['My katori size', 'plan', 'ktopen', 'bowl measure ml'], remind: ['Reminders', 'gear', '', 'reminder notification bell ring dinner workout knock quiet'], look: ['Look, sound and touch', 'gear', '', 'dark mode light theme violet sound vibration buzz glass'], keys: ['Coach keys', 'gear', '', 'gemini groq ai key free share'],
  phone: ['Phone app', 'gear', '', 'widget battery android apk health connect steps download'], data: ['Account and backup', 'gear', '', 'sign in out google firebase sync backup restore excel csv delete'], oldday: ['Bring back old data', 'data', 'rwopen', 'go back in time missing lost restore copy'], about: ['What is new', 'gear', '', 'help new moved version good to know where'],
};
export const MAP = Object.fromEntries(Object.entries(LIST).map(([id, [n, at, how, w]]) => { const [a, v] = how.split(':'); return [id, { id, n, at, room: !how, a: a || '', v: v || '', w }]; }));
export const nameOf = id => (MAP[id] && MAP[id].n) || MAIN[id] || TOP[id] || '';
/** The page of the menu a place belongs to: 'changed' sits in 'keep', and that in 'today'. */
export const rootOf = id => { let x = id; while (MAP[x]) x = MAP[x].at; return x === 'body' ? 'prog' : x; };
const norm = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** One letter more, less, other or swapped: 'shadi' is 'shaadi'. */
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2);
}
/** What a person means with a word. Names first, then the start of any other word, then anything that holds it. */
export function find(q, off = () => false) {
  const v = norm(q); if (v.length < 2) return [];
  const score = m => { const n = norm(m.n), w = norm(m.w).split(' '); return n.startsWith(v) ? 0 : n.split(' ').some(x => x.startsWith(v)) ? 1 : w.some(x => x.startsWith(v)) ? 2 : norm(m.w).includes(v) ? 3 : v.split(' ').length > 1 && v.split(' ').every(p => p.length < 2 || [...n.split(' '), ...w].some(x => x.startsWith(p))) ? 4 : v.length > 3 && [...n.split(' '), ...w].some(x => near(v, x)) ? 5 : 9; };
  return Object.values(MAP).filter(m => !off(m.id)).map(m => [score(m), m]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 8);
}
/** Names and places of before, for the two weeks after the change. */
export const MOVED = [['Ideas that fit', 'ideas'], ['Food notebook', 'missing'], ['Envelopes and the Halfstep Times', 'book'], ['My one habit', 'habit'], ['Earlier mornings', 'earlier'], ['Close the day', 'close'], ['Streak, level, badges', 'badges'], ['Pause and the two lines', 'pause'], ['The long walk and your ghost', 'walk'], ['Strength ladders', 'strong'], ['All moves, low impact', 'moves'], ['Measurements', 'tape'], ['Time machine, milestone', 'goal'], ['What your body really burns', 'burn'], ['This week vs last week', 'weeks'], ['What you put down, proof', 'changed'], ['Monthly check-up', 'pdf'], ['Scale', 'scale'], ['Go back in time', 'oldday'], ['Your katori', 'katori'], ['Fidget box', 'toys']];

/** Where he is, and the way back. ui.tab stays the page of old, ui.room is the page behind one of its rows. */
export function track(ui) {
  let tab = 'today', trail = []; ui.room = ''; ui.y = 0; const top = () => (typeof scrollY === 'number' ? scrollY : 0);
  /** Opens a page. A page of the menu starts anew, everything else remembers where he came from. */
  ui.open = (t, room = '') => {
    if (t === tab && room === ui.room) return; const last = trail[trail.length - 1];
    if (MAIN[t] && !room) trail = []; else if (last && last.tab === t && last.room === room) trail.pop(); else trail = [...trail, { tab, room: ui.room, y: top(), part: ui.bdPart, date: ui.date }].slice(-12); tab = t; ui.room = room; ui.dir = MAIN[t] && !room ? -1 : 1;
  };
  ui.sub = () => !!ui.room || !MAIN[tab];
  /** One page back. false: there is nowhere to go back to. */
  ui.back = () => { if (!ui.sub()) return false; ui.dir = -1; const p = trail.pop(); if (p) { tab = p.tab; ui.room = p.room; ui.y = p.y; if (p.part) ui.bdPart = p.part; if (p.date) ui.date = p.date; } else if (ui.room) { const at = MAP[ui.room].at; if (MAP[at]) ui.room = at; else { ui.room = ''; tab = at; } } else tab = tab === 'body' ? 'prog' : 'today'; return true; };
  return Object.defineProperty(ui, 'tab', { get: () => tab, set: v => ui.open(v), enumerable: true });
}
