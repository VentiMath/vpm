"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path");
require("../../../scripts/check-bun.cjs");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/firebase-client-conformance";
const control = fixture + "/current/node_modules/@firebase/app-compat";
const options = {
  apiKey: "fixture",
  appId: "1:1:web:test",
  projectId: "demo-local",
  authDomain: "demo.invalid",
  storageBucket: "demo-local.appspot.com",
};
const cases = [
  [
    "look up the default app",
    (file) => {
      const f = require(file);
      f.initializeApp(options);
      return () => f.app().name;
    },
    "[DEFAULT]",
  ],
  [
    "repeat initialization",
    (file) => {
      const f = require(file);
      f.initializeApp(options);
      const other = { ...options };
      return () => f.initializeApp(other).name;
    },
    "[DEFAULT]",
  ],
  [
    "list initialized clients",
    (file) => {
      const f = require(file);
      f.initializeApp(options);
      return () => f.apps.length;
    },
    1,
  ],
  [
    "create and delete a named app",
    (file) => {
      const f = require(file);
      return async () => {
        const a = f.initializeApp(options, "disposable");
        const id = a.options.appId;
        await a.delete();
        return id;
      };
    },
    options.appId,
    true,
  ],
].map(([name, make, expected, async = false]) => ({
  name,
  make,
  async,
  validate: (x) => assert.equal(x, expected),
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
        "../vfirebase-app/index.cjs",
        "../vfirebase-app/heartbeat.cjs",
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
