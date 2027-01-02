// Google sign-in and Firestore sync. Bundled separately and only started once a Firebase config exists.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, onAuthStateChanged, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, memoryLocalCache, disableNetwork, enableNetwork, doc, collection, getDoc, getDocs, setDoc, onSnapshot, query, where, serverTimestamp, deleteField, writeBatch, runTransaction, Timestamp, Bytes } from 'firebase/firestore';

export function connect(config, store, onStatus) {
  const { emulator, ...cfg } = config;
  const app = initializeApp(cfg);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
  const fs = initializeFirestore(app, { localCache: memoryLocalCache(), ignoreUndefinedProperties: true });
  if (emulator) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(fs, '127.0.0.1', 8085); }

  let user = null, stops = [], ready = false, era = 0, heal = 0, healT = 0, heard = new Set(), dogT = 0, freshAt = 0, tries = 0, broken = '', turned = '', flushing = false, again = false, retry = 0, timer = 0;
  const st = { state: 'out', email: '', err: '' };
  const status = (state, err = '') => { st.state = state; st.err = err; st.email = user ? user.email : ''; onStatus({ ...st }); };
  const U = (...p) => doc(fs, 'users', user.uid, ...p);
  const ref = key => key === 'main' ? U('app', 'main') : U('days', key.slice(5));
  const strip = d => { const { _u, ...x } = d; return x; };
  const say = e => {
    const c = String((e && e.code) || '');
    if (/permission-denied/.test(c)) return 'Firebase refused this account. Check that the rules have the same Gmail you signed in with.';
    if (/popup-blocked/.test(c)) return 'The sign-in window was blocked. Allow pop-ups for this site and try again.';
    if (/popup-closed|cancelled-popup/.test(c)) return 'Sign-in was closed before it finished.';
    if (/unauthorized-domain/.test(c)) return 'Add this website under Firebase > Authentication > Settings > Authorised domains.';
    if (/operation-not-allowed|configuration-not-found/.test(c)) return 'Turn on Google under Firebase > Authentication > Sign-in method.';
    if (/network|unavailable/.test(c)) return 'No internet right now. It will sync later.';
    return (e && e.message) || 'Something went wrong.';
  };

  /** "Saved" is only true when the outbox is empty and all three live connections have really answered. */
  const live = () => heard.size === 3;
  const settle = () => { if (user) broken ? status('error', broken) : status(live() ? 'ok' : navigator.onLine === false ? 'offline' : 'saving'); };

  /** When everything was last deleted. The marker always exists, because Firestore can fail to announce a brand-new document. */
  const marker = async t => { const w = await t.get(U('app', 'wipe')); if (w.exists()) return w.data().at.toMillis(); t.set(U('app', 'wipe'), { at: Timestamp.fromMillis(0) }); return 0; };

  /** Outbox -> Firestore. Entries are removed only after the server has them, so a closed tab loses nothing. */
  async function push() {
    if (!user || !ready) return;
    if (flushing) { again = true; return; }
    flushing = true; clearTimeout(timer);
    const me = user.uid; let size = 200;
    const run = async () => {
      for (;;) {
        const seen = store.S.meta.wipeSeen || 0, all = await store.outbox(); if (!all.length || !user || user.uid !== me) break; // seen first: a wipe may arrive while this waits
        status('saving');
        const part = all.slice(0, size), byKey = new Map();
        part.forEach(o => { if (!byKey.has(o.key)) byKey.set(o.key, {}); Object.assign(squash(byKey.get(o.key), o.fields), o.fields); });
        // the delete marker is checked in the same step: old changes from this device can never land after a "delete everything"
        let gone; try { gone = await runTransaction(fs, async b => {
          const at = await marker(b); if (at > seen) return at;
          byKey.forEach((fields, key) => { const o = { _u: serverTimestamp() }; for (const p in fields) nest(o, p, store.isDel(fields[p]) ? deleteField() : fields[p]); b.set(ref(key), o, { merge: true }); });
          return 0;
        }); } catch (e) {
          // a change the cloud can never take must not stop all the others: find it by sending smaller and smaller groups, and set it aside
          if (!/invalid-argument|out-of-range/.test(String(e.code))) throw e;
          if (part.length > 1) size = Math.ceil(part.length / 4); else await store.putAside(part[0]);
          continue;
        }
        if (gone) { await store.wipeLocal({ uid: me, wipeSeen: gone }); if (user && user.uid === me) listen(); break; }
        await store.outboxDrop(part.map(o => o.id));
      }
    };
    try {
      await (navigator.locks ? navigator.locks.request('halfstep-sync', run) : run());
      retry = 0; settle();
    } catch (e) {
      status(/unavailable|network|deadline/.test(String(e.code)) ? 'offline' : 'error', say(e));
      timer = setTimeout(push, Math.min(300000, 5000 * 2 ** retry++));
    }
    flushing = false; if (again) { again = false; push(); }
  }
  // a later write to "food.x" replaces an earlier one to "food.x.q", and the other way round stays nested
  const squash = (have, next) => { for (const p in next) for (const q in have) if (q.startsWith(p + '.')) delete have[q]; return have; };
  const nest = (o, path, v) => { const p = path.split('.'); let x = o; for (let i = 0; i < p.length - 1; i++) { if (!x[p[i]] || typeof x[p[i]] !== 'object') x[p[i]] = {}; x = x[p[i]]; } x[p[p.length - 1]] = v; };

  async function begin() {
    const meta = store.S.meta;
    if (meta.uid && meta.uid !== user.uid) { const m = turned = 'This device holds data from another Google account. Sign in with that one, or delete the data on this device first.'; await signOut(auth); return; }
    status('saving');
    try {
      const at = await runTransaction(fs, marker);
      if (!meta.uid) await link(at);
      else if (at > (meta.wipeSeen || 0)) await store.wipeLocal({ uid: user.uid, wipeSeen: at });
      ready = true; listen(); push();
    } catch (e) {
      status(/unavailable|network|offline|deadline/.test(String(e.code) + e.message) ? 'offline' : 'error', say(e));
      if (meta.uid) { ready = true; listen(); }
      timer = setTimeout(() => { if (user && !ready) begin(); else push(); }, 15000);
    }
  }
  /** First sign-in on this device: bring both sides together. The cloud copy wins where both have the same thing. */
  async function link(wipeSeen) {
    const [m, ds] = [await getDoc(U('app', 'main')), await getDocs(collection(fs, 'users', user.uid, 'days'))];
    const cloud = new Map(); if (m.exists()) cloud.set('main', strip(m.data())); ds.forEach(d => cloud.set('days/' + d.id, strip(d.data())));
    const local = new Map([['main', structuredClone(store.S.main)], ...Object.entries(store.S.days).map(([d, x]) => ['days/' + d, structuredClone(x)])]);
    await store.outboxDrop((await store.outbox()).map(o => o.id));
    await store.fromCloud([...cloud].map(([k, d]) => [k, d]), { uid: user.uid, wipeSeen, last: 0 });
    for (const [k, d] of local) { const f = store.asFields(d, cloud.get(k)); if (Object.keys(f).length) await store.patch(k, f, true); }
  }
  function listen() {
    stop();
    const last = store.S.meta.last || 0, META = { includeMetadataChanges: true }, my = era, still = () => my === era; let had = false;
    // a refused or dropped listener is dead for good, so open new ones until it works again
    const fail = e => { if (!still()) return; stop(); const mine = era; broken = say(e); status('error', broken); healT = setTimeout(() => { if (user && mine === era) listen(); }, Math.min(60000, 2000 * 2 ** heal++)); };
    const alive = (who, snap) => { if (!still() || snap.metadata.fromCache || heard.has(who)) return; heard.add(who); if (!live()) return; clearTimeout(dogT); heal = tries = 0; broken = ''; push(); };
    // a connection can also stay open and say nothing: if any of the three is silent, reset the network and ask again
    clearTimeout(dogT); dogT = setTimeout(async () => { if (!still() || !user || live() || navigator.onLine === false) return; tries++; try { await disableNetwork(fs); await enableNetwork(fs); } catch (e) {} if (still()) listen(); }, Math.min(60000, 5000 * 2 ** tries));
    const seen = (snap, d) => { const u = d.data()._u; return u ? u.toMillis() : 0; };
    const since = Timestamp.fromMillis(Math.max(0, last - 120000));
    stops.push(onSnapshot(query(collection(fs, 'users', user.uid, 'days'), where('_u', '>', since)), META, snap => {
      if (snap.metadata.fromCache) return; alive('days', snap); let top = store.S.meta.last || 0; const list = [];
      snap.docChanges(META).forEach(c => { if (c.type === 'removed' || c.doc.metadata.hasPendingWrites) return; list.push(['days/' + c.doc.id, strip(c.doc.data())]); top = Math.max(top, seen(snap, c.doc)); });
      if (list.length) store.fromCloud(list, { last: top }, still);
    }, fail));
    stops.push(onSnapshot(U('app', 'main'), META, d => {
      alive('main', d);
      // the profile only disappears when everything was deleted elsewhere. Firestore can drop the wipe note that came
      // with it (it was a missing document until then), so ask again with a clean connection
      if (d.exists()) had = true; else if (had && !d.metadata.fromCache) { had = false; setTimeout(() => { if (still() && user) listen(); }, 400); }
      if (!d.metadata.fromCache && d.exists() && !d.metadata.hasPendingWrites) store.fromCloud([['main', strip(d.data())]], null, still); }, fail));
    stops.push(onSnapshot(U('app', 'wipe'), META, d => { alive('wipe', d);
      if (!d.exists() || d.metadata.hasPendingWrites) return; const at = d.data().at.toMillis();
      if (at > (store.S.meta.wipeSeen || 0)) { store.wipeLocal({ uid: user.uid, wipeSeen: at }); listen(); }
    }, fail));
  }
  const stop = () => { era++; heard = new Set(); clearTimeout(healT); clearTimeout(dogT); stops.forEach(f => f()); stops = []; };

  onAuthStateChanged(auth, u => { stop(); ready = false; broken = ''; heal = 0; user = u; if (u) begin(); else { clearTimeout(timer); status(turned ? 'error' : 'out', turned); turned = ''; } });
  /** Coming back to the app or the internet: open fresh connections, so nothing from another device is missed. */
  const fresh = () => { if (!user || !ready || Date.now() - freshAt < 20000) return push(); freshAt = Date.now(); listen(); push(); };
  addEventListener('online', () => { freshAt = 0; fresh(); });
  addEventListener('offline', () => { if (user) status('offline'); });

  return {
    push, fresh, _heard: () => [...heard],
    async signIn(test) {
      st.err = '';
      try { if (window.HalfstepApp) await signInWithCredential(auth, GoogleAuthProvider.credential(await window.HalfstepApp.signIn())); else if (emulator && test) await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: test, email: test, email_verified: true }))); else await signInWithPopup(auth, new GoogleAuthProvider()); }
      catch (e) { status(user ? 'ok' : 'error', say(e)); }
    },
    async signOut() { await push(); stop(); await signOut(auth); if (window.HalfstepApp) window.HalfstepApp.signOut(); },
    /** The daily copies: one small packed document for each place in the calendar, written over when its turn comes again. */
    async safePut(slot, c) { if (!user || !ready) throw new Error('offline'); await setDoc(U('safe', slot), { day: c.day, at: c.at, n: c.n, days: c.days, z: Bytes.fromUint8Array(c.z) }); },
    async safeAll() { if (!user) return []; const out = []; (await getDocs(collection(fs, 'users', user.uid, 'safe'))).forEach(d => { const x = d.data(); out.push({ slot: d.id, day: x.day, at: x.at, n: x.n, days: x.days, z: x.z.toUint8Array() }); }); return out; },
    pending: async () => (await store.outbox()).length,
    /** Mark first, so other devices stop uploading; remove every document; mark again, so they empty themselves for good. */
    async deleteAll() {
      stop(); await setDoc(U('app', 'wipe'), { at: serverTimestamp() }); const ds = await getDocs(collection(fs, 'users', user.uid, 'days'));
      for (let i = 0; i < ds.docs.length; i += 400) { const b = writeBatch(fs); ds.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
      const copies = await getDocs(collection(fs, 'users', user.uid, 'safe'));
      const b = writeBatch(fs); copies.forEach(d => b.delete(d.ref)); b.delete(U('app', 'main')); b.set(U('app', 'wipe'), { at: serverTimestamp() }); await b.commit();
      const w = await getDoc(U('app', 'wipe')); await store.wipeLocal({ uid: user.uid, wipeSeen: w.data().at.toMillis() }); listen();
    },
  };
}
