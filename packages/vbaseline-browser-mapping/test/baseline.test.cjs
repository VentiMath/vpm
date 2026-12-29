"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { getCompatibleVersions: minimum } = require("vbaseline-browser-mapping");
test("calendar years select each browser's last change", () => {
  const expected = ["130", "130", "130", "132", "132", "18.2", "18.2"];
  for (const targetYear of [2024, "2024"])
    assert.deepEqual(
      minimum({ targetYear }).map((x) => x.version),
      expected,
    );
  const result = minimum({ targetYear: 2024 });
  result[0].version = "changed";
  assert.equal(minimum({ targetYear: 2024 })[0].version, "130");
});
test("Widely Available starts at UTC midnight, independent of the host time zone", () => {
  const start = Date.UTC(2018, 0, 29);
  for (const [instant, version] of [
    [start - 1, "0"],
    [start, "38"],
    ["2018-01-29", "38"],
  ]) {
    assert.equal(
      minimum({ widelyAvailableOnDate: instant })[0].version,
      version,
    );
  }
});
test("month ends and leap days stay in the intended calendar month", () => {
  const at = (widelyAvailableOnDate) => minimum({ widelyAvailableOnDate });
  assert.deepEqual(at("2024-12-31"), at("2024-12-30"));
  assert.deepEqual(at("2024-02-29"), at(Date.UTC(2024, 1, 29, 23, 59, 59)));
});
test("KaiOS is opt-in among downstream browsers", () => {
  const options = { targetYear: 2024, includeDownstreamBrowsers: true };
  assert.equal(minimum(options).length, 16);
  const extra = minimum({ ...options, includeKaiOS: true });
  assert.equal(extra.length, 17);
  assert.equal(extra.find((x) => x.browser === "kai_os").engine, "Gecko");
  assert.equal(minimum({ includeKaiOS: true }).length, 7);
});
test("invalid and conflicting selections are refused", () => {
  for (const widelyAvailableOnDate of [
    "2025-02-29",
    "2023-00-01",
    "today",
    NaN,
    Infinity,
  ])
    assert.throws(() => minimum({ widelyAvailableOnDate }), RangeError);
  assert.throws(
    () => minimum({ targetYear: 2024, widelyAvailableOnDate: "2020-01-01" }),
    TypeError,
  );
  assert.throws(() => minimum({ targetYear: "24" }), RangeError);
  assert.throws(() => minimum({ listAllCompatibleVersions: true }), RangeError);
});
test("ESM exposes the selector", async () => {
  const api = await import("vbaseline-browser-mapping");
  assert.equal(api.getCompatibleVersions, minimum);
});
