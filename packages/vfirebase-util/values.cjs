"use strict";

const CONSTANTS = Object.freeze({
  NODE_ADMIN: false,
  NODE_CLIENT:
    typeof process !== "undefined" &&
    Boolean(process.versions?.node) &&
    !globalThis.window,
  SDK_VERSION: "vfirebase-util/1.15.4",
});
const assertionError = (message) =>
  new Error(
    "Firebase Database (" +
      CONSTANTS.SDK_VERSION +
      ") INTERNAL ASSERT FAILED: " +
      message,
  );
function assert(value, message) {
  if (!value) throw assertionError(message);
}

class FirebaseError extends Error {
  constructor(code, message, customData) {
    super(message);
    this.name = "FirebaseError";
    this.code = code;
    this.customData = customData;
  }
}
class ErrorFactory {
  constructor(service, label, templates) {
    this.service = service;
    this.label = label;
    this.templates = templates;
  }
  create(key, data = {}) {
    const code = this.service + "/" + key;
    const template = safeGet(this.templates, key) || "Error";
    const detail = template.replace(/\{\$([^}]+)\}/g, (_, name) =>
      String(safeGet(data, name) ?? "<" + name + "?>"),
    );
    const error = new FirebaseError(
      code,
      this.label + ": " + detail + " (" + code + ").",
      data,
    );
    Error.captureStackTrace?.(error, this.create);
    return error;
  }
}
const contains = (obj, key) => Object.hasOwn(obj, key);
const safeGet = (obj, key) => (contains(obj, key) ? obj[key] : undefined);
const isEmpty = (obj) => Object.keys(obj).length === 0;
const getModularInstance = (service) => service?._delegate || service;
function map(obj, fn, context) {
  return Object.fromEntries(
    Object.keys(obj).map((key) => [key, fn.call(context, obj[key], key, obj)]),
  );
}

function plain(value) {
  if (!value || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function deepExtend(target, source) {
  if (!source || typeof source !== "object") return source;
  if (source instanceof Date) return new Date(source.getTime());
  if (Array.isArray(source)) return source.map(deepCopy);
  if (!plain(source)) return source;
  const dest = plain(target) || typeof target === "function" ? target : {};
  for (const key of Object.keys(source)) {
    if (key === "__proto__") continue;
    const child = safeGet(dest, key);
    dest[key] = deepExtend(
      typeof child === "function" ? undefined : child,
      source[key],
    );
  }
  return dest;
}
function deepCopy(value) {
  return deepExtend(undefined, value);
}
function deepEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (a instanceof Date || b instanceof Date)
    return (
      a instanceof Date && b instanceof Date && a.getTime() === b.getTime()
    );
  if (
    Array.isArray(a) !== Array.isArray(b) ||
    (Array.isArray(a) && a.length !== b.length)
  )
    return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const k of keys)
    if (!contains(b, k) || !deepEqual(a[k], b[k])) return false;
  return true;
}

function querystring(values) {
  let output = "";
  for (const [key, value] of Object.entries(values)) {
    const prefix = "&" + encodeURIComponent(key) + "=";
    if (Array.isArray(value)) {
      for (const item of value) output += prefix + encodeURIComponent(item);
    } else output += prefix + encodeURIComponent(value);
  }
  return output;
}
function querystringDecode(text) {
  const pairs = [];
  for (const pair of text.replace(/^\?/, "").split("&")) {
    if (!pair) continue;
    const sep = pair.indexOf("=");
    pairs.push([
      decodeURIComponent(sep < 0 ? pair : pair.slice(0, sep)),
      sep < 0 ? "" : decodeURIComponent(pair.slice(sep + 1)),
    ]);
  }
  return Object.fromEntries(pairs);
}
function extractQuerystring(url) {
  const q = url.indexOf("?"),
    end = url.indexOf("#");
  return q < 0 || (end >= 0 && q > end)
    ? ""
    : url.slice(q, end < 0 ? undefined : end);
}

function ordinal(n) {
  const tens = Math.abs(n) % 100;
  const suffix =
    tens >= 11 && tens <= 13
      ? "th"
      : ({ 1: "st", 2: "nd", 3: "rd" }[tens % 10] ?? "th");
  return n + suffix;
}
const errorPrefix = (name, arg) => name + " failed: " + arg + " argument ";
function validateArgCount(name, min, max, count) {
  if (count < min || count > max)
    throw new Error(
      name +
        " failed: Was called with " +
        count +
        " argument" +
        (count === 1 ? "" : "s") +
        ". Expects " +
        (count < min ? "at least " + min : "no more than " + max) +
        ".",
    );
}
function validateCallback(name, arg, fn, optional) {
  if (!(optional && fn == null) && typeof fn !== "function")
    throw Error(errorPrefix(name, arg) + "must be a valid function.");
}
function validateContextObject(name, arg, context, optional) {
  if (
    !(optional && context == null) &&
    (!context || typeof context !== "object")
  )
    throw Error(errorPrefix(name, arg) + "must be a valid context object.");
}
function validateNamespace(name, ns, optional) {
  if (!(optional && ns == null) && typeof ns !== "string")
    throw Error(
      errorPrefix(name, "namespace") + "must be a valid firebase namespace.",
    );
}
module.exports = {
  CONSTANTS,
  assert,
  assertionError,
  FirebaseError,
  ErrorFactory,
  contains,
  safeGet,
  isEmpty,
  getModularInstance,
  map,
  deepExtend,
  deepCopy,
  deepEqual,
  querystring,
  querystringDecode,
  extractQuerystring,
  ordinal,
  errorPrefix,
  validateArgCount,
  validateCallback,
  validateContextObject,
  validateNamespace,
  jsonEval: JSON.parse,
  stringify: JSON.stringify,
};
