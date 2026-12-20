"use strict";
const assert = require("node:assert/strict"),
  path = require("node:path");
require("../../../scripts/check-bun.cjs");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/firebase-client-conformance";
const control = fixture + "/node_modules/util-current";
const config = {
  appId: "1:1:web:fixture",
  projectId: "demo-local",
  authDomain: "demo.local",
  options: { list: ["a", "b"], debug: false },
};
const clone = structuredClone(config);
const text = "Napkin — x² ≥ 0. ".repeat(12),
  encoded = Buffer.from(text).toString("base64url");
const bytes = Buffer.from(text),
  checksum = [
    ...require("node:crypto").createHash("sha1").update(bytes).digest(),
  ];
const cases = [
  ["compare app options", (u) => () => u.deepEqual(config, clone), true],
  ["copy client settings", (u) => () => u.deepCopy(config), config],
  [
    "URL-safe UTF-8 encoding",
    (u) => () => u.base64urlEncodeWithoutPadding(text),
    encoded,
  ],
  ["decode client metadata", (u) => () => u.base64Decode(encoded), text],
  [
    "database checksum",
    (u) => {
      const digest = new u.Sha1();
      return () => {
        digest.reset();
        digest.update(bytes);
        return digest.digest();
      };
    },
    checksum,
  ],
].map(([name, setup, expected]) => ({
  name,
  make: (file) => setup(require(file)),
  validate: (value) => assert.deepEqual(value, expected),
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
      fixture + "/package-lock.json",
      ...[
        "values.cjs",
        "signals.cjs",
        "checksum.cjs",
        "bytes.cjs",
        "environment.cjs",
      ],
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
