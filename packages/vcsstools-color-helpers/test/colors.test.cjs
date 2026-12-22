"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const h = require("vcsstools-color-helpers");
function close(actual, expected, tolerance = 1e-9) {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) =>
    assert.ok(
      Math.abs(value - expected[i]) < tolerance,
      actual + " vs " + expected,
    ),
  );
}
test("shared CSS colors and ESM bindings", async () => {
  const esm = await import("vcsstools-color-helpers");
  assert.equal(Object.keys(h.namedColors).length, 148);
  assert.deepEqual(h.namedColors.rebeccapurple, [102, 51, 153]);
  assert.deepEqual(h.namedColors.cyan, h.namedColors.aqua);
  for (const [name, fn] of Object.entries(h)) assert.equal(esm[name], fn);
});
test("reference whites, D65 red and a chromatic adaptation round trip", () => {
  close(h.sRGB_to_XYZ_D65([1, 1, 1]), [0.3127 / 0.329, 1, 0.3583 / 0.329]);
  close(h.sRGB_to_XYZ_D50([1, 1, 1]), [0.3457 / 0.3585, 1, 0.2958 / 0.3585]);
  close(h.sRGB_to_XYZ_D65([1, 0, 0]), [0.4123908, 0.212639, 0.0193308], 1e-6);
  close(h.XYZ_D50_to_Lab(h.sRGB_to_XYZ_D50([1, 1, 1])), [100, 0, 0]);
  for (const rgb of [
    [0.03, 0.002, 0.99],
    [-0.42, 0.35, 1.2],
    [0, 0, 0],
  ]) {
    for (const name of ["sRGB", "P3", "a98_RGB", "ProPhoto_RGB", "rec_2020"]) {
      const xyz = h[name + "_to_XYZ_D65"](rgb);
      close(
        h["XYZ_D50_to_" + (name === "ProPhoto_RGB" ? "ProPhoto" : name)](
          h.XYZ_D65_to_XYZ_D50(xyz),
        ),
        rgb,
      );
    }
  }
});
test("zero chroma has no meaningful hue and still produces finite gray", () => {
  const achromatic = h.OKLab_to_OKLCH([0.65, 0, 0]);
  assert.ok(Number.isNaN(achromatic[2]));
  assert.deepEqual(h.OKLCH_to_OKLab(achromatic), [0.65, 0, 0]);
  close(h.LCH_to_XYZ_D50([42, 0, NaN]), h.Lab_to_XYZ_D50([42, 0, 0]));
  close(h.XYZ_D65_to_sRGB(h.HWB_to_XYZ_D65([81, 60, 60])), [0.5, 0.5, 0.5]);
  close(h.HSL_to_XYZ_D50([-120, 100, 50]), h.sRGB_to_XYZ_D50([0, 0, 1]));
});
test("WCAG contrast is symmetric and uses linear channels", () => {
  assert.equal(h.contrast_ratio_wcag_2_1([0, 0, 0], [1, 1, 1]), 21);
  assert.equal(h.contrast_ratio_wcag_2_1([1, 0, 0], [0, 0, 0]), 5.252);
  assert.equal(h.contrast_ratio_wcag_2_1([0.5, 0.5, 0.5], [0.5, 0.5, 0.5]), 1);
});
const encode = (v) => h.XYZ_D65_to_lin_sRGB(h.OKLCH_to_XYZ_D65(v)),
  decode = (v) => h.XYZ_D65_to_OKLCH(h.lin_sRGB_to_XYZ_D65(v));
test("ray mapping preserves an interior color and catches near-black misses", () => {
  const interior = Object.freeze([0.5, 0.04, 280]);
  close(h.mapGamutRayTrace(interior, encode, decode), encode(interior));
  const dark = h.mapGamutRayTrace(
    [0.00615539285, 0.020678758, 308.4050975],
    encode,
    decode,
  );
  close(dark, [4.91599e-7, 0, 1.15039e-6], 1e-10);
});
test("out-of-range mapping respects a frozen source palette", () => {
  const color = Object.freeze([0.5, 0.4, 20]);
  const clipped = h.mapGamut(
    color,
    (x) => h.gam_sRGB(encode(x)),
    (y) => decode(h.lin_sRGB(y)),
  );
  assert.ok(clipped.every((x) => x >= 0 && x <= 1));
  assert.ok(clipped[0] > 0.7);
  assert.deepEqual(color, [0.5, 0.4, 20]);
  assert.deepEqual(h.clip([1.01, -0.1, 0.2]), [1, 0, 0.2]);
  assert.equal(h.inGamut([NaN, 0.1, 1]), false);
});
