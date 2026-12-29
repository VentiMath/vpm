"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { application, current, source, folder } = require("./graph.cjs");
const { generate } = require("./usage-data.cjs");
const base = folder("vcaniuse-lite"),
  own = require(base);
for (const [file, data] of Object.entries(generate())) {
  assert.equal(
    fs.readFileSync(path.join(base, file), "utf8"),
    JSON.stringify(data) + "\n",
  );
}
const facts = source("caniuse-lite");
assert.deepEqual(own.agents, facts.agents);
const root = path.dirname(source.resolve("caniuse-lite/package.json"));
const counts = {};
for (const name of ["feature", "region"]) {
  const dir = path.join(root, "data", name + "s");
  const files = fs.readdirSync(dir).filter((file) => file.endsWith(".js"));
  counts[name] = files.length;
  for (const file of files) {
    const record = require(path.join(dir, file));
    assert.deepEqual(own[name](record), facts[name](record), file);
  }
}
assert.deepEqual(counts, { feature: 584, region: 240 });
const names = [
  "caniuse-lite",
  "baseline-browser-mapping",
  "node-releases",
  "electron-to-chromium",
];
const query = current(...names);
const [production, development] = application.map((q) => query(q));
assert.equal(production.length, 41);
// In this data revision no dead browser clears the production threshold.
// Build the complete expected set from the usage facts, independently of
// Browserslist's release and version sorting logic.
const expected = Object.entries(facts.agents).flatMap(([browser, row]) =>
  Object.entries(row.usage_global)
    .filter(([, percentage]) => percentage > 0.2)
    .map(([version]) => browser + " " + version),
);
assert.deepEqual(production.toSorted(), expected.toSorted());
assert.ok(!production.includes("op_mini all"));
assert.ok(Math.abs(query.coverage(production) - 89.516652) < 1e-7);
assert.deepEqual(development, [
  "chrome 159",
  "firefox 162",
  "safari 27.3",
  "safari 27.2",
  "safari 27.1",
]);
assert.deepEqual(query("last 1 node version"), ["node 26.15.0"]);
assert.deepEqual(query("electron 46.0"), ["chrome 160"]);
assert.ok(query("baseline 2024").includes("chrome 130"));
assert.ok(query("unreleased chrome versions").includes("chrome 160"));
assert.ok(query("cover 70%").length > 0);
assert.throws(() => query("supports css-grid"), /Unknown feature/);
assert.throws(() => query(">1% in US"), /Unknown region/);
console.log(
  "Verified 19 browser tables, 584 supplied features and 240 supplied regions. All four VPM packages selected 41 production and 5 development targets.",
);
