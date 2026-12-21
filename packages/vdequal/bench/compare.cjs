"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/dequal-conformance";
const { trace, library } = require(path.resolve(root, fixture, "trace.cjs"));
function replay(name, key) {
  return {
    name,
    make(line) {
      const compare = library(line);
      const pairs = recording()[key];
      for (const [x, y, r] of pairs) assert.equal(compare(x, y), r);
      return () => {
        let count = 0;
        for (let i = 0; i < pairs.length; i++) {
          const pair = pairs[i];
          if (compare(pair[0], pair[1])) count++;
        }
        return count;
      };
    },
    validate(result) {
      assert.equal(result, key === "lookups" ? 113 : 0);
    },
  };
}
let data;
function recording() {
  return (data ??= trace(library("dequal")));
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "dequal",
    vpm: "vdequal",
    cases: [
      replay("Role table replay (6,328 comparisons)", "setup"),
      replay("Attribute replay (329 comparisons)", "lookups"),
    ],
    files: [
      "index.cjs",
      "compare.cjs",
      "lite.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "/trace.cjs",
      fixture + "/package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
