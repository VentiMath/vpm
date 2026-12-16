'use strict';

const functions = new Map();

function isValidFunctionName(name) {
  return typeof name === 'string' && name.length <= 63 &&
    /^[a-z][\w-]*$/i.test(name) && /[a-z0-9]$/i.test(name);
}

function registrar(signatureType) {
  return (name, userFunction) => {
    if (!isValidFunctionName(name)) throw new TypeError('Invalid function name');
    if (typeof userFunction !== 'function') throw new TypeError('Expected a callable function');
    functions.set(name, { userFunction, signatureType });
  };
}

exports.http = registrar('http');
exports.cloudEvent = registrar('cloudevent');
exports.getRegisteredFunction = name => functions.get(name);
exports.isValidFunctionName = isValidFunctionName;
