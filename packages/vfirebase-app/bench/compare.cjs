"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path");
require("../../../scripts/check-bun.cjs");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/firebase-client-conformance";
const control = fixture + "/current/node_modules/@firebase/app";
const options = {
  apiKey: "fixture",
  appId: "1:1:web:test",
  projectId: "demo-local",
  authDomain: "demo.invalid",
  storageBucket: "demo-local.appspot.com",
};
function cold(file) {
  const api = require(file);
  return async () => {
    const app = api.initializeApp(options, "disposable");
    const id = app.options.appId;
    await api.deleteApp(app);
    return id;
  };
}
const cases = [
  [
    "look up the default app",
    (file) => {
      const api = require(file);
      api.initializeApp(options);
      return () => api.getApp().name;
    },
    "[DEFAULT]",
  ],
  [
    "repeat initialization",
    (file) => {
      const api = require(file);
      api.initializeApp(options);
      const config = { ...options };
      return () => api.initializeApp(config).name;
    },
    "[DEFAULT]",
  ],
  ["create and delete a named app", cold, options.appId, true],
].map(([name, make, expected, async = false]) => ({
  name,
  make,
  async,
  validate: (value) => assert.equal(value, expected),
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream: require.resolve(path.resolve(root, control)),
    vpm: path.join(root, "index.cjs"),
    files: [
      "index.cjs",
      "index.mjs",
      "PROVENANCE.json",
      "package.json",
      "bench/compare.cjs",
      "../../scripts/check-bun.cjs",
      control,
      fixture + "/current/package-lock.json",
      ...[
        "heartbeat.cjs",
        "../vfirebase-component/index.cjs",
        "../vfirebase-util/index.cjs",
        "../vfirebase-util/values.cjs",
        "../vfirebase-util/environment.cjs",
        "../vfirebase-util/bytes.cjs",
        "../vfirebase-util/signals.cjs",
        "../vfirebase-util/checksum.cjs",
        "../vfirebase-logger/index.cjs",
        "../vidb/index.cjs",
      ],
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
