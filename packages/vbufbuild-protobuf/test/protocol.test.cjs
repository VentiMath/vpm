"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict");
const { create, toBinary, fromBinary } = require("vbufbuild-protobuf");
const {
  fileDesc,
  messageDesc,
  enumDesc,
} = require("vbufbuild-protobuf/codegenv2");
// Hand-assembled descriptor for a recursive test message. Independent of the
// generated Sass file and the runtime writer under test.
const text = (s) => [...Buffer.from(s)];
function block(no, bytes) {
  const n = bytes.length;
  return [no * 8 + 2, ...(n < 128 ? [n] : [128 | (n & 127), n >> 7]), ...bytes];
}
function field(name, no, type, ...extra) {
  return block(2, [
    ...block(1, text(name)),
    24,
    no,
    32,
    no === 5 || no === 6 ? 3 : 1,
    40,
    type,
    ...extra,
  ]);
}
function describe(...fields) {
  const entry = [
    ...block(1, text("Pairs")),
    ...field("key", 1, 9),
    ...field("value", 2, 11, ...block(6, text(".Row"))),
    ...block(7, [56, 1]),
  ];
  const desc = [
    ...block(1, text("Row")),
    ...fields.flat(),
    ...block(3, entry),
    ...block(8, block(1, text("choice"))),
  ];
  return fileDesc(
    Buffer.from([
      ...block(1, text("row.proto")),
      ...block(4, desc),
      ...block(12, text("proto3")),
    ]).toString("base64"),
  );
}
const file = describe(
  field("id", 1, 13),
  field("child", 2, 11, ...block(6, text(".Row"))),
  field("css_text", 3, 9, 72, 0),
  field("size", 4, 1, 72, 0),
  field("labels", 5, 11, ...block(6, text(".Row.Pairs"))),
  field("list", 6, 13),
);
const d = messageDesc(file, 0);
const encode = (x) => toBinary(d, create(d, x)),
  read = (xs) => fromBinary(d, Uint8Array.from(xs));
test("nested message merge and explicit zero-valued choices", () => {
  a.deepEqual(
    [...encode({ id: 150, choice: { case: "cssText", value: "" } })],
    [8, 150, 1, 26, 0],
  );
  const m = read([
    18, 2, 8, 1, 18, 2, 26, 0, 26, 0, 33, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);
  a.equal(m.child.id, 1);
  a.deepEqual(m.child.choice, { case: "cssText", value: "" });
  a.deepEqual(m.choice, { case: "size", value: 0 });
  a.equal(create(d, m), m);
});
test("packed and unpacked lists accept unsigned boundaries", () => {
  const m = read([48, 1, 50, 7, 128, 1, 255, 255, 255, 255, 15]);
  a.deepEqual(m.list, [1, 128, 4294967295]);
  a.deepEqual([...encode(m)], [50, 8, 1, 128, 1, 255, 255, 255, 255, 15]);
  for (const id of [-1, 2 ** 32, 1.5, NaN])
    a.throws(() => encode({ id }), RangeError);
});
test("map keys are data, even when they match prototype properties", () => {
  const labels = Object.fromEntries(
    ["__proto__", "constructor", ""].map((name, i) => [name, { id: i + 1 }]),
  );
  const result = read(encode({ labels })).labels;
  a.equal(result.__proto__.id, 1);
  a.equal(result.constructor.id, 2);
  a.equal(result[""].id, 3);
  a.equal(Object.getPrototypeOf(result), Object.prototype);
});
test("UTF-8 payloads cross prefix boundaries at arbitrary byte offsets", () => {
  for (const n of [0, 1, 127, 128, 16383, 16384, 65535]) {
    const value = "a".repeat(n) + (n === 1 ? "🌱λ" : "");
    const bytes = encode({ child: { choice: { case: "cssText", value } } });
    a.equal(
      fromBinary(d, Uint8Array.from([3, ...bytes]).subarray(1)).child.choice
        .value,
      value,
    );
  }
});
test("unknown scalar, fixed, length-delimited and group fields round trip", () => {
  const b = Uint8Array.of(
    56,
    150,
    1,
    65,
    0,
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    74,
    1,
    9,
    83,
    8,
    9,
    84,
    93,
    1,
    2,
    3,
    4,
  );
  const m = fromBinary(d, b);
  a.equal(m.$unknown.length, 5);
  a.deepEqual(toBinary(d, m), b);
  a.equal(toBinary(d, m, { writeUnknownFields: false }).length, 0);
  a.equal(fromBinary(d, b, { readUnknownFields: false }).$unknown, undefined);
});
test("malformed tags, strings, fixed-size fields and recursion fail explicitly", () => {
  for (const b of [
    [0],
    [8, 255],
    [8, 128, 128, 128, 128, 16],
    [18, 1],
    [26, 1, 255],
    [33, 1],
    [9],
    [83, 92],
    [84],
    [94],
  ])
    a.throws(() => read(b));
  let x = {};
  for (let i = 0; i < 110; i++) x = { child: x };
  a.throws(() => create(d, x), /nesting/);
  let bytes = [];
  for (let i = 0; i < 110; i++) bytes = block(2, bytes);
  a.throws(() => read(bytes), /nesting/);
  a.throws(() => enumDesc(file, 0));
  a.throws(() => messageDesc(file, 0, 0));
  a.throws(() => describe(field("bad", 1, 3)));
});
