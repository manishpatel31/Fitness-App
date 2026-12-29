// Springs (Motion), rolling digits (NumberFlow) and one drawing curve (Bezier Easing). The small plain JavaScript builds, no React.
// Nothing here runs when the phone asks for less motion, or while the app is in the background.
import { animate } from 'motion/mini'; import { spring as physics } from 'motion'; import bezier from 'bezier-easing'; import { canAnimate } from 'number-flow';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;
export const CURVE = [.45, .05, .2, 1], curve = bezier(...CURVE), css = c => `cubic-bezier(${c})`;
export const $$ = (q, e = document) => [...e.querySelectorAll(q)];
export const near = (e, by = 60) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight + by && r.bottom > -by; };

const live = new WeakMap();
/** Moves an element with a real spring, then leaves no style behind. o: visualDuration in seconds, bounce 0 to 1, velocity. */
export function spring(e, frames, o = {}) {
  if (!e) return null; const old = live.get(e); if (old) { live.delete(e); old.cancel(); for (const k in frames) e.style[k] = ''; } // Motion cannot take over from a move on something hidden
  if (calm() || !e.getClientRects().length) return null; const run = animate(e, frames, { type: physics, visualDuration: .3, bounce: .4, ...o }); live.set(e, run);
  run.then(() => { if (live.get(e) === run) { live.delete(e); for (const k in frames) e.style[k] = ''; } }); return run;
}

const text = e => [...e.childNodes].find(x => x.nodeType === 3 && x.data.trim());
/** The number an element shows, or NaN when it shows anything else. */
export const shown = e => { const n = e.querySelector('.nf span') ? text(e.querySelector('.nf span')) : text(e), t = n ? n.data.trim().replace(/,/g, '') : ''; return /^\d+(\.\d+)?$/.test(t) ? +t : NaN; };
/** Rolls the digits from a to b. The real text stays in the page the whole time, so screen readers and copying never see a half-way number. */
export function digits(e, a, b) {
  const now = e.querySelector('.nf number-flow'); if (now) { now.update(b); return; } // still rolling: it goes on to the newest number
  const n = text(e); if (!n || !canAnimate || a === b) return; const dec = (n.data.match(/\.(\d+)/) || ['', ''])[1].length, box = document.createElement('span'), real = document.createElement('span'), f = document.createElement('number-flow');
  box.className = 'nf'; f.setAttribute('aria-hidden', 'true'); f.locales = 'en-IN'; f.format = { minimumFractionDigits: dec, maximumFractionDigits: dec }; f.transformTiming = f.spinTiming = { duration: 650, easing: css(CURVE) }; f.opacityTiming = { duration: 300, easing: 'ease-out' };
  n.replaceWith(box); real.append(n); box.append(real, f); f.update(a); requestAnimationFrame(() => box.isConnected && f.update(b));
  let t = 0; const end = () => { if (box.parentNode) box.replaceWith(n); }, later = () => { clearTimeout(t); t = setTimeout(end, 1000); }, up = f.update.bind(f); f.update = v => { later(); up(v); }; later(); f.addEventListener('animationsfinish', end);
}

let eye = null, waiting = new Map();
export function forget() { if (eye) eye.disconnect(); eye = null; waiting = new Map(); }
/** Runs f when the element comes on screen, once. */
export function whenSeen(e, f) {
  if (near(e, -30)) return f(); if (!eye) eye = new IntersectionObserver(l => l.forEach(x => { const g = waiting.get(x.target); if (x.isIntersecting && g) { waiting.delete(x.target); eye.unobserve(x.target); g(); } }), { rootMargin: '0px 0px -40px' }); waiting.set(e, f); eye.observe(e);
}

/** Draws a chart line from left to right. The dot at the end rides on the tip of the line, on the same curve. */
export function drawLine(box, ms = 1000) {
  const lines = $$('.ink', box); if (calm() || !lines.length) return; const last = lines[lines.length - 1], dot = box.querySelector('.end'), o = { duration: ms, easing: css(CURVE), fill: 'backwards' }; lines.forEach(l => { l.style.strokeDashoffset = 1; }); if (dot) dot.style.opacity = 0;
  whenSeen(box, () => {
    if (!last.isConnected) return; lines.forEach(l => { l.style.strokeDashoffset = ''; l.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], o); }); $$('.under', box).forEach(u => u.animate([{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], o));
    if (!dot) return; dot.style.opacity = ''; const len = last.getTotalLength(), to = last.getPointAtLength(len), t0 = performance.now();
    const go = t => { if (!dot.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)); if (k === 1) return dot.removeAttribute('transform'); const p = last.getPointAtLength(len * curve(k)); dot.setAttribute('transform', `translate(${p.x - to.x} ${p.y - to.y})`); requestAnimationFrame(go); }; go(t0);
  });
}
