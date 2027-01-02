// Small building blocks of the paper world: coloured low-poly shapes, stickers cut out of the app's own drawings, and noise.
import { BufferGeometry, Float32BufferAttribute, Color, Matrix4, Quaternion, Euler, Vector3, Mesh, InstancedMesh, InstancedBufferAttribute, MeshLambertMaterial, MeshBasicMaterial, PlaneGeometry, CanvasTexture, SRGBColorSpace, Group, CylinderGeometry, ConeGeometry, BoxGeometry, IcosahedronGeometry, SphereGeometry } from 'three';
import { dice, clamp } from './engine.js';
const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), V = new Vector3(), C = new Color();
/** Collects shapes with one colour each into a single mesh. */
export function kit() {
  const pos = [], col = []; const me = {
    add(g, c, x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0) { const n = g.index ? g.toNonIndexed() : g, a = n.attributes.position; C.set(c); M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Array.isArray(s) ? S.set(...s) : S.set(s, s, s)); for (let i = 0; i < a.count; i++) { V.fromBufferAttribute(a, i).applyMatrix4(M); pos.push(V.x, V.y, V.z); col.push(C.r, C.g, C.b); } return me; },
    tri(p, c) { C.set(c); for (const q of p) { pos.push(...q); col.push(C.r, C.g, C.b); } return me; },
    geo() { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; } }; return me;
}
export const cyl = (a, b, h, n = 6) => new CylinderGeometry(a, b, h, n, 1), cone = (r, h, n = 6) => new ConeGeometry(r, h, n, 1), box = (w, h, d) => new BoxGeometry(w, h, d), ball = (r, d = 1) => new IcosahedronGeometry(r, d), dome = (r, n = 8) => new SphereGeometry(r, n, 5, 0, Math.PI * 2, 0, Math.PI / 2);
/** A ball with bumps, for leaves and stones. */
export function lump(r, seed, by = .18, d = 1) { const g = new IcosahedronGeometry(r, d), a = g.attributes.position, seen = new Map(), rnd = dice(seed); for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, 1 + (rnd() - .5) * 2 * by); const f = seen.get(k); a.setXYZ(i, a.getX(i) * f, a.getY(i) * f, a.getZ(i) * f); } return g; }

export const paint = () => new MeshLambertMaterial({ vertexColors: true, flatShading: true });
/** Many copies of one shape. at: [{ x, y, z, s, sy, r, c: brightness }] */
export function many(geo, mat, at, shadow = true) {
  const m = new InstancedMesh(geo, mat, at.length), col = new Float32Array(at.length * 3); at.forEach((o, i) => { M.compose(V.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.rx || 0, o.r || 0, 0)), S.set(o.s || 1, (o.s || 1) * (o.sy || 1), o.s || 1)); m.setMatrixAt(i, M); const c = o.c || 1; col.set([c * (o.w || 1), c, c * (o.k || 1)], i * 3); });
  m.instanceColor = new InstancedBufferAttribute(col, 3); m.castShadow = shadow; m.frustumCulled = false; return m;
}
/** Splits copies along the road, so that parts which are out of sight are not drawn. */
export function pieces(scene, geo, mat, at, shadow, len = 65) { const by = new Map(); for (const o of at) { const k = Math.floor(-o.z / len); if (!by.has(k)) by.set(k, []); by.get(k).push(o); } const out = []; for (const [k, l] of by) { const m = many(geo, mat, l, shadow); m.userData = { s: [k * len, (k + 1) * len], sh: shadow !== false }; scene.add(m); out.push(m); } return out; }

const load = url => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
/** A drawing as a sticker: cut out, with a white paper edge. crop: [x, y, w, h] in parts of the picture. */
export async function sticker(url, w, h, o = {}) {
  const img = await load(url), c = document.createElement('canvas'), pad = o.pad == null ? 10 : o.pad; c.width = w; c.height = h; const x = c.getContext('2d'); if (!img) return texture(c); const [a, b, e, f] = o.crop || [0, 0, 1, 1], W = o.nw || img.naturalWidth || w, H = o.nh || img.naturalHeight || h;
  const t = document.createElement('canvas'); t.width = w; t.height = h; const y = t.getContext('2d'); y.drawImage(img, a * W, b * H, e * W, f * H, pad, pad, w - 2 * pad, h - 2 * pad); const s = document.createElement('canvas'); s.width = w; s.height = h; const z = s.getContext('2d'); z.drawImage(t, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = o.edge || '#FFFDF7'; z.fillRect(0, 0, w, h);
  for (let i = 0; i < 20; i++) { const g = i / 20 * Math.PI * 2; x.drawImage(s, Math.cos(g) * pad * .8, Math.sin(g) * pad * .8); } if (o.solid) x.drawImage(s, 0, 0); x.drawImage(t, 0, 0); return texture(c);
}
export function texture(c) { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; }
/** A thick paper cut-out that stands on the ground and folds up like a page of a pop-up book. low: how much of it is below the ground. */
export function popup(tex, w, h, low = 0, layers = 3) {
  const g = new Group(), hinge = new Group(), geo = new PlaneGeometry(w, h); geo.translate(0, h / 2 - low, 0); const front = new MeshLambertMaterial({ map: tex, alphaTest: .5, side: 2, emissive: '#fff', emissiveMap: tex, emissiveIntensity: .22 }), back = new MeshLambertMaterial({ map: tex, alphaTest: .5, side: 2, color: '#B99B78' });
  for (let i = 0; i < layers; i++) { const m = new Mesh(geo, i ? back : front); m.position.z = -i * .16; m.castShadow = i === 0; m.receiveShadow = false; hinge.add(m); } g.add(hinge); g.userData = { hinge, front }; return g;
}
/** A flat drawing that always keeps its own colours, for signs. */
export const sign = (tex, w, h) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: tex, transparent: true })); return m; };

