// Exercises, their line-figure poses, the plan builder and the level rules. Pure functions only.

// ---------- figure ----------
// A pose gives the hip point, the torso angle and where hands and feet are. Elbows and knees are solved from
// fixed bone lengths, so a limb can never stretch. Angles: 0 = straight down for limbs, 90 = to the right.
// Torso: 0 = upright, 90 = lying to the right. Feet: 0 = toes right, 90 = toes down, -90 = toes up.
const TORSO = 27, THIGH = 20, SHIN = 20, UPPER = 13.2, FORE = 13, HEAD = 10.6, FLOOR = 92, rad = Math.PI / 180;
const a = (deg, r = 1) => ({ a: deg, r }), w = (along, fwd) => ({ w: [along, fwd] });
/** Straight body from the ankle (or knee, len 20) leaning by deg: gives hip and torso angle. */
const lean = (x, y, deg, len = 39.5) => ({ h: [x + len * Math.sin(deg * rad), y - len * Math.cos(deg * rad)], t: deg });
const SIDE = { h: [60, 49.4], t: 0, L: a(-4, .97), R: a(8, .97), l: [58, 89], r: [61, 89], fl: 0, fr: 0, c: 0, u: 0, k: [1, 1], e: [-1, -1] };
const FRONT = { h: [60, 49.2], t: 0, L: a(12, .97), R: a(12, .97), l: [54, 89], r: [66, 89], fl: 0, fr: 0, c: 0, u: 0, k: [-1, 1], e: [-1, 1] };
const mix = (x, y, f) => x + (y - x) * f;

function joints(p, front) {
  const s = Math.sin(p.t * rad), c = Math.cos(p.t * rad), [hx, hy] = p.h, sh = [hx + TORSO * s, hy - TORSO * c - p.u], H = (p.H === undefined ? p.t : p.H) * rad;
  const sw = front ? 7.5 : 0, hw = front ? 4 : 0;
  return { hip: p.h, sh, head: [hx + TORSO * s + HEAD * Math.sin(H), hy - TORSO * c - HEAD * Math.cos(H)], sl: [sh[0] - sw * c, sh[1] - sw * s], sr: [sh[0] + sw * c, sh[1] + sw * s], hl: [hx - hw, hy], hr: [hx + hw, hy], s, c };
}
/** Any limb target -> {a, r} around its own shoulder or hip, so limbs swing in arcs. */
function polar(v, from, len, p, j, flip) {
  if (v.a !== undefined) return v;
  const q = v.w ? [p.h[0] + v.w[0] * j.s + v.w[1] * j.c, p.h[1] - v.w[0] * j.c + v.w[1] * j.s] : v, dx = (q[0] - from[0]) * flip, dy = q[1] - from[1];
  return { a: Math.atan2(dx, dy) / rad, r: Math.hypot(dx, dy) / len, p: q };
}
function limb(from, target, l1, l2, bend) {
  const dx = target[0] - from[0], dy = target[1] - from[1], raw = Math.hypot(dx, dy) || .01, d = Math.min(raw, (l1 + l2) * .998), ux = dx / raw, uy = dy / raw, m = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
  return { mid: [from[0] + ux * m + uy * h * bend, from[1] + uy * m - ux * h * bend], end: [from[0] + ux * d, from[1] + uy * d], miss: raw - d };
}
/** The body at a moment between two frames. */
function solve(p, q, f, front) {
  const o = { h: [mix(p.h[0], q.h[0], f), mix(p.h[1], q.h[1], f)], t: mix(p.t, q.t, f), H: mix(p.H === undefined ? p.t : p.H, q.H === undefined ? q.t : q.H, f), c: mix(p.c, q.c, f), u: mix(p.u, q.u, f), fl: mix(p.fl, q.fl, f), fr: mix(p.fr, q.fr, f) };
  const jp = joints(p, front), jq = joints(q, front), j = joints(o, front), out = { j, o };
  [['L', 'sl', UPPER, FORE, p.e[0], -1], ['R', 'sr', UPPER, FORE, p.e[1], 1], ['l', 'hl', THIGH, SHIN, p.k[0], -1], ['r', 'hr', THIGH, SHIN, p.k[1], 1]].forEach(([k, at, l1, l2, bend, side]) => {
    const flip = front ? side : 1, len = l1 + l2, A = polar(p[k], jp[at], len, p, jp, flip), B = polar(q[k], jq[at], len, q, jq, flip); let to;
    if (A.p && B.p && !p[k].w && !q[k].w) to = [mix(A.p[0], B.p[0], f), mix(A.p[1], B.p[1], f)];       // planted or stepping
    else { const g = mix(A.a, B.a, f) * rad, r = mix(A.r, B.r, f) * len; to = [j[at][0] + Math.sin(g) * r * flip, j[at][1] + Math.cos(g) * r]; }
    out[k] = limb(j[at], to, l1, l2, bend); out[k].from = j[at];
  });
  return out;
}
const n1 = v => Math.round(v * 10) / 10, pt = q => n1(q[0]) + ' ' + n1(q[1]);
const PROPS = {
  chair: x => `M${x} 44V91M${x} 71H${x + 19}V91`, chairL: x => `M${x} 44V91M${x} 71H${x - 19}V91`, chairF: x => `M${x - 8} 91V44H${x + 8}V91M${x - 8} 70H${x + 8}M${x - 8} 54H${x + 8}`, wall: x => `M${x} 6V91`,
};
export const frameAt = (m, phase) => {
  const n = m.f.length, x = ((phase % 1) + 1) % 1 * n, i = Math.floor(x), g = x - i, hold = m.hold ? 0 : .12, y = Math.min(1, Math.max(0, (g - hold) / (1 - 2 * hold)));
  return solve(m.f[i], m.f[(i + 1) % n], y * y * (3 - 2 * y), m.v === 'f');
};
/** What is in the hand: a small bottle, a big one, or a bag. */
const load = (k, [x, y]) => k === 'bag' ? `<path class="ld" d="M${n1(x - 8)} ${n1(y + 3)}h16v13a3 3 0 0 1-3 3h-10a3 3 0 0 1-3-3z"/><path class="ld2" d="M${n1(x - 3)} ${n1(y + 3)}q3-6 6 0"/>` : `<path class="ld" d="M${n1(x - (k === 'big' ? 4 : 3))} ${n1(y - 1)}h${k === 'big' ? 8 : 6}v${k === 'big' ? 14 : 10}h-${k === 'big' ? 8 : 6}z"/><path class="ld2" d="M${n1(x - 1.5)} ${n1(y - 3.5)}h3v2.500h-3z"/>`;
/** The inside of an <svg viewBox="0 -9 120 106">. phase 0..1 goes once round the move. */
export function drawMove(m, phase = m.still) {
  const b = frameAt(m, phase), front = m.v === 'f', path = k => `M${pt(b[k].from)}L${pt(b[k].mid)}L${pt(b[k].end)}`;
  const foot = (k, ang) => { const e = b[k].end, g = ang * rad; return front ? `L${pt([e[0] + (k === 'l' ? -4.5 : 4.5), e[1] + 2])}` : `L${pt([e[0] + 7 * Math.cos(g), e[1] + 7 * Math.sin(g) + (ang === 0 ? 1.8 : 0)])}`; };
  const { hip, sh, head, sl, sr, hl, hr, c, s } = b.j, bow = [(hip[0] + sh[0]) / 2 - b.o.c * c * 2, (hip[1] + sh[1]) / 2 - b.o.c * s * 2], torso = front ? `M${pt(sl)}L${pt(sr)}L${pt(hr)}L${pt(hl)}Z` : `M${pt(hip)}Q${pt(bow)} ${pt(sh)}`;
  const far = front ? '' : ' far';
  return `<path class="prop" d="M4 ${FLOOR + 1.5}H116${m.prop ? PROPS[m.prop[0]](m.prop[1]) : ''}"/>${m.pos === 'fl' ? `<path class="mat" d="M8 ${FLOOR + .5}H112"/>` : ''}<path class="leg${far}" d="${path('l')}${foot('l', b.o.fl)}"/><path class="arm${far}" d="${path('L')}"/><path class="tor${front ? ' front' : ''}" d="${torso}"/><path class="leg" d="${path('r')}${foot('r', b.o.fr)}"/><path class="arm" d="M${pt(sh)}L${pt([mix(sh[0], head[0], .5), mix(sh[1], head[1], .5)])}"/><circle cx="${n1(head[0])}" cy="${n1(head[1])}" r="6.4"/><path class="arm" d="${path('R')}"/>${m.load ? load(m.load, b.R.end) : ''}`;
}

