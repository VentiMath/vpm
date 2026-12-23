"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const app = require("node:module").createRequire(
  __dirname + "/css-app/package.json",
);
function stack(load, prefix) {
  const lib = load(prefix + "css-color-parser");
  const t = load(prefix + "css-tokenizer"),
    p = load(prefix + "css-parser-algorithms");
  return {
    lib,
    read(css) {
      return lib.color(p.parseComponentValue(t.tokenize({ css })));
    },
  };
}
const v = stack((n) => require(directory(n)), "vcsstools-");
const inputs = [
  "red",
  "transparent",
  "currentcolor",
  "canvastext",
  "#a2f",
  "#ab12",
  "#12345678",
  "rgb(12,20,33)",
  "rgb(20% 0% 50% / 50%)",
  "rgb(12.5 1 0 / var(--a))",
  "rgb(calc(5 + 10) 2 3)",
  "hsl(400deg, 80%, 60%)",
  "hsl(0.5turn 45 120)",
  "hwb(350 65% 45%)",
  "lab(50% 10% -10% / .3)",
  "lch(60% 10% 100grad)",
  "oklab(.5 .23 -.1)",
  "oklch(70% 20% 35)",
  "color(display-p3 .2 0.33 1)",
  "color(xyz 12% .2 .55)",
  "rgb(from red r g b / .5)",
  "hsl(from #567 h s l)",
  "color(from #78a display-p3 r g b)",
  "color-mix(in srgb, red 35%, blue)",
];
inputs.push(
  "NotAColor",
  "currentcolor",
  "transparent",
  "#f000",
  "#f00f00ff",
  "#abcd2",
  "hsl(30, 20%, 0%)",
  "rgb(1, 2 3)",
  "rgb(6, 7, 8, .5)",
  "color(unknown 2 4 5)",
  "rgb(from #9C2 calc(r / 2) g b / .3)",
  "hsl(from rebeccapurple h s l)",
  "rgb(from hsl(120 70% 50%) r g b)",
  "color-mix(in oklch, teal, gold)",
  "rgb(0 0 0 / none)",
  "color(srgb .1 1 0)",
);
for (let i = 0; i < 128; i++) {
  const r = (i * 73) % 256,
    g = (i * 43) % 256,
    b = (i * 101) % 256,
    alpha = i % 101;
  inputs.push(
    "#" + [r, g, b, i].map((x) => x.toString(16).padStart(2, "0")).join(""),
    "rgb(" + r + ", " + g + ", " + b + ")",
    "rgb(" + r + " " + g + " " + b + " / " + alpha + "%)",
    "hsl(" + i * 7 + " " + alpha + "% 45%)",
    "oklch(" + alpha + "% .12 " + i * 4 + ")",
    "color(display-p3 " + r / 256 + " .34 .63)",
    "color-mix(in srgb, #1976d2 " + alpha + "%, white)",
    "rgb(from #345 calc(r + " + i + ") g b / .7)",
  );
}
function near(x, y, label) {
  if (typeof y === "number")
    assert.ok(
      Object.is(x, y) || Math.abs(x - y) < 1e-6,
      label + " " + x + " vs " + y,
    );
  else assert.equal(String(x), String(y));
}
for (const [label, load] of [
  ["app", app],
  ["current", require],
]) {
  const control = stack(load, "@csstools/");
  let serial = 0;
  for (const text of inputs) {
    const x = v.read(text),
      y = control.read(text);
    assert.equal(!!x, !!y, text);
    if (!x) continue;
    assert.equal(x.colorNotation, y.colorNotation, text);
    assert.deepEqual(
      [...x.syntaxFlags].sort(),
      [...y.syntaxFlags].sort(),
      text,
    );
    near(x.alpha, y.alpha, text);
    for (let i = 0; i < 3; i++) near(x.channels[i], y.channels[i], text);
    if (label === "current")
      for (const key of [
        "colorDataFitsRGB_Gamut",
        "colorDataFitsDisplayP3_Gamut",
      ]) {
        assert.equal(v.lib[key](x), control.lib[key](control.read(text)), text);
      }
    if (
      !/from |mix\(|none/.test(text) &&
      ["hex", "rgb", "hsl", "hwb"].includes(x.colorNotation)
    ) {
      assert.equal(
        String(v.lib.serializeRGB(x)),
        String(control.lib.serializeRGB(control.read(text))),
        text,
      );
      serial++;
    }
  }
  console.log(
    label,
    inputs.length,
    "parser cases",
    serial,
    "RGB serializations",
  );
}
require("./css-style-caller.cjs")("color-parser");
