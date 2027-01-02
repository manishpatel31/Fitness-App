// The Halfstep Times on the screen: the envelopes on Today, what is inside, the Sunday paper and its picture. The thinking is in news.js.
import { KINDS, slots, hand, handNovel, chapters, novelAt, got, ahead, piece, tales, issues, firstIssue, paper, low, newsPrompt, readNews } from './news.js'; import { postcard } from './places.js'; import { solve } from './case.js'; import { pic } from './pics.js'; import { calm } from './flow.js'; import { cheer } from './cheer.js'; import { SHELF, load, keepOwn, dropOwn, dropAll, readFile, minutes } from './book.js'; import { DAYS } from './book-days.js'; import { readCfg, ready, ask } from './ai.js';
const TONE = { a: '#4C9BE8', b: '#E4578F', c: '#8A62E0', d: '#EF8A2B', e: '#2FA36B' }, MARK = { a: '+', b: '“', c: '', d: '!', e: '★' };
const env = (s, how) => `<svg viewBox="0 0 56 48" width="56" height="48" aria-hidden="true">${how === 'open' ? `<path d="M6 20L28 4l22 16v22a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="${TONE[s]}"/><rect x="12" y="10" width="32" height="26" rx="2" fill="#fff"/><path d="M17 17h22M17 22h22M17 27h13" stroke="#B9C2CC" stroke-width="2.200" stroke-linecap="round"/><path d="M6 21l22 15 22-15v21a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="${TONE[s]}"/><path d="M6 21l22 15 22-15v21a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#fff" opacity=".18"/>`
  : `<rect x="4" y="9" width="48" height="34" rx="4" fill="${TONE[s]}"/><path d="M4 39l17-14M52 39L35 25" stroke="#fff" stroke-width="2" opacity=".5"/><path d="M4 13a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4L30 28a3 3 0 0 1-4 0z" fill="${TONE[s]}"/><path d="M4 13a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4L30 28a3 3 0 0 1-4 0z" fill="#fff" opacity=".28"/><circle cx="28" cy="27" r="7.500" fill="${how === 'new' ? '#FFD84D' : '#fff'}"/>${MARK[s] ? `<text x="28" y="${s === 'b' ? 35 : 31}" text-anchor="middle" font-size="${s === 'b' ? 17 : 11}" font-weight="700" fill="#2A2140">${MARK[s]}</text>` : '<path d="M24 24.500q2-1 4 .4 2-1.400 4-.4v5q-2-1-4 .4-2-1.400-4-.4z" fill="#2A2140"/>'}`}</svg>`;
export default H => {
  const { P, S, I, $, esc, n0, ls, ui, prof, goals, noK, target, niceDate, sheet, head, store, toast, dark, DEL } = H, A = H.A, app = window.HalfstepApp || null;
  const news = () => S.main.news || {}, all = () => got(S.days, P.today()), waiting = () => all().filter(x => !x.open && x.d >= (news().clear || '')), steps = d => P.stepsOf(d).v, sunday = () => issues(P.today(), news().from)[0];
  const lightOk = () => { const t = target(); return !noK() && (t.mode === 'lose' || t.why === 'goal') && !P.tooFast(S.days, P.today()); }, make = sun => paper(sun, S.days, S.main, { from: news().from, goal: goals().steps, cm: prof().cm, noK: noK(), weight: lightOk() }), readPaper = sun => !!(S.main.seen || {})['pp_' + sun];
  const day = d => d === P.today() ? 'Today' : d === P.addDays(P.today(), -1) ? 'Yesterday' : niceDate(d), text = x => x.split('\n').map(p => `<p>${esc(p)}</p>`).join('');

  /** The five letters of today, the next one with its steps. */
  function newsCard(d) {
    const v = steps(d), g = goals().steps, n = d.news || {}, l = slots(g), next = ahead(v, g), w = waiting(), old = w.filter(x => x.d !== P.today());
    return `<section class="card news" id="news"><b class="news-t">${w.length ? `${w.length} new ${w.length === 1 ? 'letter' : 'letters'}` : next ? `${next.name} in ${n0(next.left)} steps` : 'All five opened today'}</b>
    <div class="envs">${l.map(([s, at, name], i) => { const have = n[s], open = have && n[s + 'o'], now = next && next.i === i; return have ? `<button data-a="newsopen" data-v="${P.today()}.${s}" class="${open ? 'was' : 'new'}" aria-label="${name}, ${open ? 'read again' : 'new, open it'}">${env(s, open ? 'open' : 'new')}<span>${name}</span><em>${open ? 'Read' : 'Open'}</em></button>` : `<div class="${now ? 'now' : 'shut'}" role="img" aria-label="${name}, at ${n0(at)} steps">${env(s)}<span>${name}</span><em>${n0(at)}</em></div>`; }).join('')}</div>
    ${next ? `<span class="bar" aria-hidden="true"><i style="width:${(next.part * 100).toFixed(1)}%"></i></span>` : ''}
    ${old.length ? `<button class="btn tint" data-a="newsopen" data-v="${old[0].d}.${old[0].s}">Open ${old.length === 1 ? 'the one' : `the ${old.length}`} from earlier</button>` : ''}${!v && !w.length ? '<span class="soft sm">Steps bring a health tip, gossip, a story and more, all day long.</span>' : ''}</section>`;
  }
  /** My book and stories: the chapter, the letters, and two rows for what is printed. */
  function room() {
    const d = S.days[P.today()] || {}, v = steps(d), sun = sunday(), from = news().from, got = all().filter(x => x.open).length;
    return `<div class="room"><div class="two-c"><div>${bookCard(v)}</div><div>${newsCard(d)}${H.list([H.to('paper', 'book', sun && !readPaper(sun) ? 'A new one is here' : from ? sun ? 'The last ones' : `The first one comes on ${niceDate(firstIssue(from), true)}` : 'The first one comes after your first steps', 't-kilo', { n: sun && !readPaper(sun) ? 1 : 0 }), H.to('old', 'clock', got ? `${got} opened so far` : 'Everything you opened', 't-steps')])}</div></div></div>`;
  }
  /** What the row on Today says: the chapter first, then the letters. */
  function bookLine() { const w = waiting().length, sun = sunday(), sp = sun && !readPaper(sun) ? 1 : 0, b = info(news().book), ch = b && chapters(S.days, b.id).find(x => !x.open), next = ahead(steps(S.days[P.today()] || {}), goals().steps), l = [ch ? `Day ${ch.i + 1} is waiting` : '', w ? `${w} new ${w === 1 ? 'letter' : 'letters'}` : '', sp ? 'the Sunday paper' : ''].filter(Boolean); return { n: w + sp + (ch ? 1 : 0), pic: b ? cover(b) : env('c', w ? 'new' : 'open'), s: l.length ? l.join(', ') : next ? `${next.name} in ${n0(next.left)} steps` : 'All letters opened today' }; }

  // ---------- one piece ----------
  function open(d, s) {
    let e = all().find(x => x.d === d && x.s === s); const is = x => (piece(x.id, S.main) || {}).k; if (e && !e.open && 'tk'.includes(is(e))) { e = waiting().find(x => is(x) === is(e)); d = e.d; s = e.s; }   // what goes on from day to day is read in order
    const p = e && piece(e.id, S.main); if (!p) return; if (!e.open) store.day(d, { [`news.${s}o`]: 1 });
    const more = waiting().find(x => !(x.d === d && x.s === s)), made = p.k === 't' || p.k === 'k', mine = p.k === 't' ? all().filter(x => (x.open || x === e) && (piece(x.id, S.main) || {}).tale === p.tale) : [];
    sheet(`${head(esc(p.name), esc(p.sub))}<div class="news-p k-${p.k}">${text(p.x)}</div>${p.a ? `<button class="btn tint" data-a="answer">Show the answer</button><div class="tale" id="news-a" hidden><b>${esc(p.a)}</b></div>` : ''}<div class="soft sm">${day(d)}${made ? '. Made up, all of it.' : 'iw'.includes(p.k) ? '. General advice, not from a doctor. If you have an illness, ask yours.' : ''}</div>${more ? `<button class="btn" data-a="newsopen" data-v="${more.d}.${more.s}">Open the next letter</button>` : ''}${mine.length > 1 ? `<button class="btn line" data-a="talebook" data-v="${p.tale}">Read the story from the start</button>` : ''}`); $('#sheet').scrollTop = 0; H.feel && H.feel('tap');
  }
  function book(id) {
    const t = tales(S.main).find(x => x.id === id), l = all().filter(x => x.open).map(x => piece(x.id, S.main)).filter(x => x && x.tale === id).sort((a, b) => a.n - b.n); if (!t || !l.length) return;
    sheet(`${head(esc(t.n), `${esc(t.g)}, ${l.length} of ${t.c.length} chapters`)}${l.map(p => `<h3>Chapter ${p.n + 1}</h3><div class="news-p k-t">${text(p.x)}</div>`).join('')}<div class="soft sm">${l.length < t.c.length ? 'The next chapter comes with your steps.' : 'The end.'}</div>`); $('#sheet').scrollTop = 0;
  }
  const SHOW = 40;
  function list() {
    const l = all().filter(x => x.open).reverse(), off = news().off || {}, books = tales(S.main).map(t => [t, l.filter(x => x.id.startsWith(t.id + '.')).length]).filter(x => x[1]), row = (a, v, b, c) => `<button class="item news-row" data-a="${a}" data-v="${v}"><span class="col grow"><b>${b}</b><span class="soft sm">${c}</span></span>${I('next', 18)}</button>`;
    sheet(`${head('All old stories', 'Everything your steps have brought')}
    ${books.length ? `<h3>Stories</h3>${books.map(([t, n]) => row('talebook', t.id, esc(t.n), `${esc(t.g)}, ${n} of ${t.c.length} chapters`)).join('')}` : ''}
    <h3>What should come?</h3><div class="row" style="flex-wrap:wrap;gap:8px">${Object.entries(KINDS).map(([k, n]) => `<button class="chip" data-a="newskind" data-v="${k}" aria-pressed="${!off[k]}">${n}</button>`).join('')}</div><div class="soft sm">Switched off means fewer of those from now on. What you have stays.</div>${app && app.inbox ? `<div class="row"><div class="col grow"><b>The postman rings</b><span class="soft sm">${{ 0: 'Off', 1: 'Every day, when your steps open something' }[news().ring] || 'Only on days without another ring'}</span></div><button class="txt" data-a="newsring">Change</button></div>` : ''}
    ${(o => o.length ? `<h3>In the drawer</h3><div class="soft sm">Closed letters from before your last break. Nothing waits for you, they are just there.</div>${o.slice(-20).reverse().map(x => { const p = piece(x.id, S.main); return p ? row('newsopen', x.d + '.' + x.s, esc(p.sub), `Not opened yet, ${day(x.d)}`) : ''; }).join('')}` : '')(all().filter(x => !x.open && x.d < (news().clear || '')))}
    ${l.length ? `<h3>Opened</h3>${l.filter(x => !(piece(x.id, S.main) || {}).tale).slice(0, SHOW).map(x => { const p = piece(x.id, S.main); return p ? row('newsopen', x.d + '.' + x.s, `${esc(p.x.slice(0, 64).replace(/[\s,.:]+\S*$/, ''))}…`, `${esc(p.sub)}, ${day(x.d)}`) : ''; }).join('')}` : ''}`);
  }

  function papers() { const from = news().from, l = issues(P.today(), from); sheet(`${head('Sunday paper', 'Made from your own week, with a case to solve')}${l.length ? `<div>${l.slice(0, 20).map(s => { const p = make(s); return `<button class="item news-row" data-a="paper" data-v="${s}"><span class="col grow"><b>${esc(p.head)}</b><span class="soft sm">No. ${p.no}, ${niceDate(s)}${readPaper(s) ? '' : '. New'}</span></span>${I('next', 18)}</button>`; }).join('')}</div>` : `<div class="soft">${from ? `The first one comes on ${niceDate(firstIssue(from), true)}.` : 'The first one comes after your first steps.'}</div>`}`); }

  // ---------- the novel ----------
  const mine = () => news().mine || {}, info = id => SHELF.find(b => b.id === id) || (mine()[id] && { id, n: mine()[id].n, by: mine()[id].by || '', g: 'Your own book', col: '#4B4F58', x: '', own: 1 }), total = id => DAYS[id] || (mine()[id] || {}).d || 0;
  const cover = (b, big = '') => `<span class="cover ${big}" style="--c:${b.col}" aria-hidden="true"><b>${esc(b.n)}</b><i>${esc(b.by.split(' ').pop())}</i></span>`;
  function bookCard(v) {
    const b = info(news().book), at = novelAt(goals().steps); if (!b) return `<section class="card nv" id="novel">${cover(SHELF[0], 'big')}<div class="col grow"><b class="mid-t">Read a real novel</b><span class="soft">One chapter a day, opened by ${n0(at)} steps.</span><button class="btn" data-a="books">Choose a book</button></div></section>`;
    const l = chapters(S.days, b.id), t = l.find(x => x.d === P.today()), w = l.filter(x => !x.open), n = l.length ? Math.max(...l.map(x => x.i)) + 1 : 0, done = n >= total(b.id), other = !t && ((S.days[P.today()] || {}).news || {}).n;
    const [say, go] = w.length ? [`Day ${w[0].i + 1} is waiting for you`, 1] : done ? ['Finished. Well done! Pick the next one', 0] : t || other ? [`Day ${n + 1} comes tomorrow`, 0] : [`Day ${n + 1} in ${n0(Math.max(1, at - v))} steps`, 0];
    return `<section class="card nv" id="novel">${cover(b, 'big')}<div class="col grow"><b class="mid-t">${esc(b.n)}</b><span class="soft">${say}</span><span class="bar" aria-hidden="true"><i style="width:${Math.round(l.filter(x => x.open).length / Math.max(1, total(b.id)) * 100)}%"></i></span><div class="row" style="gap:6px">${go ? `<button class="btn" data-a="chapter" data-v="${w[0].id}">Read</button>` : ''}<button class="btn line" data-a="books">${go ? 'Other books' : 'My books'}</button></div></div></section>`;
  }
  function books() {
    const now = news().book, row = b => { const l = chapters(S.days, b.id).filter(x => x.open).length, t = total(b.id); return `<button class="novel news-row" data-a="book" data-v="${b.id}">${cover(b)}<span class="col grow"><b>${esc(b.n)}</b><span class="soft sm">${esc(b.by)}${b.by ? '. ' : ''}${esc(b.g)}, ${t} days</span><span class="soft sm">${now === b.id ? `<b>You are reading this</b>, ${l} of ${t}` : l ? `${l} of ${t} read` : esc(b.x)}</span></span>${I('next', 18)}</button>`; }, own = Object.keys(mine()).map(info).filter(Boolean);
    sheet(`${head('My book', 'One chapter a day, 10 to 15 minutes')}${own.length ? `<h3>My own books</h3>${own.map(row).join('')}` : ''}<label class="btn tint">Add my own book<input type="file" id="bk-file" accept=".pdf,.epub,.txt,application/pdf,application/epub+zip,text/plain" ></label><div class="soft sm" id="bk-say">A PDF, EPUB or TXT file that you own. It stays on this device and is never uploaded. Kindle and other locked books do not work.</div><h3>Famous books</h3>${SHELF.map(row).join('')}`); $('#sheet').scrollTop = 0;
  }
  function bookSheet(id) {
    const b = info(id), l = chapters(S.days, id), t = total(id), now = news().book === id; if (!b) return; const w = l.filter(x => !x.open);
    sheet(`${head(esc(b.n), esc(b.by))}<div class="row" style="align-items:flex-start">${cover(b, 'big')}<div class="col grow"><b>${esc(b.g)}</b><span class="soft">${esc(b.x)}</span><span class="soft sm">${t} days, one chapter or a part of one each day.</span></div></div>${!now ? `<button class="btn" data-a="bookpick" data-v="${id}">${l.length ? 'Go on with this book' : 'Start this book'}</button>` : ''}${w.length ? `<button class="btn" data-a="chapter" data-v="${w[0].id}">Read day ${w[0].i + 1}</button>` : now && l.length < t ? `<div class="soft">The next part opens with ${n0(novelAt(goals().steps))} steps${((S.days[P.today()] || {}).news || {}).n ? ' tomorrow' : ''}.</div>` : ''}
    ${l.some(x => x.open) ? `<h3>Read already</h3>${l.filter(x => x.open).reverse().map(x => `<button class="item news-row" data-a="chapter" data-v="${x.id}"><span class="col grow"><b>Day ${x.i + 1}</b><span class="soft sm">${niceDate(x.d)}</span></span>${I('next', 18)}</button>`).join('')}` : ''}${b.own ? `<button class="btn red" data-a="bookdrop" data-v="${id}">Remove this book</button>` : ''}`); $('#sheet').scrollTop = 0;
  }
  const sizes = [16, 18, 20, 23], place = () => { try { return JSON.parse(ls.get('book.at')) || {}; } catch (e) { return {}; } };
  async function chapter(key) {
    const cutAt = key.lastIndexOf('.'), id = key.slice(0, cutAt), i = +key.slice(cutAt + 1), b = info(id), e = chapters(S.days, id).find(x => x.i === i); if (!b || !e) return; let x; try { x = await load(id); } catch (q) { return toast('This book needs internet once. After that it opens offline too.'); }
    if (!x) return sheet(`${head(esc(b.n), 'Not on this device')}<div class="soft">Your own books stay on the device where you added them. Add the same file here to go on reading.</div><button class="btn" data-a="books">Add the file here</button>`); const c = x.c[i]; if (!c) return;
    if (!e.open) store.day(e.d, { 'news.no': 1 }); const all = chapters(S.days, id), more = all.find(y => !y.open && y.i > i), z = sizes[+ls.get('book.size') || 0] || 16;
    sheet(`${head(esc(c[0] || `Day ${i + 1}`), `${esc(b.n)}. Day ${i + 1} of ${total(id)}${c[1] ? ', ' + c[1] : ''}, about ${minutes(c[2])} min`)}<div class="row sp"><span class="soft sm">Size of the letters</span><span class="row" style="gap:6px"><button class="btn line bk-z" data-a="booksize" data-v="-1" aria-label="Smaller letters">A−</button><button class="btn line bk-z" data-a="booksize" data-v="1" aria-label="Bigger letters">A+</button></span></div><div class="page" id="bk-page" data-k="${key}" style="font-size:${z}px">${text(c[2])}</div><div class="soft sm">${i + 1 >= total(id) ? 'The end of the book.' : more ? '' : 'That was it for today. The next part comes tomorrow with your steps.'}</div>${more ? `<button class="btn" data-a="chapter" data-v="${more.id}">Go on to the next day</button>` : i + 1 >= total(id) ? '<button class="btn" data-a="books">Pick the next book</button>' : ''}<button class="btn line" data-a="book" data-v="${id}">About this book</button>`);
    const s = $('#sheet'), was = place(); s.scrollTop = was.k === key ? was.y * (s.scrollHeight - s.clientHeight) : 0; if (was.k === key && s.scrollTop > 200) toast('Here is where you stopped');
  }
  let scT = 0; $('#sheet').addEventListener('scroll', () => { const p = $('#bk-page'); if (!p) return; clearTimeout(scT); scT = setTimeout(() => { const s = $('#sheet'), q = $('#bk-page'); if (q && s.open) ls.set('book.at', JSON.stringify({ k: q.dataset.k, y: s.scrollTop / Math.max(1, s.scrollHeight - s.clientHeight) })); }, 250); }, { passive: true });
  document.addEventListener('change', async e => {
    if (e.target.id !== 'bk-file' || !e.target.files[0]) return; const f = e.target.files[0], say = t => { const n = $('#bk-say'); if (n) n.textContent = t; }; say('Reading the book…');
    try { const b = await readFile(f.name, new Uint8Array(await f.arrayBuffer()), n => say(`Reading the book… ${n}%`)), old = Object.entries(mine()).find(([, m]) => m.n === b.n && m.d === b.c.length), id = old ? old[0] : 'my' + Date.now().toString(36); await keepOwn(id, { c: b.c }); await store.main({ [`news.mine.${id}`]: { n: b.n, by: b.by, d: b.c.length } }); toast('Book added'); bookSheet(id); }
    catch (x) { say(x && x.plain ? x.message : 'This file could not be read. Try another PDF or an EPUB file.'); }
  });
  store.onChange(why => { if (why === 'wipe') dropAll().catch(() => {}); });

  // ---------- the paper ----------
  // The detective's page: only where the paper may speak about weight. The guess comes first, then the answer; both are kept with the paper.
  const caseOf = sun => lightOk() ? solve(sun, S.days, { burn: target().burn, no: make(sun).no }) : null, guess = sun => (S.main.seen || {})['case_' + sun];
  function caseHtml(sun) {
    if (!lightOk()) return ''; const c = caseOf(sun), g = guess(sun), h = t => `<h4>From the notebook of Detective Guddu</h4>${t}`;
    if (!c || c.quiet) return h(`<p>${esc(c ? c.text : 'No case this week. Guddu needs two weigh-ins within eight days. Then he takes the next one.')}</p>`);
    const s = c.suspects, k = s.find(x => x.id === c.culprit), mine = s.find(x => x.id === g), past = issues(P.today(), news().from).slice(0, 52).filter(guess).map(d => [caseOf(d), guess(d)]).filter(x => x[0] && x[0].culprit), won = past.filter(x => x[0].culprit === x[1]).length;
    return h(`<h3 class="cs-t">${esc(c.title)}</h3><p>${esc(c.story)}</p>${mine ? `<p class="cs-v" role="status"><b>${mine === k ? 'Case closed. You found it!' : 'A fair guess.'}</b> ${c.strong ? 'Most likely it was' : 'The clues are thin this time. Guddu bets on'}: ${esc(k.n)}. ${esc(k.why)}</p>` : '<p><b>Who was it?</b> Read the clues and tap your suspect.</p>'}
    <div class="cs-l">${(mine ? [k, ...s.filter(x => x !== k)] : s).map(x => mine ? `<div class="cs-s${x === k ? ' hit' : ''}">${pic(x.pic, 40)}<span><b>${esc(x.n)}</b>${x === mine ? ' <i>Your guess</i>' : ''}${x === k ? ' <i class="on">Most likely</i>' : ''}<span>${esc(x === k ? x.clue : x.why)}</span></span></div>` : `<button class="cs-s" data-a="caseguess" data-v="${sun}" data-id="${x.id}">${pic(x.pic, 40)}<span><b>${esc(x.n)}</b><span>${esc(x.clue)}</span></span></button>`).join('')}</div>
    ${mine ? `${c.end ? `<p>${esc(c.end)}</p>` : ''}<p class="cs-n">A good guess from your own logs, not a proof.${past.length > 1 ? ` Your record: ${won} of ${past.length} cases.` : ''}</p>` : ''}`);
  }
  function showPaper(sun) {
    if (!issues(P.today(), news().from).includes(sun)) return; const p = make(sun), top = Math.max(1, ...p.days.map(x => x.v)); if (!readPaper(sun)) store.main({ ['seen.pp_' + sun]: 1 });
    sheet(`<div class="row sp paper-x"><span class="soft sm">Sunday paper</span><button class="icb" data-a="close" aria-label="Close">${I('x', 22)}</button></div><article class="paper"><header><h2>The Halfstep Times</h2><div class="pl"><span>No. ${p.no}</span><span>${niceDate(sun, true)}</span><span>Price: 1 walk</span></div></header>
    <h3 class="ph">${esc(p.head)}</h3><img src="${postcard(p.place)}" width="320" height="200" alt=""><span class="pc">Our picture: ${esc(p.town)}</span><p class="pb">${esc(p.lead)}</p>
    <div class="room" role="img" aria-label="Steps on each day of the week">${p.days.map(x => `<span><em>${x.v ? n0(x.v) : '–'}</em><i style="height:${Math.round(x.v / top * 58) + 2}px"></i>${P.toDate(x.d).toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2)}</span>`).join('')}</div>
    <dl>${p.list.map(([k, t]) => `<div><dt>${esc(k)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
    ${lightOk() ? `<section id="case">${caseHtml(sun)}</section>` : ''}${p.gossip ? `<section><h4>Gossip of the week</h4><p>${esc(p.gossip.x)}</p></section>` : ''}${p.tale ? `<section><h4>The story so far</h4><p><b>${esc(p.tale.name)}</b>, chapter ${p.tale.n + 1}: <i>${esc(p.tale.x)}</i></p></section>` : ''}
    <section class="ad"><b>${esc(p.ads[0])}</b> ${esc(p.ads[1])}</section></article><button class="btn" data-a="paperpic" data-v="${sun}">Save as a picture</button>`); $('#sheet').scrollTop = 0;
  }
  /** The same paper, drawn on a canvas 1080 wide. It never leaves the device by itself. */
  async function picture(sun) {
    const cs = guess(sun) ? caseOf(sun) : null, c0 = cs && cs.culprit ? cs : null, k0 = c0 && c0.suspects.find(x => x.id === c0.culprit), p = make(sun), W = 1080, M = 64, ink = '#221C14', c = document.createElement('canvas'), x = c.getContext('2d'), serif = 'Georgia,"Noto Serif",serif', img = new Image(); img.src = postcard(p.place); try { await img.decode(); } catch (e) {}
    const draw = real => {
      let y = 0; const font = (s, b = '') => { x.font = `${b} ${s}px ${serif}`; }, rule = (h = 3) => { if (real) x.fillRect(M, y, W - 2 * M, h); y += h; };
      const lines = (t, w) => { const out = []; let l = ''; for (const a of String(t).split(/\s+/)) { if (l && x.measureText(l + ' ' + a).width > w) { out.push(l); l = a; } else l = l ? l + ' ' + a : a; } return l ? [...out, l] : out; };
      const put = (t, s, b = '', o = {}) => { font(s, b); for (const l of lines(t, o.w || W - 2 * M)) { y += s * 1.32; if (real) { x.textAlign = o.mid ? 'center' : 'left'; x.fillText(l, o.mid ? W / 2 : o.x || M, y - s * .3); } } };
      if (real) { x.fillStyle = '#F6EEDB'; x.fillRect(0, 0, W, c.height); x.fillStyle = ink; } y = 54; put('The Halfstep Times', 92, 'bold', { mid: 1 }); y += 14; rule(); y += 8; put(`No. ${p.no}   ·   ${niceDate(sun, true)}   ·   Price: 1 walk`, 30, '', { mid: 1 }); y += 10; rule(); y += 26;
      put(p.head, 70, 'bold', { mid: 1 }); y += 26; const h = (W - 2 * M) * .625; if (real && img.naturalWidth) x.drawImage(img, M, y, W - 2 * M, h); y += h + 8; put(`Our picture: ${p.town}`, 26, 'italic'); y += 14; put(p.lead, 38); y += 26;
      for (const [k, t] of p.list) { rule(2); y += 10; put(k.toUpperCase(), 27, 'bold'); put(t, 35); y += 16; }
      if (c0) { rule(); y += 12; put(c0.title, 42, 'bold'); put(c0.story, 35); y += 12; put(`${c0.strong ? 'Most likely' : 'Guddu bets on'}: ${k0.n}. ${k0.why}`, 35, 'italic'); y += 20; }
      if (p.gossip) { rule(); y += 12; put('Gossip of the week', 42, 'bold'); put(p.gossip.x, 35, 'italic'); y += 20; } if (p.tale) { rule(); y += 12; put(`The story so far: ${p.tale.name}`, 42, 'bold'); put(p.tale.x, 35, 'italic'); y += 20; }
      const a = y; y += 18; put(`${p.ads[0]}: ${p.ads[1]}`, 32, '', { mid: 1, w: W - 2 * M - 60 }); y += 22; if (real) { x.strokeStyle = ink; x.lineWidth = 3; x.strokeRect(M, a, W - 2 * M, y - a); } return y + 54;
    };
    c.width = W; c.height = Math.ceil(draw(false)); draw(true); return new Promise(r => c.toBlob(r, 'image/png'));
  }

  // ---------- handing out, and new pieces from the coach ----------
  let busy = false;
  function tell() {
    if (!prof() || ui.ob) return; const from = news().from; if (!from) return void store.main({ 'news.from': P.today() });
    for (const [d, f] of Object.entries(hand(S.days, P.today(), from, goals().steps, S.main))) store.day(d, f);
    for (const d of [P.addDays(P.today(), -1), P.today()]) { const nv = d >= (news().bookAt || P.today()) && handNovel(S.days, d, goals().steps, news().book, total(news().book)); if (nv) store.day(d, { 'news.n': nv }); }   // steps of yesterday can arrive late
    const sun = sunday(); if (sun && sun === P.today() && !readPaper(sun) && ls.get('paper.told') !== sun) { ls.set('paper.told', sun); cheer(['paper', 'star', 'Your Sunday paper is here', (c => c && c.culprit ? 'With a case only you can solve' : 'All about your week')(caseOf(sun))]); }
    write();
  }
  async function write() {
    const cfg = readCfg(ls.get('ai')); if (busy || !ready(cfg).length || navigator.onLine === false || document.hidden || ls.get('news.try') === P.today()) return;
    const need = low(S.main, new Set(all().map(x => x.id))), off = news().off || {}, kinds = ['t', 'k'].filter(k => need[k] && !off[k]); if (!kinds.length) return; busy = true; ls.set('news.try', P.today());
    try { for (const k of kinds) { const r = await ask(cfg, { ...newsPrompt(k, S.main), msgs: [{ role: 'user', text: newsPrompt(k, S.main).msg }], json: true, check: t => !!readNews(k, t, S.main) }, { save: c => { const n = readCfg(ls.get('ai')); ls.set('ai', JSON.stringify({ ...c, keys: n.keys, share: n.share, morning: n.morning })); } }), v = readNews(k, r.text, S.main); if (v && prof()) await store.main({ [`news.${k === 't' ? 'tales' : 'more'}.x${Date.now().toString(36)}`]: v }); } } catch (e) {} busy = false;
  }
  /**
   * The postman: what steps will open on the next days, for a phone that counts while Halfstep is closed: [{ day, at, title, text }].
   * busy(day): another ring is planned. news.ring: 1 = every day, 0 = never.
   */
  H.post = busy => {
    const r = news().ring, g = goals().steps, b = info(news().book), out = []; if (r === 0 || !prof()) return out;
    for (let i = 0; i < 4; i++) {
      const d = P.addDays(P.today(), i), n = (S.days[d] || {}).news || {}; if (r !== 1 && busy(d)) continue; if (!b) { if (!n.c) out.push({ day: d, at: slots(g)[2][1], title: 'The postman was here', text: 'Your steps opened a new story.' }); continue; }
      if (n.n) continue; const l = chapters(S.days, b.id), k = l.length ? Math.max(...l.map(x => x.i)) + 1 : 0; if (k >= total(b.id)) continue;
      out.push({ day: d, at: novelAt(g), title: i ? 'Your next chapter is waiting' : `Chapter ${k + 1} is waiting`, text: `${b.n}. Your steps opened it.` });
    }
    return out;
  };
  /** He rang and was tapped: straight to what waits. The steps of the phone may need a moment to arrive. */
  H.postOpen = async () => {
    for (let i = 0; i < 10; i++) { tell(); const c = news().book && chapters(S.days, news().book).find(x => !x.open && x.d === P.today()), w = waiting(); if (c) return A.chapter({ dataset: { v: c.id } }); if (w.length && (!news().book || i > 5)) return A.newsopen({ dataset: { v: `${w[w.length - 1].d}.${w[w.length - 1].s}` } }); await new Promise(r => setTimeout(r, 400)); if ($('#sheet').open) return; }
  };
  return { rooms: { book: room }, bookLine, tell, actions: { papers,
    books, book(b) { bookSheet(b.dataset.v); }, chapter(b) { return chapter(b.dataset.v); }, booksize(b) { const i = Math.max(0, Math.min(sizes.length - 1, (+ls.get('book.size') || 0) + +b.dataset.v)), s = $('#sheet'), y = s.scrollTop / Math.max(1, s.scrollHeight - s.clientHeight); ls.set('book.size', String(i)); $('#bk-page').style.fontSize = sizes[i] + 'px'; if (s.scrollTop > 200) s.scrollTop = y * (s.scrollHeight - s.clientHeight); },
    async bookpick(b) { const id = b.dataset.v; await store.main({ 'news.book': id, 'news.bookAt': P.today() }); load(id).catch(() => {}); tell(); const n = chapters(S.days, id).find(x => !x.open); if (n) return chapter(n.id); H.close(); toast(((S.days[P.today()] || {}).news || {}).n ? 'The first chapter comes tomorrow' : `The first chapter opens at ${n0(novelAt(goals().steps))} steps`); },
    async bookdrop(b) { const id = b.dataset.v, f = { [`news.mine.${id}`]: H.DEL }; if (news().book === id) f['news.book'] = H.DEL; await dropOwn(id).catch(() => {}); await store.main(f); toast('Book removed'); books(); },
    newsopen(b) { const [d, s] = b.dataset.v.split('.'); open(d, s); }, answer(b) { b.remove(); $('#news-a').hidden = false; }, talebook(b) { book(b.dataset.v); }, newsall: list, paper(b) { showPaper(b.dataset.v); },
    caseguess(b) { const s = b.dataset.v, c = $('#case'); store.main({ ['seen.case_' + s]: b.dataset.id }); c.innerHTML = caseHtml(s); c.classList.add('told'); c.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); },
    async newsring() { const r = news().ring, n = r === 1 ? 0 : r === 0 ? null : 1; await store.main({ 'news.ring': n === null ? DEL : n }); if (n === 1) { const c = app.check ? await app.check() : {}; if (c.bg === 'ask') await app.background(); } list(); toast(n === 1 ? 'The postman rings every day' : n === 0 ? 'The postman is quiet now' : 'The postman rings on quiet days only'); },
    newskind(b) { const k = b.dataset.v, off = news().off || {}, on = Object.keys(KINDS).filter(x => !off[x]); if (!off[k] && on.length === 1) return toast('One kind has to stay on'); store.main({ ['news.off.' + k]: off[k] ? 0 : 1 }); b.setAttribute('aria-pressed', String(!!off[k])); },
    async paperpic(b) { b.disabled = true; try { const f = await picture(b.dataset.v); if (!f) throw 0; H.download(`halfstep-times-${b.dataset.v}.png`, f, 'image/png'); if (!window.HalfstepApp) toast('Picture saved'); } catch (e) { toast('The picture could not be made. Please try again.'); } b.disabled = false; } } };
};
