"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict"),
  { readFileSync } = require("node:fs");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/babel-types-conformance/",
  upstream = "@babel/helper-globals",
  vpm = "vbabel-helper-globals";
const stems = ["builtin-lower", "builtin-upper"];
function sources(side) {
  const base =
    side === upstream
      ? resolve(root, controls, "node_modules", upstream)
      : root;
  return stems.map((stem) =>
    readFileSync(resolve(base, "data", stem + ".json"), "utf8"),
  );
}
const expected = sources(upstream).flatMap((s) => JSON.parse(s));
const cases = [
  {
    name: "Parse and combine both builtin JSON tables",
    make(side) {
      const [lower, upper] = sources(side);
      return () => [...JSON.parse(lower), ...JSON.parse(upper)];
    },
    validate(out) {
      assert.deepEqual(out, expected);
    },
  },
  {
    name: "Check a mixed batch using the same scope list",
    make(side) {
      const list = sources(side).flatMap((s) => JSON.parse(s));
      const probes = [
        "undefined",
        "parseFloat",
        "Array",
        "Set",
        "data",
        "window",
        "Promise",
        "__proto__",
        "useState",
        "getValue",
        "WeakSet",
        "arguments",
      ];
      return () => {
        let hits = 0;
        for (const key of probes) if (list.includes(key)) hits++;
        return hits;
      };
    },
    validate(out) {
      assert.equal(out, 6);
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
      "bench/compare.cjs",
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "data",
      controls + "names.cjs",
      controls + "package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
