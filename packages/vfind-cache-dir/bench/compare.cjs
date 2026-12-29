"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve, join } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, "..");
const fixture = "../../scripts/pirates-conformance/";
const { app, nested, dispose } =
  require("../../../scripts/pirates-conformance/roots.cjs")();
const vpm = "vfind-cache-dir",
  upstream = "find-cache-dir";
const name = "@babel/register";
const expected = join(app, "node_modules", ".cache", name);
function lookup(label, options) {
  return {
    name: label,
    make(side) {
      const find = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      );
      return () => find(options);
    },
    validate(value) {
      assert.equal(value, expected);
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
      lookup("Babel cache at package root", { name, cwd: app }),
      lookup("Babel cache four levels below", { name, cwd: nested }),
      lookup("Three source files", {
        name,
        cwd: app,
        files: [
          "src/views/editor/a.ts",
          "src/views/editor/b.ts",
          "src/views/other.js",
        ],
      }),
      lookup("Ensure existing directory", { name, cwd: app, create: true }),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "../vpkg-dir/index.cjs",
      "bench/compare.cjs",
      fixture + "roots.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
