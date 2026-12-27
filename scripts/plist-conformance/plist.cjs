"use strict";
const assert = require("node:assert/strict");
const { consumer, candidate } = require("./fixture.cjs");
const { records, info } = require("./records.cjs");
const subject = candidate("vplist"),
  pinned = consumer("plist"),
  current = consumer("plist-current");
const payload = pinned.build({ Sample: "nested" });
const values = [
  ...records(),
  { Request: "GetValue", Label: "Sample", Key: "Model" },
  { MessageType: "ListDevices", Version: 3 },
  { Data: Buffer.from(payload) },
];
function norm(value) {
  if (value instanceof Uint8Array) return Buffer.from(value);
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(norm);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, norm(v)]),
    );
  return value;
}
let count = 0;
for (const control of [pinned, current]) {
  for (const record of values)
    for (const opts of [
      {},
      { pretty: false },
      { indent: "\t", newline: "\r\n" },
    ]) {
      const xml = control.build(record, { ...opts });
      assert.equal(subject.build(record, { ...opts }), xml);
      assert.deepEqual(subject.parse(xml), norm(control.parse(xml)));
      count++;
    }
}
function debug(lib, xml) {
  const data = lib.parse(xml);
  if (!Object.hasOwn(data, "CAPACITOR_DEBUG")) {
    data.CAPACITOR_DEBUG = "$(CAPACITOR_DEBUG)";
    return lib.build(data);
  }
  return xml;
}
const before = pinned.build(info),
  after = debug(subject, before);
assert.equal(after, debug(pinned, before));
assert.equal(debug(subject, after), after);
const view = Uint8Array.of(98, 1, 2, 88).subarray(1, 3);
assert.deepEqual(Array.from(pinned.parse(pinned.build(view))), [98, 1, 2, 88]);
assert.deepEqual(Array.from(subject.parse(subject.build(view))), [1, 2]);
const big = (1n << 64n) - 1n;
assert.equal(BigInt(pinned.parse(pinned.build(big))), big + 1n);
for (const sample of [
  big,
  -(1n << 63n),
  view,
  Buffer.alloc(0),
  { stamp: new Date(1234) },
  [null, 1],
  { key: "\u2028hello", empty: null },
]) {
  for (const opts of [
    { headless: true, pretty: false },
    { dateMilliseconds: true },
  ]) {
    const xml = current.build(sample, opts);
    assert.equal(subject.build(sample, opts), xml);
    assert.deepEqual(subject.parse(xml), norm(current.parse(xml)));
  }
}
console.log(
  count,
  "XML writes and reads against both plist versions, 14 current comparisons, two legacy differences and debug-key idempotence passed",
);
