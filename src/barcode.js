// Scan a packet (Android app) or type its number (any browser). Found: choose how much, one tap to log.
// Not found: it waits in the food notebook, goes into the same AI prompt, and is known by its barcode after that.
import { cleanCode, productUrl, readProduct, firstAmount, portion, unit } from './packet.js';
export default H => {
  const { store, S, I, $, esc, n0, uid, ui, slot, SLOT, isToday, niceDate, save, toast, sheet, close, head, numIn, val, mine, entry, foodForm, readFood, noK, P, A } = H, app = window.HalfstepApp || null;
  let cur = null, turn = 0; const id = c => 'b' + c, note = c => (S.main.notes || {})[id(c)], meal = () => SLOT[slot()].toLowerCase();

  const typeSheet = msg => sheet(`${head('Packet barcode', msg || (app && app.scan ? '' : 'Camera scanning works in the Android app. Here, type the number under the bars.'))}<label class="f">Number under the bars<input class="in" id="pk-c" inputmode="numeric" maxlength="18" autocomplete="off" placeholder="Like 8901234567894" data-focus></label><div class="err" id="pk-e" role="alert"></div><button class="btn big" data-a="pkgo">Find it</button>`);
  async function look(code) {
    const own = mine().find(f => f.bc === code); cur = { code }; if (own) { cur = { code, own: own.id, n: own.n, per: own.per || null, diet: own.diet }; return own.per ? amount() : again(own); }
    const nt = note(code); if (nt) return sheet(`${head(esc(nt.x), 'This packet is waiting in My missing dishes.')}<div class="soft">Copy the prompt, ask any AI, and paste the answer back. After that a scan finds it at once.</div><button class="btn big" data-a="prompt">Copy prompt</button><button class="btn line" data-a="pkagain">Look it up again</button><button class="txt" data-a="pklabel">Type it from the label</button>`);
    return find(code);
  }
  async function find(code) {
    if (navigator.onLine === false) return unknown('You are offline, so I could not look it up.');
    const me = ++turn; sheet(`${head('Looking it up…', code)}<div class="soft">Asking the free product list, Open Food Facts.</div>`); let r = null, why = '';
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    try { const x = await fetch(productUrl(code), { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (x.ok) r = readProduct(await x.json()); else if (x.status !== 404) why = x.status === 429 ? 'The product list is busy. Try again in a minute, or save it now.' : 'The product list did not answer.'; } catch (e) { why = 'Could not reach the product list.'; } finally { clearTimeout(t); }
    if (me !== turn || !$('#sheet').open) return;   // closed while waiting
    if (!r || !r.per || !r.n) return unknown(why || (r && r.n ? 'It is listed, but without calories.' : 'This packet is not in the product list.'), r && r.n);
    cur = { code, ...r }; amount();
  }
  function amount() {
    const p = cur.per, u = unit(p), g = firstAmount(p), set = [...new Set([p.one, p.all <= 500 ? p.all : 0, 100])].filter(Boolean);
    sheet(`${head(esc(cur.n), `<span class="kc">${n0(p.k)} kcal in 100 ${u} on the list</span>`)}${numIn('pk-g', g, `How many ${u} did you have?`, 5)}<div class="chips" style="justify-content:center">${set.map(x => `<button class="chip" data-a="pkset" data-v="${x}">${x === p.all ? 'Whole pack, ' : x === p.one ? 'One serving, ' : ''}${x} ${u}</button>`).join('')}</div><div class="row sp kc"><span class="soft">With 10% added</span><b id="pk-k" style="font-size:20px"></b></div>
    ${cur.odd ? `<div class="note">${I('shield')}<div>The numbers on the list do not fit together, so I used the higher one. Please compare it with your pack.</div></div>` : ''}<div class="err" id="pk-e" role="alert"></div><button class="btn big" data-a="pkadd">Add to ${meal()}</button><button class="btn line" data-a="pklabel">Different on my pack? Type it</button><div class="soft sm">Numbers from <a href="https://world.openfoodfacts.org/product/${cur.code}" target="_blank" rel="noopener noreferrer" style="color:inherit">Open Food Facts</a>, typed in by volunteers.</div>`); calc();
  }
  const again = f => sheet(`${head(esc(f.n), `${esc(f.u)}<span class="kc">, ${n0(f.k)} kcal</span>`)}<button class="btn big" data-a="pkone">Add to ${meal()}</button><button class="btn line" data-a="editfood" data-id="${esc(f.id)}">Change its numbers</button>`);
  function calc() { const o = $('#pk-k'); if (o && cur && cur.per) { const g = val('pk-g'); o.textContent = g > 0 && g <= 5000 ? n0(portion(cur.per, Math.round(g)).k) + ' kcal' : ''; } }
  document.addEventListener('input', e => { if (e.target.id === 'pk-g') calc(); }); document.addEventListener('click', e => { if ($('#pk-g') && e.target.closest('[data-a=bump],[data-a=pkset]')) setTimeout(calc, 0); });
  function unknown(why, name) {
    cur = { code: cur.code, n: name || '' }; const when = (isToday() ? 'today' : niceDate(ui.date)) + '’s ' + meal();
    sheet(`${head('Save it for later', why)}<label class="f">What is it?<input class="in" id="pk-n" maxlength="150" value="${esc(cur.n)}" placeholder="Brand, name, and size on the pack" data-focus></label><label class="f">How much did you have?<input class="in" id="pk-q" maxlength="40" placeholder="Like 1 pack of 40 g, or 3 biscuits"></label><label class="row" style="min-height:44px"><input type="checkbox" class="tickbox" id="pk-m" checked><span class="grow">Add it to ${when} when I paste the numbers</span></label><div class="err" id="pk-e" role="alert"></div><button class="btn big" data-a="pklater">Save in My missing dishes</button><button class="btn line" data-a="pklabel">Type it from the label now</button><div class="soft sm">Later, open Food, All dishes, My missing dishes. Tap Copy prompt there and paste it in any AI.</div>`);
  }
  return {
    actions: {
      async pkscan() {
        if (!app || !app.scan) return typeSheet(); const r = await app.scan(); if (r.cancel) return; if (r.error) return typeSheet('The camera scanner is not ready yet. Google may still be downloading it. Type the number for now.');
        const c = cleanCode(r.code); if (!c) return typeSheet('That was not a food barcode. Scan again, or type the number.'); await look(c);
      },
      async pkgo() { const c = cleanCode($('#pk-c').value); if (!c) { $('#pk-e').textContent = 'That number does not add up. Check each digit.'; return; } await look(c); },
      async pkagain() { await find(cur.code); },
      pkset(b) { $('#pk-g').value = b.dataset.v; },
      pkadd() {
        const g = Math.round(val('pk-g')); if (!(g > 0 && g <= 5000)) { $('#pk-e').textContent = 'Please type how much you had.'; return; }
        const x = portion(cur.per, g), key = cur.own || id(cur.code), f = { n: cur.n, ...x, diet: cur.diet || 'v', bc: cur.code, per: cur.per }, fid = uid('f'), d = ui.date;
        store.main({ ['foods.' + key]: f, ...(note(cur.code) ? { ['notes.' + id(cur.code)]: H.DEL } : {}) }); save({ ['food.' + fid]: entry({ ...f, id: key, g: 'mine' }, 1, slot()) }, d); close(); toast(`${f.n} added`, 'Undo', () => save({ ['food.' + fid]: H.DEL }, d));
      },
      pkone() { close(); A.add({ dataset: { id: cur.own } }); },
      pklater() {
        const n = $('#pk-n').value.trim(), q = $('#pk-q').value.trim(); if (n.length < 3) { $('#pk-e').textContent = 'Please write what it is. An AI cannot tell from the number alone.'; return; }
        store.main({ ['notes.' + id(cur.code)]: { x: q ? n + ', I had ' + q : n, bc: cur.code, t: Date.now(), ...($('#pk-m').checked ? { d: ui.date, m: slot() } : {}) } }); close(); toast('Saved in My missing dishes');
      },
      pklabel() { const own = cur.own && mine().find(f => f.id === cur.own), n = $('#pk-n') ? $('#pk-n').value.trim() : cur.n || (note(cur.code) || {}).x || ''; sheet(foodForm(own ? { n: own.n, u: own.u, pic: own.pic, bc: own.bc } : { n: n.slice(0, 60), bc: cur.code }, 'From the label') + `<button class="btn big" data-a="pklabelok">Save and add to ${meal()}</button>`); },
      pklabelok() { const f = readFood(); if (!f) return; const key = cur.own || id(cur.code), o = { ...f, bc: cur.code, diet: cur.diet || 'v' }; store.main({ ['foods.' + key]: o, ...(note(cur.code) ? { ['notes.' + id(cur.code)]: H.DEL } : {}) }); save({ ['food.' + uid('f')]: entry({ ...o, id: key, g: 'mine' }, 1, slot()) }); close(); toast(f.n + ' added'); },
    },
  };
};
