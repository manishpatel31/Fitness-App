// Draws a page again by changing only what is different. Writing the whole page anew after every tap made the phone paint every
// picture, shadow and chart again. Here the last drawing is kept as a silent copy, the new one is compared with it, and only the
// real differences reach the page. If the page was changed by other code in the same place, the whole page is written anew.
const TIME = /--t:-[\d.]+s/g, live = new WeakMap(); let last = null;
const parse = html => { const t = document.createElement('template'); t.innerHTML = html.replace(TIME, '--t:0s'); return t.content; };
/** Remembers which node on the page belongs to which node of the copy. */
const link = (t, l) => { live.set(t, l); for (let a = t.firstChild, b = l.firstChild; a; a = a.nextSibling, b = b.nextSibling) link(a, b); };
/** Loops start at the same point of the clock, so a new picture joins in where the old one was. */
const clock = l => { if (l.nodeType !== 1) return l; const v = `-${(performance.now() / 1000 % 3600).toFixed(2)}s`; [l, ...l.querySelectorAll('[style*="--t:"]')].forEach(e => { if (e.style && e.style.getPropertyValue('--t')) e.style.setProperty('--t', v); }); return l; };
const make = t => { const l = document.importNode(t, true); link(t, l); return clock(l); };
const on = t => { const l = live.get(t); if (!l || !l.isConnected) throw 0; return l; };

function attrs(a, b, l) {
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) l.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) {
    if (a.getAttribute(name) === value) continue;
    if (name === 'class') { const o = new Set(a.classList), n = new Set(b.classList); o.forEach(c => n.has(c) || l.classList.remove(c)); n.forEach(c => o.has(c) || l.classList.add(c)); }
    else if (name === 'style') { const t = l.style.getPropertyValue('--t'); l.setAttribute(name, value); if (t) l.style.setProperty('--t', t); }
    else l.setAttribute(name, value);
  }
}
function kids(a, b, l) {
  const o = [...a.childNodes], n = [...b.childNodes], keep = (x, y) => { live.get(x) || on(x); b.replaceChild(x, y); return x; }; let i = 0, p = o.length, q = n.length;
  while (i < p && i < q && o[i].isEqualNode(n[i])) { n[i] = keep(o[i], n[i]); i++; }
  while (p > i && q > i && o[p - 1].isEqualNode(n[q - 1])) { p--; q--; n[q] = keep(o[p], n[q]); }
  for (; i < p && i < q; i++) { const x = o[i], y = n[i], at = on(x); if (x.nodeName !== y.nodeName) { at.replaceWith(make(y)); continue; } live.set(y, at); if (x.nodeType === 1) { attrs(x, y, at); kids(x, y, at); } else if (x.data !== y.data) at.data = y.data; }
  for (let k = i; k < p; k++) on(o[k]).remove();
  if (i < q) { const next = n[q] ? on(n[q]) : null; if (next && next.parentNode !== l) throw 0; const f = document.createDocumentFragment(); for (let k = i; k < q; k++) f.appendChild(make(n[k])); l.insertBefore(f, next); }
}
/** Shows html in the box. same: it is the same page as last time. Returns true when only the differences were changed. */
export function paint(box, html, same) {
  const t = parse(html);
  if (same && last && last.box === box) try {
    kids(last.t, t, box); last = { box, t }; const a = document.activeElement;
    box.querySelectorAll('input,textarea').forEach(e => { if (e !== a && e.type !== 'checkbox' && e.value !== e.defaultValue) e.value = e.defaultValue; }); return true;
  } catch (e) { if (e !== 0) console.warn('page written anew', e); }
  const c = parse(html), f = document.importNode(c, true); link(c, f); [...f.children].forEach(clock); box.replaceChildren(f); last = { box, t: c }; return false;
}
