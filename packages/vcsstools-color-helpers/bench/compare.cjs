"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, ".."),
  assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const vpm = "vcsstools-color-helpers",
  upstream = "@csstools/color-helpers";
const reference = control(upstream),
  candidate = require("../index.cjs");
const blue = [0.12, 0.33, 0.91],
  white = [1, 1, 1],
  xyz = reference.sRGB_to_XYZ_D50(blue),
  hsl = [213, 56, 47],
  purple = [0.4, 0.24, 0.62];
const samples = Array.from({ length: 64 }, (_, i) => [
  i / 63,
  ((i * 17) % 64) / 63,
  ((i * 23) % 64) / 63,
]);
const cases = [
  ["sRGB to D50", (api) => () => api.sRGB_to_XYZ_D50(blue)],
  ["D50 to OKLCH", (api) => () => api.XYZ_D50_to_OKLCH(xyz)],
  ["HSL to D50", (api) => () => api.HSL_to_XYZ_D50(hsl)],
  ["P3 to sRGB", (api) => () => api.XYZ_D65_to_sRGB(api.P3_to_XYZ_D65(purple))],
  ["WCAG contrast", (api) => () => api.contrast_ratio_wcag_2_1(blue, white)],
].map(([name, call]) => {
  const expected = [].concat(call(reference)());
  return {
    name,
    make(line) {
      return call(line === upstream ? reference : candidate);
    },
    validate(value) {
      const channels = [].concat(value);
      assert.equal(channels.length, expected.length);
      for (let i = 0; i < expected.length; i++)
        assert.ok(Math.abs(channels[i] - expected[i]) < 1e-8);
    },
  };
});
const targets = samples.map((c) => reference.sRGB_to_XYZ_D50(c));
cases.push({
  name: "Rotating sRGB to D50",
  make(line) {
    const api = line === upstream ? reference : candidate;
    let i = 0;
    return () => api.sRGB_to_XYZ_D50(samples[i++ & 63]);
  },
  validate(v) {
    assert.ok(
      targets.some((t) => t.every((x, i) => Math.abs(v[i] - x) < 1e-8)),
    );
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
      fixture + "package-lock.json",
      ...[
        "../vcss-color-keywords/index.cjs",
        "../vcss-color-keywords/index.json",
      ],
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
