"use strict";

// The lite entry can compare ARIA concepts without pulling in collection or
// binary code. Keep recursive calls within the selected comparison mode.
const enumerable = Object.prototype.propertyIsEnumerable;

exports.comparator = function comparator(extended) {
  function dequal(left, right) {
    if (left === right) return true;
    if (left === null || typeof left !== "object")
      return left !== left && right !== right;
    if (right === null || typeof right !== "object") return false;

    // Reject shape mismatches before inspecting prototypes or enumerating keys.
    const array = Array.isArray(left);
    if (array !== Array.isArray(right)) return false;

    if (array) {
      if (
        left.length !== right.length ||
        Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)
      )
        return false;
      for (let i = 0; i < left.length; i++) {
        if (!dequal(left[i], right[i])) return false;
      }
      return true;
    }

    const prototype = Object.getPrototypeOf(left);
    const other = Object.getPrototypeOf(right);
    if (prototype !== other && prototype?.constructor !== other?.constructor)
      return false;
    if (prototype !== Object.prototype && prototype !== null) {
      if (left instanceof Date) return left.getTime() === right.getTime();
      if (left instanceof RegExp)
        return left.source === right.source && left.flags === right.flags;
      if (extended) {
        const result = extended(left, right, dequal);
        if (result !== undefined) return result;
      }
    }

    // If both records expose the same key at this position we already know
    // it is enumerable. Only reordered keys need an ownership check.
    const keys = Object.keys(left),
      otherKeys = Object.keys(right);
    if (keys.length !== otherKeys.length) return false;
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (key !== otherKeys[i] && !enumerable.call(right, key)) return false;
      const a = left[key],
        b = right[key];
      if (a !== b && !dequal(a, b)) return false;
    }
    return true;
  }
  return dequal;
};
