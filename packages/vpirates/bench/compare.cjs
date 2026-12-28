"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const { _extensions: table } = require("node:module");
const root = resolve(__dirname, ".."),
  fixture = "../../scripts/pirates-conformance/";
const vpm = "vpirates",
  upstream = "pirates";
const use = (side) =>
  require(
    side === vpm ? root : resolve(root, fixture, "node_modules", upstream),
  );
const setup = {
  name: "Register and revert eight extensions",
  make(side) {
    const { addHook } = use(side);
    const options = {
      exts: [".js", ".jsx", ".es6", ".es", ".mjs", ".cjs", ".ts", ".tsx"],
      ignoreNodeModules: false,
    };
    const noop = (src) => src;
    const previous = table[".js"];
    return () => {
      const stop = addHook(noop, options);
      stop();
      return table[".js"] === previous;
    };
  },
  validate: (ok) => assert.equal(ok, true),
};
function dispatch(name, ext, depth, ignore) {
  const filename = resolve(
    root,
    ignore ? "node_modules/dependency/index" + ext : "transform" + ext,
  );
  return {
    name,
    make(side) {
      const { addHook } = use(side);
      // Same in-memory CommonJS compiler boundary for both implementations.
      // The workload excludes file I/O and Babel parsing.
      const mod = {
        _compile(source) {
          this.output = source;
        },
      };
      table[ext] = (m, f) => m._compile("source", f);
      for (let i = 0; i < depth; i++)
        addHook((code) => code + "!", {
          exts: [ext],
          ignoreNodeModules: ignore,
        });
      const run = table[ext];
      return () => {
        mod.output = undefined;
        run(mod, filename);
        return mod.output;
      };
    },
    validate(result) {
      assert.equal(result, "source" + "!".repeat(ignore ? 0 : depth));
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      setup,
      dispatch("Single register hook", ".vpm-one", 1, false),
      dispatch("Stacked hooks", ".vpm-two", 3, false),
      dispatch("Ignore dependencies", ".vpm-ignore", 1, true),
    ],
    files: [
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
