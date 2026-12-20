"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require(process.env.VAUTH_ENTRY || "../index.cjs"),
  apps = require("../../vfirebase-app");
const {
  serve,
} = require("../../../scripts/firebase-client-conformance/auth-server.cjs");
const storage = require("../../vfirebase-storage");
const code = (key) => (e) =>
  e instanceof api.AuthError && e.code === "auth/" + key;
let serial = 0;
async function scene(fn) {
  const host = await serve(),
    app = apps.initializeApp(
      {
        apiKey: "fixture",
        storageBucket: "demo-local.appspot.com",
        projectId: "demo-local",
      },
      "auth" + ++serial,
    );
  const auth = api.initializeAuth(app, {
    persistence: api.inMemoryPersistence,
  });
  api.connectAuthEmulator(auth, host.origin);
  try {
    await fn({ host, auth, app });
  } finally {
    if (!app.isDeleted) await apps.deleteApp(app);
    host.close();
  }
}
function delay(host, method) {
  const start = Promise.withResolvers(),
    end = Promise.withResolvers();
  host.intercept = async (call) => {
    if (call === method) {
      host.intercept = null;
      start.resolve();
      await end.promise;
    }
  };
  return { started: start.promise, release: end.resolve };
}
test("one session per app, no emulator reassignment once requests begin", () =>
  scene(async ({ auth, app, host }) => {
    assert.equal(
      api.initializeAuth(app, { persistence: api.inMemoryPersistence }),
      auth,
    );
    assert.throws(
      () =>
        api.initializeAuth(app, { persistence: api.browserLocalPersistence }),
      code("already-initialized"),
    );
    await api.signInAnonymously(auth);
    assert.throws(
      () => api.connectAuthEmulator(auth, host.origin),
      code("emulator-config-failed"),
    );
  }));
test("a delayed guest response cannot replace a newer login", () =>
  scene(async ({ auth, host }) => {
    const gate = delay(host, "signUp");
    const old = api.signInAnonymously(auth);
    await gate.started;
    const { user } = await api.signInWithEmailAndPassword(
      auth,
      "demo@example.invalid",
      "synthetic",
    );
    gate.release();
    await assert.rejects(old, code("cancelled-popup-request"));
    assert.equal(auth.currentUser, user);
  }));
test("sign-out supersedes an outstanding sign-in", () =>
  scene(async ({ auth, host }) => {
    const gate = delay(host, "signInWithPassword");
    const old = api.signInWithEmailAndPassword(
      auth,
      "demo@example.invalid",
      "synthetic",
    );
    await gate.started;
    await auth.signOut();
    gate.release();
    await assert.rejects(old, code("cancelled-popup-request"));
    assert.equal(auth.currentUser, null);
  }));
test("64 force refreshes share one exchange and only notify token listeners", () =>
  scene(async ({ auth, host }) => {
    const ids = [],
      events = [];
    const off = auth.onAuthStateChanged((u) => ids.push(u?.uid)),
      unsub = auth.onIdTokenChanged((u) => events.push(u?.uid));
    const { user } = await api.signInAnonymously(auth);
    host.claim = true;
    const answers = await Promise.all(
      Array.from({ length: 64 }, () => user.getIdTokenResult(true)),
    );
    assert.equal(host.calls.filter((x) => x.call === "token").length, 1);
    assert.ok(answers.every((x) => x.claims.canImpersonate === true));
    assert.deepEqual(ids, [undefined, "guest"]);
    assert.deepEqual(events, [undefined, "guest", "guest"]);
    off();
    unsub();
  }));
test("a canceled refresh cannot revive a signed-out session", () =>
  scene(async ({ auth, host, app }) => {
    const { user } = await api.signInAnonymously(auth);
    const gate = delay(host, "token");
    const old = user.getIdToken(true);
    await gate.started;
    await auth.signOut();
    gate.release();
    await assert.rejects(old, code("cancelled-popup-request"));
    await assert.rejects(user.getIdToken(), code("user-token-expired"));
    assert.equal(
      await app.container
        .getProvider("auth-internal")
        .getImmediate()
        .getToken(),
      null,
    );
  }));
