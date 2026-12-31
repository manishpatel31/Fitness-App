// "My journey", the film: where the camera is at every point of the scrolling, and which words are on the screen.
import { Raycaster, Vector2, Vector3 } from 'three'; import { stage, SVH, clamp, lerp, range, smooth, outCubic } from './engine.js'; import { world } from './world.js'; import { air } from './air.js';
const LONG = { start: 1.35, moment: 1.25, place: 1.2, here: 1.15, ahead: .52, goal: 2.5 }, GAP = { moment: 44, place: 60, here: 42, ahead: 46, goal: 78 };

/** Where everything stands. stops of moments.js -> with s (way in the world), side, and [a, b] in screens of scrolling. */
export function layout(stops, sums) {
  let s = 0, t = 0, side = 1, last = null; const l = [];
  for (const x of stops) { const long = x.type === 'sum' ? .35 + sums * .85 : LONG[x.type]; if (last) s += x.type === 'sum' ? 0 : GAP[x.type] + (last.type === 'place' || last.type === 'start' ? 14 : 0); if (x.type !== 'here' && x.type !== 'sum') side = -side; l.push(last = { ...x, s, side: x.type === 'start' ? 1 : -side, a: t, b: t += long }); } return { stops: l, T: t, len: s, here: l.find(x => x.type === 'here').s };
}
/** A smooth line through points that never goes backwards. */
export function track(k) { const n = k.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return t => { if (t <= k[0][0]) return k[0][1]; if (t >= k[n - 1][0]) return k[n - 1][1]; let i = 0; while (t > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, v = u * u, w = v * u; return (2 * w - 3 * v + 1) * k[i][1] + (w - 2 * v + u) * h * m[i] + (3 * v - 2 * w) * k[i + 1][1] + (w - v) * h * m[i + 1]; }; }

/**
 * box: the dialog, already filled by story.js. o: { stops, sums, say(stop), art, pic, name, flag, party, to: a stop to open at, tone(kind), fixed: quality for tests and pictures }
 */
export async function journey(box, o) {
  const $ = q => box.querySelector(q), lay = layout(o.stops, o.sums.length), { stops, T, len, here } = lay, rest = () => new Promise(r => setTimeout(r)), canvas = $('canvas'); let done = 0; const bar = $('.fm-load i'), all = stops.length + 6, breath = () => { if (bar) bar.style.transform = `scaleX(${Math.min(.96, ++done / all).toFixed(3)})`; return rest(); };
  const w = await world({ ...o, stops, len, here, tall: box.clientHeight > box.clientWidth * 1.05 }, breath); if (!box.open) { w.dispose(); return null; }
  $('.fm-track').style.height = `${((T + 1) * 100).toFixed(0)}${SVH}`;
  // ---------- the words ----------
  const say = $('.fm-say'); const words = stops.map((x, i) => { const e = document.createElement('div'); e.className = 'fm-w t-' + x.type + (x.side < 0 && (x.type === 'place' || x.type === 'moment') ? ' r' : '');   // on a wide screen the words stand on the other side
    e.innerHTML = o.say(x); e.hidden = true; say.append(e); return e; }), nums = [...say.querySelectorAll('.fm-n')], big = nums.map(n => n.querySelector('b')), km = $('.fm-km b'), when = $('.fm-km span'), line = $('.fm-line i');
  // ---------- the way of the walker and of the paper plane ----------
  const man = [], fly = []; for (const x of stops) { const L = x.b - x.a, a = x.a + L * .3, b = x.b - L * .22, r = x.type === 'place' || x.type === 'start' ? 6 : 3; if (x.type === 'here') man.push([a, x.s], [x.b, x.s + .01]); else if (x.type === 'sum') continue; else if (x.s < here) man.push([a, x.s - (x.type === 'start' ? 0 : r)], [b, x.s + r]); else fly.push([a, x.s - (x.type === 'ahead' ? 34 : 3)], [b, x.s - (x.type === 'ahead' ? 21 : -3)]); }
  man.push([T + 1, here + .02]); const flyA = (stops.find(x => x.type === 'sum') || stops.find(x => x.type === 'here')).b - .12; fly.unshift([flyA, here + .5]); { const g = fly.length - 1; fly[g][1] = len + 26; fly[g - 1][1] = len - 8; } const manS = track(man), flyS = track(fly);
  // shots: [angle round the subject, distance, height, look ahead, look up, look aside, view angle]
  const shot = (x, tall) => { const k = x.side; return { start: [[.5, 60, 36, 20, tall ? -4 : 4, 6, 54], [k * .12, 20, 5.6, 26, tall ? 1.4 : 4.6, k * (tall ? 7.4 : 5), tall ? 64 : 50]], moment: tall ? [k * .24, 12.6, 4.1, 10, .4, k * 2.3, 58] : [k * .3, 10.5, 3.6, 10, 2, k * -1.2, 46], place: tall ? [k * .1, 20, 6, 30, .6, k * 7.6, 64] : [k * .2, 19, 5.4, 26, 4.6, k * 1.2, 50], here: [2.6, tall ? 10 : 8.5, 2.6, 0, tall ? .5 : 1.6, tall ? 0 : 2.2, 46], ahead: tall ? [6.283 - k * .06, 14, 6.2, 26, 2.6, k * 6.4, 60] : [6.283 + k * .08, 14, 6, 26, 2.6, k * 2.6, 52], goal: [[6.283, 24, 9, 34, tall ? 0 : 5, 0, 58], [6.283 + .16, 46, 21, 62, tall ? -14 : 5, tall ? 0 : -8, tall ? 64 : 48]] }[x.type]; };
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)); let keys = [], tall = null;
  function shots(p) { tall = p; keys = []; for (const x of stops) { const L = x.b - x.a, q = shot(x, tall); if (x.type === 'start') keys.push([0, q[0]], [x.a + L * .5, q[1]], [x.b - L * .1, q[1]]); else if (x.type === 'goal') keys.push([x.a + L * .22, q[0]], [x.b, q[1]]); else if (x.type === 'sum') { const h = shot({ type: 'here', side: 1 }, tall); for (let i = 0; i <= 4; i++) keys.push([lerp(x.a + .1, x.b - .2, i / 4), [2.55 + i / 4 * 2.5, h[1] + (i % 4 ? 2.4 : 0), 2.4 + (i % 4 ? 1.8 : .4), 0, tall ? .7 : 1.4, tall ? 0 : [2.2, 1.4, .4, .4, 1][i], 48]]); } else keys.push([x.a + L * .3, q], [x.b - L * .2, q]); } }
  const camAt = t => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [a, x] = keys[i], [b, y] = keys[i + 1]; return mix(x, y, smooth(range(t, a, b))); };
  // time of day
  const h0 = stops.find(x => x.type === 'here'), sm = stops.find(x => x.type === 'sum'), dusk = (sm || h0).b, g0 = stops[stops.length - 1], noon = Math.max(1.6, h0.a * .4), nightAt = Math.min(dusk + 1.1, lerp(dusk, g0.a, .5)), day = t => t < noon ? ['dawn', 'day', smooth(range(t, .6, noon))] : t < dusk ? ['day', 'gold', smooth(range(t, lerp(noon, h0.a, .45), h0.a + .3))] : t < lerp(nightAt, g0.a, .5) ? ['gold', 'night', smooth(range(t, dusk - .1, nightAt))] : ['night', 'rise', smooth(range(t, g0.a - .75, g0.a + .75))];

  const cam = new Vector3(), aim = new Vector3(), sound = air(); let cur = -1, lastS = 0, pace = 0, play = 0, shownKm = '', lastN = [], started = false;
  function frame(st) {
    const t = st.p * T, x = stops.findIndex(e => t < e.b), i = x < 0 ? stops.length - 1 : x, now = stops[i], ms = manS(t), air_ = t > flyA, fs = air_ ? flyS(t) : null, away = smooth(range(t, flyA, flyA + .5)), c = camAt(t), s = air_ ? lerp(ms, fs, away) : ms, breathe = Math.sin(st.t * .35) * .02;
    const v = st.dt ? Math.abs(ms - lastS) / st.dt : 0; lastS = ms; pace += (clamp(v / 5) - pace) * (1 - Math.exp(-st.dt * 7)); const wave = t > h0.a + .3 && t < h0.b + .1 ? smooth(range(t, h0.a + .3, h0.a + .5)) * (1 - smooth(range(t, h0.b - .1, h0.b + .1))) : 0;
    const ang = c[0] + st.look[0] * 1.1 + breathe, r = c[1], g = (w.X(s + 3) - w.X(s - 3)) / 6, base = lerp(w.Y(s), w.H(s, 0), .35), ca = Math.cos(ang), sa = Math.sin(ang), side = sa * r, along = -ca * r; cam.set(w.X(s + along * .75) + g * along * .25 + side, 0, -(s + along)); cam.y = Math.max(base + c[2] + st.look[1] * 3, w.H(s + along, cam.x - w.X(s + along)) + 1.5); st.camera.position.copy(cam); aim.set(w.X(s + c[3]) + c[5], base + c[4] + (w.Y(s + c[3]) - w.Y(s)) * .7, -(s + c[3])); st.camera.lookAt(aim); st.camera.rotateY(-st.look[0] * .25);
    const fov = c[6]; if (Math.abs(st.camera.fov - fov) > .01) { st.camera.fov = fov; st.camera.updateProjectionMatrix(); }
    const d = day(t); w.update(st, { s: ms, fly: fs, flyY: lerp(2.6, 3, away), flyW: smooth(range(t, flyA, flyA + .35)), flyS: lerp(.35, 1, smooth(range(t, flyA, flyA + .3))), day: d, up: c[2], cam: st.camera, walk: pace, wave, turn: smooth(range(t, h0.a + .1, h0.a + .5)) * -.5 * (1 - smooth(range(t, flyA - .5, flyA))), draw: air_ ? fs + 46 : here, nose: .1 }); st.renderer.render(w.scene, st.camera); sound.set(d, pace, t);
    // the words of this stop
    if (i !== cur) { if (cur >= 0) words[cur].hidden = true; cur = i; words[i].hidden = false; if (started && o.tone && now.type !== 'sum') o.tone(now.type); started = true; box.classList.toggle('fm-dark', t > dusk && now.type !== 'goal'); }
    const L = now.b - now.a, u = (t - now.a) / L, inn = outCubic(now.type === 'goal' ? range(u, .46, .62) : range(u, now.type === 'start' ? -.2 : .1, now.type === 'ahead' ? .3 : .28)), out = now.type === 'goal' ? 0 : smooth(range(u, .86, 1)), e = words[i]; if (now.type !== 'sum') { e.style.opacity = (inn * (1 - out)).toFixed(3); e.style.transform = `translate3d(0,${((1 - inn) * 34 - out * 26).toFixed(1)}px,0)`; }
    else { e.style.opacity = 1; const n = nums.length, at = (t - now.a) / .85; nums.forEach((m, j) => { const q = at - j, a = outCubic(range(q, .06, .3)), z = j === n - 1 ? smooth(range(q, 1.12, 1.35)) : smooth(range(q, .86, 1.04)), on = q > 0 && z < 1; if (m.hidden === on) m.hidden = !on; if (!on) return; m.style.opacity = (a * (1 - z)).toFixed(3); m.style.transform = `translate3d(0,${((1 - a) * 40 - z * 30).toFixed(1)}px,0)`; const val = Math.round(o.sums[j][0] * outCubic(range(q, .08, .55))).toLocaleString('en-IN'); if (lastN[j] !== val) big[j].textContent = lastN[j] = val; }); }
    if (now.type === 'goal') e.classList.toggle('on', u > .54);
    const [kt, wt] = o.hud(stops, t, i); if (kt + wt !== shownKm) { shownKm = kt + wt; km.textContent = kt; when.textContent = wt; } line.style.transform = `scaleX(${st.p.toFixed(4)})`;
    if (play) { const f = eng.full(), sp = st.h * (now.type === 'ahead' ? .3 : now.type === 'sum' ? .3 : .245); play += sp * st.dt; if (play >= f) { box.scrollTop = f; auto(false); } else box.scrollTop = play; }
  }
  const eng = stage(box, { canvas, hover: true, level: o.fixed, frame, size(st) { const p = st.h > st.w * 1.05; if (p !== tall) shots(p); } });
  function auto(on) { play = on ? Math.max(1, box.scrollTop) : 0; if (on && box.scrollTop >= eng.full() - 4) { box.scrollTop = 0; play = 1; } o.playing(!!play); }
  const halt = () => { if (play) auto(false); }; box.addEventListener('wheel', halt, { passive: true }); box.addEventListener('touchmove', halt, { passive: true }); box.addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End)/.test(e.key)) halt(); });
  // a tap on something in the world
  const ray = new Raycaster(), pt = new Vector2(); let hit0 = null; canvas.addEventListener('pointerdown', e => { hit0 = [e.clientX, e.clientY, box.scrollTop]; });
  canvas.addEventListener('click', e => { if (!hit0 || Math.hypot(e.clientX - hit0[0], e.clientY - hit0[1]) > 9 || Math.abs(box.scrollTop - hit0[2]) > 6) return; const st = eng.st; pt.set(e.clientX / st.w * 2 - 1, 1 - e.clientY / st.h * 2); ray.setFromCamera(pt, st.camera); ray.far = 90; const l = ray.intersectObjects([w.man, ...w.pops.filter(p => p.visible), ...w.pets.filter(p => p.visible)], true)[0]; if (!l) return; let m = l.object; while (m && !m.userData.tap) m = m.parent; if (!m) return; m.userData.hop = st.t; st.idle = 0; o.tap(m.userData.tap, m.userData.stop); });
  // first picture before the curtain opens
  const start = o.to && stops.find(x => x.id === o.to && x.type !== 'moment') || null; shots(eng.st.h > eng.st.w * 1.05); eng.now(start ? lerp(start.a, start.b, .55) / T : 0, .5); await rest(); try { await eng.r.compileAsync(w.scene, eng.camera); } catch (e) {} if (!box.open) { eng.stop(); w.dispose(); return null; }
  if (start) eng.jump(lerp(start.a, start.b, .55) / T);
  return { start: () => eng.start(), auto, sound, layout: lay, eng, world: w, goto(id) { const x = stops.find(e => e.id === id); if (x) { halt(); eng.jump(lerp(x.a, x.b, .5) / T); } },
    /** One still picture of the film, for the card on Progress and for "Save as picture". */
    shoot(p, W, H, t = 3) { const st = eng.st, r = eng.r, old = [st.w, st.h, r.getPixelRatio(), st.p]; const tl = tall; st.w = W; st.h = H; r.setPixelRatio(1); r.setSize(W, H, false); eng.camera.aspect = W / H; eng.camera.updateProjectionMatrix(); shots(H > W * 1.05); const keep = play; play = 0; const pp = st.p, tt = st.t, dt = st.dt; st.p = p; st.t = t; st.dt = 0; frame(st); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(canvas, 0, 0); st.p = pp; st.t = tt; st.dt = dt; play = keep; shots(tl); eng.size(); frame(st); return c; },
    at: id => { const x = stops.find(e => e.id === id || e.type === id); return x ? lerp(x.a, x.b, .6) / T : 0; }, stop() { sound.stop(); eng.stop(); w.dispose(); } };
}
