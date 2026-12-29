"use strict";
// Independent, lazily parsed helper sources. String literals keep build-time
// minifiers from rewriting names used for cross-helper links.
module.exports = {
  interopRequireDefault: `function interopRequireDefault(value) {
  if (value && value.__esModule) return value;
  return { default: value };
}`,
  interopRequireWildcard: `function interopRequireWildcard(value, nodeMode) {
  if (!nodeMode && value && value.__esModule) return value;
  const result = Object.create(null);
  result.default = value;
  if (
    value === null ||
    (typeof value !== "object" && typeof value !== "function")
  )
    return result;
  let entries = interopRequireWildcard.modules;
  if (!entries) {
    entries = new WeakMap();
    interopRequireWildcard.modules = entries;
  }
  if (entries.has(value)) return entries.get(value);
  entries.set(value, result);
  for (const key of Object.keys(value)) {
    if (key === "default") continue;
    const prop = Object.getOwnPropertyDescriptor(value, key);
    if (prop.get || prop.set) Object.defineProperty(result, key, prop);
    else result[key] = value[key];
  }
  return result;
}`,
  toPrimitive: `function toPrimitive(input, hint) {
  if (
    input === null ||
    (typeof input !== "object" && typeof input !== "function")
  )
    return input;
  const custom = input[Symbol.toPrimitive];
  if (custom == null) return hint === "string" ? String(input) : Number(input);
  const output = custom.call(input, hint || "default");
  if (
    output !== null &&
    (typeof output === "object" || typeof output === "function")
  )
    throw new TypeError("Expected a primitive conversion result");
  return output;
}`,
  toPropertyKey: `function toPropertyKey(input) {
  const key = toPrimitive(input, "string");
  if (typeof key === "symbol") return key;
  return String(key);
}`,
  defineProperty: `function defineProperty(receiver, input, value) {
  const key = toPropertyKey(input);
  if (key in receiver) {
    Object.defineProperty(receiver, key, {
      enumerable: true,
      writable: true,
      configurable: true,
      value: value,
    });
  } else receiver[key] = value;
  return receiver;
}`,
  checkInRHS: `function checkInRHS(value) {
  if (Object(value) !== value)
    throw new TypeError("The right operand of in must be an object");
  return value;
}`,
  assertClassBrand: `function assertClassBrand(brand, receiver, result) {
  const ok =
    typeof brand === "function" ? brand === receiver : brand.has(receiver);
  if (!ok) throw new TypeError("Private member used on an unrelated object");
  return arguments.length > 2 ? result : receiver;
}`,
  checkPrivateRedeclaration: `function checkPrivateRedeclaration(receiver, storage) {
  if (storage.has(receiver))
    throw new TypeError("Cannot initialize the same private field twice");
}`,
  classPrivateFieldInitSpec: `function classPrivateFieldInitSpec(receiver, storage, value) {
  checkPrivateRedeclaration(receiver, storage);
  storage.set(receiver, value);
}`,
  classPrivateMethodInitSpec: `function classPrivateMethodInitSpec(receiver, brand) {
  checkPrivateRedeclaration(receiver, brand);
  brand.add(receiver);
}`,
  classPrivateFieldGet2: `function classPrivateFieldGet2(storage, receiver) {
  assertClassBrand(storage, receiver);
  return storage.get(receiver);
}`,
  classPrivateFieldSet2: `function classPrivateFieldSet2(storage, receiver, value) {
  assertClassBrand(storage, receiver);
  storage.set(receiver, value);
  return value;
}`,
  classPrivateGetter: `function classPrivateGetter(brand, receiver, read) {
  assertClassBrand(brand, receiver);
  return read(receiver);
}`,
  classPrivateSetter: `function classPrivateSetter(brand, write, receiver, value) {
  assertClassBrand(brand, receiver);
  write(receiver, value);
  return value;
}`,
  classPrivateFieldLooseKey: `function classPrivateFieldLooseKey(label) {
  const id = classPrivateFieldLooseKey.sequence || 0;
  classPrivateFieldLooseKey.sequence = id + 1;
  return "__private_" + id + "_" + label;
}`,
  classPrivateFieldLooseBase: `function classPrivateFieldLooseBase(receiver, key) {
  if (!Object.hasOwn(receiver, key))
    throw new TypeError("Missing private field");
  return receiver;
}`,
  toSetter: `function toSetter(write, leading, receiver) {
  return Object.defineProperty({}, "_", {
    set: function (next) {
      write.apply(receiver, leading ? leading.concat([next]) : [next]);
    },
  });
}`,
  readOnlyError: `function readOnlyError(name) {
  throw new TypeError("Cannot assign to " + name);
}`,
  writeOnlyError: `function writeOnlyError(name) {
  throw new TypeError("Cannot read " + name);
}`,
  getPrototypeOf: `function getPrototypeOf(value) {
  return Object.getPrototypeOf(value);
}`,
  superPropBase: `function superPropBase(start, key) {
  let current = start;
  while (current !== null && !Object.hasOwn(current, key))
    current = getPrototypeOf(current);
  return current;
}`,
  get: `function get(target, key, receiver) {
  return Reflect.get(target, key, arguments.length > 2 ? receiver : target);
}`,
  set: `function set(target, key, value, receiver, strict) {
  if (!Reflect.set(target, key, value, receiver || target) && strict)
    throw new TypeError("Cannot set inherited property");
  return value;
}`,
  superPropGet: `function superPropGet(home, key, receiver, mode) {
  const base = getPrototypeOf(mode & 1 ? home.prototype : home);
  const found = get(base, key, receiver);
  if (mode & 2 && typeof found === "function") {
    return function (args) {
      return found.apply(receiver, args);
    };
  }
  return found;
}`,
  superPropSet: `function superPropSet(home, key, value, receiver, strict, instance) {
  const base = getPrototypeOf(instance ? home.prototype : home);
  return set(base, key, value, receiver, strict);
}`,
  typeof: `function _typeof(value) {
  return typeof value;
}`,
  extends: `function _extends(target, ...sources) {
  return Object.assign(target, ...sources);
}`,
  objectWithoutProperties: `function objectWithoutProperties(input, excluded) {
  const result = objectWithoutPropertiesLoose(input, excluded);
  if (input != null)
    for (const key of Object.getOwnPropertySymbols(input)) {
      if (
        !excluded.includes(key) &&
        Object.prototype.propertyIsEnumerable.call(input, key)
      )
        result[key] = input[key];
    }
  return result;
}`,
  objectWithoutPropertiesLoose: `function objectWithoutPropertiesLoose(input, excluded) {
  const out = {};
  if (input != null)
    for (const k of Object.keys(input)) {
      if (!excluded.includes(k))
        Object.defineProperty(out, k, {
          value: input[k],
          enumerable: true,
          configurable: true,
          writable: true,
        });
    }
  return out;
}`,
  objectSpread2: `function objectSpread2(target, ...parts) {
  for (let i = 0; i < parts.length; i++) {
    const source = parts[i];
    if (source == null) continue;
    if (i % 2) {
      Object.defineProperties(target, Object.getOwnPropertyDescriptors(source));
    } else {
      for (const key of Reflect.ownKeys(Object(source))) {
        if (Object.prototype.propertyIsEnumerable.call(source, key))
          defineProperty(target, key, source[key]);
      }
    }
  }
  return target;
}`,
  tsRewriteRelativeImportExtensions: `function tsRewriteRelativeImportExtensions(specifier, jsx) {
  if (
    typeof specifier !== "string" ||
    !(specifier.startsWith("./") || specifier.startsWith("../"))
  )
    return specifier;
  const dot = specifier.lastIndexOf(".");
  const suffix = specifier.slice(dot + 1).toLowerCase();
  const stem = specifier.slice(0, dot);
  if (suffix === "tsx") return stem + (jsx ? ".jsx" : ".js");
  if (stem.toLowerCase().endsWith(".d")) return specifier;
  if (suffix === "ts") return stem + ".js";
  if (suffix === "mts" || suffix === "cts")
    return stem + "." + suffix[0] + "js";
  return specifier;
}`,
};