test("invalid refresh signs out but a network failure retains a valid session", () =>
  scene(async ({ auth, host }) => {
    const { user } = await api.signInAnonymously(auth);
    host.intercept = (_, __, send) => send({}, 503);
    await assert.rejects(user.getIdToken(true), code("network-request-failed"));
    assert.equal(auth.currentUser, user);
    host.intercept = (_, __, send, fail) => fail("INVALID_REFRESH_TOKEN");
    await assert.rejects(user.getIdToken(true), code("user-token-expired"));
    assert.equal(auth.currentUser, null);
  }));
test("empty native credentials stop locally, duplicate links stop after a fresh lookup", () =>
  scene(async ({ auth, host }) => {
    assert.throws(
      () => api.GoogleAuthProvider.credential("", null),
      code("argument-error"),
    );
    assert.throws(
      () =>
        new api.OAuthProvider("apple.com").credential({ idToken: "synthetic" }),
      code("missing-or-invalid-nonce"),
    );
    assert.equal(host.calls.length, 0);
    const cred = api.GoogleAuthProvider.credential("fixture");
    const { user } = await api.signInWithCredential(auth, cred);
    await assert.rejects(
      api.linkWithCredential(user, cred),
      code("provider-already-linked"),
    );
    assert.equal(host.calls.at(-1).call, "lookup");
    await auth.signOut();
    await assert.rejects(
      api.linkWithCredential(user, cred),
      code("user-mismatch"),
    );
  }));
test("an account lookup for a different identity cannot install a session", () =>
  scene(async ({ auth, host }) => {
    host.intercept = (op, _, send) =>
      op === "lookup" && send({ users: [{ localId: "other" }] });
    await assert.rejects(api.signInAnonymously(auth), code("user-mismatch"));
    assert.equal(auth.currentUser, null);
  }));
test("unsubscribed callbacks stay silent, app deletion invalidates retained users", () =>
  scene(async ({ app, auth }) => {
    let n = 0;
    const cancel = auth.onAuthStateChanged(() => n++);
    cancel();
    const { user } = await api.signInAnonymously(auth);
    await apps.deleteApp(app);
    assert.equal(n, 0);
    await assert.rejects(user.getIdToken(), code("user-token-expired"));
  }));
test("Storage follows account changes and loses authorization after sign-out", () =>
  scene(async ({ host, auth, app }) => {
    const bucket = storage.getStorage(app);
    storage.connectStorageEmulator(bucket, "127.0.0.1", host.port);
    const upload = () =>
      storage.uploadBytesResumable(
        storage.ref(bucket, "trip-uploads/demo/test.png"),
        new Uint8Array(8),
        { contentType: "image/png" },
      );
    host.rules = true;
    await assert.rejects(upload(), { code: "storage/unauthorized" });
    const { user } = await api.signInWithCustomToken(auth, "fixture");
    await upload();
    assert.equal(
      host.requests.at(-1).headers.authorization,
      "Firebase " + (await user.getIdToken()),
    );
    await auth.signOut();
    await assert.rejects(upload(), { code: "storage/unauthorized" });
    assert.equal(host.requests.at(-1).headers.authorization, undefined);
  }));
test("callback HTML accepts bounded form posts, escaping all user data", async () => {
  const { handleAuthCallback } = require(
    process.env.VAUTH_CALLBACK || "../callback.cjs",
  );
  const post = (body) =>
    handleAuthCallback(
      new Request("https://example.invalid/vfirebase-auth/callback", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      }),
    );
  const response = await post("code=</div><script>1</script>&state=x");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.doesNotMatch(await response.text(), /<script>/);
  assert.equal((await post("x".repeat(65537))).status, 413);
});