// smooth noise in two directions, -1 to 1
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
export function noise(x, y) { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), t = hash(a, b) + (hash(a + 1, b) - hash(a, b)) * p, w = hash(a, b + 1) + (hash(a + 1, b + 1) - hash(a, b + 1)) * p; return t + (w - t) * q; }
export const ridge = (x, y) => clamp((1 - Math.abs(noise(x, y))) ** 2 * .68 + (1 - Math.abs(noise(x * 2.1 + 9, y * 2.1 - 4))) ** 2 * .24 + noise(x * 4.3, y * 4.3) * .08);

// ---------- things that stand around ----------
export const tree = () => kit().add(cyl(.2, .34, 2, 5), '#7A4E2E', 0, .9, 0).add(lump(1.5, 3), '#4E9B45', 0, 3, 0, [1.15, .95, 1.1]).add(lump(1.05, 8), '#5FAF50', 1.1, 2.5, .3).add(lump(1, 5), '#438A3E', -1.05, 2.6, -.2).add(lump(.8, 11), '#74C15C', .2, 3.9, .3).geo();
export const poplar = () => kit().add(cyl(.12, .2, 1.6, 5), '#8A6242', 0, .7, 0).add(lump(1, 21, .12), '#5DA552', 0, 4, 0, [.95, 3, .95]).geo();
export const pine = () => kit().add(cyl(.18, .28, 1.4, 5), '#6B4630', 0, .6, 0).add(cone(1.7, 2.6, 7), '#2F6B4C', 0, 2.2, 0).add(cone(1.35, 2.3, 7), '#38795A', 0, 3.7, 0, 1, 0, .4).add(cone(.9, 2, 7), '#468A67', 0, 5.1, 0, 1, 0, .8).geo();
export function palm() { const k = kit(); for (let i = 0; i < 5; i++) k.add(cyl(.17, .21, 1.35, 6), i % 2 ? '#8C6B4A' : '#7B5C3E', Math.sin(i * .35) * .16, .6 + i * 1.25, 0, 1, 0, i, .04); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + (i % 2) * .2, up = i % 3 ? .15 : .75, c = i % 2 ? '#4F9A4A' : '#3F8541', d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], y = 6.7; k.tri([[.1, y, 0], [d[0] * 1.5 + n[0] * .5, y + up + .25, d[1] * 1.5 + n[1] * .5], [d[0] * 2.7, y - .5 + up, d[1] * 2.7]], c).tri([[.1, y, 0], [d[0] * 2.7, y - .5 + up, d[1] * 2.7], [d[0] * 1.5 - n[0] * .5, y + up + .25, d[1] * 1.5 - n[1] * .5]], c); } k.add(lump(.42, 2), '#6B4A2A', .1, 6.55, 0); return k.geo(); }
export const hut = () => kit().add(box(4, 2.2, 3), '#E8C692', 0, 1.1, 0).add(cone(3.3, 2, 4), '#A9743F', 0, 3.1, 0, [1.05, 1, .82], 0, Math.PI / 4).add(box(.8, 1.4, .1), '#5B3520', -.6, .7, 1.52).add(box(.7, .6, .1), '#3E6E8E', 1, 1.3, 1.52).add(box(4.3, .22, 3.3), '#C58F5C', 0, .1, 0).geo();
export const house = c => kit().add(box(4, 3.4, 3.4), '#FFF4DF', 0, 1.7, 0).add(cone(3.4, 1.8, 4), c, 0, 4.3, 0, [1, 1, .9], 0, Math.PI / 4).add(box(.9, 1.6, .1), '#7A4A2B', 0, .8, 1.74).add(box(.7, .7, .1), '#8CC4E8', -1.25, 2.2, 1.74).add(box(.7, .7, .1), '#8CC4E8', 1.25, 2.2, 1.74).geo();
export const stack = () => kit().add(dome(1.5, 9), '#E8BE55', 0, 0, 0, [1, 1.35, 1]).add(cone(.4, .7, 5), '#C99A35', 0, 2.2, 0).geo();
export const cow = c => kit().add(box(2.3, 1.05, .95), c, 0, 1.45, 0).add(box(.75, .62, .6), c, 1.5, 1.95, 0, 1, 0, 0, -.25).add(box(.3, .34, .5), '#E9B9A4', 1.9, 1.8, 0).add(cone(.09, .45, 4), '#5D4A3A', 1.35, 2.4, .25, 1, .5).add(cone(.09, .45, 4), '#5D4A3A', 1.35, 2.4, -.25, 1, -.5).add(box(.24, 1, .24), c, .85, .5, .3).add(box(.24, 1, .24), c, .85, .5, -.3).add(box(.24, 1, .24), c, -.9, .5, .3).add(box(.24, 1, .24), c, -.9, .5, -.3).add(box(.1, .9, .1), '#6A5340', -1.25, 1.4, 0, 1, 0, 0, -.25).add(lump(.4, 4, .1, 0), c, .6, 2.05, 0).geo();
export const truck = () => kit().add(box(2.5, 2.5, 5), '#F0893A', 0, 2.1, .8).add(box(2.56, .35, 5.06), '#2F6DB5', 0, 1.5, .8).add(box(2.3, 2.2, 1.7), '#E2482F', 0, 1.9, -2.7).add(box(2.1, .8, .1), '#BFE3F7', 0, 2.4, -3.57).add(box(2.6, .3, .3), '#FFD34E', 0, 3.15, -3.3).add(cyl(.55, .55, .4, 10), '#2B2B33', 1.15, .55, -2.5, 1, 0, 0, Math.PI / 2).add(cyl(.55, .55, .4, 10), '#2B2B33', -1.15, .55, -2.5, 1, 0, 0, Math.PI / 2).add(cyl(.55, .55, .4, 10), '#2B2B33', 1.15, .55, 2, 1, 0, 0, Math.PI / 2).add(cyl(.55, .55, .4, 10), '#2B2B33', -1.15, .55, 2, 1, 0, 0, Math.PI / 2).geo();
export const pole = () => kit().add(cyl(.09, .14, 7, 5), '#8E8A84', 0, 3.5, 0).add(box(1.9, .12, .12), '#6E6A66', 0, 6.5, 0).add(box(1.4, .12, .12), '#6E6A66', 0, 5.9, 0).geo();
export const tuft = c => kit().tri([[-.16, 0, 0], [.05, .75, .08], [.1, 0, .04]], c).tri([[0, 0, -.12], [.28, .58, -.1], [.14, 0, .08]], c).tri([[.05, 0, .1], [-.3, .5, .16], [-.1, 0, -.06]], c).geo();
export const flower = () => kit().tri([[-.03, 0, 0], [0, .8, 0], [.03, 0, 0]], '#5DA552').add(ball(.13, 0), '#FFC928', 0, .85, 0).add(ball(.1, 0), '#FFDB55', .13, .72, .06).geo();
export const boat = (sail = '#FFFDF6') => kit().add(box(2.6, .4, .9), '#A8552F', 0, .15, 0).tri([[1.3, .35, .45], [1.9, .42, 0], [1.3, -.05, 0]], '#A8552F').tri([[1.3, .35, -.45], [1.3, -.05, 0], [1.9, .42, 0]], '#8F4526').add(cyl(.05, .05, 3.4, 4), '#6B3B1C', .1, 1.9, 0).tri([[.16, .6, 0], [.16, 3.5, 0], [1.6, .75, .15]], sail).tri([[.16, .6, 0], [1.6, .75, .15], [.16, 3.5, 0]], sail).tri([[.04, .6, 0], [-1.05, .75, .12], [.04, 3.1, 0]], '#F0563D').tri([[.04, .6, 0], [.04, 3.1, 0], [-1.05, .75, .12]], '#F0563D').geo();
export const plane = () => kit().tri([[0, 0, -1.5], [-1.15, .3, 1], [-.12, .22, 1]], '#FFFFFF').tri([[0, 0, -1.5], [-.12, .22, 1], [-1.15, .3, 1]], '#FFFFFF').tri([[0, 0, -1.5], [.12, .22, 1], [1.15, .3, 1]], '#F2F6FF').tri([[0, 0, -1.5], [1.15, .3, 1], [.12, .22, 1]], '#F2F6FF').tri([[0, 0, -1.5], [-.12, .22, 1], [0, -.35, 1]], '#C9D6EE').tri([[0, 0, -1.5], [0, -.35, 1], [-.12, .22, 1]], '#C9D6EE').tri([[0, 0, -1.5], [0, -.35, 1], [.12, .22, 1]], '#DCE5F6').tri([[0, 0, -1.5], [.12, .22, 1], [0, -.35, 1]], '#DCE5F6').geo();
