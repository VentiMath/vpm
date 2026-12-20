"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  { createRequire } = require("node:module");
const { serve } = require("./auth-server.cjs");
const candidate = require(
  process.env.VAUTH_ENTRY || "../../packages/vfirebase-auth",
);
async function exercise(apps, api) {
  const host = await serve(),
    app = apps.initializeApp({ apiKey: "fixture", projectId: "demo-local" });
  try {
    const auth = api.initializeAuth(app, {
      persistence: api.inMemoryPersistence,
    });
    assert.equal(auth, api.getAuth(app));
    api.connectAuthEmulator(auth, host.origin, { disableWarnings: true });
    const trace = [],
      ids = [];
    const off = auth.onAuthStateChanged((user) => ids.push(user?.uid ?? null));
    await auth.authStateReady();
    function record(result) {
      const { user, operationType, providerId } = result;
      assert.equal(user, auth.currentUser);
      trace.push([
        operationType,
        providerId,
        user.uid,
        user.displayName,
        user.email,
        user.emailVerified,
        user.isAnonymous,
        user.providerData.map((p) => [p.providerId, p.uid]),
      ]);
    }
    record(await api.signInAnonymously(auth));
    record(await api.signInAnonymously(auth));
    await auth.signOut();
    record(await api.signInWithCustomToken(auth, "fixture"));
    await api.signOut(auth);
    for (const operation of [
      () =>
        api.signInWithEmailAndPassword(auth, "demo@example.invalid", "wrong"),
      () => api.signInWithCustomToken(auth, "bad"),
    ]) {
      let code;
      try {
        await operation();
      } catch (e) {
        code = e.code;
      }
      assert.ok(code);
      trace.push(code);
    }
    record(
      await api.signInWithEmailAndPassword(
        auth,
        "demo@example.invalid",
        "synthetic",
      ),
    );
    const apple = new api.OAuthProvider("apple.com");
    apple.addScope("email").addScope("name");
    const native = apple.credential({
      idToken: "fake+/=&",
      rawNonce: "nonce= &+",
    });
    const linked = await api.linkWithCredential(auth.currentUser, native);
    record(linked);
    const { input } = host.calls.find((x) => x.call === "signInWithIdp");
    assert.ok(input.idToken);
    const form = new URLSearchParams(input.postBody);
    assert.equal(form.get("id_token"), "fake+/=&");
    assert.equal(form.get("nonce"), "nonce= &+");
    await api.signOut(auth);
    record(
      await api.signInWithCredential(
        auth,
        api.GoogleAuthProvider.credential(null, "fake+/="),
      ),
    );
    const internal = app.container.getProvider("auth-internal").getImmediate();
    assert.equal(
      (await internal.getToken()).accessToken,
      await auth.currentUser.getIdToken(),
    );
    assert.equal(internal.getUid(), auth.currentUser.uid);
    host.claim = true;
    const refreshed = await auth.currentUser.getIdTokenResult(true);
    assert.equal(refreshed.claims.canImpersonate, true);
    trace.push(refreshed.signInProvider);
    await auth.signOut();
    await Promise.resolve();
    off();
    assert.equal(await internal.getToken(), null);
    return { trace, ids, methods: host.calls.map((r) => r.call) };
  } finally {
    await apps.deleteApp(app);
    host.close();
  }
}
(async () => {
  for (const dir of [".", "current"]) {
    const load = createRequire(path.resolve(__dirname, dir, "package.json"));
    const apps = load("@firebase/app");
    if (process.argv[2] === "control") {
      if (dir === process.argv[3]) {
        console.log(
          JSON.stringify(await exercise(apps, load("@firebase/auth"))),
        );
        return;
      }
      continue;
    }
    const expected = JSON.parse(
      require("node:child_process").execFileSync(
        process.execPath,
        [__filename, "control", dir],
        { encoding: "utf8" },
      ),
    );
    assert.deepEqual(await exercise(apps, candidate), expected);
    console.log(
      dir,
      expected.trace.length,
      "auth outcomes,",
      expected.ids.length,
      "observer events,",
      expected.methods.length,
      "requests match",
    );
  }
  await exercise(require("../../packages/vfirebase-app"), candidate);
  console.log("VPM App with VPM Auth passed");
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
