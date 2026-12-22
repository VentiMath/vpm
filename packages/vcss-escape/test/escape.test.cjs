"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const before = globalThis.CSS;
const previous = before?.escape;
const escape = require("vcss-escape/pure");
test("standalone, installed and module entries share the function", async () => {
  assert.equal(globalThis.CSS, before);
  assert.equal(globalThis.CSS?.escape, previous);
  assert.equal((await import("vcss-escape/pure")).default, escape);
  assert.equal(require("vcss-escape"), escape);
  assert.equal((await import("vcss-escape")).default, escape);
  assert.equal(globalThis.CSS.escape, previous || escape);
});
test("digits and hyphens depend on position", () => {
  for (const [input, result] of [
    ["", ""],
    ["-", "\\-"],
    ["-0a", "-\\30 a"],
    ["7b", "\\37 b"],
    ["1-2", "\\31 -2"],
    ["--2", "--2"],
    ["a-3", "a-3"],
    ["__", "__"],
  ])
    assert.equal(escape(input), result);
});
test("controls, null, punctuation and UTF-16", () => {
  assert.equal(escape("\0Q\u001F\u007F"), "\uFFFDQ\\1f \\7f ");
  assert.equal(escape('🧮 [a]:"b"\\'), '🧮\\ \\[a\\]\\:\\"b\\"\\\\');
  assert.equal(escape("\uD800 ❤\uDC00"), "\uD800\\ ❤\uDC00");
  assert.equal(escape("x\r\ny"), "x\\d \\a y");
  assert.equal(escape("x".repeat(65536) + "?"), "x".repeat(65536) + "\\?");
});
test("argument conversion happens once before escaping", () => {
  assert.throws(() => escape(), TypeError);
  assert.equal(escape(undefined), "undefined");
  assert.equal(escape(21), "\\32 1");
  let calls = 0;
  assert.equal(
    escape({
      toString() {
        calls++;
        return "Team 1";
      },
    }),
    "Team\\ 1",
  );
  assert.equal(calls, 1);
});
