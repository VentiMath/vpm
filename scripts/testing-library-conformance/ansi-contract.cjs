"use strict";
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { directory } = require("./caller.cjs");
const fixture = require("./ansi.cjs");
async function check() {
  const installed = directory("vansi-styles");
  const actual = await import(pathToFileURL(installed + "/index.mjs").href);
  const reference = await import("ansi-current");
  const styles = actual.default,
    target = reference.default;
  const old = require("ansi-styles");
  for (const name of [
    "foregroundColorNames",
    "backgroundColorNames",
    "colorNames",
    "modifierNames",
    "underlineColorNames",
  ])
    assert.deepEqual(actual[name], reference[name]);
  assert.deepEqual(Object.keys(styles), Object.keys(target));
  assert.deepEqual([...styles.codes], [...target.codes]);
  for (const item of [old, target])
    for (const key of Object.keys(item))
      assert.deepEqual(styles[key], item[key]);
  for (const group of ["color", "bgColor", "underlineColor"]) {
    const ours = styles[group],
      expected = target[group];
    assert.equal(ours.close, expected.close);
    for (const n of Array.from({ length: 256 }, (_, n) => n)) {
      assert.equal(ours.ansi256(n), expected.ansi256(n));
      assert.equal(styles.ansi256ToAnsi(n), target.ansi256ToAnsi(n));
      assert.equal(
        ours.ansi(styles.ansi256ToAnsi(n)),
        expected.ansi(target.ansi256ToAnsi(n)),
      );
      assert.equal(
        ours.ansi16m(n, 128, 255 - n),
        expected.ansi16m(n, 128, 255 - n),
      );
    }
  }
  const swatch = (r, g, b) => {
    for (const method of ["rgbToAnsi256", "rgbToAnsi"])
      assert.equal(styles[method](r, g, b), target[method](r, g, b));
  };
  for (let i = 0; i < 256; i++) swatch(i, i, i);
  for (let r = 0; r < 256; r += 15)
    for (let g = 0; g < 256; g += 15)
      for (let b = 0; b < 256; b += 15) swatch(r, g, b);
  for (let i = 0; i < 4096; i++) {
    const hex = "#" + i.toString(16).padStart(3, "0");
    for (const value of [hex, hex + "eF0"])
      for (const fn of ["hexToRgb", "hexToAnsi", "hexToAnsi256"])
        assert.deepEqual(styles[fn](value), target[fn](value));
  }
  const installedCaller = fixture(true),
    original = fixture(false);
  try {
    for (const settings of [
      { highlight: true },
      { highlight: false },
      {
        highlight: true,
        theme: {
          tag: "blueBright",
          prop: "cyan",
          value: "bold",
          content: "yellow",
        },
      },
    ]) {
      for (const limit of [97, 7000])
        assert.equal(
          installedCaller.print(settings, limit),
          original.print(settings, limit),
        );
    }
    const message = installedCaller.error();
    assert.match(message, /Back/);
    assert.match(message, /Learners/);
    assert.match(installedCaller.print(), /\x1b\[/);
    assert.equal(message, original.error());
    assert.throws(
      () =>
        installedCaller.print({
          highlight: true,
          theme: { tag: "unavailable" },
        }),
      /unavailable/,
    );
  } finally {
    original.close();
    installedCaller.close();
  }
  console.log(
    "Both palettes, all 256 indices, 6,088 RGB triples, 8,192 hex inputs and actual Testing Library DOM diagnostics agree.",
  );
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
