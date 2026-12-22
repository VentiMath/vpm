"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { roles, elementRoles, roleElements } = require("varia-query");
test("role properties distinguish unavailable filters from supported null defaults", () => {
  assert.equal(roles.get("button").props["aria-pressed"], null);
  assert.equal(roles.get("button").props["aria-checked"], undefined);
  assert.equal(roles.get("tab").props["aria-selected"], "false");
  assert.equal(roles.get("checkbox").props["aria-checked"], null);
  assert.equal(roles.get("slider").props["aria-valuemax"], "100");
  assert.equal(roles.get("input").abstract, true);
  assert.equal(roles.get("textbox").abstract, false);
  assert.equal(roles.has("constructor"), false);
  assert.equal(roles.get("__proto__"), undefined);
  assert.equal(roles.has("doc-pagefooter"), true);
});
test("the forward and reverse indexes round-trip each context, including cloned entries", async () => {
  const esm = await import("varia-query");
  assert.equal(esm.roles, roles);
  const counts = [];
  for (const [role, concepts] of roleElements) {
    assert(roles.has(role));
    const unique = new Set();
    for (const concept of concepts) {
      const encoded = JSON.stringify(concept);
      assert(!unique.has(encoded));
      unique.add(encoded);
      assert.deepEqual(elementRoles.get(concept), [role]);
      assert.deepEqual(elementRoles.get(JSON.parse(encoded)), [role]);
      counts.push(role);
    }
  }
  assert.equal(counts.length, 112);
  assert.equal(elementRoles.keys().length, 112);
  assert.equal(roles.keys().length, 139);
  assert.equal(roleElements.keys().length, 55);
  for (const target of ["aside", "footer", "header", "td"]) {
    const all = elementRoles.entries().filter(([key]) => key.name === target);
    assert(new Set(all.flatMap(([, roles]) => roles)).size > 1);
    for (const [key, roles] of all)
      assert.deepEqual(elementRoles.get({ ...key }), roles);
  }
});
test("tag, attribute and ancestor conditions are distinct", () => {
  const attrs = [
    { name: "list", constraints: ["set"] },
    { name: "type", value: "url" },
  ];
  assert.deepEqual(elementRoles.get({ attributes: attrs, name: "input" }), [
    "combobox",
  ]);
  assert.equal(
    elementRoles.get({ name: "input", attributes: [...attrs].reverse() }),
    undefined,
  );
  assert.equal(
    elementRoles.has({
      name: "input",
      attributes: [{ name: "type", value: "password" }],
    }),
    false,
  );
  assert.deepEqual(
    elementRoles.get({ name: "img", attributes: [{ name: "alt", value: "" }] }),
    ["presentation"],
  );
  assert.deepEqual(
    elementRoles.get({
      name: "img",
      attributes: [{ name: "alt", constraints: ["undefined"] }],
    }),
    ["img"],
  );
  assert.equal(
    elementRoles.get({ name: "td", constraints: ["invalid"] }),
    undefined,
  );
  assert.deepEqual(elementRoles.get({ name: "td" }), ["cell"]);
  assert.deepEqual(elementRoles.get({ name: "header" }), ["banner"]);
});
test("readers can edit snapshots without poisoning later queries", () => {
  const seen = [];
  roles.forEach(function (value, key, entries) {
    this.push(key);
    assert.equal(entries.length, 139);
    assert.equal(value, roles.get(key));
  }, seen);
  assert.deepEqual(seen, roles.keys());
  const list = roles.entries();
  list[0][0] = "other";
  list.pop();
  assert.deepEqual(roles.keys(), seen);
  assert.throws(() => {
    roles.get("button").props["aria-pressed"] = "false";
  }, TypeError);
  assert.throws(() => {
    roleElements.get("button")[0].attributes[0].name = "other";
  }, TypeError);
  const key = roleElements.keys()[0];
  const change = (snapshot) => {
    snapshot.length = 0;
    assert(roleElements.get(key).length > 0);
  };
  change(roleElements.get(key));
  change(roleElements.entries()[0][1]);
  change(roleElements.values()[0]);
  change([...roleElements][0][1]);
  roleElements.forEach((list, name) => {
    if (name === key) change(list);
  });
  assert.deepEqual([...roles], roles.entries());
});
