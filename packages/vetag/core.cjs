"use strict";
// Copyright (c) 2026 VentiMath. MIT licensed; see LICENSE.
const {hash} = require('node:crypto');
const {isUint8Array} = require('node:util').types;
const dateValue = Function.call.bind(Date.prototype.getTime);

// Both wire formats share validation; existing callers explicitly select v1.
module.exports = function tagger(legacy) {
  const radix = legacy ? 16 : 32;
  const separator = legacy ? '-' : '~';
  const algorithm = legacy ? 'sha1' : 'sha256';
  const encoding = legacy ? 'base64' : 'base64url';
  const empty = legacy ? '0-2jmj7l5rSw0yVb/vlWAYkK/YBwk' : '0~47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU';
  return function etag(entity, options) {
    const text = typeof entity === 'string';
    const bytes = legacy ? isUint8Array(entity) : ArrayBuffer.isView(entity);
    let contents;
    if (text || bytes) {
      const length = text ? Buffer.byteLength(entity) : entity.byteLength;
      if (length === 0) contents = empty;
      else {
        const digest = hash(algorithm, entity, encoding);
        contents = length.toString(radix) + separator + (legacy ? digest.slice(0, -1) : digest);
      }
    } else {
      if (entity === null || typeof entity !== 'object') throw new TypeError('Expected text, bytes or file metadata');
      const size = entity.size;
      if (!(typeof size === 'bigint' ? size >= 0n : Number.isSafeInteger(size) && size >= 0)) throw new TypeError('Invalid file size');
      let milliseconds;
      try { milliseconds = dateValue(entity.mtime); } catch { throw new TypeError('Invalid file modification time'); }
      if (!Number.isFinite(milliseconds)) throw new TypeError('Invalid file modification time');
      contents = size.toString(radix) + separator + milliseconds.toString(radix);
    }
    const flag = options?.weak;
    return (typeof flag === 'boolean' ? flag : !text && !bytes) ? 'W/"' + contents + '"' : '"' + contents + '"';
  };
};
