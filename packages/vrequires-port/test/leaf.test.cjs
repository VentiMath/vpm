const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("vrequires-port");
test("scheme syntax and unknown ports", () => {
  for (const scheme of ["https", "https:", "https://"])
    a.equal(v("0443", scheme), false);
  a.ok(v(443, "http"));
  a.equal(v(3020, "file:"), false);
  a.ok(v(80, "constructor"));
  a.ok(!v("", "https:"));
});
