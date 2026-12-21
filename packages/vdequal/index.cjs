"use strict";

function objectKey(value) {
  return value !== null && typeof value === "object";
}

// Native keys are unique for primitives. Structural keys need a one-to-one
// pairing: two distinct objects with equal contents can coexist in a Set.
// Match a Map key and its value together before consuming the candidate.
function collection(left, right, equal, map) {
  if (left.size !== right.size) return false;
  let available;
  for (const key of left.keys()) {
    if (!objectKey(key)) {
      if (!right.has(key) || (map && !equal(left.get(key), right.get(key))))
        return false;
      continue;
    }
    available ??= Array.from(right.keys()).filter(objectKey);
    let i = available.length - 1;
    for (; i >= 0; i--) {
      const candidate = available[i];
      if (
        equal(key, candidate) &&
        (!map || equal(left.get(key), right.get(candidate)))
      )
        break;
    }
    if (i < 0) return false;
    available[i] = available[available.length - 1];
    available.pop();
  }
  return true;
}
function extended(left, right, equal) {
  if (left instanceof Set) return collection(left, right, equal, false);
  if (left instanceof Map) return collection(left, right, equal, true);
  if (
    left instanceof ArrayBuffer ||
    (typeof SharedArrayBuffer !== "undefined" &&
      left instanceof SharedArrayBuffer)
  ) {
    left = new Uint8Array(left);
    right = new Uint8Array(right);
  }
  if (!ArrayBuffer.isView(left)) return undefined;
  if (left.byteLength !== right.byteLength) return false;
  if (left instanceof DataView) {
    left = new Uint8Array(left.buffer, left.byteOffset, left.byteLength);
    right = new Uint8Array(right.buffer, right.byteOffset, right.byteLength);
  }
  for (let i = 0; i < left.length; i++) if (left[i] !== right[i]) return false;
  return true;
}
exports.dequal = require("./compare.cjs").comparator(extended);
