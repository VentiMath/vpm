"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  default: mark,
  Highlight,
  inputRegex,
  pasteRegex,
} = require("../index.cjs");
const colorMark = mark.configure({ multicolor: true });
const color = colorMark.config.addAttributes.call(colorMark).color;
const theme = ["green", "blue", "red", "purple", "yellow"].map(
  (n) => "var(--tt-highlight-" + n + ")",
);
const sample = (value, backgroundColor = "") => ({
  getAttribute(key) {
    assert.equal(key, "data-color");
    return value;
  },
  style: { backgroundColor },
});
test("single-color schema omits color and does not share options", async () => {
  assert.equal(mark, Highlight);
  const esm = await import("../index.mjs");
  assert.equal(esm.Highlight, esm.default);
  assert.equal(String(esm.inputRegex), String(inputRegex));
  assert.equal(String(esm.pasteRegex), String(pasteRegex));
  assert.deepEqual(mark.config.addAttributes.call(mark), {});
  assert.equal(mark.options.multicolor, false);
  assert.equal(color.default, null);
  assert.deepEqual(mark.config.renderHTML.call(mark, { HTMLAttributes: {} }), [
    "mark",
    {},
    0,
  ]);
});
test("preserves palette tokens, takes data-color first, and reads inline color as fallback", () => {
  for (const value of [
    ...theme,
    "var(--accent, #abc)",
    "red",
    "#f00",
    "#ff0011",
    "#ff001199",
    "rgb(15, 10, 0)",
    "hsl(120 80% 50% / .5)",
    "oklch(75% .12 120)",
  ]) {
    assert.equal(color.parseHTML(sample(value, "red")), value);
    assert.equal(color.parseHTML(sample(null, value)), value);
    assert.deepEqual(color.renderHTML(Object.freeze({ color: value })), {
      "data-color": value,
      style: "background-color: " + value + "; color: inherit",
    });
  }
  assert.equal(color.parseHTML(sample(null)), "");
  assert.deepEqual(color.renderHTML({ color: null }), {});
});
test("reject additional declarations in JSON and pasted data attributes", () => {
  for (const value of [
    "red;display:none",
    "var(--x);color:transparent",
    "blue !important",
    "red/*",
    "red\n; x:2",
    "url(x)",
    "var(--x, url(y))",
    "var(--x",
    "rgb(1 2 3))",
    "var(--a) var(--b)",
    42,
    {},
    false,
  ]) {
    assert.deepEqual(color.renderHTML({ color: value }), {});
    assert.equal(color.parseHTML(sample(value, "blue")), "blue");
  }
});
test("command attributes, names and negative results reach the editor unchanged", () => {
  const context = mark.extend({ name: "annotation" });
  const api = context.config.addCommands.call(context);
  const attrs = Object.freeze({ color: theme[0] });
  for (const action of ["set", "toggle", "unset"]) {
    const args = [];
    const result = api[action + "Highlight"](attrs)({
      commands: {
        [action + "Mark"](...values) {
          args.push(values);
          return false;
        },
      },
    });
    assert.equal(result, false);
    assert.deepEqual(args, [
      action === "unset" ? ["annotation"] : ["annotation", attrs],
    ]);
  }
  let count = 0;
  const keys = mark.config.addKeyboardShortcuts.call({
    editor: {
      commands: {
        toggleHighlight() {
          count++;
          return true;
        },
      },
    },
  });
  assert.ok(keys["Mod-Shift-h"]());
  assert.equal(count, 1);
});
test("double-equals input and paste keep delimiters out of the content", () => {
  for (const text of ["abc", "α 🖍", " a b "])
    assert.deepEqual(
      [..."before ==X==".replace("X", text).match(inputRegex)],
      [" ==" + text + "==", "==" + text + "==", text],
    );
  for (const v of [
    "====",
    "==   ==",
    "==a=b==",
    "x==a==",
    "==a==.",
    "==unfinished",
    "==" + " ".repeat(120000),
  ])
    assert.equal(inputRegex.test(v), false);
  assert.deepEqual(
    [..."==one== and ==two==!".matchAll(pasteRegex)].map((m) => m[2]),
    ["one", "two"],
  );
});
