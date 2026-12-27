"use strict";
const assert = require("node:assert/strict");
const { candidate } = require("./callers.cjs");
const { fixture, capture, confirmations } = require("./inquirer.cjs");
const original = fixture("@inquirer/confirm").default;
const alternate = candidate("vinquirer-confirm").default;
async function compare() {
  const setup = await confirmations({}, { alternate });
  let extra = 0;
  for (const fallback of [true, false]) {
    for (const [keys, want] of [
      ["Y", true],
      ["yes", true],
      ["nO", false],
      ["N", false],
      ["yesterday", true],
      ["never", false],
      ["?", fallback],
      [" y", fallback],
      ["\t", !fallback],
      ["\t\t", fallback],
      ["n\t", true],
      ["Y\t", false],
      ["x\t", !fallback],
      ["\tn", !fallback],
    ]) {
      for (const width of [12, 80]) {
        async function run(ask) {
          const seen = [];
          const config = {
            message: "Save directory?",
            default: fallback,
            transformer(value) {
              seen.push(value);
              return value ? "store" : "skip";
            },
            theme: {
              prefix: { idle: "?", done: "!" },
              style: {
                answer: (text) => "<" + text + ">",
                defaultAnswer: (text) => "[" + text + "]",
                message: (s, status) => s + " " + status,
              },
            },
          };
          const result = await capture(ask, width, keys, false, config, want);
          assert.deepEqual(seen, [want]);
          return result;
        }
        const expected = await run(original);
        assert.deepEqual(await run(alternate), expected);
        extra++;
      }
    }
  }
  console.log({ setup, extra });
}
compare().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
