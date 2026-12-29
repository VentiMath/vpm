"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { source, folder, application } = require("./graph.cjs");
const current = source("browserslist"),
  list = require(folder("vbrowserslist"));
const queries = [
  ...application,
  [],
  "defaults",
  "dead",
  "current node",
  "maintained node versions",
  "unreleased versions",
  "firefox esr",
  "since 2025-01-01",
  "android >= 37",
  "node >= 24",
  "node 24",
  "safari tp, safari 27.0",
  "last 3 electron major versions",
  "electron 37.10.0",
  "last 2 node versions",
  "baseline widely available on 2026-05-10",
  "last 5 chrome versions and > 0.2%",
  "chrome 112-125, not chrome 119, ff 123 or ios 16.7",
];
for (let year = 2016; year <= 2025; year++) queries.push("baseline " + year);
for (const n of [0.1, 0.2, 0.5, 1, 2, 5, 10, 20])
  queries.push("> " + n + "%", ">= " + n + "%");
for (const n of [25, 50, 75, 80, 85, 90, 95, 99])
  queries.push("cover " + n + "%");
for (const n of [1, 2, 3])
  for (const browser of ["", ...Object.keys(current.data).map((k) => k + " ")])
    queries.push(
      "last " + n + " " + browser + "versions",
      "last " + n + " " + browser + "major versions",
    );
let count = 0;
for (const mobileToDesktop of [false, true]) {
  for (const q of queries) {
    const expected = current(q, { mobileToDesktop });
    const actual = list(q, { mobileToDesktop });
    if (q === "safari tp, safari 27.0") {
      // A preview has no numeric major. VPM places it after stable releases
      // even when upstream leaves it first for an integer release.
      assert.deepEqual(actual, ["safari 27", "safari TP"]);
      assert.deepEqual(new Set(actual), new Set(expected));
    } else
      assert.deepEqual(actual, expected, JSON.stringify([q, mobileToDesktop]));
    assert.equal(list.coverage(actual), current.coverage(expected));
    count++;
  }
}
assert.deepEqual(list.nodeVersions, current.nodeVersions);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "list-config-"));
try {
  const file = path.join(dir, "package.json");
  fs.writeFileSync(
    file,
    JSON.stringify({
      browserslist: { production: application[0], development: application[1] },
    }),
  );
  for (const env of ["production", "development"]) {
    const opts = { env, path: dir };
    assert.deepEqual(list.loadConfig(opts), current.loadConfig(opts));
    assert.deepEqual(
      list.resolve(undefined, opts),
      current.resolve(undefined, opts),
    );
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(
  count +
    " global and mobile queries, coverage and both configured build environments matched",
);
