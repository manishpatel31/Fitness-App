// The 3D films ("My journey", "Tour of my body"): one drawing loop, smoothed scrolling, and a picture quality that follows the phone.
// The way the scroll drives a scene (one loop, stops as windows, one progress number) follows the MIT-licensed patterns of
// Scrolltide AI Studio, see THIRD-PARTY.md. Nothing in this folder is loaded before a film is opened.
import { WebGLRenderer, PerspectiveCamera, ShaderChunk } from 'three';
export const SVH = typeof CSS !== 'undefined' && CSS.supports('height', '1svh') ? 'svh' : 'vh';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, range = (v, a, b) => clamp((v - a) / (b - a)), smooth = t => t * t * (3 - 2 * t);
export const outCubic = t => 1 - (1 - t) ** 3, outBack = (t, s = 1.4) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
/** The same "random" numbers on every device and every time. */
export const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** How much the ground bends away. It makes a small planet, and far things rise over the edge instead of popping up. */
export const BEND = .00082;
ShaderChunk.project_vertex = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
vec4 bentAt = modelMatrix * mvPosition; vec2 bentBy = bentAt.xz - cameraPosition.xz; bentAt.y -= ${BEND.toFixed(6)} * dot( bentBy, bentBy );
mvPosition = viewMatrix * bentAt; gl_Position = projectionMatrix * mvPosition;`;

// sharpness and shadows, best first
const LEVELS = [[2.5, 2048], [2, 2048], [1.6, 1024], [1.3, 1024], [1.15, 0], [.9, 0], [.7, 0]];
/**
 * Runs a film in box (a dialog that scrolls). o: { canvas, fov, level, frame(state) }.
 * state: { p 0..1 smoothed, t seconds, dt, look: [x, y] where the finger or mouse pulls, w, h, camera, renderer }
 */
export function stage(box, o) {
  const r = new WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: 'high-performance', stencil: false }), camera = new PerspectiveCamera(o.fov || 50, 1, o.near || .3, o.far || 900), still = o.level != null;
  const weak = (navigator.deviceMemory || 4) < 4 || (navigator.hardwareConcurrency || 4) < 6; let level = still ? o.level : matchMedia('(min-width:900px)').matches ? 1 : weak ? 3 : 2, slow = 0, fast = 0, last = 0, raf = 0, dead = false, drag = null;
  const st = { p: 0, t: 0, dt: 0, look: [0, 0], w: 0, h: 0, camera, renderer: r, to: 0, idle: 0 }, pull = [0, 0], full = () => Math.max(1, box.scrollHeight - box.clientHeight);
  r.shadowMap.enabled = true; r.shadowMap.autoUpdate = true;
  function size() { st.w = box.clientWidth; st.h = box.clientHeight; const [dpr, sh] = LEVELS[level]; r.setPixelRatio(Math.min(devicePixelRatio || 1, dpr)); r.setSize(st.w, st.h, false); camera.aspect = st.w / st.h; camera.updateProjectionMatrix(); st.shadow = sh; if (o.size) o.size(st); }
  function judge(ms) {   // too slow for a while: one step down. It never steps up again while the film runs, that would only flicker.
    if (still || ms > 250) return; if (ms > 25) slow++; else fast++; if (slow + fast < 45) return; if (slow > 24 && level < LEVELS.length - 1) { level += slow > 40 && level < 4 ? 2 : 1; level = Math.min(level, LEVELS.length - 1); size(); } slow = fast = 0;
  }
  function tick(now) {
    if (dead) return; raf = requestAnimationFrame(tick); const ms = now - last; if (st.idle > 25 && ms < 30) return; last = now; judge(ms);
    st.dt = Math.min(.05, ms / 1000); st.t += st.dt; st.to = clamp(box.scrollTop / full()); const d = st.to - st.p; st.idle = Math.abs(d) < 1e-6 && !drag ? st.idle + st.dt : 0; st.p = Math.abs(d) < 1e-6 ? st.to : st.p + d * (1 - Math.exp(-st.dt * 9));
    for (const i of [0, 1]) { if (!drag && !(o.hover && matchMedia('(hover:hover)').matches)) pull[i] *= Math.exp(-st.dt * 1.6); st.look[i] += (pull[i] - st.look[i]) * (1 - Math.exp(-st.dt * 6)); }
    o.frame(st);
  }
  // a finger to the side, or the mouse, looks around
  const down = e => { if (e.pointerType !== 'mouse') drag = { x: e.clientX, y: e.clientY, a: pull[0] }; }, move = e => { if (e.pointerType === 'mouse') { pull[0] = (e.clientX / st.w - .5) * .55; pull[1] = (e.clientY / st.h - .5) * .4; } else if (drag) pull[0] = clamp(drag.a - (e.clientX - drag.x) / st.w * 1.5, -1, 1); st.idle = 0; }, up = () => { drag = null; };
  const ev = [[box, 'pointerdown', down], [box, 'pointermove', move], [box, 'pointerup', up], [box, 'pointercancel', up], [window, 'resize', size]]; ev.forEach(([e, n, f]) => e.addEventListener(n, f, { passive: true })); size();
  const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } }; document.addEventListener('visibilitychange', vis);
  return { st, r, camera, size, full, start() { last = performance.now(); raf = requestAnimationFrame(tick); }, jump(p) { box.scrollTop = p * full(); st.p = st.to = p; }, now(p, t) { cancelAnimationFrame(raf); st.p = st.to = p; st.t = t; st.dt = .016; o.frame(st); }, level: () => level,
    stop() { dead = true; cancelAnimationFrame(raf); ev.forEach(([e, n, f]) => e.removeEventListener(n, f)); document.removeEventListener('visibilitychange', vis); r.dispose(); r.forceContextLoss(); } };
}
