"use strict";
require("../check-bun.cjs");
const assert = require("node:assert/strict");
const { control, babel } = require("./fixture.cjs");
module.exports = function measure(root, kind, entries, helpers) {
  const upstream = "@babel/plugin-transform-" + kind,
    vpm = "vbabel-plugin-transform-" + kind;
  const controls = "../../scripts/babel-short-circuit-conformance/";
  const cases = entries.map(([name, expression, expected]) => ({
    name,
    make(side) {
      const plugin =
        side === vpm ? require(root).default : control(kind).default;
      const code = "function run(row){return " + expression + "}";
      const options = {
        plugins: [plugin],
        babelrc: false,
        configFile: false,
        compact: true,
      };
      // Babel clones the input for every transformation. Keep the original AST
      // outside timing and include traversal, replacement and code generation.
      const ast = babel.parseSync(code, { babelrc: false, configFile: false });
      return () => babel.transformFromAstSync(ast, code, options).code;
    },
    validate(output) {
      assert(!output.includes(kind === "optional-chaining" ? "?." : "??"));
      const run = Function('"use strict";' + output + ";return run;")();
      const row = {
        team: { name: "A" },
        id: 7,
        active: false,
        items: [1, 2],
        title: "",
        read() {
          return this.id;
        },
      };
      assert.deepEqual([run(row), run({})], expected);
    },
  }));
  require("../bench-process.cjs")
    .run({
      root,
      upstream,
      vpm,
      cases,
      files: [
        "index.cjs",
        "package.json",
        "PROVENANCE.json",
        "bench/compare.cjs",
        ...helpers.map((n) => "../" + n + "/index.cjs"),
        controls + "measure.cjs",
        controls + "fixture.cjs",
        controls + "package-lock.json",
        "../../scripts/babel-plugin-utils-conformance/package-lock.json",
      ],
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
};
