'use strict';
// Copyright (c) 2026 VentiMath. MIT licensed.

function padding(code) {
  return code === 32 || code === 9;
}

// Trim only HTTP space and horizontal tab. Leave the text inside a hop opaque.
function hop(field, start, end) {
  while (start < end && padding(field.charCodeAt(start))) ++start;
  while (start < end && padding(field.charCodeAt(end - 1))) --end;
  return field.slice(start, end);
}

function chain(peer, field) {
  if (!field) return [peer];
  let comma = field.indexOf(',');
  if (comma < 0) {
    const only = hop(field, 0, field.length);
    return only ? [peer, only] : [peer];
  }

  // Scan once in wire order, then reverse just the forwarded part in place.
  const result = [peer];
  let start = 0;
  for (;;) {
    const token = hop(field, start, comma < 0 ? field.length : comma);
    if (token) result.push(token);
    if (comma < 0) break;
    start = comma + 1;
    comma = field.indexOf(',', start);
  }
  for (let left = 1, right = result.length - 1; left < right; left++, right--) {
    const saved = result[left];
    result[left] = result[right];
    result[right] = saved;
  }
  return result;
}

function forwarded(req) {
  if (req == null) throw new TypeError('argument req is required');
  if (typeof req !== 'object' && typeof req !== 'function') throw new TypeError('request must be an object');
  const headers = req.headers;
  if (!headers || typeof headers !== 'object') throw new TypeError('request.headers must be an object');

  // Node supplies lowercase own header fields. Read an accessor at most once.
  const field = Object.hasOwn(headers, 'x-forwarded-for') ? headers['x-forwarded-for'] : undefined;
  if (field !== undefined && typeof field !== 'string') throw new TypeError('x-forwarded-for must be a string');

  const transport = req.socket ?? req.connection;
  if (!transport || typeof transport !== 'object') throw new TypeError('request.socket or request.connection must be an object');
  const peer = transport.remoteAddress;
  if (peer !== undefined && typeof peer !== 'string') throw new TypeError('remoteAddress must be a string or undefined');
  return chain(peer, field);
}

module.exports = Object.freeze(forwarded);
