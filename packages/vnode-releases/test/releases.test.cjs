"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const data = require("vnode-releases");
test("Node versions preserve minor order and exact release spellings", () => {
  const versions = data.releases.map((x) => x.version);
  assert.equal(versions.length, 388);
  assert.equal(new Set(versions).size, versions.length);
  assert.equal(versions[0], "0.2.0");
  assert.equal(versions.at(-1), "26.15.0");
  assert.ok(versions.indexOf("0.10.0") > versions.indexOf("0.9.0"));
  assert.ok(versions.includes("26.0.0"));
  assert.ok(versions.every((v) => !v.includes("-")));
  assert.ok(!versions.some((v) => v.startsWith("27.")));
});
test("schedule entries can precede release data", () => {
  assert.equal(Object.keys(data.schedule).length, 27);
  assert.deepEqual(data.schedule["v0.10"], {
    start: "2013-03-11",
    end: "2016-10-31",
  });
  assert.equal(data.schedule.v27.start, "2027-04-22");
  assert.equal(data.schedule.v24.end, "2028-04-30");
  assert.equal(data.schedule.v26.start, "2026-05-05");
});
test("JSON subpaths and both root entry points share their tables", async () => {
  const esm = await import("vnode-releases");
  assert.equal(
    data.releases,
    require("vnode-releases/data/processed/envs.json"),
  );
  assert.equal(
    data.schedule,
    require("vnode-releases/data/release-schedule/release-schedule.json"),
  );
  assert.equal(esm.schedule, data.schedule);
  assert.equal(esm.releases, data.releases);
});
