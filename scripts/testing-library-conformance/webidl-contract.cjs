"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const reference = require("webidl-conversions");
const candidate = require(directory("vwebidl-conversions"));
assert.deepEqual(Object.keys(candidate).sort(), Object.keys(reference).sort());
let checks = 0,
  wrappedZeros = 0;
const wraps = {
  byte: 256,
  octet: 256,
  short: 65536,
  "unsigned short": 65536,
  long: 2 ** 32,
  "unsigned long": 2 ** 32,
};
const tested = new Set();
function run(fn, value, options) {
  try {
    return { value: fn(value, options) };
  } catch (e) {
    return { error: e.name, message: e.message };
  }
}
function compare(type, value, options) {
  const got = run(candidate[type], value, options),
    want = run(reference[type], value, options);
  // 8.0.1 can leak negative zero from a JS remainder. Check both signs
  // explicitly only for negative multiples of the modulus after truncation.
  const width = wraps[type];
  if (
    width &&
    !options?.clamp &&
    !options?.enforceRange &&
    typeof value === "number" &&
    Math.trunc(value) <= -width &&
    Math.trunc(value) % width === 0
  ) {
    assert.equal(want.value, -0);
    assert.equal(got.value, 0);
    wrappedZeros++;
  } else {
    assert.deepEqual(got, want, type + " " + JSON.stringify(options));
    if ("value" in want) assert.equal(got.value, want.value);
  }
  tested.add(type);
  ++checks;
}
const values = [
  null,
  undefined,
  0,
  -0,
  true,
  false,
  0n,
  1n,
  "",
  "-0.1",
  " 900 ",
  "0x8",
  "π",
  "𐐀",
  "\ud800",
  Symbol(),
  {},
  [],
  () => {},
  NaN,
  Infinity,
  -Infinity,
  Number.MIN_VALUE,
  Number.MAX_VALUE,
  Number.MIN_SAFE_INTEGER,
  Number.MAX_SAFE_INTEGER,
];
for (const type of Object.keys(reference)) {
  for (const v of values) compare(type, v, { context: "Argument 1" });
}
const numeric = [
  "byte",
  "octet",
  "short",
  "unsigned short",
  "long",
  "unsigned long",
  "long long",
  "unsigned long long",
  "DOMTimeStamp",
];
for (const t of numeric)
  for (const o of [
    {},
    { clamp: true },
    { enforceRange: true },
    { clamp: true, enforceRange: true },
  ]) {
    for (const v of values) compare(t, v, o);
    for (const bits of [7, 8, 15, 16, 31, 32, 53, 63, 64])
      for (const sign of [1, -1])
        for (const delta of [-2, -1, -0.5, -0.1, 0, 0.1, 0.5, 1, 2])
          compare(t, sign * (2 ** bits + delta), o);
    for (let i = -12; i <= 12; i++) compare(t, i / 2, o);
  }
let seed = 7;
for (let i = 0; i < 2048; i++) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  const x = (seed | 0) * 2 ** ((i % 125) - 40);
  for (const k of [
    ...numeric,
    "float",
    "double",
    "unrestricted float",
    "unrestricted double",
  ])
    compare(k, x, {});
}
for (const type of ["DOMString", "USVString", "ByteString"]) {
  compare(type, null, { treatNullAsEmptyString: true });
  for (let i = 0; i < 65536; i += 31)
    compare(type, String.fromCharCode(i, 0xd800, i, 0xdc00, i));
}
const stores = [
  new ArrayBuffer(16),
  new SharedArrayBuffer(16),
  new ArrayBuffer(16, { maxByteLength: 32 }),
  new SharedArrayBuffer(16, { maxByteLength: 32 }),
];
const views = [
  "DataView",
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
];
for (const b of stores) {
  for (const allowResizable of [true, false])
    for (const allowShared of [true, false]) {
      const flags = { allowShared, allowResizable };
      for (const kind of ["ArrayBuffer", "SharedArrayBuffer", "BufferSource"])
        compare(kind, b, flags);
      for (const type of views) {
        const view = new globalThis[type](b);
        for (const k of [type, "ArrayBufferView", "BufferSource"])
          compare(k, view, flags);
      }
    }
}
const dead = new ArrayBuffer(8),
  bytes = new Uint8Array(dead);
dead.transfer();
compare("ArrayBuffer", dead);
compare("BufferSource", bytes);
assert.equal(tested.size, 34);

// Load callers after substituting at their actual CommonJS resolution site.
const seen = new Set();
const modulePath = require.resolve("webidl-conversions");
for (const caller of ["jsdom", "whatwg-url"])
  assert.equal(
    require("node:module")
      .createRequire(require.resolve(caller))
      .resolve("webidl-conversions"),
    modulePath,
  );
require.cache[modulePath].exports = Object.fromEntries(
  Object.entries(candidate).map(([name, fn]) => [
    name,
    (...args) => {
      seen.add(name);
      return fn(...args);
    },
  ]),
);
const { JSDOM } = require("jsdom");
const { URL } = require("whatwg-url");
const url = new URL("https://example.org/a");
url.searchParams.set("bad", "\ud800z");
assert.equal(url.search, "?bad=%EF%BF%BDz");
assert.ok(seen.has("USVString"));
const w = new JSDOM("<input type=checkbox><a>Review</a>").window;
try {
  const box = w.document.querySelector("input");
  box.checked = 1;
  assert.equal(box.checked, true);
  box.setAttribute("data-id", 42);
  assert.equal(box.dataset.id, "42");
  box.size = 2 ** 32 + 17;
  assert.equal(box.size, 17);
  assert.equal(new w.MouseEvent("click", { button: 65535 }).button, -1);
  const detail = { token: 3 };
  assert.equal(new w.CustomEvent("select", { detail }).detail, detail);
  assert.throws(() => box.setAttribute("data-id", Symbol()), w.TypeError);
  const a = w.document.querySelector("a");
  a.href = "https://example.org/\udc00";
  assert.equal(a.pathname, "/%EF%BF%BD");
  assert.equal(new w.Blob([new Uint8Array([1, 2, 3])]).size, 3);
  for (const key of ["DOMString", "boolean", "unsigned long", "short", "any"])
    assert.ok(seen.has(key), key);
} finally {
  w.close();
}
assert.ok(wrappedZeros > 0);
console.log(
  wrappedZeros,
  "explicit signed zero differences in",
  checks,
  "conversions across",
  tested.size,
  "entries checked against 8.0.1 plus jsdom and whatwg-url callers",
);
