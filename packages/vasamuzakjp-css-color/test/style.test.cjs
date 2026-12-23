"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  resolve,
  utils,
  convert,
  resolveGradient,
} = require("vasamuzakjp-css-color");
const spec = { format: "specifiedValue" };
test("hex and named declarations, foreground and background", async () => {
  const esm = await import("vasamuzakjp-css-color");
  assert.equal(esm.resolve, resolve);
  assert.equal(resolve("#1976d2", spec), "rgb(25, 118, 210)");
  assert.equal(resolve("#00ff88", spec), "rgb(0, 255, 136)");
  assert.equal(resolve("#888", spec), "rgb(136, 136, 136)");
  assert.equal(resolve("White", spec), "white");
  assert.equal(resolve("white"), "rgb(255, 255, 255)");
  assert.equal(resolve("#527f8080"), "rgba(82, 127, 128, 0.5)");
  assert.equal(convert.colorToHex("#abcd", { alpha: true }), "#aabbccdd");
  for (let i = 0; i < 256; i++) {
    const css = "#1976d2" + convert.numberToHex(i);
    const back = convert.colorToHex(resolve(css), { alpha: true });
    assert.equal(back, i === 255 ? "#1976d2" : css);
  }
});
test("cached strings never leak a document palette or a color scheme", () => {
  const s = "color-mix(in srgb, currentColor 8%, transparent)";
  assert.equal(
    resolve(s, spec),
    "color-mix(in srgb, currentcolor 8%, transparent)",
  );
  assert.equal(resolve(s, { currentColor: "red" }), "color(srgb 1 0 0 / 0.08)");
  assert.equal(
    resolve(s, { currentColor: "blue" }),
    "color(srgb 0 0 1 / 0.08)",
  );
  const settings = { customProperty: { "--Accent": "red" } };
  assert.equal(resolve("var(--Accent)", settings), "rgb(255, 0, 0)");
  settings.customProperty["--Accent"] = "blue";
  assert.equal(resolve("var(--Accent)", settings), "rgb(0, 0, 255)");
  assert.equal(
    resolve("light-dark(red, blue)", { colorScheme: "dark" }),
    "rgb(0, 0, 255)",
  );
  assert.equal(resolve("light-dark(red, blue)"), "rgb(255, 0, 0)");
});
test("relative and modern spaces", () => {
  assert.equal(resolve("rgb(from red calc(r / 2) g b)"), "color(srgb 0.5 0 0)");
  assert.equal(resolve("oklch(70% 20% 35)", spec), "oklch(0.7 0.08 35)");
  assert.equal(
    resolve("color(display-p3 .2 .3 .4)"),
    "color(display-p3 0.2 0.3 0.4)",
  );
  assert.equal(
    resolve("hsl(from #567 h s l)", spec),
    "hsl(from rgb(85, 102, 119) h s l)",
  );
  assert.deepEqual(convert.colorToRgb("hsl(215 40% 30%)"), [46, 71, 107, 1]);
  assert.equal(convert.colorToHex("bad"), null);
});
test("computed variables fall back through nested functions and stop on cycles", () => {
  const customProperty = { "--x": "var(--y)", "--y": "var(--x)" };
  assert.equal(
    utils.cssVar("var(--x, var(--other, #abc))", { customProperty }),
    "#abc",
  );
  assert.equal(utils.cssVar("var(--x)", { customProperty }), "");
  assert.deepEqual(utils.extractDashedIdent("var(--a, var(--b)) var(--a)"), [
    "--a",
    "--b",
  ]);
  assert.equal(utils.cssCalc("calc(1in + 2px)", spec), "calc(98px)");
  assert.equal(
    utils.cssCalc("calc(2 * var(--step))", {
      customProperty: { "--step": "1rem" },
      dimension: { rem: 16 },
    }),
    "32px",
  );
  assert.equal(utils.resolveLengthInPixels(12, "pt"), 16);
  assert.equal(utils.cssCalc("calc(100% - 2rem)", spec), "calc(100% - 2rem)");
});
test("gradients, positions and top-level shorthand boundaries", () => {
  assert.equal(utils.resolveGradient, resolveGradient);
  assert.equal(
    resolveGradient("linear-gradient(90deg, #fff 10%, transparent)", spec),
    "linear-gradient(90deg, rgb(255, 255, 255) 10%, transparent)",
  );
  assert.equal(resolveGradient("linear-gradient(red)", spec), "");
  assert.equal(resolveGradient("linear-gradient(red, nonsense)", spec), "");
  assert.equal(utils.isGradient("radial-gradient(circle, red, blue)"), true);
  assert.deepEqual(utils.splitValue("1px solid rgb(0 0 20 / 40%)"), [
    "1px",
    "solid",
    "rgb(0 0 20 / 40%)",
  ]);
  assert.deepEqual(
    utils.splitValue('url("a, b"), linear-gradient(red, blue)', {
      delimiter: ",",
    }),
    ['url("a, b")', "linear-gradient(red, blue)"],
  );
});
test("invalid input does not replace an existing declaration", () => {
  for (const s of [
    "invalid",
    "rgb(0,0,0",
    "rgb(1 2 3) red",
    "#12",
    "__proto__",
    "rgb(1,2 3)",
    "color(unknown 1 0 0)",
  ])
    assert.equal(resolve(s, spec), "", s);
  assert.equal(utils.isColor(null), false);
});

test("specified layout math keeps the sign of each unresolved subtraction", () => {
  assert.equal(
    utils.cssCalc("calc(2vh - 1em - 1px)", spec),
    "calc(2vh - 1em - 1px)",
  );
  assert.equal(utils.cssCalc("calc(100% / 3)", spec), "calc(33.3333%)");
  assert.equal(
    utils.cssCalc("calc((90vh - 10rem) * 16 / 9)", spec),
    "calc(1.7777777777777777 * (90vh - 10rem))",
  );
});

test("a caller can edit a shorthand without changing the next read", () => {
  const input = "1px solid #333";
  const fields = utils.splitValue(input);
  fields.splice(1, 2, "dotted");
  assert.deepEqual(utils.splitValue(input), ["1px", "solid", "#333"]);
  assert.deepEqual(utils.splitValue(input, { delimiter: "," }), [input]);
  const expr = "calc(1rem + 4px)";
  for (const rem of [16, 22, 16])
    assert.equal(utils.cssCalc(expr, { dimension: { rem } }), rem + 4 + "px");
  assert.equal(utils.cssCalc(expr), "calc(1rem + 4px)");
});