// ---------- the moves ----------
// kind: warm, main, cool. g: body part. d: 1 easy, 2 medium, 3 hard. avoid: old injuries it does not suit.
// imp: jumping. lie: on the back or front (not in pregnancy). hold: strain is held (not with BP or heart trouble).
const SIT = { h: [45, 66], t: 4, l: [63, 89], r: [65, 89] }, LIE = { h: [62, 86], t: -90, H: -90, L: [59.6, 88.6], R: [60, 88.6], l: [82, 89], r: [84, 89] }, FOUR = { h: [51, 69], t: 82, H: 88, L: [77, 90.5], R: [78, 90.5], l: [31, 89.5], r: [32, 89.5], fl: 180, fr: 180 };
const UP = { ...lean(16, 86, 71), L: [79, 90], R: [80, 90], l: [16, 86], r: [16, 86], fl: 70, fr: 70 }, SQ = { h: [47, 69], t: 36, H: 22, L: a(84), R: a(88) };
const M = (id, name, o) => ({ id, name, kind: 'main', d: 1, avoid: [], no: [], v: 's', pos: 'st', still: .5, cyc: 3, ...o, f: o.f.map(p => ({ ...(o.v === 'f' ? FRONT : SIDE), ...o.base, ...p })) });
export const MOVES = [
  // warm-up
  M('march', 'March in place', { kind: 'warm', g: 'cardio', still: 0, cyc: 1.6, f: [{ r: [71, 69], L: a(48, .8), R: a(-34, .8) }, {}, { l: [70, 69], R: a(48, .8), L: a(-34, .8) }, {}],
    tips: ['Stand tall and look ahead', 'Lift each knee only as high as feels good', 'Let your arms swing'], bad: 'Leaning back when the knee comes up.', ez: 'Lift only your heels, or do it sitting on a chair.' }),
  M('sidestep', 'Side steps', { kind: 'warm', g: 'cardio', v: 'f', still: .25, cyc: 2.6, base: { L: a(30, .72), R: a(30, .72) }, f: [{ h: [50, 50], l: [46, 89], r: [55, 89] }, { h: [59, 52], l: [46, 89], r: [73, 89] }, { h: [69, 50], l: [64, 89], r: [73, 89] }, { h: [60, 52], l: [46, 89], r: [73, 89] }],
    tips: ['Step wide, then bring the other foot in', 'Keep your knees soft', 'Roll through the whole foot'], bad: 'Letting the knees fall inwards.', ez: 'Make the steps smaller and slower.' }),
  M('heeltap', 'Heel taps in front', { kind: 'warm', g: 'cardio', still: 0, cyc: 2.2, base: { h: [58, 51] }, f: [{ r: [79, 86], fr: -35, L: a(50, .8), R: a(-20, .8) }, {}, { l: [79, 86], fl: -35, R: a(50, .8), L: a(-20, .8) }, {}],
    tips: ['Tap the heel lightly, toes up', 'Stay tall through your chest', 'Change legs at an easy pace'], bad: 'Dropping your weight onto the front heel.', ez: 'Hold the back of a chair for balance.' }),
  M('armcircle', 'Big arm circles', { kind: 'warm', g: 'push', v: 'f', still: .4, cyc: 3.6, avoid: ['shoulder'], f: [{ L: a(12), R: a(12) }, { L: a(95), R: a(95) }, { L: a(172), R: a(172) }, { L: a(95), R: a(95) }],
    tips: ['Move slowly and make the circle as big as is comfortable', 'Keep your ribs down', 'Breathe in as the arms rise'], bad: 'Rushing and throwing the arms.', ez: 'Keep the circles small, below shoulder height.' }),
  M('shrug', 'Shoulder rolls', { kind: 'warm', g: 'push', v: 'f', cyc: 2.6, f: [{}, { u: 4.5 }],
    tips: ['Lift the shoulders, roll them back, let them drop', 'Keep your arms loose', 'Breathe out as they drop'], bad: 'Holding your breath.', ez: 'Do it sitting down.' }),
  M('sidebend', 'Standing side bend', { kind: 'warm', g: 'core', v: 'f', still: .25, cyc: 5, avoid: ['back', 'shoulder'], f: [{}, { t: 17, L: a(196), R: a(6) }, {}, { t: -17, R: a(196), L: a(6) }],
    tips: ['Reach up first, then over', 'Keep both feet heavy', 'Bend only until you feel a light stretch'], bad: 'Leaning forward instead of to the side.', ez: 'Keep your hand on your hip and bend less.' }),
  M('catcow', 'Cat and cow', { kind: 'warm', g: 'back', pos: 'fl', cyc: 5, avoid: ['wrist', 'knee'], base: FOUR, f: [{ c: -4, H: 72 }, { c: 6, H: 125 }],
    tips: ['Hands under shoulders, knees under hips', 'Round your back slowly, then let it sink', 'Let your breath set the speed'], bad: 'Moving only the neck.', ez: 'Do it sitting, with your hands on your knees.' }),
  // legs
  M('sitstand', 'Chair sit-to-stand', { g: 'legs', cyc: 3.6, still: .22, avoid: ['knee'], prop: ['chair', 34], f: [{ ...SIT, L: a(66), R: a(70) }, { h: [52, 60], t: 32, H: 18, l: [63, 89], r: [65, 89], L: a(74), R: a(78) }, { h: [63, 50], t: 2, l: [63, 89], r: [65, 89], L: a(20, .97), R: a(26, .97) }, { h: [52, 60], t: 32, H: 18, l: [63, 89], r: [65, 89], L: a(74), R: a(78) }],
    tips: ['Push the floor away through your heels', 'Knees point the same way as your toes', 'Touch the seat lightly, then rise again'], bad: 'Dropping onto the chair.', ez: 'Push with your hands on the seat, or add a cushion.' }),
  M('squat', 'Squat', { g: 'legs', d: 2, avoid: ['knee', 'back'], easier: 'sitstand', f: [{}, SQ],
    tips: ['Sit back as if to a low chair', 'Keep your heels down', 'Keep your chest open'], bad: 'Knees falling inwards.', ez: 'Go only half way, or use a chair behind you.' }),
  M('jumpsquat', 'Jump squat', { g: 'legs', d: 3, imp: true, avoid: ['knee', 'ankle', 'back'], easier: 'squat', still: 0, cyc: 2, f: [SQ, { h: [60, 42], l: [59, 80], r: [61, 80], fl: 48, fr: 48, L: a(-24), R: a(-20) }],
    tips: ['Jump low, land softly', 'Land on the front foot, then the heel', 'Bend your knees as you land'], bad: 'Landing with straight legs.', ez: 'Leave out the jump and rise onto your toes.' }),
  M('lunge', 'Step-back lunge', { g: 'legs', d: 2, still: .25, cyc: 5, avoid: ['knee', 'ankle'], easier: 'sitstand', base: { L: w(8, 3), R: w(8, 3) }, f: [{}, { h: [58, 66], r: [70, 89], l: [35, 85], fl: 62 }, {}, { h: [58, 66], l: [70, 89], r: [35, 85], fr: 62 }],
    tips: ['Step back, then lower straight down', 'Keep the front heel on the floor', 'Hold a chair if you wobble'], bad: 'Pushing the front knee far past the toes.', ez: 'Hold a chair and lower only a little.' }),
  M('splitsquat', 'Back foot on chair squat', { g: 'legs', d: 3, sides: true, still: .5, cyc: 3.6, avoid: ['knee', 'ankle'], easier: 'lunge', prop: ['chair', 14], base: { L: w(8, 3), R: w(8, 3), l: [27, 67], fl: 175, r: [66, 89] }, f: [{ h: [57, 53] }, { h: [58, 67], t: 10 }],
    tips: ['Front foot well forward, flat on the floor', 'Lower slowly and straight down', 'Keep the chair against a wall'], bad: 'Leaning on the back foot.', ez: 'Keep the back foot on the floor.' }),
  M('calfraise', 'Heel raises', { g: 'legs', avoid: ['ankle'], cyc: 2.6, prop: ['chair', 74], base: { L: [72, 41.5], R: [73, 41.5] }, f: [{}, { h: [62, 44.6], t: 3, l: [61, 84], r: [63, 84], fl: 48, fr: 48 }],
    tips: ['Rise slowly onto your toes', 'Hold the top for one second', 'Lower slower than you rise'], bad: 'Bouncing.', ez: 'Do it sitting, lifting only your heels.' }),
  M('legside', 'Side leg lift', { g: 'legs', v: 'f', sides: true, cyc: 3, prop: ['chairF', 33], base: { L: [40, 44], R: w(6, 9) }, f: [{ r: [66, 88] }, { t: -3, r: a(36) }],
    tips: ['Hold a chair and stand tall', 'Lift the leg from the hip, toes ahead', 'Small and slow is enough'], bad: 'Leaning the body to lift higher.', ez: 'Just tap the toe out to the side.' }),
  M('legback', 'Back leg lift', { g: 'back', sides: true, cyc: 3, avoid: ['back'], prop: ['chair', 80], base: { t: 10, L: [79, 43], R: [80, 43] }, f: [{}, { t: 14, r: a(-34), fr: 40 }],
    tips: ['Hold the chair and lean a little', 'Squeeze the hip as the leg goes back', 'Keep the lower back still'], bad: 'Arching the lower back.', ez: 'Only tap the toe behind you.' }),
  M('hinge', 'Hip hinge', { g: 'back', cyc: 3.6, avoid: ['back'], base: { L: w(7, 2), R: w(7, 2) }, f: [{}, { h: [51, 51], t: 62, H: 58 }],
    tips: ['Push your hips back as if closing a door', 'Keep a long, flat back', 'Knees stay soft'], bad: 'Rounding the back.', ez: 'Go only a third of the way down.' }),
  // floor: hips and back
  M('row', 'Bottle row', { g: 'back', d: 1, only: 'ladder', load: 'small', cyc: 3.6, avoid: ['back', 'shoulder'], easier: 'hinge', base: { h: [50, 52], t: 58, H: 54 }, f: [{ L: a(4, .97), R: a(2, .97) }, { L: a(-38, .62), R: a(-40, .62) }],
    tips: ['Two full 1 litre bottles, one in each hand', 'Hips back, back long and flat', 'Pull the elbows back, close to the body'], bad: 'Rounding the back, or standing up with each pull.', ez: 'Use less water in the bottles, or lean one hand on a chair.' }),
  M('row2', 'Big bottle row', { g: 'back', d: 2, only: 'ladder', load: 'big', cyc: 3.6, avoid: ['back', 'shoulder'], easier: 'row', base: { h: [50, 52], t: 58, H: 54 }, f: [{ L: a(4, .97), R: a(2, .97) }, { L: a(-38, .62), R: a(-40, .62) }],
    tips: ['Two full 2 litre bottles, one in each hand', 'Hips back, back long and flat', 'Pull the elbows back, close to the body'], bad: 'Rounding the back, or standing up with each pull.', ez: 'Use less water in the bottles, or lean one hand on a chair.' }),
  M('row3', 'Bag row', { g: 'back', d: 3, only: 'ladder', load: 'bag', cyc: 3.6, avoid: ['back', 'shoulder'], easier: 'row2', base: { h: [50, 52], t: 58, H: 54 }, f: [{ L: a(4, .97), R: a(2, .97) }, { L: a(-38, .62), R: a(-40, .62) }],
    tips: ['A school bag with books, held in both hands', 'Hips back, back long and flat', 'Pull the elbows back, close to the body'], bad: 'Rounding the back, or standing up with each pull.', ez: 'Use less water in the bottles, or lean one hand on a chair.' }),
  M('bridge', 'Glute bridge', { g: 'back', pos: 'fl', lie: true, base: LIE, f: [{}, { h: [56.7, 70], t: -126.4 }],
    tips: ['Feet flat, close to your hips', 'Squeeze, then lift', 'Lower one bone at a time'], bad: 'Pushing up with the lower back.', ez: 'Lift only a little way.' }),
  M('bridge1', 'One-leg bridge', { g: 'back', d: 3, pos: 'fl', lie: true, sides: true, avoid: ['back', 'knee'], easier: 'bridge', base: { ...LIE, r: a(128), fr: -20 }, f: [{ h: [62, 86] }, { h: [56.7, 70], t: -126.4 }],
    tips: ['Keep both thighs level', 'Push through the heel on the floor', 'Hips stay straight'], bad: 'Letting one hip drop.', ez: 'Keep both feet on the floor.' }),
  M('birddog', 'Bird dog', { g: 'back', d: 2, pos: 'fl', still: .25, cyc: 5, avoid: ['wrist', 'knee', 'shoulder'], easier: 'hinge', base: FOUR, f: [{}, { R: a(98), l: a(-94), fl: 178 }, {}, { L: a(98), r: a(-94), fr: 178 }],
    tips: ['Reach one arm and the opposite leg', 'Keep your back flat like a table', 'Pause for one breath'], bad: 'Letting the belly sag.', ez: 'Lift only the leg, or only the arm.' }),
  M('superman', 'Lying back lift', { g: 'back', d: 2, pos: 'fl', lie: true, cyc: 3.6, avoid: ['back', 'neck', 'shoulder'], easier: 'bridge', base: { h: [53, 87.5], t: 90, H: 90, L: a(88), R: a(90), l: a(-88), r: a(-89), fl: 170, fr: 170 }, f: [{}, { t: 76, H: 78, L: a(103), R: a(106), l: a(-100), r: a(-103) }],
    tips: ['Lift a little, reach long', 'Look at the floor', 'Lower with control'], bad: 'Throwing the head back.', ez: 'Lift only the arms.' }),
  M('sidelift', 'Side-lying leg lift', { g: 'legs', pos: 'fl', sides: true, cyc: 3, base: { h: [60, 85], t: -84, H: -78, L: a(-78, .98), R: [50, 89], e: [-1, 1], l: a(88), r: a(90), fl: -25, fr: -25 }, f: [{}, { r: a(120), fr: -45 }],
    tips: ['Lie on your side, head on your arm', 'Lift the top leg, toes facing ahead', 'Lower slowly'], bad: 'Rolling backwards.', ez: 'Bend both knees and lift only the top knee.' }),
  // chest, arms, shoulders
  M('wallpush', 'Wall push-up', { g: 'push', avoid: ['shoulder', 'wrist'], prop: ['wall', 92], base: { L: [90, 31], R: [90, 32], l: [51, 89], r: [53, 89] }, f: [lean(52, 89, 12), lean(52, 89, 22)],
    tips: ['Hands at chest height', 'Move your body in one straight piece', 'Elbows point down and back'], bad: 'Letting the hips sag.', ez: 'Stand closer to the wall.' }),
  M('chairpush', 'Chair push-up', { g: 'push', d: 2, avoid: ['shoulder', 'wrist'], easier: 'wallpush', prop: ['chairL', 105], base: { L: [87, 69], R: [88, 69], l: [22, 87], r: [22, 87], fl: 62, fr: 62 }, f: [lean(22, 87, 55), lean(22, 87, 64)],
    tips: ['Put the chair against a wall first', 'Hands on the front of the seat', 'Keep one straight line, head to heels'], bad: 'Using a chair that can slide.', ez: 'Use the wall.' }),
  M('kneepush', 'Knee push-up', { g: 'push', d: 2, pos: 'fl', avoid: ['shoulder', 'wrist', 'knee'], easier: 'wallpush', base: { L: [77, 90.5], R: [78, 90.5], l: [15, 83], r: [15, 83], fl: 200, fr: 200 }, f: [lean(34, 89, 62, 20), lean(34, 89, 79, 20)],
    tips: ['Fold a mat or towel under your knees', 'Straight line from knees to head', 'Lower with control'], bad: 'Hips staying up in the air.', ez: 'Go only half way down.' }),
  M('pushup', 'Push-up', { g: 'push', d: 3, pos: 'fl', no: ['bp'], avoid: ['shoulder', 'wrist', 'back'], easier: 'kneepush', base: UP, f: [{}, lean(16, 86, 82)],
    tips: ['Hands a little wider than your shoulders', 'Tight belly, one straight line', 'Breathe out as you push'], bad: 'Letting the lower back sink.', ez: 'Put your knees down.' }),
  M('dips', 'Chair dips', { g: 'push', d: 3, avoid: ['shoulder', 'wrist', 'knee'], easier: 'chairpush', prop: ['chair', 28], base: { L: [46, 69], R: [47, 69], l: [82, 89], r: [84, 89], t: -8, H: -2 }, f: [{ h: [54, 71] }, { h: [55, 80] }],
    tips: ['Keep the chair against a wall', 'Hips stay close to the seat', 'Bend the elbows straight back'], bad: 'Going so low that the shoulders hurt.', ez: 'Bend your knees more and go less deep.' }),
  M('wallslide', 'Arm slides', { g: 'push', v: 'f', cyc: 4, avoid: ['shoulder'], base: { e: [1, -1] }, f: [{ L: a(128, .62), R: a(128, .62) }, { L: a(166), R: a(166) }],
    tips: ['Stand with your back near a wall', 'Slide the arms up like the letter Y', 'Keep your ribs down'], bad: 'Arching the back to reach higher.', ez: 'Stop at head height.' }),
  M('punch', 'Slow punches', { g: 'cardio', still: 0, cyc: 1.6, avoid: ['shoulder'], base: { h: [58, 52], t: 4, l: [46, 89], r: [68, 89] }, f: [{ R: a(90), L: w(22, 9) }, { R: w(23, 9), L: w(22, 9) }, { L: a(90), R: w(23, 9) }, { R: w(23, 9), L: w(22, 9) }],
    tips: ['Knees soft, feet apart', 'Turn a little with each punch', 'Bring the hand back to your chin'], bad: 'Locking the elbow hard.', ez: 'Do it sitting on a chair.' }),
  M('taps', 'Plank shoulder taps', { g: 'core', d: 3, pos: 'fl', hold: true, still: .25, cyc: 4, avoid: ['shoulder', 'wrist', 'back'], easier: 'plankknee', base: { ...UP }, f: [{}, { R: w(24, 5) }, {}, { L: w(24, 5) }],
    tips: ['Feet wide for balance', 'Move the hand, not the hips', 'Go slowly'], bad: 'Swinging from side to side.', ez: 'Do it with your knees down.' }),
  // core
  M('kneepull', 'Knee lift and pull', { g: 'core', still: .25, cyc: 3, avoid: ['shoulder'], base: { L: a(162), R: a(166) }, f: [{}, { t: 6, r: [71, 66], L: w(13, 11), R: w(13, 12) }, {}, { t: 6, l: [71, 66], L: w(13, 11), R: w(13, 12) }],
    tips: ['Reach up, then pull down as the knee lifts', 'Tighten your belly at the top', 'Stand tall on the other leg'], bad: 'Bending the back to meet the knee.', ez: 'Hold a chair with one hand.' }),
  M('heelslide', 'Heel slides', { g: 'core', pos: 'fl', lie: true, still: .25, cyc: 5, base: LIE, f: [{}, { r: [100.5, 88.5], fr: -50 }, {}, { l: [100.5, 88.5], fl: -50 }],
    tips: ['Lie on your back, knees bent', 'Press the lower back gently down', 'Slide one heel away, then back'], bad: 'Letting the back arch up.', ez: 'Slide only half way.' }),
  M('deadbug', 'Dead bug', { g: 'core', d: 2, pos: 'fl', lie: true, still: .25, cyc: 5, avoid: ['shoulder'], easier: 'heelslide', base: { ...LIE, L: a(178), R: a(180), l: [81, 66], r: [82, 66], fl: -30, fr: -30 }, f: [{}, { L: a(256), r: a(101), fr: -50 }, {}, { R: a(256), l: a(101), fl: -50 }],
    tips: ['Keep your lower back on the floor', 'Lower the opposite arm and leg', 'Breathe out as they go down'], bad: 'Moving fast and losing the flat back.', ez: 'Move only the legs.' }),
  M('plankknee', 'Knee plank', { g: 'core', d: 2, pos: 'fl', hold: true, still: 0, cyc: 4, avoid: ['shoulder', 'knee', 'back'], easier: 'kneepull', base: { L: [92, 90], R: [93, 90], l: [17, 84], r: [17, 84], fl: 200, fr: 200 }, f: [lean(36, 89, 75.2, 20), lean(36, 89, 74, 20)],
    tips: ['Elbows under your shoulders', 'Straight line from knees to head', 'Keep breathing'], bad: 'Holding your breath.', ez: 'Rest for a few seconds whenever you need.' }),
  M('plank', 'Plank', { g: 'core', d: 3, pos: 'fl', hold: true, still: 0, cyc: 4, avoid: ['shoulder', 'back'], easier: 'plankknee', base: { L: [90, 90], R: [91, 90], l: [14, 87], r: [14, 87], fl: 70, fr: 70 }, f: [lean(14, 87, 81.3), lean(14, 87, 80.3)],
    tips: ['Elbows under your shoulders', 'Squeeze belly and hips', 'Keep breathing'], bad: 'Hips sinking or poking up.', ez: 'Put your knees down.' }),
  M('sideplank', 'Knee side plank', { g: 'core', d: 2, pos: 'fl', hold: true, sides: true, cyc: 4, avoid: ['shoulder', 'neck', 'knee'], easier: 'sidelift', base: { L: [43, 90.5], R: w(3, 3), e: [1, 1], k: [-1, -1], l: [94, 84], r: [95, 84] }, f: [{ h: [57, 86], t: -73 }, { h: [56.7, 83.5], t: -75.5 }],
    tips: ['Elbow under your shoulder', 'Lift the hips and hold', 'Look straight ahead'], bad: 'Letting the shoulder sink.', ez: 'Lift for a few seconds, then rest.' }),
  // faster moves
  M('stepjack', 'Step jacks', { g: 'cardio', v: 'f', still: .25, cyc: 2.4, avoid: ['shoulder'], easier: 'sidestep', f: [{}, { h: [64, 52], r: [80, 89], L: a(150), R: a(150) }, {}, { h: [56, 52], l: [40, 89], L: a(150), R: a(150) }],
    tips: ['Step out to one side as the arms rise', 'Step back in as they fall', 'Keep a steady beat'], bad: 'Stiff, locked knees.', ez: 'Lift the arms only to shoulder height.' }),
  M('jacks', 'Jumping jacks', { g: 'cardio', d: 2, imp: true, v: 'f', cyc: 1.3, avoid: ['knee', 'ankle', 'shoulder', 'back'], easier: 'stepjack', f: [{}, { h: [60, 51], l: [42, 86], r: [78, 86], L: a(160), R: a(160) }],
    tips: ['Land softly on the front of the feet', 'Bend your knees a little', 'Slow down if you lose the beat'], bad: 'Heavy landings.', ez: 'Step out one foot at a time.' }),
  M('highknees', 'High knees', { g: 'cardio', d: 3, imp: true, still: 0, cyc: 1, avoid: ['knee', 'ankle', 'back'], easier: 'march', base: { t: 3 }, f: [{ h: [60, 48], r: [71, 62], L: a(60, .75), R: a(-38, .75) }, { h: [60, 50] }, { h: [60, 48], l: [71, 62], R: a(60, .75), L: a(-38, .75) }, { h: [60, 50] }],
    tips: ['Stay light on your toes', 'Knees towards hip height', 'Pump your arms'], bad: 'Leaning back.', ez: 'March quickly with no jump.' }),
  M('skater', 'Skaters', { g: 'cardio', d: 3, imp: true, v: 'f', still: 0, cyc: 2, avoid: ['knee', 'ankle', 'back'], easier: 'sidestep', f: [{ h: [45, 58], t: -10, l: [40, 89], r: [57, 84], L: a(30, .8), R: a(-32, .9) }, { h: [60, 50], l: [50, 82], r: [70, 82] }, { h: [75, 58], t: 10, r: [80, 89], l: [63, 84], R: a(30, .8), L: a(-32, .9) }, { h: [60, 50], l: [50, 82], r: [70, 82] }],
    tips: ['Leap to the side, land on one soft knee', 'The other foot goes behind', 'Keep your chest up'], bad: 'Landing with the knee caving in.', ez: 'Step to the side instead of leaping.' }),
  M('climber', 'Mountain climbers', { g: 'cardio', d: 3, pos: 'fl', no: ['bp'], still: 0, cyc: 1.6, avoid: ['wrist', 'shoulder', 'knee', 'ankle', 'back'], easier: 'march', base: UP, f: [{ r: [57, 87], fr: 60 }, { l: [57, 87], fl: 60 }],
    tips: ['Hands under your shoulders', 'Bring one knee in, then change', 'Keep your hips level'], bad: 'Hips bouncing up.', ez: 'Step slowly, or put your hands on a chair.' }),
  M('walkout', 'Walk-outs', { g: 'cardio', d: 3, no: ['bp'], still: .66, cyc: 7, avoid: ['wrist', 'shoulder', 'back'], easier: 'hinge', base: { l: [32, 89], r: [34, 89] }, f: [{ h: [33, 50] }, { h: [29, 51], t: 142, H: 160, L: [53, 90], R: [55, 90] }, { ...lean(33, 87, 71), L: [96, 90], R: [97, 90], l: [33, 87], r: [33, 87], fl: 70, fr: 70 }, { h: [29, 51], t: 142, H: 160, L: [53, 90], R: [55, 90] }],
    tips: ['Fold down and walk your hands forward', 'Stop in a plank for one breath', 'Walk back and roll up slowly'], bad: 'Standing up too fast.', ez: 'Bend your knees a lot and walk out less.' }),
  // cool-down
  M('chestopen', 'Chest opener', { kind: 'cool', g: 'push', cyc: 6, avoid: ['shoulder'], f: [{ L: a(-14), R: a(-10) }, { t: -4, H: -8, L: a(-36), R: a(-32) }],
    tips: ['Join your hands behind your back', 'Draw the shoulders back and down', 'Slow breaths'], bad: 'Pushing the head forward.', ez: 'Hold the chair behind you instead.' }),
  M('quad', 'Front thigh stretch', { kind: 'cool', g: 'legs', sides: true, cyc: 6, avoid: ['knee', 'ankle', 'shoulder'], prop: ['chair', 77], base: { L: [76, 43], R: [51, 47.5], r: [50, 50], fr: 250 }, f: [{}, { h: [61, 50], t: -1 }],
    tips: ['Hold the chair', 'Bring the heel towards your seat', 'Keep the knees close together'], bad: 'Pulling hard on the foot.', ez: 'Rest the foot on the chair behind you.' }),
  M('calf', 'Calf stretch', { kind: 'cool', g: 'legs', sides: true, cyc: 6, avoid: ['ankle', 'wrist'], prop: ['wall', 92], base: { L: [90, 33], R: [90, 34], l: [42, 89], r: [73, 89] }, f: [{ h: [59, 53.5], t: 14 }, { h: [61, 54.5], t: 16 }],
    tips: ['Hands on the wall, one foot back', 'Press the back heel down', 'Keep the back leg straight'], bad: 'Turning the back foot out.', ez: 'Stand closer to the wall.' }),
  M('hamstring', 'Seated leg stretch', { kind: 'cool', g: 'legs', sides: true, cyc: 6, avoid: ['back', 'knee'], prop: ['chair', 34], base: { ...SIT, r: [79, 85], fr: -60 }, f: [{ t: 6, L: [60, 62], R: [62, 62] }, { t: 32, H: 36, L: [71, 65], R: [73, 66] }],
    tips: ['Sit on the edge, one leg straight', 'Lean forward from the hips', 'Stop at a light pull behind the thigh'], bad: 'Rounding the back to reach the foot.', ez: 'Bend the knee a little.' }),
  M('hipflex', 'Hip stretch', { kind: 'cool', g: 'legs', pos: 'fl', sides: true, cyc: 6, avoid: ['knee', 'ankle'], base: { L: w(8, 3), R: w(8, 3), r: [76, 89], l: [28, 89.5], fl: 180 }, f: [{ h: [55, 70] }, { h: [60, 72] }],
    tips: ['Kneel on something soft, one foot in front', 'Move the hips gently forward', 'Stay tall'], bad: 'Arching the lower back.', ez: 'Do it standing with one foot behind you.' }),
  M('child', 'Child’s pose', { kind: 'cool', g: 'back', pos: 'fl', cyc: 7, avoid: ['knee', 'ankle', 'shoulder'], base: { l: [40, 89.5], r: [41, 89.5], fl: 180, fr: 180 }, f: [{ h: [44, 74], t: 92, H: 100, L: [92, 90], R: [93, 90] }, { h: [42, 78], t: 107, H: 93, L: [92, 90], R: [93, 90] }],
    tips: ['Sit back towards your heels', 'Stretch your arms ahead', 'Let your back grow wide as you breathe'], bad: 'Forcing the hips down.', ez: 'Put a pillow under your chest.' }),
  M('kneehug', 'Knees to chest', { kind: 'cool', g: 'back', pos: 'fl', lie: true, cyc: 6, avoid: ['knee'], base: LIE, f: [{ l: [66, 65], r: [67, 65], L: [53, 69], R: [54, 69], fl: -20, fr: -20 }, { l: [59, 66], r: [60, 66], L: [48, 70], R: [49, 70], fl: -30, fr: -30 }],
    tips: ['Hold behind your thighs or shins', 'Bring the knees in softly', 'Breathe into your lower back'], bad: 'Lifting the head.', ez: 'Hug one knee at a time.' }),
  M('necktilt', 'Neck tilt', { kind: 'cool', g: 'push', v: 'f', still: .25, cyc: 8, avoid: ['neck'], f: [{ H: 0 }, { H: 24 }, { H: 0 }, { H: -24 }],
    tips: ['Ear towards shoulder, very slowly', 'Keep both shoulders down', 'Never roll the head right back'], bad: 'Pulling the head with your hand.', ez: 'Tilt only as far as feels easy.' }),
  M('anklepump', 'Seated ankle pumps', { kind: 'cool', g: 'legs', cyc: 3, avoid: ['ankle'], prop: ['chair', 34], base: { ...SIT, L: [57, 61], R: [58, 61], r: [79, 86] }, f: [{ fr: -80 }, { fr: -5 }],
    tips: ['Sit tall, one leg out', 'Point the toes, then pull them back', 'Change legs half way'], bad: 'Moving too fast to feel it.', ez: 'Keep the foot on the floor and lift only the toes.', sides: true }),
  M('breath', 'Slow breathing', { kind: 'cool', g: 'core', v: 'f', cyc: 8, f: [{}, { u: 1.5, L: a(62), R: a(62) }],
    tips: ['Breathe in for four as the arms float up', 'Breathe out for six as they sink', 'Let your shoulders drop'], bad: 'Forcing big breaths.', ez: 'Sit down and only breathe.' }),
];
export const moveById = Object.fromEntries(MOVES.map(m => [m.id, m]));

