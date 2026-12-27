"use strict";
const assert = require("node:assert/strict");
const upstream = require("elementtree");
const { candidate } = require("./fixture.cjs");
const { fields, documents, paths } = require("./metadata.cjs");
const api = candidate("velementtree");
const docs = documents();
function snapshot(node) {
  return [
    node.tag,
    node.items(),
    node.text,
    node.tail,
    node.getchildren().map(snapshot),
  ];
}
const queries = [
  ".",
  "./*",
  "localPackage",
  "./localPackage/*",
  "localPackage/revision/*",
  ...paths,
];
for (const text of docs) {
  const reference = upstream.parse(text),
    tree = api.parse(text);
  assert.deepEqual(fields(tree), fields(reference));
  assert.deepEqual(snapshot(tree.getroot()), snapshot(reference.getroot()));
  for (const path of queries) {
    assert.deepEqual(
      tree.findall(path).map((item) => item.tag),
      reference.findall(path).map((item) => item.tag),
    );
    assert.equal(
      tree.findtext(path, "missing"),
      reference.findtext(path, "missing"),
    );
  }
}
console.log(
  docs.length,
  "SDK trees with field reads and",
  docs.length * queries.length,
  "relative path comparisons passed",
);
const duplicate = '<package path="a" path="b"/>';
assert.equal(upstream.XML(duplicate).get("path"), "a");
assert.throws(() => api.XML(duplicate), /duplicate/);
const ref = upstream.XML("<package/>"),
  subject = api.XML("<package/>");
assert.equal(ref.get("constructor"), Object);
assert.equal(subject.get("constructor"), undefined);
assert.equal(subject.get("__proto__", "absent"), "absent");
console.log("Duplicate and inherited attribute differences verified");
