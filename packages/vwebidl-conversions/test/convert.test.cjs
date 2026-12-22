"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const c = require("vwebidl-conversions");
test("both entry points expose the same conversion table", async () => {
  assert.equal((await import("vwebidl-conversions")).default, c);
  assert.equal(Object.keys(c).length, 34);
  const ref = () => {};
  assert.equal(c.object(ref), ref);
  assert.equal(c.any(ref), ref);
  assert.equal(c.undefined(ref), undefined);
  assert.equal(c.boolean(0n), false);
  assert.throws(() => c.object(null), TypeError);
});
test("string families distinguish code units, scalar values and bytes", () => {
  const input = "\ud800\ud83d\ude09\udc00";
  assert.equal(c.DOMString(input), input);
  assert.equal(c.USVString(input), "\ufffd😉\ufffd");
  assert.equal(c.ByteString("é\xff"), "é\xff");
  assert.throws(() => c.ByteString("Ā"), TypeError);
  assert.equal(c.DOMString(null), "null");
  assert.equal(c.DOMString(null, { treatNullAsEmptyString: true }), "");
  assert.equal(c.USVString(undefined), "undefined");
  let n = 0;
  assert.equal(
    c.USVString({
      toString() {
        n++;
        return "a";
      },
    }),
    "a",
  );
  assert.equal(n, 1);
});
test("use caller realm for errors and preserve coercion exceptions", () => {
  const globals = vm.runInNewContext("({TypeError,Number,String})");
  for (const [kind, value] of [
    ["DOMString", Symbol()],
    ["long", 1n],
    ["float", NaN],
    ["ByteString", "π"],
    ["object", 0],
    ["Uint8Array", null],
  ]) {
    assert.throws(
      () => c[kind](value, { globals, context: "Argument 2" }),
      (e) =>
        e instanceof globals.TypeError && /^Argument 2 is /.test(e.message),
    );
  }
  let calls = 0;
  const custom = {
    ...globals,
    String(value) {
      calls++;
      return "converted " + value;
    },
  };
  assert.equal(c.DOMString("name", { globals: custom }), "converted name");
  assert.equal(calls, 1);
  const reason = new Error("fail");
  const bad = {
    [Symbol.toPrimitive]() {
      throw reason;
    },
  };
  for (const fn of [c.DOMString, c.USVString, c.short, c.double])
    assert.throws(
      () => fn(bad),
      (e) => e === reason,
    );
});
test("integers wrap, clamp ties to even, and enforce after truncation", () => {
  assert.equal(c.byte(255.8), -1);
  assert.equal(c.byte(-256), 0);
  assert.equal(c["unsigned long"](-(2 ** 32)), 0);
  assert.equal(c["unsigned long"](-1), 4294967295);
  assert.equal(c["long long"](2 ** 63), -(2 ** 63));
  assert.equal(c.DOMTimeStamp(-1), Number(2n ** 64n - 1n));
  assert.equal(c.short(NaN), 0);
  assert.equal(c.short(-0), 0);
  assert.equal(c.octet(-0.9, { enforceRange: true }), 0);
  assert.equal(c.byte(127.9, { enforceRange: true }), 127);
  assert.throws(
    () => c.byte(128, { clamp: true, enforceRange: true }),
    TypeError,
  );
  assert.throws(() => c.long(Infinity, { enforceRange: true }), TypeError);
  assert.throws(
    () => c["long long"](2 ** 53, { enforceRange: true }),
    TypeError,
  );
  assert.deepEqual(
    [-Infinity, -3.5, -1.5, -0.5, 0.5, 1.5, 2.5, Infinity, NaN].map((v) =>
      c.byte(v, { clamp: true }),
    ),
    [-128, -4, -2, 0, 0, 2, 2, 127, 0],
  );
});
test("floating point checks include finite inputs that overflow float32", () => {
  assert.equal(c.double(-0), -0);
  assert.equal(c.float(0.1), Math.fround(0.1));
  assert.equal(c["unrestricted float"](1e40), Infinity);
  assert.equal(c["unrestricted double"](NaN), NaN);
  assert.throws(() => c.float(1e40), TypeError);
  assert.throws(() => c.double(NaN), TypeError);
});
test("check real view slots across realms and ignore shadow properties", () => {
  const foreign = vm.runInNewContext("new Uint16Array(4)");
  assert.equal(c.Uint16Array(foreign), foreign);
  assert.throws(() => c.Int16Array(foreign), TypeError);
  assert.throws(
    () =>
      c.Uint16Array({
        [Symbol.toStringTag]: "Uint16Array",
        buffer: new ArrayBuffer(1),
      }),
    TypeError,
  );
  const buffer = new SharedArrayBuffer(4);
  const v = new Uint8Array(buffer);
  Object.defineProperty(v, "buffer", { value: new ArrayBuffer(4) });
  assert.throws(() => c.ArrayBufferView(v), TypeError);
  assert.equal(c.Uint8Array(v, { allowShared: true }), v);
  assert.equal(c.SharedArrayBuffer(buffer), buffer);
  assert.throws(() => c.BufferSource(buffer), TypeError);
  assert.equal(c.BufferSource(buffer, { allowShared: true }), buffer);
});
test("resizing, sharing and detachment are independent", () => {
  for (const shared of [false, true]) {
    const C = shared ? SharedArrayBuffer : ArrayBuffer;
    const buffer = new C(4, { maxByteLength: 8 });
    const view = new DataView(buffer);
    assert.throws(() => c.DataView(view, { allowShared: true }), TypeError);
    if (shared)
      assert.throws(
        () => c.DataView(view, { allowResizable: true }),
        TypeError,
      );
    assert.equal(
      c.DataView(view, { allowShared: true, allowResizable: true }),
      view,
    );
  }
  const b = new ArrayBuffer(1),
    v = new Uint8Array(b),
    d = new DataView(b);
  const moved = b.transfer();
  assert.equal(c.ArrayBuffer(moved), moved);
  for (const obj of [b, v, d])
    assert.throws(() => c.BufferSource(obj), TypeError);
});
