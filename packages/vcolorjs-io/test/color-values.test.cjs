"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const Color = require("vcolorjs-io").default;
const c = (spaceId, coords, alpha) => new Color({ spaceId, coords, alpha });
function close(actual, expected, tolerance = 1e-7) {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; i++) {
    if (actual[i] === null || expected[i] === null)
      assert.equal(actual[i], expected[i]);
    else
      assert.ok(
        Math.abs(actual[i] - expected[i]) < tolerance,
        actual + " vs " + expected,
      );
  }
}
test("structured input only, detached channels and dual exports", async () => {
  assert.equal((await import("vcolorjs-io")).default, Color);
  const source = [0.5, 0.25, 0.1],
    a = c("srgb", source, 2);
  source[0] = 0;
  const b = a.clone();
  b.coords[0] = 1;
  assert.equal(a.get("red"), 0.5);
  assert.equal(a.alpha, 1);
  assert.equal(c("xyz", [0, 0, 0]).spaceId, "xyz-d65");
  assert.throws(() => new Color("red"), TypeError);
  assert.throws(() => a.to("constructor"), RangeError);
  assert.throws(() => a.get("invalid"), RangeError);
  for (const invalid of [
    [1, 2],
    [0, , 0],
    [1, 2, NaN],
    [0, 1, Infinity],
    ["1", 0, 0],
  ])
    assert.throws(() => c("srgb", invalid), TypeError);
});
test("RGB values survive all supported Sass conversions without clipping", () => {
  const input = c("srgb", [0.91, 0.03, 0.32], 0.45);
  for (const name of [
    "hsl",
    "hwb",
    "srgb-linear",
    "p3",
    "p3-linear",
    "a98rgb",
    "prophoto",
    "rec2020",
    "xyz-d65",
    "xyz-d50",
    "lab",
    "lch",
    "oklab",
    "oklch",
  ]) {
    const result = input.to(name).to("srgb");
    close(result.coords, input.coords, 1e-6);
    assert.equal(result.alpha, 0.45);
  }
  close(
    c("srgb", [1, 0, 0]).to("oklab").coords,
    [0.62795536, 0.22486307, 0.12584628],
  );
});
test("neutral conversion drops numerical hue noise but preserves authored hue", () => {
  const neutral = c("lab", [45, 0, 0]);
  assert.equal(neutral.to("hsl").get("hue"), null);
  assert.equal(neutral.to("hwb").coords[0], null);
  assert.equal(c("hsl", [140, 0, 40]).to("hsl").get("hue"), 140);
  assert.equal(c("srgb", [0.4, 0.4, 0.4]).to("oklch").get("hue"), null);
});
test("missing components and alpha survive cloning, output and mixing", () => {
  const a = c("srgb", [null, 1, 0.25], null);
  assert.equal(a.toString({ inGamut: false }), "rgb(none 100% 25% / none)");
  const b = a.mix(c("srgb", [0.8, null, 0.75], 0.6), 0.5, { space: "srgb" });
  close(b.coords, [0.8, 1, 0.5]);
  assert.equal(b.alpha, 0.6);
  assert.equal(a.clone().get("red"), null);
  assert.equal(
    c("hsl", [null, 0, 50]).get({ space: "srgb", coordId: "blue" }),
    0.5,
  );
});
test("hue interpolation crosses zero in both directions", () => {
  const a = c("hsl", [350, 60, 40]),
    b = c("hsl", [10, 40, 60]);
  for (const [hue, expected] of [
    ["shorter", 360],
    ["longer", 180],
    ["increasing", 360],
    ["decreasing", 180],
    ["raw", 180],
  ])
    close(a.mix(b, 0.5, { space: "hsl", hue }).coords, [expected, 50, 50]);
  assert.throws(() => a.mix(b, Infinity), RangeError);
});
test("clipping and local MINDE give distinct bounded colors in the requested gamut", () => {
  const wide = c("display-p3", [1, 0, 0]);
  assert.ok(!wide.inGamut("srgb"));
  const out = wide.to("srgb");
  assert.ok(out.coords[0] > 1 && out.coords[1] < 0);
  close(out.clone().toGamut({ method: "clip" }).coords, [1, 0, 0]);
  close(
    out.clone().toGamut({ method: "css" }).coords,
    [1, 0.0445695162, 0.0459316111],
  );
  const mapped = wide.clone().toGamut({ space: "srgb", method: "css" });
  assert.ok(mapped.inGamut("srgb"));
  assert.equal(mapped.spaceId, "p3");
  assert.deepEqual(wide.coords, [1, 0, 0]);
  assert.throws(() => wide.clone().toGamut({ method: "unknown" }), RangeError);
});
test("CSS output uses the channel units expected by Sass", () => {
  assert.equal(
    c("oklch", [0.62, 0.15, 20], 0.4).toString(),
    "oklch(62% 0.15 20 / 0.4)",
  );
  assert.equal(c("hsl", [30, 42, 55]).toString(), "hsl(30 42% 55%)");
  assert.equal(
    c("p3", [1, 0.2, 0.3]).toString(),
    "color(display-p3 1 0.2 0.3)",
  );
  assert.equal(c("lab", [54.321, -22, 10]).toString(), "lab(54.321% -22 10)");
});
test("fill a missing hue before choosing the longer arc", () => {
  const a = c("hsl", [null, 30, 60]),
    b = c("hsl", [12, 30, 60]);
  close(a.mix(b, 0.25, { space: "hsl", hue: "longer" }).coords, [102, 30, 60]);
  close(a.mix(a, 0.25, { space: "hsl", hue: "longer" }).coords, [null, 30, 60]);
});
