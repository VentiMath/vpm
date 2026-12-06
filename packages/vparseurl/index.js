'use strict';

// Independent request URL selection, decomposition and cache ownership.
// node:url supplies the legacy Url type and non-origin-form parsing semantics.
const legacy = require('node:url');
const requests = new WeakMap();
const boundary = /[?#\t\n\f\r \u00a0\ufeff]/;
const needsLegacy = /[#\t\n\f\r \u00a0\ufeff]/;

function decompose(raw) {
  if (raw.charCodeAt(0) !== 47) return legacy.parse(raw);
  const split = raw.search(boundary);
  // Only '?' separates an ordinary request path. Whitespace and fragments use
  // the runtime parser, including when they occur after the query separator.
  if (split >= 0 && (raw.charCodeAt(split) !== 63 || needsLegacy.test(raw)))
    return legacy.parse(raw);
  const result = new legacy.Url();
  result.pathname = split < 0 ? raw : raw.slice(0, split);
  result.path = result.href = raw;
  if (split >= 0) {
    result.search = raw.slice(split);
    result.query = raw.slice(split + 1);
  }
  return result;
}

// A single weakly held record owns two independent [raw, result] pairs. The
// captured raw strings are never read back from the mutable public Url objects.
function resolve(request, raw, offset) {
  if (typeof raw !== 'string') throw new TypeError('request.url must be a string or undefined');
  let record = requests.get(request);
  if (record && record[offset] === raw) return record[offset + 1];
  const result = decompose(raw);
  result._raw = raw;
  // Publish only after parsing succeeds; a failed parse cannot corrupt either
  // successful slot. Equal current/original strings still produce distinct URLs.
  if (!record) {
    record = [undefined, undefined, undefined, undefined];
    requests.set(request, record);
  }
  record[offset] = raw;
  record[offset + 1] = result;
  return result;
}

function forget(request, offset) {
  const record = requests.get(request);
  if (!record) return;
  record[offset] = record[offset + 1] = undefined;
  if (record[1] === undefined && record[3] === undefined) requests.delete(request);
}

function parseurl(request) {
  const raw = request.url;
  if (raw !== undefined) return resolve(request, raw, 0);
  forget(request, 0);
}

function original(request) {
  const raw = request.originalUrl;
  if (typeof raw === 'string') return resolve(request, raw, 2);
  forget(request, 2);
  return parseurl(request);
}

function clear(request) { requests.delete(request); }

module.exports = parseurl;
module.exports.original = original;
module.exports.clear = clear;
