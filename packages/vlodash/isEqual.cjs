'use strict';
const kind = value => Object.prototype.toString.call(value);
const enumerable = (obj, key) => Object.prototype.propertyIsEnumerable.call(obj, key);
const symbols = obj => Object.getOwnPropertySymbols(obj).filter(key => enumerable(obj, key));

function unordered(a, b, entries, path) {
  if (a.size !== b.size) return false;
  const remaining = Array.from(b);
  for (const value of a) {
    const i = remaining.findIndex(other => entries
      ? equal(value[0], other[0], path) && equal(value[1], other[1], path)
      : equal(value, other, path));
    if (i < 0) return false;
    remaining.splice(i, 1);
  }
  return true;
}

function equal(a, b, path) {
  if (a === b || (a !== a && b !== b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  // Track only ancestors. Repeated references in separate branches need
  // equal content, while a back edge must return to the matching pair.
  for (let p = path; p; p = p.parent) {
    if (p.a === a || p.b === b) return p.a === a && p.b === b;
  }
  const next = { a, b, parent: path };
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!equal(a[i], b[i], next)) return false;
    return true;
  }
  const tag = kind(a);
  if (tag !== kind(b)) return false;
  switch (tag) {
    case '[object Date]':
    case '[object Boolean]':
    case '[object Number]':
    case '[object String]': return equal(a.valueOf(), b.valueOf());
    case '[object RegExp]': return a.source === b.source && a.flags === b.flags;
    case '[object Error]': return a.name === b.name && a.message === b.message;
    case '[object Map]': return unordered(a, b, true, next);
    case '[object Set]': return unordered(a, b, false, next);
    case '[object ArrayBuffer]': return equal(new Uint8Array(a), new Uint8Array(b));
    case '[object DataView]':
      return equal(new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
        new Uint8Array(b.buffer, b.byteOffset, b.byteLength));
    case '[object Object]': {
      if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b) &&
          a.constructor && b.constructor && a.constructor !== b.constructor &&
          (a.constructor.name !== 'Object' || b.constructor.name !== 'Object')) return false;
      const keys = Object.keys(a);
      if (keys.length !== Object.keys(b).length) return false;
      for (const key of keys) {
        if (!enumerable(b, key) || !equal(a[key], b[key], next)) return false;
      }
      const extras = symbols(a);
      return extras.length === symbols(b).length &&
        extras.every(key => enumerable(b, key) && equal(a[key], b[key], next));
    }
    default:
      if (!ArrayBuffer.isView(a) || a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (!equal(a[i], b[i])) return false;
      return true;
  }
}
module.exports = function isEqual(a, b) { return equal(a, b); };
