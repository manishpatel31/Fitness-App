// Touch and sound. feel('add') plays a small tone and a small buzz. Tones are made here, there are no sound files.
// Both can be turned off in Settings (kept on this device), and the Android app stays quiet when the phone is on silent.
const get = k => { try { return localStorage.getItem('halfstep.' + k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem('halfstep.' + k, v); } catch (e) {} };
export const on = k => get('feel.' + k) !== '0';            // k: tone or buzz
export const turn = (k, v) => set('feel.' + k, v ? '1' : '0');
const app = window.HalfstepApp, quiet = () => !!(app && app.quiet && app.quiet());
export const canBuzz = () => app ? !!app.haptic : !!navigator.vibrate;

let ac = null, out = null;
function ready() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ac = new C(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = .55; out.connect(c).connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume(); return true;
}
/** One soft wooden note. f: pitch, or [from, to] to slide. */
function note(f, at = 0, len = .16, vol = .16, type = 'sine') {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(), [a, b] = Array.isArray(f) ? f : [f, 0]; o.type = type; o.frequency.setValueAtTime(a, t); if (b) o.frequency.exponentialRampToValueAtTime(b, t + len * .7);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
const wood = (f, at = 0, vol = .15, len = .2) => { note(f, at, len, vol); note(f * 3.9, at, len * .3, vol * .28); };
let puffs = null; function puff(at, len, vol, cut) {   // a short breath of noise, for bubbles and clicks
  if (!puffs) { puffs = ac.createBuffer(1, 4000, ac.sampleRate); const d = puffs.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), t = ac.currentTime + at; s.buffer = puffs; f.type = 'bandpass'; f.frequency.value = cut; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len);
}
const FIVE = [523.3, 587.3, 659.3, 784, 880, 1046.5];
const TONE = {
  tap: () => wood(587, 0, .09, .1), tab: n => wood(FIVE[(n || 0) % 6], 0, .12), add: () => { wood(659, 0, .13); wood(988, .075, .13); }, more: n => wood(660 + Math.min(12, n || 0) * 40, 0, .12), less: () => wood(440, 0, .11), gone: () => note([500, 190], 0, .22, .13),
  water: () => { note([260, 820], 0, .13, .17); note([420, 1300], .11, .12, .13); }, done: () => [523, 659, 784].forEach((f, i) => wood(f, i * .08, .13, .26)), win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => wood(f, i * .085, .14, .4)), close: () => note([560, 400], 0, .1, .08), flip: () => { puff(0, .03, .3, 2400); wood(740, .03, .08, .09); },
  no: () => { note(208, 0, .16, .14, 'triangle'); note(185, .12, .2, .14, 'triangle'); }, tick: () => puff(0, .014, .24, 3600), pop: () => { note([330 + Math.random() * 260, 1100 + Math.random() * 500], 0, .07, .2); puff(0, .02, .25, 1500); }, boing: n => { const f = 190 + (n || 0) * 160; note([f * 1.9, f], 0, .42, .2); note([f * 2.9, f * 1.4], .02, .3, .06, 'triangle'); },
  hoot: () => { note([400, 370], 0, .2, .2); note([390, 330], .3, .5, .2); }, magic: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => note(f, i * .06, .5, .08)), whoosh: () => { note([240, 1500], 0, .5, .06); puff(0, .09, .16, 900); }, bang: () => { puff(0, .09, .5, 500); note([150, 50], 0, .3, .3); },
};
// what the phone does: a name for the app (see Feel.kt), a pattern for browsers
const BUZZ = { tap: ['tick', 8], tab: ['tick', 8], add: ['click', 14], more: ['tick', 8], less: ['tick', 8], gone: ['click', 16], water: ['double', [10, 60, 16]], done: ['double', [12, 50, 20]], win: ['win', [20, 50, 20, 50, 70]], close: ['tick', 6], flip: ['click', 12], no: ['no', [30, 60, 30]], tick: ['tick', 4], pop: ['click', 10], boing: ['heavy', 22], hoot: ['tick', 8], magic: ['win', [10, 40, 10, 40, 10, 40, 30]], whoosh: ['tick', 8], bang: ['heavy', 30], thud: ['heavy', 40] };
export function buzz(k) { if (!on('buzz') || !BUZZ[k]) return; try { if (app) { if (app.haptic) app.haptic(BUZZ[k][0]); } else if (navigator.vibrate) navigator.vibrate(BUZZ[k][1]); } catch (e) {} }
export function tone(k, n) { if (!on('tone') || quiet() || document.hidden || !TONE[k]) return; try { if (ready()) TONE[k](n); } catch (e) {} }
export const feel = (k, n) => { tone(k, n); buzz(k); };
export const kinds = Object.keys(TONE);
