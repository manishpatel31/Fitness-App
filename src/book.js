// Novels, one chapter a day. The free ones are files in books/ (out of copyright, made by tools/books.mjs). A book file of your own is read here on the device
// and stays on it: it is never uploaded. This file has no screen: text out of EPUB and TXT, cutting into days, and the place where own books are kept.
export const SHELF = [
  ['sherlock', 'The Adventures of Sherlock Holmes', 'Arthur Conan Doyle', 'Thriller', '#1F4E5F', 'Twelve cases. The most famous detective in the world.'], ['hound', 'The Hound of the Baskervilles', 'Arthur Conan Doyle', 'Horror and mystery', '#3B2F2F', 'A family curse, a dark moor and a howl at night.'],
  ['steps39', 'The Thirty-Nine Steps', 'John Buchan', 'Thriller', '#7A3E1D', 'A dead man in his flat, and five men on his heels.'], ['lodger', 'The Lodger', 'Marie Belloc Lowndes', 'Suspense', '#4A2545', 'The quiet guest upstairs goes out only at night.'],
  ['jekyll', 'Dr Jekyll and Mr Hyde', 'Robert Louis Stevenson', 'Horror', '#22402B', 'A good doctor, an evil friend, one door.'], ['dracula', 'Dracula', 'Bram Stoker', 'Horror', '#6E1423', 'Letters and diaries from the castle of the count.'],
  ['invisible', 'The Invisible Man', 'H. G. Wells', 'Horror', '#35507A', 'A stranger in bandages, and nothing under them.'], ['phantom', 'The Phantom of the Opera', 'Gaston Leroux', 'Horror and love', '#2B2B52', 'Somebody lives below the opera house.'],
  ['eighty', 'Around the World in Eighty Days', 'Jules Verne', 'Adventure', '#A3581B', 'A crazy bet. The road goes through India, too.'], ['home', 'The Home and the World', 'Rabindranath Tagore', 'Love story', '#8A2F4B', 'A wife, a husband and his friend, in Bengal.'],
  ['boat', 'Three Men in a Boat', 'Jerome K. Jerome', 'Comedy', '#2F6B7A', 'Three lazy friends, a dog and a tin without an opener.'], ['oz', 'The Wonderful Wizard of Oz', 'L. Frank Baum', 'Easy English', '#2E7D4F', 'Short chapters and simple words. Good to begin with.'],
].map(([id, n, by, g, col, x]) => ({ id, n, by, g, col, x }));
export const MAX = 3200;
const words = s => (s.match(/\S+/g) || []).length, NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
const decode = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => { if (e[0] === '#') { const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; } return NAMED[e] || m; });
/** The words of a page of a book: { title, p: [paragraphs] }. No HTML is left in them. */
export function pageText(html) {
  let b = String(html).replace(/<!--[\s\S]*?-->/g, '').replace(/<(head|script|style|svg)\b[\s\S]*?<\/\1>/gi, '').replace(/<a\b[^>]*noteref[^>]*>[\s\S]*?<\/a>/gi, '').replace(/[\u2060\ufeff\u00ad]/g, ''); const flat = s => decode(s.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
  const g = /<hgroup\b[\s\S]*?<\/hgroup>|<h[12]\b[\s\S]*?<\/h[12]>/i.exec(b); let title = ''; if (g && flat(b.slice(0, g.index)).length < 200) { title = flat(g[0].replace(/<\/(h\d|p)>/gi, ' ')); b = b.slice(0, g.index) + b.slice(g.index + g[0].length); }
  return { title: title.slice(0, 120), p: b.replace(/\s+/g, ' ').replace(/<br\s*\/?>|<\/(p|div|h\d|li|tr|blockquote|section|header|footer)>/gi, '\n').replace(/<[^>]*>/g, '').split('\n').map(x => decode(x).replace(/\s+/g, ' ').trim()).filter(Boolean) };
}
/** Cuts one chapter into days when it is long: [[name, 'part 1 of 2', text]]. */
export function cut(name, p, max = MAX) {
  const all = p.reduce((a, q) => a + words(q), 0), n = Math.max(1, Math.ceil(all / max)), parts = [[]]; let sum = 0; for (const q of p) { if (parts.length < n && sum >= all * parts.length / n) parts.push([]); parts[parts.length - 1].push(q); sum += words(q); }
  return parts.filter(x => x.length).map((x, i, l) => [name, l.length > 1 ? `part ${i + 1} of ${l.length}` : '', x.join('\n')]);
}
/** A very short chapter is read together with the next one (the last one with the one before), so that no day has only a few lines. */
export function join(c, min = 400) {
  const out = [], two = (a, b) => [[a[0], b[0]].filter(Boolean).join(' and ').slice(0, 120), b[1] || a[1], [a[2], b[0], b[2]].filter(Boolean).join('\n')]; let wait = null;
  for (const x of c) { const y = wait ? two(wait, x) : x; if (words(y[2]) < min) wait = y; else { out.push(y); wait = null; } } if (wait) out.push(out.length ? two(out.pop(), wait) : wait); return out;
}
export const minutes = t => Math.max(1, Math.round(words(t) / 220));

// ---------- book files of your own ----------
const no = m => Object.assign(new Error(m), { plain: 1 }), str = b => new TextDecoder('utf-8').decode(b);
async function unzip(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let e = u8.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw no('This file is damaged or not an EPUB book.');
  const files = {}; let o = v.getUint32(e + 16, true); for (let i = v.getUint16(e + 10, true); i > 0 && o + 46 <= u8.length && v.getUint32(o, true) === 0x02014b50; i--) { const l = v.getUint16(o + 28, true); files[str(u8.subarray(o + 46, o + 46 + l))] = { m: v.getUint16(o + 10, true), c: v.getUint32(o + 20, true), s: v.getUint32(o + 24, true), at: v.getUint32(o + 42, true) }; o += 46 + l + v.getUint16(o + 30, true) + v.getUint16(o + 32, true); }
  return { files, async read(name) { const f = files[name]; if (!f) return null; if (f.s > 3e7) throw no('This book is too big.'); const a = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), d = u8.subarray(a, a + f.c); if (!f.m) return str(d); return str(new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); } };
}
const attr = (t, a) => decode((new RegExp(`\\s${a}\\s*=\\s*["']([^"']*)["']`, 'i').exec(t) || [])[1] || '');
async function fromEpub(u8) {
  const z = await unzip(u8), box = await z.read('META-INF/container.xml'), opf = box && attr((/<(?:\w+:)?rootfile\b[^>]*>/i.exec(box) || [''])[0], 'full-path'), x = opf && await z.read(opf); if (!x) throw no('This file is damaged or not an EPUB book.');
  const enc = await z.read('META-INF/encryption.xml'); if (enc && /\.x?html?["']/i.test(enc)) throw no('This book is locked by the shop that sold it, so only their own app can open it.');
  const root = opf.includes('/') ? opf.slice(0, opf.lastIndexOf('/') + 1) : '', items = Object.fromEntries((x.match(/<(?:\w+:)?item\b[^>]*>/gi) || []).map(t => [attr(t, 'id'), t])), path = h => { const out = []; for (const s of (root + decodeURIComponent(h.split('#')[0])).split('/')) if (s === '..') out.pop(); else if (s && s !== '.') out.push(s); return out.join('/'); };
  const name = decode(((/<dc:title\b[^>]*>([\s\S]*?)<\/dc:title>/i.exec(x) || [])[1] || '').replace(/<[^>]*>/g, '')).trim(), by = decode(((/<dc:creator\b[^>]*>([\s\S]*?)<\/dc:creator>/i.exec(x) || [])[1] || '').replace(/<[^>]*>/g, '')).trim(), c = []; let keep = null;
  for (const t of x.match(/<(?:\w+:)?itemref\b[^>]*>/gi) || []) {
    const it = items[attr(t, 'idref')]; if (!it || !/html/i.test(attr(it, 'media-type')) || /\bnav\b/.test(attr(it, 'properties'))) continue; const h = await z.read(path(attr(it, 'href'))); if (!h) continue;
    const g = pageText(h), n = g.p.reduce((a, q) => a + words(q), 0), start = `${g.title} ${g.p.slice(0, 12).join(' ')}`.slice(0, 900); if (n < 1500 && /all rights reserved|copyright|table of contents|^\s*contents\b/i.test(start)) continue;
    if (n < 60) { if (g.title || n) keep = keep || g.title || g.p.join(' ').slice(0, 80); continue; } c.push(...cut(g.title || keep || '', g.p)); keep = null;
  }
  return { n: name, by, c };
}
function fromText(t) {
  const p = t.replace(/\r\n?/g, '\n').replace(/[\ufeff\u0000-\u0008]/g, ''), l = (/\n\s*\n/.test(p) ? p.split(/\n\s*\n/).map(x => x.replace(/\s*\n\s*/g, ' ')) : p.split('\n')).map(x => x.trim()).filter(Boolean), isHead = x => x.length < 80 && /^(chapter|part|prologue|epilogue|अध्याय)\b/i.test(x + ' '), c = []; let name = '', cur = [];
  const end = () => { if (cur.length && words(cur.join(' ')) > 60) c.push(...cut(name, cur)); cur = []; }; for (const x of l) if (isHead(x)) { end(); name = x; } else cur.push(x); end(); return { n: '', by: '', c };
}
/** Text of a PDF. pages: [[{ x, y, w, h, s }]] pieces of text as they stand on each page; marks: [{ n name, p page, y }] the chapter list of the file. */
export function fromPages(pages, marks = []) {
  const rows = pages.map(q => { const l = []; for (const i of q) { if (!i.s.trim() && !l.length) continue; const o = l[l.length - 1]; if (o && Math.abs(o.y - i.y) < Math.max(2, Math.min(o.h, i.h || o.h) * .5) && i.x >= o.x - 1) { o.s += (i.x - o.r > Math.max(1, o.h * .15) && !/\s$/.test(o.s) && !/^\s/.test(i.s) ? ' ' : '') + i.s; o.r = Math.max(o.r, i.x + i.w); o.h = Math.max(o.h, i.h); } else if (i.s.trim()) l.push({ x: i.x, y: i.y, r: i.x + i.w, h: i.h, s: i.s }); } return l.map(o => ({ ...o, s: o.s.replace(/\s+/g, ' ').trim() })); });
  // the same line at the top or bottom of many pages, and page numbers, are not part of the story
  const plain = s => s.replace(/\d+/g, '#').toLowerCase(), many = {}; for (const l of rows) for (const o of new Set([l[0], l[l.length - 1]])) if (o) many[plain(o.s)] = (many[plain(o.s)] || 0) + 1;
  const edge = (o, l) => many[plain(o.s)] >= Math.max(4, pages.length * .08) || (/^[-–| ]*(page )?\d{1,4}( of \d+)?[-–| ]*$/i.test(o.s) && l.length > 3 && !marks.some(m => m.n.trim() === o.s)), all = [];
  rows.forEach((l, p) => { while (l.length && edge(l[l.length - 1], l)) l.pop(); while (l.length && edge(l[0], l)) l.shift(); l.forEach((o, i) => all.push({ ...o, p, top: !i })); });
  const count = (f, few) => { const m = {}; for (const o of all) { const k = f(o); m[k] = (m[k] || 0) + 1; } const e = Object.entries(m).map(([k, v]) => [+k, v]).sort((a, b) => b[1] - a[1]); return few ? e : (e[0] || [0])[0]; };
  const size = count(o => Math.round(o.h)), body = all.filter(o => Math.abs(o.h - size) < 2), right = body.map(o => o.r).sort((a, b) => a - b)[Math.floor(body.length * .9)] || 0, gaps = {}; for (let i = 1; i < body.length; i++) if (body[i].p === body[i - 1].p) { const g = Math.round(body[i - 1].y - body[i].y); if (g > 0) gaps[g] = (gaps[g] || 0) + 1; } const gap = +(Object.entries(gaps).sort((a, b) => b[1] - a[1])[0] || [size * 1.3])[0], lefts = pages.map((_, p) => { const xs = all.filter(o => o.p === p && Math.abs(o.h - size) < 2).map(o => o.x); return xs.length ? Math.min(...xs) : 0; });
  const airy = body.filter(o => o.x > lefts[o.p] + size * .6).length < body.length * .05;   // paragraphs with a gap between them, not with a first line that is moved in
  const say = l => { const out = []; let was = null; for (const o of l) { const cont = was && !(airy && o.p !== was.p && /[.!?’”"']$/.test(was.s)) && Math.abs(o.h - was.h) < 2 && (o.p !== was.p || was.y - o.y < gap * 1.45) && o.x < lefts[o.p] + size * .6 && was.r > lefts[was.p] + (right - lefts[was.p]) * .72 && !(/[.!?’”"']$/.test(was.s) && was.r < lefts[was.p] + (right - lefts[was.p]) * .85); if (cont) { const t = out[out.length - 1]; out[out.length - 1] = /[a-z]-$/.test(t) && /^[a-z]/.test(o.s) ? t.slice(0, -1) + o.s : t + ' ' + o.s; } else if (out.length && /^[a-z]/.test(o.s) && /^[A-Z‘“]{1,2}$/.test(out[out.length - 1])) out[out.length - 1] += o.s; else if (out.length && /^[a-z]/.test(o.s) && !/[.!?:’”"']$/.test(out[out.length - 1])) out[out.length - 1] += ' ' + o.s; else out.push(o.s); was = o; } return out; };
  const heads = marks.map(m => ({ n: m.n.replace(/\s+/g, ' ').trim().slice(0, 120), i: all.findIndex(o => o.p > m.p || (o.p === m.p && (m.y == null || o.y <= m.y + 4))) })).filter(m => m.i >= 0).filter((m, i, l) => !i || m.i > l[i - 1].i), HEAD = /^(chapter|prologue|epilogue|part)\b.{0,60}$/i, bare = o => o.top && /^\d{1,3}\.?$/.test(o.s);
  let c = []; if (heads.length < 3) { heads.length = 0; const found = all.map((o, i) => ({ n: o.s, i, o })).filter(m => HEAD.test(m.n) && !/[,;]$/.test(m.n) || bare(m.o)); for (const f of found) { const o = heads[heads.length - 1]; if (!o || f.i - o.i > 8) heads.push(f); else { o.i = f.i; } } }
  if (heads.length < 3) return cut('', say(all));
  for (let k = 0; k < heads.length; k++) {
    const h = heads[k], l = all.slice(h.i, heads[k + 1] ? heads[k + 1].i : all.length), same = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); while (l.length && same(l[0].s) && (same(h.n) === same(l[0].s) || (l[0].s.length > 3 && l[0].h > size + 1 && same(h.n).includes(same(l[0].s))))) l.shift(); const p = say(l), n = p.reduce((a, q) => a + words(q), 0);
    if (n < 60 || /^(cover|title|title page|half title|copyright.*|contents|table of contents|dedication|acknowledge?ments?|also by.*|about the author|praise.*|index|a note on the author)$/i.test(h.n)) continue; if (n < 1500 && /all rights reserved|no part of this book/i.test(p.join(' '))) continue; c.push(...cut(/^\d+\.?$/.test(h.n) ? `Chapter ${parseInt(h.n)}` : h.n, p));
  }
  return c.length ? c : cut('', say(all));
}
export const PDFJS = '6.5.438';
/** The PDF reader (Mozilla's pdf.js) is a separate file, loaded only when a PDF is added. */
async function fromPdf(u8, tick, lib) {
  if (!lib) { const at = f => new URL(`./books/${f}-${PDFJS}.js`, document.baseURI).href; try { lib = await import(at('pdf')); } catch (e) { throw no('Adding a PDF needs internet, only this once. Please try again.'); } lib.GlobalWorkerOptions.workerSrc = at('pdf-worker'); }
  let d; const task = lib.getDocument({ data: u8, verbosity: 0, isEvalSupported: false, stopAtErrors: false }); try { d = await task.promise; } catch (e) { throw no(e && e.name === 'PasswordException' ? 'This PDF is locked with a password. Halfstep cannot open it.' : 'This PDF is damaged and cannot be read.'); }
  try {
    const pages = []; for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i), t = await p.getTextContent(); pages.push(t.items.filter(x => typeof x.str === 'string').map(x => ({ x: x.transform[4], y: x.transform[5], w: x.width, h: x.height || Math.abs(x.transform[3]), s: x.str })).filter(x => x.s.trim() || x.w > 0)); p.cleanup(); if (i % 10 === 0) tick(Math.round(i / d.numPages * 100)); }
    if (words(pages.flat().map(x => x.s).join(' ')) < 200) throw no('The pages of this PDF are photos of pages, so there is no text to read in it.');
    let o = await d.getOutline().catch(() => null) || []; if (o.length < 3) o = o.flatMap(x => [x, ...(x.items || [])]); const marks = [];
    for (const x of o) try { const q = typeof x.dest === 'string' ? await d.getDestination(x.dest) : x.dest; if (q) marks.push({ n: x.title || '', p: typeof q[0] === 'number' ? q[0] : await d.getPageIndex(q[0]), y: q[1] && q[1].name === 'XYZ' ? q[3] : q[1] && q[1].name === 'FitH' ? q[2] : null }); } catch (e) { /* a broken entry is left out */ }
    const m = ((await d.getMetadata().catch(() => null)) || {}).info || {}, ok = s => typeof s === 'string' && !/untitled|\.(docx?|pdf|indd|qxd)$|^microsoft/i.test(s) ? s.trim() : ''; return { n: ok(m.Title), by: ok(m.Author), c: fromPages(pages, marks) };
  } finally { task.destroy(); }
}
/** Reads a book file: { n title, by, c: [[name, part, text]] }. Throws an error with plain words when it cannot. */
export async function readFile(name, u8, tick = () => {}, pdf) {
  if (u8.length > 6e7) throw no('This file is too big. A novel is usually under 20 MB.'); const head = String.fromCharCode(...u8.subarray(0, 5));
  const b = head === '%PDF-' ? await fromPdf(u8, tick, pdf) : head.startsWith('PK') ? await fromEpub(u8) : /\.txt$/i.test(name) ? fromText(str(u8)) : null; if (!b) throw no('Halfstep can read PDF, EPUB and TXT files.'); if (!b.c.length || words(b.c.map(x => x[2]).join(' ')) < 200) throw no('There is no text to read in this file.');
  b.c = join(b.c); b.n = (b.n || name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ')).trim().slice(0, 90) || 'My book'; b.by = b.by.slice(0, 60); return b;
}
const db = () => new Promise((ok, bad) => { const r = indexedDB.open('halfstep-books', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
const run = async (mode, f) => { const d = await db(); try { return await new Promise((ok, bad) => { const t = d.transaction('b', mode), r = f(t.objectStore('b')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => bad(t.error); }); } finally { d.close(); } };
export const keepOwn = (id, b) => run('readwrite', s => s.put(b, id)), dropOwn = id => run('readwrite', s => s.delete(id)), dropAll = () => run('readwrite', s => s.clear()); const own = id => run('readonly', s => s.get(id));
let last = null;
/** The whole book: { c }. null when a book of your own is not on this device. */
export async function load(id) { if (last && last.id === id) return last.b; let b; if (id.startsWith('my')) b = await own(id) || null; else { const r = await fetch(`./books/${id}.json`); if (!r.ok) throw new Error('book'); b = await r.json(); } if (b) last = { id, b }; return b; }
