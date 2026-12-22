const test = require("node:test"),
  a = require("node:assert/strict"),
  v = require("voutvariant");
test("skip unused arguments and retain assertion type", () => {
  const circular = {};
  circular.self = circular;
  v.invariant(1, "%j", circular);
  a.throws(() => v.invariant(false, "handler %s", 42), {
    name: "Invariant Violation",
    message: "handler 42",
  });
  a.throws(
    () => v.invariant.as(TypeError, false, "setup %s", "worker"),
    TypeError,
  );
});
test("display tokens", () => {
  a.equal(
    v.format("request %s status %d %% %j", "/mock", 201, { ok: true }),
    'request /mock status 201 % {"ok":true}',
  );
  a.equal(v.format("%s"), "%s");
});
