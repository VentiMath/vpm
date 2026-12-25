"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const width = require("vcli-width");
test("require and import share the function", async () => {
  assert.equal((await import("vcli-width")).default, width);
  assert.ok(Number.isSafeInteger(width()));
});
test("stream and module window sizes have opposite dimension order", () => {
  const output = {
    columns: 16,
    getWindowSize() {
      return [this.columns * 2, 6];
    },
  };
  const tty = { getWindowSize: () => [9, 120] };
  assert.equal(width({ output, tty }), 32);
  assert.equal(width({ output: { columns: 5 }, tty }), 120);
  assert.equal(width({ output: { columns: 5 }, tty: {} }), 5);
  assert.equal(
    width({ output: { getWindowSize: () => [0, 6] }, tty, defaultWidth: 80 }),
    80,
  );
});
test("observe resizes on a reused, frozen options object", () => {
  const output = { columns: 29 };
  const options = Object.freeze({ output, defaultWidth: 80 });
  assert.equal(width(options), 29);
  output.columns = 91;
  assert.equal(width(options), 91);
  assert.deepEqual(Object.keys(options), ["output", "defaultWidth"]);
});
test("environment fallback requires a complete usable width", () => {
  const previous = process.env.CLI_WIDTH;
  try {
    const options = { defaultWidth: 80, output: {}, tty: {} };
    for (const bad of ["-3", "0", "24px", "1e2", "9007199254740992", "4.5"]) {
      process.env.CLI_WIDTH = bad;
      assert.equal(width(options), 80);
    }
    process.env.CLI_WIDTH = "0032";
    assert.equal(width(options), 32);
    assert.equal(width({ ...options, output: { columns: 9 } }), 9);
    delete process.env.CLI_WIDTH;
    for (const bad of [NaN, Infinity, -10, 3.5])
      assert.equal(
        width({ output: { columns: bad }, tty: {}, defaultWidth: bad }),
        0,
      );
  } finally {
    if (previous === undefined) delete process.env.CLI_WIDTH;
    else process.env.CLI_WIDTH = previous;
  }
});
test("a closed terminal falls back, other errors remain visible", () => {
  for (const code of ["ENOTTY", "EIO", "EBADF"]) {
    const output = {
      getWindowSize() {
        throw Object.assign(new Error("closed"), { code });
      },
    };
    assert.equal(width({ output, defaultWidth: 61 }), 61);
  }
  assert.throws(
    () =>
      width({
        tty: {},
        output: {
          getWindowSize() {
            throw new Error("broken");
          },
        },
      }),
    /broken/,
  );
});
