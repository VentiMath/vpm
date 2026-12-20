"use strict";
const assert = require("node:assert/strict");
const { Component } = require("@firebase/component");
const subject = require(
  process.env.VCLIENT_ENTRY || "../../packages/vfirebase-app-compat",
);
const site = require("@firebase/app-compat");
const current = require("./current/node_modules/@firebase/app-compat");

function code(run) {
  try {
    run();
    return null;
  } catch (e) {
    return e.code || e.name;
  }
}
async function trace(ns) {
  const out = [];
  const internal = ns.INTERNAL;
  const opts = { projectId: "demo", appId: "test" };
  const report = (...facts) => out.push(...facts);
  report(
    ns.apps.length,
    code(() => ns.app()),
  );
  const extra = ns.initializeApp(opts, "extra");
  report(
    ns.apps.length,
    code(() => ns.app()),
    ns.app("extra") === extra,
  );
  const app = ns.initializeApp(opts);
  const modular = internal.modularAPIs;
  report(
    ns.app() === app,
    app instanceof ns.app.App,
    ns.initializeApp({ ...opts }) === app,
    app._delegate === modular.getApp(),
    app.firebase === ns,
    app.toJSON(),
    code(() => ns.initializeApp({ projectId: "conflict" })),
  );
  ns.apps.pop();
  report(
    ns.apps.map((a) => a.name),
    internal.useAsService(app, "serverAuth"),
    internal.useAsService(app, "store"),
  );
  app.automaticDataCollectionEnabled = false;
  report(modular.getApp().automaticDataCollectionEnabled);
  const hidden = new Component(
    "internal-example",
    () => ({ ok: true }),
    "PRIVATE",
  );
  report(
    internal.registerComponent(hidden) === null,
    typeof ns["internal-example"],
  );
  class Credential {}
  const service = new Component(
    "fixture-compat",
    (container, { instanceIdentifier }) => ({
      client: container.getProvider("app-compat").getImmediate(),
      key: instanceIdentifier,
    }),
    "PUBLIC",
  )
    .setMultipleInstances(true)
    .setServiceProps({ Credential, statics: { number: () => 7 } });
  const access = internal.registerComponent(service);
  report(
    access === ns.fixture,
    ns.fixture.Credential === Credential,
    ns.fixture.statics.number(),
    ns.fixture() === app.fixture(),
    ns.fixture(extra).client === extra,
    code(() => ns.fixture({})),
    ns.fixture() !== ns.fixture(extra),
  );
  for (let j = 0; j < 16; j++) {
    const id = "client-" + j;
    const created = ns.initializeApp(opts, {
      name: id,
      automaticDataCollectionEnabled: j % 2 === 0,
    });
    const value = created.fixture("bucket");
    report(
      created === ns.app(id),
      created.automaticDataCollectionEnabled,
      value === created.fixture("bucket"),
      value !== created.fixture("other"),
      value.client === created,
      value.key,
      ns.fixture(created).client === created,
    );
    await created.delete();
    report(
      code(() => ns.app(id)),
      ns.apps.length,
    );
  }
  await app.delete();
  report(
    code(() => app.name),
    code(() => ns.app()),
    modular.getApps().map((a) => a.name),
  );
  await extra.delete();
  report(ns.apps.length);
  return out;
}
(async () => {
  const tested = await trace(subject);
  for (const sdk of [site, current]) assert.deepEqual(tested, await trace(sdk));
  console.log(
    tested.length +
      " namespace observations matched @firebase/app-compat 0.5.9 and 0.5.24",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
