"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { application, current, folder, source } = require("./graph.cjs");
const generate = require("./baseline-data.cjs");
const root = folder("vbaseline-browser-mapping");
const { getCompatibleVersions: select } = require(root);
assert.equal(
  fs.readFileSync(path.join(root, "timeline.json"), "utf8"),
  JSON.stringify(generate()) + "\n",
);
const options = { includeDownstreamBrowsers: true, includeKaiOS: true };
const events = source("baseline-browser-mapping").getTimeline({
  ...options,
  listAllBrowsers: true,
});
// Derive each activation date independently of the selector. A day missing
// from the destination month becomes eligible on the first of the next.
function activation({ date }) {
  const [year, month, day] = date.split("-").map(Number);
  const first = Date.UTC(year, month - 1 + 30, 1);
  const next = Date.UTC(year, month + 30, 1);
  return Math.min(first + (day - 1) * 86400000, next);
}
for (const event of events) {
  const at = activation(event);
  for (const widelyAvailableOnDate of [at - 1, at]) {
    const expected =
      events.findLast((e) => activation(e) <= widelyAvailableOnDate)
        ?.browsers ??
      event.browsers.map(({ browser }) => ({
        browser,
        version: "0",
        release_date: "",
      }));
    assert.deepEqual(
      select({ ...options, widelyAvailableOnDate }),
      expected,
      event.date,
    );
  }
}
for (let targetYear = 2015; targetYear <= 2026; targetYear++) {
  const end = events.findLast((e) => e.date <= targetYear + "-12-31");
  assert.deepEqual(select({ ...options, targetYear }), end.browsers);
}
const query = current("baseline-browser-mapping");
assert.deepEqual(
  application.map((q) => query(q).length),
  [41, 5],
);
assert.ok(query("baseline 2024").includes("chrome 130"));
assert.ok(!query("baseline 2024").includes("chrome 129"));
assert.ok(
  query("baseline 2021 with downstream including kaios").length >
    query("baseline 2021").length,
);
assert.ok(
  query("baseline newly available", { now: Date.UTC(2026, 11, 27) }).includes(
    "chrome 159",
  ),
);
assert.ok(
  query("baseline widely available on 2026-06-01").includes("firefox 162"),
);
console.log(
  "Verified",
  events.length * 2,
  "UTC boundary observations, 12 years, app targets and Baseline selectors",
);
