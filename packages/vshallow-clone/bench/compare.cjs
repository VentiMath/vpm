"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  fixture = "../../scripts/pirates-conformance/";
const { options } = require("../../../scripts/pirates-conformance/clone.cjs");
const upstream = "shallow-clone",
  vpm = "vshallow-clone";
function workload(name, make) {
  let source;
  return {
    name,
    make(side) {
      const copy = require(
        side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
      );
      source = make(options());
      return () => copy(source);
    },
    validate(output) {
      assert.deepEqual(output, source);
      assert.notEqual(output, source);
      if (source instanceof RegExp)
        assert.equal(output.lastIndex, source.lastIndex);
      else if (Array.isArray(source)) assert.equal(output[0], source[0]);
      else if (ArrayBuffer.isView(source))
        assert.equal(output.buffer, source.buffer);
      else assert.equal(output.plugins, source.plugins);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      workload("Worker option record", (x) => x),
      workload("Plugin array", (x) => x.plugins),
      workload("Ignore expression", () => {
        const re = /[\\/]parser[\\/]/gi;
        re.lastIndex = 3;
        return re;
      }),
      workload("Typed subview", () => new Uint16Array(64).subarray(4, 12)),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      "../vkind-of/index.cjs",
      fixture + "clone.cjs",
      fixture + "package-lock.json",
      "../../scripts/native-run-conformance/fixture.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
