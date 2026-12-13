'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed.
const { isProxy } = require('node:util').types;
const splitKeys = !process.versions.bun;

function checkObject(value, argument) {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) {
    throw new TypeError(argument + ' must be an object or function');
  }
}

// A definition can remove the next key or change its value through a shared
// buffer. Read each descriptor immediately before installing it.
function transfer(keys, destination, source, overwrite) {
  for (let index = 0; index < keys.length; index++) {
    const key = keys[index];
    if (overwrite || !Object.hasOwn(destination, key)) {
      const property = Reflect.getOwnPropertyDescriptor(source, key);
      if (property) Object.defineProperty(destination, key, property);
    }
  }
}

function mergeDescriptors(destination, source, overwrite = true) {
  checkObject(destination, 'destination');
  checkObject(source, 'source');
  if (typeof overwrite !== 'boolean') throw new TypeError('overwrite must be a boolean');

  if (splitKeys && !isProxy(source)) {
    // Node has a fast path for ordinary names. Snapshot both lists before
    // the first write, without concatenating or growing either array.
    const names = Object.getOwnPropertyNames(source);
    const symbols = Object.getOwnPropertySymbols(source);
    transfer(names, destination, source, overwrite);
    if (symbols.length) transfer(symbols, destination, source, overwrite);
  } else {
    // A proxy may interleave strings and symbols or mutate on enumeration.
    transfer(Reflect.ownKeys(source), destination, source, overwrite);
  }
  return destination;
}

module.exports = Object.freeze(mergeDescriptors);
