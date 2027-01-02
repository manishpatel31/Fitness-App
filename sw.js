// Halfstep service worker: opens the app with no internet, and picks up new versions by itself.
// पाठShala lives on the same address and clears other apps' saved files when it updates, so this one
// re-saves its files each time the app opens, and looks in every saved copy before giving up.
const V = '1.0-e34f414', CACHE = 'halfstep-files', FILES = ['./', './manifest.json', './icon-192.png', './icon-512.png'];
const fill = async () => { const c = await caches.open(CACHE); await Promise.all(FILES.map(async u => { if (!(await c.match(u))) try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(u, r); } catch (e) {} })); };
self.addEventListener('install', e => { e.waitUntil(fill()); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'keep') e.waitUntil(fill()); if (e.data && e.data.good) e.waitUntil(keepGood(e.data.good, e.source)); });
// The page tells when a version has really started. Its file is kept apart, and opens with ?old=1 when a later version cannot start.
async function keepGood(v, who) {
  const c = await caches.open(CACHE), r = await c.match('./'); if (!r) return; const t = await r.text(); if (!t.includes(`window.__V="${v}"`)) return;
  await c.put('./last-good', new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8' } })); if (who) who.postMessage({ kept: v });
}
// Tapping a reminder brings the open app forward.
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(w => w.length ? w[0].focus() : self.clients.openWindow('./'))); });
const own = async k => (await (await caches.open(CACHE)).match(k)) || caches.match(k);
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || /\.apk$/.test(u.pathname)) return;   // the app download is never cached
  const font = u.hostname === 'fonts.gstatic.com' || u.hostname === 'fonts.googleapis.com', page = r.mode === 'navigate' && u.origin === location.origin;
  if (!font && u.origin !== location.origin) return;                       // Firebase and Google sign-in go straight to the network
  if (u.origin === location.origin && !page && !/\.(png|json)$|\/(books|more)\/[^/]+$/.test(u.pathname)) return;
  if (page && u.searchParams.has('old')) return e.respondWith((async () => (await own('./last-good')) || (await own('./')) || fetch('./'))());
  const key = page ? './' : r;
  e.respondWith((async () => {
    const hit = await own(key);
    if (hit && (u.hostname === 'fonts.gstatic.com' || /\/(books|more)\//.test(u.pathname))) return hit;   // a book and the 3D film never change, so they are loaded only once
    const net = fetch(page ? new Request('./', { cache: 'no-cache' }) : r).then(async n => {
      if (n.ok) { const c = await caches.open(CACHE), copy = n.clone(); if (page && hit && copy.headers.get('etag') !== hit.headers.get('etag')) { await c.put(key, copy); (await self.clients.matchAll({ type: 'window' })).forEach(w => w.postMessage('new')); } else await c.put(key, copy);
        if (/\/more\/film-/.test(u.pathname)) for (const k of await c.keys()) if (/\/more\/film-/.test(k.url) && k.url !== r.url) await c.delete(k); }   // the film of an older version is not needed any more
      return n;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
