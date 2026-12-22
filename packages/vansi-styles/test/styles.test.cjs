"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const styles = require("vansi-styles");

test("a pretty-format theme sees only the flat style pairs", async () => {
  const {
    default: s,
    modifierNames,
    foregroundColorNames,
    backgroundColorNames,
    underlineColorNames,
    colorNames,
  } = await import("vansi-styles");
  assert.equal(s, styles);
  assert.deepEqual(colorNames, [
    ...foregroundColorNames,
    ...backgroundColorNames,
  ]);
  assert.deepEqual(Object.keys(s), [
    ...modifierNames,
    ...colorNames,
    ...underlineColorNames,
  ]);
  assert.equal(Object.keys(s).length, 67);
  for (const key of Object.keys(s))
    for (const token of ["open", "close"])
      assert.match(s[key][token], /^\x1b\[[0-9;:]+m$/);
  assert.equal(styles.dim.close, styles.bold.close);
  assert.equal(styles.underlineDashed.open, "\x1b[4:5m");
  assert.equal(styles.bgColor.bgCyanBright.close, "\x1b[49m");
  assert.equal(styles.gray.open, styles.grey.open);
  assert.equal(styles.codes.get(58), 59);
});
test("palette boundary points and conversion paths", () => {
  assert.deepEqual(styles.hexToRgb("#7cf"), [119, 204, 255]);
  assert.equal(styles.hexToAnsi("ff0000"), 91);
  assert.equal(styles.rgbToAnsi256(128, 128, 128), 244);
  assert.equal(styles.rgbToAnsi256(0, 255, 255), 51);
  assert.equal(styles.bgColor.ansi16m(5, 0, 255), "\x1b[48;2;5;0;255m");
  assert.equal(styles.underlineColor.ansi(94), "\x1b[58;5;12m");
  for (let i = 0; i < 16; i++)
    assert.equal(
      styles.underlineColor.ansi256(i),
      styles.underlineColor.ansi(styles.ansi256ToAnsi(i)),
    );
});
test("dynamic colors refuse invalid channels before producing a sequence", () => {
  for (const value of [-1, 0.1, 256, Infinity, NaN, "12", null]) {
    assert.throws(() => styles.bgColor.ansi256(value), RangeError);
    assert.throws(() => styles.color.ansi16m(255, value, 1), RangeError);
    assert.throws(() => styles.ansi256ToAnsi(value), RangeError);
  }
  assert.throws(() => styles.underlineColor.ansi(39), RangeError);
});
