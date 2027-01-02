// How a person gets to a page: by the menu, by the top bar, or by tapping the rows on the way, as map.js says where each thing lives.
const map = import('../src/map.js');
const go = module.exports = async (p, v) => {
  const { MAP, MAIN } = await map, tap = async q => { const b = p.locator(q).first(); await b.waitFor(); await b.click(); };
  if (v === 'lab') { await go(p, 'prog'); return tap('#view [data-a=go][data-v=lab]'); }
  if (v === 'body') { await go(p, 'prog'); const s = p.locator('#view [data-a=go][data-v=scale]'); return tap(await s.count() ? '#view [data-a=go][data-v=scale]' : '#view [data-a=go][data-v=lab]'); }
  if (MAIN[v]) return tap(`#nav button[data-v=${v}]:visible`);
  if (v === 'gear' || v === 'coach') { const q = `#nav button[data-v=${v}]:visible, #top [data-v=${v}]:visible`; if (!await p.locator(q).count()) await go(p, 'today'); return tap(q); }
  if (!MAP[v]) throw Error('no way to ' + v); await go(p, MAP[v].at); return tap(`:is(#view,#top) [data-a=go][data-v=${v}]:visible`);
};
/** Straight to a page or room, for suites that are not about the way there. */
go.to = (p, v) => p.evaluate(v => { const T = Halfstep._test; if (['today', 'food', 'work', 'prog', 'body', 'coach', 'gear'].includes(v)) { T.ui.tab = v; T.render(); } else T.H.A.go({ dataset: { v } }); }, v);
/** What waits for the one seat on Today, first thing first. */
go.queue = p => p.evaluate(() => { const T = Halfstep._test; return T.H.queue(T.store.S.days[T.ui.date] || {}).map(x => x.id); });
/** Brings one of them to the seat, as if "Not now" was tapped on all before it. */
go.seat = async (p, id) => { await p.evaluate(() => localStorage.removeItem('halfstep.now.no')); const q = await go.queue(p), n = q.indexOf(id); if (n < 0) throw Error(`${id} does not wait, only ${q}`); await p.evaluate(l => { const T = Halfstep._test; localStorage.setItem('halfstep.now.no', JSON.stringify({ d: T.H.P.today(), l })); T.render(); }, q.slice(0, n)); await p.waitForSelector(`#now[data-k="${id}"]`); await p.waitForTimeout(450); };   // for a moment after a change the card takes no tap
/** Closes what lies on top: the cross, or on a phone the arrow of a full page. */
go.shut = p => p.locator('#sheet [data-a=close]:visible, #sheet [data-a=shback]:visible').first().click();
/** Closes one after the other until no box is open. */
go.clear = async p => { for (let i = 0; i < 5 && await p.locator('#sheet[open]').count(); i++) { await go.shut(p); await p.waitForTimeout(350); } };