const direct = require(
  require("node:path").join(
    require("node:path").dirname(
      require.resolve(process.env.VAUTH_ENTRY || "../index.cjs"),
    ),
    "browser.cjs",
  ),
);
const appleConfig = {
  clientId: "test.service",
  redirectURI: "https://example.test/sign-in",
};
async function webScene(body) {
  await scene(async (state) => {
    const previous = globalThis.window;
    const win = { isSecureContext: true, crypto: globalThis.crypto };
    globalThis.window = win;
    try {
      await state.auth.authStateReady();
      await body({ ...state, win });
    } finally {
      if (previous === undefined) delete globalThis.window;
      else globalThis.window = previous;
    }
  });
}
function googleFixture(win) {
  let config;
  const buttons = [],
    children = new Set();
  const container = {
    ownerDocument: {
      createElement() {
        return {
          remove() {
            children.delete(this);
          },
        };
      },
    },
    appendChild(node) {
      children.add(node);
    },
  };
  win.google = {
    accounts: {
      id: {
        initialize(options) {
          assert.equal(config, undefined);
          config = options;
        },
        renderButton(node, options) {
          assert.ok(children.has(node));
          buttons.push(options);
        },
      },
    },
  };
  return {
    container,
    buttons,
    children,
    reply(index, token) {
      config.callback({ credential: token, state: buttons[index].state });
    },
  };
}
test("direct flows reject unavailable libraries without starting an alternate flow", () =>
  webScene(async ({ auth, host }) => {
    assert.throws(
      () => direct.renderGoogleButton(auth, {}, {}),
      code("provider-sdk-unavailable"),
    );
    await assert.rejects(
      direct.prepareAppleSignIn(auth, appleConfig),
      code("provider-sdk-unavailable"),
    );
    assert.equal(host.calls.length, 0);
  }));
test("GIS shares initialization, scopes results by click and detaches exactly its own mount", () =>
  webScene(async ({ auth, host, win }) => {
    const g = googleFixture(win),
      pending = Promise.withResolvers();
    const values = {
      clientId: "web",
      onSuccess: pending.resolve,
      onError: pending.reject,
    };
    const first = direct.renderGoogleButton(auth, g.container, {
      ...values,
      onSuccess: () => assert.fail("stale result"),
    });
    const second = direct.renderGoogleButton(auth, g.container, values);
    assert.notEqual(g.buttons[0].state, g.buttons[1].state);
    assert.throws(
      () =>
        direct.renderGoogleButton(auth, g.container, {
          ...values,
          clientId: "other",
        }),
      code("already-initialized"),
    );
    g.reply(1, "unclicked");
    g.buttons[0].click_listener();
    g.buttons[1].click_listener();
    g.reply(0, "wrong button");
    first();
    g.reply(1, "google+id=str&");
    g.reply(1, "duplicate");
    const result = await pending.promise;
    assert.equal(result.providerId, "google.com");
    const requests = host.calls.filter((x) => x.call === "signInWithIdp");
    assert.equal(requests.length, 1);
    const params = new URLSearchParams(requests[0].input.postBody);
    assert.equal(params.get("id_token"), "google+id=str&");
    assert.equal(params.has("access_token"), false);
    assert.equal(g.children.size, 1);
    second();
    second();
    assert.equal(g.children.size, 0);
  }));
test("disposed or signed-out Google gestures cannot restore a session", () =>
  webScene(async ({ auth, host, win }) => {
    const g = googleFixture(win),
      done = Promise.withResolvers();
    const options = {
      clientId: "web",
      onSuccess: () => assert.fail("late sign-in"),
      onError: done.resolve,
    };
    const off = direct.renderGoogleButton(auth, g.container, options);
    g.buttons[0].click_listener();
    off();
    g.reply(0, "late");
    const cleanup = direct.renderGoogleButton(auth, g.container, options);
    g.buttons[1].click_listener();
    await auth.signOut();
    g.reply(1, "late");
    assert.equal((await done.promise).code, "auth/cancelled-popup-request");
    assert.equal(host.calls.length, 0);
    cleanup();
  }));
test("linking Google cannot become sign-in after a session switch or credential collision", () =>
  webScene(async ({ auth, host, win }) => {
    const g = googleFixture(win);
    const user = (await api.signInAnonymously(auth)).user;
    const done = Promise.withResolvers();
    const options = {
      clientId: "web",
      linkTo: user,
      onError: done.resolve,
      onSuccess: () => assert.fail(),
    };
    assert.throws(
      () =>
        direct.renderGoogleButton(auth, g.container, {
          ...options,
          linkTo: null,
        }),
      code("user-mismatch"),
    );
    const cleanup = direct.renderGoogleButton(auth, g.container, options);
    host.intercept = (method, input, send, fail) =>
      method === "signInWithIdp" && fail("FEDERATED_USER_ID_ALREADY_LINKED");
    g.buttons[0].click_listener();
    g.reply(0, "used");
    assert.equal((await done.promise).code, "auth/credential-already-in-use");
    assert.equal(auth.currentUser, user);
    cleanup();
    const next = Promise.withResolvers();
    const off = direct.renderGoogleButton(auth, g.container, {
      ...options,
      onError: next.resolve,
    });
    await auth.signOut();
    g.buttons[1].click_listener();
    assert.equal((await next.promise).code, "auth/user-mismatch");
    assert.equal(
      host.calls.filter((x) => x.call === "signInWithIdp").length,
      1,
    );
    off();
  }));
