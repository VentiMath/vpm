'use strict';
const { createHash } = require('node:crypto');
const createTimeId = require('./lib/v1.js');
const { v4 } = require('./lib/v4.js');
const { unsafeStringify } = require('./lib/stringify.js');
const { NIL, validate, version } = require('./lib/validate.js');
const parse = require('./lib/parse.js').default;
const { bytes, destination, optionsObject, output } = require('./lib/bytes.js');
function field(value, min, max, label) {
  if (
    value !== undefined &&
    (!Number.isSafeInteger(value) || value < min || value > max)
  ) {
    throw new RangeError('Invalid UUID ' + label);
  }
}
function v1(options, buffer, offset) {
  const { node, clockseq, msecs, nsecs, random, rng } = optionsObject(options);
  offset = destination(buffer, offset);
  field(clockseq, 0, 16383, 'clockseq');
  field(msecs, -12219292800000, 103072857660684, 'msecs');
  field(nsecs, 0, 9999, 'nsecs');
  if (node !== undefined) {
    bytes(node, 6, 'Node ID');
    if (node.length !== 6) throw new RangeError('Node ID must have six bytes');
  }
  if (random !== undefined) bytes(random, 16, 'Random input');
  if (rng !== undefined && typeof rng !== 'function')
    throw new TypeError('rng must be callable');
  const value = createTimeId({
    node: node === undefined ? undefined : Uint8Array.from(node),
    clockseq,
    msecs,
    nsecs,
    random,
    rng: rng && (() => bytes(rng(), 16, 'Random input')),
  });
  return output(value, buffer, offset);
}
function named(version, algorithm) {
  function generate(value, namespace, buffer, offset) {
    offset = destination(buffer, offset);
    const ns =
      typeof namespace === 'string'
        ? parse(namespace)
        : bytes(namespace, 16, 'Namespace');
    if (ns.length !== 16)
      throw new RangeError('Namespace must have sixteen bytes');
    // Native UTF-8 replaces lone surrogates consistently with Buffer/string I/O.
    if (typeof value !== 'string') bytes(value, 0, 'Name');
    const digest = createHash(algorithm)
      .update(Buffer.from(ns))
      .update(typeof value === 'string' ? value : Buffer.from(value))
      .digest();
    digest[6] = (digest[6] & 15) | version;
    digest[8] = (digest[8] & 63) | 128;
    return output(digest, buffer, offset);
  }
  generate.DNS = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
  generate.URL = '6ba7b811-9dad-11d1-80b4-00c04fd430c8';
  return generate;
}
function stringify(value, offset = 0) {
  destination(undefined, offset);
  bytes(value, offset + 16, 'UUID bytes');
  const result = unsafeStringify(value, offset);
  if (!validate(result)) throw new TypeError('Stringified UUID is invalid');
  return result;
}
exports.v1 = v1;
exports.v3 = named(0x30, 'md5');
exports.v4 = v4;
exports.v5 = named(0x50, 'sha1');
exports.NIL = NIL;
exports.parse = parse;
exports.stringify = stringify;
exports.validate = validate;
exports.version = version;
