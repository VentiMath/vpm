"use strict";
const assert = require("node:assert/strict");
const { fixture, entry } = require("./fixture.cjs");

const names =
  "srgb srgb-linear p3 p3-linear a98rgb prophoto rec2020 xyz xyz-d50 lab lch oklab oklch hsl hwb".split(
    " ",
  );
function channels(a, b, where) {
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === null || b[i] === null) assert.equal(a[i], b[i], where);
    else if (!(Math.abs(a[i] - b[i]) < 0.000002))
      assert.fail(where + ": " + a + " vs " + b);
  }
}
function compare(Control, Local) {
  let state = 534;
  const random = () => (state = (1664525 * state + 1013904223) >>> 0) / 2 ** 32;
  for (const spaceId of names)
    for (let j = 0; j < 64; j++) {
      const coords = [random(), random(), random()];
      if (spaceId === "lab" || spaceId === "lch") {
        coords[0] *= 100;
        coords[1] = spaceId === "lab" ? coords[1] * 200 - 100 : coords[1] * 150;
        coords[2] = spaceId === "lch" ? coords[2] * 360 : coords[2] * 200 - 100;
      }
      if (spaceId === "hsl" || spaceId === "hwb") {
        coords[0] *= 360;
        coords[1] *= 100;
        coords[2] *= 100;
      }
      if (spaceId === "oklch") {
        coords[1] *= 0.45;
        coords[2] *= 360;
      }
      const o = { spaceId, coords, alpha: random() };
      const a = new Control(o),
        b = new Local(o);
      for (const target of names) {
        channels(
          a.to(target).coords,
          b.to(target).coords,
          spaceId + " to " + target,
        );
        assert.equal(a.inGamut(target), b.inGamut(target));
      }
      assert.equal(
        a.toString({ inGamut: false }),
        b.toString({ inGamut: false }),
      );
      for (const method of ["css", "clip"]) {
        const opts = { space: "srgb", method };
        channels(
          a.clone().toGamut(opts).coords,
          b.clone().toGamut(opts).coords,
          spaceId + " " + method,
        );
      }
    }
  for (const spaceId of ["hsl", "hwb", "lch", "oklch"]) {
    for (const hue of ["shorter", "longer", "increasing", "decreasing"]) {
      for (const h of [null, 350, 175, 26]) {
        const mix = (C) => {
          const tone = (v) =>
            new C({
              spaceId,
              coords: spaceId.endsWith("lch") ? [0.4, 0.2, v] : [v, 30, 60],
              alpha: 0.4,
            });
          return tone(h).mix(tone(12), 0.25, { space: spaceId, hue });
        };
        channels(mix(Control).coords, mix(Local).coords, spaceId + " " + hue);
      }
    }
  }
  // A neutral Lab gray can acquire residual chroma around 1e-14 in HSL.
  const neutral = { spaceId: "lab", coords: [45, 0, 0] };
  const control = new Control(neutral).to("hsl"),
    vpm = new Local(neutral).to("hsl");
  assert.ok(Math.abs(control.coords[1]) < 1e-9);
  assert.equal(vpm.coords[0], null);
  assert.equal(vpm.coords[1], 0);
}
const css =
  '@use "sass:list";.theme{color: tone(rgb(42 76 135 / 0.6)); background: tone(color(display-p3 0.85 0.3 0.5)); border-color: tone(oklch(60% .1 76)); outline-color: passthrough(rgb(none 20 10 / none));}';
function options(s) {
  const accent = new s.SassColor({ red: 30, green: 144, blue: 255 });
  return {
    functions: {
      "tone($value)": ([v]) => {
        const rgb = v
          .toSpace("rgb")
          .toGamut({ space: "rgb", method: "local-minde" });
        return rgb.interpolate(accent, { weight: 0.7 }).change({ alpha: 0.5 });
      },
      "passthrough($value)": ([v]) => {
        assert.ok(v.isChannelMissing("red"));
        assert.ok(v.isChannelMissing("alpha"));
        return v;
      },
    },
  };
}
async function run() {
  const group = fixture(__dirname, ["immutable", "colorjs.io"], {
    "colorjs.io": entry("vcolorjs-io"),
  });
  try {
    const Control = require("colorjs.io").default;
    const Local = group.load("colorjs.io").default;
    compare(Control, Local);
    const sass = require("sass-embedded"),
      candidate = group.load("sass-embedded");
    const expected = sass.compileString(css, options(sass)).css;
    assert.match(expected, /border-color:/);
    assert.equal(
      candidate.compileString(css, options(candidate)).css,
      expected,
    );
    assert.equal(
      (await candidate.compileStringAsync(css, options(candidate))).css,
      expected,
    );
    console.log(
      "Color.js 0.7.1 matched 14,400 conversions, 14,400 gamut checks, 1,920 gamut maps, 960 serializations, 64 mixes and both Sass callbacks",
    );
  } finally {
    group.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
