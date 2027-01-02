// Drag to reorder, the way dnd kit does it: a handle picks the row up at once, the others make room, the page scrolls near its
// edges, and the arrow keys do the same job. Rows sit in [data-sort], each row has data-id and a .grip.
import { calm } from './flow.js';
const rows = b => [...b.children].filter(e => e.dataset.id);
/** done(ids, id): the new order. tell(text): spoken by a screen reader. */
export function sorter({ done, tell, feel }) {
  let d = null;
  const place = () => {
    const y = d.y - d.y0 + scrollY - d.s0; d.el.style.transform = `translateY(${y}px) scale(1.02)`; const c = d.r[d.from].mid + y; let to = 0; d.r.forEach((r, i) => { if (i !== d.from && c + (i < d.from ? -1 : 1) * d.h / 2 > r.mid) to++; });
    if (to === d.to) return; d.to = to; feel('tick'); d.list.forEach((e, i) => { if (i === d.from) return; const s = i > d.from && i <= to ? -d.h : i < d.from && i >= to ? d.h : 0; e.style.transform = s ? `translateY(${s}px)` : ''; });
  };
  const edge = () => { if (!d) return; if (!d.el.isConnected) { d = null; return; } const v = d.y < 110 ? -Math.min(12, (110 - d.y) / 6) : d.y > innerHeight - 140 ? Math.min(12, (d.y - innerHeight + 140) / 6) : 0; if (v && d.moved) { scrollBy(0, v); place(); } d.raf = requestAnimationFrame(edge); };
  const clean = x => { cancelAnimationFrame(x.raf); x.box.classList.remove('sorting'); x.list.forEach(e => { e.style.transform = e.style.transition = ''; e.classList.remove('lift'); }); };
  function drop(keep) {
    const x = d; if (!x) return; d = null; cancelAnimationFrame(x.raf); const go = keep && x.to !== x.from; let off = 0; if (go) for (let i = Math.min(x.from, x.to); i <= Math.max(x.from, x.to); i++) if (i !== x.from) off += (x.to > x.from ? 1 : -1) * x.r[i].h;
    if (!go) x.list.forEach(e => { if (e !== x.el) e.style.transform = ''; }); x.el.style.transition = calm() ? 'none' : 'transform .2s var(--ease)'; x.el.style.transform = `translateY(${off}px)`;
    setTimeout(() => { const ids = x.list.map(e => e.dataset.id); clean(x); if (go) { feel('done'); ids.splice(x.to, 0, ids.splice(x.from, 1)[0]); done(ids, x.el.dataset.id); } }, calm() ? 0 : 210);
  }
  document.addEventListener('pointerdown', e => {
    const g = e.target.closest && e.target.closest('.grip'); if (!g || d || e.button) return; const el = g.closest('[data-id]'), box = el.parentNode, list = rows(box); if (!box.dataset.sort) return; e.preventDefault(); g.focus({ preventScroll: true }); g.setPointerCapture(e.pointerId);
    const r = list.map(x => { const q = x.getBoundingClientRect(); return { h: q.height, mid: q.top + q.height / 2 }; }), from = list.indexOf(el); d = { el, box, list, r, from, to: from, h: r[from].h, y0: e.clientY, y: e.clientY, s0: scrollY }; box.classList.add('sorting', 'turning'); el.classList.add('lift'); feel('flip'); edge();
  });
  document.addEventListener('pointermove', e => { if (d) { d.y = e.clientY; d.moved = true; place(); } }); document.addEventListener('pointerup', () => drop(true)); document.addEventListener('pointercancel', () => drop(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && d) { e.preventDefault(); return drop(false); } const g = e.target.closest && e.target.closest('.grip'), by = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!g || !by) return; e.preventDefault(); const el = g.closest('[data-id]'), ids = rows(el.parentNode).map(x => x.dataset.id), i = ids.indexOf(el.dataset.id), to = i + by; if (to < 0 || to >= ids.length) return tell(by < 0 ? 'Already first' : 'Already last');
    ids.splice(to, 0, ids.splice(i, 1)[0]); feel('tick'); done(ids, el.dataset.id, true); tell(`Moved to place ${to + 1} of ${ids.length}`);
  });
}
