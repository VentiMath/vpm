"use strict";
const assert = require("node:assert/strict");
const { bundle } = require("./caller.cjs");
const { JSDOM } = require("jsdom");
function* samples() {
  const pieces = [
    "",
    " ",
    "\t",
    " \t ",
    "No margin",
    " a",
    "   b",
    " \t📝",
    "\t\t$43",
    "\u00a0a",
    "   \ufeff",
    " x\ny",
  ];
  for (const sep of ["\n", "\r\n", "\r", "\u2028", "\u2029"])
    for (const left of pieces)
      for (const right of pieces) {
        yield left + sep + right;
        yield "  " + left + sep + " " + sep + right + sep;
      }
}
function checkMatchers(pkg) {
  const window = new JSDOM(
    '<a href="/apps/contests/usamo/winners/1997">Contest result</a>',
  ).window;
  try {
    const a = window.document.querySelector("a");
    const identity = (s) => s;
    // Standalone utilities, as provided by Jest. Bun's native stringify
    // requires a receiver when used with this version of Jest DOM.
    const context = {
      equals: Object.is,
      utils: {
        matcherHint: identity,
        EXPECTED_COLOR: identity,
        RECEIVED_COLOR: identity,
        stringify: JSON.stringify,
        printExpected: JSON.stringify,
      },
    };
    const run = (useVPM) => {
      const matchers = bundle(
        pkg,
        useVPM,
        "@testing-library/jest-dom/matchers",
      );
      const mismatch = (matcher, ...args) => {
        const result = matcher.call(context, a, ...args);
        assert.equal(result.pass, false);
        return result.message();
      };
      assert.equal(
        matchers.toHaveAttribute.call(context, a, "href", a.href).pass,
        true,
      );
      const messages = [
        mismatch(
          matchers.toHaveAttribute,
          "href",
          "/apps/contests/usamo/winners/1998",
        ),
        mismatch(matchers.toHaveAttribute, "title", "Related person"),
      ];
      for (const text of [
        "  Grade\n    8",
        "    First\r\n  Next",
        "  $&\n   $1",
        "  𝔭₁\n\n  𝔭₂",
      ]) {
        a.textContent = text;
        messages.push(
          mismatch(matchers.toHaveTextContent, "  Expected\n  Text", {
            normalizeWhitespace: false,
          }),
        );
      }
      return messages;
    };
    const output = run(true);
    assert.match(output[0], /1997/);
    assert.match(output[0], /1998/);
    assert.match(output[1], /Related person/);
    assert.match(output[2], /\n  Grade\n    8/);
    assert.deepEqual(output, run(false));
  } finally {
    window.close();
  }
}
module.exports = { samples, checkMatchers };
