"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path");
const { runInThisContext } = require("node:vm");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  vpm = "vsource-map-support",
  upstream = "source-map-support";
const fixture = "../../scripts/pirates-conformance/";
const source = "/vpm-tools/worker.js",
  item = { source, line: 1, column: 19 };
const contents = "const result = 2;\n    throw new Error('failed');";
const map = {
  version: 3,
  sources: ["/vpm-tools/input.ts"],
  names: [],
  mappings: "AACI",
  sourcesContent: [contents],
};
// Babel installs one provider per process, shared by all three cases.
let installed;
function setup(side) {
  if (installed) return installed;
  const api = require(
    side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
  );
  api.install({
    environment: "node",
    handleUncaughtExceptions: false,
    retrieveSourceMap: (file) => (file === source ? { url: null, map } : null),
  });
  installed = api;
  return api;
}
const check = (v) =>
  assert.deepEqual(v, {
    source: map.sources[0],
    name: null,
    line: 2,
    column: 4,
  });
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      {
        name: "Babel in-memory lookup",
        make(side) {
          const api = setup(side);
          return () => api.mapSourcePosition(item);
        },
        validate: check,
      },
      {
        name: "Unmapped worker frame",
        make(side) {
          const api = setup(side),
            other = { source: "/vpm-tools/unmapped.js", line: 2, column: 2 };
          return () => api.mapSourcePosition(other);
        },
        validate(v) {
          assert.equal(v.source, "/vpm-tools/unmapped.js");
        },
      },
      {
        name: "Error stack with a mapped frame",
        make(side) {
          setup(side);
          return runInThisContext(
            "(function run(){return new Error('failed').stack})",
            { filename: source },
          );
        },
        validate(v) {
          assert.ok(v.includes("/vpm-tools/input.ts:2:5"), v);
        },
      },
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "package-lock.json",
      "../vsource-map/index.cjs",
      ...["index", "paths", "codec", "consumer"].map(
        (name) => "../vsource-map-js/" + name + ".cjs",
      ),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
