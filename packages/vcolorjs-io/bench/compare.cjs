"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/sass-helpers-conformance/";
const source = require("node:module").createRequire(
  path.resolve(root, base, "package.json"),
);
const upstream = "colorjs.io",
  vpm = "vcolorjs-io";
function check(actual, expected) {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < expected.length; i++)
    assert.ok(Math.abs(actual[i] - expected[i]) < 0.000002);
}
const examples = [
  [
    "Structured RGB input",
    (C) => {
      const data = { spaceId: "srgb", coords: [0.1, 0.5, 0.8], alpha: 0.65 };
      return () => new C(data);
    },
  ],
  [
    "RGB to OKLCH",
    (C) => {
      const x = new C({ spaceId: "srgb", coords: [0.1, 0.5, 0.8] });
      return () => x.to("oklch");
    },
  ],
  [
    "Short hue interpolation",
    (C) => {
      const a = new C({ spaceId: "hsl", coords: [350, 50, 40] }),
        b = new C({ spaceId: "hsl", coords: [15, 65, 30] });
      return () => a.mix(b, 0.3, { space: "hsl", hue: "shorter" });
    },
  ],
  [
    "P3 to sRGB gamut",
    (C) => {
      const x = new C({ spaceId: "p3", coords: [1, 0, 0.25] });
      return () => x.clone().toGamut({ space: "srgb", method: "css" });
    },
  ],
];
const cases = examples.map(([name, fn]) => {
  const expected = fn(source(upstream).default)();
  return {
    name,
    make(side) {
      return fn((side === vpm ? require(root) : source(upstream)).default);
    },
    validate(result) {
      assert.equal(result.alpha, expected.alpha);
      assert.equal(result.spaceId, expected.spaceId);
      check(result.coords, expected.coords);
    },
  };
});
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "spaces.cjs",
      base + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
