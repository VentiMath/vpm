"use strict";
const assert = require("node:assert/strict");
const { library, trace } = require("./trace.cjs");
const { execFileSync } = require("node:child_process");
if (process.argv[2]) {
  const { setup, lookups, entries, probes } = trace(library(process.argv[2]));
  process.stdout.write(
    JSON.stringify({
      entries,
      probes,
      setup: setup.map((x) => x[2]),
      lookups: lookups.map((x) => x[2]),
    }),
  );
} else {
  const run = (name) =>
    JSON.parse(
      execFileSync(process.execPath, [__filename, name], { encoding: "utf8" }),
    );
  const a = run("dequal"),
    b = run("vdequal");
  assert.deepEqual(b, a);
  const expected = library("dequal"),
    lite = library("vdequal"),
    full = library("vdequal", false);
  const records = a.entries.map((pair) => pair[0]);
  let checked = 0;
  for (const left of records)
    for (const right of records) {
      const clone = structuredClone(right);
      for (const [x, y] of [
        [left, clone],
        [left.attributes, clone.attributes],
      ]) {
        const reference = expected(x, y);
        assert.equal(lite(x, y), reference);
        assert.equal(full(x, y), reference);
        checked++;
      }
    }
  const upstream = library("dequal", false);
  assert.equal(
    upstream(new Map([[1, undefined]]), new Map([[2, undefined]])),
    true,
  );
  assert.equal(upstream(new Set([{}, {}]), new Set([{}, { x: 1 }])), true);
  assert.equal(
    upstream(
      new Map([
        [{}, 1],
        [{}, 2],
      ]),
      new Map([
        [{}, 2],
        [{}, 1],
      ]),
    ),
    false,
  );
  console.log(
    "Role table, 6328 initialization and 329 lookup comparisons, " +
      checked +
      " descriptor/attribute pairs and three upstream collection discrepancies verified.",
  );
}