// ---------- who may do what ----------
const GENTLE = ['pregnant', 'heart', 'eating'];
export const isGentle = p => GENTLE.some(c => (p.cond || []).includes(c));
export function allowed(m, p) {
  const inj = p.inj || [], cond = p.cond || [];
  if (m.avoid.some(i => inj.includes(i)) || m.no.some(c => cond.includes(c))) return false;
  if (m.lie && cond.includes('pregnant')) return false;
  if (m.hold && (cond.includes('bp') || cond.includes('heart'))) return false;
  if (isGentle(p) && (m.d > 1 || m.imp)) return false;
  return !(p.low && m.imp);
}
/** Plain words to show before exercise. The first one matters most. */
export function careText(p) {
  const c = p.cond || [], out = [];
  if (c.includes('heart')) out.push('You told me about heart disease. Please ask your doctor which exercise is safe before you start. Until then, only slow walking.');
  if (c.includes('pregnant')) out.push('Please ask your doctor before exercising now. These sets are gentle, with nothing lying on your back or front. Stop for any pain, bleeding or dizziness.');
  if (c.includes('eating')) out.push('Please do these with your doctor or therapist knowing. They are here to feel good, never to earn or burn food.');
  if (c.includes('bp')) out.push('With high blood pressure, check with your doctor first and never hold your breath. Long holds are left out.');
  if (c.includes('diabetes')) out.push('With diabetes, keep something sweet close by. Shaky or sweaty means stop and eat it.');
  if (c.includes('asthma')) out.push('Keep your inhaler close by, and take the warm-up slowly.');
  if (c.includes('kidney') || c.includes('liver')) out.push('Please ask your doctor how much exercise suits you.');
  return out;
}

