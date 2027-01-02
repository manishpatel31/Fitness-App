// The plus in the middle of the menu: one line of words, or one tap. Everything that can be added starts here.
import { search } from './foods.js'; import { MORE } from './menu.js';
export default H => {
  const { P, S, I, $, esc, n0, ui, sheet, head, close, slot, SLOT, noK, niceDate, isToday, usuals, allFoods, diet, goals, waterByDoctor, feel, part, day, A, foodPic, pic } = H;
  let added = 0;
  const waterText = () => { const w = day().water || 0; return waterByDoctor() ? `${w} glasses` : `${w} of ${goals().water}`; };
  /** What the typed words mean: a sentence becomes a list, one name becomes a search. */
  function found(q) {
    if (!q.trim()) return ''; const line = part('sayCard', q, 'p'); if (line) return line;
    const l = search(q.trim(), [...allFoods(), ...MORE], diet()).slice(0, 6); ui.q = q.trim();
    return `<div class="pq-l">${l.map(f => `<div class="item">${foodPic(f, 42)}<div class="col grow"><b>${esc(f.n)}</b><span class="soft sm">${esc(f.u)}<span class="kc">, ${n0(f.k)} kcal</span></span></div><button class="plus" data-a="pqadd" data-id="${esc(f.id)}" aria-label="Add ${esc(f.n)}">${I('plus', 20, 2.4)}</button></div>`).join('')}<div class="item wrap"><span class="grow soft">${l.length ? 'Not the one?' : `No dish called “${esc(q.trim())}” yet.`}</span><button class="btn line" data-a="newfood">Add it myself</button>${part('searchFoot', q)}</div></div>`;
  }
  function open() {
    added = 0; ui.q = ''; const m = slot(), u = usuals(m, 1)[0], one = (a, ic, t, s, x = '') => `<button class="pq-b" data-a="${a}"${x}>${ic}<b>${t}</b><span class="soft sm">${s}</span></button>`, i = (n, hue = '') => `<span class="ic ${hue}">${I(n, 22)}</span>`;
    const todo = [
      u ? one('pqusual', `<span class="pile">${u.items.slice(0, 2).map(x => foodPic({ ...x, fid: x.id }, 38)).join('')}</span>`, `Usual ${m === 's' ? 'snack' : SLOT[m].toLowerCase()}`, 'One tap', ` data-id="${esc(u.id)}" data-m="${m}"`) : one('food', i('food'), SLOT[m], 'Choose dishes', ` data-v="${m}"`),
      one('pqwater', i('water', 't-water'), 'Water', `<span id="pq-w">${waterText()}</span>`), one('walk', i('steps', 't-steps'), 'Walk', 'Minutes'), noK() ? '' : one('weight', i('scale', 't-kilo'), 'Weight', 'Today'),
      one('pkscan', i('barcode'), 'Packet', 'Scan it'), one('mnopen', i('image'), 'Menu', 'Photo or order'), one('pqwork', i('work', 't-move'), 'Workout', 'Start'), one('pqrep', i('body'), 'Report', noK() ? 'Lab' : 'Scale or lab')].filter(Boolean);
    sheet(`${head('Add', isToday() ? 'Write it in one line, or tap.' : 'For ' + niceDate(ui.date, true))}<label class="find">${I('edit', 19)}<input id="pq" autocomplete="off" enterkeyhint="go" maxlength="300" placeholder="2 roti, 1 dal, 3 glass pani" aria-label="Write what you had or did" data-focus>${H.listen ? `<button class="icb pq-m" data-a="pqmic" aria-label="Say it">${I('mic', 21)}</button>` : ''}</label><div id="pq-r"></div><div class="pq-g" id="pq-g">${todo.join('')}</div>`);
  }
  document.addEventListener('input', e => { if (e.target.id !== 'pq') return; const h = found(e.target.value), g = $('#pq-g'); $('#pq-r').innerHTML = h; g.hidden = !!h; });
  /** Opens with words that came from somewhere else: the microphone, or the share menu of another app. */
  const put = q => { const i = $('#pq'); if (i && q) { i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); } };
  H.plus = q => { open(); put(q); };
  return { actions: {
    plus: () => open(), async pqmic() { put(await H.listen('2 roti, 1 dal, 3 glass pani')); },
    pqadd(b) { A.add({ dataset: { id: b.dataset.id } }); added++; b.innerHTML = I('check', 20, 2.6); b.classList.add('did'); setTimeout(() => { if (b.isConnected) { b.innerHTML = I('plus', 20, 2.4); b.classList.remove('did'); } }, 1100); },
    pqusual(b) { close(); A.usual({ dataset: b.dataset }); },
    pqwater() { A.water(); feel('water'); const w = $('#pq-w'); if (w) w.textContent = waterText(); },
    pqwork() { close(); ui.tab = 'work'; ui.slot = null; H.render(); },
    pqrep() { if (noK()) return A.lbadd(); sheet(`${head('Which report?')}<button class="btn big" data-a="bdadd">Smart scale report</button><button class="btn line big" data-a="lbadd">Lab test report</button>`); },
  } };
};
