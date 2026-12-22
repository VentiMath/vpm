"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const name = "@csstools/color-helpers";
const candidate = require(directory("vcsstools-color-helpers"));
const app = require("node:module").createRequire(
  __dirname + "/css-app/package.json",
);
const compare = (label, a, b) => {
  if (Array.isArray(b)) {
    assert.equal(a.length, b.length);
    for (let i = 0; i < b.length; i++) compare(label, a[i], b[i]);
  } else if (typeof b === "number") {
    assert.ok(
      Object.is(a, b) || Math.abs(a - b) < 1e-7,
      label + " got " + a + " expected " + b,
    );
  } else assert.equal(a, b);
};
function mapped(api, method, input) {
  const rgb = method === "mapGamut" ? "sRGB" : "lin_sRGB";
  return api[method](
    input,
    (v) => api["XYZ_D50_to_" + rgb](api.OKLCH_to_XYZ_D50(v)),
    (v) => api.XYZ_D50_to_OKLCH(api[rgb + "_to_XYZ_D50"](v)),
  );
}
for (const [label, control] of [
  ["app", app(name)],
  ["current", require(name)],
]) {
  const keys = Object.keys(control);
  if (label === "current")
    assert.deepEqual(Object.keys(candidate).sort(), keys.sort());
  assert.deepEqual(
    Object.entries(candidate.namedColors).sort(),
    Object.entries(control.namedColors).sort(),
  );
  let seed = 47,
    checks = 0,
    legacyRayDifferences = 0;
  const next = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 512; i++) {
    const rgb = [next(), next(), next()],
      xyz = control.sRGB_to_XYZ_D50(rgb),
      d65 = control.XYZ_D50_to_XYZ_D65(xyz);
    const targets = { XYZ: d65, XYZ_D50: xyz, XYZ_D65: d65 };
    for (const space of ["HSL", "HWB", "Lab", "LCH", "OKLab", "OKLCH"])
      targets[space] = control["XYZ_D50_to_" + space](xyz);
    const extended = rgb.map((x) => x * 1.8 - 0.4);
    const polar = [next(), 0.5 * next(), 360 * next()];
    for (const key of keys) {
      if (key === "namedColors") continue;
      const prefix = key.split("_to_")[0];
      const args =
        key === "contrast_ratio_wcag_2_1"
          ? [rgb, [0.25, 0.3, 0.1]]
          : [targets[prefix] ?? extended];
      if (key === "mapGamut" || key === "mapGamutRayTrace") {
        const actual = mapped(candidate, key, Object.freeze(polar.slice())),
          baseline = mapped(control, key, polar.slice());
        if (label === "app" && key === "mapGamutRayTrace") {
          if (baseline.some((x, i) => Math.abs(x - actual[i]) >= 1e-7))
            legacyRayDifferences++;
          compare(key, actual, mapped(require(name), key, polar.slice()));
        } else compare(key, actual, baseline);
      } else
        compare(
          key,
          candidate[key](...args.map((x) => Object.freeze(x.slice()))),
          control[key](...args.map((x) => x.slice())),
        );
      checks++;
    }
  }
  if (label === "app") assert.equal(legacyRayDifferences, 183);
  console.log(
    label,
    keys.length,
    "exports, 148 names and",
    checks,
    "numeric or gamut checks, legacy ray differences",
    legacyRayDifferences,
  );
}
const styles = require("./css-style-caller.cjs");
styles("helpers");
if (!process.env.VPM_LEAF_INSTALL) styles("integrated");
