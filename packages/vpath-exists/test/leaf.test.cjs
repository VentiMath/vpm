const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vpath-exists");
test("existing, absent and invalid names", async () => {
  for (const [file, expected] of [
    [__filename, true],
    [__dirname, true],
    [__filename + ".not-found", false],
    ["a\0b", false],
  ]) {
    a.equal(v.sync(file), expected);
    a.equal(await v(file), expected);
  }
});
