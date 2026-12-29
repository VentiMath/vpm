"use strict";
const assert = require("node:assert/strict");
const { directory } = require("../testing-library-conformance/caller.cjs");
const { rollup, tree, previous } = require("./rollup.cjs");
const candidate = require(directory("vestree-walker"));
function scopes(walker) {
  let traversals = 0;
  const { attachScopes, createFilter } = rollup({
    walk(...args) {
      traversals++;
      return walker.walk(...args);
    },
  });
  const filter = createFilter("**/*.svg?react");
  assert.deepEqual(
    ["art/math.svg?react", "src/app.tsx", "icon.svg"].map(filter),
    [true, false, false],
  );
  assert.equal(traversals, 0);
  const t = tree(12),
    scope = attachScopes(t);
  assert.equal(traversals, 1);
  assert.equal(scope.contains("local0"), false);
  for (let i = 0; i < 12; i++) {
    const block = t.body[i * 2 + 1].scope;
    assert(block.contains("local" + i) && block.contains("tail" + i));
    assert(
      block.contains("icon" + i) &&
        scope.contains("rest" + i) &&
        scope.contains("lift" + i),
    );
  }
  return [
    Object.keys(scope.declarations),
    ...t.body
      .filter((x) => x.scope)
      .map((x) => Object.keys(x.scope.declarations)),
  ];
}
function generate(seed) {
  function next(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed % n;
  }
  let seq = 0;
  function make(depth) {
    const item = { type: depth ? "Expr" : "Name", id: seq++, action: next(12) };
    if (depth) {
      item.parts = [make(depth - 1), null, make(depth - 1)];
      if (next(3)) item.value = make(depth - 1);
    }
    return item;
  }
  const root = make(3);
  root.action = 0;
  return root;
}
async function record(lib, seed, async) {
  const log = [],
    ast = generate(seed);
  function phase(event) {
    return function (node, parent, k, i) {
      log.push([event, node.type, node.id, parent?.id, k, i]);
      if (event === "enter") {
        switch (node.action) {
          case 1:
            this.skip();
            break;
          case 2:
            this.remove();
            break;
          case 3:
            this.replace({
              type: "Inserted",
              id: node.id,
              inside: { type: "Generated", id: -1 },
            });
            break;
          case 4:
            this.replace({ type: "Skipped", id: node.id });
            this.skip();
            break;
        }
      } else if (node.action === 5) this.remove();
      else if (node.action === 6) this.replace({ type: "New", id: node.id });
    };
  }
  function callback(event) {
    const f = phase(event);
    return async
      ? async function (...args) {
          await Promise.resolve();
          f.apply(this, args);
        }
      : f;
  }
  const result = await lib[async ? "asyncWalk" : "walk"](ast, {
    enter: callback("enter"),
    leave: callback("leave"),
  });
  return { log, result, ast };
}
async function main() {
  const latest = await import("estree-walker");
  const expected = scopes(previous);
  for (const lib of [latest, candidate])
    assert.deepEqual(scopes(lib), expected);
  for (const async of [false, true])
    for (let i = 0; i < 256; i++) {
      const current = await record(latest, i, async);
      assert.deepEqual(await record(previous, i, async), current);
      assert.deepEqual(await record(candidate, i, async), current);
    }
  console.log(
    "512 sync/async mutation traces match 2.0.2 and 3.0.3. Rollup scopes match. The SVG filter makes no walk calls.",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
