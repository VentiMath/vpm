const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vhas-flag");
test("short and long flags are exact", () => {
  a.ok(v("c", ["-c"]));
  a.ok(!v("c", ["--c"]));
  a.ok(v("--color=256", ["--color=256"]));
  a.equal(v("color", ["--color=256"]), false);
});
test("terminator overrides later matches", () => {
  a.ok(!v("color", ["node", "--", "--color"]));
  a.ok(v("color", ["--color", "--", "--color"]));
  a.ok(!v("--", ["--"]));
});
