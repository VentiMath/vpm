"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "css-current/package.json",
);
const vpm = "vasamuzakjp-css-color",
  upstream = require("../PROVENANCE.json").upstream.name;
const reference = control(upstream),
  candidate = require("../index.cjs");
const options = { format: "specifiedValue" };
const cases = [
  ["Calendar background", (m) => () => m.resolve("#1976d2", options)],
  ["Inline text", (m) => () => m.resolve("#00ff88", options)],
  [
    "RGB with opacity",
    (m) => () => m.resolve("rgba(30, 40, 70, .75)", options),
  ],
  [
    "Gradient",
    (m) => () =>
      m.resolveGradient("linear-gradient(135deg, #fff, #1976d2)", options),
  ],
  [
    "Border shorthand",
    (m) => () => m.utils.splitValue("1px solid rgba(0, 0, 0, .12)"),
  ],
  [
    "Layout calculation",
    (m) => () => m.utils.cssCalc("calc(100% - 2rem)", options),
  ],
].map(([name, fn]) => {
  const expected = fn(reference)();
  return {
    name,
    make(line) {
      return fn(line === upstream ? reference : candidate);
    },
    validate(value) {
      assert.deepEqual(value, expected);
    },
  };
});
// Rotate through 16,384 colors to separate palette churn from repeated reads.
const colors = Array.from(
  { length: 16384 },
  (_, i) => "#" + ((i * 5381) & 0xffffff).toString(16).padStart(6, "0"),
);
const results = new Set(
  colors.map((s) => {
    const n = Number.parseInt(s.slice(1), 16);
    return "rgb(" + [n >>> 16, (n >>> 8) & 255, n & 255].join(", ") + ")";
  }),
);
cases.push({
  name: "Rotating hex palette",
  make(line) {
    const m = line === upstream ? reference : candidate;
    let i = 0;
    return () => m.resolve(colors[i++ & 16383], options);
  },
  validate(value) {
    assert.ok(results.has(value));
  },
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "bench/compare.cjs",
      "PROVENANCE.json",
      fixture + "css-current/package-lock.json",
      "../vcss-color-keywords/index.json",
      "../vcss-color-keywords/index.cjs",
      "../vcsstools-css-calc/index.cjs",
      "../vcsstools-color-helpers/index.cjs",
      "../vcsstools-css-parser-algorithms/index.cjs",
      "../vcsstools-css-tokenizer/index.cjs",
      "../vcsstools-css-color-parser/index.cjs",
      "../vcsstools-css-color-parser/channels.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
