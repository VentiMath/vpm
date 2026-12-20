"use strict";
const {
  claimsOf,
  AuthError,
  requireValue,
  tokenResult,
  tokens,
  transport,
} = require("./transport.cjs");
const { openSession, ...persistence } = require("./persistence.cjs");
const {
  OAuthProvider,
  GoogleAuthProvider,
  exchange,
  browserPopupRedirectResolver,
} = require("./providers.cjs");
const sessions = new WeakMap(),
  owners = new WeakMap(),
  records = new WeakMap();

function profile(row) {
  return {
    uid: row.rawId || row.localId || "",
    email: row.email ?? null,
    displayName: row.displayName ?? null,
    phoneNumber: row.phoneNumber ?? null,
    photoURL: row.photoUrl ?? null,
    providerId: row.providerId || "firebase",
  };
}
const updateAccount = Symbol("updateAccount");
class Account {
  constructor(auth, record) {
    owners.set(this, auth);
    this[updateAccount](record);
  }
  [updateAccount](record) {
    records.set(this, record);
    this.uid = record.uid;
    this.providerId = "firebase";
    for (const key of [
      "email",
      "displayName",
      "photoURL",
      "phoneNumber",
      "tenantId",
    ])
      this[key] = record[key] ?? null;
    this.emailVerified = !!record.emailVerified;
    this.isAnonymous = record.isAnonymous;
    this.providerData = record.providerData.map((p) => ({ ...p }));
    const date = (s) => (s ? new Date(Number(s)).toUTCString() : undefined);
    this.metadata = {
      creationTime: date(record.createdAt),
      lastSignInTime: date(record.lastLoginAt),
    };
  }
  get refreshToken() {
    return records.get(this).stsTokenManager.refreshToken;
  }
  getIdToken(force = false) {
    return owners.get(this).token(this, force);
  }
  async getIdTokenResult(force) {
    return tokenResult(await this.getIdToken(force));
  }
  toJSON() {
    return structuredClone(records.get(this));
  }
}
const invalidSession = (error) =>
  [
    "auth/user-token-expired",
    "auth/user-disabled",
    "auth/invalid-user-token",
    "auth/user-mismatch",
  ].includes(error.code);
