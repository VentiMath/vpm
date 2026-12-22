"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/leaves/";
const upstream = "strict-event-emitter",
  vpm = "vstrict-event-emitter";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "Dispatch request",
    make(line) {
      const f = load(line);
      const events = new f.Emitter();
      events.on("request", (n) => n);
      return () => events.emit("request", 42);
    },
    validate(x) {
      assert.deepEqual(x, true);
    },
  },
  {
    name: "Subscribe once and deliver",
    make(line) {
      const f = load(line);
      const events = new f.Emitter(),
        fn = (n) => n;
      return () => (events.once("end", fn), events.emit("end", 4));
    },
    validate(x) {
      assert.deepEqual(x, true);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
