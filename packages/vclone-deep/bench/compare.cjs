"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  fixture = "../../scripts/pirates-conformance/";
const { options } = require("../../../scripts/pirates-conformance/clone.cjs");
const upstream = "clone-deep",
  vpm = "vclone-deep";

function workload(name, make, check) {
  let input;
  return {
    name,
    make(side) {
      const copy = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      );
      input = make(options());
      return () => copy(input);
    },
    validate(result) {
      assert.notEqual(result, input);
      assert.deepEqual(result, input);
      check(result, input);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      workload(
        "Worker options",
        (x) => x,
        (result, input) => {
          assert.notEqual(
            result.presets[0][1].targets,
            input.presets[0][1].targets,
          );
          assert.equal(result.plugins[0], input.plugins[0]);
          assert.notEqual(result.ignore[0], input.ignore[0]);
        },
      ),
      workload(
        "Nested plugin options",
        (x) =>
          x.plugins.map((plugin, i) => [
            plugin,
            {
              order: i,
              parser: { plugins: ["typescript", "jsx"] },
              settings: { strict: true, flags: [1, 2, 3] },
            },
          ]),
        (a, b) => {
          assert.notEqual(a[0][1].parser.plugins, b[0][1].parser.plugins);
          assert.equal(a[3][0], b[3][0]);
        },
      ),
      workload(
        "Ignore patterns",
        (x) => x.ignore,
        (a, b) => assert.notEqual(a[3], b[3]),
      ),
      workload(
        "Plugin callbacks",
        (x) => x.plugins,
        (a, b) => assert.equal(a[4], b[4]),
      ),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      "../vkind-of/index.cjs",
      "../visobject/index.cjs",
      "../vis-plain-object/index.cjs",
      "../vshallow-clone/index.cjs",
      fixture + "clone.cjs",
      fixture + "package-lock.json",
      "../../scripts/native-run-conformance/fixture.cjs",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
