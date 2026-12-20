"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const entry = process.env.VCLIENT_ENTRY || "../index.cjs";
const firebase = require(entry);
const { Component } = require("node:module").createRequire(
  require.resolve(entry),
)("vfirebase-component");
const core = firebase.INTERNAL.modularAPIs;
const options = { projectId: "demo", appId: "example" };
const hasCode = (code) => (error) =>
  error instanceof core.FirebaseError && error.code === code;

test("a named app does not stand in for the default client", async () => {
  const extra = firebase.initializeApp(options, "extra");
  assert.throws(() => firebase.app(), hasCode("app-compat/no-app"));
  const first = core.initializeApp(options);
  const app = firebase.initializeApp({ ...options });
  assert.equal(app._delegate, first);
  assert.equal(firebase.initializeApp(options), app);
  assert.equal(firebase.app(), app);
  assert.equal(firebase.app("extra"), extra);
  assert.equal(app.container.getProvider("app-compat").getImmediate(), app);
  assert.ok(app instanceof firebase.app.App);
  assert.equal(app.firebase, firebase);
  firebase.apps.splice(0);
  assert.deepEqual(firebase.apps, [extra, app]);
  app.automaticDataCollectionEnabled = false;
  assert.equal(first.automaticDataCollectionEnabled, false);
  assert.deepEqual(app.toJSON(), {
    name: "[DEFAULT]",
    options,
    automaticDataCollectionEnabled: false,
  });
  assert.throws(
    () => firebase.initializeApp({ apiKey: "do-not-print" }),
    (e) =>
      hasCode("app/duplicate-app")(e) && !e.message.includes("do-not-print"),
  );
  await Promise.all([extra.delete(), app.delete()]);
  assert.equal(core.getApps().length, 0);
});

test("service constructors and functions work before and after app creation", async () => {
  const old = firebase.initializeApp(options, "early");
  class Credential {}
  const service = new Component(
    "checkauth-compat",
    (c) => ({ app: c.getProvider("app-compat").getImmediate() }),
    "PUBLIC",
  ).setServiceProps({ Credential, helpers: { time: () => 12 } });
  const factory = firebase.INTERNAL.registerComponent(service);
  const recent = firebase.initializeApp(options, "late");
  assert.equal(firebase.checkauth, factory);
  assert.equal(firebase.INTERNAL.registerComponent(service), factory);
  assert.equal(firebase.checkauth.Credential, Credential);
  assert.equal(firebase.checkauth.helpers.time(), 12);
  assert.equal(firebase.checkauth(old), old.checkauth());
  assert.equal(recent.checkauth().app, recent);
  assert.notEqual(recent.checkauth(), old.checkauth());
  assert.throws(
    () => firebase.checkauth({}),
    hasCode("app-compat/invalid-app-argument"),
  );
  await old.delete();
  await recent.delete();
  assert.throws(() => old.checkauth(), hasCode("app/app-deleted"));
});

test("explicit service instances and removal are scoped by identifier", async () => {
  const app = firebase.initializeApp(options, "buckets");
  const service = new Component(
    "files-compat",
    (_c, { instanceIdentifier }) => ({ id: instanceIdentifier }),
    "PUBLIC",
  )
    .setMultipleInstances(true)
    .setInstantiationMode("EXPLICIT");
  firebase.INTERNAL.registerComponent(service);
  const a = app.files("a"),
    b = app.files("b");
  assert.equal(a.id, "a");
  assert.equal(b.id, "b");
  assert.equal(app.files("a"), a);
  app._removeServiceInstance("files-compat", "a");
  assert.notEqual(app.files("a"), a);
  assert.equal(app.files("b"), b);
  await app.delete();
});

test("private providers stay off the public namespace", async () => {
  assert.equal(
    firebase.INTERNAL.registerComponent(
      new Component("local-cache", () => ({ ok: true }), "PRIVATE"),
    ),
    null,
  );
  const app = firebase.initializeApp(options, "private");
  assert.equal(firebase["local-cache"], undefined);
  assert.equal(app["local-cache"], undefined);
  assert.equal(app._getService("local-cache").ok, true);
  await app.delete();
});

test("deletion from the modular SDK evicts stale wrappers even after name reuse", async () => {
  const old = firebase.initializeApp(options, "shared");
  await core.deleteApp(old._delegate);
  const fresh = core.initializeApp({ appId: "new" }, "shared");
  assert.deepEqual(firebase.apps, []);
  assert.throws(() => firebase.app("shared"), hasCode("app-compat/no-app"));
  const current = firebase.initializeApp({ appId: "new" }, "shared");
  assert.equal(current._delegate, fresh);
  assert.notEqual(current, old);
  await current.delete();
});

test("an old delete cannot evict a replacement while cleanup completes", async () => {
  const old = firebase.initializeApp(options, "recycle");
  const closing = old.delete();
  const fresh = firebase.initializeApp(options, "recycle");
  await closing;
  assert.equal(firebase.app("recycle"), fresh);
  assert.notEqual(fresh, old);
  await fresh.delete();
});

test("ordinary app names cannot change namespace objects", async () => {
  for (const key of ["__proto__", "constructor", "toString"]) {
    const app = firebase.initializeApp(options, key);
    assert.equal(firebase.app(key), app);
    await app.delete();
  }
  assert.deepEqual(firebase.apps, []);
});

test("a modular-only client stays outside the compatibility namespace", async () => {
  const only = core.initializeApp(options, "modular");
  const shared = firebase.initializeApp(options, "namespaced");
  assert.deepEqual(firebase.apps, [shared]);
  assert.throws(() => firebase.app("modular"), hasCode("app-compat/no-app"));
  const closing = core.deleteApp(shared._delegate);
  assert.deepEqual(firebase.apps, []);
  await closing;
  await core.deleteApp(only);
});
