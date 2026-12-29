"use strict";
const isObject = require("visobject");
const { isProxy } = require("node:util").types;
const functionText = Function.prototype.toString;
const objectSource = functionText.call(Object);

// clone-deep constructs its destination with new source.constructor(). A
// method named isPrototypeOf on that constructor's prototype proves nothing
// about which code would run. Resolve data properties without invoking getters.
function isPlainObject(value) {
  if (isProxy(value) || !isObject(value)) return false;

  // Exclude arrays, dates, expressions and other non-records before
  // looking for a constructor. Never read a user-defined string tag.
  if (
    Symbol.toStringTag in value ||
    Object.prototype.toString.call(value) !== "[object Object]"
  )
    return false;

  let owner = value;
  while (!Object.hasOwn(owner, "constructor")) {
    owner = Object.getPrototypeOf(owner);
    if (owner === Object.prototype) break;
    if (owner === null || isProxy(owner)) return false;
  }
  // With ordinary intrinsics, unshadowed local records all share Object.
  if (owner === Object.prototype) return true;

  const property = Object.getOwnPropertyDescriptor(owner, "constructor");
  if (!Object.hasOwn(property, "value")) return false;
  const ctor = property.value;
  if (ctor === Object) return true;
  // A different realm supplies its own intrinsic Object. Bound functions,
  // proxies and user functions named Object must not qualify.
  if (
    typeof ctor !== "function" ||
    isProxy(ctor) ||
    Object.getPrototypeOf(ctor) === Function.prototype ||
    functionText.call(ctor) !== objectSource
  )
    return false;
  // Bun prints a bound Object as native Object, but it lacks the
  // intrinsic non-writable prototype and its link back to the constructor.
  const proto = Object.getOwnPropertyDescriptor(ctor, "prototype");
  return (
    proto?.writable === false &&
    proto.value !== null &&
    !isProxy(proto.value) &&
    Object.getPrototypeOf(proto.value) === null &&
    Object.getOwnPropertyDescriptor(proto.value, "constructor")?.value === ctor
  );
}
module.exports = isPlainObject;
