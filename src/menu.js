// The words on a picture of a menu or a food order -> dishes with numbers. Pure, so the tests can call it. The picture itself never reaches this file.
import { FOODS, NORM, safeK } from './foods.js';

// Dishes a restaurant has and the home list has not. Typical estimates for the portion named; the usual 10% comes on top, like in foods.js.
// id | name | portion | kcal | protein g | v veg, e egg, n non-veg | group | other words for it
const RAW = `
kadaipaneer|Kadai paneer|1 katori, 150 g|330|12|v|sabzi|karahi kadhai
shahipaneer|Shahi paneer|1 katori, 150 g|370|11|v|sabzi|
paneertikka|Paneer tikka|1 plate, 6 pieces|330|19|v|snack|
paneertikkamasala|Paneer tikka masala|1 katori, 150 g|350|12|v|sabzi|
chillipaneer|Chilli paneer|1 plate|480|18|v|snack|
paneerroll|Paneer roll|1 roll|430|14|v|snack|
paneerbiryani|Paneer biryani|1 plate, 300 g|580|17|v|rice|
paneergravy|Paneer curry|1 katori, 150 g|340|12|v|sabzi|
paneerstarter|Paneer starter|1 plate|430|18|v|snack|
mushroommasala|Mushroom masala|1 katori, 150 g|210|5|v|sabzi|matar mushroom
korma|Navratan korma|1 katori, 150 g|300|6|v|sabzi|veg korma
dumaloo|Dum aloo|1 katori, 150 g|270|3|v|sabzi|kashmiri
vegcurry|Veg curry|1 katori, 150 g|210|4|v|sabzi|veg kolhapuri handi jalfrezi
vegmanchurian|Veg manchurian|1 plate, 6 pieces|400|7|v|snack|
gobimanchurian|Gobi manchurian|1 plate|430|7|v|snack|gobhi
honeypotato|Honey chilli potato|1 plate|540|6|v|snack|chilli potato
harabhara|Hara bhara kebab|1 plate, 6 pieces|320|8|v|snack|kabab
springroll|Veg spring roll|1 piece|120|2|v|snack|
vegthali|Veg thali|1 thali|900|25|v|rice|
nonvegthali|Non-veg thali|1 thali|1150|42|n|rice|chicken mutton fish
garlicnaan|Garlic naan|1 piece|330|9|v|bread|
cheesenaan|Cheese naan|1 piece|410|13|v|bread|
lachha|Lachha paratha|1 piece|300|6|v|bread|laccha
kulcha|Kulcha|1 piece|290|7|v|bread|
rumali|Rumali roti|1 piece|190|5|v|bread|roomali
missi|Missi roti|1 piece|180|6|v|bread|
bhatura|Bhatura|1 piece|300|6|v|bread|bhature
eggfriedrice|Egg fried rice|1 plate, 300 g|560|15|e|rice|
chickenfriedrice|Chicken fried rice|1 plate, 320 g|600|21|n|rice|
schezwanrice|Schezwan rice|1 plate, 300 g|560|10|v|rice|szechwan sezwan fried
schezwannoodles|Schezwan noodles|1 plate, 300 g|560|10|v|snack|szechwan sezwan
eggbiryani|Egg biryani|1 plate, 330 g|600|20|e|rice|
lemonrice|Lemon rice|1 katori, 150 g|250|4|v|rice|
chickentikka|Chicken tikka|1 plate, 6 pieces|310|38|n|nonveg|
malaitikka|Chicken malai tikka|1 plate, 6 pieces|430|37|n|nonveg|
chickentikkamasala|Chicken tikka masala|1 katori, 150 g|340|22|n|nonveg|
kadaichicken|Kadai chicken|1 katori, 150 g|310|22|n|nonveg|karahi kadhai
chickenkorma|Chicken korma|1 katori, 150 g|360|21|n|nonveg|
chicken65|Chicken 65|1 plate|460|31|n|snack|
lollipop|Chicken lollipop|1 piece|140|9|n|snack|
chickenseekh|Chicken seekh kebab|1 plate, 4 pieces|340|28|n|nonveg|kabab
chickenmanchurian|Chicken manchurian|1 plate|480|26|n|snack|
friedchicken|Fried chicken|1 piece|300|19|n|snack|crispy
wings|Chicken wings|1 plate, 6 pieces|500|32|n|snack|
nuggets|Chicken nuggets|6 pieces|300|14|n|snack|popcorn
chickenstarter|Chicken starter|1 plate|450|30|n|snack|
chickenburger|Chicken burger|1 piece|470|20|n|snack|zinger
chickensandwich|Chicken sandwich|1 piece|350|18|n|breakfast|
chickenpizza|Chicken pizza|1 slice|280|13|n|snack|
muttonkorma|Mutton korma|1 katori, 150 g|400|20|n|nonveg|
roganjosh|Mutton rogan josh|1 katori, 150 g|370|21|n|nonveg|
muttonseekh|Mutton seekh kebab|1 plate, 4 pieces|400|26|n|nonveg|kabab galouti
fishtikka|Fish tikka|1 plate, 6 pieces|320|34|n|nonveg|
fishfinger|Fish fingers|1 plate, 6 pieces|400|20|n|snack|finger
vegroll|Veg roll|1 roll|350|7|v|snack|kathi frankie wrap
shawarma|Chicken shawarma|1 roll|500|24|n|snack|
chickensoup|Chicken soup|1 bowl|130|9|n|snack|
hotsour|Hot and sour soup|1 bowl|110|3|v|snack|
manchow|Manchow soup|1 bowl|150|3|v|snack|
cornsoup|Sweet corn soup|1 bowl|130|3|v|snack|
tomatosoup|Tomato soup|1 bowl|130|2|v|snack|
oniondosa|Onion dosa|1 piece|240|5|v|breakfast|
ravadosa|Rava dosa|1 piece|250|5|v|breakfast|
paneerdosa|Paneer dosa|1 piece|370|11|v|breakfast|
cheesedosa|Cheese dosa|1 piece|360|9|v|breakfast|
uttapam|Uttapam|1 piece|260|6|v|breakfast|uthappam
idlivada|Idli and vada|1 plate|290|8|v|breakfast|
garlicbread|Garlic bread|1 plate, 4 pieces|400|9|v|snack|
friedmomo|Fried momo|1 piece|75|2|v|snack|chicken kurkure
nachos|Nachos|1 plate|480|8|v|snack|
masalapapad|Masala papad|1 piece|95|2.5|v|snack|
caesar|Caesar salad|1 bowl|370|10|v|fruit|
brownie|Brownie|1 piece|370|4|v|sweet|
brownieice|Brownie with ice cream|1 plate|510|7|v|sweet|sizzling sizzler
waffle|Waffle|1 piece|440|7|v|sweet|
pastry|Pastry|1 piece|300|3.5|v|sweet|
rasmalai|Rasmalai|1 piece|170|5|v|sweet|ras malai
kulfi|Kulfi|1 piece|200|4|v|sweet|
falooda|Falooda|1 glass|420|8|v|sweet|faluda
shake|Milkshake|1 glass, 300 ml|400|8|v|drink|chocolate strawberry oreo kitkat vanilla shake thickshake
mangoshake|Mango shake|1 glass, 300 ml|290|7|v|drink|
bananashake|Banana shake|1 glass, 300 ml|280|8|v|drink|
coldcoffee|Cold coffee|1 glass, 300 ml|260|6|v|drink|iced frappe
smoothie|Smoothie|1 glass, 300 ml|230|5|v|drink|
mojito|Mojito or cooler|1 glass|140|0|v|drink|virgin mint blue
limesoda|Fresh lime soda|1 glass|100|0|v|drink|sweet
buttermilk|Butter milk|1 glass|50|2.5|v|drink|buttermilk chach
vadapav|Vada pav|1 piece|300|7|v|snack|
dahivada|Dahi vada|1 plate, 2 pieces|260|8|v|snack|bhalla bada
rajmachawal|Rajma chawal|1 plate, 350 g|480|14|v|rice|rice
cholechawal|Chole chawal|1 plate, 350 g|510|14|v|rice|rice
kadhichawal|Kadhi chawal|1 plate, 350 g|450|10|v|rice|rice
dalchawal|Dal chawal|1 plate, 350 g|430|13|v|rice|rice
eggchickenroll|Egg chicken roll|1 roll|580|26|n|snack|double
littichokha|Litti chokha|1 plate, 2 litti|540|15|v|bihari|
idlisambar|Idli sambar|1 plate, 2 idli|250|9|v|breakfast|
`;
/** Several pieces are one usual order, so the first tap adds that many. */
const FIRST = { vegmomo: 8, chickenmomo: 8, x_friedmomo: 8, idli: 2, pizza: 2, x_chickenpizza: 2, vada: 2, x_lollipop: 4, chickengrill: 2, x_springroll: 2, gulabjamun: 2, rasgulla: 2, pakora: 6, pav: 2 };
/** The picture of a dish whose name alone would lead to a wrong one ("Paneer roll" is a roll). */
const PIC = Object.fromEntries(`paneer: paneertikkamasala paneergravy paneerstarter;roll: paneerroll shawarma eggchickenroll;biryani: paneerbiryani eggbiryani;fries: honeypotato;naan: cheesenaan;pulao: eggfriedrice chickenfriedrice schezwanrice lemonrice;kebab: chickentikka malaitikka chickenseekh muttonseekh fishtikka;burger: chickenburger;sandwich: chickensandwich;pizza: chickenpizza;soup: chickensoup cornsoup tomatosoup;dosa: paneerdosa cheesedosa;chickenleg: chicken65 lollipop friedchicken wings chickenstarter;fried: nuggets fishfinger;chaas: buttermilk;greenjuice: mojito;nimbu: limesoda;shake: coldcoffee`.split(';').flatMap(l => { const [p, w] = l.split(': '); return w.split(' ').map(x => [x, p]); }));
export const MORE = RAW.trim().split('\n').map(l => { const [id, n, u, k, p, diet, g, al] = l.split('|'); return { id: 'x_' + id, n, u, k: safeK(+k), p: +p, diet, g, al: al || '', ...(PIC[id] ? { pic: PIC[id] } : {}), more: 1 }; });
export const firstQty = f => FIRST[f.id] || 1;
/** Home numbers with the oil of a restaurant. Dishes of your own and the list above already say what they are. */
export const OUTSIDE = 1.2;
const PLATED = new Set(['friedrice', 'vegbiryani', 'chickenbiryani', 'muttonbiryani', 'eggroll', 'chickenroll', 'chilli', 'chowmein', 'eggchowmein', 'chickenchowmein', 'pasta', 'cholebhature', 'pavbhaji', 'butterchicken', 'paneermasala', 'malaikofta', 'dalmakhani', 'alootikki', 'pulao']);   // already counted the way a restaurant makes them
export const asOut = f => f.oil && f.g !== 'mine' && !PLATED.has(f.id) ? { ...f, k: Math.ceil(f.k * OUTSIDE / 5) * 5, oil: false } : f;

