'use strict';
const isObject = value => value != null && (typeof value === 'object' || typeof value === 'function');
function isEmpty(value) {
  if (value == null) return true;
  if (typeof value === 'string' || Array.isArray(value) || ArrayBuffer.isView(value)) return !value.length;
  if (value instanceof Map || value instanceof Set) return !value.size;
  return !Object.keys(value).length;
}
function record(value) {
  if (!value || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === null || proto === Object.prototype;
}
function copy(value, seen) {
  if (!value || typeof value !== 'object') return value;
  if (seen?.has(value)) return seen.get(value);
  const array = Array.isArray(value);
  let result;
  if (array) result = new Array(value.length);
  else if (record(value)) result = Object.create(Object.getPrototypeOf(value));
  else if (value instanceof Date) result = new Date(value.getTime());
  else if (value instanceof RegExp) result = Object.assign(new RegExp(value), { lastIndex: value.lastIndex });
  else if (value instanceof ArrayBuffer) result = value.slice(0);
  else if (ArrayBuffer.isView(value)) {
    const buffer = seen ? copy(value.buffer, seen) : value.buffer;
    result = new value.constructor(buffer, value.byteOffset,
      value instanceof DataView ? value.byteLength : value.length);
  } else if (value instanceof Set) result = new Set();
  else if (value instanceof Map) result = new Map();
  else return value;
  seen?.set(value, result);
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return result;
  if (array) {
    for (let i = 0; i < value.length; i++) result[i] = seen ? copy(value[i], seen) : value[i];
  } else if (value instanceof Map) {
    for (const [k, item] of value) result.set(k, seen ? copy(item, seen) : item);
  } else if (value instanceof Set) {
    for (const item of value) result.add(seen ? copy(item, seen) : item);
  } else {
    for (const key of Object.keys(value)) write(result, key, seen ? copy(value[key], seen) : value[key]);
    for (const key of Object.getOwnPropertySymbols(value)) {
      if (Object.prototype.propertyIsEnumerable.call(value, key)) {
        write(result, key, seen ? copy(value[key], seen) : value[key]);
      }
    }
  }
  return result;
}
function clone(value) { return copy(value); }
function cloneDeep(value) { return copy(value, new Map()); }

const safe = k => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
function write(target, key, value) {
  // Bypass inherited setters (including __proto__) when copying data keys.
  if (!(key in target) || Object.hasOwn(target, key)) target[key] = value;
  else Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true });
}
function defaults(object, ...sources) {
  const target = Object(object);
  for (const source of sources) {
    if (source == null) continue;
    for (const key of Object.keys(source)) {
      if (safe(key) && (!Object.hasOwn(target, key) || target[key] === undefined)) write(target, key, source[key]);
    }
  }
  return target;
}
function mergeInto(target, source, active) {
  if (target === source || source == null) return;
  active.set(source, target);
  for (const key of Object.keys(source)) {
    if (!safe(key)) continue;
    const own = Object.hasOwn(target, key);
    const current = own ? target[key] : undefined;
    const incoming = source[key];
    if (incoming === undefined && own) continue;
    const list = Array.isArray(incoming);
    if (!list && !record(incoming)) {
      if (current !== incoming || !own) write(target, key, incoming);
    } else if (active.has(incoming)) {
      write(target, key, active.get(incoming));
    } else {
      const next = list ? (Array.isArray(current) ? current : []) : (record(current) ? current : {});
      mergeInto(next, incoming, active);
      if (current !== next) write(target, key, next);
    }
  }
  active.delete(source);
}
function merge(object, ...sources) {
  const target = Object(object), active = new Map();
  for (const source of sources) mergeInto(target, source, active);
  return target;
}

// The settings caller uses dot paths. Quoted bracket keys and numeric
// indices also occur in form fields. Resolve direct keys before parsing.
function pathKeys(object, path) {
  if (Array.isArray(path)) return Array.from(path, k => typeof k === 'symbol' ? k : String(k));
  if (typeof path !== 'string') return [typeof path === 'symbol' ? path : String(path)];
  if (Object.hasOwn(object, path) || (!path.includes('.') && !path.includes('['))) return [path];
  const keys = [];
  let text = '';
  for (let i = 0; i < path.length; i++) {
    const ch = path[i];
    if (ch === '.') {
      if (i === 0 || path[i - 1] !== ']') keys.push(text);
      text = '';
    } else if (ch === '[') {
      if (text) keys.push(text);
      text = '';
      const quote = path[i + 1] === '"' || path[i + 1] === "'" ? path[++i] : null;
      while (++i < path.length && path[i] !== (quote || ']')) {
        if (quote && path[i] === '\\') i++;
        text += path[i];
      }
      if (quote) i++;
      if (path[i] !== ']') return [path];
      keys.push(text);
      text = '';
    } else text += ch;
  }
  if (text || path.endsWith('.')) keys.push(text);
  return keys;
}
function setWith(object, path, value, customize) {
  if (!isObject(object)) return object;
  const keys = pathKeys(object, path);
  if (!keys.every(safe)) return object;
  let cursor = object;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (i === keys.length - 1) { write(cursor, k, value); break; }
    const current = Object.hasOwn(cursor, k) ? cursor[k] : undefined;
    let next = customize?.(current, k, cursor);
    if (next === undefined) {
      const index = keys[i + 1];
      const numeric = typeof index === 'string' && /^(0|[1-9]\d*)$/.test(index) && +index < 4294967295;
      next = isObject(current) ? current : numeric ? [] : {};
    }
    if (next !== current) write(cursor, k, next);
    if (!isObject(next)) break;
    cursor = next;
  }
  return object;
}
function set(object, path, value) { return setWith(object, path, value); }
module.exports = { isObject, isEmpty, clone, cloneDeep, defaults, merge, set, setWith };
