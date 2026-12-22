"use strict";
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { directory } = require("./caller.cjs");
const { build, verify } = require("./aria-check.cjs");
const current = require("aria-current"),
  site = require("aria-query"),
  v = require(directory("varia-query"));
assert.deepEqual(v.roles.keys(), current.roles.keys());
for (const source of [current, site])
  for (const [name, role] of source.roles) {
    const ours = v.roles.get(name);
    assert.equal(ours.abstract, role.abstract, name);
    assert.deepEqual(ours.props, role.props, name);
  }
assert.deepEqual(v.elementRoles.entries(), current.elementRoles.entries());
assert.deepEqual(v.roleElements.keys(), current.roleElements.keys());
for (const [name, items] of current.roleElements) {
  const distinct = Array.from(
    new Map(items.map((item) => [JSON.stringify(item), item])).values(),
  );
  assert.deepEqual(v.roleElements.get(name), distinct, name);
  assert.equal(items.length - distinct.length, name === "combobox" ? 1 : 0);
}
const disagreements = [];
for (const [key, expected] of current.elementRoles) {
  const copy = JSON.parse(JSON.stringify(key));
  assert.deepEqual(v.elementRoles.get(copy), expected);
  if (expected[0] !== current.elementRoles.get(copy)[0])
    disagreements.push(key.name);
}
assert.deepEqual(disagreements, ["aside", "footer", "header", "td"]);
function observe(vpm) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://example.org",
    runScripts: "outside-only",
  });
  try {
    return JSON.parse(
      JSON.stringify(dom.window.eval(build(vpm) + "\nobserve(document)")),
    );
  } finally {
    dom.window.close();
  }
}
verify(observe(true), observe(false));
console.log(
  "139 property sets, 112 HTML associations, 55 reverse mappings, four corrected contextual lookups and Testing Library/Jest DOM in jsdom passed.",
);