class Client {
  #user = null;
  #epoch = 0;
  #closed = false;
  #session;
  #ready;
  #io;
  #watch = new Set();
  #tokenWatch = new Set();
  #refresh;
  #popup;
  #browserIntent;
  constructor(app, options) {
    this.app = app;
    this.name = app.name;
    this.#io = transport(app);
    this.#popup = options.popupRedirectResolver;
    this.#ready = this.#restore(options.persistence);
    this.#ready.catch(() => {});
  }
  get currentUser() {
    return this.#user;
  }
  authStateReady() {
    return this.#ready;
  }
  emulator(url) {
    this.#io.emulator(url);
  }
  #ensure(epoch) {
    requireValue(!this.#closed, "app-deleted");
    requireValue(epoch === this.#epoch, "cancelled-popup-request");
  }
  #notify(user) {
    const changed = this.#user?.uid !== user?.uid;
    this.#user = user;
    for (const fn of this.#tokenWatch) fn(user);
    if (changed) for (const fn of this.#watch) fn(user);
  }
  #subscribe(list, listener, error) {
    const fn =
      typeof listener === "function"
        ? listener
        : (value) => listener.next?.(value);
    const fail = error || listener.error?.bind(listener);
    let active = true;
    const wrapped = (value) =>
      queueMicrotask(() => {
        if (active && !this.#closed) fn(value);
      });
    this.#ready.then(
      () => {
        if (active && !this.#closed) {
          list.add(wrapped);
          wrapped(this.#user);
        }
      },
      (e) => {
        if (active) fail?.(e);
      },
    );
    return () => {
      active = false;
      list.delete(wrapped);
    };
  }
  onAuthStateChanged(listener, error) {
    return this.#subscribe(this.#watch, listener, error);
  }
  onIdTokenChanged(listener, error) {
    return this.#subscribe(this.#tokenWatch, listener, error);
  }
  async #lookup(accessToken, uid, anonymous) {
    const result = await this.#io.send("lookup", { idToken: accessToken });
    const row = requireValue(result.users?.[0], "user-token-expired");
    requireValue(row.localId === uid, "user-mismatch");
    requireValue(!row.disabled, "user-disabled");
    const details = profile(row);
    delete details.providerId;
    const providerData = (row.providerUserInfo || []).map(profile);
    return {
      ...details,
      uid,
      emailVerified: !!row.emailVerified,
      isAnonymous: !!anonymous && !providerData.length,
      providerData,
      createdAt: row.createdAt,
      lastLoginAt: row.lastLoginAt,
      apiKey: this.app.options.apiKey,
      appName: this.name,
    };
  }
  async #restore(choices) {
    const session = await openSession(this.app, choices, () =>
      this.#sync().catch(() => {}),
    );
    this.#session = session;
    if (this.#closed) {
      session.close();
      return;
    }
    const data = session.initial;
    session.initial = null;
    if (!data) return;
    const version = this.#epoch,
      prior = data.stsTokenManager;
    try {
      requireValue(
        data.apiKey === this.app.options.apiKey &&
          data.appName === this.name &&
          data.uid &&
          prior?.refreshToken,
        "invalid-user-token",
      );
      let fresh = prior;
      if (!prior.accessToken || !(prior.expirationTime > Date.now() + 30000))
        fresh = await this.#renew(prior.refreshToken, data.uid);
      const profile = await this.#lookup(
        fresh.accessToken,
        data.uid,
        data.isAnonymous,
      );
      if (version !== this.#epoch) return;
      const record = { ...profile, stsTokenManager: fresh };
      if (fresh !== prior) await session.save(record, prior.refreshToken);
      if (version === this.#epoch) this.#user = new Account(this, record);
    } catch (e) {
      if (version !== this.#epoch) return;
      if (invalidSession(e)) {
        if (prior?.refreshToken)
          await session.save(null, prior.refreshToken).catch(() => {});
        if (e.code === "auth/user-mismatch") await this.#reload();
      } else if (
        e.code === "auth/network-request-failed" &&
        prior?.accessToken &&
        Array.isArray(data.providerData)
      ) {
        this.#user = new Account(this, data);
      } else throw e;
    }
  }
  async #sync() {
    await this.#ready;
    await this.#reload();
  }
  async #reload() {
    const epoch = this.#epoch;
    const value = await this.#session.read();
    if (this.#closed || epoch !== this.#epoch) return;
    if (value) {
      if (
        value.appName !== this.name ||
        value.apiKey !== this.app.options.apiKey ||
        !value.stsTokenManager?.refreshToken ||
        !Array.isArray(value.providerData)
      )
        return;
      if (
        value.stsTokenManager.accessToken ===
          records.get(this.#user)?.stsTokenManager.accessToken &&
        value.stsTokenManager.refreshToken === this.#user?.refreshToken
      )
        return;
    } else if (!this.#user) return;
    ++this.#epoch;
    this.#refresh = null;
    // A refresh in another tab must not detach the User already held by the app.
    if (value && this.#user?.uid === value.uid) {
      this.#user[updateAccount](value);
      this.#notify(this.#user);
    } else this.#notify(value ? new Account(this, value) : null);
  }
  #renew(refreshToken, uid) {
    return this.#io
      .send("token", {
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      })
      .then((response) => tokens(response, uid));
  }
  async token(user, force) {
    requireValue(!this.#closed && this.#user === user, "user-token-expired");
    const record = records.get(user),
      prior = record.stsTokenManager;
    if (this.#refresh) return this.#refresh;
    if (!force && prior.expirationTime > Date.now() + 30000)
      return prior.accessToken;
    const epoch = this.#epoch;
    const refresh = this.#renew(prior.refreshToken, record.uid)
      .then(async (fresh) => {
        this.#ensure(epoch);
        const updated = { ...record, stsTokenManager: fresh };
        await this.#session.save(updated, prior.refreshToken);
        this.#ensure(epoch);
        records.set(user, updated);
        this.#notify(user);
        return fresh.accessToken;
      })
      .catch(async (error) => {
        if (epoch === this.#epoch && invalidSession(error)) {
          if (error.code === "auth/user-mismatch") await this.#reload();
          else {
            await this.#session.save(null, prior.refreshToken).catch(() => {});
            if (epoch === this.#epoch) {
              ++this.#epoch;
              this.#notify(null);
            }
          }
        }
        throw error;
      })
      .finally(() => {
        if (this.#refresh === refresh) this.#refresh = null;
      });
    this.#refresh = refresh;
    return refresh;
  }
  async signOut() {
    await this.#ready;
    requireValue(!this.#closed, "app-deleted");
    const epoch = ++this.#epoch;
    this.#refresh = null;
    try {
      await this.#session.save(null);
    } finally {
      if (epoch === this.#epoch) this.#notify(null);
    }
  }
  async authenticate(method, params, link, provider, intent) {
    await this.#ready;
    if (intent) {
      this.#ensure(intent.epoch);
      requireValue(intent === this.#browserIntent, "cancelled-popup-request");
      this.#browserIntent = undefined;
    }
    requireValue(!this.#closed, "app-deleted");
    if (link) {
      requireValue(link === this.#user, "user-mismatch");
    }
    if (method === "signUp" && this.#user?.isAnonymous)
      return { user: this.#user, operationType: "signIn", providerId: null };
    const epoch = ++this.#epoch;
    this.#ensure(epoch);
    this.#refresh = null;
    const payload = { ...params, returnSecureToken: true };
    if (link) {
      payload.idToken = await link.getIdToken();
      const live = await this.#lookup(
        payload.idToken,
        link.uid,
        link.isAnonymous,
      );
      requireValue(
        !live.providerData.some((p) => p.providerId === provider),
        "provider-already-linked",
      );
    }
    this.#ensure(epoch);
    const response = await this.#io.send(method, payload);
    this.#ensure(epoch);
    const uid = requireValue(
      response.localId || claimsOf(response.idToken).sub,
    );
    if (link) requireValue(uid === link.uid, "user-mismatch");
    if (provider && response.providerId)
      requireValue(provider === response.providerId, "invalid-credential");
    const fresh = tokens(response, uid);
    const info = await this.#lookup(
      fresh.accessToken,
      uid,
      method === "signUp",
    );
    this.#ensure(epoch);
    const record = { ...info, stsTokenManager: fresh };
    await this.#session.save(record, link?.refreshToken);
    this.#ensure(epoch);
    const user = link || new Account(this, record);
    if (link) link[updateAccount](record);
    this.#notify(user);
    return {
      user,
      operationType: link ? "link" : "signIn",
      providerId: response.providerId ?? null,
    };
  }
  // Reserve the browser operation at the user gesture, before a provider
  // answers. A newer gesture, sign-out or session change invalidates it.
  beginBrowserExchange(providerId, link) {
    requireValue(!this.#closed, "app-deleted");
    if (link) requireValue(link === this.#user, "user-mismatch");
    const intent = { epoch: this.#epoch };
    this.#browserIntent = intent;
    return (params) =>
      this.authenticate("signInWithIdp", params, link, providerId, intent);
  }
  async popup(provider, link) {
    requireValue(this.#popup, "operation-not-supported-in-this-environment");
    const finish = this.beginBrowserExchange(provider.providerId, link);
    return finish(await this.#popup(provider, this.#io));
  }
  async _delete() {
    this.#closed = true;
    ++this.#epoch;
    this.#watch.clear();
    this.#tokenWatch.clear();
    this.#session?.close();
  }
}
function initializeAuth(app, options = {}) {
  const box = app?.container;
  requireValue(box && app.options.apiKey, "invalid-api-key");
  const found = sessions.get(app);
  if (found) {
    const { persistence, popupRedirectResolver } = found.options;
    const same = [persistence].flat(),
      next = [options.persistence].flat();
    requireValue(
      same.length === next.length &&
        same.every((p, i) => p === next[i]) &&
        popupRedirectResolver === options.popupRedirectResolver,
      "already-initialized",
    );
    return found.auth;
  }
  requireValue(
    !box.getProvider("auth-internal").isComponentSet() &&
      !box.getProvider("auth").isComponentSet(),
    "already-initialized",
  );
  const auth = new Client(app, options),
    listeners = new Map();
  const internal = {
    getUid: () => auth.currentUser?.uid ?? null,
    async getToken(force) {
      await auth.authStateReady();
      const user = auth.currentUser;
      return user ? { accessToken: await user.getIdToken(force) } : null;
    },
    addAuthTokenListener(fn) {
      if (!listeners.has(fn))
        listeners.set(
          fn,
          auth.onIdTokenChanged((user) =>
            fn(records.get(user)?.stsTokenManager.accessToken ?? null),
          ),
        );
    },
    removeAuthTokenListener(fn) {
      listeners.get(fn)?.();
      listeners.delete(fn);
    },
  };
  sessions.set(app, { auth, options });
  for (const [name, service] of [
    ["auth", auth],
    ["auth-internal", internal],
  ])
    box.addComponent({
      name,
      type: "PRIVATE",
      instantiationMode: "EAGER",
      multipleInstances: false,
      serviceProps: {},
      instanceFactory: () => service,
    });
  return auth;
}
function getAuth(app) {
  return (
    sessions.get(app)?.auth ??
    initializeAuth(app, {
      persistence: [
        persistence.indexedDBLocalPersistence,
        persistence.browserLocalPersistence,
        persistence.browserSessionPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    })
  );
}
function connectAuthEmulator(auth, url) {
  auth.emulator(url);
}
const signInWithEmailAndPassword = (auth, email, password) =>
  auth.authenticate("signInWithPassword", {
    email,
    password,
    clientType: "CLIENT_TYPE_WEB",
  });
const signInAnonymously = (auth) => auth.authenticate("signUp", {});
const signInWithCustomToken = (auth, token) =>
  auth.authenticate("signInWithCustomToken", { token });
const signInWithCredential = (auth, credential) =>
  auth.authenticate(
    "signInWithIdp",
    exchange(credential),
    undefined,
    credential.providerId,
  );
const linkWithCredential = (user, credential) =>
  owners
    .get(user)
    .authenticate(
      "signInWithIdp",
      exchange(credential),
      user,
      credential.providerId,
    );
const signInWithPopup = (auth, provider) => auth.popup(provider);
const linkWithPopup = (user, provider) =>
  owners.get(user).popup(provider, user);
const signOut = (auth) => auth.signOut();
const onAuthStateChanged = (auth, ...args) => auth.onAuthStateChanged(...args);
const onIdTokenChanged = (auth, ...args) => auth.onIdTokenChanged(...args);
const getIdToken = (user, force) => user.getIdToken(force);
const getIdTokenResult = (user, force) => user.getIdTokenResult(force);
module.exports = {
  ...persistence,
  initializeAuth,
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
  signInAnonymously,
  signInWithCustomToken,
  signInWithCredential,
  linkWithCredential,
  signInWithPopup,
  linkWithPopup,
  signOut,
  onAuthStateChanged,
  onIdTokenChanged,
  getIdToken,
  getIdTokenResult,
  GoogleAuthProvider,
  OAuthProvider,
  AuthError,
  browserPopupRedirectResolver,
};
