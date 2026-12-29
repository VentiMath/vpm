"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  fixture = "../../scripts/pirates-conformance/";
const {
  bind,
  options,
} = require("../../../scripts/pirates-conformance/clone.cjs");
const vpm = "vkind-of",
  upstream = "kind-of";
const use = (side) =>
  require(
    side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
  );

function batch(name, values, expected) {
  return {
    name,
    make(side) {
      const classify = use(side),
        input = values();
      assert.deepEqual(input.map(classify), expected);
      return () => {
        let sum = 0;
        for (let i = 0; i < input.length; i++) sum += classify(input[i]).length;
        return sum;
      };
    },
    validate(total) {
      assert.equal(total, expected.join("").length);
    },
  };
}
const worker = {
  name: "Clone worker options",
  make(side) {
    const input = options(),
      { deep } = bind(use(side));
    return () => deep(input);
  },
  validate(copy) {
    assert.equal(copy.presets[0][1].targets.node, true);
    assert.equal(copy.plugins.length, 5);
    assert.equal(copy.ignore[2].source, "recast");
  },
};
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      batch(
        "Classify worker values",
        () => {
          const opts = options();
          return [
            opts,
            ...Object.values(opts),
            ...opts.plugins,
            ...opts.ignore,
          ];
        },
        [
          "object",
          "boolean",
          "boolean",
          "object",
          "array",
          "array",
          "array",
          ...Array(5).fill("function"),
          ...Array(4).fill("regexp"),
        ],
      ),
      batch(
        "Classify collections and views",
        () => [
          new Map(),
          new Set(),
          new Date(),
          Buffer.alloc(2),
          new Uint8Array(2),
          new DataView(new ArrayBuffer(4)),
        ],
        ["map", "set", "date", "buffer", "uint8array", "dataview"],
      ),
      worker,
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "package-lock.json",
      fixture + "clone.cjs",
      "../../scripts/native-run-conformance/fixture.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
