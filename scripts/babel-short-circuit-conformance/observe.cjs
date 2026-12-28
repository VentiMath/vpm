"use strict";
const assert = require("node:assert/strict");
const { babel, fromCore } = require("./fixture.cjs");
const ts = fromCore("@babel/plugin-transform-typescript").default;
const parser = fromCore("@babel/parser");

function build(source, plugins, mode = {}) {
  const { typescript, parens, assumptions = {} } = mode;
  const out = babel.transformSync(source, {
    configFile: false,
    babelrc: false,
    sourceMaps: true,
    filename: typescript ? "probe.ts" : "probe.js",
    assumptions,
    plugins: typescript ? [...plugins, ts] : plugins,
    parserOpts: { createParenthesizedExpressions: !!parens },
  });
  assert(out.map.mappings.length > 0);
  const tree = parser.parse(out.code, { sourceType: "module" });
  babel.types.traverseFast(tree, (n) => {
    assert(!n.type.startsWith("Optional") && n.operator !== "??", out.code);
  });
  return out.code;
}

// Only the authored fixtures below are executed. Array entries record both
// read order and results, including side effects that precede a throw.
function execute(code) {
  const probe = Function('"use strict";' + code + ";return probe;")();
  return [null, undefined, 0, false, "", 1, 7].map((value) => {
    const events = [];
    try {
      return [probe(value, events), events];
    } catch (err) {
      return [err.name, events];
    }
  });
}
function source(body) {
  return "function probe(input, log){" + body + "}";
}
function matrix(plugin, ref, fixtures, modes) {
  let comparisons = 0;
  for (const mode of modes) {
    const options = { loose: mode.loose ?? false };
    for (const fixture of fixtures) {
      const [plain, typed] = typeof fixture === "string" ? [fixture] : fixture;
      const original = source(plain),
        target = typed ? source(typed) : original;
      const config = { ...mode, typescript: !!typed };
      const expected = execute(original);
      for (const [label, impl] of [
        ["control", ref],
        ["vpm", plugin],
      ]) {
        const code = build(target, [[impl, options]], config);
        assert.deepEqual(
          execute(code),
          expected,
          label + " " + target + " -> " + code,
        );
      }
      comparisons += expected.length;
    }
  }
  return comparisons;
}
module.exports = { source, build, execute, matrix };
