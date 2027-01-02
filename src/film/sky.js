// The sky of the paper world: colours of the day, sun, moon, stars, and hills in layers that move at different speeds.
import { ShaderMaterial, Mesh, BufferGeometry, Float32BufferAttribute, Color, Vector2, Vector3 } from 'three'; import { lerp, smooth } from './engine.js';
// top, middle, horizon, haze, sun, sun strength, light from above, light from below, its strength, far hills, near hills, water, stars, sun height, sun side, night
const K = {
  dawn: ['#5C93D6', '#FFC39B', '#FFE9C9', '#F8DCC0', '#FFD3A0', 2.3, '#C4D6F2', '#C2A274', 1.55, '#C3AFCB', '#8E9CBC', '#93B9D3', 0, .1, -.38, 0],
  day: ['#2F8FE3', '#8ACFF8', '#E4F6FF', '#CDE9F6', '#FFF1D2', 2.9, '#DDF0FF', '#93B56C', 1.65, '#A5C9DF', '#74A9B4', '#4FA8DE', 0, .62, .5, 0],
  gold: ['#4B4A9C', '#F08A6B', '#FFD28C', '#F4B68E', '#FFB064', 2.7, '#CBB0DA', '#A8764F', 1.35, '#A9699F', '#6E4787', '#B8738F', .06, .13, .34, .25],
  night: ['#050B26', '#12215A', '#3A56A0', '#1E3170', '#A9C2FF', 1.25, '#4966B8', '#182246', 1.4, '#2A4080', '#172554', '#1C3A7C', 1, .35, .22, 1],
  rise: ['#3A5DB2', '#FF9C8A', '#FFE6B4', '#F2C3AF', '#FFC88C', 2.7, '#CBD3F5', '#7F8F68', 1.6, '#9288BC', '#5B6A97', '#7FA6CF', .25, .12, -.12, .1],
}, N = ['top', 'mid', 'low', 'fog', 'sun', 'sunI', 'up', 'down', 'hemi', 'far', 'near', 'water', 'stars', 'high', 'side', 'night'];
const keys = Object.fromEntries(Object.entries(K).map(([k, v]) => [k, Object.fromEntries(v.map((x, i) => [N[i], typeof x === 'string' ? new Color(x) : x]))]));
export const light = Object.fromEntries(N.map(n => [n, typeof keys.day[n] === 'number' ? 0 : new Color()]));
/** Mixes two times of day into `light`. */
export function blend(a, b, t) { const x = keys[a], y = keys[b]; for (const n of N) if (typeof x[n] === 'number') light[n] = lerp(x[n], y[n], t); else light[n].copy(x[n]).lerp(y[n], t); return light; }

