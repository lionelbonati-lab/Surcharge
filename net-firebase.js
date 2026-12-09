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
  };

  window.SC_ROOM = {
    async join(name) {
      if (navigator.onLine === false) throw new Error('offline');
      const { db, f } = await load();
      const safe = String(name).replace(/[^a-z0-9-]/gi, '').slice(0, 24);
      const roomRef = f.ref(db, 'rooms/' + safe + '/msgs');
      const startKey = f.push(roomRef).key;          // seuls les messages postés après l'arrivée sont lus
      const offs = [];
      return {
        emit(topic, data) {
          return f.push(roomRef, { t: String(topic), j: JSON.stringify(data), at: f.serverTimestamp() });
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
          f.remove(f.ref(db, 'rooms/' + safe)).catch(() => {});   // la partie terminée ne laisse rien derrière elle
        },
      };
    },
  };
})();
