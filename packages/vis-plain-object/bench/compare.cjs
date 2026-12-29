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
const vpm = "vis-plain-object",
  upstream = "is-plain-object";
const use = (side) =>
  require(
    side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
  );
function records(name, values, expected) {
  return {
    name,
    make(side) {
      const plain = use(side),
        input = values();
      assert.deepEqual(input.map(plain), expected);
      return () => {
        let total = 0;
        for (let i = 0; i < input.length; i++) if (plain(input[i])) total++;
        return total;
      };
    },
    validate(total) {
      assert.equal(total, expected.filter(Boolean).length);
    },
  };
}
function worker(pair) {
  return {
    name: pair
      ? "Clone worker options with both classifiers"
      : "Clone worker options with plain check only",
    make(side) {
      const kind = side === vpm && pair ? require("../../vkind-of") : undefined;
      const { deep } = bind(kind, use(side)),
        input = options();
      return () => deep(input);
    },
    validate(copy) {
      assert.equal(copy.presets[0][1].targets.node, true);
      assert.equal(copy.plugins.length, 5);
      assert.equal(copy.ignore[2].source, "recast");
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      records(
        "Four worker records",
        () => {
          const o = options();
          return [o, o.caller, o.presets[0][1], o.presets[0][1].targets];
        },
        [true, true, true, true],
      ),
      records(
        "Mixed options",
        () => [
          Object.create({}),
          [],
          null,
          new (class Preset {})(),
          Object.create(null),
          {},
          /re/,
          new Date(0),
        ],
        [true, false, false, false, false, true, false, false],
      ),
      worker(false),
      worker(true),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      "../visobject/index.cjs",
      "../vkind-of/index.cjs",
      fixture + "package-lock.json",
      fixture + "clone.cjs",
      "../../scripts/native-run-conformance/fixture.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
