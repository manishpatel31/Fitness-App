// "What fits today": a shared picture of a menu or a food order (Android app), or dish names typed by hand, becomes a list to log from.
// The words are turned into dishes in menu.js. The picture is read on the phone and stays there. With calorie numbers hidden there is no verdict either.
import { readMenu, dishKey, firstQty, fits, bestOf, asOut, listed, MORE } from './menu.js'; import { foodPic, picOf, pic } from './pics.js'; import { PIECE } from './foods.js';

export default H => {
  const { P, S, DEL, I, $, esc, n0, qty, uid, noK, targetFor, diet, nowSlot, SLOT, save, store, sheet, close, head, entry, foodById, allFoods, search, numIn, val } = H, app = window.HalfstepApp || null;
  const canRead = () => !!(app && app.pickReport); let cur = null, fix = null, only = false;
  const find = id => listed(id) || foodById(id), day = () => S.days[cur.d] || {}, step = f => PIECE.test(f.u) && !/plate/.test(f.u) ? 1 : .5;
  const left = () => { const t = targetFor(cur.d); return { day: t.kcal, left: t.kcal - P.totals(day()).k }; };
  /** What the user said about a dish before: { f: which dish, k, u: its size }. */
  const mended = (k, f) => k && k.k ? { ...f, k: k.k, u: k.u || f.u, p: Math.round(f.p * Math.min(3, k.k / (f.k || k.k)) * 10) / 10, oil: false } : f.g === 'mine' ? f : asOut(f);
  function build(o) {
    const known = S.main.menu || {};
    return o.list.map(x => { const k = known[x.key], f = k && k.f && find(k.f); return { ...x, f: f ? mended(k, f) : x.f, mine: !!f }; });
  }
  function start(r) {
    const list = readMenu(r, { own: H.mine(), known: S.main.menu || {}, find, veg: diet() === 'v' }); if (!list.list.some(x => x.f) && list.list.length < 2) return false;
    cur = { words: r, list: build(list), order: list.order, d: P.today(), m: nowSlot(), on: {}, note: null }; only = false; paint(true); return true;
  }
  H.menuFrom = start;
  const many = x => x.q || firstQty(x.f), k1 = x => x.f.k * many(x), logged = x => { const id = cur.on[x.key]; return id && (day().food || {})[id] ? id : null; };
  const TAG = { yes: ['g', 'Fits today'], half: ['y', 'Half fits'], big: ['n', 'A big one today'] };
  function row(x, L) {
    const f = x.f, id = logged(x), q1 = many(x), v = noK() ? '' : fits(k1(x), L.left, L.day), tag = v && !(cur.order && v === 'yes'), same = f.n.toLowerCase() === x.n.toLowerCase(), of = q1 > 1 ? `${q1} × ${f.u}` : f.u;
    const foot = `${same ? '' : `${x.mine ? 'You said: ' : x.sure ? '' : 'Looks like: '}${esc(f.n)}. `}${esc(of)}<span class="kc">, ${n0(k1(x))} kcal</span>`;
    return `<div class="mn-row${id ? ' on' : ''}">${foodPic(f, 46)}<button class="mn-what" data-a="mnfix" data-k="${esc(x.key)}" aria-label="${esc(x.n)}: change the dish or its size"><b>${esc(x.n)}</b><span class="soft sm">${foot}</span><span class="mn-tags">${id || !tag ? '' : `<i class="mn-tag ${TAG[v][0]}">${TAG[v][1]}</i>`}<i class="mn-ed">${I('edit', 13)}Change</i></span></button>
    ${id ? `<div class="step"><button data-a="mnless" data-k="${esc(x.key)}" aria-label="Less ${esc(x.n)}">${I('minus', 18)}</button><b class="q">${qty(day().food[id].q)}</b><button data-a="mnmore" data-k="${esc(x.key)}" aria-label="More ${esc(x.n)}">${I('plus', 18)}</button></div>`
        : `<span class="mn-add">${v === 'half' || v === 'big' ? `<button class="mn-half" data-a="mnadd" data-h="1" data-k="${esc(x.key)}" aria-label="Log half of ${esc(x.n)}">½</button>` : ''}<button class="plus" data-a="mnadd" data-k="${esc(x.key)}" aria-label="Log ${esc(x.n)}">${I('plus', 20, 2.4)}</button></span>`}</div>`;
  }
  function body() {
    const L = noK() ? {} : left(), ok = cur.list.filter(x => x.f), odd = cur.list.filter(x => !x.f), fit = noK() ? [] : ok.filter(x => logged(x) || fits(k1(x), L.left, L.day) === 'yes'), best = noK() || cur.order ? null : bestOf(ok.filter(x => !logged(x)), L.left, L.day), show = only && fit.length ? fit : ok, open = ok.filter(x => !logged(x)), sum = open.reduce((a, x) => a + x.f.k * many(x), 0), had = ok.filter(logged).reduce((a, x) => a + P.kcalOf(day().food[cur.on[x.key]]), 0);
    return `${noK() ? '' : `<div class="mn-left"><span class="num">${n0(Math.max(0, L.left))}</span><span>kcal left today${L.left < 0 ? '. The plan for today is used up, so a small plate is plenty' : ''}${had ? `<br><b>${n0(had)} kcal logged from this picture</b>` : ''}</span></div>`}
    <div class="seg">${P.MEALS.map(m => `<button data-a="mnslot" data-v="${m}" aria-pressed="${m === cur.m}">${SLOT[m]}</button>`).join('')}</div>
    ${cur.order && open.length ? `<button class="btn big" data-a="mnall"><span>I ate all of this<span class="kc">, ${n0(sum)} kcal</span></span></button>${noK() ? '' : `<div class="soft sm mn-sum">${sum <= L.left ? 'All of it fits today.' : sum / 2 <= L.left ? 'All of it is more than what is left today, but half of it fits. The rest makes a good meal tomorrow.' : 'All of it is much for what is left today. Take what you like most, and keep the rest for tomorrow.'}</div>`}` : ''}
    ${cur.note ? `<div class="mn-best mn-ok" role="status">${I('check', 20)}<span class="grow">${esc(cur.note.t)}</span>${cur.note.undo ? '<button class="btn line" data-a="mnundo">Undo</button>' : ''}</div>` : ''}
    ${best ? `<div class="mn-best">${pic(picOf(best.f), 40)}<span class="grow"><b>${esc(best.n)}</b> fills you well: ${n0(best.f.p * many(best))} g protein</span></div>` : ''}
    ${!noK() && fit.length && fit.length < ok.length ? `<div class="chips"><button class="chip" data-a="mnonly" data-v="" aria-pressed="${!only}">All ${ok.length}</button><button class="chip" data-a="mnonly" data-v="1" aria-pressed="${only}">Fits today ${fit.length}</button></div>` : ''}
    <div>${show.map(x => row(x, L)).join('')}</div>
    ${odd.length ? `<div class="col" style="gap:0"><h3 class="mn-h">Not sure what these are</h3>${odd.map(x => `<div class="mn-row">${pic('plate', 40)}<span class="grow"><b>${esc(x.n)}</b></span><button class="btn tint" data-a="mnfix" data-k="${esc(x.key)}">Tell me</button></div>`).join('')}</div>` : ''}
    <div class="soft sm">Sizes and calories are estimates with 10% extra. Something wrong? Tap the dish and correct it once: Halfstep remembers it.${cur.words.typed ? '' : ' The picture stays on this phone.'}</div>`;
  }
  let top = 0; const paint = (first, keep) => { if (!cur) return; const n = cur.list.filter(x => x.f).length, el = !first && $('#mn'); if (el) el.innerHTML = body(); else if (first) sheet(`${head(cur.order ? 'Your order' : 'What fits today?', `${n} ${n === 1 ? 'dish' : 'dishes'} found`)}<div id="mn">${body()}</div>`).scrollTop = keep ? top : 0; };
  const at = b => cur.list.find(x => x.key === b.dataset.k), nameOf = x => ({ ...x.f, n: x.f.g === 'mine' || x.f.n.toLowerCase() === x.n.toLowerCase() ? x.f.n : x.n });
  const put = (x, q, n = 0) => { const id = uid('f'); cur.on[x.key] = id; return ['food.' + id, { ...entry(nameOf(x), q, cur.m, day()), t: Date.now() + n }]; };
  const change = (x, by) => { const id = logged(x), f = id && day().food[id]; if (!f) return; const q = Math.min(50, f.q + by); save({ ['food.' + id]: q > 0 ? { ...f, q } : DEL }, cur.d); if (q <= 0) delete cur.on[x.key]; cur.note = null; paint(); };

  // ---------- correct a dish once ----------
  function fixSheet(x) {
    fix = { x, f: x.f, q: '' }; top = $('#sheet').scrollTop;
    sheet(`${head(esc(x.n), 'What is it, and how big is one portion?')}<div id="mn-pick"></div><label class="find">${I('search')}<input id="mn-q" type="search" autocomplete="off" placeholder="Another dish: type its name" aria-label="Find another dish"></label><div id="mn-hits"></div>
    <label class="f">One portion<input class="in" id="mn-u" maxlength="40" value="${esc(x.f ? x.f.u : '1 plate')}"></label><div class="kc"><div class="soft sm" style="text-align:center;margin-bottom:6px">Calories in one portion</div>${numIn('mn-k', x.f ? x.f.k : 300, 'kcal, already with the 10% extra', 10)}</div><div class="err" id="mn-e" role="alert"></div>
    <button class="btn big" data-a="mnsave">Save and remember</button>${x.mine ? `<button class="btn line" data-a="mnforget">Forget my correction</button>` : ''}<button class="btn line" data-a="mnback">Back to the list</button>`);
    $('#sheet').scrollTop = 0; pick(); $('#mn-q').addEventListener('input', e => hits(e.target.value));
  }
  const pick = () => { $('#mn-pick').innerHTML = fix.f ? `<div class="row">${foodPic(fix.f, 52)}<div class="col grow"><b>${esc(fix.f.n)}</b><span class="soft sm">Halfstep counts it as this dish</span></div></div>` : `<div class="note">${I('info', 20)}<div>Halfstep does not know this dish. Choose one that is close, or just set the calories below.</div></div>`; };
  const hits = t => { const l = t.trim() ? search(t, [...allFoods(), ...MORE], diet()).slice(0, 6) : []; $('#mn-hits').innerHTML = l.map(f => { const o = asOut(f); return `<button class="mn-hit" data-a="mnpick" data-id="${esc(f.id)}">${foodPic(f, 38)}<span class="grow"><b>${esc(f.n)}</b><span class="soft sm">${esc(f.u)}<span class="kc">, ${n0(o.k)} kcal</span></span></span></button>`; }).join('') || (t.trim() ? '<div class="soft sm">Nothing with that name. Set the calories below instead.</div>' : ''); };
  const keep = (key, v) => store.main({ ['menu.' + key]: v });

  const typeIt = () => sheet(`${head('What fits today?', canRead() ? 'Or type the dishes yourself' : 'Type or paste the names of the dishes')}${canRead() ? `<button class="btn big" data-a="mnpic">${I('image', 20)}Choose a picture</button><div class="soft sm">A screenshot of a menu or an order, or a photo of a printed menu. English words work best. From another app: press Share, then Halfstep.</div>` : `<div class="soft sm">In the Android app you can share a picture of a menu or an order with Halfstep, and it reads the names itself. Here, one dish in each line does the same.</div>`}<textarea class="in" id="mn-t" maxlength="3000" placeholder="Paneer butter masala&#10;2 x Butter naan&#10;Sweet lassi" aria-label="Dishes, one in each line"></textarea><div class="err" id="mn-e" role="alert"></div><button class="btn${canRead() ? ' tint' : ' big'}" data-a="mnread">See what fits</button>`);
  /** Typed lines take the same way as a picture: every line is a line of words. */
  const lines = t => ({ typed: 1, w: 1000, h: 1000, words: t.split('\n').map((l, i) => [l.trim().replace(/^[a-z]/, c => c.toUpperCase()).replace(/^(\d+\s*[xX×*]?\s*)([a-z])/, (_, a, c) => (/[xX×*]/.test(a) ? a : a.trim() + ' x ') + c.toUpperCase()), 10, i * 40, 600, 20, i]).filter(w => w[0]) });

  H.menuText = t => start(lines(t));
  return {
    /** On the Food tab, next to the search. */
    foodTop: () => `<button class="btn line full mn-btn" data-a="mnopen">${I('image', 18)}Menu or order: what fits today?</button>`,
    actions: {
      mnopen: typeIt, mnpic() { close(); app.pickReport(); },
      mnread() { const t = $('#mn-t').value; if (!t.trim()) { $('#mn-e').textContent = 'Please type at least one dish.'; return; } if (!start(lines(t))) $('#mn-e').textContent = 'No dish was found in these words. Try simple names, like “veg biryani”.'; },
      mnslot(b) { const m = b.dataset.v, f = {}; Object.values(cur.on).forEach(id => { const x = (day().food || {})[id]; if (x) f['food.' + id] = { ...x, m }; }); cur.m = m; cur.note = null; if (Object.keys(f).length) save(f, cur.d); paint(); },
      mnonly(b) { only = !!b.dataset.v; paint(); },
      mnadd(b) { const x = at(b); if (!x || logged(x)) return; const q = many(x); save(Object.fromEntries([put(x, b.dataset.h ? Math.max(step(x.f), q / 2) : q)]), cur.d); cur.note = null; paint(); },
      mnall() { const l = cur.list.filter(x => x.f && !logged(x)), f = Object.fromEntries(l.map((x, i) => put(x, many(x), i))), on = { ...cur.on }, d = cur.d; save(f, d); cur.note = { t: `${l.length} ${l.length === 1 ? 'dish' : 'dishes'} added to ${SLOT[cur.m].toLowerCase()}`, undo() { save(Object.fromEntries(Object.keys(f).map(k => [k, DEL])), d); l.forEach(x => { if (cur.on[x.key] === on[x.key]) delete cur.on[x.key]; }); } }; paint(); },
      mnundo() { const u = cur.note && cur.note.undo; cur.note = null; if (u) u(); paint(); },
      mnmore(b) { const x = at(b); change(x, step(x.f)); }, mnless(b) { const x = at(b); change(x, -step(x.f)); },
      mnfix(b) { const x = at(b); if (x) fixSheet(x); }, mnback() { paint(true, true); },
      mnpick(b) { const f = find(b.dataset.id); if (!f) return; fix.f = asOut(f); pick(); $('#mn-u').value = fix.f.u; $('#mn-k').value = fix.f.k; $('#mn-q').value = ''; hits(''); $('#sheet').scrollTop = 0; },
      mnsave() {
        const k = Math.round(val('mn-k')), u = $('#mn-u').value.trim().slice(0, 40) || '1 portion', x = fix.x; if (!(k >= 0 && k <= 3000)) { $('#mn-e').textContent = 'Please type calories from 0 to 3,000.'; return; }
        let f = fix.f; if (!f) { const id = uid('m'); f = { n: x.n, u, k, p: 0 }; store.main({ ['foods.' + id]: f }); f = { ...f, id, g: 'mine' }; }
        const base = asOut(find(f.id) || f), size = base.k !== k || base.u !== u; keep(x.key, { f: f.id, t: Date.now(), ...(size ? { k, u } : { k: null, u: null }) });
        x.mine = true; x.f = mended(size ? { k, u } : null, find(f.id) || f); const id = logged(x); if (id) { const o = day().food[id]; save({ ['food.' + id]: { ...entry(nameOf(x), o.q, o.m, day()), t: o.t } }, cur.d); }
        cur.note = { t: 'Saved. Halfstep will know it next time.' }; paint(true, true);
      },
      mnforget() { const x = fix.x; keep(x.key, DEL); const r = readMenu(cur.words, { own: H.mine(), known: {}, find, veg: diet() === 'v' }).list.find(y => y.key === x.key); if (r) { x.f = r.f; x.sure = r.sure; } x.mine = false; paint(true, true); },
    },
  };
};
