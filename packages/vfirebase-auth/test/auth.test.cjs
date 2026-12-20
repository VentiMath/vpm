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
