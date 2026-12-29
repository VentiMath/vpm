"use strict";
const assert = require("node:assert/strict");
const { fixture } = require("./fixture.cjs");
function evaluate(sass, i) {
  const rows = [];
  for (let n = 1; n <= 36; n++) {
    const length = new sass.SassNumber(n, "in");
    const px = length.convert(["px"], []);
    const ratio = new sass.SassNumber(n, {
      numeratorUnits: ["in", "s"],
      denominatorUnits: ["px"],
    });
    const a = new sass.SassList([length, ratio]),
      b = new sass.SassList([length, ratio]);
    const map = new sass.SassMap(
      i.OrderedMap([
        [a, px],
        [ratio, length],
      ]),
    );
    const min = sass.SassCalculation.min([length, px]);
    rows.push([
      px.value,
      ratio.toString(),
      a.equals(b),
      a.hashCode() === b.hashCode(),
      map.get(b).toString(),
      map.get(-1).toString(),
      map.asList.size,
      map.toString(),
      min.toString(),
      map.equals(new sass.SassMap(i.OrderedMap([...map.contents].reverse()))),
    ]);
  }
  const functions = {
    "report($map,$length,$list,$keywords...)": ([map, n, list, rest]) =>
      new sass.SassList(
        [
          map.get(new sass.SassString("radius")),
          n.convert(["px"], []),
          list.get(-1),
          rest.keywords.get("scale"),
        ],
        { separator: " " },
      ),
    "properties($values)": ([map]) =>
      new sass.SassMap(
        map.contents.set(
          new sass.SassString("radius"),
          new sass.SassNumber(5, "px"),
        ),
      ),
  };
  return { rows, functions };
}
const sample =
  '@use "sass:map";.card {width: report((radius: 2px, other: 3px), 1in, (one,two), $scale: 3);border-radius: map.get(properties((radius: 9px)),radius)}';
async function run() {
  const current = fixture(__dirname, ["immutable"]);
  try {
    const base = require("immutable"),
      v = current.load("immutable");
    const test = require("sass-embedded"),
      actual = current.load("sass-embedded");
    const left = evaluate(test, base),
      right = evaluate(actual, v);
    assert.deepEqual(right.rows, left.rows);
    const reference = test.compileString(sample, {
      functions: left.functions,
    }).css;
    assert.match(reference, /2px 96px two 3/);
    assert.match(reference, /5px/);
    assert.equal(
      actual.compileString(sample, { functions: right.functions }).css,
      reference,
    );
    assert.equal(
      (await actual.compileStringAsync(sample, { functions: right.functions }))
        .css,
      reference,
    );
    let state = 43;
    const next = (n) =>
      (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) % n;
    for (let trial = 0; trial < 256; trial++) {
      const values = Array.from({ length: 1 + next(18) }, () => next(31) - 15);
      const pairs = values.map((n, i) => [n, i]);
      let a = base.List(values),
        b = v.List(values),
        c = base.OrderedMap(pairs),
        d = v.OrderedMap(pairs);
      for (let j = 0; j < 20; j++) {
        const k = next(23) - 11;
        switch (next(5)) {
          case 0:
            a = a.delete(k);
            b = b.delete(k);
            break;
          case 1:
            a = a.push(k);
            b = b.push(k);
            break;
          case 2:
            a = a.sort();
            b = b.sort();
            break;
          case 3:
            c = c.set(k, j);
            d = d.set(k, j);
            break;
          case 4:
            c = c.delete(k);
            d = d.delete(k);
        }
        assert.equal(a.get(k), b.get(k));
        assert.deepEqual(c.entrySeq().get(k), d.entrySeq().get(k));
        assert.deepEqual(a.toArray(), b.toArray());
        assert.deepEqual(c.toArray(), d.toArray());
      }
    }
    console.log(
      "Immutable 5.2.1 matched 5,120 collection steps, 36 Sass value groups and sync/async compiler callbacks",
    );
  } finally {
    current.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
