"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  fixture = "../../scripts/pirates-conformance/";
const { app, nested, dispose } =
  require("../../../scripts/pirates-conformance/roots.cjs")();
const vpm = "vpkg-dir",
  upstream = "pkg-dir";
function lookup(name, dir, async = false) {
  return {
    name,
    async,
    make(side) {
      const pkg = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      );
      const find = async ? pkg : pkg.sync;
      return () => find(dir);
    },
    validate(value) {
      assert.equal(value, app);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cleanup: dispose,
    cases: [
      lookup("Sync at package root", app),
      lookup("Sync four levels below", nested),
      lookup("Async at package root", app, true),
      lookup("Async four levels below", nested, true),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "roots.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
