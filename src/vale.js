// One valley behind every page. The sky stays, three strips of hills move at their own speed when you change the page, and the
// things of the old page walk out with the ground. Only transforms move: nothing is painted while the camera walks.
import { calm } from './flow.js'; import { valley, wide } from './scene.js';
const PLACE = { today: 0, food: 1, work: 2, prog: 3, body: 4, coach: 5 }, FAR = 10, MID = 190, MS = 560, EASE = 'cubic-bezier(.32,.72,.24,1)';
const $ = q => document.querySelector(q), px = x => `translate3d(${x.toFixed(1)}px,0,0)`;
let parts = {}, here = null, run = [], turf = 0, last = null;
const put = (q, h) => { if (parts[q] !== h) { parts[q] = h; $(q).innerHTML = h; } };
/** Ends a walk at once, where it was going. */
function rest() { run.forEach(a => a.cancel()); run = []; const o = $('#v-out'); if (o.firstChild) o.replaceChildren(); }
/** Before the page is drawn: the picture of the old page moves onto the ground of the valley, so it can leave with it. */
export function leave() { rest(); last = null; if (calm() || here === null) return; const s = $('#view .stage'); if (s && s.firstElementChild && !s.querySelector('.hello')) last = s.firstElementChild; }
/** After the page is drawn. o: the hour, dark, how many days, the next place of his long walk. moved: another page than before. */
export function arrive(tab, moved, o) {
  const box = $('#vale'), stage = $('#view .stage'); box.hidden = !stage || !(tab in PLACE); if (box.hidden) { here = null; last = null; return; }
  const W = wide(), w = box.clientWidth, tall = innerWidth >= 900 ? 306 : 300, k = Math.max(w / W, tall / 300), at = PLACE[tab], key = [Math.round(o.h * 4), o.dark, w, k, Math.floor(o.days / 5), o.place, Math.round(o.near * 10)].join();
  if (parts.key !== key) {
    parts.key = key; turf = W * k; const v = valley(o.h, o.dark, k, { days: o.days, place: o.place, near: Math.round(o.near * 10) / 10, far: FAR * 5, mid: MID * 5, step: MID });
    box.style.setProperty('--near', v.base); $('#v-sky').style.background = v.top; put('#v-sky', v.sky); put('#v-far', v.far); put('#v-mid', v.mid); put('#v-near', v.near); box.style.setProperty('--x', ((w - turf) / 2).toFixed(1) + 'px');
  }
  const old = here, d = old === null ? 0 : Math.sign(at - old); here = at; const far = $('#v-far'), mid = $('#v-mid'), ground = $('#v-walk'); far.style.transform = px(-at * FAR); mid.style.transform = px(-at * MID);
  if (!moved || !d || calm()) { last = null; return; }
  const t = { duration: MS, easing: EASE }, back = stage.firstElementChild; if (last) $('#v-out').replaceChildren(last); last = null;
  // the ground has the same shape on every page: it walks one page on, and then starts again from the same place
  run = [far.animate([{ transform: px(-old * FAR) }, { transform: px(-at * FAR) }], t), mid.animate([{ transform: px(-old * MID) }, { transform: px(-at * MID) }], t), ground.animate([{ transform: px(0) }, { transform: px(-d * turf) }], t), back.animate([{ transform: px(d * turf) }, { transform: px(0) }], t)];
  run[2].onfinish = rest;
}
export const fresh = () => { parts = {}; here = null; };
