"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const D = require("vdecimal-js");
test("all entry points provide the same value constructor", async () => {
  const mod = await import("vdecimal-js");
  assert.equal(mod.default, D);
  assert.equal(mod.Decimal, D);
  assert.equal(D.Decimal, D);
  const a = new D("1.20");
  assert.equal(new D(a).toString(), "1.2");
  assert.equal(a.minus("0.1").toString(), "1.1");
  assert.equal(a.toNumber(), 1.2);
});
test("integral timers, decimal steps and offsets", () => {
  assert.equal(new D(125).minus(0).modulo(1).isZero(), true);
  assert.equal(new D(120.5).modulo(1).isZero(), false);
  assert.equal(new D(0.3).minus(0.1).modulo(0.1).isZero(), true);
  assert.equal(new D("0.30000000000000001").modulo("0.1").isZero(), false);
  assert.equal(D.add("0.1", "0.2").toNumber(), 0.3);
  assert.equal(D.mul(-3, 0.1).add(0.2).toString(), "-0.1");
  assert.equal(D.mul("0.001", 86400000).toNumber(), 86400);
  assert.equal(new D("9007199254740993").gt(9007199254740992), true);
});
test("align relative to the base and keep both directional ties", () => {
  const a = new D("1.2").minus("0.05");
  assert.equal(a.toNearest("0.1", D.ROUND_UP).add("0.05").toString(), "1.25");
  assert.equal(a.toNearest("0.1", D.ROUND_DOWN).add("0.05").toString(), "1.15");
  const modes = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  assert.deepEqual(
    modes.map((m) => new D(-2.5).toNearest(1, m).toNumber()),
    [-3, -2, -2, -3, -3, -2, -2, -2, -3],
  );
  assert.equal(new D(1).toNearest(-1.5, D.ROUND_CEIL).toNumber(), 0);
  assert.equal(new D(1).toNearest(-1.5, D.ROUND_FLOOR).toNumber(), 1.5);
  assert.equal(new D("1.5").toNearest(-1, D.ROUND_HALF_EVEN).toNumber(), 2);
  assert.equal(
    new D("1.4999999999999999999999999").toNearest().toString(),
    "1",
  );
});
test("exact input and snapping, 20 significant digits for arithmetic", () => {
  const d = new D("1.2345678901234567890123");
  assert.equal(d.toNearest("1e-20", 0).toString(), "1.23456789012345678902");
  assert.equal(d.add(0).toString(), "1.234567890123456789");
  assert.equal(new D("-9.99999999999999999995").mul(1).toString(), "-10");
  assert.equal(new D("1e-309").mul("1e-20").toString(), "1e-329");
  assert.equal(new D(1e21).toString(), "1e+21");
  assert.equal(new D(1e-6).toString(), "0.000001");
  assert.equal(new D(5e-324).toNumber(), Number.MIN_VALUE);
  assert.equal(new D(12345678901234567890n).toString(), "12345678901234567890");
});
test("preserve signed zero, exceptional values and non-ordered comparisons", () => {
  assert.equal(new D("-0").toNumber(), -0);
  assert.equal(new D(-0).toString(), "0");
  assert.equal(new D(-1).toNearest(3, D.ROUND_DOWN).valueOf(), "-0");
  assert.equal(new D(-2).modulo(2).valueOf(), "0");
  assert.equal(new D(1).modulo(0).isZero(), false);
  assert.equal(new D(1).modulo(Infinity).valueOf(), "1");
  assert.equal(D.mul(0, Infinity).toString(), "NaN");
  assert.equal(new D("NaN").lt(1), false);
  assert.equal(new D(-Infinity).neg().gt(1), true);
});
test("malformed and excessive inputs fail before exponent expansion", () => {
  for (const value of ["", " 1", "1e", ".", "2.3.4", null, undefined, {}, true])
    assert.throws(() => new D(value), TypeError);
  for (const value of ["0e1000000000", "1e-4097", "9".repeat(4097)])
    assert.throws(() => new D(value), RangeError);
  assert.throws(() => new D(2).toNearest(1, 9), RangeError);
});
