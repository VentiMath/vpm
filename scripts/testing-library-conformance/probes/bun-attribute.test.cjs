"use strict";
const { expect, test } = require("bun:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const { bundle } = require("../caller.cjs");

// This is a caller probe only. Neither the app nor the installed packages
// are patched. Run the native utilities first, then preserve their receiver.
test("Jest DOM link failures before and after the redent replacement", () => {
  const window = new JSDOM('<a href="/results/1997">Contest</a>').window;
  try {
    const link = window.document.querySelector("a");
    function capture(useVpm) {
      const { toHaveAttribute } = bundle(
        "vredent",
        useVpm,
        "@testing-library/jest-dom/matchers",
      );
      expect.extend({
        checkLink: toHaveAttribute,
        boundLink(element, name, wanted) {
          const u = this.utils;
          const utils = {};
          for (const key of [
            "stringify",
            "printExpected",
            "matcherHint",
            "EXPECTED_COLOR",
            "RECEIVED_COLOR",
          ])
            utils[key] = u[key].bind(u);
          return toHaveAttribute.call(
            { isNot: this.isNot, equals: this.equals.bind(this), utils },
            element,
            name,
            wanted,
          );
        },
      });
      const messages = [];
      for (const matcher of ["checkLink", "boundLink"]) {
        expect(link)[matcher]("href", "/results/1997");
        for (const [name, value] of [
          ["href", "/results/1998"],
          ["title", "Related person"],
        ]) {
          let captured;
          try {
            expect(link)[matcher](name, value);
          } catch (error) {
            captured = error.message;
          }
          assert.ok(captured, "a mismatch must fail");
          messages.push(captured);
        }
      }
      return messages;
    }
    const reference = capture(false);
    const actual = capture(true);
    assert.deepEqual(actual, reference);
    assert.match(actual[2], /1997/);
    assert.match(actual[2], /1998/);
    assert.match(actual[3], /Related person/);
    console.log(
      actual[0].includes("ExpectMatcherUtils")
        ? "Unbound Bun formatter failed before redent on both paths."
        : "Native Bun diagnostics agree.",
    );
  } finally {
    window.close();
  }
});
