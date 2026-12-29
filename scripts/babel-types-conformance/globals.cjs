"use strict";
const assert = require("node:assert/strict");
const { isolated, folder } = require("./isolated.cjs");
const generated = require("./names.cjs");
const root = folder("vbabel-helper-globals"),
  api = require(root);
const all = new Set();
for (const [stem, expected] of Object.entries(generated)) {
  const actual = require(root + "/data/" + stem + ".json");
  assert.deepEqual(actual, expected);
  assert.deepEqual(
    actual,
    require("@babel/helper-globals/data/" + stem + ".json"),
  );
  for (const name of actual) all.add(name);
}
function capture(req) {
  const { default: traverse, Scope } = req("@babel/traverse");
  const observations = [];
  const ast = req("@babel/parser").parse(
    "const Array=3; function render(document){const target = document;return globalThis;}",
  );
  traverse(ast, {
    FunctionDeclaration(p) {
      for (const name of [
        ...all,
        "notHere",
        "window",
        "target",
        "document",
        "process",
        "constructor",
        "__proto__",
      ]) {
        observations.push([
          name,
          p.scope.hasBinding(name),
          p.scope.hasBinding(name, true),
          p.scope.hasOwnBinding(name),
        ]);
      }
    },
  });
  assert.ok(observations.length > 900);
  return { observations, builtins: Scope.globals };
}
const before = capture(require),
  after = isolated({ "helper-globals": "vbabel-helper-globals" }, capture);
assert.deepEqual(after, before);
for (const name of all)
  assert.equal(api.isBuiltin(name), before.builtins.includes(name));
console.log(
  after.observations.length,
  "scope probes matched, all three tables in exact order",
);
