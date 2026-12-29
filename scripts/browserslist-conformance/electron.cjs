"use strict";
const { folder, graph, application, check } = require("./graph.cjs");
const { generate, project } = require("./electron-data.cjs");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const base = folder("velectron-to-chromium");
const table = require(base).versions,
  expected = require("electron-to-chromium/versions");
assert.equal(
  fs.readFileSync(path.join(base, "versions.cjs"), "utf8"),
  generate(),
);
assert.deepEqual(Object.entries(table), Object.entries(expected));
assert.throws(() => project({ 1.2: "1.0.0.0" }), /unexpected/);
assert.throws(() => project({ "1.2.0": "12" }));
assert.throws(() => project({}), /empty/);
const queries = [
  ...application,
  "last 2 electron versions",
  "last 3 electron major versions",
  "electron >= 38.0",
  "electron < 2.1",
  "electron 0.21 - 1.4",
  "electron 37.9 - 38.0",
  "electron 2.1",
  "electron 37.10, node 24",
  "unreleased electron versions",
];
for (const key of Object.keys(expected)) queries.push("electron " + key);
for (const build of Object.keys(
  require("electron-to-chromium/full-versions.json"),
)) {
  if (!build.includes("-")) queries.push("electron " + build);
}
const upstream = graph();
for (const names of [
  ["electron-to-chromium"],
  ["electron-to-chromium", "node-releases"],
]) {
  const candidate = graph(...names);
  const count = check(upstream, candidate, queries);
  for (const q of ["electron 2.95", "electron 997.0", "electron 41.99.0"]) {
    assert.throws(() => upstream(q), /Unknown version/);
    assert.throws(() => candidate(q), /Unknown version/);
  }
  assert.deepEqual(candidate.nodeVersions, upstream.nodeVersions);
  console.log(
    count,
    "app, minor, patch and range queries matched Browserslist 4.28.1 with",
    names.join(" and "),
  );
}
