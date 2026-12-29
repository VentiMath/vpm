"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { source } = require("./graph.cjs");

// Join the three observations for each version while the fixture is available.
// Keep position and width because Browserslist reserves the last three slots.
function project(agents) {
  const width = agents.chrome.versions.length;
  const rows = [];
  for (const [id, a] of Object.entries(agents)) {
    const versions = a.versions.filter((v) => v !== null);
    const start = a.versions.indexOf(versions[0]);
    assert.equal(a.versions.length, width);
    assert.deepEqual(
      a.versions.slice(start, start + versions.length),
      versions,
    );
    assert.equal(versions.length, new Set(versions).size);
    assert.equal(Object.keys(a.usage_global).length, versions.length);
    assert.equal(Object.keys(a.release_date).length, versions.length);
    const usage = [],
      dates = [];
    for (const version of versions) {
      const share = a.usage_global[version],
        date = a.release_date[version];
      assert.ok(Number.isFinite(share) && share >= 0 && share <= 100);
      assert.ok(date === null || Number.isSafeInteger(date));
      usage.push(share);
      dates.push(date);
    }
    rows.push([
      id,
      a.browser,
      a.prefix,
      a.prefix_exceptions ?? null,
      start,
      versions,
      usage,
      dates,
    ]);
  }
  return [width, rows];
}

function labels(value) {
  const flags = [];
  for (const [i, letter] of [..."ynapuxd"].entries())
    if (value & (2 ** i)) flags.push(letter);
  let notes = Math.floor(value / 128);
  for (let n = 1; notes > 0; n++, notes = Math.floor(notes / 2)) {
    if (notes % 2) flags.push("#" + n);
  }
  return flags.join(" ");
}

function generate() {
  const browserCodes = source("caniuse-lite/data/browsers");
  const agents = source("caniuse-lite/dist/unpacker/agents").agents;
  assert.deepEqual(Object.keys(agents), Object.values(browserCodes));
  const regions = Object.entries(
    source("caniuse-lite/data/regionVersions"),
  ).map(([id, versions]) => [browserCodes[id], versions.split(" ")]);
  const featureLabels = source("caniuse-lite/data/featureSupport").map(labels);
  const status = source("caniuse-lite/dist/lib/statuses");
  return {
    "global.json": project(agents),
    "formats.json": { browserCodes, regions, featureLabels, status },
  };
}
if (require.main === module) {
  for (const [name, data] of Object.entries(generate()))
    fs.writeFileSync(
      path.resolve(__dirname, "../../packages/vcaniuse-lite", name),
      JSON.stringify(data) + "\n",
    );
}
module.exports = { generate, project };
