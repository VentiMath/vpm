"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const api = require("vbplist-parser");
const { parseBuffer } = api;

// Lay out small, hand-specified object records. This allows tests to
// independently vary physical ordering, reference IDs and the root.
function plist(records, root = 0, order = records.map((_, i) => i)) {
  const parts = [Buffer.from("bplist00")];
  const offsets = Buffer.alloc(records.length * 2);
  let at = 8;
  for (const id of order) {
    const bytes = Buffer.from(records[id], "hex");
    offsets.writeUInt16BE(at, 2 * id);
    parts.push(bytes);
    at += bytes.length;
  }
  const meta = Buffer.alloc(32);
  meta[6] = 2;
  meta[7] = 1;
  meta.writeBigUInt64BE(BigInt(records.length), 8);
  meta.writeBigUInt64BE(BigInt(root), 16);
  meta.writeBigUInt64BE(BigInt(at), 24);
  return Buffer.concat([...parts, offsets, meta]);
}
test("named and default imports decode a nonzero root in an exact byte view", async () => {
  const esm = await import("vbplist-parser");
  assert.equal(esm.default, api);
  assert.equal(esm.parseBuffer, parseBuffer);
  const data = plist(["526964", "d10002", "110100"], 1, [2, 0, 1]);
  const padded = Buffer.concat([Buffer.alloc(7), data, Buffer.alloc(11)]);
  const view = new Uint8Array(
    padded.buffer,
    padded.byteOffset + 7,
    data.length,
  );
  assert.deepEqual(parseBuffer(view), [{ id: 256 }]);
});
test("extended lengths, UTF-16 surrogate pairs, real numbers, dates, UID and binary data", () => {
  const packet = plist([
    "a80102030405060708",
    "62d83ddcf1",
    "4f1010" + "f0".repeat(16),
    "223fc00000",
    "234004000000000000",
    "330000000000000000",
    "81012c",
    "09",
    "00",
  ]);
  const original = Buffer.from(packet);
  const [values] = parseBuffer(packet);
  assert.deepEqual(values, [
    "📱",
    Buffer.alloc(16, 240),
    1.5,
    2.5,
    new Date("2001-01-01T00:00:00Z"),
    new api.UID(300),
    true,
    null,
  ]);
  values[1][0] = 0;
  assert.deepEqual(packet, original);
});
test("safe numbers and wide signed and unsigned values survive a diagnostic JSON write", () => {
  const data = plist([
    "a6010203040506",
    "12ffffffff",
    "130000000100000000",
    "13ffffffffffffffff",
    "138000000000000000",
    "140000000000000000ffffffffffffffff",
    "87ffffffffffffffff",
  ]);
  const result = parseBuffer(data);
  assert.deepEqual(result[0], [
    4294967295,
    4294967296,
    -1,
    -9223372036854775808n,
    18446744073709551615n,
    new api.UID(18446744073709551615n),
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), [
    [
      4294967295,
      4294967296,
      -1,
      "-9223372036854775808",
      "18446744073709551615",
      { UID: "18446744073709551615" },
    ],
  ]);
  assert.equal(typeof result[0][3], "bigint");
  assert.throws(() => JSON.stringify(2n), TypeError);
});
test("dictionary names are data and repeated references yield distinct mutable values", () => {
  const [value] = parseBuffer(
    plist(["d10102", "595f5f70726f746f5f5f", "a20303", "41ee"]),
  );
  assert.equal(Object.getPrototypeOf(value), Object.prototype);
  assert.ok(Object.hasOwn(value, "__proto__"));
  const [a, b] = value["__proto__"];
  assert.notEqual(a, b);
  a[0] = 123;
  assert.equal(b[0], 238);
});
test("reject invalid headers, table offsets, lengths, references and tags", () => {
  const good = plist(["09"]);
  for (let n = 0; n < good.length; n++)
    assert.throws(() => parseBuffer(good.subarray(0, n)), RangeError);
  for (const offset of [
    0,
    8,
    9,
    good.length - 26,
    good.length - 25,
    good.length - 24,
    good.length - 16,
    good.length - 8,
  ]) {
    const bad = Buffer.from(good);
    bad[offset] = 255;
    assert.throws(() => parseBuffer(bad), RangeError);
  }
  for (const records of [
    ["a101"],
    ["a100"],
    ["a101", "a100"],
    ["d10102", "09", "08"],
    ["6700", "55" + "41".repeat(5)],
    ["5f20"],
    ["5f13ffffffffffffffff"],
    ["4f10"],
    ["17"],
    ["2201"],
    ["33"],
    ["51ff"],
    ["a2ff"],
    ["e0"],
  ]) {
    assert.throws(
      () => parseBuffer(plist(records)),
      RangeError,
      records.join(","),
    );
  }
  assert.throws(() => parseBuffer("bplist00"), TypeError);
});
test("limits are local to each call and account for reused containers and data", () => {
  const packet = plist(["a20101", "a20202", "09"]);
  assert.throws(() => parseBuffer(packet, { maxObjectCount: 2 }), /count/);
  assert.throws(
    () => parseBuffer(packet, { maxExpandedObjectCount: 6 }),
    /expansion/,
  );
  assert.deepEqual(parseBuffer(packet, { maxExpandedObjectCount: 7 }), [
    [
      [true, true],
      [true, true],
    ],
  ]);
  const repeated = plist(["a401010101", "4f1040" + "11".repeat(64)]);
  assert.throws(
    () => parseBuffer(repeated, { maxObjectSize: repeated.length }),
    /payload/,
  );
  assert.equal(parseBuffer(repeated)[0].length, 4);
  assert.throws(
    () => parseBuffer(packet, { maxObjectSize: Infinity }),
    RangeError,
  );
});
