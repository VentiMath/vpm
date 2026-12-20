"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
require("../../../scripts/check-bun.cjs");
const root = path.resolve(__dirname, "..");
const control = "../../scripts/firebase-logger-conformance";
const event = { state: "pending", count: 4, ids: ["a", "b"] };
const cases = [
  {
    name: "debug below console threshold",
    make(file) {
      const l = new (require(file).Logger)("client");
      return () => l.debug("state", event);
    },
    validate(value) {
      assert.equal(value, undefined);
    },
  },
  {
    name: "custom handler",
    make(file) {
      const l = new (require(file).Logger)("auth");
      let received;
      l.logHandler = (_logger, _level, what) => {
        received = what;
      };
      return () => {
        l.info(event);
        return received;
      };
    },
    validate(value) {
      assert.equal(value, event);
    },
  },
  ...[false, true].map((active) => ({
    name: active ? "delivered diagnostic" : "suppressed diagnostic",
    make(file) {
      const api = require(file),
        l = new api.Logger("firestore");
      let message;
      l.logHandler = () => {};
      api.setUserLogHandler(
        (entry) => {
          message = entry.message;
        },
        { level: active ? "debug" : "warn" },
      );
      return () => {
        message = null;
        l.debug("change", event);
        return message;
      };
    },
    validate(value) {
      assert.equal(value, active ? "change " + JSON.stringify(event) : null);
    },
  })),
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream: require.resolve(
      path.join(root, control, "node_modules/logger-current"),
    ),
    vpm: path.join(root, "index.cjs"),
    files: [
      "index.cjs",
      "index.mjs",
      "PROVENANCE.json",
      "package.json",
      "bench/compare.cjs",
      "../../scripts/check-bun.cjs",
      control + "/package-lock.json",
      control + "/node_modules/logger-current",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
