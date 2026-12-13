'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed.
const crypto = require('node:crypto');
const { isCryptoKey } = require('node:util').types;
const { Buffer } = require('node:buffer');

// SHA-256 has 256 bits. The final base64 sextet carries four data bits and
// two zero bits. Check the alphabet and those bits before decoding, since
// Buffer's base64 decoder alone also accepts aliases and whitespace.
const canonicalTag = /^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]$/;
const tagLength = 43;

function signer(secret) {
  if (secret == null) throw new TypeError('Secret key must be provided.');
  if (typeof secret === 'object' && isCryptoKey(secret)) {
    secret = crypto.KeyObject.from(secret);
  }
  return crypto.createHmac('sha256', secret);
}

exports.sign = function sign(value, secret) {
  if (typeof value !== 'string') throw new TypeError('Cookie value must be provided as a string.');
  const encoded = signer(secret).update(value, 'utf8').digest('base64');
  return value + '.' + encoded.slice(0, tagLength);
};

exports.unsign = function unsign(input, secret) {
  if (typeof input !== 'string') throw new TypeError('Signed cookie string must be provided.');
  // Construct first so a configuration error still throws for malformed input.
  const mac = signer(secret);
  const start = input.length - tagLength;
  if (start < 1 || input[start - 1] !== '.') return false;

  const tag = input.slice(start);
  if (!canonicalTag.test(tag)) return false;
  const value = input.slice(0, start - 1);
  const actual = Buffer.from(tag, 'base64');
  const expected = mac.update(value, 'utf8').digest();
  return crypto.timingSafeEqual(actual, expected) ? value : false;
};

Object.freeze(exports);
