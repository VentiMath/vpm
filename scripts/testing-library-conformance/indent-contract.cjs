"use strict";
const assert = require("node:assert/strict");
const { directory, bundle } = require("./caller.cjs");
const ours = require(directory("vindent-string") + "/index.cjs");
const legacy = require("indent-string");
async function main() {
  const { default: current } = await import("indent-current");
  const pieces = [
    "",
    "  ",
    "\t",
    "abc",
    " $43.00",
    "\u00a0",
    "💬",
    "a\nb",
    "\\frac{3}{4}",
  ];
  let total = 0;
  for (const left of pieces)
    for (const right of pieces)
      for (const sep of ["\n", "\r\n", "\r", "\u2028", "\u2029"]) {
        const text = left + sep + right + sep;
        for (const count of [0, 1, 2, 4])
          for (const indent of [" ", "  ", "> ", "\t", "💡"])
            for (const includeEmptyLines of [false, true]) {
              const args = [text, count, { indent, includeEmptyLines }];
              const result = ours(...args);
              assert.equal(result, current(...args));
              if (!includeEmptyLines || sep !== "\r\n")
                assert.equal(result, legacy(...args));
              total++;
            }
      }
  for (const control of [legacy, current]) {
    assert.equal(control("a\nb", 1, { indent: "$&" }), "a\nb");
    assert.equal(control("a\nb", 1, { indent: "$`" }), "a\na\nb");
  }
  assert.equal(ours("a\nb", 1, { indent: "$&" }), "$&a\n$&b");
  assert.equal(legacy("A\r\nB", 1, { includeEmptyLines: true }), " A\r \n B");
  assert.equal(ours("A\r\nB", 1, { includeEmptyLines: true }), " A\r\n B");
  const { JSDOM } = require("jsdom");
  const doc = new JSDOM("<output></output>");
  try {
    const output = doc.window.document.querySelector("output");
    const echo = (x) => x;
    const context = {
      utils: {
        matcherHint: echo,
        EXPECTED_COLOR: echo,
        RECEIVED_COLOR: echo,
        stringify: JSON.stringify,
      },
    };
    const run = (vpm) => {
      const { toHaveTextContent } = bundle(
        "vindent-string",
        vpm,
        "@testing-library/jest-dom/matchers",
      );
      return [
        " A\n B",
        "  Missing\n\n   line\r\n",
        "  $&\n  x",
        "× 10⁵",
        "入力",
      ].map((s) => {
        output.textContent = s;
        const result = toHaveTextContent.call(
          context,
          output,
          "    Score\n    Expected",
          { normalizeWhitespace: false },
        );
        assert.equal(result.pass, false);
        return result.message();
      });
    };
    const messages = run(true);
    assert.match(messages[0], /\n  A\n  B/);
    assert.deepEqual(messages, run(false));
  } finally {
    doc.window.close();
  }
  console.log(
    total,
    "indent comparisons, legacy CRLF and dollar differences, five unchanged Jest DOM failure messages verified",
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