test("Apple sees a fresh hash, Firebase gets the original nonce, and a gesture runs once", () =>
  webScene(async ({ auth, host, win }) => {
    const requests = [];
    win.AppleID = {
      auth: {
        async signIn(config) {
          requests.push(config);
          return {
            authorization: { state: config.state, id_token: "apple-token" },
          };
        },
      },
    };
    const hashes = new Set(),
      states = new Set();
    for (let i = 0; i < 2; i++) {
      const action = await direct.prepareAppleSignIn(auth, appleConfig);
      const pending = action.start();
      assert.equal(
        requests.length,
        i + 1,
        "the call must stay in the click stack",
      );
      const result = await pending;
      assert.equal(result.providerId, "apple.com");
      const config = requests[i];
      assert.equal(config.usePopup, true);
      assert.equal(config.scope, "name email");
      assert.equal(config.redirectURI, appleConfig.redirectURI);
      const form = new URLSearchParams(
        host.calls
          .filter((x) => x.call === "signInWithIdp")
          .at(-1).input.postBody,
      );
      const raw = form.get("nonce");
      assert.match(raw, /^[a-f0-9]{64}$/);
      assert.ok(!JSON.stringify(config).includes(raw));
      assert.equal(
        require("node:crypto").createHash("sha256").update(raw).digest("hex"),
        config.nonce,
      );
      assert.equal(form.get("id_token"), "apple-token");
      hashes.add(config.nonce);
      states.add(config.state);
      await assert.rejects(action.start(), code("cancelled-popup-request"));
      await auth.signOut();
    }
    assert.equal(hashes.size, 2);
    assert.equal(states.size, 2);
  }));
test("Apple replies with wrong state, missing tokens, closure or cancellation never reach Firebase", () =>
  webScene(async ({ auth, host, win }) => {
    const apple = (win.AppleID = {
      auth: {
        async signIn() {
          return { authorization: { state: "wrong", id_token: "x" } };
        },
      },
    });
    const setup = () => direct.prepareAppleSignIn(auth, appleConfig);
    await assert.rejects(
      direct.prepareAppleSignIn(auth, {
        ...appleConfig,
        redirectURI: "http://example.test",
      }),
      code("invalid-continue-uri"),
    );
    await assert.rejects((await setup()).start(), code("invalid-auth-event"));
    apple.auth.signIn = async ({ state }) => ({ authorization: { state } });
    await assert.rejects((await setup()).start(), code("invalid-credential"));
    apple.auth.signIn = async () => {
      throw { error: "popup_closed_by_user" };
    };
    await assert.rejects((await setup()).start(), code("popup-closed-by-user"));
    const later = Promise.withResolvers();
    let state;
    apple.auth.signIn = (config) => {
      state = config.state;
      return later.promise;
    };
    const attempt = await setup();
    const result = attempt.start();
    attempt.cancel();
    await assert.rejects(result, code("cancelled-popup-request"));
    later.resolve({ authorization: { state, id_token: "late" } });
    assert.equal(host.calls.length, 0);
  }));
test("starting a new provider rejects an older provider response", () =>
  webScene(async ({ auth, win, host }) => {
    const g = googleFixture(win),
      done = Promise.withResolvers();
    const off = direct.renderGoogleButton(auth, g.container, {
      clientId: "test",
      onSuccess: () => assert.fail(),
      onError: done.resolve,
    });
    g.buttons[0].click_listener();
    win.AppleID = {
      auth: {
        async signIn() {
          throw { error: "popup_closed_by_user" };
        },
      },
    };
    const attempt = await direct.prepareAppleSignIn(auth, appleConfig);
    await assert.rejects(attempt.start(), code("popup-closed-by-user"));
    g.reply(0, "late");
    assert.equal((await done.promise).code, "auth/cancelled-popup-request");
    assert.equal(host.calls.length, 0);
    off();
  }));
