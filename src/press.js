// The Halfstep Times on the screen: the envelopes on Today, what is inside, the Sunday paper and its picture. The thinking is in news.js.
import { KINDS, slots, hand, got, ahead, piece, tales, issues, firstIssue, paper, low, newsPrompt, readNews } from './news.js'; import { postcard } from './places.js'; import { cheer } from './cheer.js'; import { readCfg, ready, ask } from './ai.js';
const TONE = { a: '#4C9BE8', b: '#E4578F', c: '#8A62E0', d: '#EF8A2B', e: '#2FA36B' }, MARK = { a: '?', b: '“', c: '', d: '!', e: '★' };
const env = (s, how) => `<svg viewBox="0 0 56 48" width="56" height="48" aria-hidden="true">${how === 'open' ? `<path d="M6 20L28 4l22 16v22a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="${TONE[s]}"/><rect x="12" y="10" width="32" height="26" rx="2" fill="#fff"/><path d="M17 17h22M17 22h22M17 27h13" stroke="#B9C2CC" stroke-width="2.200" stroke-linecap="round"/><path d="M6 21l22 15 22-15v21a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="${TONE[s]}"/><path d="M6 21l22 15 22-15v21a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#fff" opacity=".18"/>`
  : `<rect x="4" y="9" width="48" height="34" rx="4" fill="${TONE[s]}"/><path d="M4 39l17-14M52 39L35 25" stroke="#fff" stroke-width="2" opacity=".5"/><path d="M4 13a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4L30 28a3 3 0 0 1-4 0z" fill="${TONE[s]}"/><path d="M4 13a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4L30 28a3 3 0 0 1-4 0z" fill="#fff" opacity=".28"/><circle cx="28" cy="27" r="7.500" fill="${how === 'new' ? '#FFD84D' : '#fff'}"/>${MARK[s] ? `<text x="28" y="${s === 'b' ? 35 : 31}" text-anchor="middle" font-size="${s === 'b' ? 17 : 11}" font-weight="700" fill="#2A2140">${MARK[s]}</text>` : '<path d="M24 24.500q2-1 4 .4 2-1.400 4-.4v5q-2-1-4 .4-2-1.400-4-.4z" fill="#2A2140"/>'}`}</svg>`;
export default H => {
  const { P, S, I, $, esc, n0, ls, ui, prof, goals, noK, target, isToday, niceDate, sheet, head, store, toast, dark } = H;
  const news = () => S.main.news || {}, all = () => got(S.days, P.today()), waiting = () => all().filter(x => !x.open), steps = d => P.stepsOf(d).v, sunday = () => issues(P.today(), news().from)[0];
  const lightOk = () => { const t = target(); return !noK() && (t.mode === 'lose' || t.why === 'goal') && !P.tooFast(S.days, P.today()); }, make = sun => paper(sun, S.days, S.main, { from: news().from, goal: goals().steps, cm: prof().cm, noK: noK(), weight: lightOk() }), readPaper = sun => !!(S.main.seen || {})['pp_' + sun];
  const day = d => d === P.today() ? 'Today' : d === P.addDays(P.today(), -1) ? 'Yesterday' : niceDate(d), text = x => x.split('\n').map(p => `<p>${esc(p)}</p>`).join('');

  function newsCard(d) {
    if (!isToday()) return ''; const v = steps(d), g = goals().steps, n = d.news || {}, l = slots(g), next = ahead(v, g), w = waiting(), old = w.filter(x => x.d !== P.today()), sun = sunday();
    const title = w.length ? `${w.length} new ${w.length === 1 ? 'envelope' : 'envelopes'} for you` : next ? `${next.name} in ${n0(next.left)} steps` : 'All five opened today';
    return `<section class="card news" id="news"><div class="row sp"><div class="col grow"><span class="eye">The Halfstep Times</span><b class="news-t">${title}</b></div><button class="icb" data-a="newsall" aria-label="All news, stories and papers">${I('book', 22)}</button></div>
    <div class="envs">${l.map(([s, at, name], i) => { const have = n[s], open = have && n[s + 'o'], now = next && next.i === i; return have ? `<button data-a="newsopen" data-v="${P.today()}.${s}" class="${open ? 'was' : 'new'}" aria-label="${name}, ${open ? 'read again' : 'new, open it'}">${env(s, open ? 'open' : 'new')}<span>${name}</span><em>${open ? 'Read' : 'Open'}</em></button>` : `<div class="${now ? 'now' : 'shut'}" role="img" aria-label="${name}, at ${n0(at)} steps">${env(s)}<span>${name}</span><em>${n0(at)}</em></div>`; }).join('')}</div>
    ${next ? `<span class="bar" aria-hidden="true"><i style="width:${(next.part * 100).toFixed(1)}%"></i></span>` : ''}
    ${old.length ? `<button class="btn tint" data-a="newsopen" data-v="${old[0].d}.${old[0].s}">Open ${old.length === 1 ? 'the one' : `the ${old.length}`} from earlier</button>` : ''}
    ${sun && !readPaper(sun) ? `<button class="btn" data-a="paper" data-v="${sun}">Your Sunday paper is here</button>` : !v && !w.length ? '<span class="soft sm">Your steps bring a fact, gossip, a story chapter and more, all day long.</span>' : ''}</section>`;
  }

  // ---------- one piece ----------
  function open(d, s) {
    let e = all().find(x => x.d === d && x.s === s); const is = x => (piece(x.id, S.main) || {}).k; if (e && !e.open && 'tk'.includes(is(e))) { e = waiting().find(x => is(x) === is(e)); d = e.d; s = e.s; }   // what goes on from day to day is read in order
    const p = e && piece(e.id, S.main); if (!p) return; if (!e.open) store.day(d, { [`news.${s}o`]: 1 });
    const more = waiting().find(x => !(x.d === d && x.s === s)), made = p.k === 't' || p.k === 'k', mine = p.k === 't' ? all().filter(x => (x.open || x === e) && (piece(x.id, S.main) || {}).tale === p.tale) : [];
    sheet(`${head(esc(p.name), esc(p.sub))}<div class="news-p k-${p.k}">${text(p.x)}</div>${p.a ? `<button class="btn tint" data-a="answer">Show the answer</button><div class="tale" id="news-a" hidden><b>${esc(p.a)}</b></div>` : ''}<div class="soft sm">${day(d)}${made ? '. Made up, all of it.' : ''}</div>${more ? `<button class="btn" data-a="newsopen" data-v="${more.d}.${more.s}">Open the next envelope</button>` : ''}${mine.length > 1 ? `<button class="btn line" data-a="talebook" data-v="${p.tale}">Read the story from the start</button>` : ''}`); $('#sheet').scrollTop = 0; H.feel && H.feel('tap');
  }
  function book(id) {
    const t = tales(S.main).find(x => x.id === id), l = all().filter(x => x.open).map(x => piece(x.id, S.main)).filter(x => x && x.tale === id).sort((a, b) => a.n - b.n); if (!t || !l.length) return;
    sheet(`${head(esc(t.n), `${esc(t.g)}, ${l.length} of ${t.c.length} chapters`)}${l.map(p => `<h3>Chapter ${p.n + 1}</h3><div class="news-p k-t">${text(p.x)}</div>`).join('')}<div class="soft sm">${l.length < t.c.length ? 'The next chapter comes with your steps.' : 'The end.'}</div>`); $('#sheet').scrollTop = 0;
  }
  const SHOW = 40;
  function list() {
    const from = news().from, papers = issues(P.today(), from), l = all().filter(x => x.open).reverse(), off = news().off || {}, books = tales(S.main).map(t => [t, l.filter(x => x.id.startsWith(t.id + '.')).length]).filter(x => x[1]), row = (a, v, b, c) => `<button class="item news-row" data-a="${a}" data-v="${v}"><span class="col grow"><b>${b}</b><span class="soft sm">${c}</span></span>${I('next', 18)}</button>`;
    sheet(`${head('The Halfstep Times', 'Everything your steps have brought')}<h3>Sunday papers</h3>${papers.length ? papers.slice(0, 12).map(s => { const p = make(s); return row('paper', s, esc(p.head), `No. ${p.no}, ${niceDate(s)}`); }).join('') : `<div class="soft">${from ? `The first one comes on ${niceDate(firstIssue(from), true)}.` : 'The first one comes after your first steps.'}</div>`}
    ${books.length ? `<h3>Stories</h3>${books.map(([t, n]) => row('talebook', t.id, esc(t.n), `${esc(t.g)}, ${n} of ${t.c.length} chapters`)).join('')}` : ''}
    <h3>What should come?</h3><div class="row" style="flex-wrap:wrap;gap:8px">${Object.entries(KINDS).map(([k, n]) => `<button class="chip" data-a="newskind" data-v="${k}" aria-pressed="${!off[k]}">${n}</button>`).join('')}</div><div class="soft sm">Switched off means fewer of those from now on. What you have stays.</div>
    ${l.length ? `<h3>Opened</h3>${l.filter(x => !(piece(x.id, S.main) || {}).tale).slice(0, SHOW).map(x => { const p = piece(x.id, S.main); return p ? row('newsopen', x.d + '.' + x.s, `${esc(p.x.slice(0, 64).replace(/[\s,.:]+\S*$/, ''))}…`, `${esc(p.sub)}, ${day(x.d)}`) : ''; }).join('')}` : ''}`);
  }

  // ---------- the paper ----------
  function showPaper(sun) {
    if (!issues(P.today(), news().from).includes(sun)) return; const p = make(sun), top = Math.max(1, ...p.days.map(x => x.v)); if (!readPaper(sun)) store.main({ ['seen.pp_' + sun]: 1 });
    sheet(`<div class="row sp paper-x"><span class="soft sm">Sunday paper</span><button class="icb" data-a="close" aria-label="Close">${I('x', 22)}</button></div><article class="paper"><header><h2>The Halfstep Times</h2><div class="pl"><span>No. ${p.no}</span><span>${niceDate(sun, true)}</span><span>Price: 1 walk</span></div></header>
    <h3 class="ph">${esc(p.head)}</h3><img src="${postcard(p.place)}" width="320" height="200" alt=""><span class="pc">Our picture: ${esc(p.town)}</span><p class="pb">${esc(p.lead)}</p>
    <div class="pg" role="img" aria-label="Steps on each day of the week">${p.days.map(x => `<span><em>${x.v ? n0(x.v) : '–'}</em><i style="height:${Math.round(x.v / top * 58) + 2}px"></i>${P.toDate(x.d).toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2)}</span>`).join('')}</div>
    <dl>${p.list.map(([k, t]) => `<div><dt>${esc(k)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
    ${p.gossip ? `<section><h4>Gossip of the week</h4><p>${esc(p.gossip.x)}</p></section>` : ''}${p.tale ? `<section><h4>The story so far</h4><p><b>${esc(p.tale.name)}</b>, chapter ${p.tale.n + 1}: <i>${esc(p.tale.x)}</i></p></section>` : ''}
    <section class="ad"><b>${esc(p.ads[0])}</b> ${esc(p.ads[1])}</section></article><button class="btn" data-a="paperpic" data-v="${sun}">Save as a picture</button>`); $('#sheet').scrollTop = 0;
  }
  /** The same paper, drawn on a canvas 1080 wide. It never leaves the device by itself. */
  async function picture(sun) {
    const p = make(sun), W = 1080, M = 64, ink = '#221C14', c = document.createElement('canvas'), x = c.getContext('2d'), serif = 'Georgia,"Noto Serif",serif', img = new Image(); img.src = postcard(p.place); try { await img.decode(); } catch (e) {}
    const draw = real => {
      let y = 0; const font = (s, b = '') => { x.font = `${b} ${s}px ${serif}`; }, rule = (h = 3) => { if (real) x.fillRect(M, y, W - 2 * M, h); y += h; };
      const lines = (t, w) => { const out = []; let l = ''; for (const a of String(t).split(/\s+/)) { if (l && x.measureText(l + ' ' + a).width > w) { out.push(l); l = a; } else l = l ? l + ' ' + a : a; } return l ? [...out, l] : out; };
      const put = (t, s, b = '', o = {}) => { font(s, b); for (const l of lines(t, o.w || W - 2 * M)) { y += s * 1.32; if (real) { x.textAlign = o.mid ? 'center' : 'left'; x.fillText(l, o.mid ? W / 2 : o.x || M, y - s * .3); } } };
      if (real) { x.fillStyle = '#F6EEDB'; x.fillRect(0, 0, W, c.height); x.fillStyle = ink; } y = 54; put('The Halfstep Times', 92, 'bold', { mid: 1 }); y += 14; rule(); y += 8; put(`No. ${p.no}   ·   ${niceDate(sun, true)}   ·   Price: 1 walk`, 30, '', { mid: 1 }); y += 10; rule(); y += 26;
      put(p.head, 70, 'bold', { mid: 1 }); y += 26; const h = (W - 2 * M) * .625; if (real && img.naturalWidth) x.drawImage(img, M, y, W - 2 * M, h); y += h + 8; put(`Our picture: ${p.town}`, 26, 'italic'); y += 14; put(p.lead, 38); y += 26;
      for (const [k, t] of p.list) { rule(2); y += 10; put(k.toUpperCase(), 27, 'bold'); put(t, 35); y += 16; }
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
    const sun = sunday(); if (sun && sun === P.today() && !readPaper(sun) && ls.get('paper.told') !== sun) { ls.set('paper.told', sun); cheer(['paper', 'star', 'Your Sunday paper is here', 'All about your week']); }
    write();
  }
  async function write() {
    const cfg = readCfg(ls.get('ai')); if (busy || !ready(cfg).length || navigator.onLine === false || document.hidden || ls.get('news.try') === P.today()) return;
    const need = low(S.main, new Set(all().map(x => x.id))), off = news().off || {}, kinds = ['t', 'k'].filter(k => need[k] && !off[k]); if (!kinds.length) return; busy = true; ls.set('news.try', P.today());
    try { for (const k of kinds) { const r = await ask(cfg, { ...newsPrompt(k, S.main), msgs: [{ role: 'user', text: newsPrompt(k, S.main).msg }], json: true, check: t => !!readNews(k, t, S.main) }, { save: c => { const n = readCfg(ls.get('ai')); ls.set('ai', JSON.stringify({ ...c, keys: n.keys, share: n.share, morning: n.morning })); } }), v = readNews(k, r.text, S.main); if (v && prof()) await store.main({ [`news.${k === 't' ? 'tales' : 'more'}.x${Date.now().toString(36)}`]: v }); } } catch (e) {} busy = false;
  }
  return { newsCard, tell, actions: {
    newsopen(b) { const [d, s] = b.dataset.v.split('.'); open(d, s); }, answer(b) { b.remove(); $('#news-a').hidden = false; }, talebook(b) { book(b.dataset.v); }, newsall: list, paper(b) { showPaper(b.dataset.v); },
    newskind(b) { const k = b.dataset.v, off = news().off || {}, on = Object.keys(KINDS).filter(x => !off[x]); if (!off[k] && on.length === 1) return toast('One kind has to stay on'); store.main({ ['news.off.' + k]: off[k] ? 0 : 1 }); b.setAttribute('aria-pressed', String(!!off[k])); },
    async paperpic(b) { b.disabled = true; try { const f = await picture(b.dataset.v); if (!f) throw 0; H.download(`halfstep-times-${b.dataset.v}.png`, f, 'image/png'); if (!window.HalfstepApp) toast('Picture saved'); } catch (e) { toast('The picture could not be made. Please try again.'); } b.disabled = false; } } };
};
