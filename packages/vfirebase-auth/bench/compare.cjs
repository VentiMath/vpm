"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path"),
  { createRequire } = require("node:module");
require("../../../scripts/check-bun.cjs");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/firebase-client-conformance",
  control = fixture + "/current/node_modules/@firebase/auth";
const load = createRequire(
  path.resolve(root, fixture + "/current/package.json"),
);
const {
  serve,
} = require("../../../scripts/firebase-client-conformance/auth-server.cjs");
const active = [];
function session(name, read, expected) {
  return {
    name,
    async: true,
    async make(file) {
      const api = require(file),
        apps = load("@firebase/app"),
        host = await serve();
      const app = apps.initializeApp(
        { apiKey: "fixture", projectId: "demo-local" },
        "bench" + active.length,
      );
      active.push({ app, apps, host });
      const auth = api.initializeAuth(app, {
        persistence: api.inMemoryPersistence,
      });
      api.connectAuthEmulator(auth, host.origin, { disableWarnings: true });
      const { user } = await api.signInWithCustomToken(auth, "fixture");
      return () => {
        host.calls.length = 0;
        return read(user, auth, api);
      };
    },
    validate: (x) => assert.equal(x, expected),
  };
}
const cases = [
  session(
    "get cached ID token",
    async (user) => (await user.getIdToken()).length > 0,
    true,
  ),
  session(
    "read account preview claim",
    async (user) => (await user.getIdTokenResult()).claims.canImpersonate,
    false,
  ),
  session(
    "force ID token refresh on loopback",
    async (user) => (await user.getIdToken(true)).length > 0,
    true,
  ),
  session(
    "email sign-in and lookup on loopback",
    async (_, auth, api) =>
      (
        await api.signInWithEmailAndPassword(
          auth,
          "demo@example.invalid",
          "synthetic",
        )
      ).user.uid,
    "test-user",
  ),
  ...["google.com", "apple.com"].map((provider) =>
    session(
      provider + " ID token exchange and lookup on loopback",
      async (_, auth, api) => {
        const credential =
          provider === "google.com"
            ? api.GoogleAuthProvider.credential("fixture")
            : new api.OAuthProvider(provider).credential({
                idToken: "fixture",
                rawNonce: "example",
              });
        const result = await api.signInWithCredential(auth, credential);
        return result.user.providerData[0].providerId;
      },
      provider,
    ),
  ),
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream: require.resolve(path.resolve(root, control)),
    vpm: path.join(root, "index.cjs"),
    files: [
      "index.cjs",
      "index.mjs",
      "providers.cjs",
      "persistence.cjs",
      "transport.cjs",
      "callback.cjs",
      "browser.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../../scripts/check-bun.cjs",
      fixture + "/auth-server.cjs",
      fixture + "/upload-server.cjs",
      control,
      fixture + "/current/node_modules/@firebase/app",
      fixture + "/current/package-lock.json",
    ],
    async cleanup() {
      for (const { apps, app, host } of active) {
        host.close();
        await apps.deleteApp(app);
      }
    },
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
