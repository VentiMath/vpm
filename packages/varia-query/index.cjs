"use strict";
const definitions = require("./roles.cjs");
const html = require("./html.cjs");

function query(map, get = (key) => map.get(key)) {
  function* entries() {
    for (const key of map.keys()) yield [key, get(key)];
  }
  return Object.freeze({
    get,
    has: (key) => get(key) !== undefined,
    keys: () => Array.from(map.keys()),
    values: () => Array.from(map.keys(), (key) => get(key)),
    entries: () => Array.from(entries()),
    forEach(callback, receiver) {
      const snapshot = Array.from(entries());
      for (const [key, value] of snapshot)
        callback.call(receiver, value, key, snapshot);
    },
    [Symbol.iterator]: entries,
  });
}

const reverse = new Map(),
  candidates = new Map(),
  byRole = new Map();
for (const name of definitions.keys()) {
  const elements = html.get(name);
  if (!elements) continue;
  byRole.set(name, elements);
  const match = Object.freeze([name]);
  for (const key of elements) {
    reverse.set(key, match);
    if (!candidates.has(key.name)) candidates.set(key.name, []);
    candidates.get(key.name).push(key);
  }
}
function sameList(a, b, compare) {
  if (a === b) return true;
  if (!Array.isArray(a) || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!compare(a[i], b[i])) return false;
  return true;
}
const equal = (a, b) => a === b;
function attribute(a, b) {
  return (
    a != null &&
    a.name === b.name &&
    a.value === b.value &&
    Object.keys(a).length === Object.keys(b).length &&
    sameList(a.constraints, b.constraints, equal)
  );
}
function lookup(key) {
  const exact = reverse.get(key);
  if (exact) return exact;
  const list = candidates.get(key?.name);
  if (!list) return undefined;
  // Prefer the complete descriptor. For a bare tag with no such entry,
  // retain the first role in query order (e.g. header in a document).
  let first;
  for (const item of list) {
    if (!sameList(key.attributes, item.attributes, attribute)) continue;
    if (sameList(key.constraints, item.constraints, equal))
      return reverse.get(item);
    if (key.constraints === undefined) first ??= reverse.get(item);
  }
  return first;
}
exports.roles = query(definitions);
exports.elementRoles = query(reverse, lookup);
// Selector construction iterates each list. A short private snapshot
// keeps fast array iteration while sharing only frozen descriptors.
exports.roleElements = query(byRole, (role) => byRole.get(role)?.slice());
