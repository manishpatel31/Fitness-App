// Movement between two drawings of the page. The page is drawn again after every change, so the last values are kept here
// and the new ones are animated from them. Nothing here changes data. All of it is off when the phone asks for less motion.
import { spring, digits, shown, near, forget, whenSeen, calm, $$ } from './flow.js'; import { segs, holdSegs, refract, startLiquid } from './liquid.js';
const last = {}, seenAt = {}, EASE = 'cubic-bezier(.2,.8,.2,1)';
const from = (e, a, ms = 700, ease = EASE) => { try { return e.animate(a, { duration: ms, easing: ease }); } catch (x) {} };
/** Springs one thing up and lets it settle. */
export const bounce = (e, by = 1.12) => spring(e, { transform: [`scale(${by})`, 'scale(1)'] }, { bounce: .55 });
export const wobble = e => e && !calm() && from(e, [{ transform: 'none' }, { transform: 'rotate(-13deg) scale(1.16)' }, { transform: 'rotate(10deg) scale(1.1)' }, { transform: 'rotate(-6deg) scale(1.05)' }, { transform: 'rotate(3deg)' }, { transform: 'none' }], 700, 'ease-out');
/** After a tap the page may be drawn again. This finds the same button in the new page and lets it spring. */
let draws = 0;
export function again(b) { if (calm() || !b.closest('#view')) return; const was = draws, q = '[data-a="' + b.dataset.a + '"]' + ['v', 'id', 'm'].map(k => b.dataset[k] ? `[data-${k}="${CSS.escape(b.dataset[k])}"]` : '').join(''); requestAnimationFrame(() => requestAnimationFrame(() => { if (b.closest('.nav') || (b.isConnected && draws === was)) return; const n = b.isConnected ? b : document.querySelector('#view ' + q); if (n && n.offsetParent) { spring(n, { transform: ['scale(.88)', 'scale(1)'] }, { visualDuration: .26, bounce: .5 }); if (/^(add|usual)$/.test(b.dataset.a)) tick(n); } })); }
/** The plus turns into a tick for a moment, so you see that it was added. */
function tick(b) { const p = b.classList.contains('plus') ? b : b.querySelector('.plus'); if (!p) return; const was = p.innerHTML; p.innerHTML = '<svg class="drawn" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; setTimeout(() => { p.innerHTML = was; spring(p, { transform: ['scale(.8)', 'scale(1)'] }); }, 900); }
/** Pull past the top or the bottom and the page stretches like rubber. */
function rubber(snap) {
  const v = document.querySelector('#view'), w = document.querySelector('#vale'); let y0 = 0, on = 0, p = 0;
  document.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; on = 0; p = 0; if (calm() || e.touches.length > 1 || !e.target.closest('#view') || e.target.closest('.thali,.grip,input[type=range],.chart,textarea')) return; on = scrollY <= 0 ? 1 : 0; if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) on = on ? 2 : -1; }, { passive: true });
  document.addEventListener('touchmove', e => { if (!on) return; const d = e.touches[0].clientY - y0, s = on === 2 ? Math.sign(d) : on; if (d * s < 8) { if (p) { p = 0; v.style.transform = w.style.transform = ''; } return; } p = (1 - 1 / (Math.abs(d) / innerHeight * .9 + 1)) * .16; v.style.transformOrigin = s > 0 ? '50% 0' : '50% 100%'; v.style.transform = `scale(${1 - p * .12},${1 + p})`; if (s > 0) { w.style.transformOrigin = '50% 0'; w.style.transform = v.style.transform; } }, { passive: true });
  const end = () => { if (!p) return; const was = v.style.transform, big = p > .055, all = w.style.transform ? [v, w] : [v]; all.forEach(x => { x.style.transform = ''; spring(x, { transform: [was, 'scale(1,1)'] }, { bounce: .5 }); }); p = 0; on = 0; if (big) snap(); }; document.addEventListener('touchend', end, { passive: true }); document.addEventListener('touchcancel', end, { passive: true });
}
let eye = null;
/** Called after every drawing. key: the page and day. entered: the page was just opened. */
export function settle(key, entered) {
  draws++;  document.body.classList.toggle('calm', calm()); const top = document.querySelector('.stage'); document.body.classList.toggle('staged', !!top); if (top) { ['--sky', '--on'].forEach(n => { const x = top.style.getPropertyValue(n); if (document.body.style.getPropertyValue(n) !== x) document.body.style.setProperty(n, x); }); } roll(true);
  forget(); segs(document, entered); refract(); if (eye) eye.disconnect(); eye = new IntersectionObserver(l => l.forEach(x => x.target.classList.toggle('zz', !x.isIntersecting)), { rootMargin: '60px' }); $$('#vale,.stage,.tile,.half,.streak,.mount,.trek').forEach(e => eye.observe(e));
  let now = document.querySelector('.nav [aria-current]'); const pill = document.querySelector('.nav .pill'); if (now && !now.offsetWidth) now = null; if (pill) pill.style.opacity = now ? '' : 0; if (now && pill && (entered || !pill.style.left || pill.dataset.w !== '' + innerWidth)) { pill.dataset.w = innerWidth; const at = { left: now.offsetLeft, top: now.offsetTop, width: now.offsetWidth, height: now.offsetHeight }, was = last.pill; Object.assign(pill.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px' }); if (was && entered && !calm() && was.width) { const dx = was.left - at.left, dy = was.top - at.top, far = Math.min(.3, Math.hypot(dx, dy) / 900), side = Math.abs(dx) > Math.abs(dy); spring(pill, { transform: [`translate(${dx}px,${dy}px) scale(1,1)`, `translate(${dx * .4}px,${dy * .4}px) scale(${side ? 1 + far : 1 - far / 2},${side ? 1 - far / 2 : 1 + far})`, 'translate(0px,0px) scale(1,1)'] }, { type: undefined, duration: .42, ease: ['easeIn', [.2, 1.5, .4, 1]] }); spring(now.querySelector('svg'), { transform: ['translateY(5px) scale(.55)', 'translateY(0px) scale(1)'] }, { visualDuration: .34, bounce: .55 }); } last.pill = at; }
  const same = last.key === key, k = {}; last.key = key; const was0 = seenAt[key] = seenAt[key] || {};
  $$('[data-n]').map(e => { const v = shown(e), n = 'n-' + e.dataset.n; if (isNaN(v)) return 0; if (calm()) { was0[n] = v; return 0; } const a = was0[n]; was0[n] = v; return a !== undefined && a !== v && near(e) && [e, a, v]; }).filter(Boolean).forEach(x => digits(...x));
  $$('.bar>i').forEach((e, i) => { const n = 'bar' + i, v = parseFloat(e.style.width) || 0, a = same ? last.k[n] : entered ? 0 : v; k[n] = v; if (calm() || a === undefined || a === v) return; const go = () => a < v ? from(e, [{ transform: `translateX(${(a - v) / v * 100}%)` }, { transform: 'none' }], 800) : from(e, [{ width: a + '%' }, { width: v + '%' }], 500); same ? go() : whenSeen(e, go); });
  $$('.goals .f').forEach((e, i) => { const n = 'ring' + i, v = +e.getAttribute('stroke-dashoffset'), a = same ? last.k[n] : entered ? +e.getAttribute('stroke-dasharray') : v; k[n] = v; if (calm() || a === undefined || a === v) return; const go = () => from(e, [{ strokeDashoffset: a }, { strokeDashoffset: v }], same ? 700 : 760 + i * 90); same ? go() : whenSeen(e.closest('.ring'), go); });
  const sea = document.querySelector('.sea'), arc = document.querySelector('.thali .arc'); if (sea) { k.sea = parseInt(sea.style.getPropertyValue('--h')); const a = same ? last.k.sea : entered ? 0 : k.sea; if (!calm() && a !== k.sea) from(sea, [{ transform: `translateY(${100 - a}%)` }, { transform: `translateY(${100 - k.sea}%)` }], 1100, 'cubic-bezier(.3,1.25,.5,1)'); }
  if (arc) { k.arc = arc.getAttribute('stroke-dasharray'); const a = same ? last.k.arc : entered ? '0 918' : k.arc; if (!calm() && a !== k.arc) from(arc, [{ strokeDasharray: a }, { strokeDasharray: k.arc }], 1000); }
  $$('.go').forEach((e, i) => { const x = parseFloat(e.style.getPropertyValue('--x')), y = e.style.getPropertyValue('--y'), n = 'go' + i, a = same ? last.k[n] : entered ? Math.max(8, x - 90) : x; k[n] = x; if (!calm() && a !== undefined && Math.abs(a - x) > .5) from(e, [{ transform: `translate(${a}px,${y})` }, { transform: `translate(${x}px,${y})` }], 1600, 'ease-out'); });
  last.k = k;
}
/** A dish flies from where it was tapped to the picture at the top, or to the menu when that is out of sight. */
export function fly(img, to) {
  if (!img || calm()) return; const a = img.getBoundingClientRect(), t = [to, '.nav [data-v=food]'].map(q => document.querySelector(q)).find(e => { const r = e && e.getBoundingClientRect(); return r && r.width && r.bottom > 40 && r.top < innerHeight; }); if (!t || !a.width) return;
  const b = t.getBoundingClientRect(), c = img.cloneNode(), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2; c.className = 'pic flying'; Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); document.body.appendChild(c);
  const w = c.animate([{ transform: 'none' }, { transform: `translate(${dx * .5}px,${Math.min(dy * .5, 0) - 90}px) scale(1.5) rotate(-14deg)`, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(.7) rotate(8deg)`, opacity: .2 }], { duration: 620, easing: 'cubic-bezier(.4,.1,.4,1)' }); w.onfinish = w.oncancel = () => c.remove(); setTimeout(() => c.remove(), 900);
}
// the bar at the top is clear over the picture, takes its colour while it scrolls, and goes plain after it
let state = ''; function roll(force) {
  const s = document.querySelector('.stage'), y = scrollY, v = !s ? '' : y < 6 ? 'clear' : y < s.offsetHeight - 76 ? 'tint' : ''; if (v === state && !force) return; state = v; document.body.dataset.top = v; if (setBar) setBar(v ? s.dataset.top : '');
}
/** The little scenes hold still while the page moves, so the phone has only the scrolling to do. */
let still = null, stillT = 0; function quiet() {
  clearTimeout(stillT); stillT = setTimeout(() => { if (still) still.forEach(e => e.classList.remove('hush')); still = null; }, 180);
  if (!still && !document.querySelector('#view.go-in')) { still = $$('#vale,.stage,.tile,.half,.streak,.mount,.trek').filter(e => !e.classList.contains('zz')); still.forEach(e => e.classList.add('hush')); }
}
let setBar = null;
/** Notes where the sliding highlights are at this very moment, before the page is drawn again. A quick second tap then goes on from there. */
export function hold() {
  const p = document.querySelector('.nav .pill'), n = p && p.offsetParent;
  if (n && p.style.left && last.pill) { const a = p.getBoundingClientRect(), b = n.getBoundingClientRect(); if (a.width) last.pill = { ...last.pill, left: a.left - b.left - n.clientLeft + (a.width - p.offsetWidth) / 2, top: a.top - b.top - n.clientTop + (a.height - p.offsetHeight) / 2 }; }
  holdSegs();
}
export function start(bar, snap, ls, close) { setBar = bar; rubber(snap); startLiquid(ls, close); addEventListener('scroll', () => { roll(); quiet(); }, { passive: true }); document.addEventListener('visibilitychange', () => document.body.classList.toggle('away', document.hidden)); }
