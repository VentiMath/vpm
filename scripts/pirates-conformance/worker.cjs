"use strict";
const { rebind } = require("../native-run-conformance/fixture.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const { bind, options } = require("./clone.cjs");

function checkClones(deep) {
  const original = options();
  const copy = deep(original);
  assert.deepEqual(copy, original);
  assert.notEqual(copy, original);
  assert.equal(copy.plugins[0], original.plugins[0]);
  assert.equal(copy.presets[0][0], original.presets[0][0]);
  assert.notEqual(copy.ignore[0], original.ignore[0]);
  copy.presets[0][1].targets.node = false;
  copy.plugins.pop();
  copy.caller.name = "changed";
  assert.deepEqual(original.caller, { name: "@babel/register" });
  assert.equal(original.plugins.length, 5);
  assert.equal(original.presets[0][1].targets.node, true);
}

async function run(deep) {
  let copies = 0;
  const worker = rebind(
    require.resolve("./node_modules/@babel/register/lib/worker/transform.cjs"),
    {
      "clone-deep"(options) {
        copies++;
        const result = deep(options);
        assert.notEqual(result.plugins[0][1], options.plugins[0][1]);
        assert.equal(result.plugins[0][0], options.plugins[0][0]);
        assert.notEqual(result.ignore[0], options.ignore[0]);
        return result;
      },
    },
  );
  const mark = () => ({
    visitor: {
      StringLiteral(p, state) {
        if (p.node.value === "before") p.node.value = state.opts.message;
      },
    },
  });
  worker.setOptions({
    babelrc: false,
    configFile: false,
    cache: false,
    sourceMaps: true,
    ignore: [/ignore-this/],
    plugins: [[mark, { message: "after" }]],
    extensions: [".js", ".ts", ".tsx"],
  });
  const results = [];
  for (const load of [worker.transformSync, worker.transform]) {
    for (const name of ["one.js", "two.js", "ignore-this.js"]) {
      const result = await load(
        'export const id = "before";',
        path.resolve(__dirname, name),
      );
      if (name === "ignore-this.js") assert.equal(result, null);
      else {
        assert.match(result.code, /"after"/);
        assert.ok(result.map.mappings.length);
        results.push([result.code, result.map.mappings]);
      }
    }
  }
  assert.equal(copies, 6);
  return results;
}

module.exports = async (deep) => {
  const control = bind().deep;
  checkClones(control);
  checkClones(deep);
  assert.deepEqual(await run(deep), await run(control));
  console.log(
    "Babel Register copied independent options for six sync/async transformations including ignored paths",
  );
};
