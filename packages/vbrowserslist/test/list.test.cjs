"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const list = require("vbrowserslist");
test("global production coverage and local development releases", () => {
  const browsers = list([">0.2%", "not dead", "not op_mini all"]);
  assert.equal(browsers.length, 41);
  assert.ok(Math.abs(list.coverage(browsers) - 89.516652) < 1e-6);
  assert.deepEqual(
    list([
      "last 1 chrome version",
      "last 1 firefox version",
      "last 3 safari version",
    ]),
    ["chrome 159", "firefox 162", "safari 27.3", "safari 27.2", "safari 27.1"],
  );
});
test("set operations, bucketed releases and ordered numeric versions", () => {
  assert.deepEqual(
    list("ios 16.7, ios 16.6, chrome 100-103 and not chrome 101, ff 99"),
    [
      "chrome 103",
      "chrome 102",
      "chrome 100",
      "firefox 99",
      "ios_saf 16.6-16.7",
    ],
  );
  assert.deepEqual(list("last 4 chrome versions and chrome <= 157"), [
    "chrome 157",
    "chrome 156",
  ]);
  assert.deepEqual(list("safari tp, safari 26.6"), [
    "safari 26.6",
    "safari TP",
  ]);
  assert.deepEqual(list("last 2 node versions"), [
    "node 26.15.0",
    "node 26.14.0",
  ]);
  assert.deepEqual(list("electron 37.10.0"), ["chrome 138"]);
  assert.deepEqual(list("ios 9, ios 10, ios 9.2"), [
    "ios_saf 10.0-10.2",
    "ios_saf 9.0-9.2",
  ]);
  assert.deepEqual(list("current node"), ["node " + process.versions.node]);
});
test("cached data cannot be changed via results or confused between modes", () => {
  list("and_chr 130").pop();
  assert.deepEqual(list("and_chr 130"), ["and_chr 159"]);
  assert.deepEqual(list("and_chr 130", { mobileToDesktop: true }), [
    "and_chr 130",
  ]);
  assert.deepEqual(list("chrome 999", { ignoreUnknownVersions: true }), []);
  assert.throws(() => list("chrome 999"), { name: "BrowserslistError" });
  list.clearCaches();
});
test("project environments follow file changes without stale query reuse", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "list-"));
  try {
    const file = path.join(root, "package.json"),
      rc = path.join(root, ".browserslistrc");
    const options = { path: path.join(root, "src"), env: "development" };
    fs.writeFileSync(
      file,
      JSON.stringify({
        browserslist: { production: ["ff 100"], development: ["chrome 110"] },
      }),
    );
    assert.deepEqual(list.resolve(null, options), {
      configFile: file,
      browsers: ["chrome 110"],
    });
    fs.writeFileSync(file, JSON.stringify({ browserslist: ["chrome 112"] }));
    assert.deepEqual(list(null, options), ["chrome 112"]);
    fs.writeFileSync(
      rc,
      "[production]\nff 120\n[development]\nchrome 125 # current\n",
    );
    assert.throws(() => list(null, options), /Multiple/);
    fs.writeFileSync(file, "{}");
    assert.deepEqual(list(null, options), ["chrome 125"]);
    assert.deepEqual(list(null, { ...options, env: "production" }), [
      "firefox 120",
    ]);
    assert.throws(
      () => list(null, { ...options, env: "test", throwOnMissing: true }),
      /Missing/,
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
test("reject unsupported queries without running project code", () => {
  for (const q of [
    "not ie 10",
    "extends arbitrary-name",
    "supports grid",
    "> 1% in US",
    "constructor 2",
    "__proto__ 1",
    ["chrome 120", null],
  ])
    assert.throws(() => list(q), { name: "BrowserslistError" });
  assert.deepEqual(list([]), []);
});
