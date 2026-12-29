"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { source } = require("./graph.cjs");

function generate() {
  const timeline = source("baseline-browser-mapping").getTimeline({
    listAllBrowsers: true,
    includeDownstreamBrowsers: true,
    includeKaiOS: true,
  });
  const entries = timeline[0].browsers.map(({ browser, engine }) => [
    browser,
    engine ?? null,
    [],
  ]);
  const prior = new Map();
  let last = 0;
  for (const { date, browsers } of timeline) {
    const day = Number(date.replaceAll("-", ""));
    assert.equal(new Date(date).toISOString().slice(0, 10), date);
    assert.ok(day > last);
    last = day;
    assert.equal(entries.length, browsers.length);
    browsers.forEach(
      ({ browser, version, release_date, engine, engine_version }, i) => {
        const [name, family, changes] = entries[i];
        assert.equal(name, browser);
        assert.equal(family, engine ?? null);
        assert.ok(version && release_date);
        if (engine) assert.ok(engine_version);
        // Each browser has its own sparse history. Do not repeat a release just
        // because another browser changed on that date.
        const record = [version, release_date];
        if (engine) record.push(engine_version);
        const key = JSON.stringify(record);
        if (prior.get(name) === key) return;
        changes.push([day, ...record]);
        prior.set(name, key);
      },
    );
  }
  return entries;
}
if (require.main === module)
  fs.writeFileSync(
    path.join(
      __dirname,
      "../../packages/vbaseline-browser-mapping/timeline.json",
    ),
    JSON.stringify(generate()) + "\n",
  );
module.exports = generate;
