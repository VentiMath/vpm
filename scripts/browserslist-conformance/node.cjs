"use strict";
const {
  folder,
  graph,
  current,
  source,
  application,
  check,
  unknown,
} = require("./graph.cjs");
const { generate, project, history, schedule } = require("./node-data.cjs");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const base = folder("vnode-releases");
const { releases, schedule: dates } = require(base);
const raw = source("node-releases/" + history);
const rows = raw.filter((r) => !r.version.includes("-"));
assert.ok(raw.length > rows.length);
assert.equal(
  source("node-releases/package.json").version,
  require(base + "/package.json").version,
);
const windows = source("node-releases/" + schedule);
assert.deepEqual(
  releases,
  rows.map((r) => ({ version: r.version })),
);
assert.deepEqual(Object.keys(dates), Object.keys(windows));
for (const key of Object.keys(windows)) {
  const { start, end } = windows[key];
  assert.deepEqual(dates[key], { start, end });
}
for (const [file, table] of Object.entries(generate())) {
  assert.equal(
    fs.readFileSync(path.join(base, file), "utf8"),
    JSON.stringify(table) + "\n",
  );
}
for (const bad of [
  [rows[0], rows[0]],
  [rows[1], rows[0]],
])
  assert.throws(() => project(bad, windows), /ascending/);
assert.throws(() =>
  project(rows, { v24: { start: "2026-02-30", end: "2027-03-01" } }),
);
assert.throws(
  () => project(rows, { v24: { start: "2026-02-04", end: "2026-02-04" } }),
  /window/,
);
assert.throws(() => project([{ name: "nodejs", version: "27.0.0-" }], windows));
const upstream = current(),
  vpm = current("node-releases");
const installed = graph("node-releases");
check(graph(), installed, application);
assert.deepEqual(installed.nodeVersions, upstream.nodeVersions);
check(upstream, installed, [
  "last 3 node versions",
  "last 3 node major versions",
  "maintained node versions",
]);
assert.deepEqual(vpm.nodeVersions, upstream.nodeVersions);
const all = new Set([
  "last 2 node versions",
  "last 3 node major versions",
  "node 14 - 20",
  "node >= 18.1",
  "node < 0.10",
  "current node",
]);
for (const { version } of rows) {
  const [major, minor] = version.split(".");
  all.add("node " + major);
  all.add("node " + major + "." + minor);
  all.add("node " + version);
}
const selections = check(upstream, vpm, [...application, ...all]);
for (const query of ["node 27", "node 777.0.0", "node 24.900"])
  unknown(upstream, vpm, query);
let boundaries = 0;
const now = Date.now;
try {
  for (const { start, end } of Object.values(windows))
    for (const day of [start, end])
      for (const offset of [-1, 0, 1]) {
        Date.now = () => Date.parse(day) + offset;
        check(upstream, vpm, ["maintained node versions"]);
        boundaries++;
      }
} finally {
  Date.now = now;
}
console.log(
  selections,
  "Node and app queries and",
  boundaries,
  "maintenance boundaries matched Browserslist 4.30.0",
);
