/* Surcharge : relais temps réel pour le site autonome (GitHub Pages).
   Expose window.SC_ROOM avec la même interface que le salon de Claude :
   join(nom) -> { emit(sujet, données), on(sujet, fn, err), onConnection(fn), leave() }.
   Ne fait rien tant que firebase-config.js ne contient pas de configuration. */
(function () {
  const cfg = window.SC_FIREBASE;
  const inClaude = /claude|anthropic/.test(location.hostname);

  // Application installable et jouable hors ligne (hors de la page Claude).
  if (!inClaude && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  if (!cfg || !cfg.databaseURL) return;
  const V = '10.12.2', base = `https://www.gstatic.com/firebasejs/${V}/`;
  let sdk = null;
  const load = () => sdk || (sdk = Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-database.js')]).then(([app, db]) => {
    const a = app.getApps().length ? app.getApp() : app.initializeApp(cfg);
    return { db: db.getDatabase(a), f: db };
  }));

  /* Application Android (Capacitor) : Google refuse sa page de connexion dans une appli. On passe par le sélecteur de compte
     d'Android (module @capgo/capacitor-social-login), puis on donne à Firebase le jeton reçu. L'identifiant client Web
     (googleWebClientId) est ajouté à firebase-config.js par le workflow Android. */
  const natGoogle = () => { const C = window.Capacitor; return (C && typeof C.isNativePlatform === 'function' && C.isNativePlatform() && C.Plugins && C.Plugins.SocialLogin) || null; };
  let natInit = null;
  const natReady = sl => natInit || (natInit = sl.initialize({ google: { webClientId: cfg.googleWebClientId, skipAuthOnlyAuthorizationAfterSignIn: true } }).catch(e => { natInit = null; throw e; }));
  const appErr = (code, e) => { const x = new Error(code); x.code = 'app/' + code; x.detail = String((e && (e.message || e.code)) || e || '').slice(0, 160); return x; };

  /* Sauvegarde en ligne : la partie est rangée sous un code personnel, à recopier sur un autre appareil. */
  const okCode = c => /^[a-z0-9]{10}$/.test(c);
  window.SC_CLOUD = {
    async put(code, text) {
      if (!okCode(code) || typeof text !== 'string' || text.length > 400000) throw new Error('bad');
      const { db, f } = await load();
      await f.set(f.ref(db, 'saves/' + code), { j: text, t: Date.now() });
    },
    async get(code) {
      if (!okCode(code)) throw new Error('bad');
      const { db, f } = await load();
      const s = await f.get(f.ref(db, 'saves/' + code));
      const v = s.val();
      return v && typeof v.j === 'string' ? { text: v.j, t: +v.t || 0 } : null;
    },
    /* Compte Google (Firebase Authentication) : la partie est rangée sous users/<identifiant du compte>. */
    user: null,
    gStart() {
      return gAuth().then(({ a, m }) => new Promise(res => {
        const off = m.onAuthStateChanged(a, u => { off(); window.SC_CLOUD.user = u ? { uid: u.uid, name: u.displayName || u.email || 'Compte Google' } : null; res(window.SC_CLOUD.user); });
      }));
    },
    async gSignIn() {
      const sl = natGoogle();
      if (sl) {
        if (!/\.apps\.googleusercontent\.com$/.test(cfg.googleWebClientId || '')) throw appErr('configuration', 'googleWebClientId absent');
        const { a, m } = await gAuth();
        let tok = null;
        try {
          await natReady(sl);
          const r = await sl.login({ provider: 'google', options: {} });
          tok = r && r.result && r.result.idToken;
        } catch (e) {
          const s = String((e && (e.message || e.code)) || e);
          throw appErr(/cancel/i.test(s) ? 'cancelled' : /28444|developer console|DEVELOPER_ERROR/i.test(s) ? 'configuration' : /no ?credential|no (google )?account/i.test(s) ? 'no-account' : 'failed', e);
        }
        if (!tok) throw appErr('failed', 'pas de jeton Google');
        await m.signInWithCredential(a, m.GoogleAuthProvider.credential(tok));
        return this.gStart();
      }
      const { a, m } = await gAuth(), p = new m.GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account' });
      try { await m.signInWithPopup(a, p); }
      catch (e) {
        if (e && /popup-blocked|operation-not-supported/.test(e.code || '')) { await m.signInWithRedirect(a, p); return null; }
        throw e;
      }
      return this.gStart();
    },
    /* Patrouille du jour : un score par joueur et par jour (daily/<jour>/<identifiant>), les 20 meilleurs sont lus. */
    async lbPut(day, id, o) {
      if (!/^\d{4}-\d\d-\d\d$/.test(day) || !okCode(id)) throw new Error('bad');
      const { db, f } = await load();
      await f.set(f.ref(db, 'daily/' + day + '/' + id), { n: String(o.n || 'Recrue').slice(0, 20), s: Math.max(0, Math.min(99999, Math.round(+o.s) || 0)), f: String(o.f || '').slice(0, 10), t: Date.now() });
    },
    async lbTop(day) {
      if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new Error('bad');
      const { db, f } = await load();
      const s = await f.get(f.query(f.ref(db, 'daily/' + day), f.orderByChild('s'), f.limitToLast(20)));
      const out = [];
      s.forEach(c => { const v = c.val(); if (v && typeof v.s === 'number') out.push({ id: c.key, n: String(v.n || '').slice(0, 20), s: v.s, f: String(v.f || '') }); });
      return out.sort((a, b) => b.s - a.s);
    },
    /* Rangs en ligne (rangs.js), facultatif : un score par compte Google et par saison (ranks/<saison>/<identifiant du compte>), les 20 meilleurs sont lus. */
    async rkPut(season, o) {
      if (!this.user || !/^\d{4}-\d\d$/.test(season)) throw new Error('bad');
      const { db, f } = await load();
      await f.set(f.ref(db, 'ranks/' + season + '/' + this.user.uid), { n: String(o.n || 'Recrue').slice(0, 20), p: Math.max(0, Math.min(100000, Math.round(+o.p) || 0)), r: Math.max(0, Math.min(6, Math.round(+o.r) || 0)), f: String(o.f || '').slice(0, 12), t: f.serverTimestamp() });
    },
    async rkTop(season) {
      if (!/^\d{4}-\d\d$/.test(season)) throw new Error('bad');
      const { db, f } = await load();
      const s = await f.get(f.query(f.ref(db, 'ranks/' + season), f.orderByChild('p'), f.limitToLast(20)));
      const out = [];
      s.forEach(c => { const v = c.val(); if (v && typeof v.p === 'number') out.push({ id: c.key, n: String(v.n || '').slice(0, 20), p: v.p, r: +v.r || 0, f: String(v.f || '') }); });
      return out.sort((a, b) => b.p - a.p);
    },
    async gSignOut() {
      const { a, m } = await gAuth(); await m.signOut(a); this.user = null;
      const sl = natGoogle();   // l'appli oublie aussi le compte choisi : la prochaine connexion repropose la liste des comptes
      if (sl && cfg.googleWebClientId) { try { await natReady(sl); await sl.logout({ provider: 'google' }); } catch (e) {} }
    },
    async gPut(text) {
      if (!this.user || typeof text !== 'string' || text.length > 400000) throw new Error('bad');
      const { db, f } = await load();
      await f.set(f.ref(db, 'users/' + this.user.uid), { j: text, t: Date.now() });
    },
    async gGet() {
      if (!this.user) throw new Error('bad');
      const { db, f } = await load();
      const v = (await f.get(f.ref(db, 'users/' + this.user.uid))).val();
      return v && typeof v.j === 'string' ? { text: v.j, t: +v.t || 0 } : null;
    },
  };
  let au = null;
  const gAuth = () => au || (au = load().then(async () => {
    const [app, m] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js')]);
    // Dans l'appli : pas de fenêtre ni de redirection Google, seulement la session gardée sur le téléphone.
    if (natGoogle()) return { a: m.initializeAuth(app.getApp(), { persistence: [m.indexedDBLocalPersistence, m.browserLocalPersistence] }), m };
    const a = m.getAuth(app.getApp());
    try { await m.getRedirectResult(a); } catch (e) {}
    return { a, m };
  }));

  window.SC_ROOM = {
    async join(name, opt) {
      if (navigator.onLine === false) throw new Error('offline');
      const { db, f } = await load();
      const safe = String(name).replace(/[^a-z0-9-]/gi, '').slice(0, 24);
      const roomRef = f.ref(db, 'rooms/' + safe + '/msgs');
      const startKey = f.push(roomRef).key;          // seuls les messages postés après l'arrivée sont lus
      const offs = [], keep = !!(opt && opt.keep), own = [], last = {};   // keep : salon d'attente partagé, chacun n'efface que ses messages
      return {
        emit(topic, data) {
          const r = f.push(roomRef, { t: String(topic), j: JSON.stringify(data), at: f.serverTimestamp() });
          if (keep) { own.push(r); if (data && data.t === 'seek') { if (last.seek) f.remove(last.seek).catch(() => {}); last.seek = r; } }
          return r;
        },
        on(topic, fn, onErr) {
          const q = f.query(roomRef, f.orderByKey(), f.startAt(startKey));
          const off = f.onChildAdded(q, snap => {
            const v = snap.val();
            if (!v || v.t !== topic || typeof v.j !== 'string' || v.j.length > 60000) return;
            let data; try { data = JSON.parse(v.j); } catch (e) { return; }
            fn({ data, sameTab: false });
          }, e => { if (onErr) onErr(e); });
          offs.push(off);
          return off;
        },
        onConnection(fn) {
          const off = f.onValue(f.ref(db, '.info/connected'), s => fn(!!s.val()));
          offs.push(off);
          return off;
        },
        leave() {
          offs.splice(0).forEach(o => { try { o(); } catch (e) {} });
          if (keep) own.splice(0).forEach(r => f.remove(r).catch(() => {}));
          else f.remove(f.ref(db, 'rooms/' + safe)).catch(() => {});   // la partie terminée ne laisse rien derrière elle
        },
      };
    },
  };
})();
