'use strict';
// Copyright (c) 2026 VentiMath. ISC licensed.
const { isProxy } = require('node:util').types;

function decorate(source, target, keys) {
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (key === 'onceError' || Object.hasOwn(target, key)) continue;
    const field = Reflect.getOwnPropertyDescriptor(source, key);
    if (field?.enumerable) Object.defineProperty(target, key, field);
  }
}

function make(pending, strictMode) {
  if (typeof pending !== 'function') throw new TypeError('callback must be a function');

  let result;
  function invoke() {
    const run = pending;
    if (run !== undefined) {
      // Consume the callback before user code runs, including a proxy apply trap.
      // A synchronous throw leaves the result empty and the callback consumed.
      pending = undefined;
      result = Reflect.apply(run, this, arguments);
    } else if (strictMode) {
      throw new Error(invoke.onceError);
    }
    return result;
  }

  Object.defineProperty(invoke, 'called', { get: () => pending === undefined, enumerable: true });
  Object.defineProperty(invoke, 'value', { get: () => result, enumerable: true });
  if (strictMode) {
    const name = pending.name;
    const label = typeof name === 'string' && name.length ? name : 'Function wrapped with `once`';
    Object.defineProperty(invoke, 'onceError', {
      value: label + " shouldn't be called more than once", enumerable: true,
    });
  }

  // A proxy controls its key order. Ordinary callbacks can skip hidden names.
  if (isProxy(pending)) {
    decorate(pending, invoke, Reflect.ownKeys(pending));
  } else {
    decorate(pending, invoke, Object.keys(pending));
    decorate(pending, invoke, Object.getOwnPropertySymbols(pending));
  }
  return invoke;
}

function once(callback) { return make(callback, false); }
function strict(callback) { return make(callback, true); }

function normalMethod() { return once(this); }
function strictMethod() { return strict(this); }

function proto() {
  const target = Function.prototype;
  const missing = Object.create(null);
  for (const [name, method] of [['once', normalMethod], ['onceStrict', strictMethod]]) {
    const descriptor = Object.getOwnPropertyDescriptor(target, name);
    if (!descriptor) missing[name] = { value: method, configurable: true };
    else if (descriptor.value !== method) throw new TypeError('Function.prototype already has once or onceStrict');
  }
  Object.defineProperties(target, missing);
}

module.exports = once;
module.exports.strict = strict;
module.exports.proto = proto;
Object.freeze(once);
