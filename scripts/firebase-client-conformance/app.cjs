"use strict";
const assert = require("node:assert/strict");
const implementation = require(
  process.env.VCLIENT_ENTRY || "../../packages/vfirebase-app",
);
const { Component } = require("@firebase/component");
async function trace(api) {
  const rows = [];
  const code = (read) => {
    try {
      read();
      return null;
    } catch (e) {
      return e.code;
    }
  };
  const entry = new Component(
    "demo-counter",
    (box, { instanceIdentifier: key }) => ({ name: box.name, key }),
    "PRIVATE",
  ).setMultipleInstances(true);
  const config = {
    appId: "1:1:web:fixture",
    projectId: "demo",
    apiKey: "fixture",
  };
  rows.push(
    code(() => api.getApp()),
    code(() => api.initializeApp({}, "")),
  );
  const other = api.initializeApp(config, "other");
  rows.push(
    code(() => api.getApp()),
    api._registerComponent(entry),
    api._registerComponent(entry),
  );
  const primary = api.initializeApp(config);
  rows.push(
    primary === api.getApp(),
    api.initializeApp({ ...config }) === primary,
    api.getApp("other") === other,
    api.getApps().map((a) => a.name),
  );
  rows.push(
    primary.name,
    primary.options,
    primary.automaticDataCollectionEnabled,
    other.automaticDataCollectionEnabled,
  );
  primary.automaticDataCollectionEnabled = false;
  rows.push(
    primary.automaticDataCollectionEnabled,
    api.initializeApp(config) === primary,
    code(() => api.initializeApp({ projectId: "changed" })),
    code(() =>
      api.initializeApp(config, { automaticDataCollectionEnabled: false }),
    ),
  );
  for (const client of [primary, other]) {
    const p = api._getProvider(client, "demo-counter");
    const v = await p.get("notes");
    rows.push(
      v,
      p.getImmediate({ identifier: "notes" }) === v,
      api._getProvider(client, "app").getImmediate() === client,
    );
    api._removeServiceInstance(client, "demo-counter", "notes");
    rows.push(v !== (await p.get("notes")));
  }
  const logs = [];
  api.setLogLevel("silent");
  api.onLog(({ level, type }) => logs.push([level, type]), { level: "warn" });
  api.registerVersion("bad version", "1");
  api.onLog(null);
  api.registerVersion("bad version", "2");
  rows.push(
    logs,
    code(() => api.onLog([])),
  );
  for (const client of [primary, other]) {
    await api.deleteApp(client);
    rows.push(
      code(() => client.name),
      code(() => client.options),
      api.getApps().map((a) => a.name),
    );
  }
  for (let i = 0; i < 24; i++) {
    const name = "client-" + i;
    const settings = { name, automaticDataCollectionEnabled: i % 2 === 0 };
    const client = api.initializeApp({ projectId: "p" + i }, settings);
    rows.push(
      client.name,
      client.automaticDataCollectionEnabled,
      client.options.projectId,
      api.getApp(name) === client,
    );
    await api.deleteApp(client);
  }
  return rows;
}
(async () => {
  const result = await trace(implementation);
  for (const ref of [
    require("@firebase/app"),
    require("./current/node_modules/@firebase/app"),
  ])
    assert.deepEqual(result, await trace(ref));
  console.log(
    result.length,
    "client observations match @firebase/app 0.14.9 and 0.16.8",
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
