"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const fixtures = "../../scripts/perfect-scrollbar-conformance/";
const { current } = require(path.resolve(root, fixtures, "mobile-gate.cjs"));
const pc =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/145.0 Safari/537.36";
const mac =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
const mobile =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/130.0 Safari/537.36";
// Vary both UA and outcome. Reusing one constant desktop UA allowed the
// Bun optimizer to fold the entire decision to a boolean during warmup.
const phone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1";
const scenarios = [
  [pc, 0, false, false, false],
  [mac, 0, false, false, false],
  [mobile, 0, false, false, true],
  [phone, 0, false, false, true],
  [pc, 0, true, false, true],
  [mac, 5, false, false, true],
  [pc, 0, false, true, true],
  [mobile, 5, true, false, true],
].map(([userAgent, maxTouchPoints, native, touch, expected]) => ({
  browser: {
    navigator: { userAgent, maxTouchPoints },
    ...(touch ? { ontouchstart: null } : {}),
  },
  isNative: () => native,
  expected,
}));
const cases = [
  ["UA fallback", 4],
  ["Mixed scroll decisions", 8],
].map(([name, size]) => {
  let index = 0;
  return {
    name,
    make(file) {
      const Detector = require(file);
      for (const { browser, isNative, expected } of scenarios)
        assert.equal(current(browser, isNative, Detector), expected);
      return () => {
        const profile = scenarios[index++ % size];
        return current(profile.browser, profile.isNative, Detector);
      };
    },
    validate(result) {
      assert.equal(result, scenarios[(index - 1) % size].expected);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: require.resolve(
      path.resolve(root, fixtures, "node_modules/mobile-detect"),
    ),
    vpm: root,
    cases,
    files: [
      "index.js",
      "package.json",
      "PROVENANCE.json",
      "bench/application.cjs",
      fixtures + "mobile-gate.cjs",
      fixtures + "package-lock.json",
      fixtures + "node_modules/mobile-detect",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
