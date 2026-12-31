'use strict';
const isEqual = require('./isEqual.cjs');
function matches(value, pattern) {
  if (value === pattern) return true;
  if (pattern == null || typeof pattern !== 'object' ||
      Object.prototype.toString.call(pattern) !== '[object Object]') return isEqual(value, pattern);
  return Object.keys(pattern).every(key =>
    value != null && Object.hasOwn(value, key) && matches(value[key], pattern[key]));
}
function iteratee(input) {
  if (typeof input === 'function') return input;
  if (input == null) return x => x;
  if (typeof input !== 'object') return x => x?.[input];
  const keys = Object.keys(input);
  if (keys.length === 1) {
    const key = keys[0], expected = input[key];
    if (expected != null && typeof expected !== 'object' && expected === expected) {
      return x => x != null && x[key] === expected && Object.hasOwn(x, key);
    }
  }
  return x => matches(x, input);
}
function each(collection, visit) {
  if (collection == null) return;
  if (Array.isArray(collection) || typeof collection === 'string') {
    const size = collection.length;
    for (let i = 0; i < size; i++) if (visit(collection[i], i, collection) === false) return;
  } else {
    for (const key of Object.keys(collection)) {
      if (visit(collection[key], key, collection) === false) return;
    }
  }
}
function find(collection, predicate) {
  if (Array.isArray(collection) && predicate && typeof predicate === 'object') {
    const keys = Object.keys(predicate);
    if (keys.length === 1) {
      const key = keys[0], expected = predicate[key];
      if (typeof expected === 'string' || typeof expected === 'number' && !Number.isNaN(expected)) {
        for (const row of collection) {
          if (row != null && row[key] === expected && Object.hasOwn(row, key)) return row;
        }
        return;
      }
    }
  }
  const test = iteratee(predicate);
  let found;
  each(collection, (value, key, source) => {
    if (test(value, key, source)) { found = value; return false; }
  });
  return found;
}
function some(collection, predicate) {
  const test = iteratee(predicate);
  let ok = false;
  each(collection, (value, key, source) => {
    ok = Boolean(test(value, key, source));
    return !ok;
  });
  return ok;
}
function select(collection, predicate, keep) {
  const test = iteratee(predicate), result = [];
  each(collection, (value, key, source) => {
    if (Boolean(test(value, key, source)) === keep) result.push(value);
  });
  return result;
}
function filter(collection, predicate) { return select(collection, predicate, true); }
function reject(collection, predicate) { return select(collection, predicate, false); }
function map(collection, fn) {
  const project = iteratee(fn), result = [];
  each(collection, (value, key, source) => { result.push(project(value, key, source)); });
  return result;
}
// Count without inherited keys so even "__proto__" is an ordinary title.
// Return the same plain-object shape as the other collection helpers.
function countBy(collection, field) {
  const counts = Object.create(null);
  function add(value) {
    const key = typeof value === 'string' || typeof value === 'symbol' ? value : String(value);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  if (Array.isArray(collection) && typeof field === 'string') {
    const size = collection.length;
    for (let i = 0; i < size; i++) {
      const key = collection[i]?.[field];
      if (typeof key === 'string') counts[key] = (counts[key] ?? 0) + 1;
      else add(key);
    }
  } else {
    const project = iteratee(field);
    each(collection, value => add(project(value)));
  }
  return Object.setPrototypeOf(counts, Object.prototype);
}
function transform(collection, fn, initial = Array.isArray(collection) ? [] : {}) {
  each(collection, (value, key, source) => fn(initial, value, key, source));
  return initial;
}
function xor(...lists) {
  // App shortcuts, notes and mail toggle one ID in a short list.
  if (lists.length === 2 && Array.isArray(lists[0]) && lists[0].length <= 24 &&
      Array.isArray(lists[1]) && lists[1].length === 1) {
    const id = lists[1][0], result = [];
    let removed = false;
    for (const value of lists[0]) {
      if (value === id || (value !== value && id !== id)) removed = true;
      else if (!result.includes(value)) result.push(value === 0 ? 0 : value);
    }
    if (!removed) result.push(id === 0 ? 0 : id);
    return result;
  }
  const unique = new Map();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of new Set(list)) unique.set(item, !unique.has(item));
  }
  return Array.from(unique.keys()).filter(key => unique.get(key));
}
const rank = value => value !== value ? 3 : value === undefined ? 2 : value === null ? 1 : 0;
function orderBy(collection, criteria, directions) {
  const fields = [criteria].flat().map(iteratee);
  if (!fields.length) fields.push(x => x);
  const order = [directions].flat();
  const rows = map(collection, value => ({ value, keys: fields.map(get => get(value)) }));
  rows.sort((left, right) => {
    for (let i = 0; i < fields.length; i++) {
      const a = left.keys[i], b = right.keys[i];
      if (a === b) continue;
      const difference = rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0);
      if (difference) return order[i] === 'desc' ? -difference : difference;
    }
    return 0;
  });
  return rows.map(row => row.value);
}
function sortBy(collection, ...criteria) { return orderBy(collection, criteria.flat()); }
module.exports = { countBy, find, some, map, filter, reject, transform, xor, orderBy, sortBy };
