'use strict';
const jws = require('vjws');
const { isUtf8 } = require('node:buffer');
const JsonWebTokenError = require('./JsonWebTokenError');

// Both the Firebase preview and the verifier consume a fresh JWS result.
// Untyped payloads can be either literal text or a serialized claims object.
function read(token, options, strict) {
  const parts = jws.decode(token, options);
  if (!parts || typeof parts.payload !== 'string') return parts;
  const text = parts.payload;
  if (strict && text.includes('\ufffd')) {
    const body = token.slice(token.indexOf('.') + 1, token.lastIndexOf('.'));
    if (!isUtf8(Buffer.from(body, 'base64url'))) {
      throw new JsonWebTokenError('payload must be valid UTF-8');
    }
  }
  if (/^\s*[\[{]/.test(text)) {
    try { parts.payload = JSON.parse(text); }
    catch { /* Text beginning with a bracket is still legal text. */ }
  }
  return parts;
}

function decode(token, options) {
  const result = read(token, options, false);
  return result && options?.complete !== true ? result.payload : result;
}

module.exports = { read, decode };