// ---------- one line of text ----------
// These words say how, not what.
const DECOR = new Set('special spl classic signature regular reg full half medium large small mini jumbo new bestseller must try spicy dry gravy style fresh hot home homestyle boneless bone piece pieces pcs pc plate plates bowl glass katori portion serves serve with without and in of the a on our chef chefs choice authentic desi royal delight deluxe premium super amritsari punjabi mughlai hyderabadi lucknowi awadhi kolkata bihari patna dilli delhi indian chinese combo single extra plain tawa steam steamed crispy'.split(' ').map(NORM));
const BUSY = /\b(total|subtotal|gst|tax(es)?|delivery|discount|coupon|offers?|off|bill|payment|paid|pay|cart|checkout|address|rating|ratings|reviews?|mins?|minutes|kms?|order (id|now|summary|placed|details)|table|phone|mobile|open|closes?|recommended|customi[sz]able|bestseller|filters?|search|menu|view|track|help|support|save|free|packing|charges?|platform|donat|tip|invoice|fssai|welcome|thank|ready to cook|add items?|instructions?|apply|continue|proceed|similar|restaurants?|items?|categor(y|ies)|starters?|main course|mains|beverages?|desserts?|breads?|quick bites|sort|pure veg|top picks|repeat|reorder|re-?order|(mineral|bottled?|packaged|drinking) water|water bottle)\b/i;
const toks = s => NORM(String(s).replace(/Mc(?=[A-Z])/g, '').replace(/\bnon[\s-]*veg(etarian)?\b/gi, 'nonveg')).split(/\s+/).filter(Boolean).map(w => w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
// The last word of a name says what it is: an "Aloo tikki burger" is a burger.
const HEAD = new Set(toks('burger pizza biryani roll wrap sandwich thali soup shake milkshake dosa paratha naan kulcha rice pulao noodles chowmein momo pasta salad raita fries juice cake brownie pakoda omelette bhurji tikka kofta korma chaat pav platter'));
const names = new Map(), partsOf = f => { let x = names.get(f.id + f.n); if (!x) { const n = toks(f.n).filter(w => !['or', 'and', 'with', 'weg'].includes(w)); x = { n, need: n.filter(w => !DECOR.has(w)), al: new Set(toks((f.al || '') + ' ' + (f.g === 'mine' ? '' : ''))) }; names.set(f.id + f.n, x); } return x; };
// A food that is only one plain word (paneer, butter, egg) must stand alone: "Paneer something" is another dish.
const PLAIN = new Set(['paneer', 'butter', 'cheese', 'milk', 'tonedmilk', 'egg', 'eggwhite', 'sugar', 'honey', 'ghee', 'rice', 'brownrice', 'bread', 'mango', 'banana', 'apple', 'orange', 'papaya', 'guava', 'pineapple', 'grapes', 'cashew', 'dates', 'chocolate', 'beans', 'gobhi', 'palak', 'kaddu', 'karela', 'baingan', 'lauki', 'chutney', 'achar', 'coffee', 'chai', 'beer', 'egg', 'cake', 'kheera', 'liver', 'keema', 'soyabean', 'chilli', 'dahi', 'kathal', 'coconut', 'watermelon', 'pomegranate', 'almonds', 'chips', 'peanuts', 'biscuit', 'gud', 'raisins', 'walnut', 'sprouts', 'burger', 'pizza', 'pasta', 'roti', 'naan', 'paratha', 'puri', 'salad']);
/** When no dish has this name: the kind of dish it is. [all of these words, one dish] The first that fits wins. */
const KIND = [['non veg biryani', 'chickenbiryani'], ['non veg fried rice', 'x_chickenfriedrice'], ['non veg noodle', 'chickenchowmein'], ['non veg chowmein', 'chickenchowmein'], ['non veg momo', 'chickenmomo'], ['non veg soup', 'x_chickensoup'], 
  ['chicken biryani', 'chickenbiryani'], ['mutton biryani', 'muttonbiryani'], ['egg biryani', 'x_eggbiryani'], ['paneer biryani', 'x_paneerbiryani'], ['biryani', 'vegbiryani'], ['chicken fried rice', 'x_chickenfriedrice'], ['egg fried rice', 'x_eggfriedrice'], ['fried rice', 'friedrice'], ['pulao', 'pulao'],
  ['chicken noodles', 'chickenchowmein'], ['chicken hakka noodles', 'chickenchowmein'], ['egg hakka noodles', 'eggchowmein'], ['egg noodles', 'eggchowmein'], ['chicken chowmin', 'chickenchowmein'], ['egg chowmin', 'eggchowmein'], ['hakka noodles', 'chowmein'], ['noodles', 'chowmein'], ['chowmin', 'chowmein'], ['chowmein', 'chowmein'], ['hakka', 'chowmein'],
  ['chicken pizza', 'x_chickenpizza'], ['pepperoni', 'x_chickenpizza'], ['margherita pizza', 'pizza'], ['farmhouse pizza', 'pizza'], ['cheese pizza', 'pizza'], ['pizza', 'pizza'], ['chicken burger', 'x_chickenburger'], ['burger', 'burger'], ['chicken sandwich', 'x_chickensandwich'], ['sandwich', 'sandwich'], ['chicken roll', 'chickenroll'], ['egg roll', 'eggroll'], ['paneer roll', 'x_paneerroll'], ['spring roll', 'x_springroll'], ['chicken wrap', 'chickenroll'], ['chicken frankie', 'chickenroll'], ['shawarma', 'x_shawarma'], ['roll', 'x_vegroll'], ['wrap', 'x_vegroll'], ['frankie', 'x_vegroll'],
  ['fried momo', 'x_friedmomo'], ['kurkure momo', 'x_friedmomo'], ['chicken momo', 'chickenmomo'], ['momo', 'vegmomo'], ['momos', 'vegmomo'], ['chicken manchurian', 'x_chickenmanchurian'], ['manchurian', 'x_vegmanchurian'], ['dosa', 'masaladosa'], ['uttapam', 'x_uttapam'], ['idli', 'idli'], ['vada', 'vada'],
  ['chicken thali', 'x_nonvegthali'], ['mutton thali', 'x_nonvegthali'], ['fish thali', 'x_nonvegthali'], ['thali', 'x_vegthali'], ['naan', 'butternaan'], ['kulcha', 'x_kulcha'], ['paratha', 'paratha'], ['roti', 'tandoori'],
  ['chicken soup', 'x_chickensoup'], ['soup', 'soup'], ['caesar', 'x_caesar'], ['green salad', 'salad'], ['salad', 'salad'], ['raita', 'raita'], ['fries', 'fries'], ['pasta', 'pasta'], ['penne', 'pasta'], ['spaghetti', 'pasta'], ['macaroni', 'pasta'], ['nachos', 'x_nachos'], ['maggi', 'maggi'], ['chaat', 'chaat'], ['bhel', 'chaat'], ['golgappa', 'panipuri'],
  ['shake', 'x_shake'], ['milkshake', 'x_shake'], ['cold coffee', 'x_coldcoffee'], ['iced', 'x_coldcoffee'], ['frappe', 'x_coldcoffee'], ['latte', 'coffee'], ['cappuccino', 'coffee'], ['coffee', 'coffee'], ['tea', 'chai'], ['chai', 'chai'], ['mojito', 'x_mojito'], ['cooler', 'x_mojito'], ['mocktail', 'x_mojito'], ['soda', 'x_limesoda'], ['juice', 'juice'], ['lassi', 'lassi'], ['smoothie', 'x_smoothie'], ['coke', 'colddrink'], ['pepsi', 'colddrink'], ['sprite', 'colddrink'],
  ['chocolate brownie', 'x_brownie'], ['brownie', 'x_brownie'], ['waffle', 'x_waffle'], ['pastry', 'x_pastry'], ['cake', 'cake'], ['ice cream', 'icecream'], ['sundae', 'icecream'], ['kulfi', 'x_kulfi'],
  ['paneer tikka', 'x_paneertikka'], ['paneer 65', 'x_paneerstarter'], ['paneer pakoda', 'x_paneerstarter'], ['paneer kebab', 'x_paneertikka'], ['paneer', 'x_paneergravy'], ['mushroom', 'x_mushroommasala'], ['kofta', 'malaikofta'], ['korma', 'x_korma'],
  ['mutton kebab', 'x_muttonseekh'], ['chicken kebab', 'x_chickenseekh'], ['chicken tikka', 'x_chickentikka'], ['chicken tandoori', 'chickengrill'], ['chicken grilled', 'chickengrill'], ['chicken fried', 'x_friedchicken'], ['chicken crispy', 'x_friedchicken'], ['chicken wings', 'x_wings'], ['chicken popcorn', 'x_nuggets'], ['chicken chilli', 'chilli'], ['chicken pakoda', 'x_chickenstarter'], ['chicken 65', 'x_chicken65'], ['chicken masala', 'chickencurry'], ['mix weg', 'mixveg'], ['mixed weg', 'mixveg'], ['chicken', 'chickencurry'], ['murg', 'chickencurry'], ['murgh', 'chickencurry'], ['mutton', 'muttoncurry'], ['gosht', 'muttoncurry'], ['fish fry', 'fishfry'], ['fish', 'fishcurry'], ['prawn', 'prawn'], ['egg curry', 'eggcurry'], ['anda', 'eggcurry'], ['omelette', 'omelette'], ['kebab', 'x_harabhara'], ['dal', 'dalfry'], ['aloo', 'aloosabzi'], ['weg', 'x_vegcurry'],
].map(([w, id]) => [toks(w), id]);
const LISTED = new Map([...FOODS, ...MORE].map(f => [f.id, f])); export const listed = id => LISTED.get(id);
const MEAT = new Set(toks('chicken mutton fish prawn murgh murg gosht egg anda keema lamb seekh nonveg')), meaty = w => w.some(x => MEAT.has(x));
/**
 * The best dish for one name. own: dishes of the user. Returns { f, sure } or null.
 * sure: every word that matters is in the name of the dish. If not, it is the same kind of dish and marked as a guess.
 */
export function dishFor(text, own = []) {
  const w = toks(text), core = w.filter(x => !DECOR.has(x) && x !== 'weg'), set = new Set(w); if (!core.length && !set.has('weg') || w.join('').length < 3) return null; const last = core[core.length - 1], headed = HEAD.has(last) && last;
  let best = null; for (const f of [...own, ...FOODS, ...MORE]) {
    const x = partsOf(f); if (!x.need.length || (headed && !x.n.includes(headed) && !x.al.has(headed))) continue; const hit = x.need.filter(q => set.has(q)).length, viaAl = core.filter(q => x.al.has(q)).length;
    let score = 0; if (hit === x.need.length) { const left = core.filter(q => !x.n.includes(q) && !x.al.has(q)).length; if (PLAIN.has(f.id) && left) continue; score = hit * 4 + viaAl - left * 1.5 + (left ? 0 : 3); }
    else if (viaAl && core.every(q => x.al.has(q) || x.n.includes(q))) score = 2 + viaAl * 2 + hit * 2; else continue;   // "Chapati", "Kadhai paneer"
    if (f.g === 'mine') score += .5; if (!best || score > best.score) best = { f, score, left: core.filter(q => !x.n.includes(q) && !x.al.has(q)) };
  }
  if (best && best.left.length && meaty(best.left)) best = null;   // "Chicken lemon rice" is not lemon rice
  const kind = () => { const k = KIND.find(([q]) => q.every(x => set.has(x))), f = k && LISTED.get(k[1]); return f && { f, sure: core.every(x => k[0].includes(x)) }; };
  if (best && !best.left.length) return { f: best.f, sure: true };
  if (best && best.score >= 6) return { f: best.f, sure: best.left.length < 2 };
  const k = kind(); return k ? k : best && best.score > 2 ? { f: best.f, sure: false } : null;
}
/** The key under which a corrected dish is remembered. */
export const dishKey = s => toks(s).join('_').replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 48);

