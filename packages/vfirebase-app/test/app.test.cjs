"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const api = require(process.env.VCLIENT_ENTRY || "../index.cjs");
const {
  initializeApp,
  getApp,
  getApps,
  deleteApp,
  _registerComponent,
  _getProvider,
} = api;
const { Component } = require("node:module").createRequire(
  require.resolve(process.env.VCLIENT_ENTRY || "../index.cjs"),
)("vfirebase-component");
const error = (code) => (e) =>
  e instanceof api.FirebaseError && e.code === "app/" + code;
test("default and named clients are independent, repeated initialization is idempotent", async () => {
  const conf = { apiKey: "fixture", projectId: "demo" };
  const named = initializeApp(conf, "other");
  assert.throws(() => getApp(), error("no-app"));
  const app = initializeApp(conf);
  assert.equal(initializeApp({ ...conf }, { name: "[DEFAULT]" }), app);
  assert.notEqual(app.options, conf);
  assert.equal(getApp("other"), named);
  assert.equal(app.automaticDataCollectionEnabled, true);
  app.automaticDataCollectionEnabled = false;
  assert.equal(initializeApp(conf), app);
  assert.equal(app.automaticDataCollectionEnabled, false);
  getApps().length = 0;
  assert.deepEqual(getApps(), [named, app]);
  await Promise.all(getApps().map(deleteApp));
  assert.throws(() => app.name, error("app-deleted"));
});
test("default config is discovered only for the default client", async () => {
  const previous = globalThis.__FIREBASE_DEFAULTS__;
  try {
    globalThis.__FIREBASE_DEFAULTS__ = { config: { appId: "demo" } };
    assert.throws(() => getApp("other"), error("no-app"));
    const app = getApp();
    assert.equal(app.options.appId, "demo");
    assert.equal(initializeApp(), app);
    await deleteApp(app);
  } finally {
    if (!previous) delete globalThis.__FIREBASE_DEFAULTS__;
    else globalThis.__FIREBASE_DEFAULTS__ = previous;
  }
});
test("reject invalid names and conflicting options without disclosing either value", async () => {
  assert.throws(() => initializeApp({}, ""), error("bad-app-name"));
  assert.throws(() => api.onLog({}), error("invalid-log-argument"));
  const a = initializeApp({ apiKey: "old-key" }, "owner");
  for (const [options, config, mismatch] of [
    [{ apiKey: "new-key" }, "owner", "options"],
    [
      a.options,
      { name: "owner", automaticDataCollectionEnabled: false },
      "config",
    ],
  ]) {
    assert.throws(
      () => initializeApp(options, config),
      (e) => {
        assert.ok(error("duplicate-app")(e));
        assert.equal(e.customData.mismatchedParam, mismatch);
        assert.doesNotMatch(
          e.message + JSON.stringify(e.customData),
          /old-key|new-key/,
        );
        return true;
      },
    );
  }
  await deleteApp(a);
});
test("late registration covers existing and new clients with distinct named services", async () => {
  const a = initializeApp({}, "a");
  let calls = 0;
  const component = new Component(
    "localStore",
    (box, opts) => ({
      id: opts.instanceIdentifier,
      owner: box.getProvider("app").getImmediate(),
      n: ++calls,
    }),
    "PUBLIC",
  ).setMultipleInstances(true);
  assert.equal(_registerComponent(component), true);
  assert.equal(_registerComponent(component), false);
  const b = initializeApp({}, "b");
  const x = _getProvider(a, "localStore"),
    y = _getProvider(b, "localStore");
  const first = x.getImmediate({ identifier: "class" });
  assert.equal(await x.get("class"), first);
  assert.equal(first.owner, a);
  assert.equal((await y.get("class")).owner, b);
  api._removeServiceInstance(a, "localStore", "class");
  assert.notEqual(first, await x.get("class"));
  await Promise.all([deleteApp(a), deleteApp(b)]);
});
test("concurrent deletion awaits one cleanup and leaves a replacement untouched", async () => {
  const a = initializeApp({}, "race");
  let calls = 0;
  let release;
  const hold = new Promise((resolve) => {
    release = resolve;
  });
  api._addComponent(
    a,
    new Component(
      "held",
      () => ({
        _delete() {
          calls++;
          return hold;
        },
      }),
      "PRIVATE",
    ),
  );
  _getProvider(a, "held").getImmediate();
  const first = deleteApp(a),
    second = deleteApp(a);
  const replacement = initializeApp({}, "race");
  const third = deleteApp(a);
  assert.equal(getApp("race"), replacement);
  release();
  await Promise.all([first, second, third]);
  assert.equal(calls, 1);
  assert.equal(getApp("race"), replacement);
  await deleteApp(replacement);
});
test("failed cleanup leaves an invalidated client and an available name", async () => {
  const a = initializeApp({}, "failed");
  api._addComponent(
    a,
    new Component(
      "bad",
      () => ({
        _delete: async () => {
          throw Error("cleanup");
        },
      }),
      "PRIVATE",
    ),
  );
  _getProvider(a, "bad").getImmediate();
  await assert.rejects(deleteApp(a), /cleanup/);
  assert.throws(() => a.options, error("app-deleted"));
  await deleteApp(initializeApp({}, "failed"));
});
test("heartbeat queue produces one bounded header for a UTC day", async () => {
  const a = initializeApp({ appId: "fixture" }, "telemetry");
  const h = _getProvider(a, "heartbeat").getImmediate();
  await Promise.all([h.triggerHeartbeat(), h.triggerHeartbeat()]);
  const [first, second] = await Promise.all([
    h.getHeartbeatsHeader(),
    h.getHeartbeatsHeader(),
  ]);
  assert.ok(first.length <= 1024);
  assert.equal(second, "");
  const payload = JSON.parse(Buffer.from(first, "base64url").toString());
  assert.equal(payload.version, 2);
  assert.match(payload.heartbeats[0].agent, /fire-core/);
  assert.match(payload.heartbeats[0].dates[0], /^\d{4}-\d\d-\d\d$/);
  await h.triggerHeartbeat();
  assert.equal(await h.getHeartbeatsHeader(), "");
  await deleteApp(a);
});
test("version registration warns through the Firebase log callback and ignores invalid values", async () => {
  const entries = [];
  api.setLogLevel("silent");
  api.onLog((row) => entries.push(row), { level: "warn" });
  api.registerVersion("bad name", "1");
  api.onLog(null);
  api.registerVersion("sample", "1", "local");
  assert.deepEqual(
    entries.map((e) => [e.level, e.type]),
    [["warn", "@firebase/app"]],
  );
  const app = initializeApp({}, "version");
  assert.match(
    _getProvider(app, "platform-logger").getImmediate().getPlatformInfoString(),
    /sample-local\/1/,
  );
  await deleteApp(app);
});
