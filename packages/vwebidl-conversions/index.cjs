"use strict";

// Conversion errors belong to the realm that exposes the Web API.
function fail(options, reason) {
  const ErrorClass = options?.globals?.TypeError ?? TypeError;
  throw new ErrorClass((options?.context || "Value") + " is " + reason + ".");
}

const nativeString = String;
function DOMString(value, options) {
  // Keep already-string DOM arguments separate from coercions that can
  // invoke user code. A caller may still supply its own string converter.
  if (typeof value === "string") {
    const realm = options && options.globals;
    if (!realm) return value;
    const stringify = realm.String;
    return stringify === nativeString ? value : stringify(value);
  }
  if (typeof value === "symbol")
    fail(options, "a symbol, which cannot be converted to a string");
  if (value === null && options?.treatNullAsEmptyString) return "";
  const stringify = options?.globals?.String ?? String;
  return stringify(value);
}
function ByteString(value, options) {
  const text = DOMString(value, options);
  if (/[^\x00-\xff]/.test(text)) fail(options, "not a valid ByteString");
  return text;
}
function USVString(value, options) {
  return DOMString(value, options).toWellFormed();
}

function numeric(value, options) {
  if (typeof value === "bigint")
    fail(options, "a BigInt which cannot be converted to a number");
  const convert = options?.globals?.Number ?? Number;
  return convert(value);
}
function double(value, options) {
  const n = numeric(value, options);
  if (!Number.isFinite(n)) fail(options, "not a finite floating-point value");
  return n;
}
function float(value, options) {
  const f = Math.fround(double(value, options));
  if (!Number.isFinite(f))
    fail(
      options,
      "outside the range of a single-precision floating-point value",
    );
  return f;
}

function nearestEven(x) {
  const lo = Math.floor(x);
  const frac = x - lo;
  return frac > 0.5 || (frac === 0.5 && lo % 2 !== 0) ? lo + 1 : lo;
}
function integer(bits, signed) {
  // Enforced and clamped 64-bit results must fit exactly in a JS number.
  const max =
    bits === 64 ? Number.MAX_SAFE_INTEGER : 2 ** (signed ? bits - 1 : bits) - 1;
  const min = !signed ? 0 : bits === 64 ? Number.MIN_SAFE_INTEGER : -max - 1;
  const shift = 32 - bits;
  const narrow = signed ? BigInt.asIntN : BigInt.asUintN;
  return function convert(value, options) {
    const n = numeric(value, options);
    if (options?.enforceRange) {
      if (!Number.isFinite(n)) fail(options, "not a finite number");
      const i = Math.trunc(n);
      if (i < min || i > max)
        fail(
          options,
          "outside the accepted range of " + min + " to " + max + ", inclusive",
        );
      return i || 0;
    }
    if (options?.clamp) {
      if (n <= min) return min;
      if (n >= max) return max;
      return nearestEven(n) || 0;
    }
    // JS shifts already truncate and wrap to 32 bits. Use the low bits
    // and sign extend only for signed IDL arguments.
    if (bits <= 32)
      return signed ? (n << shift) >> shift : (n << shift) >>> shift;
    if (!Number.isFinite(n)) return 0;
    const i = Math.trunc(n);
    if (i >= min && i <= max) return i || 0;
    return Number(narrow(64, BigInt(i)));
  };
}

// Brand checks use internal slots. A view can shadow its buffer and a
// foreign window's typed arrays have distinct constructors.
const getter = (proto, key) => Object.getOwnPropertyDescriptor(proto, key).get;
const arrays = Object.getPrototypeOf(Uint8Array.prototype);
const arrayKind = getter(arrays, Symbol.toStringTag);
const arrayBuffer = getter(arrays, "buffer");
const dataBuffer = getter(DataView.prototype, "buffer");
const detached = getter(ArrayBuffer.prototype, "detached");
const resizable = getter(ArrayBuffer.prototype, "resizable");
const growable =
  typeof SharedArrayBuffer === "function" &&
  getter(SharedArrayBuffer.prototype, "growable");

function checkBuffer(value, options, kind, view) {
  // The resizable and growable flags double as cross-realm brand tests.
  let shared = false,
    flexible;
  try {
    flexible = resizable.call(value);
  } catch {
    try {
      flexible = growable.call(value);
      shared = true;
    } catch {
      flexible = undefined;
    }
  }
  if (kind === "ArrayBuffer" && (flexible === undefined || shared))
    fail(options, "not an ArrayBuffer");
  if (kind === "SharedArrayBuffer" && !shared)
    fail(options, "not a SharedArrayBuffer");
  if (
    flexible === undefined ||
    (shared && kind !== "SharedArrayBuffer" && !options?.allowShared)
  ) {
    if (view)
      fail(options, "a view on a SharedArrayBuffer, which is not allowed");
    fail(
      options,
      options?.allowShared
        ? "not an ArrayBuffer, SharedArrayBuffer, or a view on one"
        : "not an ArrayBuffer or a view on one",
    );
  }
  if (flexible && !options?.allowResizable) {
    const type = shared
      ? "a growable SharedArrayBuffer"
      : "a resizable ArrayBuffer";
    fail(options, view ? "a view on " + type + ", which is not allowed" : type);
  }
  if (!shared && detached.call(value))
    fail(
      options,
      view ? "a view on a detached ArrayBuffer" : "a detached ArrayBuffer",
    );
  return value;
}
function asView(value, options, expected) {
  const isView = ArrayBuffer.isView(value);
  const kind = isView && (arrayKind.call(value) || "DataView");
  if (!isView || (expected && kind !== expected)) {
    if (!expected)
      fail(options, "not a view on an ArrayBuffer or SharedArrayBuffer");
    if (expected === "DataView") fail(options, "not a DataView");
    fail(
      options,
      (expected.startsWith("F") ? "not a " : "not an ") + expected + " object",
    );
  }
  checkBuffer(
    (kind === "DataView" ? dataBuffer : arrayBuffer).call(value),
    options,
    "BufferSource",
    true,
  );
  return value;
}
const api = {
  any: (value) => value,
  undefined: () => undefined,
  boolean: (value) => !!value,
  byte: integer(8, true),
  octet: integer(8, false),
  short: integer(16, true),
  "unsigned short": integer(16, false),
  long: integer(32, true),
  "unsigned long": integer(32, false),
  "long long": integer(64, true),
  "unsigned long long": integer(64, false),
  double,
  "unrestricted double": numeric,
  float,
  "unrestricted float": (value, options) =>
    Math.fround(numeric(value, options)),
  DOMString,
  ByteString,
  USVString,
  object(value, options) {
    if (
      value === null ||
      (typeof value !== "object" && typeof value !== "function")
    )
      fail(options, "not an object");
    return value;
  },
  ArrayBuffer: (v, o) => checkBuffer(v, o, "ArrayBuffer", false),
  SharedArrayBuffer: (v, o) => checkBuffer(v, o, "SharedArrayBuffer", false),
  ArrayBufferView: (v, o) => asView(v, o),
  BufferSource: (v, o) =>
    ArrayBuffer.isView(v)
      ? asView(v, o)
      : checkBuffer(v, o, "BufferSource", false),
};
for (const type of [
  "DataView",
  "Int8Array",
  "Int16Array",
  "Int32Array",
  "Uint8Array",
  "Uint16Array",
  "Uint32Array",
  "Uint8ClampedArray",
  "Float32Array",
  "Float64Array",
]) {
  api[type] = (v, o) => asView(v, o, type);
}
api.DOMTimeStamp = api["unsigned long long"];
module.exports = api;
