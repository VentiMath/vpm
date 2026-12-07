'use strict';
// Independent native-Error construction with explicit HTTP compatibility policy.
const statuses = require('vstatuses/legacy');
const registry = new Array(200);
const excluded = new Set(['status', 'statusCode', '__proto__', 'constructor', 'prototype']);
const valid = value => Number.isInteger(value) && value >= 400 && value < 600;
const nativeError = typeof Error.isError === 'function' ? Error.isError : value => value instanceof Error;

function HttpError() { throw new TypeError('cannot construct abstract class'); }
HttpError.super_ = Error;
HttpError.prototype = Object.create(Error.prototype, {constructor: {value: HttpError, writable: true, configurable: true}});

function identifier(phrase) {
  let result = '', word = true;
  for (const letter of phrase) {
    if (letter === ' ') { word = true; continue; }
    if (!/[A-Za-z0-9_]/.test(letter)) continue;
    result += word ? letter.toUpperCase() : letter;
    word = false;
  }
  return result;
}
function allocate(record, message, boundary, target = record.Constructor) {
  const text = message == null ? record.reason : message;
  const error = Reflect.construct(Error, [text], target);
  Error.captureStackTrace(error, boundary);
  Object.defineProperties(error, {
    message: {value: text, enumerable: true, writable: true, configurable: true},
    name: {value: record.name, writable: true, configurable: true},
  });
  return error;
}
function createError(...details) {
  let status = 500, existing, message, properties;
  for (let index = 0; index < details.length; index++) {
    const value = details[index];
    switch (typeof value) {
      case 'number':
        if (index === 0) { status = value; break; }
        throw new TypeError('argument #' + (index + 1) + ' unsupported type number');
      case 'string': message = value; break;
      case 'object':
        if (!nativeError(value)) { properties = value; break; }
        existing = value;
        const primary = value.status;
        if (valid(primary)) status = primary;
        else { const secondary = value.statusCode; if (valid(secondary)) status = secondary; }
        break;
      default: throw new TypeError('argument #' + (index + 1) + ' unsupported type ' + typeof value);
    }
  }
  if (!valid(status)) status = 500;
  const record = registry[status - 400] || registry[status < 500 ? 0 : 100];
  const error = existing || allocate(record, message, createError);
  if (!(error instanceof record.Constructor) || error.status !== status || error.statusCode !== status) {
    error.expose = status < 500; error.statusCode = status; error.status = status;
  }
  if (properties) for (const key of Object.keys(properties)) if (!excluded.has(key)) error[key] = properties[key];
  return error;
}
createError.HttpError = HttpError;
createError.isHttpError = value => nativeError(value) && valid(value.status) && value.status === value.statusCode && typeof value.expose === 'boolean';
for (const code of statuses.codes) {
  if (!valid(code)) continue;
  const alias = identifier(statuses.message[code]);
  const record = {reason: statuses.message[code], name: alias.endsWith('Error') ? alias : alias + 'Error', Constructor: null};
  function Constructor(message) { return allocate(record, message, Constructor, new.target || Constructor); }
  Object.defineProperty(Constructor, 'name', {value: record.name, configurable: true});
  Constructor.super_ = HttpError;
  Constructor.prototype = Object.create(HttpError.prototype, {
    constructor: {value: Constructor, writable: true, configurable: true},
    status: {value: code, writable: true, configurable: true, enumerable: true},
    statusCode: {value: code, writable: true, configurable: true, enumerable: true},
    expose: {value: code < 500, writable: true, configurable: true, enumerable: true},
  });
  record.Constructor = Constructor; registry[code - 400] = record;
  createError[code] = createError[alias] = Constructor;
}
module.exports = createError;