// ---------- plan ----------
export const FIT = [
  { n: 'Beginner', max: 1, min: 1, work: 30, rest: 22 }, { n: 'Building up', max: 2, min: 1, work: 35, rest: 20 }, { n: 'Steady', max: 2, min: 2, work: 40, rest: 18 }, { n: 'Strong', max: 3, min: 2, work: 42, rest: 16 }, { n: 'Advanced', max: 3, min: 3, work: 45, rest: 15 },
];
export const READY = 10, GAP = 6;
export const clampLevel = (l, p) => Math.max(1, Math.min(isGentle(p || {}) ? 2 : FIT.length, Math.round(l) || 1));
function rng(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const shuffle = (l, r) => { const x = l.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const SHAPE = { 5: [1, 1], 10: [2, 2], 20: [3, 3], 30: [4, 4] };
/**
 * The same person, level, length and date always give the same set.
 * p: { level, min, inj, cond, low, date }. min 5 is the small easy one.
 * Returns { steps: [{ id, part, rest, s, round }], rounds, moves, total, level, low }. rest is the pause before a step.
 */
export function buildPlan(p) {
  const min = SHAPE[p.min] ? p.min : 10, easy = min === 5, level = easy ? 1 : clampLevel(p.level, p), low = easy || isGentle(p) || !!p.low, who = { inj: p.inj, cond: p.cond, low }, L = FIT[level - 1], r = rng([p.date, min, level].join('|'));
  const ok = MOVES.filter(m => !m.only && allowed(m, who)), [nw, nc] = SHAPE[min], sW = min >= 20 ? 45 : 40;
  const first = l => l.sort((x, y) => (x.pos === 'fl') - (y.pos === 'fl'));
  const warmPool = shuffle(ok.filter(m => m.kind === 'warm'), r), warm = first([moveById.march, ...warmPool.filter(m => m.id !== 'march')].slice(0, nw));
  const coolPool = shuffle(ok.filter(m => m.kind === 'cool' && m.id !== 'breath'), r), cool = [...coolPool.slice(0, nc - 1).sort((x, y) => (y.pos === 'fl') - (x.pos === 'fl')), moveById.breath];
  while (cool.length < nc) cool.unshift(moveById[cool.length % 2 ? 'shrug' : 'march']);
  // main part: one move from each body part in turn, hardest that suits the level first
  const pool = ok.filter(m => m.kind === 'main' && m.d <= L.max), backup = ok.filter(m => m.kind === 'warm' && !warm.includes(m) && m.g === 'cardio');
  const groups = shuffle(['push', 'core', 'back', 'cardio'], r); groups.unshift('legs');
  const by = Object.fromEntries(groups.map(g => [g, shuffle(pool.filter(m => m.g === g), r).sort((x, y) => Math.max(0, L.min - x.d) - Math.max(0, L.min - y.d))])), line = [];
  for (let i = 0; line.length < pool.length; i++) groups.forEach(g => { if (by[g][i]) line.push(by[g][i]); });
  shuffle(backup, r).forEach(m => { if (line.length < 5) line.push(m); }); if (line.length < 4) line.push(moveById.march);
  const left = min * 60 - READY - nw * sW - (nw - 1) * GAP - nc * sW - nc * GAP; let best = null;
  for (let m = Math.min(3, line.length); m <= Math.min(easy ? 4 : 8, line.length); m++) for (let k = 1; k <= 6; k++) {
    const work = Math.floor(left / (m * k)) - L.rest; if (work < 20 || work > 60) continue;
    const cost = Math.abs(work - L.work) + Math.abs(m - (min >= 30 ? 7 : min >= 20 ? 6 : 4)) * 3 + (k === 1 && !easy ? 9 : 0) + (k > 4 ? 12 : k > 3 ? 4 : 0); if (!best || cost < best.cost) best = { m, k, work, cost };
  }
  const main = first(line.slice(0, best.m)), steps = [];
  warm.forEach((m, i) => steps.push({ id: m.id, part: 'warm', rest: i ? GAP : READY, s: sW, round: 0 }));
  for (let k = 1; k <= best.k; k++) main.forEach(m => steps.push({ id: m.id, part: 'main', rest: L.rest, s: best.work, round: k }));
  cool.forEach(m => steps.push({ id: m.id, part: 'cool', rest: GAP, s: sW, round: 0 }));
  steps[steps.length - 1].s += Math.min(25, Math.max(0, min * 60 - steps.reduce((t, x) => t + x.s + x.rest, 0)));
  return { steps, rounds: best.k, moves: main.length, total: steps.reduce((t, x) => t + x.s + x.rest, 0), level, low, min, easy };
}
/** The main moves of a plan in your own order. The set changes from day to day, so moves you have placed before keep that order among
 *  themselves and new ones stay where the plan put them. The same in every round. Warm-up and cool-down never move. */
export function arrange(pl, ids) {
  const own = pl.steps.filter(s => s.part === 'main' && s.round === 1).map(s => s.id); if (!Array.isArray(ids) || new Set(own).size !== own.length) return pl;
  const known = own.filter(i => ids.includes(i)).sort((a, b) => ids.indexOf(a) - ids.indexOf(b)); let k = 0; const want = own.map(i => ids.includes(i) ? known[k++] : i); if (want.every((x, i) => x === own[i])) return pl;
  const main = pl.steps.filter(s => s.part === 'main').sort((x, y) => x.round - y.round || want.indexOf(x.id) - want.indexOf(y.id)); let n = 0; return { ...pl, steps: pl.steps.map(s => s.part === 'main' ? main[n++] : s), own: true };
}
/** Adds today's order to the one remembered from other days, without upsetting moves that are not in today's set. */
export function mergeOrder(old, ids) {
  const l = Array.isArray(old) ? old.filter(i => moveById[i]) : [], known = ids.filter(i => l.includes(i)); let k = 0; const out = l.map(i => ids.includes(i) ? known[k++] : i);
  ids.forEach((id, i) => { if (!out.includes(id)) out.splice(i ? out.indexOf(ids[i - 1]) + 1 : 0, 0, id); }); return out;
}
/** About how many times a move fits in the time, at the pace of the drawing. 0: it is held, not repeated. */
export const repsIn = (m, s) => m.kind !== 'main' || (m.hold && !m.still) ? 0 : Math.max(1, Math.round((m.sides ? s / 2 : s) / m.cyc));
/** A gentler move to put in place of one, never one that conflicts with an injury. */
export function easierMove(id, p, used = []) {
  const who = { inj: p.inj, cond: p.cond, low: true }; let m = moveById[id], e = m;
  while (e.easier) { e = moveById[e.easier]; if (allowed(e, who)) return e.id; }
  const c = MOVES.filter(x => x.kind === (m.kind === 'main' ? 'main' : m.kind) && x.id !== id && x.d === 1 && !x.only && allowed(x, who) && !used.includes(x.id)); 
  return (c.find(x => x.g === m.g) || c[0] || (id === 'march' ? moveById.breath : moveById.march)).id;
}

// ---------- level ----------
export const NEED = 3;
/**
 * After a session. s: { lvl, run, hard, offer }. r: { full, feel: easy|okay|hard|pain, easy5 }.
 * Three comfortable full sessions in a row offer the next level; it only changes when the person accepts.
 * Days without a workout are never passed in, so they can never change anything.
 */
export function afterSession(s, r, p) {
  const o = { lvl: clampLevel(s.lvl, p), run: s.run || 0, hard: s.hard || 0, offer: !!s.offer };
  if (r.feel === 'pain') return { lvl: Math.max(1, o.lvl - 1), run: 0, hard: 0, offer: false };
  if (r.easy5) return o;
  if (r.feel === 'hard') { o.hard++; o.run = 0; o.offer = false; if (o.hard >= 2) { o.lvl = Math.max(1, o.lvl - 1); o.hard = 0; } return o; }
  if (!r.full) return { ...o, run: 0, offer: false };
  if (r.feel === 'easy' || r.feel === 'okay') { o.run = Math.min(NEED, o.run + 1); o.hard = 0; o.offer = o.run >= NEED && o.lvl < clampLevel(9, p); }
  return o;
}
