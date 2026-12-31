'use strict';
const { unsafeStringify } = require('./stringify.js');
function bytes(value, length, label) {
  if (!(value instanceof Uint8Array) && !Array.isArray(value))
    throw new TypeError(label + ' must be a byte array');
  if (value.length < length) throw new RangeError(label + ' is too short');
  if (Array.isArray(value))
    for (let i = 0; i < value.length; i++)
      if (!Number.isInteger(value[i]) || value[i] < 0 || value[i] > 255)
        throw new TypeError(label + ' must contain integer bytes');
  return value;
}
function destination(buffer, offset = 0) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 0xffffffff - 16)
    throw new RangeError('Invalid UUID output offset');
  if (buffer != null) {
    if (!(buffer instanceof Uint8Array) && !Array.isArray(buffer))
      throw new TypeError('Output must be a byte array');
    if (!Array.isArray(buffer) && offset + 16 > buffer.length)
      throw new RangeError('UUID output buffer is too short');
  }
  return offset;
}
function optionsObject(options) {
  if (
    options != null &&
    (typeof options !== 'object' || Array.isArray(options))
  )
    throw new TypeError('Options must be an object');
  return options || {};
}
function output(value, buffer, offset) {
  if (buffer == null) return unsafeStringify(value);
  for (let i = 0; i < 16; i++) buffer[offset + i] = value[i];
  return buffer;
}
module.exports = { bytes, destination, optionsObject, output };