export function sky() {
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const u = { top: { value: light.top }, mid: { value: light.mid }, low: { value: light.low }, fogc: { value: light.fog }, sunc: { value: light.sun }, farc: { value: light.far }, nearc: { value: light.near }, stars: { value: 0 }, night: { value: 0 }, sun: { value: new Vector3() }, tan: { value: new Vector2() }, t: { value: 0 }, move: { value: 0 }, hill: { value: 0 }, snow: { value: 0 } };
  const m = new ShaderMaterial({ depthTest: true, depthWrite: false, uniforms: u, vertexShader: 'uniform vec2 tan; varying vec3 vd; void main(){ vd = transpose(mat3(viewMatrix)) * vec3(position.xy * tan, -1.); gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `
uniform vec3 top, mid, low, fogc, sunc, farc, nearc, sun; uniform float stars, night, t, move, hill, snow; varying vec3 vd;
float h1(float n){ return fract(sin(n) * 43758.5453); } float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }
float soft(float x){ return n1(x) * .62 + n1(x * 2.3 + 7.) * .26 + n1(x * 5.1 + 3.) * .12; }
float sharp(float x){ float a = 1. - abs(n1(x) * 2. - 1.), b = 1. - abs(n1(x * 2.7 + 5.) * 2. - 1.), c = 1. - abs(n1(x * 7.3 + 1.) * 2. - 1.); return a * a * .6 + b * .27 + c * .13; }
vec3 hills(float a){ return vec3(-.03 + mix(.05, .2, hill) * mix(soft(a * 5. + move * .10), sharp(a * 4.2 + move * .10), hill), -.05 + mix(.05, .15, hill) * mix(soft(a * 7. + 20. + move * .22), sharp(a * 5.6 + 20. + move * .22), hill * .8), -.07 + .085 * soft(a * 9. + 50. + move * .42)); }
void main(){
  vec3 d = normalize(vd); float e = d.y, a = atan(d.x, -d.z); vec3 c = mix(low, mid, smoothstep(0., .22, e)); c = mix(c, top, smoothstep(.14, .72, e));
  if (stars > .02) { vec2 q = vec2(a * 34., e * 38.), id = floor(q), f = fract(q) - .5; float r = h2(id); vec2 o = (vec2(h2(id + 3.), h2(id + 9.)) - .5) * .7; float s = smoothstep(.1, .0, length(f - o)) * step(.62, r) * (.55 + .45 * sin(t * (1. + r * 3.) + r * 40.)); c += s * stars * smoothstep(.02, .3, e) * vec3(.9, .95, 1.) * (.5 + r); c += vec3(.12, .15, .3) * stars * smoothstep(.5, 1., soft(a * 3. + e * 5.)) * smoothstep(.1, .5, e) * .8; }
  float k = dot(d, sun), disc = smoothstep(.99885, .99915, k); vec3 rt = normalize(vec3(sun.z, 0., -sun.x)), uu = cross(sun, rt); vec2 q = vec2(dot(d, rt), dot(d, uu)) / .0412; float cr = smoothstep(.34, .26, length(q - vec2(-.3, .25))) + smoothstep(.22, .16, length(q - vec2(.36, .42))) + smoothstep(.26, .2, length(q - vec2(.22, -.36))) + smoothstep(.13, .09, length(q - vec2(-.42, -.4))); vec3 moon = vec3(.97, .97, .93) - vec3(.13, .12, .09) * cr; c += sunc * (pow(max(k, 0.), 9.) * .3 + pow(max(k, 0.), 90.) * .45) * mix(1., .45, night); c = mix(c, mix(vec3(1., .97, .86) * 1.25, moon, night), disc * smoothstep(-.02, .02, e));
  // far hills, middle hills, near hills: each layer slides at its own speed
  vec3 r = hills(a); if (abs(a) > 2.3) r = mix(r, hills(a - sign(a) * 6.28318), .5 * smoothstep(2.3, 3.14159, abs(a))); float r1 = r.x, r2 = r.y, r3 = r.z;
  float aa = .0022; vec3 f1 = mix(farc, vec3(1., .97, .97) * (sunc * .35 + .68), snow * smoothstep(-.005, .012, e - mix(.4, .075, hill) + .03 * (n1(a * 60.) - .5) - .02 * n1(a * 23.))); f1 = mix(f1, fogc, smoothstep(.07, -.04, e) * .75);
  c = mix(c, f1, smoothstep(aa, -aa, e - r1)); c = mix(c, mix(mix(farc, nearc, .55), fogc, smoothstep(.06, -.05, e) * .75), smoothstep(aa, -aa, e - r2)); c = mix(c, mix(nearc, fogc, smoothstep(.04, -.05, e) * .8), smoothstep(aa, -aa, e - r3)); c = mix(c, fogc, smoothstep(-.03, -.1, e));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}` });
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 9;   // last, so only what nothing else covers is painted
  mesh.userData.update = (cam, st, o) => { const v = Math.tan(cam.fov * Math.PI / 360); u.tan.value.set(v * cam.aspect, v); u.stars.value = light.stars; u.night.value = smooth(light.night); u.t.value = st.t; u.move.value = o.move; u.hill.value = o.hill; u.snow.value = o.snow; const y = light.high, z = Math.sqrt(1 - y * y); u.sun.value.set(Math.sin(light.side) * z, y, -Math.cos(light.side) * z); }; mesh.userData.sun = u.sun.value; return mesh;
}
