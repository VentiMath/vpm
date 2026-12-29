"use strict";
const { types } = require("node:util");
const { isGeneratorFunction, isAsyncFunction, isRegExp } = types;
const { Buffer } = require("node:buffer");
const arrayName = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(Uint8Array.prototype),
  Symbol.toStringTag,
).get;
const arrayIterator = Object.getPrototypeOf([].values());
const stringIterator = Object.getPrototypeOf(""[Symbol.iterator]());

// A tag can be a getter on the options themselves. Use intrinsic brand
// checks before routing anything to a specialized shallow-clone handler.
function tagged(value) {
  if (ArrayBuffer.isView(value)) {
    if (types.isDataView(value)) return "dataview";
    if (Buffer.isBuffer(value)) return "buffer";
    return arrayName.call(value).toLowerCase();
  }
  if (types.isMap(value)) return "map";
  if (types.isSet(value)) return "set";
  if (types.isArrayBuffer(value)) return "arraybuffer";
  if (types.isSharedArrayBuffer(value)) return "sharedarraybuffer";
  if (types.isDate(value)) return "date";
  if (types.isNativeError(value)) return "error";
  if (types.isPromise(value)) return "promise";
  if (types.isWeakMap(value)) return "weakmap";
  if (types.isWeakSet(value)) return "weakset";
  if (types.isSymbolObject(value)) return "symbol";
  if (types.isBigIntObject(value)) return "bigint";
  if (types.isNumberObject(value)) return "number";
  if (types.isStringObject(value)) return "string";
  if (types.isBooleanObject(value)) return "boolean";
  if (types.isGeneratorObject(value)) return "generator";
  if (types.isArgumentsObject(value)) return "arguments";
  if (types.isMapIterator(value)) return "mapiterator";
  if (types.isSetIterator(value)) return "setiterator";
  const proto = Object.getPrototypeOf(value);
  if (proto === arrayIterator) return "arrayiterator";
  if (proto === stringIterator) return "stringiterator";
  return "object";
}

function kindOf(value) {
  if (value === null) return "null";
  const type = typeof value;
  if (type === "function")
    return isGeneratorFunction(value) && !isAsyncFunction(value)
      ? "generatorfunction"
      : "function";
  if (type !== "object") return type;
  if (Array.isArray(value)) return "array";
  // Worker ignore patterns are common and may carry custom tags.
  if (isRegExp(value)) return "regexp";
  if (Symbol.toStringTag in value) return tagged(value);

  // Untagged objects use the built-in classification.
  switch (Object.prototype.toString.call(value)) {
    case "[object Date]":
      return "date";
    case "[object Error]":
      return "error";
    case "[object Arguments]":
      return "arguments";
    case "[object Number]":
      return "number";
    case "[object String]":
      return "string";
    case "[object Boolean]":
      return "boolean";
    default:
      return "object";
  }
}
module.exports = kindOf;
