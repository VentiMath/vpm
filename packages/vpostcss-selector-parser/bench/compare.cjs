"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/postcss-selector-parser-conformance";
const { workload } = require(path.resolve(root, fixture, "workload.cjs"));
let run;
function scenario(name, setup, validate) {
  return {
    name,
    async make(line) {
      run ??= await workload(line);
      assert.equal(run.selectors.length, 350);
      return setup(run);
    },
    validate,
  };
}

require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "postcss-selector-parser",
    vpm: "vpm",
    cases: [
      scenario(
        "Typography 350 selector pass",
        ({ extract, selectors }) =>
          () =>
            selectors.map((selector) => extract(selector)),
        (rows) => {
          assert.equal(rows.length, 350);
          assert.equal(rows.filter(([pseudo]) => pseudo !== null).length, 8);
          assert.ok(rows.some(([a, b]) => a === "::marker" && b === "ol > li"));
        },
      ),
      scenario(
        "Shared list marker",
        ({ extract }) =>
          () =>
            extract("ol > li::marker, ul > li::marker"),
        (result) => assert.deepEqual(result, ["::marker", "ol > li, ul > li"]),
      ),
      scenario(
        "Nested list and attribute",
        ({ parser }) => {
          const p = parser();
          return () =>
            p.astSync(
              ':is(article, section) > ol[type="A" s] > li:not(.quiet)::marker',
            );
        },
        (tree) => {
          assert.equal(tree.first.first.length, 2);
          assert.equal(tree.first.at(3).value, "A");
          assert.equal(tree.first.last.value, "::marker");
        },
      ),
    ],
    files: [
      "index.cjs",
      "tree.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "/workload.cjs",
      fixture + "/package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
