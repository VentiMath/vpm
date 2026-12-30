"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const pkg = require("../package.json"),
  names = require("../../../scripts/lucide-react-conformance/names.cjs");
const read = (file) =>
  fs.readFileSync(path.join(__dirname, "..", file), "utf8");
test("the 100 application and theme imports have both module and declaration entry points", () => {
  const cjs = read(pkg.main),
    esm = read(pkg.module);
  const types = read(pkg.types);
  assert.equal(read("index.d.mts"), types);
  assert.equal(new Set(names).size, 100);
  for (const n of names) {
    assert.ok(cjs.includes("exports." + n + " ="), n);
    assert.ok(esm.match(new RegExp("\\bas " + n + "\\b")), n);
    assert.ok(types.includes("const " + n + ": LucideIcon;"), n);
  }
});
test("the only runtime peer is React and all drawings are local", () => {
  assert.deepEqual(Object.keys(pkg.peerDependencies), ["react"]);
  assert.deepEqual(pkg.dependencies || {}, {});
  const drawings = fs.readdirSync(path.join(__dirname, "../icons"));
  assert.equal(drawings.length, 94);
  for (const file of drawings) {
    const src = read("icons/" + file);
    assert.equal(
      src.match(/require\([^)]+\)/g).join(),
      'require("../draw.cjs")',
    );
    assert.doesNotMatch(src, /https?:|<svg|data:image/);
  }
});
