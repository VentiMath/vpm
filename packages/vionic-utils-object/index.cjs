"use strict";

function keyOf(name) {
  return typeof name === "string" ? name.toLowerCase() : name;
}

// Keep a single, enumerable spelling so child_process sees the same data
// that a PATH lookup sees. Only ordinary assignment introduces aliases.
const environment = {
  get(target, name) {
    return target[keyOf(name)];
  },
  has(target, name) {
    return Object.hasOwn(target, keyOf(name));
  },
  set(target, name, value) {
    return Reflect.set(target, keyOf(name), value);
  },
  deleteProperty(target, name) {
    return Reflect.deleteProperty(target, keyOf(name));
  },
  defineProperty(target, name, descriptor) {
    // A non-configurable property must exist under its exact key. Never
    // create a second entry that subsequent reads would silently miss.
    return (
      name === keyOf(name) && Reflect.defineProperty(target, name, descriptor)
    );
  },
};

function createCaseInsensitiveObject() {
  return new Proxy(Object.create(null), environment);
}

module.exports = { createCaseInsensitiveObject };
