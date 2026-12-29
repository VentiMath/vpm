"use strict";
const assert = require("node:assert/strict"),
  { test } = require("node:test");
const h = require("vbabel-helpers");
function nodes(n, each) {
  if (!n || typeof n !== "object") return;
  if (n.type) each(n);
  for (const v of Object.values(n)) nodes(v, each);
}
test("catalog is closed, acyclic and exports a named declaration for each helper", () => {
  function visit(name, seen) {
    assert.ok(!seen.includes(name));
    assert.ok(h.list.includes(name));
    assert.equal(h.isInternal(name), false);
    for (const sub of h.getDependencies(name)) visit(sub, [...seen, name]);
  }
  for (const name of h.list) {
    visit(name, []);
    const x = h.get(name, undefined, "bound");
    assert.equal(x.nodes[0].id.name, "bound");
    nodes(x.nodes, (n) => assert.equal(n.loc, undefined));
  }
  assert.ok(h.list.includes("defineProperty"));
  assert.equal(h.default, h.get);
});
test("unknown names are rejected even on Object.prototype", () => {
  for (const name of ["noHelper", "constructor", "__proto__", "valueOf"]) {
    for (const fn of [h.get, h.getDependencies, h.minVersion])
      assert.throws(
        () => fn(name),
        (e) => e.code === "BABEL_HELPER_UNKNOWN" && e.helper === name,
      );
    assert.equal(h.isInternal(name), undefined);
  }
});
test("edits to one generated helper do not leak into later files", () => {
  const first = h.get("defineProperty");
  first.nodes[0].body.body.length = 0;
  first.globals.pop();
  const second = h.get("defineProperty");
  assert.ok(second.nodes[0].body.body.length > 0);
  assert.deepEqual(second.globals, ["Object"]);
});
test("renaming a local leaves object keys and caller references intact", () => {
  const dep = {
    type: "MemberExpression",
    object: { type: "Identifier", name: "receiver" },
    computed: false,
    property: { type: "Identifier", name: "key" },
  };
  let calls = 0;
  const out = h.get(
    "defineProperty",
    (name) => {
      assert.equal(name, "toPropertyKey");
      calls++;
      return dep;
    },
    "wrapped",
    ["value", "_value", "key"],
  );
  const fn = out.nodes[0];
  assert.equal(calls, 1);
  assert.equal(fn.params[0].name, "_receiver");
  assert.equal(fn.params[2].name, "__value");
  let hit = 0;
  nodes(fn, (node) => {
    if (node.type === "ObjectProperty" && node.key.name === "value") {
      assert.equal(node.value.name, "__value");
      hit++;
    }
    if (node.type === "MemberExpression" && node.object.name === "receiver") {
      assert.deepEqual(node, dep);
      node.object.name = "edited";
      hit++;
    }
  });
  assert.equal(hit, 2);
  assert.equal(dep.object.name, "receiver");
});
test("mutable helper state uses the selected name without capturing its parameters", () => {
  const { nodes: body } = h.get("classPrivateFieldLooseKey", null, "label");
  assert.equal(body[0].params[0].name, "_label");
  const owners = [];
  nodes(body, (n) => {
    if (n.type === "MemberExpression" && n.property.name === "sequence")
      owners.push(n.object.name);
  });
  assert.deepEqual(owners, ["label", "label"]);
});
test("adjustment receives a program without exported binding reassignments", () => {
  const x = h.get(
    "getPrototypeOf",
    undefined,
    "proto",
    [],
    (program, binding, map) => {
      assert.equal(program.type, "Program");
      assert.equal(binding, "proto");
      map(() => assert.fail("No assignment to the exported function"));
      program.body.push({ type: "EmptyStatement" });
    },
  );
  assert.equal(x.nodes[1].type, "EmptyStatement");
});
test("ESM and CommonJS use the same catalog and functions", async () => {
  const api = await import("vbabel-helpers");
  assert.equal(api.default, h.get);
  assert.equal(api.list, h.list);
});
