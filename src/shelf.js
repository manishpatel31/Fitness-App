// Lost weight as real things on a shelf. Each thing weighs as much as you had lost by then.
// It uses the smoothed average, so one salty dinner never adds or removes anything, and what is on the shelf stays there.
import { trend, weights } from './plan.js';
const R = (x, y, w, h, f, r = 0, s = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${s}/>`, P = (d, f, s = '') => `<path d="${d}" fill="${f}"${s}/>`, L = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const shade = d => P(d, '#1B1033', ' fill-opacity=".15"'), shine = d => L(d, 'rgba(255,255,255,.65)', 3);
const sack = (a, b, art) => P('M14 14q18-6 36 0l3 42q-21 8-42 0z', a) + shade('M40 12q6 .5 10 2l3 42q-8 3-15 3.500z') + P('M13 14q19-7 38 0l-3-8q-16-5-32 0z', b) + L('M20 9l2 4M28 7l1 5M36 7l-1 5M44 9l-2 4', '#1B103355', 1.400) + art;
const cylinder = open => P('M14 26q0-9 18-9t18 9v26q0 8-18 8t-18-8z', '#E0402F') + shade('M38 17.500q12 1.500 12 8.500v26q0 6-12 7.500z') + R(22, 6, 20, 13, 'none', 5, ' stroke="#B52B1C" stroke-width="4"') + R(28, 11, 8, 8, '#F2B31B', 2) + R(17, 57, 30, 5, '#B52B1C', 2) + shine('M19 28v20') + (open ? P('M32 28q9 9 5 15-1 5-5 5t-6-5q-2-5 3-8 0 3 2 4 3-4 1-11z', '#FFD34E') : L('M15 37h34', '#fff', 4));
/** kg lost, picture, how it is said after "as much as". */
export const THINGS = [
  [.5, 'a 500 g pack of butter', R(8, 26, 48, 26, '#FFE27A', 4) + P('M8 30l8-10h46l-6 10z', '#FFF3B0') + P('M56 30l6-10v24l-6 8z', '#E3B936') + R(16, 34, 32, 11, '#E2482F', 3) + shine('M12 34v12')],
  [1, 'a 1 kg bag of sugar', sack('#FFFFFF', '#DCE6EE', R(18, 26, 28, 16, '#2F6DB5', 4) + P('M26 38l6-8 6 8z', '#fff'))],
  [1.5, 'a light laptop', P('M12 12q0-4 4-4h32q4 0 4 4v28H12z', '#3A4358') + R(16, 13, 32, 23, '#7CC4F2', 2) + P('M16 36l14-23h18v23z', '#fff', ' fill-opacity=".25"') + P('M4 44h56l-3 8q-1 2-4 2H11q-3 0-4-2z', '#AEB9C6') + R(25, 45, 14, 3, '#7F8CA0', 1.500)],
  [2, 'a 2 litre bottle of cola', P('M26 6h12v9q9 7 9 17v24q0 5-5 5H22q-5 0-5-5V32q0-10 9-17z', '#5A2313') + shade('M36 15q11 6 11 17v24q0 5-5 5h-7z') + R(25, 3, 14, 7, '#E2482F', 2) + R(17, 32, 30, 15, '#E2482F') + L('M22 41q5-6 10-2t10-2', '#fff', 3) + shine('M22 26q1-5 5-8')],
  [3, 'a brick', P('M4 30l12-12h44L48 30z', '#E07B52') + R(4, 30, 44, 22, '#C5563A', 1) + P('M48 30l12-12v22L48 52z', '#963A24') + P('M16 26l5-4h26l-5 4z', '#B34E33') + L('M10 37h8M26 45h10M36 36h6', '#A34428', 2)],
  [4, 'a grown cat', P('M18 58q-8-20 6-30 14-8 20 6 6 12 4 24z', '#F0A04B') + P('M48 56q12-2 8-16', 'none', ' stroke="#F0A04B" stroke-width="6" stroke-linecap="round"') + P('M12 10l4 6h12l5-6 1 14q0 10-11 10T11 24z', '#F6B265') + C(17.500, 22, 2, '#2A1A12') + C(27.500, 22, 2, '#2A1A12') + P('M21 26h4l-2 2.500z', '#E2616A') + L('M15 13.500l2 4M29 13.500l-2 4M22 14v4M38 34l6-2M40 42l7-1', '#C9742A', 2.200) + P('M20 58v-14h9v14z', '#FFE3BD')],
  [5, 'a 5 kg bag of atta', sack('#F3C063', '#C98A2C', C(32, 34, 11, '#FFF3D6') + L('M32 43V27M32 31l-5-4M32 31l5-4M32 36l-5-4M32 36l5-4', '#B9791C', 2.200))],
  [6, 'a big watermelon', `<ellipse cx="32" cy="36" rx="28" ry="21" fill="#4FA64B"/>` + [16, 26, 38, 48].map((x, i) => L(`M${x} ${[20, 16, 16, 20][i]}q${[-8, -4, 4, 8][i]} 20 0 ${[32, 40, 40, 32][i]}`, '#1F6B35', 4)).join('') + L('M32 15q1-6 6-8', '#6B4226', 3) + shine('M12 32q2-7 8-11')],
  [7, 'a bowling ball', C(32, 34, 25, '#3B3FA6') + shade('M40 11a25 25 0 0 1-8 48q18-20 8-48z') + C(30, 22, 3.200, '#14163F') + C(40, 23, 3.200, '#14163F') + C(34, 31, 3.600, '#14163F') + shine('M12 34q0-10 8-16')],
  [8, 'eight packets of milk', [[6, 34], [22, 34], [38, 34], [14, 10], [30, 10]].map(([x, y]) => P(`M${x} ${y}h18l-1.500 4 1.500 18H${x}l1.500-18z`, '#F4FAFF') + R(x + 2, y + 8, 14, 8, '#2F6DB5', 2) + L(`M${x + 1} ${y + 2}h16`, '#B9CBDC', 1.400)).join('')],
  [10, 'a 10 kg bag of rice', sack('#F7F0DF', '#3E9B5A', R(17, 24, 30, 20, '#3E9B5A', 4) + L('M24 38l3-6M31 38l3-6M38 38l3-6', '#fff', 3))],
  [12, 'twelve bottles of water', [0, 1, 2, 3].map(i => [0, 1].map(k => { const x = 5 + i * 14, y = k ? 30 : 6; return P(`M${x + 4} ${y}h5v4q3 2 3 5v18q0 2-2 2H${x + 3}q-2 0-2-2v-18q0-3 3-5z`, '#A9DBF7') + R(x + 4, y - 2, 5, 4, '#2F6DB5', 1) + R(x + 1, y + 14, 11, 7, '#2F6DB5'); }).join('')).join('')],
  [14.2, 'all the gas in a full LPG cylinder', cylinder(true)],
  [17, 'seventeen full packets of milk', [[2, 36], [17, 36], [32, 36], [47, 36], [9, 18], [24, 18], [39, 18], [17, 0], [32, 0]].map(([x, y]) => P(`M${x} ${y + 2}h15l-1 3 1 19H${x}l1-19z`, '#F4FAFF') + R(x + 2, y + 9, 11, 7, '#E2482F', 2)).join('')],
  [20, 'a full 20 litre water can', P('M25 4h14v7q12 3 12 13v32q0 5-5 5H18q-5 0-5-5V24q0-10 12-13z', '#7CC4F2') + shade('M38 11q13 3 13 13v32q0 5-5 5h-8z') + R(24, 2, 16, 7, '#2F6DB5', 2) + L('M14 30h36M14 38h36M14 46h36', '#fff', 2) + shine('M19 24q1-5 5-7')],
  [25, 'a 25 kg bag of rice', sack('#FFFDF6', '#E2482F', R(16, 22, 32, 24, '#E2482F', 4) + L('M23 40l4-9M31 40l4-9M39 40l4-9', '#fff', 3.400))],
  [29.5, 'a full LPG cylinder, steel and all', cylinder(false)],
].map(([kg, n, art]) => ({ kg, n, art, id: 's' + String(kg).replace('.', '_') }));
export const thingUrl = t => t.url || (t.url = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><ellipse cx="32" cy="60" rx="24" ry="3" fill="#0B1A14" fill-opacity=".18"/>${t.art}</svg>`));
/** What is on the shelf. best is the lowest average so far, on: things with the day they arrived, next: the one after. */
export function shelf(days, start) {
  const t = trend(weights(days)), on = []; let best = 0, i = 0; if (!(start > 0)) return { now: 0, best: 0, on, next: THINGS[0] };
  for (const x of t) { best = Math.max(best, start - x.avg); while (i < THINGS.length && THINGS[i].kg <= best + .001) on.push({ ...THINGS[i++], d: x.d }); }
  return { now: t.length ? Math.max(0, start - t[t.length - 1].avg) : 0, best, on, next: THINGS[i] || null };
}
