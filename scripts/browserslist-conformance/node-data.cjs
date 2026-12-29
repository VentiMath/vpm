"use strict";
const fs = require("node:fs");
const { source } = require("./graph.cjs");
const path = require("node:path");
const assert = require("node:assert/strict");
const history = "data/processed/envs.json";
const schedule = "data/release-schedule/release-schedule.json";

function date(value) {
  assert.match(value, /^\d{4}-\d\d-\d\d$/);
  assert.equal(new Date(value).toISOString().slice(0, 10), value);
  return value;
}
function project(rows, windows) {
  let previous;
  const releases = [];
  for (const { name, version } of rows) {
    assert.equal(name, "nodejs");
    assert.match(
      version,
      /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/,
    );
    // Browserslist 4.30 filters these before target selection. Do it once
    // here so earlier callers also see only released versions.
    if (version.includes("-")) continue;
    const parts = version.split(".").map(Number);
    if (previous) {
      const first = parts.findIndex((value, i) => value !== previous[i]);
      assert.ok(
        first >= 0 && parts[first] > previous[first],
        "expected ascending releases at " + version,
      );
    }
    previous = parts;
    releases.push({ version });
  }
  const dates = Object.entries(windows).map(([key, { start, end }]) => {
    assert.match(key, /^v\d+(?:\.\d+)?$/);
    assert.ok(date(start) < date(end), "invalid window for " + key);
    return [key, { start, end }];
  });
  assert.ok(releases.length && dates.length);
  return { [history]: releases, [schedule]: Object.fromEntries(dates) };
}
function generate() {
  return project(
    source("node-releases/" + history),
    source("node-releases/" + schedule),
  );
}
if (require.main === module) {
  const out = path.resolve(__dirname, "../../packages/vnode-releases");
  for (const [file, rows] of Object.entries(generate())) {
    fs.writeFileSync(path.join(out, file), JSON.stringify(rows) + "\n");
  }
}
module.exports = { generate, project, history, schedule };