// ---------- the whole picture ----------
const TITLE = /^(?:(?:non|pure)?[\s-]*veg(?:etarian)?|good|(?:(?:indian|chinese|south indian|north indian|veg|non[\s-]*veg|hot|cold|fresh|special)\s+)?(?:soups?|salads?|rice|noodles?|pasta|breads?|rolls|wraps|burgers|pizzas?|sandwiches|momos|snacks|sweets|drinks|shakes|juices|thalis?|biryanis?|pulaos?|dals?|curries|gravies|kebabs?|tandoor|raitas?|parathas|rotis|naans|sizzlers|combos)(?:\s*(?:&|and|\/|,)\s*[a-z ]+)?)$/i;   // headings of a printed menu, when no price stands next to them
const PRICE = /^(?:₹|rs\.?|inr|[?€£%zR]{1,2})?\s*(\d{2,4})(?:[.,]\d{1,2})?(?:\s*\/\s*-?\s*\d{2,4})?\s*(?:\/-|\/)?$/i, tidy = s => s.replace(/^[^\p{L}\p{N}(]+|[^\p{L}\p{N})]+$/gu, '').replace(/\s+/g, ' ').trim();
/** Dish names are written with capitals. A line of small words tells what is in it. */
const titled = s => { const w = s.split(' ').filter(x => /[A-Za-z]/.test(x)); if (!w.length || w.length > 8) return false; const up = w.filter(x => /^[^A-Za-z]*[A-Z0-9]/.test(x)).length; return up / w.length >= (w.length < 3 ? .5 : .6) || (w.length < 4 && up > 0 && /^[A-Z]/.test(w[0])); };
/** words: [[text, x, y, w, h, line]]. known: what the user corrected before, { key: { f, q } }. find: id -> dish. Returns { list: [{ key, n, f, sure, q, price }], order } */
export function readMenu({ words = [], w: W = 1000, typed = 0 } = {}, { own = [], known = {}, find = listed, veg = false } = {}) {
  if (words.filter(w => /^(bmi|visceral|obesity|skeletal|bmr|metabolism|subcutaneous)$/i.test(w[0])).length > 2) return { list: [], order: false };   // a body report is no menu
  const lines = {}; for (const [s, x, y, w, h, l] of words) (lines[l] = lines[l] || []).push({ s: String(s).replace(/^l(?=ce|dl|dl?i\b)/, 'I'), x, y, w, h });   // the reader takes a big I for a small l
  const T = []; for (const l of Object.values(lines)) { l.sort((a, b) => a.x - b.x); let o = null; for (const p of l) { if (o && p.x - (o.x + o.w) < Math.max(o.h, p.h) * 1.5) { o.s += ' ' + p.s; const y = Math.min(o.y, p.y); o.h = Math.max(o.y + o.h, p.y + p.h) - y; o.y = y; o.w = p.x + p.w - o.x; } else { o = { ...p }; T.push(o); } } }
  T.sort((a, b) => a.y - b.y || a.x - b.x); const prices = [];
  for (const t of T) {
    let s = t.s.replace(/[•●▪■◉⬤★☆|]/g, ' '); const pr = PRICE.exec(s.trim()); if (pr) { t.off = 1; prices.push({ ...t, v: +pr[1] > 3000 && pr[1][0] === '7' ? +pr[1].slice(1) : +pr[1] }); continue; }
    const tail = /^(.*?\p{L}.*?)[\s.…·:-]+(?:₹|rs\.?|inr)?\s*(\d{2,4})(?:[.,]\d{2})?(?:\s*\/\s*-?\s*\d{2,4})?\s*(?:\/-|\/)?$/iu.exec(s); if (tail && !/\b\d{2}$/.test(tail[1]) && !(/chicken|paneer/i.test(tail[1]) && tail[2] === '65')) { s = tail[1]; t.price = +tail[2]; }
    const q = /^\s*(?:qty:?\s*)?(\d{1,2})\s*[xX×*]\s+(?=\S)/.exec(s) || /\s[xX×]\s*(\d{1,2})\s*$/.exec(s) || /\bqty:?\s*(\d{1,2})\s*$/i.exec(s); if (q && +q[1] && +q[1] <= 20) { t.q = +q[1]; s = s.replace(q[0], ' '); }
    t.t = tidy(s.replace(/[([{][^)\]}]*[)\]}]?/g, ' ').replace(/^\s*\d{1,2}[.)]\s+/, ''));
  }
  const nearP = t => { if (t.price) return { v: t.price, y: t.y }; const m = t.y + t.h / 2, mid = p => Math.abs(p.y + p.h / 2 - m), near = prices.filter(p => (p.x > t.x && mid(p) < t.h * .8 && !T.some(o => o !== t && o.t && o.x > t.x + t.w * .5 && o.x < p.x && mid(o) < t.h * .8)) || (Math.abs(p.x - t.x) < W * .06 && p.y > t.y && p.y - (t.y + t.h) < t.h * 3.2)).sort((a, b) => Math.abs(a.y - t.y) - Math.abs(b.y - t.y))[0]; return near || null; }, priceOf = t => { const p = nearP(t); return p ? p.v : 0; };
  const list = [], seen = new Set(), look = s => { const k = known[dishKey(s)], f = k && k.f && find(k.f); return f ? { f, sure: true, q: k.q, mine: 1 } : dishFor(s, own); };
  for (let i = 0; i < T.length; i++) {
    const t = T[i]; if (t.off || !t.t || !/\p{L}{3}/u.test(t.t) || BUSY.test(t.t) || !titled(t.t) || (t.t.match(/,/g) || []).length > 1) continue;
    let n = t.t, d = look(n), price = priceOf(t); if (!typed && !price && !t.q && TITLE.test(n)) continue;
    // a long name can go on in the next line
    const b = T.slice(i + 1, i + 6).find(x => !x.off && x.t && Math.abs(x.x - t.x) < W * .02 && x.y > t.y + t.h * .5 && x.y - (t.y + t.h) < t.h * .7 && Math.abs(x.h - t.h) < t.h * .35);
    if (b && !t.price && !b.q && titled(b.t) && !BUSY.test(b.t) && b.t.split(' ').length < 4) { const j = `${n} ${b.t}`, e = look(j), alone = look(b.t), pt = nearP(t), pb = nearP(b), one = pb && (!pt || pt.y === pb.y && pt.v === pb.v) && pb.y > b.y + b.h * .5; // one price below both lines: one dish
      if (one ? e || !d : e && e.sure && (!d || !d.sure) && (!alone || !alone.sure || !pt || !pb)) { d = e && (e.sure || !d || !d.sure) ? e : d; n = j; price = price || priceOf(b); b.off = 1; if (b.q) t.q = b.q; } }
    if (!d && !typed && !(price >= 20 && price <= 3000)) continue;   // a name nobody knows counts only with a price
    if (d && !d.sure && !d.mine && !price && !t.q && toks(n).length > 5) continue;
    if (veg && (d && d.f.diet === 'n' || meaty(toks(n)))) continue; const key = dishKey(n); if (!key || seen.has(key)) continue; seen.add(key);
    list.push({ key, n: n.replace(/\b([A-Z])([A-Z]+)\b/g, (_, a, z) => a + z.toLowerCase()).slice(0, 60), f: d ? (d.mine || d.f.g === 'mine' ? d.f : asOut(d.f)) : null, sure: !!(d && d.sure), q: t.q || (d && d.q) || 0, price });
  }
  const counted = T.filter(t => t.q).length, order = counted > 0 && counted >= list.filter(x => x.f).length * .6;
  return { list, order };
}

// ---------- does it fit today? ----------
/** k: one portion, left: what is left today, day: the target of the day. 'yes', 'half' or 'big'. Never a word about good or bad food. */
export function fits(k, left, day) { const room = Math.min(Math.max(left, day * .08), day * .42); return k <= room ? 'yes' : k / 2 <= room ? 'half' : 'big'; }
/** The dish that fills best: most protein for its calories, from those that fit. */
export function bestOf(list, left, day) { const l = list.filter(x => x.f && x.sure && x.f.p >= 8 && x.f.k * firstQty(x.f) >= 120 && fits(x.f.k * firstQty(x.f), left, day) === 'yes'); return l.sort((a, b) => b.f.p / b.f.k - a.f.p / a.f.k)[0] || null; }
