"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const { samples, checkMatchers } = require("./margins.cjs");
const ours = require(directory("vstrip-indent") + "/index.cjs");
const legacy = require("strip-indent");
async function verify() {
  const { default: modern, dedent } = await import("strip-current");
  let count = 0;
  for (const text of samples()) {
    const actual = ours(text);
    assert.equal(actual, legacy(text), JSON.stringify(text));
    assert.equal(actual, modern(text), JSON.stringify(text));
    count++;
  }
  let trimmed = 0;
  for (const line of ["\n", "\r\n"])
    for (const leading of ["", " ", " \t", "  "])
      for (const trailing of ["", " ", "\t\t", "  "])
        for (const middle of [
          "   x  ",
          "   y" + line + "     z ",
          " \tお茶",
          "  $$",
          "  a" + line + " " + line + "  b",
        ]) {
          const text = leading + line + middle + line + trailing;
          assert.equal(ours.dedent(text), dedent(text), JSON.stringify(text));
          trimmed++;
        }
  for (const [text, reference, result] of [
    [" \n  ", "  ", ""],
    ["\r  a\r", "\ra\r", "a"],
    ["\u2028  a\u2029", "\u2028a\u2029", "a"],
  ]) {
    assert.equal(dedent(text), reference);
    assert.equal(ours.dedent(text), result);
  }
  checkMatchers("vstrip-indent");
  console.log(
    count,
    "strip cases on both versions,",
    trimmed,
    "dedent comparisons, three boundary fixes and six Jest DOM messages passed.",
  );
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
