"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const api = require("vsource-map");
const { SourceMapGenerator: G, SourceMapConsumer: C } = api;
const pos = (line, column) => ({ line, column });
function sample() {
  return {
    version: 3,
    sources: ["./in.ts"],
    sourcesContent: ["input"],
    names: ["a"],
    mappings: "AAAAA,E;GACG",
  };
}
test("ES modules, CommonJS and synchronous constructors", async () => {
  const esm = await import("vsource-map");
  assert.equal(esm.default, api);
  assert.equal(esm.SourceMapGenerator, G);
  assert.equal(esm.SourceMapConsumer, C);
  const c = new C(")]}'\n" + JSON.stringify(sample()));
  assert.deepEqual(c.originalPositionFor(pos(1, 0)), {
    source: "in.ts",
    line: 1,
    column: 0,
    name: "a",
  });
});
test("metadata and reusable mapping cursors are snapshotted", () => {
  const m = sample(),
    c = new C(m);
  m.sources[0] = "new";
  m.sourcesContent[0] = "other";
  m.names[0] = "b";
  assert.equal(c.originalPositionFor(pos(1, 0)).name, "a");
  assert.equal(c.sourceContentFor("./in.ts"), "input");
  assert.equal(c.sourceContentFor("in.ts"), "input");
  const g = new G({ file: "out.js" }),
    p = pos(1, 0);
  g.addMapping({ generated: p, original: p, source: "src.ts" });
  p.line = 3;
  g.addMapping({ generated: p, original: p, source: "src.ts" });
  g.setSourceContent("src.ts", "");
  const out = C.fromSourceMap(g);
  assert.equal(out.originalPositionFor(pos(1, 0)).line, 1);
  assert.equal(out.originalPositionFor(pos(3, 0)).line, 3);
  assert.equal(out.hasContentsOfAllSources(), true);
  assert.equal(out.sourceContentFor("src.ts"), "");
});
test("source roots and map URLs retain spaces, slash paths and embedded text", () => {
  for (const [sourceRoot, source, url, expected] of [
    ["/app", "/app/a.ts", null, "/app/a.ts"],
    ["/app", "/a.ts", null, "/app/a.ts"],
    [
      "../src",
      "sub/../file name.ts",
      "file:///app/js/out.js.map",
      "file:///app/src/file name.ts",
    ],
    ["webpack:///src", "x.ts", null, "webpack:///src/x.ts"],
    [
      null,
      "../foo.ts",
      "https://host.test/app/out.map?x=/y",
      "https://host.test/foo.ts",
    ],
  ]) {
    const c = new C({ ...sample(), sourceRoot, sources: [source] }, url);
    assert.deepEqual(c.sources, [expected]);
    assert.equal(c.sourceContentFor(expected), "input");
    assert.equal(c.originalPositionFor(pos(1, 0)).source, expected);
  }
});
test("unmapped gaps stay anonymous and bias does not cross a line", () => {
  const c = new C(sample()),
    rows = [];
  c.eachMapping((row) => rows.push(row));
  assert.equal(rows[1].source, null);
  assert.equal(c.originalPositionFor(pos(1, 5)).source, null);
  assert.equal(c.originalPositionFor(pos(2, 2)).source, null);
  assert.equal(
    c.originalPositionFor({ ...pos(2, 2), bias: C.LEAST_UPPER_BOUND }).column,
    3,
  );
  rows[2].originalColumn = 999;
  assert.equal(c.originalPositionFor(pos(2, 3)).column, 3);
  assert.equal(c.originalPositionFor(pos(3, 0)).source, null);
});
test("missing content differs from the empty string", () => {
  const c = new C({ ...sample(), sourcesContent: [null] });
  assert.equal(c.hasContentsOfAllSources(), false);
  assert.equal(c.sourceContentFor("other.ts", true), null);
  assert.throws(() => c.sourceContentFor("other.ts"));
});
test("invalid segments cannot poison later reads", () => {
  for (const mappings of [
    "AAAA,g",
    "AAAA,A!",
    "AAAA,ACAA",
    "AAAA,AAAAAC",
    "AAAA,D",
  ]) {
    const c = new C({ ...sample(), mappings });
    for (let i = 0; i < 2; i++)
      assert.throws(() => c.originalPositionFor(pos(1, 0)));
  }
  assert.throws(() => new C({ ...sample(), sections: [] }));
  assert.throws(() => new C(sample()).originalPositionFor(pos(1, -1)));
});
