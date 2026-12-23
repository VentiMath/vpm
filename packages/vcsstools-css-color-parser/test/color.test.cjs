"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { tokenize } = require("vcsstools-css-tokenizer");
const { parseComponentValue } = require("vcsstools-css-parser-algorithms");
const parser = require("vcsstools-css-color-parser");
const node = (css) => parseComponentValue(tokenize({ css }));
const parse = (css) => parser.color(node(css));
test("DOM chip colors, transparent and alpha syntax", async () => {
  const esm = await import("vcsstools-css-color-parser");
  assert.equal(esm.color, parser.color);
  assert.equal(parser.computedValue(parse("#1976d2")), "rgb(25, 118, 210)");
  assert.deepEqual(parse("transparent").channels, [0, 0, 0]);
  assert.equal(parse("#1234").alpha, 4 / 15);
  assert.equal(parse("rgb(20% 0% 50% / 50%)").alpha, 0.5);
  assert.equal(
    String(parse("hsl(30 50% 20% / var(--fade))").alpha),
    "var(--fade)",
  );
  assert.equal(parse("hwb(-.5turn 30% 20%)").channels[0], 180);
});
test("formatters leave input components and channel numbers untouched", () => {
  const source = node("oklab(calc(.1 + .4) .12 -.05)");
  const before = String(source),
    color = Object.freeze(parser.color(source));
  Object.freeze(color.channels);
  assert.equal(parser.computedValue(color), "oklab(0.5 0.12 -0.05)");
  for (const fn of [
    "serializeRGB",
    "serializeOKLCH",
    "serializeHSL",
    "serializeP3",
  ])
    assert.equal(parser[fn](color).type, "function");
  assert.equal(String(source), before);
  assert.deepEqual(color.channels, [0.5, 0.12, -0.05]);
  const gray = parse("hsl(180 0% 50%)");
  assert.doesNotMatch(String(parser.serializeOKLCH(gray)), /NaN/);
});
test("relative channel arithmetic and alpha inheritance", () => {
  const x = parse("rgb(from #80402080 calc(r / 2) g b)");
  assert.equal(String(parser.serializeRGB(x)), "rgba(64, 64, 32, 0.502)");
  assert.equal(x.alpha, 128 / 255);
  assert.equal(parse("hsl(from blue calc(h + 120) s l)").channels[0], 0);
  assert.equal(parse("rgb(from red g r b / calc(alpha / 2))").alpha, 0.5);
});
test("premultiplied mixing, hue paths and weights", () => {
  const v = parse("color-mix(in srgb, transparent 20%, blue 20%)");
  assert.deepEqual(v.channels, [0, 0, 1]);
  assert.equal(v.alpha, 0.2);
  assert.equal(
    parse("color-mix(in hsl, hsl(320 90% 50%), hsl(40 90% 50%))").channels[0],
    0,
  );
  assert.equal(
    parse("color-mix(in hsl longer hue, hsl(320 90% 50%), hsl(40 90% 50%))")
      .channels[0],
    180,
  );
  assert.equal(
    String(parser.serializeRGB(parse("contrast-color(#111)"))),
    "rgb(255, 255, 255)",
  );
});
test("wide gamut, clipping and powerless channels", () => {
  const v = parse("color(display-p3 1 0 0)");
  assert.equal(parser.colorDataFitsRGB_Gamut(v), false);
  assert.equal(parser.colorDataFitsDisplayP3_Gamut(v), true);
  assert.equal(String(parser.serializeRGB(v)), "rgb(255, 52, 40)");
  assert.equal(String(parser.serializeRGB(v, false)), "rgb(255, 0, 0)");
  assert.equal(
    String(parser.serializeRGB(parse("oklch(0 .24 44)"))),
    "rgb(0, 0, 0)",
  );
});
test("rejects malformed, context-dependent and excessively nested input", () => {
  for (const css of [
    "currentColor",
    "inherit",
    "__proto__",
    "#ab",
    "rgb(,2,3)",
    "rgb(1,2 3)",
    "rgb(1,10%,3)",
    "hsl(3px 5% 4%)",
    "rgb(1 2 3 /)",
    "var(--test)",
    "color(unknown 0 0 0)",
    "color-mix(in srgb, red 0%, blue 0%)",
    "rgb(from ".repeat(75) + "red" + " r g b)".repeat(75),
  ])
    assert.equal(parse(css), false, css);
});
