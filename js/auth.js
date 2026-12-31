// Kiav Shop - Firebase Auth & Firestore Module
// يعتمد على window.KIAV_CONFIG.firebase (Google Sign-In + Firestore Enterprise)

(function () {
  const FIREBASE_VERSION = '11.6.1';
  const ADMIN_EMAIL = 'mohamedalbaqir2001@gmail.com';

  let firebaseReadyPromise = null;
  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;
  let fbAuthMod = null;
  let fbFsMod = null;
  let currentUser = null;
  const authListeners = new Set();

  function toSession(user) {
    if (!user) return null;
    return {
      user: {
        id: user.uid,
        email: user.email || '',
        email_verified: Boolean(user.emailVerified),
        user_metadata: {
          name: user.displayName || '',
          full_name: user.displayName || '',
          avatar_url: user.photoURL || ''
        }
      }
    };
  }

  function handleFirestoreError(error, operationType, path) {
    const u = fbAuth ? fbAuth.currentUser : null;
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      operationType,
      path,
      authInfo: {
        userId: u ? u.uid : null,
        email: u ? u.email : null,
        emailVerified: u ? u.emailVerified : null,
        isAnonymous: u ? u.isAnonymous : null,
        tenantId: u ? u.tenantId : null,
        providerInfo: (u && Array.isArray(u.providerData))
          ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
          : []
      }
    };
    console.error('Firestore Error:', JSON.stringify(errInfo));
    return errInfo;
  }

  async function ensureFirebase() {
    if (firebaseReadyPromise) return firebaseReadyPromise;

    firebaseReadyPromise = (async () => {
      const cfg = window.KIAV_CONFIG && window.KIAV_CONFIG.firebase;
      if (!cfg || !cfg.apiKey || !cfg.projectId) {
        throw new Error('Firebase configuration is missing in KIAV_CONFIG');
      }

      const [appMod, authMod, fsMod] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`)
      ]);

      fbAuthMod = authMod;
      fbFsMod = fsMod;

      const existing = appMod.getApps();
      fbApp = existing.length ? existing[0] : appMod.initializeApp(cfg);
      fbAuth = authMod.getAuth(fbApp);
      fbDb = cfg.firestoreDatabaseId
        ? fsMod.getFirestore(fbApp, cfg.firestoreDatabaseId)
        : fsMod.getFirestore(fbApp);

      await new Promise((resolve) => {
        let settled = false;
        authMod.onAuthStateChanged(fbAuth, (user) => {
          currentUser = user || null;
          const session = toSession(currentUser);
          const eventName = currentUser ? 'SIGNED_IN' : 'SIGNED_OUT';
          authListeners.forEach((cb) => {
            try { cb(eventName, session); } catch (e) { console.error(e); }
          });
          if (!settled) {
            settled = true;
            resolve();
          }
        });
      });

      return { app: fbApp, auth: fbAuth, db: fbDb };
    })();

    return firebaseReadyPromise;
  }

  async function upsertUserProfile(user, extra = {}) {
    if (!user || !fbDb || !fbFsMod) return;
    try {
      const ref = fbFsMod.doc(fbDb, 'profiles', user.uid);
      const payload = {
        uid: user.uid,
        name: String(extra.name || user.displayName || '').slice(0, 120),
        email: String(user.email || '').slice(0, 320),
        phone: String(extra.phone || '').slice(0, 40),
        updated_at: fbFsMod.serverTimestamp()
      };
      await fbFsMod.setDoc(ref, payload, { merge: true });
    } catch (err) {
      handleFirestoreError(err, 'write', `profiles/${user.uid}`);
    }
  }

  async function signInWithGoogle() {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return null;
    }

    await ensureFirebase();
    const provider = new fbAuthMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await fbAuthMod.signInWithPopup(fbAuth, provider);
    currentUser = cred.user;
    await upsertUserProfile(cred.user);
    return { user: cred.user, session: toSession(cred.user) };
  }

  async function getSession() {
    try {
      await ensureFirebase();
      return toSession(fbAuth.currentUser || currentUser);
    } catch (err) {
      console.warn('getSession failed:', err);
      return null;
    }
  }

  async function signOut() {
    await ensureFirebase();
    await fbAuthMod.signOut(fbAuth);
    currentUser = null;
  }

  async function signIn() {
    return signInWithGoogle();
  }

  async function signUp() {
    return signInWithGoogle();
  }

  async function resetPassword() {
    throw new Error('تسجيل الدخول في المتجر يتم مباشرة عبر حساب Google، لا حاجة لإعادة تعيين كلمة مرور.');
  }

  function onAuthStateChange(callback) {
    if (typeof callback === 'function') {
      authListeners.add(callback);
      ensureFirebase().catch(() => {});
    }
    return {
      data: {
        subscription: {
          unsubscribe: () => authListeners.delete(callback)
        }
      }
    };
  }

  async function updateProfile(updates = {}) {
    await ensureFirebase();
    if (!fbAuth.currentUser) throw new Error('يرجى تسجيل الدخول أولاً');
    if (updates.name) {
      await fbAuthMod.updateProfile(fbAuth.currentUser, { displayName: String(updates.name).slice(0, 120) });
    }
    await upsertUserProfile(fbAuth.currentUser, updates);
    return { user: toSession(fbAuth.currentUser).user };
  }

  function isCurrentUserAdmin() {
    const u = fbAuth && fbAuth.currentUser;
    return Boolean(u && u.email && u.email.toLowerCase() === ADMIN_EMAIL && u.emailVerified);
  }

  // Compatibility adapter for dbClient.from('orders') used by index.html and admin/admin.html
  const dbAdapter = {
    from(tableName) {
      if (tableName !== 'orders') {
        throw new Error(`Unsupported collection: ${tableName}`);
      }
      return {
        async insert(rows) {
          try {
            await ensureFirebase();
            if (!fbAuth.currentUser) {
              await signInWithGoogle();
            }
            const user = fbAuth.currentUser;
            if (!user) {
              return { error: new Error('يرجى تسجيل الدخول بحساب Google لإتمام الطلب.') };
            }
            const list = Array.isArray(rows) ? rows : [rows];
            for (const row of list) {
              const docData = {
                ownerId: user.uid,
                order_id: String(row.order_id || '').slice(0, 64),
                customer_name: String(row.customer_name || '').slice(0, 120),
                customer_phone: String(row.customer_phone || '').slice(0, 40),
                city: String(row.city || '').slice(0, 80),
                address: String(row.address || '').slice(0, 500),
                payment_method: String(row.payment_method || '').slice(0, 80),
                wallet_number: String(row.wallet_number || '').slice(0, 64),
                wallet_owner: String(row.wallet_owner || '').slice(0, 120),
                total_amount: Number(row.total_amount) || 0,
                items: Array.isArray(row.items) ? row.items.slice(0, 50) : [],
                status: 'pending',
                created_at: fbFsMod.serverTimestamp()
              };
              await fbFsMod.addDoc(fbFsMod.collection(fbDb, 'orders'), docData);
            }
            return { data: list, error: null };
          } catch (err) {
            handleFirestoreError(err, 'create', 'orders');
            return { data: null, error: err };
          }
        },
        select() {
          return {
            async order() {
              try {
                await ensureFirebase();
                const user = fbAuth.currentUser;
                if (!user) {
                  return { data: [], error: null };
                }
                const ordersRef = fbFsMod.collection(fbDb, 'orders');
                const q = isCurrentUserAdmin()
                  ? fbFsMod.query(ordersRef, fbFsMod.orderBy('created_at', 'desc'))
                  : fbFsMod.query(ordersRef, fbFsMod.where('ownerId', '==', user.uid), fbFsMod.orderBy('created_at', 'desc'));
                const snap = await fbFsMod.getDocs(q);
                const data = snap.docs.map((d) => {
                  const raw = d.data();
                  const ts = raw.created_at && typeof raw.created_at.toDate === 'function'
                    ? raw.created_at.toDate().toISOString()
                    : (raw.created_at || new Date().toISOString());
                  return Object.assign({ id: d.id }, raw, { created_at: ts });
                });
                return { data, error: null };
              } catch (err) {
                handleFirestoreError(err, 'list', 'orders');
                return { data: null, error: err };
              }
            }
          };
        },
        update(updates) {
          return {
            async eq(field, value) {
              try {
                await ensureFirebase();
                if (field !== 'id' || !value) {
                  return { error: new Error('Invalid order document ID') };
                }
                const ref = fbFsMod.doc(fbDb, 'orders', String(value));
                await fbFsMod.updateDoc(ref, updates);
                return { error: null };
              } catch (err) {
                handleFirestoreError(err, 'update', `orders/${value}`);
                return { error: err };
              }
            }
          };
        }
      };
    }
  };

  function initFirebase() {
    ensureFirebase().catch((err) => console.warn('Firebase init warning:', err));
    return dbAdapter;
  }

  window.KiavAuth = {
    init: initFirebase,
    getSession,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    resetPassword,
    onAuthStateChange,
    updateProfile,
    getIdToken: async () => {
      await ensureFirebase();
      return fbAuth && fbAuth.currentUser ? fbAuth.currentUser.getIdToken() : null;
    },
    getClient: () => dbAdapter
  };

  if (typeof window.KIAV_CONFIG !== 'undefined' && window.KIAV_CONFIG.firebase) {
    initFirebase();
  }
})();
