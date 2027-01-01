'use strict';

// Zero-copy byte windows preserve offsets and malformed UTF-8 alike.
function bytes(data) {
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  return new Uint8Array(data);
}
function sameSequence(left, right) {
  const count = left.length;
  if (right.length !== count) return false;
  for (let i = 0; i < count; ++i) {
    if (left[i] !== right[i]) return false;
  }
  return true;
}
function binary(data) {
  return data instanceof ArrayBuffer ||
    (typeof SharedArrayBuffer !== 'undefined' && data instanceof SharedArrayBuffer);
}
function opaque(data) {
  return data instanceof WeakMap || data instanceof WeakSet || data instanceof Promise;
}

// Undefined delegates to conversion hooks and record comparison.
exports.compareNative = function compareNative(left, right, compare) {
  const view = ArrayBuffer.isView(left);
  if (view !== ArrayBuffer.isView(right)) return false;
  if (view) {
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(left)) {
      return Buffer.isBuffer(right) && Buffer.prototype.equals.call(left, right);
    }
    // A DataView has a byte extent but no indexed length. This distinction
    // also holds when both views come from the same foreign realm.
    if (left.length === undefined || right.length === undefined) {
      return left.length === right.length && sameSequence(bytes(left), bytes(right));
    }
    return sameSequence(left, right);
  }
  if (binary(left) || binary(right)) {
    return binary(left) && binary(right) && sameSequence(bytes(left), bytes(right));
  }
  if (left instanceof Map || right instanceof Map) {
    if (!(left instanceof Map && right instanceof Map && left.size === right.size)) return false;
    for (const [key, value] of left) {
      if (!right.has(key) || !compare(value, right.get(key))) return false;
    }
    return true;
  }
  if (left instanceof Set || right instanceof Set) {
    if (!(left instanceof Set && right instanceof Set && left.size === right.size)) return false;
    for (const key of right) if (!left.has(key)) return false;
    return true;
  }
  if (left instanceof RegExp || right instanceof RegExp) {
    return left instanceof RegExp && right instanceof RegExp &&
      left.flags === right.flags && left.source === right.source;
  }
  if (opaque(left) || opaque(right)) return false;
};
