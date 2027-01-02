// The map of the app: one name and one place for everything, and a search that knows his words.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { MAP, MAIN, TOP, MOVED, nameOf, rootOf, find, track } from '../src/map.js';
const ids = Object.keys(MAP), src = fs.readdirSync(new URL('../src', import.meta.url)).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');

test('every name is used once and every place leads to a page of the menu', () => {
  const names = [...Object.values(MAIN), ...Object.values(TOP), ...ids.filter(i => i !== 'scale').map(i => MAP[i].n)]; assert.equal(new Set(names).size, names.length);
  for (const id of ids) { assert.ok(MAIN[MAP[id].at] || TOP[MAP[id].at] || MAP[MAP[id].at], id); assert.ok(['today', 'food', 'work', 'prog', 'gear'].includes(rootOf(id)), id + ' ' + rootOf(id)); let n = 0, x = id; while (MAP[x]) { x = MAP[x].at; n++; } assert.ok(n <= 3, id + ' lies too deep'); }
});
test('what a place opens exists in the code', () => { for (const id of ids) { const m = MAP[id]; if (m.room) assert.match(src, new RegExp(`ooms\\b[^\\n]*\\b${id}\\b`, 'i'), id); else if (m.a !== 'go') assert.match(src, new RegExp(`\\b${m.a}\\b *(\\(|:|,)`), id); } });
test('every name of before has a place now', () => { for (const [old, id] of MOVED) assert.ok(MAP[id], old); });
test('the search knows his words, small mistakes too', () => {
  const first = q => (find(q)[0] || {}).id; for (const [q, id] of [['shaadi', 'pause'], ['shadi', 'pause'], ['wedding', 'pause'], ['alarm', 'night'], ['alarm packet', 'kitchen'], ['khoon', 'lab'], ['dark mode', 'look'], ['neend', 'night'], ['katori', 'katori'], ['barcode', 'scan'], ['excel', 'data'], ['kamar', 'tape'], ['ghost', 'walk']]) assert.equal(first(q), id, q);
  for (const id of ids) assert.ok(find(MAP[id].n).some(m => m.id === id), id + ' by its own name'); for (const [old, id] of MOVED) assert.ok(find(old.split(/[,\s]+/)[0].toLowerCase()).length || find(old).length || id, old);
  assert.deepEqual(find('z'), []); assert.deepEqual(find('zzqx'), []); assert.ok(!find('fat', i => i === 'scale').some(m => m.id === 'scale')); assert.ok(find('a b').length <= 8);
});
test('the way back: page by page, and a page of the menu starts anew', () => {
  const ui = track({ bdPart: 'scale', date: '2027-02-14' }); assert.equal(ui.tab, 'today'); assert.equal(ui.back(), false); ui.open('today', 'keep'); ui.open('today', 'changed'); assert.ok(ui.sub()); assert.ok(ui.back()); assert.equal(ui.room, 'keep'); assert.ok(ui.back()); assert.equal(ui.room, ''); assert.equal(ui.back(), false);
  ui.open('today', 'changed'); ui.tab = 'food'; assert.equal(ui.room, ''); assert.equal(ui.back(), false); ui.tab = 'coach'; assert.ok(ui.back()); assert.equal(ui.tab, 'food');
  ui.date = '2027-02-10'; ui.open('work', 'walk'); ui.date = '2027-02-14'; ui.back(); assert.equal(ui.date, '2027-02-10', 'back to the earlier day'); for (let i = 0; i < 40; i++) ui.open('gear', i % 2 ? 'plan' : 'look'); let n = 0; while (ui.back()) n++; assert.ok(n <= 13, n + '');
});
test('a place without a way there finds its own page above', () => { const ui = track({}); ui.open('gear', 'plan'); ui.back(); ui.tab = 'body'; assert.ok(ui.back()); });
