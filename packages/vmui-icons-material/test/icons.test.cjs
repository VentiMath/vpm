"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const names = require("../../../scripts/mui-icons-material-conformance/names.cjs");
const pkg = require("../package.json");

test("explicit direct imports cover the application, with no private helper exports", () => {
  assert.equal(new Set(names).size, 30);
  assert.deepEqual(
    Object.keys(pkg.exports).sort(),
    [".", "./package.json", ...names.map((n) => "./" + n)].sort(),
  );
  assert.deepEqual(Object.keys(pkg.peerDependencies).sort(), [
    "react",
    "vmui-material",
  ]);
  assert.deepEqual(pkg.dependencies || {}, {});
  for (const name of names)
    for (const format of ["require", "import"]) {
      const exp = pkg.exports["./" + name][format];
      for (const file of Object.values(exp))
        assert.ok(fs.existsSync(__dirname + "/../" + file));
    }
});
test("each glyph has its own closed geometry and can load without the barrel", () => {
  const seen = new Set();
  for (const name of names) {
    const src = fs.readFileSync(__dirname + "/../" + name + ".cjs", "utf8");
    assert.equal(
      src.match(/require\([^)]+\)/g).join(),
      'require("./draw.cjs")',
    );
    const d = src.match(/"(M[^"]+Z)"/)?.[1];
    assert.ok(d, name);
    assert.ok(!seen.has(d), name);
    seen.add(d);
  }
});
