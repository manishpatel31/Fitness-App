// Liquid glass: the edge of the bottom bar bends what is behind it, blocks give a little under a finger, the switch pill slides,
// and a sheet can be pulled down. The bending needs a Chromium browser. Everywhere else it stays plain blurred glass.
import bezier from 'bezier-easing'; import { spring, calm, $$ } from './flow.js';

const lens = bezier(.6, 0, .9, .35), EDGE = 13;
let size = '', slow = false;
/** A picture that says, for each pixel of the bar, how far to look aside. Grey means straight through. */
function lensMap(w, h, r) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r, out = qx > 0 && qy > 0, deep = out ? r - Math.hypot(qx, qy) : r - Math.max(qx, qy), k = lens(Math.min(1, Math.max(0, 1 - deep / EDGE))), n = Math.hypot(qx, qy) || 1;
    const nx = out ? qx / n * Math.sign(px) : qx > qy ? Math.sign(px) : 0, ny = out ? qy / n * Math.sign(py) : qx > qy ? 0 : Math.sign(py), i = (y * w + x) * 4; d[i] = 128 - nx * k * 127; d[i + 1] = 128 - ny * k * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c.toDataURL();
}
const can = () => !slow && /Chrome\/\d/.test(navigator.userAgent) && !(navigator.deviceMemory && navigator.deviceMemory < 4) && !document.body.classList.contains('flat');
export function refract() {
  const nav = document.querySelector('.nav'), w = nav.offsetWidth, h = nav.offsetHeight, on = can() && innerWidth < 900 && w > 0; document.body.classList.toggle('lens', on); if (!on || size === w + 'x' + h) return; size = w + 'x' + h;
  let s = document.querySelector('#lens-svg'); if (!s) { s = document.createElement('div'); s.id = 'lens-svg'; document.body.appendChild(s); }
  s.innerHTML = `<svg width="0" height="0" aria-hidden="true"><filter id="lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="${lensMap(w, h, 28)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="2.200" result="b"/><feDisplacementMap in="b" in2="m" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
}
/** Watches the first scrolls. If the phone cannot keep up, the bending goes off and plain blur stays. */
function watch(ls) {
  if (ls.get('lens') === '0') { slow = true; return; } let n = 0, sum = 0, last = 0, busy = false;
  const step = t => { if (!busy || slow) return; if (last && t - last < 200) { n++; sum += t - last; } last = t; if (n >= 150) { const ms = sum / n; n = sum = 0; if (ms > 24) { slow = true; ls.set('lens', '0'); refract(); return; } } requestAnimationFrame(step); }; let off = 0;
  addEventListener('scroll', () => { clearTimeout(off); off = setTimeout(() => { busy = false; }, 140); if (!busy && document.body.classList.contains('lens')) { busy = true; last = 0; requestAnimationFrame(step); } }, { passive: true });
}

const at = {}, nameOf = s => s.getAttribute('aria-label') || (s.querySelector('[data-a]') || { dataset: {} }).dataset.a;
/** Where each choice pill is right now, so that a quick second tap goes on from there. */
export function holdSegs() { $$('.seg-on').forEach(p => { const s = p.parentNode, k = nameOf(s), a = p.getBoundingClientRect(); if (at[k] && a.width) at[k].x = a.left - s.getBoundingClientRect().left - s.clientLeft; }); }
/** The dark pill in a row of choices slides from the old choice to the new one. */
export function segs(root = document, still = false) {
  $$('.seg', root).forEach(s => {
    const b = s.querySelector('[aria-pressed=true]'), k = nameOf(s); let p = s.querySelector('.seg-on'); if (!b || !b.offsetWidth) { if (p) p.remove(); s.classList.remove('on'); return; }
    if (!p) { p = document.createElement('i'); p.className = 'seg-on'; s.prepend(p); s.classList.add('on'); } const now = { x: b.offsetLeft, w: b.offsetWidth, s: s.offsetWidth }, was = at[k]; Object.assign(p.style, { left: now.x + 'px', top: b.offsetTop + 'px', width: now.w + 'px', height: b.offsetHeight + 'px' }); at[k] = now;
    if (!still && was && was.s === now.s && Math.abs(was.x - now.x) > 1) spring(p, { transform: [`translateX(${was.x - now.x}px)`, 'translateX(0px)'] }, { visualDuration: .28, bounce: .28 });
  });
}

/** Blocks lean towards the finger and spring back. It waits a moment, so a scroll does not set it off. */
function press() {
  let e = null, t = 0; const up = () => { clearTimeout(t); if (!e) return; const x = e, was = x.style.transform; e = null; if (!was) return; x.style.transition = x.style.transform = ''; spring(x, { transform: [was, 'translate(0px,0px) scale(1,1)'] }, { visualDuration: .3, bounce: .55 }); };
  document.addEventListener('pointerdown', v => {
    up(); if (calm() || !v.target.closest) return; const b = v.target.closest('.tile,.hero,.nav'); if (!b || v.target.closest('.thali,input') || (innerWidth >= 900 && b.classList.contains('nav'))) return; e = b; const r = b.getBoundingClientRect(), x = (v.clientX - r.left) / r.width - .5, y = (v.clientY - r.top) / r.height - .5;
    t = setTimeout(() => { if (e !== b) return; b.style.transition = 'transform .16s ease-out'; b.style.transform = `translate(${(x * 7).toFixed(1)}px,${(y * 7).toFixed(1)}px) scale(${(1 + Math.abs(x) * .025 - .012).toFixed(3)},${(1 + Math.abs(y) * .025 - .012).toFixed(3)})`; }, 55);
  }, { passive: true }); ['pointerup', 'pointercancel', 'blur'].forEach(k => addEventListener(k, up, { passive: true }));
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', v => { const b = v.target.closest && v.target.closest('.tile,.hero'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', v.clientX - r.left + 'px'); b.style.setProperty('--my', v.clientY - r.top + 'px'); }, { passive: true });
}

/** On a PC one soft highlight follows the mouse down the menu, from wherever it is at that moment. */
function follow() {
  if (!matchMedia('(hover:hover)').matches) return; const nav = document.querySelector('#nav');
  nav.addEventListener('pointerover', e => {
    const b = e.target.closest('button'); if (!b || innerWidth < 900) return; let h = nav.querySelector('.hov'); if (!h) { h = document.createElement('i'); h.className = 'hov'; nav.appendChild(h); }
    const seen = h.classList.contains('in'), y = h.getBoundingClientRect().top; Object.assign(h.style, { left: b.offsetLeft + 'px', top: b.offsetTop + 'px', width: b.offsetWidth + 'px', height: b.offsetHeight + 'px' }); h.getAnimations().forEach(a => a.effect.target === h && a.animationName === undefined && a.transitionProperty === undefined && a.cancel()); h.style.transform = '';
    h.classList.add('in'); if (seen) spring(h, { transform: [`translateY(${y - h.getBoundingClientRect().top}px)`, 'translateY(0px)'] }, { visualDuration: .24, bounce: .15 });
  });
  nav.addEventListener('pointerleave', () => { const h = nav.querySelector('.hov'); if (h) h.classList.remove('in'); });
}

/** Pull a sheet down by its top to close it. A quick flick is enough. */
function pull(close) {
  const d = document.querySelector('#sheet'); let y0 = 0, g = null, y = 0, v = 0, t = 0;
  d.addEventListener('pointerdown', e => { const h = e.target.closest('.grab,.sheet>.row:first-of-type'); if (!h || e.target.closest('button,input') || innerWidth >= 900) return; g = h; y0 = e.clientY; y = v = 0; t = e.timeStamp; h.setPointerCapture(e.pointerId); d.style.transition = 'none'; });
  d.addEventListener('pointermove', e => { if (!g) return; const n = e.clientY - y0, dt = Math.max(1, e.timeStamp - t); v = v * .4 + (n - y) / dt * 600; y = n; t = e.timeStamp; d.style.transform = `translateY(${n > 0 ? n : n * .12}px)`; });
  const end = e => { if (!g) return; g = null; const stop = e.timeStamp - t > 90; if (stop) v = 0; const was = d.style.transform; d.getBoundingClientRect(); d.style.transition = ''; if (e.type === 'pointerup' && y > 24 && (y > 130 || v > 550)) { close(); d.style.transform = ''; } else { d.style.transform = ''; if (was) spring(d, { transform: [was, 'translateY(0px)'] }, { bounce: .3 }); } };
  d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
}
export function startLiquid(ls, close) { watch(ls); press(); follow(); pull(close); let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { segs(document, true); refract(); }, 120); }); }
