'use strict';

const bytes = require('vbytes');
const codecs = require('viconv-lite');
const match = require('vtype-is/legacy');
const httpError = require('vhttp-errors');

function size(value) {
  if (value == null) return 100 * 1024;
  if (typeof value === 'number' && value >= 0) return value;
  const message = () => 'option limit "' + String(value) + '" is invalid';
  if (typeof value === 'number') throw new RangeError(message());
  if (typeof value === 'string') {
    try {
      const parsed = bytes.parse(value);
      if (parsed >= 0) return parsed;
      throw new RangeError(message());
    } catch (error) {
      if (error instanceof RangeError) throw error;
    }
  }
  throw new TypeError(message());
}

function predicate(type) {
  if (typeof type === 'function') return type;
  // Preserve type-is behavior for empty lists, unknown extensions and wildcards.
  const plan = Array.isArray(type) ? type.slice() : [type];
  return request => Boolean(match(request, plan));
}

function normalizeOptions(input, mime) {
  if (input != null && (typeof input !== 'object' || Array.isArray(input))) {
    throw new TypeError('options must be an object');
  }
  if (!mime) throw new TypeError('defaultType must be provided');
  const options = input ?? {};
  const verify = options.verify || false;
  if (verify && typeof verify !== 'function') throw new TypeError('option verify must be function');
  let defaultCharset = 'utf-8';
  if (mime !== 'application/octet-stream') {
    const label = options.defaultCharset || defaultCharset;
    if (typeof label !== 'string' || !codecs.encodingExists(label)) throw new TypeError('unsupported defaultCharset');
    defaultCharset = label.toLowerCase();
  }
  return {
    shouldParse: predicate(options.type || mime),
    limit: size(options.limit),
    inflate: options.inflate !== false,
    defaultCharset,
    verify,
  };
}

const protectedKeys = new Set(['cause', 'stack', 'name', 'message', '__proto__', 'constructor', 'prototype',
  'status', 'statusCode', 'type', 'expose']);
const isError = Error.isError ?? (value => value instanceof Error);
const httpStatus = code => Number.isInteger(code) && code >= 400 && code <= 599;

// Keep stack formatting off the request path. A frozen wrapper can still cache
// the original trace in the closure. Replacing the property avoids reading it.
function trace(wrapper, cause) {
  const captured = Object.getOwnPropertyDescriptor(wrapper, 'stack');
  let resolve = true;
  let cached;
  Object.defineProperty(wrapper, 'stack', {
    configurable: true,
    get() {
      if (resolve) {
        resolve = false;
        try { cached = cause.stack; } catch {}
        if (typeof cached !== 'string') cached = captured?.get ? captured.get.call(wrapper) : captured?.value;
      }
      return cached;
    },
    set(stack) {
      Object.defineProperty(this, 'stack', { value: stack, configurable: true, writable: true });
    },
  });
}

// Never annotate an exception owned by user code. Metadata accessors may
// themselves throw. Preserve enumerable data fields and the original cause.
function bodyError(status, cause, details) {
  const source = isError(cause) ? cause : null;
  let message = typeof cause === 'string' ? cause : 'Body parser callback failed';
  let name;
  let type;
  if (source) {
    try {
      const text = source.message;
      if (typeof text === 'string') message = text;
      name = source.name;
      const code = source.status;
      const alternate = source.statusCode;
      if (httpStatus(code)) status = code;
      else if (httpStatus(alternate)) status = alternate;
      type = source.type;
    } catch {}
  }
  const Kind = name === 'SyntaxError' ? SyntaxError : Error;
  const wrapper = new Kind(message, { cause });
  if (source) {
    if (typeof name === 'string') wrapper.name = name;
    for (const key of Object.keys(source)) {
      if (protectedKeys.has(key)) continue;
      const field = Object.getOwnPropertyDescriptor(source, key);
      if (field && Object.hasOwn(field, 'value')) wrapper[key] = field.value;
    }
    trace(wrapper, source);
  }
  const result = details ? httpError(status, wrapper, details) : httpError(status, wrapper);
  if (typeof type === 'string' && type) result.type = type;
  return result;
}

module.exports = { normalizeOptions, bodyError };
