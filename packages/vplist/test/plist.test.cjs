"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { build, parse } = require("vplist");
const read = (body) => parse("<plist>" + body + "</plist>");
test("ESM and CommonJS, binary input, XML whitespace and dictionary names", async () => {
  const api = await import("vplist");
  assert.equal(api.default.build, build);
  assert.equal(api.parse, parse);
  const xml = build({
    A: "©\r\n😅",
    b: ["a&b", true, false],
    empty: {},
    names: "x\u2028y",
  });
  assert.deepEqual(parse(Buffer.from(xml)), {
    A: "©\r\n😅",
    b: ["a&b", true, false],
    empty: {},
    names: "x\u2028y",
  });
  const value = read(
    "<dict><key>__proto__</key><string>value</string><key>constructor</key><true/></dict>",
  );
  assert.equal(Object.getPrototypeOf(value), Object.prototype);
  assert.ok(Object.hasOwn(value, "__proto__"));
  assert.equal(value.__proto__, "value");
  assert.equal(value.constructor, true);
  assert.deepEqual(parse(build(value)), value);
  assert.equal(
    read("<string> a<!--x--><![CDATA[<x>]]>&amp; </string>"),
    " a<x>& ",
  );
});
test("device data uses the exact byte window, including empty buffers", () => {
  const bytes = Uint8Array.of(12, 1, 2, 3, 4, 99);
  const xml = build([bytes.subarray(1, 5), Buffer.alloc(0)], {
    headless: true,
    pretty: false,
  });
  assert.equal(
    xml,
    '<plist version="1.0"><array><data>AQIDBA==</data><data></data></array></plist>',
  );
  assert.deepEqual(parse(xml), [Buffer.from([1, 2, 3, 4]), Buffer.alloc(0)]);
  const body = build({ name: "demo" });
  const payload = parse(build({ data: Buffer.from(body) })).data;
  assert.deepEqual(parse(payload.toString()), { name: "demo" });
  assert.equal(read("<data>Y\n W J j</data>").toString(), "abc");
});
test("retain 64-bit integers and respect opt-out", () => {
  const values = [
    0,
    1.5,
    -(1n << 63n),
    (1n << 64n) - 1n,
    Number.MAX_SAFE_INTEGER,
  ];
  assert.deepEqual(parse(build(values)), values);
  assert.equal(read("<integer>0xFF</integer>"), 255);
  assert.equal(parse(build(values[2]), { bigint: false }), Number(values[2]));
  assert.throws(() => build(1n << 64n), RangeError);
  assert.throws(
    () => read("<integer>-9223372036854775809</integer>"),
    RangeError,
  );
});
test("date formatting, omission and caller-owned options", () => {
  const stamp = new Date("2026-09-02T11:00:00.456Z"),
    opts = Object.freeze({ dateMilliseconds: true });
  assert.deepEqual(
    parse(build({ stamp, absent: null, missing: undefined }, opts)),
    { stamp },
  );
  assert.equal(parse(build(stamp)).getTime(), stamp.getTime() - 456);
  assert.equal(parse(build("a\0b", { invalidCharReplacement: "?" })), "a?b");
});
test("malformed input cannot return a partially decoded value", () => {
  for (const value of [
    "<array><key>bad</key></array>",
    "<integer>1.25</integer>",
    "<string><true/></string>",
    "<date>2023-02-29T00:00:00Z</date>",
    "<dict><key>key</key></dict>",
    "<true/>bad",
    "<true/><false/>",
    "<binary/>",
    "<real>4x</real>",
    "<data>AB=1</data>",
    "<data>bad!</data>",
    "<array>",
    "<true>no</true>",
  ])
    assert.throws(() => read(value));
  assert.throws(() => parse("<array/>"));
  assert.throws(() => parse(Uint8Array.of(255)));
  assert.throws(() => build(new Map()));
});
test("deep structures, shared objects and cycles", () => {
  const item = { nested: [1, true] };
  assert.deepEqual(parse(build([item, item])), [item, item]);
  const array = [];
  array.push(array);
  assert.throws(() => build(array), /Circular/);
  let value = "end";
  for (let i = 0; i < 5000; i++) value = [value];
  let decoded = parse(build(value, { pretty: false }));
  for (let i = 0; i < 5000; i++) decoded = decoded[0];
  assert.equal(decoded, "end");
});
