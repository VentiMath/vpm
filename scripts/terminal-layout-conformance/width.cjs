"use strict";
const assert = require("node:assert/strict");
const { fixture, confirmations } = require("./inquirer.cjs");
const reference = fixture("cli-width");
const { candidate } = require("./callers.cjs");
const width = candidate("vcli-width");
let compared = 0,
  calls = 0;
const prior = process.env.CLI_WIDTH;
try {
  for (const env of [undefined, "0", "42", "80", "00120", " 70 ", "auto"]) {
    if (env === undefined) delete process.env.CLI_WIDTH;
    else process.env.CLI_WIDTH = env;
    for (const columns of [undefined, 0, 1, 16, 72, 200])
      for (const source of [null, 0, 10, 128])
        for (const legacy of [null, 0, 15, 45])
          for (const fallback of [0, 40, 80]) {
            const output = { columns },
              tty = {};
            if (source !== null) output.getWindowSize = () => [source, 32];
            if (legacy !== null) tty.getWindowSize = () => [12, legacy];
            const opts = { output, tty, defaultWidth: fallback };
            assert.equal(width(opts), reference({ ...opts }));
            compared++;
          }
  }
} finally {
  if (prior === undefined) delete process.env.CLI_WIDTH;
  else process.env.CLI_WIDTH = prior;
}
assert.throws(
  () => reference(Object.freeze({ output: { columns: 48 } })),
  TypeError,
);
assert.equal(width(Object.freeze({ output: { columns: 48 } })), 48);
confirmations({
  "cli-width": (options) => {
    calls++;
    return width(options);
  },
})
  .then((prompts) => {
    assert.ok(calls >= prompts);
    console.log({ compared, prompts, calls });
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
