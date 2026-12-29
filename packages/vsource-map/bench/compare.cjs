"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const root = resolve(__dirname, ".."),
  vpm = "vsource-map",
  upstream = "source-map",
  fixture = "../../scripts/pirates-conformance/";
const printer = require("../../../scripts/pirates-conformance/maps.cjs");
const input = Array.from(
  { length: 24 },
  (_, i) => "export const text" + i + " = format(" + i + ");",
).join("\n");
const load = (side) =>
  require(
    side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
  );
// Build the shared inputs without loading either timed implementation.
const raw = {
  version: 3,
  sources: ["source.ts"],
  names: [],
  sourcesContent: [input],
  mappings: Array.from(
    { length: 24 },
    (_, i) => (i ? "EAC7B" : "EAAA") + ",CAAC".repeat(29),
  ).join(";"),
};
const query = { line: 23, column: 18 };
const expected = { source: "source.ts", line: 23, column: 16, name: null };
function lookup(cold) {
  return {
    name: cold ? "First mapped stack position" : "Warm mapped stack position",
    make(side) {
      const C = load(side).SourceMapConsumer;
      if (cold) return () => new C(raw).originalPositionFor(query);
      const c = new C(raw);
      return () => c.originalPositionFor(query);
    },
    validate: (v) => assert.deepEqual(v, expected),
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      {
        name: "Recast print and map",
        make(side) {
          const { print } = printer(load(side));
          return () => print(input, "source.ts", "stage.js");
        },
        validate(v) {
          assert.deepEqual(v.map.sourcesContent, [input]);
          assert.equal(v.map.mappings.split(";").length, 24);
        },
      },
      {
        name: "Recast map composition",
        make(side) {
          const { print, compose } = printer(load(side));
          const a = print(input, "source.ts", "stage.js");
          const b = print(a.code, "stage.js", "output.js");
          return () => compose(a.map, b.map);
        },
        validate(v) {
          assert.deepEqual(v.sources, ["source.ts"]);
          assert.equal(v.file, "output.js");
        },
      },
      lookup(true),
      lookup(false),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "maps.cjs",
      fixture + "recast/package-lock.json",
      fixture + "package-lock.json",
      ...["index", "paths", "codec", "generator", "consumer"].map(
        (name) => "../vsource-map-js/" + name + ".cjs",
      ),
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
