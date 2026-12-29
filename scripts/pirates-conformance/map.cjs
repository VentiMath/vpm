"use strict";
const { candidate } = require("../native-run-conformance/fixture.cjs");
const assert = require("node:assert/strict");
const printer = require("./maps.cjs");
const control = require("source-map"),
  subject = candidate("vsource-map");
const before = printer(control),
  after = printer(subject);
const cases = [
  "const x = 1;",
  "const x = 'π';\n\n  export { x };",
  "export function add(a, b) {\n\treturn a + b;\n}",
  "  // title\nlet smile = '😎';\n  smile += 'a';\n",
  "type Options = { label: string };\nconst opt: Options = { label: 'hi' };",
  "  <span>{x?.title ?? '…'}</span>",
];
let compositions = 0,
  positions = 0;
for (const input of cases)
  for (const file of ["x.ts", "src/a b.ts", "/site/entry.ts", "./lib/π.ts"])
    for (const indent of [0, 2, 5]) {
      const first = before.print(input, file, "stage.js", indent);
      const second = before.print(first.code, "stage.js", "out.js", 2);
      const a = after.print(input, file, "stage.js", indent);
      const b = after.print(a.code, "stage.js", "out.js", 2);
      assert.deepEqual(a, first);
      assert.deepEqual(b, second);
      const map = after.compose(a.map, b.map);
      assert.deepEqual(map, before.compose(first.map, second.map));
      assert.ok(map.mappings.length > 0);
      compositions++;
      const ref = new control.SourceMapConsumer(first.map);
      const vpm = new subject.SourceMapConsumer(JSON.stringify(a.map));
      for (const [idx, line] of a.code.split("\n").entries())
        for (let column = 0; column <= line.length + 1; column++)
          for (const bias of [1, 2]) {
            const query = { line: idx + 1, column, bias };
            assert.deepEqual(
              vpm.originalPositionFor(query),
              ref.originalPositionFor(query),
            );
            positions++;
          }
    }
const raw = {
  version: 3,
  sources: ["file.ts"],
  names: ["test"],
  sourcesContent: ["x"],
  mappings: "AAAAA,E",
};
const gaps = (lib) => {
  const rows = [];
  new lib.SourceMapConsumer(raw).eachMapping((m) => rows.push(m));
  return rows[1].source;
};
assert.equal(gaps(control), ".");
assert.equal(gaps(subject), null);
for (const root of [
  "src",
  "/source/",
  "file:///source/",
  "webpack:///app",
  null,
]) {
  for (const base of [
    null,
    "file:///work/maps/out.js.map",
    "https://cdn.example.org/js/index.map",
  ]) {
    const m = {
      ...raw,
      sourceRoot: root,
      sources: ["./file.ts", "../sub/b.ts", "/app/c.ts", "a b.ts"],
    };
    const group = (lib) => new lib.SourceMapConsumer(m, base).sources;
    assert.deepEqual(group(subject), group(control));
  }
}
console.log(
  compositions,
  "two-stage Recast maps,",
  positions,
  "lookups, 15 source-root cases and an unmapped gap passed",
);
