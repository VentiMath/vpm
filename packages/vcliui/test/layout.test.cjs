"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const create = require("vcliui");
test("ESM and CommonJS share a factory", async () => {
  assert.equal((await import("vcliui")).default, create);
});
test("MSW descriptions and types share a line only when space permits", () => {
  const ui = create({ width: 40 });
  ui.span({ text: "--help", padding: [0, 2, 0, 2], width: 13 }, "Show help");
  ui.div({ text: "[boolean]", padding: [0, 0, 0, 2], align: "right" });
  ui.span(
    { text: "--version", padding: [0, 2, 0, 2], width: 13 },
    "Show version number",
  );
  ui.div({ text: "[boolean]", padding: [0, 0, 0, 2], align: "right" });
  assert.equal(
    ui.toString(),
    "  --help     Show help         [boolean]\n  --version  Show version number\n                               [boolean]",
  );
});
test("frozen input and a later resize keep fluid columns", () => {
  const field = Object.freeze({
    text: "alpha beta gamma",
    padding: Object.freeze([0, 0, 0, 0]),
  });
  const ui = create({ width: 6 });
  ui.div(field);
  assert.equal(ui.toString(), "alpha\nbeta\ngamma");
  ui.width = 50;
  assert.equal(ui.toString(), "alpha beta gamma");
  assert.equal(Object.hasOwn(field, "width"), false);
});
test("wide characters, combining marks and ANSI take visible cells", () => {
  const ui = create({ width: 16 });
  ui.div("\x1b[32m界\x1b[0m", "next");
  ui.div("e\u0301", "after");
  assert.equal(
    ui.toString().normalize(),
    "\x1b[32m界\x1b[0m      next\né       after",
  );
});
test("tabular input and empty rows reset without changing settings", () => {
  const ui = create({ width: 24 });
  ui.div("name\tvalue\nlonger\tsecond");
  ui.div();
  ui.div("End");
  assert.equal(ui.toString(), "name  value\nlongersecond\n\nEnd");
  ui.resetOutput();
  assert.equal(ui.toString(), "");
  assert.equal(ui.width, 24);
  assert.equal(ui.wrap, true);
});
test("nowrap spans and fixed columns", () => {
  const ui = create({ width: 5, wrap: false });
  ui.span("long");
  ui.div("word");
  ui.div({ text: "a", width: 3 }, "b");
  assert.equal(ui.toString(), "longword\na  b");
});
test("centered border with vertical padding", () => {
  const ui = create({ width: 9 });
  ui.div({ text: "X", border: true, align: "center", padding: [1, 0, 1, 0] });
  assert.equal(ui.toString(), "\n.-------.\n|   X   |\n'-------'\n");
});
test("invalid dimensions fail before generating padding", () => {
  assert.throws(() => create({ width: -2 }), RangeError);
  assert.throws(
    () => create().div({ text: "?", padding: [0, -1, 0, 0] }),
    RangeError,
  );
  assert.throws(() => create().div({ text: "?", width: Infinity }), RangeError);
});
