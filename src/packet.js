// Packet foods: barcode checks, and reading a product from Open Food Facts (openfoodfacts.org, free and open, Open Database License).
import { safeK } from './foods.js';
/** Digits only, with a correct check digit, as 13 digits (8 for the short kind). '' when it is not a product barcode. */
export function cleanCode(text) {
  let s = String(text == null ? '' : text).replace(/[\s-]/g, ''); if (!/^(\d{8}|\d{12,14})$/.test(s) || /^0+$/.test(s)) return '';
  const d = [...s].map(Number), last = d.pop(), sum = d.reverse().reduce((a, n, i) => a + n * (i % 2 ? 1 : 3), 0); if ((10 - sum % 10) % 10 !== last) return '';
  if (s.length === 12) s = '0' + s; if (s.length === 14) s = s[0] === '0' ? s.slice(1) : ''; return s;
}
export const productUrl = code => `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,product_name_en,brands,product_quantity,product_quantity_unit,serving_quantity,serving_quantity_unit,ingredients_analysis_tags,nutriments`;
const low = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim();
const num = (v, max) => { const n = v === '' || v == null ? NaN : +v; return isFinite(n) && n >= 0 && n <= max ? n : null; };
/** null when there is no such product. k is null when the product is listed without calories. */
export function readProduct(j) {
  const p = j && j.product, u = p && p.nutriments || {}; if (!p || j.status === 0) return null;
  const name = clip(p.product_name_en || p.product_name, 60), brand = clip(String(p.brands || '').split(',')[0], 30), n = clip(!name ? brand : brand && !low(name).includes(low(brand)) ? brand + ' ' + name : name, 60);
  const kj = num(u['energy-kj_100g'], 4200) ?? num(u.energy_100g, 4200), pr = num(u.proteins_100g, 100), c = num(u.carbohydrates_100g, 100), f = num(u.fat_100g, 100);
  let k = num(u['energy-kcal_100g'], 4200), odd = false; if (k === null && kj !== null) k = kj / 4.184; if (k > 905) { k = k / 4.184; odd = true; }   // pure fat has 900, so this was kJ
  // volunteers type these, so compare with the protein, carbs and fat. When they disagree the higher one is used.
  const est = pr !== null && c !== null && f !== null ? 4 * pr + 4 * c + 9 * f : null; if (est > 0 && k === null) { k = est; odd = true; } else if (est !== null && Math.abs(est - k) > Math.max(40, k * 0.25)) { k = Math.max(k, est); odd = true; }
  const t = (p.ingredients_analysis_tags || []).join(' '), g = (v, max) => { const x = num(v, max); return x >= 1 ? Math.round(x) : 0; };
  return { n, per: k === null ? null : { k: Math.round(k), p: pr === null ? 0 : Math.round(pr * 10) / 10, ml: [p.product_quantity_unit, p.serving_quantity_unit].includes('ml') ? 1 : 0, one: g(p.serving_quantity, 1000), all: g(p.product_quantity, 5000) }, diet: /en:non-vegetarian/.test(t) ? 'n' : 'v', odd };
}
export const unit = per => per.ml ? 'ml' : 'g';
/** What to suggest first: a small pack is eaten whole, a big one by the serving. */
export const firstAmount = per => per.all && per.all <= 60 ? per.all : per.one || (per.all && per.all <= 200 ? per.all : 0) || (per.ml ? 200 : 30);
/** Calories with the same 10% margin as every other dish. */
export const portion = (per, g) => ({ u: (g === per.all ? '1 pack, ' : '') + g + ' ' + unit(per), k: safeK(per.k * g / 100), p: Math.round(per.p * g / 10) / 10 });
