// Movement between two drawings of the page. The page is drawn again after every change, so the last values are kept here
// and the new ones are animated from them. Nothing here changes data. All of it is off when the phone asks for less motion.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden, $$ = (q, e = document) => [...e.querySelectorAll(q)];
const last = {}, EASE = 'cubic-bezier(.2,.8,.2,1)', BOUNCE = 'cubic-bezier(.3,1.6,.5,1)';
const from = (e, a, ms = 700, ease = EASE) => { try { return e.animate(a, { duration: ms, easing: ease }); } catch (x) {} };
/** Counts a number up or down. The real text goes back at the end, and at once if anything goes wrong. */
function count(e, a, b) {
  const n = [...e.childNodes].find(x => x.nodeType === 3 && x.data.trim()); if (!n || a === b) return; const real = n.data, t0 = performance.now(), ms = 650;
  const go = t => { if (!n.isConnected) return; const k = Math.min(1, (t - t0) / ms), v = a + (b - a) * (1 - (1 - k) ** 3); n.data = k < 1 ? Math.round(v).toLocaleString('en-IN') : real; if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
}
let eye = null;
/** Called after every drawing. key: the page and day. entered: the page was just opened. */
export function settle(key, entered) {
  document.body.classList.toggle('calm', calm()); const top = document.querySelector('.stage'); document.body.classList.toggle('staged', !!top); if (top) { document.body.style.setProperty('--sky', top.style.getPropertyValue('--sky')); document.body.style.setProperty('--on', top.style.getPropertyValue('--on')); } roll(true);
  if (eye) eye.disconnect(); eye = new IntersectionObserver(l => l.forEach(x => x.target.classList.toggle('zz', !x.isIntersecting)), { rootMargin: '60px' }); $$('.stage,.tile,.half,.streak,.mount,.trek').forEach(e => eye.observe(e));
  const now = document.querySelector('.nav [aria-current]'), pill = document.querySelector('.nav .pill'); if (now && pill) { const at = { left: now.offsetLeft, top: now.offsetTop, width: now.offsetWidth, height: now.offsetHeight }, was = last.pill; Object.assign(pill.style, { left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px' }); if (was && entered && !calm() && was.width) { from(pill, [{ transform: `translate(${was.left - at.left}px,${was.top - at.top}px)` }, { transform: 'none' }], 420, 'cubic-bezier(.3,1.3,.5,1)'); from(now.querySelector('svg'), [{ transform: 'scale(.6)' }, { transform: 'none' }], 420, BOUNCE); } last.pill = at; }
  const same = last.key === key, k = {}; last.key = key;
  $$('[data-n]').forEach(e => { const v = +e.textContent.replace(/,/g, '').match(/^\d+/)?.[0]; if (isNaN(v)) return; k[e.dataset.n] = v; if (!calm()) { const a = same ? last.k[e.dataset.n] : entered ? 0 : v; if (a !== undefined && a !== v) { count(e, a, v); if (same) from(e, [{ transform: 'scale(1.18)' }, { transform: 'none' }], 450, BOUNCE); } } });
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
let setBar = null;
export function start(bar) { setBar = bar; addEventListener('scroll', () => roll(), { passive: true }); document.addEventListener('visibilitychange', () => document.body.classList.toggle('away', document.hidden)); }
