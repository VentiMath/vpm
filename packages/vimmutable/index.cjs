"use strict";

// Sass converts dimensions, argument lists, and maps in small batches.
// Keep storage private. Iterators and callbacks only see values or fresh pairs.
const ids = new WeakMap();
let nextId = 1;
function unwrap(x) {
  return typeof x?.valueOf === "function" ? x.valueOf() : x;
}
const same = (a, b) => a === b || (a !== a && b !== b);
function is(a, b) {
  if (same(a, b)) return true;
  if (a == null || b == null) return false;
  a = unwrap(a);
  b = unwrap(b);
  return (
    same(a, b) ||
    (typeof a?.equals === "function" &&
      typeof b?.equals === "function" &&
      typeof a.hashCode === "function" &&
      typeof b.hashCode === "function" &&
      !!a.equals(b))
  );
}
function hash(value) {
  if (typeof value?.hashCode === "function") return value.hashCode() | 0;
  value = unwrap(value);
  if (value === null) return 0x42108422;
  switch (typeof value) {
    case "undefined":
      return 0x42108423;
    case "boolean":
      return value ? 0x42108421 : 0x42108420;
    case "number":
      if (!Number.isFinite(value)) return 0;
      if ((value | 0) === value) return value | 0;
      return textHash(String(value));
    case "string":
      return textHash(value);
    case "symbol":
    case "bigint":
      return textHash(String(value));
    default:
      if (!ids.has(value)) ids.set(value, nextId++);
      return ids.get(value);
  }
}
function textHash(text) {
  let h = 0;
  for (let j = 0; j < text.length; j++)
    h = (Math.imul(31, h) + text.charCodeAt(j)) | 0;
  return h;
}
function indexOfKey(i, length) {
  if (typeof i !== "number") {
    if (typeof i !== "string" || !/^(?:0|[1-9]\d*)$/.test(i)) return -1;
    i = Number(i);
  }
  if (i < 0) i += length;
  return i >= 0 && i < length ? Math.floor(i) : -1;
}
function reduceItems(seq, fn, initial, hasInitial) {
  for (const [key, value] of seq.entries()) {
    initial = hasInitial ? fn(initial, value, key, seq) : value;
    hasInitial = true;
  }
  return initial;
}
const own = Symbol();
class Values {
  #items;
  #hash;
  constructor(source, token) {
    if (token !== own) throw TypeError("Use List()");
    this.#items = source;
  }
  static hasBrand(x) {
    return x != null && typeof x === "object" && #items in x;
  }
  get size() {
    return this.#items.length;
  }
  isEmpty() {
    return this.size === 0;
  }
  get(key, fallback) {
    const i = indexOfKey(key, this.size);
    return i < 0 ? fallback : this.#items[i];
  }
  has(i) {
    return indexOfKey(i, this.size) !== -1;
  }
  first(fallback) {
    return this.get(0, fallback);
  }
  last(fallback) {
    return this.get(-1, fallback);
  }
  values() {
    return this.#items.values();
  }
  keys() {
    return this.#items.keys();
  }
  entries() {
    return this.#items.entries();
  }
  [Symbol.iterator]() {
    return this.values();
  }
  toArray() {
    return this.#items.slice();
  }
  join(sep) {
    return this.#items.join(sep);
  }
  findIndex(test, ctx) {
    return this.#items.findIndex((v, i) => test.call(ctx, v, i, this));
  }
  map(fn, ctx) {
    return snapshot(this.#items.map((v, i) => fn.call(ctx, v, i, this)));
  }
  forEach(fn, ctx) {
    for (let i = 0; i < this.size; i++)
      if (fn.call(ctx, this.#items[i], i, this) === false) return i + 1;
    return this.size;
  }
  sort(
    compare = (a, b) =>
      a === b
        ? 0
        : a === undefined
          ? 1
          : b === undefined
            ? -1
            : a > b
              ? 1
              : a < b
                ? -1
                : 0,
  ) {
    return snapshot(this.#items.toSorted(compare));
  }
  reduce(fn, seed) {
    return reduceItems(this, fn, seed, arguments.length > 1);
  }
  push(...items) {
    return items.length ? snapshot(this.#items.concat(items)) : this;
  }
  set(key, v) {
    if (!Number.isSafeInteger(key) || key > this.size || key < -this.size)
      throw RangeError("List.set requires an existing index or the next index");
    if (key === this.size) return this.push(v);
    const i = indexOfKey(key, this.size);
    return this.#items[i] === v ? this : snapshot(this.#items.with(i, v));
  }
  delete(key) {
    const i = indexOfKey(key, this.size);
    return i < 0 ? this : snapshot(this.#items.toSpliced(i, 1));
  }
  equals(other) {
    return (
      this === other ||
      (isList(other) &&
        other.size === this.size &&
        this.#items.every((v, i) => is(v, other.#items[i])))
    );
  }
  hashCode() {
    if (this.#hash === undefined) {
      let h = 1;
      for (const v of this.#items) h = (Math.imul(31, h) + hash(v)) | 0;
      this.#hash = h;
    }
    return this.#hash;
  }
}
const empty = new Values([], own);
function snapshot(values) {
  return values.length ? new Values(values, own) : empty;
}
function List(input) {
  if (input == null) return empty;
  if (isList(input)) return input;
  if (
    typeof input[Symbol.iterator] !== "function" &&
    !Number.isSafeInteger(input.length)
  )
    throw TypeError("Expected iterable list values");
  return snapshot(Array.from(input));
}
const isList = Values.hasBrand;
List.isList = isList;
List.prototype = Values.prototype;

// Group indices by hash while retaining the original position of each key.
// A collision never determines equality.
function locate(keys, index, key, h) {
  const matches = index.get(h);
  if (matches) for (const i of matches) if (is(keys[i], key)) return i;
  return -1;
}
class Pairs {
  #keys = [];
  #values = [];
  #index = new Map();
  #hash;
  constructor(input) {
    if (input == null) return;
    const entries =
      typeof input[Symbol.iterator] === "function"
        ? input
        : Object.entries(input);
    for (const pair of entries) {
      if (!Array.isArray(pair) && !isList(pair))
        throw TypeError("Expected [key, value] entries");
      const [k, v] = pair;
      const h = hash(k);
      let i = locate(this.#keys, this.#index, k, h);
      if (i < 0) {
        i = this.#keys.length;
        const bucket = this.#index.get(h);
        if (bucket) bucket.push(i);
        else this.#index.set(h, [i]);
        this.#keys.push(k);
      }
      this.#values[i] = v;
    }
  }
  static hasBrand(x) {
    return x != null && typeof x === "object" && #keys in x;
  }
  get size() {
    return this.#keys.length;
  }
  isEmpty() {
    return this.size === 0;
  }
  #position(k) {
    return locate(this.#keys, this.#index, k, hash(k));
  }
  get(k, fallback) {
    const i = this.#position(k);
    return i < 0 ? fallback : this.#values[i];
  }
  has(k) {
    return this.#position(k) >= 0;
  }
  *entries() {
    for (let i = 0; i < this.size; i++) yield [this.#keys[i], this.#values[i]];
  }
  keys() {
    return this.#keys.values();
  }
  values() {
    return this.#values.values();
  }
  [Symbol.iterator]() {
    return this.entries();
  }
  entrySeq() {
    return List(this);
  }
  toArray() {
    return Array.from(this);
  }
  set(k, v) {
    const i = this.#position(k);
    if (i >= 0 && this.#values[i] === v) return this;
    const entries = this.toArray();
    if (i >= 0) entries[i][1] = v;
    else entries.push([k, v]);
    return OrderedMap(entries);
  }
  delete(k) {
    const i = this.#position(k);
    if (i < 0) return this;
    const entries = this.toArray();
    entries.splice(i, 1);
    return OrderedMap(entries);
  }
  forEach(fn, ctx) {
    for (let i = 0; i < this.size; i++)
      if (fn.call(ctx, this.#values[i], this.#keys[i], this) === false)
        return i + 1;
    return this.size;
  }
  reduce(fn, seed) {
    return reduceItems(this, fn, seed, arguments.length > 1);
  }
  equals(other) {
    return (
      this === other ||
      (isOrderedMap(other) &&
        other.size === this.size &&
        this.#keys.every(
          (k, i) =>
            is(k, other.#keys[i]) && is(this.#values[i], other.#values[i]),
        ))
    );
  }
  hashCode() {
    if (this.#hash === undefined) {
      let h = 7;
      for (let i = 0; i < this.size; i++)
        h =
          (Math.imul(31, h) + (hash(this.#keys[i]) ^ hash(this.#values[i]))) |
          0;
      this.#hash = h;
    }
    return this.#hash;
  }
}
const none = new Pairs(),
  isOrderedMap = Pairs.hasBrand;
function OrderedMap(entries) {
  return entries == null
    ? none
    : isOrderedMap(entries)
      ? entries
      : new Pairs(entries);
}
OrderedMap.prototype = Pairs.prototype;
OrderedMap.isOrderedMap = isOrderedMap;
module.exports = { List, OrderedMap, isList, isOrderedMap, is, hash };
